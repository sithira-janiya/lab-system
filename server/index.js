require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const swaggerUi = require("swagger-ui-express");

const { connectToDatabase } = require("./config/db");
const Test = require("./models/Test");
const Booking = require("./models/Booking");
const Patient = require("./models/Patient");
const { adminAuthMiddleware } = require("./middleware/adminAuth");
const { patientAuthMiddleware } = require("./middleware/patientAuth");

// Import routes
const adminRoutes = require("./routes/adminRoutes");
const patientRoutes = require("./routes/patientRoutes");
const openApiSpec = require("./docs/openapi");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

let isMongoConnected = false;

// Default tests for initialization
const defaultTests = [
  {
    id: "t1",
    name: "Complete Blood Count",
    price: 1500,
    description: "Evaluates overall health and detects blood-related issues.",
    category: "Blood",
  },
  {
    id: "t2",
    name: "Fasting Blood Sugar",
    price: 1200,
    description: "Checks blood glucose after fasting period.",
    category: "Diabetes",
  },
  {
    id: "t3",
    name: "Urine Full Report",
    price: 900,
    description: "Screens kidney function and urinary tract conditions.",
    category: "Urine",
  },
  {
    id: "t4",
    name: "Lipid Profile",
    price: 2000,
    description: "Measures cholesterol and triglyceride levels.",
    category: "Heart",
  },
];

const inMemoryState = {
  tests: [...defaultTests],
  bookings: [],
};

// Constants
const ALLOWED_BOOKING_STATUSES = ["Pending", "Confirmed", "Cancelled"];
const ALLOWED_PAYMENT_METHODS = ["card", "upi", "wallet", "cash"];
const PHONE_REGEX = /^\+?\d{10,12}$/;

// ==================== Routes ====================

// Register routes
app.use("/api/admin", adminRoutes);
app.use("/api/patient", patientRoutes);
app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Lab backend is running",
    database: isMongoConnected ? "mongodb" : "in-memory",
  });
});

// ==================== Test Endpoints ====================

// Get all tests (public endpoint - for guests and patients)
app.get("/api/tests", async (req, res) => {
  const search = (req.query.search || "").trim().toLowerCase();

  try {
    if (isMongoConnected) {
      const filter = search
        ? {
            name: { $regex: search, $options: "i" },
          }
        : {};

      const tests = await Test.find(filter).sort({ name: 1 });
      return res.json({ success: true, data: tests });
    }

    const filtered = inMemoryState.tests.filter((test) =>
      test.name.toLowerCase().includes(search),
    );

    return res.json({ success: true, data: filtered });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Failed to fetch tests." });
  }
});

// Utility functions for validation
const parsePrice = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : NaN;
};

const normalizePhone = (value = "") => value.replace(/[\s-]/g, "");

const isValidPhone = (value = "") => PHONE_REGEX.test(normalizePhone(value));

const isValidPreferredDate = (dateString = "") => {
  if (!dateString) return false;
  const parsedDate = new Date(dateString);
  if (Number.isNaN(parsedDate.getTime())) return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  parsedDate.setHours(0, 0, 0, 0);

  return parsedDate >= today;
};

const formatPreferredDate = (dateString = "") => {
  const parsedDate = new Date(dateString);
  return Number.isNaN(parsedDate.getTime()) ? null : parsedDate.toISOString();
};

const validateTestPayload = ({ name, price }) => {
  if (!name || String(name).trim().length < 2) {
    return "Test name must contain at least 2 characters.";
  }

  const parsedPrice = parsePrice(price);
  if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
    return "Price must be a valid number greater than 0.";
  }

  return null;
};

const validateBookingPayload = ({
  patientName,
  phone,
  testId,
  testName,
  preferredDate,
}) => {
  if (!patientName || String(patientName).trim().length < 2) {
    return "Patient name must contain at least 2 characters.";
  }

  if (!isValidPhone(phone)) {
    return "Phone number must contain 10 to 12 digits (optional + prefix).";
  }

  if (!testId || !testName) {
    return "Test details are required to create a booking.";
  }

  if (!isValidPreferredDate(preferredDate)) {
    return "Preferred date must be today or a future date.";
  }

  return null;
};

const shapeTest = (payload) => ({
  name: String(payload.name).trim(),
  price: parsePrice(payload.price),
  description: String(payload.description || "").trim(),
  category: String(payload.category || "General").trim() || "General",
});

