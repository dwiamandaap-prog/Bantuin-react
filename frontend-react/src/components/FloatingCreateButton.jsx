import { createPortal } from 'react-dom'
import '../styles/floating.css'

// Tombol "+" ala X/Threads. Dirender lewat portal ke <body> agar posisi fixed
// tidak terpengaruh transform/overflow pada elemen layout.
function FloatingCreateButton({ onClick }) {
  return createPortal(
    <button
      type="button"
      className="fab-plus"
      onClick={onClick}
      aria-label="Minta bantuan: buat tugas baru"
      title="Minta Bantuan"
    >
      <i className="bi bi-plus-lg" aria-hidden="true"></i>
    </button>,
    document.body,
  )
}

export default FloatingCreateButton