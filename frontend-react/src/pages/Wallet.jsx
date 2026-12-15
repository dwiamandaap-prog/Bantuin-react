import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import useAutoRefresh from '../hooks/useAutoRefresh'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { createWithdrawal, getMyWithdrawals, getTransactions } from '../services/api'
import { getWallet } from '../services/walletApi'
import { formatDateTime, formatRupiah } from '../utils/taskView'
import '../styles/wallet.css'
import '../styles/wallet-extra.css'

const WITHDRAWAL_STATUS = {
  pending: 'Menunggu admin',
  processed: 'Disetujui',
  rejected: 'Ditolak · saldo dikembalikan',
}

const DESTINATION_LABELS = { bank: 'Rekening bank', ewallet: 'E-wallet' }

function firstError(error) {
  const fieldMessage = Object.values(error?.errors || {}).flat()[0]
  return fieldMessage || error?.message || 'Terjadi kesalahan.'
}

// Mengubah baris payment menjadi entri buku kas dari sudut pandang user.
// Satu payment bisa menghasilkan lebih dari satu baris (mis. split sengketa).
function toLedgerEntries(payment, userId) {
  const isRunner = Number(payment.runner_id) === Number(userId)
  const title = payment.task?.title || `Tugas #${payment.task_id}`
  const date = payment.released_at || payment.paid_at || payment.created_at
  const base = { taskId: payment.task_id, title, date }

  if (isRunner) {
    if (payment.status !== 'released') return []

    return [
      {
        ...base,
        id: `payment-${payment.id}`,
        note: 'Upah tugas masuk ke saldo',
        amount: Number(payment.runner_payout ?? payment.amount),
        tone: 'in',
      },
    ]
  }

  if (payment.status === 'held') {
    return [
      {
        ...base,
        id: `payment-${payment.id}`,
        note: 'Dana ditahan sampai tugas selesai',
        amount: -Number(payment.amount),
        tone: 'out',
      },
    ]
  }

  if (payment.status === 'released') {
    const paid = Number(payment.amount)
    const runnerPart = Number(payment.runner_payout ?? payment.amount)
    const refunded = payment.refunded_at ? Math.max(paid - runnerPart, 0) : 0

    // Split sengketa: sebagian ke pelaksana, sisanya kembali ke wallet pemberi tugas.
    if (refunded > 0) {
      const entries = [
        {
          ...base,
          id: `payment-${payment.id}-paid`,
          note: 'Dibayarkan ke pelaksana (dana dibagi setelah sengketa)',
          amount: -runnerPart,
          tone: 'out',
        },
      ]

      entries.push({
        ...base,
        id: `payment-${payment.id}-refund`,
        date: payment.refunded_at || date,
        note: payment.refund_credited_at
          ? 'Sebagian dana dikembalikan ke saldo walletmu'
          : 'Sebagian dana dikembalikan (diproses manual oleh admin)',
        amount: refunded,
        tone: payment.refund_credited_at ? 'in' : 'neutral',
      })

      return entries
    }

    return [
      {
        ...base,
        id: `payment-${payment.id}`,
        note: 'Dibayarkan ke pelaksana',
        amount: -paid,
        tone: 'out',
      },
    ]
  }

  if (payment.status === 'refunded') {
    return [
      {
        ...base,
        id: `payment-${payment.id}`,
        date: payment.refunded_at || date,
        note: payment.refund_credited_at
          ? 'Dana dikembalikan ke saldo walletmu'
          : 'Dana dikembalikan (diproses manual oleh admin)',
        amount: Number(payment.amount),
        tone: payment.refund_credited_at ? 'in' : 'neutral',
      },
    ]
  }

  return [] // pending / failed tidak ditampilkan
}