const shapeBooking = (payload) => ({
  patientName: String(payload.patientName).trim(),
  phone: normalizePhone(payload.phone),
  testId: String(payload.testId),
  testName: String(payload.testName).trim(),
  preferredDate: formatPreferredDate(payload.preferredDate),
  notes: String(payload.notes || "").trim(),
});

const getInMemoryTestById = (testId) =>
  inMemoryState.tests.find((test) => test.id === String(testId));

// Create test (admin only)
app.post("/api/tests", adminAuthMiddleware, async (req, res) => {
  const error = validateTestPayload(req.body);
  if (error) {
    return res.status(400).json({ success: false, message: error });
  }

  const payload = shapeTest(req.body);

  try {
    if (isMongoConnected) {
      const created = await Test.create(payload);
      return res.status(201).json({
        success: true,
        data: created,
        message: "Test added successfully.",
      });
    }

    const created = {
      id: `t-${Date.now()}`,
      ...payload,
    };
    inMemoryState.tests.push(created);

    return res.status(201).json({
      success: true,
      data: created,
      message: "Test added successfully.",
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Failed to add test." });
  }
});

// Update test (admin only)
app.put("/api/tests/:id", adminAuthMiddleware, async (req, res) => {
  const error = validateTestPayload(req.body);
  if (error) {
    return res.status(400).json({ success: false, message: error });
  }

  const payload = shapeTest(req.body);
  const { id } = req.params;

  try {
    if (isMongoConnected) {
      const updated = await Test.findByIdAndUpdate(id, payload, {
        returnDocument: "after",
        runValidators: true,
      });
      if (!updated) {
        return res
          .status(404)
          .json({ success: false, message: "Test not found." });
      }
      return res.json({
        success: true,
        data: updated,
        message: "Test updated successfully.",
      });
    }

    const index = inMemoryState.tests.findIndex((item) => item.id === id);
    if (index === -1) {
      return res
        .status(404)
        .json({ success: false, message: "Test not found." });
    }

    inMemoryState.tests[index] = {
      ...inMemoryState.tests[index],
      ...payload,
    };

    return res.json({
      success: true,
      data: inMemoryState.tests[index],
      message: "Test updated successfully.",
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Failed to update test." });
  }
});

// Delete test (admin only)
app.delete("/api/tests/:id", adminAuthMiddleware, async (req, res) => {
  const { id } = req.params;

  try {
    if (isMongoConnected) {
      if (!mongoose.isValidObjectId(id)) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid test id." });
      }

      const hasBookings = await Booking.exists({ testId: String(id) });
      if (hasBookings) {
        return res.status(400).json({
          success: false,
          message: "Cannot delete a test that is already used in bookings.",
        });
      }

      const deleted = await Test.findByIdAndDelete(id);
      if (!deleted) {
        return res
          .status(404)
          .json({ success: false, message: "Test not found." });
      }

      return res.json({ success: true, message: "Test deleted successfully." });
    }

    const hasBookings = inMemoryState.bookings.some(
      (booking) => booking.testId === String(id),
    );
    if (hasBookings) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete a test that is already used in bookings.",
      });
    }

    const previousLength = inMemoryState.tests.length;
    inMemoryState.tests = inMemoryState.tests.filter(
      (test) => test.id !== String(id),
    );

    if (inMemoryState.tests.length === previousLength) {
      return res
        .status(404)
        .json({ success: false, message: "Test not found." });
    }

    return res.json({ success: true, message: "Test deleted successfully." });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Failed to delete test." });
  }
});

// ==================== Booking Endpoints ====================

