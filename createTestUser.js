// external imports
const bcrypt = require("bcrypt");
const dotenv = require("dotenv");
const mongoose = require("mongoose");

// internal imports
const User = require("./models/People");

// load env
dotenv.config();

// connect to mongodb
mongoose
  .connect(process.env.MONGO_CONNECTION_STRING, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(async () => {
    console.log("Database connected successfully!");

    // hash password
    const hashedPassword = await bcrypt.hash("12345678", 10);

    // create a test user
    const testUser = new User({
      name: "Test User",
      email: "test@example.com",
      mobile: "01700000000",
      password: hashedPassword,
      role: "user",
    });

    try {
      const savedUser = await testUser.save();
      console.log("✅ Test user created successfully!");
      console.log("Email: test@example.com");
      console.log("Mobile: 01700000000");
      console.log("Password: 12345678");
      process.exit(0);
    } catch (error) {
      console.log("❌ Error creating user:", error.message);
      process.exit(1);
    }
  })
  .catch((err) => {
    console.log("❌ Database connection error:", err.message);
    process.exit(1);
  });
