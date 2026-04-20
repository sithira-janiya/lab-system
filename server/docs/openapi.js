module.exports = {
  openapi: "3.0.3",
  info: {
    title: "Lab Management System API",
    version: "2.2.0",
    description:
      "REST API for guest browsing, patient registration/login, and admin management of tests and bookings.",
  },
  servers: [
    {
      url: "http://localhost:5000",
      description: "Local development server",
    },
  ],
  tags: [
    { name: "Health", description: "Service health endpoints" },
    {
      name: "Tests",
      description: "Public test catalog and admin test management",
    },
    {
      name: "Bookings",
      description: "Patient booking flow and admin booking management",
    },
    {
      name: "Patient Auth",
      description: "Patient registration, login, and profile management",
    },
    { name: "Admin Auth", description: "Admin login and token handling" },
  ],
  components: {
    securitySchemes: {
      patientBearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
      adminBearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "HMAC token",
      },
    },
    schemas: {
      Test: {
        type: "object",
        properties: {
          _id: { type: "string", example: "665f1e0e8f7b2c0012ab1234" },
          name: { type: "string", example: "Complete Blood Count" },
          price: { type: "number", example: 1500 },
          description: {
            type: "string",
            example:
              "Evaluates overall health and detects blood-related issues.",
          },
          category: { type: "string", example: "Blood" },
        },
      },
      PatientRegisterRequest: {
        type: "object",
        required: ["name", "email", "password", "phone"],
        properties: {
          name: { type: "string", example: "Jane Doe" },
          email: { type: "string", example: "jane@example.com" },
          password: { type: "string", example: "secure123" },
          phone: { type: "string", example: "+919876543210" },
        },
      },
      PatientProfile: {
        type: "object",
        properties: {
          _id: { type: "string" },
          name: { type: "string" },
          email: { type: "string" },
          phone: { type: "string" },
          dateOfBirth: { type: "string", format: "date", nullable: true },
          address: { type: "string" },
          medicalHistory: { type: "string" },
        },
      },
      BookingCreateRequest: {
        type: "object",
        required: ["testId", "testName", "preferredDate"],
        properties: {
          testId: { type: "string", example: "665f1e0e8f7b2c0012ab1234" },
          testName: { type: "string", example: "Complete Blood Count" },
          preferredDate: {
            type: "string",
            format: "date",
            example: "2026-04-21",
          },
          notes: { type: "string", example: "Morning slot preferred" },
        },
      },
      Booking: {
        type: "object",
        properties: {
          _id: { type: "string" },
          patientId: { type: "string" },
          patientName: { type: "string" },
          phone: { type: "string" },
          testId: { type: "string" },
          testName: { type: "string" },
          amount: { type: "number", example: 1500 },
          paymentStatus: { type: "string", example: "Pending" },
          paymentMethod: { type: "string", example: "card" },
          paymentReference: { type: "string", example: "LKR-1713588000000" },
          preferredDate: { type: "string", format: "date-time" },
          notes: { type: "string" },
          status: { type: "string", example: "Pending" },
        },
      },
      BookingPaymentRequest: {
        type: "object",
        required: ["paymentMethod"],
        properties: {
          paymentMethod: {
            type: "string",
            enum: ["card", "upi", "wallet", "cash"],
            example: "card",
          },
        },
      },
      AdminLoginRequest: {
        type: "object",
        required: ["username", "password"],
        properties: {
          username: { type: "string", example: "admin" },
          password: { type: "string", example: "admin123" },
        },
      },
    },
  },
  paths: {
    "/api/health": {
      get: {
        tags: ["Health"],
        summary: "Health check",
        responses: {
          200: {
            description: "Service status",
          },
        },
      },
    },
    "/api/tests": {
      get: {
        tags: ["Tests"],
        summary: "Get all tests",
        parameters: [
          {
            in: "query",
            name: "search",
            schema: { type: "string" },
            description: "Search by test name",
          },
        ],
        responses: {
          200: { description: "List of tests" },
        },
      },
      post: {
        tags: ["Tests"],
        summary: "Create a test",
        security: [{ adminBearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/Test" },
            },
          },
        },
        responses: {
          201: { description: "Test created" },
          401: { description: "Unauthorized" },
        },
      },
    },
    "/api/tests/{id}": {
      put: {
        tags: ["Tests"],
        summary: "Update a test",
        security: [{ adminBearerAuth: [] }],
        parameters: [
          {
            in: "path",
            name: "id",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          200: { description: "Test updated" },
          404: { description: "Test not found" },
        },
      },
      delete: {
        tags: ["Tests"],
        summary: "Delete a test",
        security: [{ adminBearerAuth: [] }],
        parameters: [
          {
            in: "path",
            name: "id",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          200: { description: "Test deleted" },
          400: { description: "Test cannot be deleted" },
        },
      },
    },
    "/api/patient/register": {
      post: {
        tags: ["Patient Auth"],
        summary: "Register a patient profile",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/PatientRegisterRequest" },
            },
          },
        },
        responses: {
          201: { description: "Patient registered" },
          400: { description: "Validation error" },
        },
      },
    },
    "/api/patient/login": {
      post: {
        tags: ["Patient Auth"],
        summary: "Login patient",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: {
                  email: { type: "string" },
                  password: { type: "string" },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Patient logged in" },
          401: { description: "Invalid credentials" },
        },
      },
    },
    "/api/patient/profile": {
      get: {
        tags: ["Patient Auth"],
        summary: "Get authenticated patient profile",
        security: [{ patientBearerAuth: [] }],
        responses: {
          200: { description: "Patient profile" },
          401: { description: "Unauthorized" },
        },
      },
      put: {
        tags: ["Patient Auth"],
        summary: "Update authenticated patient profile",
        security: [{ patientBearerAuth: [] }],
        responses: {
          200: { description: "Patient profile updated" },
          401: { description: "Unauthorized" },
        },
      },
    },
    "/api/admin/login": {
      post: {
        tags: ["Admin Auth"],
        summary: "Admin login",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/AdminLoginRequest" },
            },
          },
        },
        responses: {
          200: { description: "Admin authenticated" },
          401: { description: "Invalid credentials" },
        },
      },
    },
    "/api/bookings": {
      post: {
        tags: ["Bookings"],
        summary: "Create a booking as a logged-in patient",
        security: [{ patientBearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/BookingCreateRequest" },
            },
          },
        },
        responses: {
          201: { description: "Booking created" },
          401: { description: "Unauthorized" },
        },
      },
      get: {
        tags: ["Bookings"],
        summary: "List bookings for admin",
        security: [{ adminBearerAuth: [] }],
        parameters: [
          {
            in: "query",
            name: "page",
            schema: { type: "integer", example: 1 },
          },
          {
            in: "query",
            name: "limit",
            schema: { type: "integer", example: 5 },
          },
          {
            in: "query",
            name: "status",
            schema: { type: "string", example: "Pending" },
          },
          {
            in: "query",
            name: "date",
            schema: { type: "string", format: "date" },
          },
        ],
        responses: {
          200: { description: "Paginated bookings" },
          401: { description: "Unauthorized" },
        },
      },
    },
    "/api/bookings/{id}/payment": {
      post: {
        tags: ["Bookings"],
        summary: "Complete payment for a patient booking",
        security: [{ patientBearerAuth: [] }],
        parameters: [
          {
            in: "path",
            name: "id",
            required: true,
            schema: { type: "string" },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/BookingPaymentRequest" },
            },
          },
        },
        responses: {
          200: { description: "Payment completed" },
          400: { description: "Invalid payment method" },
          401: { description: "Unauthorized" },
          403: { description: "Forbidden" },
        },
      },
    },
    "/api/bookings/{id}/status": {
      patch: {
        tags: ["Bookings"],
        summary: "Update booking status",
        security: [{ adminBearerAuth: [] }],
        parameters: [
          {
            in: "path",
            name: "id",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          200: { description: "Status updated" },
          401: { description: "Unauthorized" },
        },
      },
    },
  },
};
