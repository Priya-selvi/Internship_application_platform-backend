// seedAdmin.js
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

// 1. Connect to MongoDB
const MONGO_URI = "mongodb+srv://2315041_db_user:Priya%402005@cluster0.vpjsxxq.mongodb.net/internshipDB?retryWrites=true&w=majority&appName=Cluster0 "
mongoose.connect(MONGO_URI)
  .then(() => console.log("MongoDB connected..."))
  .catch(err => console.error(err));

// 2. Define User schema (match your project schema)
const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  role: { type: String, enum: ["student", "company", "admin"], default: "student" },
  companyStatus: { type: String, enum: ["pending", "approved"], default: "pending" } // only for company
});

const User = mongoose.model("User", userSchema);

// 3. Seed admin user
async function seedAdmin() {
  try {
    const existing = await User.findOne({ email: "admin@ias.com" });
    if (existing) {
      console.log("✅ Admin already exists");
      process.exit(0);
    }

    const hashedPassword = await bcrypt.hash("Admin#123", 10);

    const admin = new User({
      name: "Super Admin",
      email: "admin@ias.com",
      password: hashedPassword,
      role: "admin"
    });

    await admin.save();
    console.log("✅ Admin user created successfully");
    process.exit(0);
  } catch (err) {
    console.error("❌ Error seeding admin:", err);
    process.exit(1);
  }
}

seedAdmin();
