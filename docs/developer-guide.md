# Lab Management System Developer Guide

## Project Overview

This application helps a single lab manage:

- Lab test listings with prices
- Patient test bookings
- Future admin operations for bookings

## Tech Stack

- Frontend: React
- Backend: Node.js + Express
- Database: MongoDB (optional)

## Project Structure

- `src/`: React frontend
- `server/`: Express backend and models
- `docs/`: Documentation
- `tasks/`: Task tracking

## Current Features

- Fetch and display tests from backend API
- Search tests by name
- Display test details (price, description, category)
- Submit new booking records through API
- Client + server validation for phone/date rules
- Admin test management (add/edit)
- Admin bookings table with status update workflow
- Supports MongoDB persistence or in-memory fallback

## Planned Features

- Delete test workflow
- Auth and role-based access

## Validation Rules

- Phone format: `+` optional, followed by 10 to 12 digits
- Preferred date: today or future date only
- Test name: minimum 2 characters
- Test price: numeric value greater than 0

## Run Commands

```bash
npm install
npm start
```

## Optional MongoDB Setup

```bash
copy .env.example .env
```

Then update `MONGO_URI` inside `.env`.

## API Endpoints

- `GET /api/health`
- `GET /api/tests?search=`
- `POST /api/tests`
- `PUT /api/tests/:id`
- `POST /api/bookings`
- `GET /api/bookings`
- `PATCH /api/bookings/:id/status`

## Database Collections

- `tests`
- `bookings`