// Create booking (requires patient auth OR guest - eventually move to patient only)
app.post("/api/bookings", patientAuthMiddleware, async (req, res) => {
  const error = validateBookingPayload(req.body);
  if (error) {
    return res.status(400).json({ success: false, message: error });
  }

  const bookingPayload = shapeBooking(req.body);
  const { testId } = bookingPayload;

  try {
    const patient = isMongoConnected
      ? await Patient.findById(req.patientId)
      : null;

    if (isMongoConnected && !patient) {
      return res
        .status(404)
        .json({ success: false, message: "Patient profile not found." });
    }

    const resolvedBooking = {
      ...bookingPayload,
      patientId: req.patientId,
      patientName: isMongoConnected ? patient.name : bookingPayload.patientName,
      phone: isMongoConnected ? patient.phone : bookingPayload.phone,
    };

    if (isMongoConnected) {
      if (!mongoose.isValidObjectId(testId)) {
        return res
          .status(400)
          .json({ success: false, message: "Selected test does not exist." });
      }

      const testRecord = await Test.findById(testId).select("price name");
      if (!testRecord) {
        return res
          .status(400)
          .json({ success: false, message: "Selected test does not exist." });
      }

      const created = await Booking.create({
        ...resolvedBooking,
        amount: testRecord.price,
        paymentStatus: "Pending",
        paymentMethod: "",
        paymentReference: "",
      });

      return res
        .status(201)
        .json({ success: true, data: created, message: "Booking created." });
    }

    const memoryTest = getInMemoryTestById(testId);
    if (!memoryTest) {
      return res
        .status(400)
        .json({ success: false, message: "Selected test does not exist." });
    }

    const created = {
      id: `b-${Date.now()}`,
      ...resolvedBooking,
      amount: memoryTest.price,
      paymentStatus: "Pending",
      paymentMethod: "",
      paymentReference: "",
      status: "Pending",
      createdAt: new Date().toISOString(),
    };

    inMemoryState.bookings.push(created);

    return res
      .status(201)
      .json({ success: true, data: created, message: "Booking created." });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Failed to create booking." });
  }
});

// Complete payment for a booking (patient only)
app.post(
  "/api/bookings/:id/payment",
  patientAuthMiddleware,
  async (req, res) => {
    const { id } = req.params;
    const paymentMethod = String(req.body?.paymentMethod || "")
      .trim()
      .toLowerCase();

    if (!ALLOWED_PAYMENT_METHODS.includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method.",
      });
    }

    try {
      if (isMongoConnected) {
        if (!mongoose.isValidObjectId(id)) {
          return res.status(400).json({
            success: false,
            message: "Invalid booking id.",
          });
        }

        const booking = await Booking.findById(id);
        if (!booking) {
          return res.status(404).json({
            success: false,
            message: "Booking not found.",
          });
        }

        if (String(booking.patientId) !== String(req.patientId)) {
          return res.status(403).json({
            success: false,
            message: "You can only pay for your own booking.",
          });
        }

        const updated = await Booking.findByIdAndUpdate(
          id,
          {
            paymentStatus: "Paid",
            paymentMethod,
            paymentReference: `LKR-${Date.now()}`,
            status: "Confirmed",
          },
          { returnDocument: "after", runValidators: true },
        );

        return res.json({
          success: true,
          data: updated,
          message: "Payment completed successfully.",
        });
      }

      const index = inMemoryState.bookings.findIndex(
        (booking) => booking.id === id,
      );
      if (index === -1) {
        return res.status(404).json({
          success: false,
          message: "Booking not found.",
        });
      }

      if (
        String(inMemoryState.bookings[index].patientId) !==
        String(req.patientId)
      ) {
        return res.status(403).json({
          success: false,
          message: "You can only pay for your own booking.",
        });
      }

      inMemoryState.bookings[index] = {
        ...inMemoryState.bookings[index],
        paymentStatus: "Paid",
        paymentMethod,
        paymentReference: `LKR-${Date.now()}`,
        status: "Confirmed",
      };

      return res.json({
        success: true,
        data: inMemoryState.bookings[index],
        message: "Payment completed successfully.",
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Failed to complete payment.",
      });
    }
  },
);

