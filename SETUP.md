# Setup

## Requirements

- Node.js 18 or newer.
- npm.
- MongoDB, if you want persistent storage.

## Install

```bash
npm install
```

## Configure

Create a `.env` file in the project root:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/lab_system
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123
ADMIN_TOKEN_SECRET=change-this-admin-token-secret
PATIENT_TOKEN_SECRET=change-this-patient-token-secret
```

## Run

```bash
npm run dev
```

## Check the App

- Frontend: the first free client port, usually `http://localhost:3000`
- Backend: `http://localhost:5000`
- Swagger UI: `http://localhost:5000/api/docs`

## Notes

- If MongoDB is not available, the app falls back to in-memory data.
- The client automatically selects a free port, so you do not need to stop another app using port 3000.
