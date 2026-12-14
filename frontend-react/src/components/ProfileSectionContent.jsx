import '../styles/profile-layout.css'
import '../styles/profile-settings.css'

function ProfileSectionContent({ title, description, children }) {
  return (
    <section className="profile-settings-section">
      <header className="profile-settings-heading">
        <h3>{title}</h3>
        {description && <p>{description}</p>}
      </header>
      <div className="profile-settings-content">
        {children}
      </div>
    </section>
  )
}

export default ProfileSectionContent