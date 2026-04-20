const mongoose = require("mongoose");

const connectToDatabase = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    console.log("[DB] MONGO_URI not set. Running with in-memory storage.");
    return false;
  }

  try {
    await mongoose.connect(mongoUri);
    console.log("[DB] Connected to MongoDB.");
    return true;
  } catch (error) {
    console.error(
      "[DB] MongoDB connection failed. Falling back to in-memory storage.",
    );
    console.error(error.message);
    return false;
  }
};

module.exports = { connectToDatabase };
