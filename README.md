# Lab Management System

A beginner-friendly full-stack laboratory management system for small Sri Lankan medical labs. The app uses React, Node.js, Express, MongoDB, Swagger UI, LKR pricing, and separate JWT flows for patients and admins.

## What It Does

- Guests can browse the lab test catalog.
- Patients can register, log in, update their profile, book tests, and complete payment.
- Admins can log in separately, manage tests, and review bookings with filters and pagination.
- The backend exposes a Swagger UI API reference at `/api/docs`.

## Project Details

- Built a role-based lab management system for guest, patient, and admin users.
- Implemented backend services and RESTful APIs for authentication, bookings, tests, profiles, and payments.
- Managed database operations for lab schedules, patient data, bookings, and test records with MongoDB and in-memory fallback support.
- Designed the system architecture and API structure to stay scalable, with clear separation between routes, controllers, services, middleware, and models.
- Prepared the application for Linux-based deployment and testing, including CentOS-friendly Node.js workflows.
- Used Git-based version control practices for collaborative development and change tracking.

## Quick Start

```bash
npm install
npm run dev
```

Frontend: the client starts on the first available port, usually `http://localhost:3000`.

Backend: `http://localhost:5000`

Swagger UI: `http://localhost:5000/api/docs`

## Environment Variables

Create a `.env` file with:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/lab_system
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123
ADMIN_TOKEN_SECRET=change-this-admin-token-secret
PATIENT_TOKEN_SECRET=change-this-patient-token-secret
```

## Validation Rules

- Phone numbers must contain 10 to 12 digits with an optional `+` prefix.
- Booking dates must be today or later.
- Test names must be at least 2 characters.
- Test prices must be greater than 0.
- Patient passwords must be at least 6 characters.
- All prices are displayed in LKR.

## Key Files

- [ARCHITECTURE.md](ARCHITECTURE.md)
- [API_REFERENCE.md](API_REFERENCE.md)
- [DEVELOPER_GUIDE.md](DEVELOPER_GUIDE.md)
- [SETUP.md](SETUP.md)
- [WORKFLOW.md](WORKFLOW.md)
- [FUTURE_IMPROVEMENTS.md](FUTURE_IMPROVEMENTS.md)
- [FRONTEND_PLAN.md](FRONTEND_PLAN.md)
- [TASKS.md](TASKS.md)

## Notes

- The app falls back to in-memory storage when MongoDB is unavailable.
- Patient and admin authentication are separated.
- Booking is restricted to authenticated patients.
- Patient payment confirmation updates the booking to confirmed.
