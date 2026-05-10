# Architecture

## Overview

The project is split into a React frontend, an Express backend, and a MongoDB data layer. The goal is to keep the code easy to explain in an interview and simple to extend for a small medical lab.

## Frontend

- `src/App.js` is the composition root.
- `src/components/LandingPage.js` shows the public entry point.
- `src/components/LoginPage.js` and `src/components/RegisterPage.js` handle patient access.
- `src/components/PatientProfile.js` lets patients view and update profile data.
- `src/components/PaymentGateway.js` completes booking payment.
- `src/components/MainNavigation.js` keeps the page switching consistent.

## Backend

- `server/index.js` hosts the Express app.
- `server/routes/patientRoutes.js` handles patient registration, login, profile, and profile updates.
- `server/routes/adminRoutes.js` handles admin login.
- `server/middleware/patientAuth.js` protects patient routes with JWT.
- `server/middleware/adminAuth.js` protects admin routes with JWT.
- `server/models/Test.js`, `server/models/Booking.js`, and `server/models/Patient.js` define persistence.

## Request Flow

1. Guests browse tests from the landing or guest view.
2. Patients register or log in and receive a JWT.
3. Patients book a test and then pay through the payment screen.
4. Admins log in separately and manage tests and bookings.
5. The backend serves Swagger UI at `/api/docs`.

## Data Strategy

- MongoDB is used when `MONGO_URI` is configured.
- If MongoDB is unavailable, the server falls back to in-memory storage so the app still runs locally.

## Design Goals

- Keep the code beginner-friendly.
- Use reusable UI components.
- Keep patient and admin sessions separate.
- Show prices in LKR everywhere.
