const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const companySchema = new mongoose.Schema(
  {
    companyName: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true }, // ✅ added
  password: { type: String, required: true, minlength: 6 }, // ✅ added
    role: { type: String, default: "company" }, // ✅ added (so login can distinguish roles)
  googleId: { type: String, index: true, sparse: true },
  // Password reset
  resetPasswordToken: { type: String, index: true, sparse: true },
  resetPasswordExpires: Date,

    companyWebsite: String,
    companyStatus: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
    address: String,
    city: String,
    state: String,
    pincode: String,
    phone: String,
    altPhone: String,
    description: String,
    establishedYear: String,
    industry: String,
    profileCompleted: { type: Boolean, default: false }
  },
  { timestamps: true }
);

// ✅ Password hash middleware
companySchema.pre("save", async function (next) {
  // Only hash when password is present and modified
  if (!this.password || !this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// ✅ Password compare method (for login)
companySchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model("Company", companySchema);
