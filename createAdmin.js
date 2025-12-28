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

    // hash password for admin
    const hashedPassword = await bcrypt.hash("admin123", 10);

    // create admin user
    const adminUser = new User({
      name: "Admin User",
      email: "admin@example.com",
      mobile: "01755555555",
      password: hashedPassword,
      role: "admin",
    });

    try {
      const savedUser = await adminUser.save();
      console.log("✅ Admin user created successfully!");
      console.log("Email: admin@example.com");
      console.log("Mobile: 01755555555");
      console.log("Password: admin123");
      process.exit(0);
    } catch (error) {
      console.log("❌ Error creating admin:", error.message);
      process.exit(1);
    }
  })
  .catch((err) => {
    console.log("❌ Database connection error:", err.message);
    process.exit(1);
  });