// Get bookings for authenticated patient
app.get("/api/patient/bookings", patientAuthMiddleware, async (req, res) => {
  const status = String(req.query.status || "").trim();
  const dateFrom = String(req.query.dateFrom || "").trim();
  const dateTo = String(req.query.dateTo || "").trim();
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 5));

  try {
    if (isMongoConnected) {
      const filter = { patientId: String(req.patientId) };

      if (status && ALLOWED_BOOKING_STATUSES.includes(status)) {
        filter.status = status;
      }

      const preferredDateRange = {};
      if (dateFrom) {
        const parsedFrom = new Date(dateFrom);
        if (!Number.isNaN(parsedFrom.getTime())) {
          parsedFrom.setHours(0, 0, 0, 0);
          preferredDateRange.$gte = parsedFrom;
        }
      }

      if (dateTo) {
        const parsedTo = new Date(dateTo);
        if (!Number.isNaN(parsedTo.getTime())) {
          parsedTo.setHours(0, 0, 0, 0);
          parsedTo.setDate(parsedTo.getDate() + 1);
          preferredDateRange.$lt = parsedTo;
        }
      }

      if (Object.keys(preferredDateRange).length > 0) {
        filter.preferredDate = preferredDateRange;
      }

      const total = await Booking.countDocuments(filter);
      const bookings = await Booking.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit);

      return res.json({
        success: true,
        data: bookings,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      });
    }

    let items = inMemoryState.bookings
      .filter((item) => String(item.patientId) === String(req.patientId))
      .slice()
      .reverse();

    if (status && ALLOWED_BOOKING_STATUSES.includes(status)) {
      items = items.filter((item) => item.status === status);
    }

    if (dateFrom) {
      const from = new Date(dateFrom);
      if (!Number.isNaN(from.getTime())) {
        from.setHours(0, 0, 0, 0);
        items = items.filter((item) => {
          const preferred = new Date(item.preferredDate);
          return !Number.isNaN(preferred.getTime()) && preferred >= from;
        });
      }
    }

    if (dateTo) {
      const to = new Date(dateTo);
      if (!Number.isNaN(to.getTime())) {
        to.setHours(23, 59, 59, 999);
        items = items.filter((item) => {
          const preferred = new Date(item.preferredDate);
          return !Number.isNaN(preferred.getTime()) && preferred <= to;
        });
      }
    }

    const total = items.length;
    const paginated = items.slice((page - 1) * limit, page * limit);

    return res.json({
      success: true,
      data: paginated,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch patient bookings.",
    });
  }
});

// Get bookings (admin only, filtered by admin view)
app.get("/api/bookings", adminAuthMiddleware, async (req, res) => {
  const status = String(req.query.status || "").trim();
  const date = String(req.query.date || "").trim();
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 5));

  try {
    if (isMongoConnected) {
      const filter = {};

      if (status && ALLOWED_BOOKING_STATUSES.includes(status)) {
        filter.status = status;
      }

      if (date) {
        const dayStart = new Date(date);
        if (!Number.isNaN(dayStart.getTime())) {
          dayStart.setHours(0, 0, 0, 0);
          const dayEnd = new Date(dayStart);
          dayEnd.setDate(dayEnd.getDate() + 1);
          filter.preferredDate = { $gte: dayStart, $lt: dayEnd };
        }
      }

      const total = await Booking.countDocuments(filter);
      const bookings = await Booking.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit);

      return res.json({
        success: true,
        data: bookings,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      });
    }

    let items = inMemoryState.bookings.slice().reverse();

    if (status && ALLOWED_BOOKING_STATUSES.includes(status)) {
      items = items.filter((item) => item.status === status);
    }

    if (date) {
      items = items.filter((item) => {
        const parsed = new Date(item.preferredDate);
        if (Number.isNaN(parsed.getTime())) {
          return false;
        }

        const itemDate = parsed.toISOString().slice(0, 10);
        return itemDate === date;
      });
    }

    const total = items.length;
    const paginated = items.slice((page - 1) * limit, page * limit);

    return res.json({
      success: true,
      data: paginated,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Failed to fetch bookings." });
  }
});

// Update booking status (admin only)
app.patch("/api/bookings/:id/status", adminAuthMiddleware, async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!ALLOWED_BOOKING_STATUSES.includes(status)) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid booking status." });
  }

  try {
    if (isMongoConnected) {
      const updated = await Booking.findByIdAndUpdate(
        id,
        { status },
        { returnDocument: "after", runValidators: true },
      );
      if (!updated) {
        return res
          .status(404)
          .json({ success: false, message: "Booking not found." });
      }
      return res.json({
        success: true,
        data: updated,
        message: "Booking status updated.",
      });
    }

    const index = inMemoryState.bookings.findIndex(
      (booking) => booking.id === id,
    );
    if (index === -1) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found." });
    }

    inMemoryState.bookings[index].status = status;
    return res.json({
      success: true,
      data: inMemoryState.bookings[index],
      message: "Booking status updated.",
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Failed to update booking status." });
  }
});

// ==================== Server Initialization ====================
const startServer = async () => {
  isMongoConnected = await connectToDatabase();

  if (isMongoConnected) {
    const count = await Test.countDocuments();
    if (count === 0) {
      await Test.insertMany(defaultTests.map(({ id, ...rest }) => rest));
      console.log("[DB] Seeded default tests.");
    }
  }

  app.listen(PORT, () => {
    console.log(`[Server] API running on http://localhost:${PORT}`);
  });
};

if (require.main === module) {
  startServer();
}

module.exports = {
  app,
  startServer,
  inMemoryState,
};
