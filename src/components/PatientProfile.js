import { useEffect, useMemo, useState } from "react";

const PROFILE_FIELDS = [
  "name",
  "phone",
  "dateOfBirth",
  "address",
  "medicalHistory",
];

export default function PatientProfile({
  patientToken,
  patient,
  onLogout,
  onProfileUpdated,
  onBackToBooking,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState({ name: "", phone: "" });
  const [profileData, setProfileData] = useState({
    name: patient?.name || "",
    email: patient?.email || "",
    phone: patient?.phone || "",
    dateOfBirth: patient?.dateOfBirth ? patient.dateOfBirth.split("T")[0] : "",
    address: patient?.address || "",
    medicalHistory: patient?.medicalHistory || "",
    updatedAt: patient?.updatedAt || "",
  });

  const profileCompletion = useMemo(() => {
    const completed = PROFILE_FIELDS.filter((field) => {
      const value = profileData[field];
      return value && String(value).trim().length > 0;
    }).length;

    return Math.round((completed / PROFILE_FIELDS.length) * 100);
  }, [profileData]);

  const loadProfile = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "http://localhost:5000/api/patient/profile",
        {
          headers: {
            Authorization: `Bearer ${patientToken}`,
          },
        },
      );

      const data = await response.json();

      if (!data.success) {
        setError(data.message || "Failed to load profile");
        return;
      }

      const loaded = data.patient || {};
      setProfileData({
        name: loaded.name || patient?.name || "",
        email: loaded.email || patient?.email || "",
        phone: loaded.phone || patient?.phone || "",
        dateOfBirth: loaded.dateOfBirth ? loaded.dateOfBirth.split("T")[0] : "",
        address: loaded.address || "",
        medicalHistory: loaded.medicalHistory || "",
        updatedAt: loaded.updatedAt || "",
      });
    } catch (err) {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (patientToken) {
      loadProfile();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patientToken]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setProfileData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (fieldErrors[name]) {
      setFieldErrors((previous) => ({
        ...previous,
        [name]: "",
      }));
    }
  };

  const handleSave = async () => {
    const nextErrors = { name: "", phone: "" };
    if (profileData.name.trim().length < 2) {
      nextErrors.name = "Name must contain at least 2 characters.";
    }

    if (
      profileData.phone &&
      !/^\+?\d{10,12}$/.test(profileData.phone.replace(/[\s-]/g, ""))
    ) {
      nextErrors.phone =
        "Phone must contain 10 to 12 digits (optional + prefix).";
    }

    setFieldErrors(nextErrors);
    if (nextErrors.name || nextErrors.phone) {
      setError("Please fix the highlighted fields.");
      return;
    }

    setError("");
    setSuccessMessage("");
    setSaving(true);

    try {
      const response = await fetch(
        "http://localhost:5000/api/patient/profile",
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${patientToken}`,
          },
          body: JSON.stringify({
            name: profileData.name,
            phone: profileData.phone,
            dateOfBirth: profileData.dateOfBirth || undefined,
            address: profileData.address,
            medicalHistory: profileData.medicalHistory,
          }),
        },
      );

      const data = await response.json();

      if (!data.success) {
        setError(data.message || "Failed to update profile");
        return;
      }

      const updated = data.patient || {};
      const syncedProfile = {
        name: updated.name || profileData.name,
        email: updated.email || profileData.email,
        phone: updated.phone || profileData.phone,
        dateOfBirth: updated.dateOfBirth
          ? updated.dateOfBirth.split("T")[0]
          : profileData.dateOfBirth,
        address: updated.address || profileData.address,
        medicalHistory: updated.medicalHistory || profileData.medicalHistory,
        updatedAt: updated.updatedAt || new Date().toISOString(),
      };

      setProfileData(syncedProfile);
      setSuccessMessage("Profile updated successfully.");
      setIsEditing(false);
      onProfileUpdated?.(syncedProfile);
      setTimeout(() => setSuccessMessage(""), 2500);
    } catch (err) {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const formatDateTime = (dateValue) => {
    if (!dateValue) return "-";
    const parsed = new Date(dateValue);
    if (Number.isNaN(parsed.getTime())) return "-";
    return parsed.toLocaleString();
  };

  return (
    <div className="profile-container">
      <div className="profile-card">
        <div className="profile-header">
          <div>
            <p className="section-kicker">Patient management</p>
            <h2>Patient Profile</h2>
            <p className="profile-completion">
              Profile completion: {profileCompletion}%
            </p>
          </div>
          <div className="profile-header-actions">
            <button
              type="button"
              onClick={loadProfile}
              className="ghost-btn"
              disabled={loading || saving}
            >
              Refresh
            </button>
            {onBackToBooking && (
              <button
                type="button"
                onClick={onBackToBooking}
                className="ghost-btn"
                disabled={loading || saving}
              >
                Back to Booking
              </button>
            )}
            <button
              type="button"
              onClick={onLogout}
              className="btn btn-secondary"
              disabled={loading || saving}
            >
              Logout
            </button>
          </div>
        </div>

        <div className="profile-summary-grid">
          <div className="profile-summary-item">
            <span>Name</span>
            <strong>{profileData.name || "Not set"}</strong>
          </div>
          <div className="profile-summary-item">
            <span>Email</span>
            <strong>{profileData.email || "Not set"}</strong>
          </div>
          <div className="profile-summary-item">
            <span>Phone</span>
            <strong>{profileData.phone || "Not set"}</strong>
          </div>
          <div className="profile-summary-item">
            <span>Last updated</span>
            <strong>{formatDateTime(profileData.updatedAt)}</strong>
          </div>
        </div>

        {error && <div className="error-message">{error}</div>}
        {successMessage && (
          <div className="success-message">{successMessage}</div>
        )}
        {loading && <div className="profile-loading">Loading profile...</div>}

        <div className="profile-content">
          {!isEditing ? (
            <div className="profile-view">
              <div className="profile-field">
                <label>Name</label>
                <p>{profileData.name}</p>
              </div>
              <div className="profile-field">
                <label>Email</label>
                <p>{profileData.email}</p>
              </div>
              <div className="profile-field">
                <label>Phone</label>
                <p>{profileData.phone}</p>
              </div>
              <div className="profile-field">
                <label>Date of Birth</label>
                <p>{profileData.dateOfBirth || "Not specified"}</p>
              </div>
              <div className="profile-field">
                <label>Address</label>
                <p>{profileData.address || "Not specified"}</p>
              </div>
              <div className="profile-field">
                <label>Medical History</label>
                <p>{profileData.medicalHistory || "Not specified"}</p>
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="btn btn-primary"
                  disabled={loading || saving}
                >
                  Edit Profile
                </button>
                <button
                  type="button"
                  onClick={loadProfile}
                  className="btn btn-secondary"
                  disabled={loading || saving}
                >
                  Reload
                </button>
              </div>
            </div>
          ) : (
            <div className="profile-edit">
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="name">Name</label>
                  <input
                    id="name"
                    type="text"
                    name="name"
                    value={profileData.name}
                    onChange={handleChange}
                    disabled={saving}
                  />
                  {fieldErrors.name && (
                    <p className="field-hint error-text">{fieldErrors.name}</p>
                  )}
                </div>
                <div className="form-group">
                  <label htmlFor="phone">Phone</label>
                  <input
                    id="phone"
                    type="tel"
                    name="phone"
                    value={profileData.phone}
                    onChange={handleChange}
                    disabled={saving}
                  />
                  {fieldErrors.phone && (
                    <p className="field-hint error-text">{fieldErrors.phone}</p>
                  )}
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="dateOfBirth">Date of Birth</label>
                <input
                  id="dateOfBirth"
                  type="date"
                  name="dateOfBirth"
                  value={profileData.dateOfBirth}
                  onChange={handleChange}
                  disabled={saving}
                />
              </div>

              <div className="form-group">
                <label htmlFor="address">Address</label>
                <input
                  id="address"
                  type="text"
                  name="address"
                  value={profileData.address}
                  onChange={handleChange}
                  placeholder="Your address"
                  disabled={saving}
                />
              </div>

              <div className="form-group">
                <label htmlFor="medicalHistory">Medical History</label>
                <textarea
                  id="medicalHistory"
                  name="medicalHistory"
                  value={profileData.medicalHistory}
                  onChange={handleChange}
                  placeholder="Any relevant medical conditions or allergies"
                  rows="4"
                  disabled={saving}
                />
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  onClick={handleSave}
                  className="btn btn-primary"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    loadProfile();
                  }}
                  className="btn btn-secondary"
                  disabled={saving}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
