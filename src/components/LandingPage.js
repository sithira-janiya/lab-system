export default function LandingPage({
  onPatientLogin,
  onGuestAccess,
  onAdminAccess,
}) {
  return (
    <div className="landing-page">
      <div className="landing-content">
        <div className="hero-section">
          <h1>Lab Management System</h1>
          <p>Book your laboratory tests online with ease</p>
        </div>

        <div className="access-options">
          <div className="option-card patient-card">
            <h2>Patient Portal</h2>
            <p>Existing patients: Log in to your account and manage bookings</p>
            <button onClick={onPatientLogin} className="btn btn-primary">
              Patient Login
            </button>
          </div>

          <div className="option-card guest-card">
            <h2>Guest Access</h2>
            <p>
              Browse available tests and create bookings without registration
            </p>
            <button onClick={onGuestAccess} className="btn btn-secondary">
              Continue as Guest
            </button>
          </div>

          <div className="option-card admin-card">
            <h2>Admin Portal</h2>
            <p>Manage tests and view all bookings</p>
            <button onClick={onAdminAccess} className="btn btn-danger">
              Admin Login
            </button>
          </div>
        </div>

        <div className="landing-footer">
          <p>
            New patient? Create an account from the login page to get started.
          </p>
        </div>
      </div>
    </div>
  );
}