function Wallet() {
  const toast = useToast()
  const { user } = useAuth()

  const [wallet, setWallet] = useState(null)
  const [loadState, setLoadState] = useState('loading') // loading | ready | error
  const [errorMessage, setErrorMessage] = useState('')
  const [tab, setTab] = useState('transactions')
  const [payments, setPayments] = useState({ items: [], page: 1, lastPage: 1 })
  const [withdrawals, setWithdrawals] = useState({ items: [], page: 1, lastPage: 1 })
  const [loadingMore, setLoadingMore] = useState(false)
  const [form, setForm] = useState({ amount: '', type: 'bank', account: '' })
  const [submitting, setSubmitting] = useState(false)

  const loadAll = useCallback(async () => {
    try {
      const [walletData, transactions, withdrawalData] = await Promise.all([
        getWallet(),
        getTransactions(),
        getMyWithdrawals(),
      ])

      setWallet(walletData)
      setPayments({
        items: transactions.payments.items,
        page: 1,
        lastPage: transactions.payments.pagination?.lastPage ?? 1,
      })
      setWithdrawals({
        items: withdrawalData.withdrawals,
        page: 1,
        lastPage: withdrawalData.pagination?.lastPage ?? 1,
      })
      setLoadState('ready')
    } catch (error) {
      setErrorMessage(error.message)
      setLoadState('error')
    }
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  // Saldo diperbarui diam-diam (mis. dana baru diteruskan ke wallet).
  const refreshWallet = useCallback(async () => {
    try {
      setWallet(await getWallet())
    } catch {
      /* abaikan: pembaruan berkala gagal tidak perlu mengganggu */
    }
  }, [])

  useAutoRefresh(refreshWallet, { intervalMs: 20000, enabled: loadState === 'ready' })

  async function loadMore() {
    setLoadingMore(true)

    try {
      if (tab === 'transactions') {
        const next = payments.page + 1
        const result = await getTransactions({ payments_page: next })
        setPayments((current) => ({
          items: [...current.items, ...result.payments.items],
          page: next,
          lastPage: result.payments.pagination?.lastPage ?? next,
        }))
      } else {
        const next = withdrawals.page + 1
        const result = await getMyWithdrawals({ page: next })
        setWithdrawals((current) => ({
          items: [...current.items, ...result.withdrawals],
          page: next,
          lastPage: result.pagination?.lastPage ?? next,
        }))
      }
    } catch (error) {
      toast.error(firstError(error))
    } finally {
      setLoadingMore(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const amount = Number(form.amount)
    const minimum = wallet?.min_withdrawal ?? 10000

    if (!Number.isFinite(amount) || amount < minimum) {
      toast.error(`Minimal penarikan ${formatRupiah(minimum)}.`)
      return
    }

    if (!Number.isInteger(amount)) {
      toast.error('Nominal penarikan harus bilangan bulat (tanpa koma).')
      return
    }

    if (amount > Number(wallet?.balance ?? 0)) {
      toast.error('Saldo tidak mencukupi.')
      return
    }

    if (!form.account.trim()) {
      toast.error('Isi tujuan rekening atau e-wallet.')
      return
    }

    setSubmitting(true)

    try {
      await createWithdrawal({
        amount,
        destinationType: form.type,
        destinationAccount: form.account.trim(),
      })

      toast.success('Permintaan penarikan dikirim. Admin akan memprosesnya.')
      setForm({ amount: '', type: form.type, account: '' })
      await loadAll()
      setTab('withdrawals')
    } catch (error) {
      toast.error(firstError(error))
    } finally {
      setSubmitting(false)
    }
  }

  if (loadState === 'loading') {
    return (
      <main className="wallet-page">
        <p className="wallet-empty" role="status">Memuat wallet...</p>
      </main>
    )
  }

  if (loadState === 'error' || !wallet) {
    return (
      <main className="wallet-page">
        <section className="wallet-error">
          <h2>Wallet gagal dimuat</h2>
          <p>{errorMessage}</p>
          <button type="button" className="wallet-submit" onClick={loadAll}>Coba lagi</button>
        </section>
      </main>
    )
  }

  const ledger = payments.items.flatMap((payment) => toLedgerEntries(payment, user?.id))
  const canWithdraw = Number(wallet.balance) >= wallet.min_withdrawal
  const activeList = tab === 'transactions' ? payments : withdrawals
  const hasMore = activeList.page < activeList.lastPage

  return (
    <main className="wallet-page">
      <header className="wallet-head">
        <div>
          <h1>Wallet</h1>
          <p>
            Saldo dari upah tugas yang kamu kerjakan dan pengembalian dana sengketa, riwayat
            transaksi, serta penarikan dana.
          </p>
        </div>
        <button type="button" className="wallet-refresh" onClick={loadAll} aria-label="Muat ulang" title="Muat ulang">
          <i className="bi bi-arrow-clockwise" aria-hidden="true"></i>
        </button>
      </header>

      <div className="wallet-summary-grid">
        <article>
          <span>Saldo tersedia</span>
          <strong>{formatRupiah(wallet.balance)}</strong>
          <small>Siap ditarik</small>
        </article>
        <article>
          <span>Menunggu penarikan</span>
          <strong>{formatRupiah(wallet.pending_withdrawals)}</strong>
          <small>Sedang diproses admin</small>
        </article>
        <article>
          <span>Total pendapatan</span>
          <strong>{formatRupiah(wallet.total_earned)}</strong>
          <small>{wallet.completed_tasks_count} tugas selesai</small>
        </article>
      </div>

      <section className="wallet-panel">
        <h2>Tarik saldo</h2>
        <p>
          Minimal {formatRupiah(wallet.min_withdrawal)}, nominal bebas selama tidak melebihi saldo.
          Saldo langsung dipotong saat mengajukan dan dikembalikan bila admin menolak.
        </p>

        <form className="wallet-form" onSubmit={handleSubmit}>
          <label>
            Nominal penarikan
            <input
              type="number"
              inputMode="numeric"
              min={wallet.min_withdrawal}
              max={Number(wallet.balance)}
              step="1"
              value={form.amount}
              onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))}
              placeholder={`Minimal ${formatRupiah(wallet.min_withdrawal)}`}
              disabled={!canWithdraw || submitting}
              required
            />
          </label>

          <label>
            Jenis tujuan
            <select
              value={form.type}
              onChange={(event) => setForm((current) => ({ ...current, type: event.target.value }))}
              disabled={!canWithdraw || submitting}
            >
              <option value="bank">{DESTINATION_LABELS.bank}</option>
              <option value="ewallet">{DESTINATION_LABELS.ewallet}</option>
            </select>
          </label>

          <label>
            Nomor rekening / e-wallet
            <input
              value={form.account}
              maxLength={100}
              onChange={(event) => setForm((current) => ({ ...current, account: event.target.value }))}
              placeholder="Contoh: BCA 1234567890 a.n. Nama"
              disabled={!canWithdraw || submitting}
              required
            />
          </label>

          <button className="wallet-submit" type="submit" disabled={!canWithdraw || submitting}>
            {submitting ? 'Mengirim...' : 'Ajukan penarikan'}
          </button>
        </form>

        {!canWithdraw && (
          <p className="wallet-fine-print">
            Saldo belum mencapai batas minimal penarikan. Saldo bertambah dari upah tugas online
            atau pengembalian dana sengketa.
          </p>
        )}
        {Number(wallet.commission_percent) === 0 && (
          <p className="wallet-fine-print">Tanpa komisi platform: seluruh upah tugas masuk ke saldomu.</p>
        )}
        <p className="wallet-fine-print">
          Tugas dengan pembayaran cash tidak melewati Wallet karena upah dibayar langsung oleh pemilik tugas.
        </p>
      </section>

      <section className="wallet-panel">
        <div className="wallet-tabs" role="tablist" aria-label="Riwayat wallet">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'transactions'}
            className={tab === 'transactions' ? 'active' : ''}
            onClick={() => setTab('transactions')}
          >
            Transaksi
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'withdrawals'}
            className={tab === 'withdrawals' ? 'active' : ''}
            onClick={() => setTab('withdrawals')}
          >
            Penarikan
          </button>
        </div>

        {tab === 'transactions' ? (
          ledger.length ? (
            ledger.map((entry) => (
              <div className="wallet-history-row" key={entry.id}>
                <Link to={`/pekerjaan/${entry.taskId}`}>
                  <strong>{entry.title}</strong>
                  <small>{entry.note} · {formatDateTime(entry.date)}</small>
                </Link>
                <span className={`wallet-amount is-${entry.tone}`}>
                  {entry.amount > 0 ? '+' : entry.amount < 0 ? '−' : ''}
                  {formatRupiah(Math.abs(entry.amount))}
                </span>
              </div>
            ))
          ) : (
            <p className="wallet-empty">
              Belum ada transaksi online. Pendapatan muncul setelah pemilik tugas mengonfirmasi tugas selesai.
            </p>
          )
        ) : withdrawals.items.length ? (
          withdrawals.items.map((item) => (
            <div className="wallet-history-row" key={item.id}>
              <span>
                <strong>{formatRupiah(item.amount)}</strong>
                <small>
                  {DESTINATION_LABELS[item.destination_type] || item.destination_type} · {item.destination_account}
                  {' · '}
                  {formatDateTime(item.created_at)}
                </small>
              </span>
              <span className={`wallet-status ${item.status}`}>
                {WITHDRAWAL_STATUS[item.status] || item.status}
              </span>
            </div>
          ))
        ) : (
          <p className="wallet-empty">Belum ada permintaan penarikan.</p>
        )}

        {hasMore && (
          <div className="wallet-more">
            <button type="button" onClick={loadMore} disabled={loadingMore}>
              {loadingMore ? 'Memuat...' : 'Muat lebih banyak'}
            </button>
          </div>
        )}
      </section>
    </main>
  )
}

export default Wallet