const mongoose = require('mongoose');

const campusCarnivalEventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    required: true,
    trim: true
  },
  venue: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true,
    trim: true
  },
  startTime: {
    type: Date,
    required: true
  },
  endTime: {
    type: Date
  },
  organizer: {
    type: String,
    default: '',
    trim: true
  },
  targetAudience: {
    type: String,
    default: '',
    trim: true
  },
  aiSummary: {
    type: String,
    default: ''
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

campusCarnivalEventSchema.index({ startTime: 1, isActive: 1 });
campusCarnivalEventSchema.index({ title: 'text', category: 'text', description: 'text', venue: 'text' });

module.exports = mongoose.model('CampusCarnivalEvent', campusCarnivalEventSchema);
