import { Link } from 'react-router-dom'
import unesaCampus from '../assets/unesa-campus.png'
import '../styles/auth.css'

function AuthLayout({ eyebrow, title, description, children, switchText, switchLink, switchLabel }) {
  return (
    <main className="auth-page">
      <section className="auth-brand-panel">
        <img
          className="auth-campus-image"
          src={unesaCampus}
          alt=""
          aria-hidden="true"
        />
        <Link className="auth-brand" to="/" aria-label="Bantuin, kembali ke beranda">
          <img src="/favicon.svg" alt="" />
          <span className="auth-brand-text">
            Bantu<span>in.</span>
          </span>
        </Link>
        <div className="auth-brand-message">
          <h1>Ada perlu?<br />Bantuin aja!</h1>
          <p>
            Terhubung dengan mahasiswa UNESA untuk saling membantu dan
            mendapatkan pengalaman baru.
          </p>
        </div>
      </section>

      <section className="auth-form-panel">
        <div className="auth-form-wrap">
          <p className="auth-eyebrow">{eyebrow}</p>
          <h2>{title}</h2>
          <p className="auth-intro">{description}</p>

          {children}

          <p className="auth-switch">
            {switchText}{' '}
            <Link to={switchLink}>{switchLabel}</Link>
          </p>
        </div>
      </section>
    </main>
  )
}

export default AuthLayout
