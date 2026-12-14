import { useState } from 'react'

function AuthPasswordField({
  label,
  name,
  autoComplete,
  placeholder = 'Minimal 8 karakter',
  onInput,
}) {
  const [isVisible, setIsVisible] = useState(false)

  return (
    <label>
      <span>{label}</span>
      <span className="auth-password-field">
        <input
          autoComplete={autoComplete}
          minLength={8}
          name={name}
          onInput={onInput}
          placeholder={placeholder}
          required
          type={isVisible ? 'text' : 'password'}
        />
        <button
          type="button"
          className="auth-password-toggle"
          onClick={() => setIsVisible((visible) => !visible)}
          aria-label={isVisible ? `Sembunyikan ${label.toLowerCase()}` : `Tampilkan ${label.toLowerCase()}`}
        >
          <i className={`bi ${isVisible ? 'bi-eye-slash' : 'bi-eye'}`}></i>
        </button>
      </span>
    </label>
  )
}

export default AuthPasswordField
