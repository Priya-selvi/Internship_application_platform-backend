// Application model
const { Schema, model, Types } = require('mongoose');

const applicationSchema = new Schema({
  internship: { type: Types.ObjectId, ref: 'Internship', required: true },
  student: { type: Types.ObjectId, ref: 'User', required: true }, // role=student
  resumeUrl: String,
  coverLetter: String,
  status: { type: String, enum: ['applied','accept','reject'], default: 'applied' }
}, { timestamps: true });

applicationSchema.index({ internship: 1, student: 1 }, { unique: true }); // one application per student per internship

module.exports = model('Application', applicationSchema);
