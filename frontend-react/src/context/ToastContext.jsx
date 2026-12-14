import { createContext, useCallback, useMemo, useRef, useState } from 'react'
import '../styles/toast.css'

export const ToastContext = createContext(null)

const ICONS = {
  success: 'bi-check-circle-fill',
  error: 'bi-exclamation-octagon-fill',
  info: 'bi-info-circle-fill',
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const nextId = useRef(1)

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const push = useCallback(
    (type, message, duration = 5000) => {
      const id = nextId.current++

      setToasts((current) => [...current.slice(-3), { id, type, message }])

      if (duration > 0) {
        window.setTimeout(() => dismiss(id), duration)
      }

      return id
    },
    [dismiss],
  )

  const api = useMemo(
    () => ({
      success: (message, duration) => push('success', message, duration),
      error: (message, duration) => push('error', message, duration ?? 7000),
      info: (message, duration) => push('info', message, duration),
      dismiss,
    }),
    [push, dismiss],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}

      <div className="toast-region" aria-live="polite" aria-atomic="false">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`toast toast-${toast.type}`}
            role={toast.type === 'error' ? 'alert' : 'status'}
          >
            <i className={`bi ${ICONS[toast.type]}`} aria-hidden="true"></i>
            <span>{toast.message}</span>
            <button
              type="button"
              className="toast-close"
              aria-label="Tutup pesan"
              onClick={() => dismiss(toast.id)}
            >
              <i className="bi bi-x-lg" aria-hidden="true"></i>
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}