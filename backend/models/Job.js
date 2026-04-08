const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema({
  studentName: String,
  studentEmail: String,
  studentPhone: String,
  resume: String,
  coverLetter: String,
  appliedAt: {
    type: Date,
    default: Date.now
  }
}, { _id: false });

const jobSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  company: {
    type: String,
    required: true,
    trim: true
  },
  companyDetails: {
    type: String,
    default: ''
  },
  description: {
    type: String,
    required: true
  },
  requirements: {
    type: String,
    required: true
  },
  eligibility: {
    type: String,
    default: ''
  },
  departments: [{
    type: String,
    trim: true
  }],
  location: {
    type: String,
    required: true
  },
  salary: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['on-campus', 'off-campus'],
    required: true
  },
  applicationDeadline: {
    type: Date,
    required: true
  },
  driveDate: {
    type: Date,
    required: true
  },
  driveEndDate: {
    type: Date
  },
  interviewDate: {
    type: Date
  },
  contactEmail: {
    type: String,
    required: true
  },
  applicationLink: {
    type: String,
    default: ''
  },
  isActive: {
    type: Boolean,
    default: true
  },
  applications: [applicationSchema]
}, {
  timestamps: true
});

jobSchema.index({ company: 'text', title: 'text', description: 'text', requirements: 'text' });
jobSchema.index({ isActive: 1, driveDate: 1, applicationDeadline: 1 });

module.exports = mongoose.model('Job', jobSchema);
