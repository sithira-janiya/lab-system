# Lab Management System Task List

## Completed

- [x] Build React frontend and Express backend
- [x] Add MongoDB models for tests and bookings
- [x] Add admin authentication and protected admin APIs
- [x] Add patient registration and login endpoints
- [x] Add patient profile model and profile endpoints
- [x] Add guest browsing for laboratory services
- [x] Restrict booking to authenticated patients with profiles
- [x] Add admin test CRUD, delete action, filters, and pagination
- [x] Refactor frontend into landing, login, register, and profile views
- [x] Add Swagger UI and OpenAPI documentation
- [x] Add architecture documentation
- [x] Update README for the new architecture
- [x] Add shared navigation across all interfaces
- [x] Add patient payment gateway flow
- [x] Switch visible prices to LKR
- [x] Improve patient profile management UX
- [x] Add booking payment persistence and completion endpoint

## Current Architecture Goals

- [x] Guest users can browse tests without logging in
- [x] Patients can register, log in, and manage their profile
- [x] Patients must be authenticated to create a booking
- [x] Admins can manage tests and bookings separately
- [x] Backend routes are split by responsibility
- [x] API documentation is available at `/api/docs`
- [x] Shared navigation buttons are available across the app
- [x] Booking payment state is stored on the booking record

## Next Improvements

- [ ] Refresh OpenAPI and README whenever payment fields change again
- [ ] Add password reset flow for patients
- [ ] Add email verification after registration
- [ ] Add booking history for patients
- [ ] Add skeleton loaders and inline validation hints
- [ ] Add staff/doctor roles if needed later
- [ ] Split remaining server logic into controller/service modules if the app grows further
