# Architecture Overview

## Summary

The Lab Management System uses a role-based architecture with clear boundaries between guest browsing, patient self-service, and admin operations.

## Frontend Layers

### 1. Entry Layer

- `src/App.js` acts as the composition root.
- It routes users to landing, patient login, registration, patient profile, guest browsing, and admin dashboard views.

### 2. Presentation Layer

- `src/components/LandingPage.js`
- `src/components/LoginPage.js`
- `src/components/RegisterPage.js`
- `src/components/PatientProfile.js`

These components keep forms and UI state isolated from the main orchestration logic.

### 3. Shared Concerns

- Authentication tokens are stored in `localStorage`.
- Patient and admin sessions are separated.
- Guest users can browse tests without authentication.
- All prices are displayed in LKR.
- Shared navigation buttons are rendered across the app.

## Backend Layers

### 1. Route Layer

- `server/routes/adminRoutes.js`
- `server/routes/patientRoutes.js`
- `server/index.js` for public test, booking, and health endpoints

### 2. Middleware Layer

- `server/middleware/adminAuth.js`
- `server/middleware/patientAuth.js`

### 3. Model Layer

- `server/models/Test.js`
- `server/models/Booking.js`
- `server/models/Patient.js`

### 4. Documentation Layer

- `server/docs/openapi.js`
- `docs/architecture.md`
- `README.md`

## Request Flow

### Guest User

1. Opens landing page.
2. Browses the test catalog.
3. Cannot create a booking without logging in.

### Patient User

1. Registers or logs in.
2. Receives a JWT token.
3. Views and updates profile with server-backed data.
4. Creates a booking using the authenticated session.
5. Completes payment through the in-app payment gateway.

### Admin User

1. Logs in with admin credentials.
2. Receives an admin token.
3. Manages tests and bookings through protected endpoints.

## API Documentation

- Swagger UI: `/api/docs`
- OpenAPI source: `server/docs/openapi.js`

## Payment Flow

1. The patient creates a booking.
2. The booking is created with a pending payment state.
3. The app navigates to the payment screen.
4. The patient selects a payment method and completes checkout.
5. The server marks the booking as paid and confirmed.

## Design Goals

- Keep responsibilities separated.
- Keep authentication explicit.
- Make routes, models, and documentation easy to extend.
- Avoid mixing UI composition with API logic.
