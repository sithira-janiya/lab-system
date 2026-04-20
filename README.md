# Lab Management System

A full-stack laboratory management system built with React, Express, and MongoDB. The project is organized around role-based access for guests, patients, and administrators.

## Highlights

- Guest users can browse the test catalog without logging in.
- Patients can register, log in, and manage their profile.
- Bookings require an authenticated patient profile.
- Admins can manage tests and review bookings with filters and pagination.
- The API is documented with Swagger UI.
- Prices are shown in LKR across the application.
- A payment gateway screen completes bookings after checkout.
- Shared navigation buttons are available across all interfaces.

## Architecture

### Frontend

- `src/App.js` acts as the composition root.
- UI is split into landing, login, registration, and profile components.
- Session state is stored in `localStorage` for patient and admin roles.

### Backend

- `server/index.js` hosts the Express app and public endpoints.
- `server/routes/adminRoutes.js` handles admin authentication.
- `server/routes/patientRoutes.js` handles patient registration, login, and profile access.
- `server/middleware/adminAuth.js` and `server/middleware/patientAuth.js` enforce protected access.
- `server/docs/openapi.js` defines the OpenAPI specification.

### Payments

- Booking creation routes the patient into an in-app payment screen.
- The payment endpoint confirms bookings and records payment method and reference.

### Documentation

- `docs/architecture.md` explains the system boundaries and request flow.
- `/api/docs` serves the interactive Swagger UI.

## API Overview

### Public

- `GET /api/health`
- `GET /api/tests`

### Patient

- `POST /api/patient/register`
- `POST /api/patient/login`
- `GET /api/patient/profile`
- `PUT /api/patient/profile`
- `POST /api/bookings` _(requires patient token)_
- `POST /api/bookings/:id/payment` _(requires patient token)_

### Admin

- `POST /api/admin/login`
- `GET /api/bookings`
- `PATCH /api/bookings/:id/status`
- `POST /api/tests`
- `PUT /api/tests/:id`
- `DELETE /api/tests/:id`

## Run Locally

```bash
npm install
npm run dev
```

Frontend: `http://localhost:3000`

Backend: `http://localhost:5000`

If port `3000` is already in use, the frontend automatically switches to the next free port and prints the URL in the terminal.

Swagger UI: `http://localhost:5000/api/docs`

## Environment Variables

Create a `.env` file from `.env.example` and configure:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/lab_system
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123
ADMIN_TOKEN_SECRET=change-this-admin-token-secret
PATIENT_TOKEN_SECRET=change-this-patient-token-secret
```

## Validation Rules

- Phone number must contain 10 to 12 digits with an optional `+` prefix.
- Preferred booking date must be today or a future date.
- Test names must contain at least 2 characters.
- Test prices must be greater than 0.
- Patient passwords must be at least 6 characters.
- Prices are displayed and paid in LKR.

## Project Structure

```text
src/
  components/
    LandingPage.js
    LoginPage.js
    RegisterPage.js
    PatientProfile.js
server/
  config/
  docs/
  middleware/
  models/
  routes/
docs/
  architecture.md
tasks/
  tasks.md
```

## Notes

- The app uses MongoDB when available and falls back to in-memory storage for local development.
- Admin and patient authentication are intentionally separated.
- Booking is restricted to logged-in patients to keep the workflow consistent and secure.
- Patient checkout is handled through the in-app payment gateway and updates booking status to confirmed.
