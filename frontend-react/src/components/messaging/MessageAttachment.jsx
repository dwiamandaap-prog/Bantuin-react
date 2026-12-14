import { useEffect, useState } from 'react'
import { useToast } from '../../hooks/useToast'
import { fetchAttachmentBlob } from '../../services/chatApi'

export function formatFileSize(bytes) {
  const size = Number(bytes) || 0
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(0)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

export function fileIconClass(name = '') {
  const ext = name.split('.').pop()?.toLowerCase()
  if (ext === 'pdf') return 'bi-file-earmark-pdf'
  if (['doc', 'docx'].includes(ext)) return 'bi-file-earmark-word'
  if (['xls', 'xlsx'].includes(ext)) return 'bi-file-earmark-excel'
  if (['ppt', 'pptx'].includes(ext)) return 'bi-file-earmark-ppt'
  if (['jpg', 'jpeg', 'png', 'webp'].includes(ext)) return 'bi-file-earmark-image'
  return 'bi-file-earmark-text'
}

function MessageAttachment({ attachment }) {
  const toast = useToast()
  const [imageUrl, setImageUrl] = useState(null)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [lightbox, setLightbox] = useState(false)

  const path = attachment?.download_path
  const isImage = Boolean(attachment?.is_image)

  useEffect(() => {
    if (!path || !isImage) return undefined

    let active = true
    let objectUrl = null

    fetchAttachmentBlob(path)
      .then((blob) => {
        if (!active) return
        objectUrl = URL.createObjectURL(blob)
        setImageUrl(objectUrl)
      })
      .catch(() => {
        if (active) setFailed(true)
      })

    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [path, isImage])

  async function download() {
    setBusy(true)
    try {
      const blob = await fetchAttachmentBlob(path)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = attachment.name || 'lampiran'
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1500)
    } catch {
      toast.error('Lampiran gagal diunduh.')
    } finally {
      setBusy(false)
    }
  }

  if (!attachment) return null

  if (isImage) {
    return (
      <>
        {imageUrl ? (
          <button
            type="button"
            className="ct-image-btn"
            onClick={() => setLightbox(true)}
            aria-label={`Lihat gambar ${attachment.name}`}
          >
            <img src={imageUrl} alt={attachment.name} />
          </button>
        ) : (
          <div className="ct-image-placeholder">
            <i className={`bi ${failed ? 'bi-image-alt' : 'bi-hourglass-split'}`} aria-hidden="true"></i>
            <span>{failed ? 'Gambar gagal dimuat' : 'Memuat gambar...'}</span>
          </div>
        )}

        {lightbox && imageUrl && (
          <div className="ct-lightbox" role="dialog" aria-label="Pratinjau gambar" onClick={() => setLightbox(false)}>
            <img src={imageUrl} alt={attachment.name} onClick={(event) => event.stopPropagation()} />
            <div className="ct-lightbox-actions" onClick={(event) => event.stopPropagation()}>
              <button type="button" onClick={download} disabled={busy}>
                <i className="bi bi-download" aria-hidden="true"></i> Unduh
              </button>
              <button type="button" onClick={() => setLightbox(false)}>
                <i className="bi bi-x-lg" aria-hidden="true"></i> Tutup
              </button>
            </div>
          </div>
        )}
      </>
    )
  }

  return (
    <div className="ct-file">
      <i className={`bi ${fileIconClass(attachment.name)} ct-file-icon`} aria-hidden="true"></i>
      <div className="ct-file-meta">
        <strong title={attachment.name}>{attachment.name}</strong>
        <small>{formatFileSize(attachment.size)}</small>
      </div>
      <button
        type="button"
        className="ct-icon-btn"
        onClick={download}
        disabled={busy}
        aria-label={`Unduh ${attachment.name}`}
        title="Unduh"
      >
        <i className={`bi ${busy ? 'bi-hourglass-split' : 'bi-download'}`} aria-hidden="true"></i>
      </button>
    </div>
  )
}

export default MessageAttachment