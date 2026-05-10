# API Reference

Base URL: `http://localhost:5000`

Swagger UI: `/api/docs`

## Public

- `GET /api/health` - checks server and database status.
- `GET /api/tests` - lists tests; supports `search` query.

## Patient

- `POST /api/patient/register` - creates a patient account.
- `POST /api/patient/login` - logs in a patient and returns a JWT.
- `GET /api/patient/profile` - returns the current patient profile.
- `PUT /api/patient/profile` - updates the current patient profile.
- `POST /api/bookings` - creates a booking for the authenticated patient.
- `POST /api/bookings/:id/payment` - marks the booking as paid and confirmed.

## Admin

- `POST /api/admin/login` - logs in an admin and returns a JWT.
- `GET /api/bookings` - lists bookings with `status`, `date`, `page`, and `limit` filters.
- `PATCH /api/bookings/:id/status` - updates booking status.
- `POST /api/tests` - creates a test.
- `PUT /api/tests/:id` - updates a test.
- `DELETE /api/tests/:id` - deletes a test.

## Common Rules

- Phone numbers: 10 to 12 digits with an optional `+` prefix.
- Booking dates: today or a future date.
- Test names: at least 2 characters.
- Test prices: greater than 0.
- Patient passwords: at least 6 characters.
- Prices are stored and shown in LKR.
