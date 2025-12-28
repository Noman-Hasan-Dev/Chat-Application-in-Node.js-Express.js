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
    const hashedPassword = await bcrypt.hash("password123", 10);

    // create test users
    const users = [
      {
        name: "John Doe",
        email: "john@example.com",
        mobile: "01711111111",
        password: hashedPassword,
        role: "user",
      },
      {
        name: "Jane Smith",
        email: "jane@example.com",
        mobile: "01722222222",
        password: hashedPassword,
        role: "user",
      },
    ];

    try {
      for (const userData of users) {
        const existingUser = await User.findOne({ email: userData.email });
        if (!existingUser) {
          const user = new User(userData);
          await user.save();
          console.log(`✅ User created: ${userData.name} (${userData.email})`);
        } else {
          console.log(`⚠️ User already exists: ${userData.email}`);
        }
      }
      process.exit(0);
    } catch (error) {
      console.log("❌ Error creating users:", error.message);
      process.exit(1);
    }
  })
  .catch((err) => {
    console.log("❌ Database connection error:", err.message);
    process.exit(1);
  });
