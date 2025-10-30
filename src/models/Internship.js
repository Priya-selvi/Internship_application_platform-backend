const { Schema, model, Types } = require('mongoose');

const internshipSchema = new Schema({
  title: { type: String, required: true },
  company: { type: Types.ObjectId, ref: 'Company', required: true }, // 🔄 better to link Company, not User
  description: { type: String, required: true },
  location: String, // e.g., "Chennai" or "Remote"
  mode: { type: String, enum: ['onsite','remote','hybrid'], default: 'onsite' },
  durationWeeks: Number,
  stipend: Number,
  skills: [String],
  openUntil: Date,
  isActive: { type: Boolean, default: true },

  // ✅ Added fields
  status: { type: String, enum: ['draft', 'published', 'closed'], default: 'draft' },
  requirements: String,
  applicants: [{ type: Types.ObjectId, ref: 'User' }],
  benefits: String,
  lastUpdated: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = model('Internship', internshipSchema);
