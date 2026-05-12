import { useCallback, useEffect, useMemo, useState } from "react";
import "./App.css";

// Import components
import LandingPage from "./components/LandingPage";
import LoginPage from "./components/LoginPage";
import MainNavigation from "./components/MainNavigation";
import PaymentGateway from "./components/PaymentGateway";
import RegisterPage from "./components/RegisterPage";
import PatientProfile from "./components/PatientProfile";

const lkrFormatter = new Intl.NumberFormat("en-LK", {
  style: "currency",
  currency: "LKR",
  maximumFractionDigits: 0,
});

const initialBooking = {
  patientName: "",
  phone: "",
  preferredDate: "",
  notes: "",
};

const initialTestForm = {
  name: "",
  price: "",
  category: "",
  description: "",
};

const initialAdminCredentials = {
  username: "",
  password: "",
};

const ADMIN_UNAUTHORIZED_MESSAGE =
  "Unauthorized. Invalid or missing admin token.";

function App() {
  // ==================== Page/View State ====================
  const [currentPage, setCurrentPage] = useState("landing"); // landing, patient-login, patient-register, guest, patient-portal, patient-profile, payment, admin-login, admin-portal
  const [showPatientProfile, setShowPatientProfile] = useState(false);
  const [pendingPayment, setPendingPayment] = useState(null);

  // ==================== Patient Auth State ====================
  const [patientToken, setPatientToken] = useState(
    () => localStorage.getItem("lab_patient_token") || "",
  );
  const [patientData, setPatientData] = useState(() => ({
    id: localStorage.getItem("lab_patient_id") || "",
    name: localStorage.getItem("lab_patient_name") || "",
    email: localStorage.getItem("lab_patient_email") || "",
    phone: localStorage.getItem("lab_patient_phone") || "",
  }));

  // ==================== Admin Auth State ====================
  const [adminToken, setAdminToken] = useState(
    () => localStorage.getItem("lab_admin_token") || "",
  );

  // ==================== Data State ====================
  const [tests, setTests] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [patientBookings, setPatientBookings] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedTest, setSelectedTest] = useState(null);
  const [status, setStatus] = useState({ type: "idle", message: "" });
  const [loading, setLoading] = useState(false);
  const [testsLoading, setTestsLoading] = useState(false);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [patientHistoryLoading, setPatientHistoryLoading] = useState(false);
  const [adminLoading, setAdminLoading] = useState(false);

  // ==================== Form State ====================
  const [booking, setBooking] = useState(initialBooking);
  const [bookingFormErrors, setBookingFormErrors] = useState({
    preferredDate: "",
    phone: "",
  });
  const [testForm, setTestForm] = useState(initialTestForm);
  const [editingTestId, setEditingTestId] = useState("");
  const [adminCredentials, setAdminCredentials] = useState(
    initialAdminCredentials,
  );

  // ==================== Filter & Pagination State ====================
  const [bookingFilters, setBookingFilters] = useState({
    status: "All",
    date: "",
  });
  const [bookingPagination, setBookingPagination] = useState({
    page: 1,
    limit: 5,
    total: 0,
    totalPages: 1,
  });
  const [patientHistoryFilters, setPatientHistoryFilters] = useState({
    status: "All",
    dateFrom: "",
    dateTo: "",
  });
  const [patientHistoryPagination, setPatientHistoryPagination] = useState({
    page: 1,
    limit: 5,
    total: 0,
    totalPages: 1,
  });

  // ==================== Derived State ====================
  const isPatientAuthenticated = Boolean(patientToken);
  const isAdminAuthenticated = Boolean(adminToken);
  const hasPatientPhone = Boolean(patientData.phone?.trim());

  // ==================== Utility Functions ====================
  const showStatus = useCallback(
    (type, message) => setStatus({ type, message }),
    [],
  );

  const isValidPreferredDate = (value = "") => {
    if (!value) return false;
    const selected = new Date(value);
    if (Number.isNaN(selected.getTime())) return false;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    selected.setHours(0, 0, 0, 0);

    return selected >= today;
  };

  const formatDateForUI = (dateValue) => {
    const parsed = new Date(dateValue);
    if (Number.isNaN(parsed.getTime())) return "-";
    return parsed.toLocaleDateString();
  };

  const formatLkr = (value) => lkrFormatter.format(Number(value) || 0);

  const isValidTestPrice = (value) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0;
  };

  const getEntityId = (item) => item?._id || item?.id || "";

  const authHeaders = useCallback(() => {
    const headers = {};
    if (isAdminAuthenticated) {
      headers.Authorization = `Bearer ${adminToken}`;
    } else if (isPatientAuthenticated) {
      headers.Authorization = `Bearer ${patientToken}`;
    }
    return headers;
  }, [isAdminAuthenticated, adminToken, isPatientAuthenticated, patientToken]);

  const handleAdminSessionExpired = useCallback(() => {
    setAdminToken("");
    localStorage.removeItem("lab_admin_token");
    setBookings([]);
    setCurrentPage("admin-login");
    showStatus("error", "Admin session expired. Please log in again.");
  }, [showStatus]);

  const isAdminUnauthorizedResponse = (response, payload) =>
    response.status === 401 && payload?.message === ADMIN_UNAUTHORIZED_MESSAGE;

  const handleNavigate = useCallback(
    (nextPage) => {
      if (nextPage === "payment" && !pendingPayment) {
        showStatus("error", "There is no pending payment to open.");
        return;
      }

      if (
        nextPage === "patient-portal" &&
        !isPatientAuthenticated &&
        currentPage !== "patient-login" &&
        currentPage !== "patient-register"
      ) {
        setCurrentPage("patient-login");
        showStatus("error", "Please log in with a patient account first.");
        return;
      }

      if (nextPage === "admin-portal" && !isAdminAuthenticated) {
        setCurrentPage("admin-login");
        showStatus("error", "Please log in as admin first.");
        return;
      }

      setShowPatientProfile(false);
      setCurrentPage(nextPage);
    },
    [
      currentPage,
      isAdminAuthenticated,
      isPatientAuthenticated,
      pendingPayment,
      showStatus,
    ],
  );

  // ==================== Fetch Tests ====================
  const fetchTests = useCallback(async () => {
    try {
      setTestsLoading(true);
      const url = new URL("http://localhost:5000/api/tests");
      if (search) {
        url.searchParams.append("search", search);
      }

      const response = await fetch(url.toString());
      const data = await response.json();

      if (data.success) {
        setTests(data.data);
      } else {
        showStatus("error", data.message || "Failed to fetch tests");
      }
    } catch (error) {
      showStatus("error", "Failed to fetch tests");
    } finally {
      setTestsLoading(false);
    }
  }, [search, showStatus]);

  // ==================== Fetch Bookings ====================
  const fetchBookings = useCallback(async () => {
    if (!isAdminAuthenticated) return;

    try {
      setBookingsLoading(true);
      const url = new URL("http://localhost:5000/api/bookings");
      url.searchParams.append("page", bookingPagination.page);
      url.searchParams.append("limit", bookingPagination.limit);

      if (bookingFilters.status !== "All") {
        url.searchParams.append("status", bookingFilters.status);
      }

      if (bookingFilters.date) {
        url.searchParams.append("date", bookingFilters.date);
      }

      const response = await fetch(url.toString(), {
        headers: authHeaders(),
      });

      const data = await response.json();

      if (isAdminUnauthorizedResponse(response, data)) {
        handleAdminSessionExpired();
        return;
      }

      if (data.success) {
        setBookings(data.data);
        setBookingPagination((prev) => ({
          ...prev,
          total: data.pagination.total,
          totalPages: data.pagination.totalPages,
        }));
      } else {
        showStatus("error", data.message || "Failed to fetch bookings");
      }
    } catch (error) {
      showStatus("error", "Failed to fetch bookings");
    } finally {
      setBookingsLoading(false);
    }
  }, [
    isAdminAuthenticated,
    bookingPagination.page,
    bookingPagination.limit,
    bookingFilters,
    authHeaders,
    showStatus,
    handleAdminSessionExpired,
  ]);

  const fetchPatientBookings = useCallback(async () => {
    if (!isPatientAuthenticated || !patientToken) return;

    try {
      setPatientHistoryLoading(true);
      const url = new URL("http://localhost:5000/api/patient/bookings");
      url.searchParams.append("page", patientHistoryPagination.page);
      url.searchParams.append("limit", patientHistoryPagination.limit);

      if (patientHistoryFilters.status !== "All") {
        url.searchParams.append("status", patientHistoryFilters.status);
      }

      if (patientHistoryFilters.dateFrom) {
        url.searchParams.append("dateFrom", patientHistoryFilters.dateFrom);
      }

      if (patientHistoryFilters.dateTo) {
        url.searchParams.append("dateTo", patientHistoryFilters.dateTo);
      }

      const response = await fetch(url.toString(), {
        headers: {
          Authorization: `Bearer ${patientToken}`,
        },
      });

      const data = await response.json();
      if (data.success) {
        setPatientBookings(data.data || []);
        setPatientHistoryPagination((previous) => ({
          ...previous,
          total: data.pagination?.total || 0,
          totalPages: data.pagination?.totalPages || 1,
        }));
      }
    } catch (error) {
      showStatus("error", "Failed to fetch booking history");
    } finally {
      setPatientHistoryLoading(false);
    }
  }, [
    isPatientAuthenticated,
    patientToken,
    patientHistoryPagination.page,
    patientHistoryPagination.limit,
    patientHistoryFilters,
    showStatus,
  ]);

  // ==================== Effect Hooks ====================
  useEffect(() => {
    fetchTests();
  }, [fetchTests]);

  useEffect(() => {
    if (isAdminAuthenticated) {
      fetchBookings();
    }
  }, [isAdminAuthenticated, fetchBookings]);

  useEffect(() => {
    if (isPatientAuthenticated && currentPage === "patient-portal") {
      fetchPatientBookings();
    }
  }, [isPatientAuthenticated, currentPage, fetchPatientBookings]);

  // ==================== Navigation Functions ====================
  const handlePatientLogin = (response) => {
    setPatientToken(response.token);
    setPatientData({
      id: response.patient.id,
      name: response.patient.name,
      email: response.patient.email,
      phone: response.patient.phone || "",
    });
    setShowPatientProfile(false);
    setCurrentPage("patient-portal");
    localStorage.setItem("lab_patient_email", response.patient.email || "");
    showStatus("success", `Welcome back, ${response.patient.name}!`);
  };

  const handlePatientLogout = () => {
    setPatientToken("");
    setPatientData({ id: "", name: "", email: "", phone: "" });
    setPendingPayment(null);
    setPatientBookings([]);
    setShowPatientProfile(false);
    localStorage.removeItem("lab_patient_token");
    localStorage.removeItem("lab_patient_id");
    localStorage.removeItem("lab_patient_name");
    localStorage.removeItem("lab_patient_email");
    localStorage.removeItem("lab_patient_phone");
    setCurrentPage("landing");
    showStatus("success", "Logged out successfully");
  };

  const handleAdminLogin = async () => {
    setAdminLoading(true);
    showStatus("idle", "");

    try {
      const response = await fetch("http://localhost:5000/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(adminCredentials),
      });

      const data = await response.json();

      if (!data.success) {
        showStatus("error", data.message || "Invalid credentials");
        return;
      }

      setAdminToken(data.token);
      localStorage.setItem("lab_admin_token", data.token);
      setAdminCredentials(initialAdminCredentials);
      setCurrentPage("admin-portal");
      showStatus("success", "Admin login successful");
    } catch (error) {
      showStatus("error", "Admin login failed");
    } finally {
      setAdminLoading(false);
    }
  };

  const handleAdminLogout = () => {
    setAdminToken("");
    localStorage.removeItem("lab_admin_token");
    setBookings([]);
    setCurrentPage("landing");
    showStatus("success", "Admin logged out");
  };

  const handleProfileUpdated = (updatedProfile) => {
    setPatientData((previous) => ({
      ...previous,
      name: updatedProfile.name || previous.name,
      email: updatedProfile.email || previous.email,
      phone: updatedProfile.phone || previous.phone,
    }));

    if (updatedProfile.phone) {
      localStorage.setItem("lab_patient_phone", updatedProfile.phone);
    }

    if (updatedProfile.name) {
      setPendingPayment((previous) =>
        previous
          ? {
              ...previous,
              patientName: updatedProfile.name || previous.patientName,
            }
          : previous,
      );
    }
  };

  const handleCompletePayment = async (paymentMethod) => {
    if (!pendingPayment?.bookingId) {
      showStatus("error", "No payment session found.");
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/bookings/${pendingPayment.bookingId}/payment`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...authHeaders(),
          },
          body: JSON.stringify({ paymentMethod }),
        },
      );

      const data = await response.json();

      if (!data.success) {
        showStatus("error", data.message || "Failed to complete payment");
        return;
      }

      setPendingPayment(null);
      setBooking(initialBooking);
      setSelectedTest(null);
      fetchPatientBookings();
      setCurrentPage("patient-portal");
      showStatus("success", "Payment completed and booking confirmed.");
    } catch (error) {
      showStatus("error", "Failed to complete payment");
    }
  };

  // ==================== Test Management ====================
  const handleAddTest = async () => {
    if (testForm.name.trim().length < 2) {
      showStatus("error", "Test name must contain at least 2 characters.");
      return;
    }

    if (!isValidTestPrice(testForm.price)) {
      showStatus("error", "Test price must be greater than 0.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("http://localhost:5000/api/tests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify(testForm),
      });

      const data = await response.json();

      if (isAdminUnauthorizedResponse(response, data)) {
        handleAdminSessionExpired();
        return;
      }

      if (data.success) {
        setTests([...tests, data.data]);
        setTestForm(initialTestForm);
        showStatus("success", "Test added successfully");
      } else {
        showStatus("error", data.message || "Failed to add test");
      }
    } catch (error) {
      showStatus("error", "Failed to add test");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateTest = async () => {
    if (!editingTestId) return;

    if (testForm.name.trim().length < 2) {
      showStatus("error", "Test name must contain at least 2 characters.");
      return;
    }

    if (!isValidTestPrice(testForm.price)) {
      showStatus("error", "Test price must be greater than 0.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `http://localhost:5000/api/tests/${editingTestId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...authHeaders(),
          },
          body: JSON.stringify(testForm),
        },
      );

      const data = await response.json();

      if (isAdminUnauthorizedResponse(response, data)) {
        handleAdminSessionExpired();
        return;
      }

      if (data.success) {
        setTests(
          tests.map((t) => (getEntityId(t) === editingTestId ? data.data : t)),
        );
        setTestForm(initialTestForm);
        setEditingTestId("");
        showStatus("success", "Test updated successfully");
      } else {
        showStatus("error", data.message || "Failed to update test");
      }
    } catch (error) {
      showStatus("error", "Failed to update test");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTest = async (testId) => {
    if (!window.confirm("Are you sure you want to delete this test?")) return;

    try {
      const response = await fetch(
        `http://localhost:5000/api/tests/${testId}`,
        {
          method: "DELETE",
          headers: authHeaders(),
        },
      );

      const data = await response.json();

      if (isAdminUnauthorizedResponse(response, data)) {
        handleAdminSessionExpired();
        return;
      }

      if (data.success) {
        setTests(tests.filter((t) => getEntityId(t) !== testId));
        showStatus("success", "Test deleted successfully");
      } else {
        showStatus("error", data.message || "Failed to delete test");
      }
    } catch (error) {
      showStatus("error", "Failed to delete test");
    }
  };

  // ==================== Booking Management ====================
  const handleCreateBooking = async (e) => {
    e.preventDefault();
    setBookingFormErrors({ preferredDate: "", phone: "" });

    if (!isPatientAuthenticated) {
      showStatus(
        "error",
        "Please log in with a patient profile to book a test.",
      );
      return;
    }

    if (!selectedTest) {
      showStatus("error", "Please select a test");
      return;
    }

    if (!hasPatientPhone) {
      setBookingFormErrors((previous) => ({
        ...previous,
        phone: "Please update your profile with a valid phone number.",
      }));
      showStatus("error", "Add a valid phone number in your profile first.");
      return;
    }

    if (!booking.preferredDate) {
      setBookingFormErrors((previous) => ({
        ...previous,
        preferredDate: "Preferred date is required.",
      }));
      showStatus("error", "Please fill all required fields");
      return;
    }

    if (!isValidPreferredDate(booking.preferredDate)) {
      setBookingFormErrors((previous) => ({
        ...previous,
        preferredDate: "Choose today or a future date.",
      }));
      showStatus("error", "Please select a valid future date");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("http://localhost:5000/api/bookings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({
          patientName: patientData.name,
          phone: patientData.phone,
          testId: getEntityId(selectedTest),
          testName: selectedTest.name,
          preferredDate: booking.preferredDate,
          notes: booking.notes,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setBooking(initialBooking);
        setPendingPayment({
          bookingId: data.data._id || data.data.id,
          patientName: data.data.patientName,
          testName: data.data.testName,
          amount: data.data.amount,
          preferredDate: data.data.preferredDate,
          paymentStatus: data.data.paymentStatus || "Pending",
        });
        setCurrentPage("payment");
        showStatus(
          "success",
          `Booking created. Please complete payment for ${selectedTest.name}.`,
        );
        fetchPatientBookings();
      } else {
        showStatus("error", data.message || "Failed to create booking");
      }
    } catch (error) {
      showStatus("error", "Failed to create booking");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateBookingStatus = async (bookingId, newStatus) => {
    try {
      const response = await fetch(
        `http://localhost:5000/api/bookings/${bookingId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...authHeaders(),
          },
          body: JSON.stringify({ status: newStatus }),
        },
      );

      const data = await response.json();

      if (isAdminUnauthorizedResponse(response, data)) {
        handleAdminSessionExpired();
        return;
      }

      if (data.success) {
        setBookings(
          bookings.map((b) => (getEntityId(b) === bookingId ? data.data : b)),
        );
        showStatus("success", "Booking status updated");
      } else {
        showStatus("error", data.message || "Failed to update booking");
      }
    } catch (error) {
      showStatus("error", "Failed to update booking");
    }
  };

  const filteredTests = useMemo(() => {
    return tests.filter((test) =>
      test.name.toLowerCase().includes(search.toLowerCase()),
    );
  }, [tests, search]);

  // ==================== Render Logic ====================
  const renderLanding = () => (
    <LandingPage
      onPatientLogin={() => handleNavigate("patient-login")}
      onGuestAccess={() => handleNavigate("guest")}
      onAdminAccess={() => handleNavigate("admin-login")}
    />
  );

  const renderPatientLogin = () => (
    <LoginPage
      onLoginSuccess={handlePatientLogin}
      onSwitchToRegister={() => handleNavigate("patient-register")}
    />
  );

  const renderPatientRegister = () => (
    <RegisterPage
      onRegisterSuccess={handlePatientLogin}
      onSwitchToLogin={() => handleNavigate("patient-login")}
    />
  );

  const renderPatientPortal = () => (
    <div className="portal-container">
      {showPatientProfile ? (
        <PatientProfile
          patientToken={patientToken}
          patient={patientData}
          onProfileUpdated={handleProfileUpdated}
          onLogout={() => {
            setShowPatientProfile(false);
            handlePatientLogout();
          }}
          onBackToBooking={() => setShowPatientProfile(false)}
        />
      ) : (
        <div className="patient-view">
          <div className="patient-header">
            <h1>Welcome, {patientData.name}!</h1>
            <div className="patient-actions">
              <button
                onClick={() => handleNavigate("payment")}
                className="btn btn-secondary"
                disabled={!pendingPayment}
              >
                Payment
              </button>
              <button
                onClick={() => setShowPatientProfile(true)}
                className="btn btn-secondary"
              >
                My Profile
              </button>
              <button
                onClick={handlePatientLogout}
                className="btn btn-secondary"
              >
                Logout
              </button>
            </div>
          </div>
          <div className="app-container">
            {status.message && (
              <div className={`status-message status-${status.type}`}>
                {status.message}
              </div>
            )}

            {pendingPayment && (
              <div className="payment-banner">
                <div>
                  <p className="section-kicker">Payment pending</p>
                  <strong>{pendingPayment.testName}</strong>
                  <p>{formatLkr(pendingPayment.amount)}</p>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleNavigate("payment")}
                >
                  Continue to Payment
                </button>
              </div>
            )}

            <div className="main-content">
              <div className="tests-section">
                <h2>Available Tests</h2>
                <input
                  type="text"
                  placeholder="Search tests..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="search-input"
                />

                {testsLoading ? (
                  <div className="tests-skeleton-grid">
                    {Array.from({ length: 4 }).map((_, index) => (
                      <div key={index} className="skeleton-card" />
                    ))}
                  </div>
                ) : (
                  <div className="tests-grid">
                    {filteredTests.map((test) =>
                      (() => {
                        const testId = getEntityId(test);
                        const isSelected = getEntityId(selectedTest) === testId;
                        return (
                          <div
                            key={testId}
                            className={`test-card ${isSelected ? "selected" : ""}`}
                            onClick={() => setSelectedTest(test)}
                          >
                            <h3>{test.name}</h3>
                            <p className="category">{test.category}</p>
                            <p className="description">{test.description}</p>
                            <p className="price">{formatLkr(test.price)}</p>
                            {isSelected && (
                              <p className="selected-badge">✓ Selected</p>
                            )}
                          </div>
                        );
                      })(),
                    )}
                  </div>
                )}
              </div>

              <div className="booking-section">
                <h2>Book Test</h2>
                <form onSubmit={handleCreateBooking} className="booking-form">
                  {selectedTest ? (
                    <div className="selected-test-display">
                      <p>
                        <strong>Selected Test:</strong> {selectedTest.name}
                      </p>
                      <p>
                        <strong>Price:</strong> {formatLkr(selectedTest.price)}
                      </p>
                    </div>
                  ) : (
                    <p className="info-text">Please select a test above</p>
                  )}

                  <div className="form-group">
                    <label htmlFor="patientName">Full Name</label>
                    <input
                      id="patientName"
                      type="text"
                      value={patientData.name}
                      readOnly
                      disabled
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="phone">Phone Number</label>
                    <input
                      id="phone"
                      type="tel"
                      value={patientData.phone || ""}
                      readOnly
                      disabled
                    />
                    {!hasPatientPhone && (
                      <p className="field-hint error-text">
                        Add your phone number in profile before booking.
                      </p>
                    )}
                  </div>

                  <div className="form-group">
                    <label htmlFor="preferredDate">Preferred Date *</label>
                    <input
                      id="preferredDate"
                      type="date"
                      value={booking.preferredDate}
                      onChange={(e) =>
                        setBooking({
                          ...booking,
                          preferredDate: e.target.value,
                        })
                      }
                      disabled={loading}
                    />
                    {bookingFormErrors.preferredDate && (
                      <p className="field-hint error-text">
                        {bookingFormErrors.preferredDate}
                      </p>
                    )}
                  </div>

                  <div className="form-group">
                    <label htmlFor="notes">Notes</label>
                    <textarea
                      id="notes"
                      value={booking.notes}
                      onChange={(e) =>
                        setBooking({ ...booking, notes: e.target.value })
                      }
                      placeholder="Any additional information..."
                      rows="3"
                      disabled={loading}
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={loading || !selectedTest || !hasPatientPhone}
                  >
                    {loading ? "Booking..." : "Book Test"}
                  </button>
                </form>
              </div>
            </div>

            <div className="history-section">
              <h2>My Booking History</h2>
              <div className="filters-row patient-history-filters">
                <div className="form-group">
                  <label htmlFor="patientHistoryStatus">Status</label>
                  <select
                    id="patientHistoryStatus"
                    value={patientHistoryFilters.status}
                    onChange={(e) => {
                      setPatientHistoryFilters((previous) => ({
                        ...previous,
                        status: e.target.value,
                      }));
                      setPatientHistoryPagination((previous) => ({
                        ...previous,
                        page: 1,
                      }));
                    }}
                  >
                    <option value="All">All</option>
                    <option value="Pending">Pending</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="historyDateFrom">From</label>
                  <input
                    id="historyDateFrom"
                    type="date"
                    value={patientHistoryFilters.dateFrom}
                    onChange={(e) => {
                      setPatientHistoryFilters((previous) => ({
                        ...previous,
                        dateFrom: e.target.value,
                      }));
                      setPatientHistoryPagination((previous) => ({
                        ...previous,
                        page: 1,
                      }));
                    }}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="historyDateTo">To</label>
                  <input
                    id="historyDateTo"
                    type="date"
                    value={patientHistoryFilters.dateTo}
                    onChange={(e) => {
                      setPatientHistoryFilters((previous) => ({
                        ...previous,
                        dateTo: e.target.value,
                      }));
                      setPatientHistoryPagination((previous) => ({
                        ...previous,
                        page: 1,
                      }));
                    }}
                  />
                </div>
              </div>

              <div className="bookings-table">
                <table>
                  <thead>
                    <tr>
                      <th>Test</th>
                      <th>Preferred Date</th>
                      <th>Status</th>
                      <th>Payment</th>
                      <th>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {patientHistoryLoading ? (
                      Array.from({ length: 3 }).map((_, index) => (
                        <tr key={`history-skeleton-${index}`}>
                          <td colSpan="5">
                            <div className="table-skeleton-row" />
                          </td>
                        </tr>
                      ))
                    ) : patientBookings.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="empty-cell">
                          No bookings found for the selected filters.
                        </td>
                      </tr>
                    ) : (
                      patientBookings.map((historyItem) => (
                        <tr key={getEntityId(historyItem)}>
                          <td>{historyItem.testName}</td>
                          <td>{formatDateForUI(historyItem.preferredDate)}</td>
                          <td>{historyItem.status}</td>
                          <td>{historyItem.paymentStatus || "Pending"}</td>
                          <td>{formatLkr(historyItem.amount)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="pagination-row">
                <button
                  onClick={() =>
                    setPatientHistoryPagination((previous) => ({
                      ...previous,
                      page: Math.max(1, previous.page - 1),
                    }))
                  }
                  disabled={patientHistoryPagination.page === 1}
                  className="btn btn-secondary"
                >
                  Previous
                </button>
                <span>
                  Page {patientHistoryPagination.page} of{" "}
                  {patientHistoryPagination.totalPages}
                </span>
                <button
                  onClick={() =>
                    setPatientHistoryPagination((previous) => ({
                      ...previous,
                      page: Math.min(previous.totalPages, previous.page + 1),
                    }))
                  }
                  disabled={
                    patientHistoryPagination.page ===
                    patientHistoryPagination.totalPages
                  }
                  className="btn btn-secondary"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderGuestView = () => (
    <div className="app-container">
      {status.message && (
        <div className={`status-message status-${status.type}`}>
          {status.message}
        </div>
      )}

      <div className="main-content">
        <div className="tests-section">
          <h2>Available Tests</h2>
          <input
            type="text"
            placeholder="Search tests..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="search-input"
          />

          {testsLoading ? (
            <p>Loading tests...</p>
          ) : (
            <div className="tests-grid">
              {filteredTests.map((test) =>
                (() => {
                  const testId = getEntityId(test);
                  const isSelected = getEntityId(selectedTest) === testId;
                  return (
                    <div
                      key={testId}
                      className={`test-card ${isSelected ? "selected" : ""}`}
                      onClick={() => setSelectedTest(test)}
                    >
                      <h3>{test.name}</h3>
                      <p className="category">{test.category}</p>
                      <p className="description">{test.description}</p>
                      <p className="price">{formatLkr(test.price)}</p>
                      {isSelected && (
                        <p className="selected-badge">✓ Selected</p>
                      )}
                    </div>
                  );
                })(),
              )}
            </div>
          )}

          <div className="guest-note">
            <strong>Guest mode:</strong> browse the catalog freely, then log in
            or register to book and pay.
          </div>
        </div>
      </div>
    </div>
  );

  const renderPaymentPage = () => (
    <PaymentGateway
      paymentDetails={pendingPayment}
      onBack={() => handleNavigate("patient-portal")}
      onComplete={handleCompletePayment}
    />
  );

  const renderAdminLogin = () => (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-card">
          <h1>Admin Login</h1>
          <p className="auth-subtitle">Manage tests and bookings</p>

          {status.message && (
            <div className={`error-message`}>{status.message}</div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAdminLogin();
            }}
            className="auth-form"
          >
            <div className="form-group">
              <label htmlFor="username">Username</label>
              <input
                id="username"
                type="text"
                value={adminCredentials.username}
                onChange={(e) =>
                  setAdminCredentials({
                    ...adminCredentials,
                    username: e.target.value,
                  })
                }
                placeholder="Username"
                required
                disabled={adminLoading}
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                value={adminCredentials.password}
                onChange={(e) =>
                  setAdminCredentials({
                    ...adminCredentials,
                    password: e.target.value,
                  })
                }
                placeholder="Password"
                required
                disabled={adminLoading}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={adminLoading}
            >
              {adminLoading ? "Logging in..." : "Login"}
            </button>
          </form>

          <p className="auth-footer">
            <button
              type="button"
              className="link-button"
              onClick={() => handleNavigate("landing")}
            >
              Back to Home
            </button>
          </p>
        </div>
      </div>
    </div>
  );

  const renderAdminPortal = () => (
    <div className="admin-view">
      <div className="admin-header">
        <h1>Admin Dashboard</h1>
        <button onClick={handleAdminLogout} className="btn btn-secondary">
          Logout
        </button>
      </div>

      {status.message && (
        <div className={`status-message status-${status.type}`}>
          {status.message}
        </div>
      )}

      <div className="admin-content">
        {/* Test Management Section */}
        <div className="admin-section">
          <h2>Manage Tests</h2>

          <form className="test-form">
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="testName">Test Name</label>
                <input
                  id="testName"
                  type="text"
                  value={testForm.name}
                  onChange={(e) =>
                    setTestForm({ ...testForm, name: e.target.value })
                  }
                  placeholder="Test name"
                  disabled={loading}
                />
              </div>

              <div className="form-group">
                <label htmlFor="testPrice">Price</label>
                <input
                  id="testPrice"
                  type="number"
                  min="1"
                  value={testForm.price}
                  onChange={(e) =>
                    setTestForm({ ...testForm, price: e.target.value })
                  }
                  placeholder="Price"
                  disabled={loading}
                />
              </div>

              <div className="form-group">
                <label htmlFor="testCategory">Category</label>
                <input
                  id="testCategory"
                  type="text"
                  value={testForm.category}
                  onChange={(e) =>
                    setTestForm({ ...testForm, category: e.target.value })
                  }
                  placeholder="Category"
                  disabled={loading}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="testDescription">Description</label>
              <textarea
                id="testDescription"
                value={testForm.description}
                onChange={(e) =>
                  setTestForm({ ...testForm, description: e.target.value })
                }
                placeholder="Description"
                rows="3"
                disabled={loading}
              />
            </div>

            <div className="form-actions">
              <button
                type="button"
                onClick={editingTestId ? handleUpdateTest : handleAddTest}
                className="btn btn-primary"
                disabled={loading}
              >
                {editingTestId ? "Update Test" : "Add Test"}
              </button>

              {editingTestId && (
                <button
                  type="button"
                  onClick={() => {
                    setTestForm(initialTestForm);
                    setEditingTestId("");
                  }}
                  className="btn btn-secondary"
                  disabled={loading}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="tests-table">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tests.map((test) => (
                  <tr key={getEntityId(test)}>
                    <td>{test.name}</td>
                    <td>{test.category}</td>
                    <td>{formatLkr(test.price)}</td>
                    <td className="action-row">
                      <button
                        onClick={() => {
                          setTestForm({
                            name: test.name,
                            price: test.price,
                            category: test.category,
                            description: test.description,
                          });
                          setEditingTestId(getEntityId(test));
                        }}
                        className="btn btn-sm btn-secondary"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteTest(getEntityId(test))}
                        className="btn btn-sm table-action danger"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bookings Management Section */}
        <div className="admin-section">
          <h2>Manage Bookings</h2>

          <div className="filters-row">
            <div className="form-group">
              <label htmlFor="filterStatus">Status</label>
              <select
                id="filterStatus"
                value={bookingFilters.status}
                onChange={(e) => {
                  setBookingFilters({
                    ...bookingFilters,
                    status: e.target.value,
                  });
                  setBookingPagination({ ...bookingPagination, page: 1 });
                }}
              >
                <option value="All">All</option>
                <option value="Pending">Pending</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="filterDate">Date</label>
              <input
                id="filterDate"
                type="date"
                value={bookingFilters.date}
                onChange={(e) => {
                  setBookingFilters({
                    ...bookingFilters,
                    date: e.target.value,
                  });
                  setBookingPagination({ ...bookingPagination, page: 1 });
                }}
              />
            </div>

            <div className="form-group">
              <label htmlFor="limitSelect">Rows per page</label>
              <select
                id="limitSelect"
                value={bookingPagination.limit}
                onChange={(e) => {
                  setBookingPagination({
                    ...bookingPagination,
                    limit: parseInt(e.target.value),
                    page: 1,
                  });
                }}
              >
                <option value="5">5</option>
                <option value="10">10</option>
                <option value="20">20</option>
              </select>
            </div>
          </div>

          <div className="bookings-table">
            <table>
              <thead>
                <tr>
                  <th>Patient Name</th>
                  <th>Test Name</th>
                  <th>Phone</th>
                  <th>Preferred Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {bookingsLoading
                  ? Array.from({ length: 4 }).map((_, index) => (
                      <tr key={`admin-booking-skeleton-${index}`}>
                        <td colSpan="5">
                          <div className="table-skeleton-row" />
                        </td>
                      </tr>
                    ))
                  : bookings.map((b) => (
                      <tr key={getEntityId(b)}>
                        <td>{b.patientName}</td>
                        <td>{b.testName}</td>
                        <td>{b.phone}</td>
                        <td>{formatDateForUI(b.preferredDate)}</td>
                        <td>
                          <select
                            value={b.status}
                            onChange={(e) =>
                              handleUpdateBookingStatus(
                                getEntityId(b),
                                e.target.value,
                              )
                            }
                            className="status-select"
                          >
                            <option>Pending</option>
                            <option>Confirmed</option>
                            <option>Cancelled</option>
                          </select>
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>

          <div className="pagination-row">
            <button
              onClick={() =>
                setBookingPagination({
                  ...bookingPagination,
                  page: Math.max(1, bookingPagination.page - 1),
                })
              }
              disabled={bookingPagination.page === 1}
              className="btn btn-secondary"
            >
              Previous
            </button>
            <span>
              Page {bookingPagination.page} of {bookingPagination.totalPages}
            </span>
            <button
              onClick={() =>
                setBookingPagination({
                  ...bookingPagination,
                  page: Math.min(
                    bookingPagination.totalPages,
                    bookingPagination.page + 1,
                  ),
                })
              }
              disabled={bookingPagination.page === bookingPagination.totalPages}
              className="btn btn-secondary"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  // ==================== Main Render ====================
  return (
    <div className="app">
      <MainNavigation
        currentPage={currentPage}
        onNavigate={handleNavigate}
        isPatientAuthenticated={isPatientAuthenticated}
        isAdminAuthenticated={isAdminAuthenticated}
        hasPendingPayment={Boolean(pendingPayment)}
        onPatientLogout={handlePatientLogout}
        onAdminLogout={handleAdminLogout}
      />

      {currentPage === "landing" && renderLanding()}
      {currentPage === "patient-login" && renderPatientLogin()}
      {currentPage === "patient-register" && renderPatientRegister()}
      {currentPage === "patient-portal" && renderPatientPortal()}
      {currentPage === "payment" && renderPaymentPage()}
      {currentPage === "guest" && renderGuestView()}
      {currentPage === "admin-login" && renderAdminLogin()}
      {currentPage === "admin-portal" && renderAdminPortal()}
    </div>
  );
}

export default App;
