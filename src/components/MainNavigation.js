export default function MainNavigation({
  currentPage,
  onNavigate,
  isPatientAuthenticated,
  isAdminAuthenticated,
  hasPendingPayment,
  onPatientLogout,
  onAdminLogout,
}) {
  const navItems = [
    { key: "landing", label: "Home" },
    { key: "guest", label: "Browse Tests" },
    {
      key: isPatientAuthenticated ? "patient-portal" : "patient-login",
      label: isPatientAuthenticated ? "Patient Portal" : "Patient Login",
    },
    { key: "patient-register", label: "Register" },
    {
      key: "payment",
      label: "Payment",
      disabled: !hasPendingPayment,
    },
    {
      key: isAdminAuthenticated ? "admin-portal" : "admin-login",
      label: isAdminAuthenticated ? "Admin Dashboard" : "Admin Login",
    },
  ];

  return (
    <header className="main-nav">
      <div className="main-nav-brand">
        <span className="brand-kicker">Lab Management</span>
        <strong>System</strong>
      </div>

      <nav className="main-nav-links" aria-label="Primary navigation">
        {navItems.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`nav-link ${currentPage === item.key ? "active" : ""}`}
            onClick={() => onNavigate(item.key)}
            disabled={item.disabled}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="main-nav-actions">
        {isPatientAuthenticated && (
          <button type="button" className="ghost-btn" onClick={onPatientLogout}>
            Patient Logout
          </button>
        )}
        {isAdminAuthenticated && (
          <button type="button" className="ghost-btn" onClick={onAdminLogout}>
            Admin Logout
          </button>
        )}
      </div>
    </header>
  );
}
