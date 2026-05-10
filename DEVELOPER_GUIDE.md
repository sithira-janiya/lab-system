# Developer Guide

## Purpose

This project is intentionally simple so it can be explained clearly in an interview. The frontend owns the user experience, and the backend owns validation, auth, and persistence.

## Main Areas

- `src/App.js` coordinates view switching and API calls.
- `src/components/` contains reusable UI screens.
- `server/index.js` contains the core API routes.
- `server/middleware/` protects authenticated endpoints.
- `server/models/` defines MongoDB schemas.
- `server/docs/openapi.js` powers Swagger UI.

## Development Flow

1. Update the backend schema or route if the data shape changes.
2. Update the React forms and validation hints.
3. Update the API reference and README.
4. Run `npm run build` and `npm test -- --watch=false --runInBand`.

## Validation Rules To Preserve

- Patient phone numbers should stay in the Sri Lankan-friendly 10 to 12 digit format with an optional `+` prefix.
- Booking dates must never allow past dates.
- Test prices must stay positive and in LKR.
- Passwords must remain at least 6 characters.

## Style Notes

- Prefer small reusable components.
- Keep comments short and useful.
- Avoid removing existing working features unless a fix requires it.
