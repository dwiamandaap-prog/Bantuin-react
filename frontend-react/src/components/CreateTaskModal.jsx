import { useEffect, useMemo, useState } from 'react'
import MapSearchBox from './MapSearchBox'
import TaskLocationPicker from './TaskLocationPicker'
import { useAuth } from '../hooks/useAuth'
import useTaskOptions from '../hooks/useTaskOptions'
import { useToast } from '../hooks/useToast'
import { createTask, updateTask } from '../services/api'
import { previewTask } from '../services/taskApi'
import { firstErrors } from '../utils/authValidation'
import { getSavedCampus } from '../utils/campus'
import { getCurrentCoordinates } from '../utils/geolocation'
import {
  formatRupiah,
  getUrgencyLabel,
  humanizeCategory,
} from '../utils/taskView'
import '../styles/campus.css'
import '../styles/create-post-modal.css'
import '../styles/auth-extra.css'
import '../styles/tasks.css'

const TOTAL_STEPS = 4

// Field BE -> langkah form (untuk melompat ke langkah yang bermasalah)
const FIELD_STEP = {
  title: 1,
  description: 1,
  category: 1,
  campus: 2,
  urgency: 2,
  pickup_lat: 2,
  pickup_lng: 2,
  pickup_label: 2,
  dropoff_lat: 2,
  dropoff_lng: 2,
  dropoff_label: 2,
  deadline_at: 2,
  final_price: 3,
  payment_method: 3,
}

function toPosition(lat, lng) {
  if (lat == null || lng == null || lat === '' || lng === '') return null

  const parsedLat = Number(lat)
  const parsedLng = Number(lng)

  return Number.isFinite(parsedLat) && Number.isFinite(parsedLng)
    ? { lat: parsedLat, lng: parsedLng }
    : null
}

