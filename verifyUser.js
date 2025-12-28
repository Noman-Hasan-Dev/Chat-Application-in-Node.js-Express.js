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

    try {
      // find the test user
      const user = await User.findOne({ email: "test@example.com" });

      if (user) {
        console.log("✅ User found!");
        console.log("Name:", user.name);
        console.log("Email:", user.email);
        console.log("Mobile:", user.mobile);
        console.log("Hashed Password:", user.password);

        // Test password
        const testPassword = "12345678";
        const isValidPassword = await bcrypt.compare(
          testPassword,
          user.password
        );

        console.log(`\n🔐 Password Test (trying: "${testPassword}"):`);
        console.log("Is Valid:", isValidPassword);

        process.exit(0);
      } else {
        console.log("❌ User not found!");
        process.exit(1);
      }
    } catch (error) {
      console.log("❌ Error:", error.message);
      process.exit(1);
    }
  })
  .catch((err) => {
    console.log("❌ Database connection error:", err.message);
    process.exit(1);
  });