// ISO -> nilai <input type="datetime-local"> (waktu setempat)
function toLocalInput(value) {
  if (!value) return ''

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  const pad = (number) => String(number).padStart(2, '0')

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function buildInitialForm(task) {
  return {
    title: task?.title ?? '',
    category: task?.category ?? '',
    campus: task?.campus ?? getSavedCampus(),
    description: task?.description ?? '',
    urgency: task?.urgency ?? '',
    pickupLabel: task?.pickup_label ?? '',
    dropoffLabel: task?.dropoff_label ?? '',
    deadlineAt: toLocalInput(task?.deadline_at),
    price: task?.final_price ? String(Math.round(Number(task.final_price))) : '',
    paymentMethod: task?.payment_method ?? 'midtrans',
  }
}

function CreateTaskModal({ task = null, onClose, onSaved }) {
  const isEdit = Boolean(task)
  const { user } = useAuth()
  const toast = useToast()
  const options = useTaskOptions()

  const [step, setStep] = useState(1)
  const [form, setForm] = useState(() => buildInitialForm(task))
  const [pickup, setPickup] = useState(() => toPosition(task?.pickup_lat, task?.pickup_lng))
  const [dropoff, setDropoff] = useState(() => toPosition(task?.dropoff_lat, task?.dropoff_lng))
  const [mapTarget, setMapTarget] = useState('pickup')
  const [mapNotice, setMapNotice] = useState({ type: '', text: '' })
  const [errors, setErrors] = useState({})
  const [preview, setPreview] = useState({ status: 'idle', data: null })
  const [submitting, setSubmitting] = useState(false)

  // Esc menutup form
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !submitting) onClose()
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose, submitting])

  // Pratinjau kategori (ML) + saran harga saat masuk langkah 3.
  useEffect(() => {
    if (step !== 3 || !pickup || !form.description.trim()) return undefined

    let active = true

    setPreview((current) => ({ ...current, status: 'loading' }))

    previewTask({
      description: form.description.trim(),
      category: form.category || undefined,
      urgency: form.urgency || undefined,
      pickup_lat: pickup.lat,
      pickup_lng: pickup.lng,
      dropoff_lat: dropoff?.lat,
      dropoff_lng: dropoff?.lng,
    })
      .then((data) => {
        if (active) setPreview({ status: 'ready', data })
      })
      .catch(() => {
        if (active) setPreview({ status: 'error', data: null })
      })

    return () => {
      active = false
    }
  }, [step, form.description, form.category, form.urgency, pickup, dropoff])

  const suggestedPrice = Number(preview.data?.suggested_price) || 0
  const effectivePrice = Number(form.price) || suggestedPrice

  // Aturan cash (tidak dilindungi escrow, jadi dibatasi)
  const cashBlockReason = useMemo(() => {
    const rules = options.cash

    if (!rules.enabled) return 'Pembayaran cash sedang dinonaktifkan.'
    if (effectivePrice > rules.max_price) {
      return `Cash hanya untuk upah maksimal ${formatRupiah(rules.max_price)}.`
    }
    if (Number(user?.trust_score ?? 0) < rules.min_requester_trust_score) {
      return 'Skor kepercayaanmu belum cukup untuk memakai pembayaran cash.'
    }

    return ''
  }, [options.cash, effectivePrice, user?.trust_score])

  function updateField(name, value) {
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  function handleMapPick(position) {
    if (mapTarget === 'pickup') {
      setPickup(position)
      setErrors((current) => ({ ...current, pickup: undefined }))
      setMapNotice({ type: 'success', text: 'Lokasi Pengambilan dipilih.' })
    } else {
      setDropoff(position)
      setErrors((current) => ({ ...current, dropoff: undefined }))
      setMapNotice({ type: 'success', text: 'Lokasi tujuan dipilih.' })
    }
  }

  // Hasil pencarian tempat: pindahkan titik, dan isi nama lokasi bila masih kosong.
  function handlePlaceSelect(place) {
    const position = { lat: place.lat, lng: place.lng }

    if (mapTarget === 'pickup') {
      setPickup(position)
      setErrors((current) => ({ ...current, pickup: undefined }))
      if (!form.pickupLabel.trim()) updateField('pickupLabel', place.name)
    } else {
      setDropoff(position)
      setErrors((current) => ({ ...current, dropoff: undefined }))
      if (!form.dropoffLabel.trim()) updateField('dropoffLabel', place.name)
    }

    setMapNotice({
      type: 'success',
      text: `Titik ${mapTarget === 'pickup' ? 'Pengambilan' : 'tujuan'} diatur ke “${place.name}”. Geser dengan mengklik peta bila kurang tepat.`,
    })
  }

  function clearDropoff() {
    setDropoff(null)
    setForm((current) => ({ ...current, dropoffLabel: '' }))
    setErrors((current) => ({ ...current, dropoff: undefined, dropoffLabel: undefined }))
    setMapNotice({ type: 'success', text: 'Lokasi tujuan dihapus.' })
  }

  async function handleUseCurrentLocation() {
    setMapNotice({ type: '', text: '' })

    try {
      const coordinates = await getCurrentCoordinates()
      handleMapPick(coordinates)
    } catch (error) {
      setMapNotice({ type: 'error', text: error.message })
    }
  }

  function validateStep(targetStep) {
    const found = {}

    if (targetStep === 1) {
      if (!form.title.trim()) found.title = 'Judul wajib diisi.'
      if (!form.description.trim()) found.description = 'Deskripsi wajib diisi.'
    }

    if (targetStep === 2) {
      if (!form.campus) found.campus = 'Pilih kampus lokasi tugas.'
      if (!pickup) found.pickup = 'Pilih lokasi Pengambilan pada peta.'
      if (!form.pickupLabel.trim()) found.pickupLabel = 'Nama lokasi Pengambilan wajib diisi.'

      // Nama tujuan dan titik peta satu paket: runner harus tahu koordinat pengantaran.
      const hasDropoffLabel = Boolean(form.dropoffLabel.trim())
      if (hasDropoffLabel && !dropoff) {
        found.dropoff = 'Tandai titik tujuan pada peta agar pelaksana tahu lokasi pengantaran yang tepat.'
      }
      if (dropoff && !hasDropoffLabel) {
        found.dropoffLabel = 'Nama lokasi tujuan wajib diisi bila titik tujuan dipilih.'
      }

      if (form.deadlineAt && new Date(form.deadlineAt).getTime() <= Date.now()) {
        found.deadlineAt = 'Batas waktu harus di masa depan.'
      }
    }

    if (targetStep === 3) {
      if (form.price && Number(form.price) < 1000) {
        found.price = 'Upah minimal Rp1.000.'
      }
      if (form.paymentMethod === 'cash' && cashBlockReason) {
        found.paymentMethod = cashBlockReason
      }
    }

    return found
  }

  function goNext() {
    const found = validateStep(step)

    if (Object.keys(found).length > 0) {
      setErrors((current) => ({ ...current, ...found }))
      return
    }

    setStep((current) => Math.min(TOTAL_STEPS, current + 1))
  }

  function buildPayload() {
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      campus: form.campus,
      payment_method: form.paymentMethod,
      pickup_lat: pickup.lat,
      pickup_lng: pickup.lng,
      pickup_label: form.pickupLabel.trim(),
      // Satu paket; null semuanya bila tujuan dikosongkan (menghapus koordinat lama saat edit).
      dropoff_label: dropoff ? form.dropoffLabel.trim() : null,
      dropoff_lat: dropoff ? dropoff.lat : null,
      dropoff_lng: dropoff ? dropoff.lng : null,
      deadline_at: form.deadlineAt ? new Date(form.deadlineAt).toISOString() : null,
    }

    // Kosong = biarkan ML yang menentukan (hanya saat membuat baru)
    if (form.category) payload.category = form.category
    if (form.urgency) payload.urgency = form.urgency
    if (form.price) payload.final_price = Number(form.price)

    return payload
  }

  async function handleSubmit(event) {
    event.preventDefault()

    // Pastikan semua langkah valid sebelum dikirim
    for (const stepToCheck of [1, 2, 3]) {
      const found = validateStep(stepToCheck)

      if (Object.keys(found).length > 0) {
        setErrors((current) => ({ ...current, ...found }))
        setStep(stepToCheck)
        return
      }
    }

    setSubmitting(true)

    try {
      const payload = buildPayload()

      const result = isEdit
        ? await updateTask(task.id, payload)
        : await createTask(payload)

      toast.success(result.message || (isEdit ? 'Tugas diperbarui.' : 'Tugas dipublikasikan.'))
      onSaved?.(result.task, { isEdit })
    } catch (error) {
      const serverErrors = firstErrors(error.errors)

      if (Object.keys(serverErrors).length > 0) {
        setErrors({
          title: serverErrors.title,
          description: serverErrors.description,
          category: serverErrors.category,
          campus: serverErrors.campus,
          deadlineAt: serverErrors.deadline_at,
          price: serverErrors.final_price,
          paymentMethod: serverErrors.payment_method,
          pickup: serverErrors.pickup_lat || serverErrors.pickup_lng,
          pickupLabel: serverErrors.pickup_label,
          dropoff: serverErrors.dropoff_lat || serverErrors.dropoff_lng,
          dropoffLabel: serverErrors.dropoff_label,
        })

        const stepsWithError = Object.keys(serverErrors)
          .map((field) => FIELD_STEP[field])
          .filter(Boolean)

        if (stepsWithError.length > 0) setStep(Math.min(...stepsWithError))
      }

      toast.error(error.message || 'Tugas gagal disimpan.')
    } finally {
      setSubmitting(false)
    }
  }

  function renderError(name) {
    return errors[name] ? (
      <small className="form-field-error" role="alert">{errors[name]}</small>
    ) : null
  }

  const cashRules = options.cash
  const detectedCategory = preview.data?.category
  const campusLabel = options.campuses.find((campus) => campus.value === form.campus)?.label

  return (
    <div className="modal-backdrop-custom" onClick={() => !submitting && onClose()}>
      <div
        className="create-modal"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-task-modal-title"
      >
        <div className="create-modal-header">
          <h5 id="create-task-modal-title">
            {isEdit ? 'Edit Tugas' : 'Minta Bantuan'}
          </h5>

          <button type="button" onClick={onClose} aria-label="Tutup formulir" disabled={submitting}>
            <i className="bi bi-x-lg"></i>
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="create-modal-body">
            <div className="create-step-indicator">
              <span>Langkah {step} dari {TOTAL_STEPS}</span>

              <div className="create-step-bars">
                {Array.from({ length: TOTAL_STEPS }, (_, index) => index + 1).map((item) => (
                  <span key={item} className={item <= step ? 'active' : ''} />
                ))}
              </div>
            </div>

            {/* LANGKAH 1: informasi */}
            <section hidden={step !== 1} className="create-form-step">
              <h6>Informasi tugas</h6>
              <p>Jelaskan bantuan yang kamu butuhkan.</p>

              <label htmlFor="task-title">Judul</label>
              <input
                id="task-title"
                type="text"
                value={form.title}
                onChange={(event) => updateField('title', event.target.value)}
                placeholder="Contoh: Titip beli makan siang"
                maxLength={255}
                aria-invalid={Boolean(errors.title)}
              />
              {renderError('title')}

              <label htmlFor="task-category">Kategori</label>
              <select
                id="task-category"
                value={form.category}
                onChange={(event) => updateField('category', event.target.value)}
              >
                <option value="">Otomatis (dikenali dari deskripsi)</option>
                {options.categories.map((category) => (
                  <option key={category} value={category}>
                    {humanizeCategory(category)}
                  </option>
                ))}
              </select>
              {renderError('category')}

              <label htmlFor="task-description">Deskripsi</label>
              <textarea
                id="task-description"
                rows="4"
                value={form.description}
                onChange={(event) => updateField('description', event.target.value)}
                placeholder="Jelaskan bantuan yang kamu butuhkan, termasuk detail barang atau jumlahnya..."
                maxLength={2000}
                aria-invalid={Boolean(errors.description)}
              />
              {renderError('description')}
            </section>

            {/* LANGKAH 2: kampus, lokasi & jadwal */}
            <section hidden={step !== 2} className="create-form-step">
              <h6>Lokasi dan jadwal</h6>
              <p>Pilih kampus, lalu tentukan titik lokasi tugas melalui peta.</p>

              <label htmlFor="task-campus">Kampus</label>
              <select
                id="task-campus"
                value={form.campus}
                onChange={(event) => updateField('campus', event.target.value)}
                aria-invalid={Boolean(errors.campus)}
              >
                <option value="">Pilih kampus</option>
                {options.campuses.map((campus) => (
                  <option key={campus.value} value={campus.value}>
                    {campus.label}
                  </option>
                ))}
              </select>
              {renderError('campus')}

              <label htmlFor="task-urgency">Tingkat urgensi</label>
              <select
                id="task-urgency"
                value={form.urgency}
                onChange={(event) => updateField('urgency', event.target.value)}
              >
                <option value="">Otomatis</option>
                <option value="low">{getUrgencyLabel('low')}</option>
                <option value="normal">{getUrgencyLabel('normal')}</option>
                <option value="high">{getUrgencyLabel('high')}</option>
              </select>

              <label htmlFor="task-pickup-label">Nama lokasi Pengambilan</label>
              <input
                id="task-pickup-label"
                type="text"
                value={form.pickupLabel}
                onChange={(event) => updateField('pickupLabel', event.target.value)}
                placeholder="Contoh: Kantin Fakultas Teknik"
                maxLength={255}
                aria-invalid={Boolean(errors.pickupLabel)}
              />
              {renderError('pickupLabel')}

              <label htmlFor="task-dropoff-label">Nama lokasi tujuan (opsional, wajib disertai titik di peta)</label>
              <input
                id="task-dropoff-label"
                type="text"
                value={form.dropoffLabel}
                onChange={(event) => updateField('dropoffLabel', event.target.value)}
                placeholder="Contoh: Kos Ketintang Madya, Gedung A10 Lantai 3"
                maxLength={255}
                aria-invalid={Boolean(errors.dropoffLabel)}
              />
              {renderError('dropoffLabel')}

              <div className="location-map-picker">
                <div className="location-map-heading">
                  <h6>Pilih titik pada peta</h6>
                  <p>Pilih jenis titik, lalu cari tempatnya atau klik langsung di peta.</p>
                </div>

                <div className="location-map-controls">
                  <button
                    type="button"
                    className={mapTarget === 'pickup' ? 'location-target-button active' : 'location-target-button'}
                    onClick={() => setMapTarget('pickup')}
                  >
                    <i className="bi bi-geo-alt"></i>
                    Pengambilan
                  </button>

                  <button
                    type="button"
                    className={mapTarget === 'dropoff' ? 'location-target-button active' : 'location-target-button'}
                    onClick={() => setMapTarget('dropoff')}
                  >
                    <i className="bi bi-flag"></i>
                    Tujuan
                  </button>
                </div>

                <MapSearchBox
                  campus={form.campus}
                  targetLabel={mapTarget === 'pickup' ? 'Pengambilan' : 'tujuan'}
                  onSelect={handlePlaceSelect}
                />

                <button type="button" className="current-location-button" onClick={handleUseCurrentLocation}>
                  <i className="bi bi-crosshair"></i>
                  Gunakan lokasi perangkat saya
                </button>

                {step === 2 && (
                  <TaskLocationPicker
                    pickup={pickup}
                    dropoff={dropoff}
                    target={mapTarget}
                    onPick={handleMapPick}
                  />
                )}

                <div className="selected-location-info">
                  <div>
                    <strong><i className="bi bi-geo-alt-fill"></i> Pengambilan</strong>
                    <span>{pickup ? `${pickup.lat.toFixed(6)}, ${pickup.lng.toFixed(6)}` : 'Belum dipilih'}</span>
                  </div>
                  <div>
                    <strong><i className="bi bi-flag-fill"></i> Tujuan</strong>
                    <span>{dropoff ? `${dropoff.lat.toFixed(6)}, ${dropoff.lng.toFixed(6)}` : 'Belum dipilih'}</span>
                  </div>
                </div>

                {dropoff && (
                  <button type="button" className="current-location-button" onClick={clearDropoff}>
                    <i className="bi bi-x-circle"></i>
                    Hapus titik tujuan
                  </button>
                )}

                {mapNotice.text && (
                  <p className={mapNotice.type === 'error' ? 'location-error-message' : 'location-success-message'}>
                    {mapNotice.text}
                  </p>
                )}

                {renderError('pickup')}
                {renderError('dropoff')}

                <small className="location-map-help">
                  Lokasi Pengambilan wajib dipilih. Lokasi tujuan opsional, tetapi bila diisi nama dan titik
                  di peta harus lengkap agar pelaksana tahu koordinat pengantaran sebelum mengambil tugas.
                  Pelaksana harus berada dalam radius 100 m dari tujuan (atau titik Pengambilan bila tujuan
                  kosong) saat menandai tugas selesai.
                </small>
              </div>

              <label htmlFor="task-deadline">Batas waktu (opsional)</label>
              <input
                id="task-deadline"
                type="datetime-local"
                value={form.deadlineAt}
                onChange={(event) => updateField('deadlineAt', event.target.value)}
                aria-invalid={Boolean(errors.deadlineAt)}
              />
              {renderError('deadlineAt')}
            </section>

            {/* LANGKAH 3: upah & pembayaran */}
            <section hidden={step !== 3} className="create-form-step">
              <h6>Upah dan pembayaran</h6>
              <p>Tentukan upah dan cara membayar pelaksana.</p>

              <div className="payment-total-preview" aria-live="polite">
                {preview.status === 'loading' && <span>Menganalisis tugasmu...</span>}

                {preview.status === 'error' && (
                  <span>Saran otomatis belum tersedia. Kamu tetap bisa mengisi upah sendiri.</span>
                )}

                {preview.status === 'ready' && (
                  <>
                    <span>
                      Kategori{' '}
                      <strong>{humanizeCategory(detectedCategory)}</strong>
                      {preview.data.category_source === 'ml' ? ' (terdeteksi otomatis)' : ''}
                    </span>
                    <span className="payment-total">
                      Saran upah <strong>{formatRupiah(suggestedPrice)}</strong>
                    </span>
                  </>
                )}
              </div>

              {preview.status === 'ready' && suggestedPrice > 0 && (
                <button
                  type="button"
                  className="task-use-suggestion"
                  onClick={() => updateField('price', String(Math.round(suggestedPrice)))}
                >
                  <i className="bi bi-magic"></i>
                  Pakai saran upah {formatRupiah(suggestedPrice)}
                </button>
              )}

              <label htmlFor="task-price">Upah untuk pelaksana (Rp)</label>
              <input
                id="task-price"
                type="number"
                min="1000"
                step="500"
                inputMode="numeric"
                value={form.price}
                onChange={(event) => updateField('price', event.target.value)}
                placeholder={suggestedPrice ? `Kosongkan untuk memakai saran (${formatRupiah(suggestedPrice)})` : 'Contoh: 10000'}
                aria-invalid={Boolean(errors.price)}
              />
              {renderError('price')}
              <small className="location-map-help">
                100% upah diterima pelaksana, tanpa potongan komisi.
              </small>

              <label id="payment-method-label">Cara pembayaran</label>
              <div className="payment-options" role="radiogroup" aria-labelledby="payment-method-label">
                <button
                  type="button"
                  role="radio"
                  aria-checked={form.paymentMethod === 'midtrans'}
                  className={`payment-option${form.paymentMethod === 'midtrans' ? ' selected' : ''}`}
                  onClick={() => updateField('paymentMethod', 'midtrans')}
                >
                  <strong><i className="bi bi-shield-check"></i> Online (disarankan)</strong>
                  <span>
                    Bayar via Midtrans setelah tugas diambil. Dana ditahan sistem dan baru
                    diteruskan ke pelaksana setelah kamu mengonfirmasi selesai.
                  </span>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={form.paymentMethod === 'cash'}
                  className={`payment-option${form.paymentMethod === 'cash' ? ' selected' : ''}${cashBlockReason ? ' is-limited' : ''}`}
                  onClick={() => updateField('paymentMethod', 'cash')}
                >
                  <strong><i className="bi bi-cash-coin"></i> Cash</strong>
                  <span>
                    Bayar tunai langsung ke pelaksana. Tugas langsung berstatus dikerjakan
                    begitu diambil. Tanpa perlindungan sistem, jadi hanya untuk upah sampai{' '}
                    {formatRupiah(cashRules.max_price)} dan akun dengan skor kepercayaan
                    minimal {cashRules.min_requester_trust_score}.
                  </span>
                  {cashBlockReason && <em>{cashBlockReason}</em>}
                </button>
              </div>
              {renderError('paymentMethod')}

              {form.paymentMethod === 'cash' && !cashBlockReason && (
                <p className="management-hint">
                  Pastikan kamu menyiapkan uang tunai. Sengketa pada tugas cash tidak
                  dapat dikembalikan dananya oleh sistem.
                </p>
              )}
            </section>

            {/* LANGKAH 4: tinjau */}
            <section hidden={step !== 4} className="create-form-step create-review-step">
              <h6>Periksa sebelum {isEdit ? 'menyimpan' : 'dipublikasikan'}</h6>
              <p>Pastikan informasi sudah benar. Kamu masih bisa kembali untuk mengubahnya.</p>

              <dl className="task-review-list">
                <div><dt>Judul</dt><dd>{form.title || '-'}</dd></div>
                <div>
                  <dt>Kategori</dt>
                  <dd>
                    {form.category
                      ? humanizeCategory(form.category)
                      : detectedCategory
                        ? `${humanizeCategory(detectedCategory)} (otomatis)`
                        : 'Otomatis'}
                  </dd>
                </div>
                <div><dt>Deskripsi</dt><dd>{form.description || '-'}</dd></div>
                <div><dt>Kampus</dt><dd>{campusLabel || '-'}</dd></div>
                <div><dt>Lokasi Pengambilan</dt><dd>{form.pickupLabel || '-'}</dd></div>
                {form.dropoffLabel && <div><dt>Lokasi tujuan</dt><dd>{form.dropoffLabel}</dd></div>}
                <div>
                  <dt>Batas waktu</dt>
                  <dd>{form.deadlineAt ? new Date(form.deadlineAt).toLocaleString('id-ID') : 'Fleksibel'}</dd>
                </div>
                <div>
                  <dt>Upah</dt>
                  <dd>{effectivePrice ? formatRupiah(effectivePrice) : 'Mengikuti saran sistem'}</dd>
                </div>
                <div>
                  <dt>Pembayaran</dt>
                  <dd>{form.paymentMethod === 'cash' ? 'Cash' : 'Online (Midtrans)'}</dd>
                </div>
              </dl>

              <div className="create-review-note">
                <i className="bi bi-check-circle" aria-hidden="true"></i>
                {isEdit
                  ? 'Perubahan hanya bisa dilakukan selama tugas belum diambil pelaksana.'
                  : 'Setelah dipublikasikan, tugas muncul di daftar dan pelaksana terdekat dengan skor tertinggi diberi tahu lebih dulu.'}
              </div>
            </section>
          </div>

          <div className="create-modal-footer">
            {step === 1 ? (
              <button type="button" className="cancel-button" onClick={onClose} disabled={submitting}>
                Batal
              </button>
            ) : (
              <button
                type="button"
                className="cancel-button"
                onClick={() => setStep((current) => Math.max(1, current - 1))}
                disabled={submitting}
              >
                Kembali
              </button>
            )}

            {step < TOTAL_STEPS ? (
              <button type="button" className="publish-button" onClick={goNext}>
                Lanjut
              </button>
            ) : (
              <button type="submit" className="publish-button" disabled={submitting}>
                {submitting ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Publikasikan'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}

export default CreateTaskModal