const mongoose = require('mongoose');

const guestSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Guest name is required'],
      trim: true,
      maxlength: 100,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      index: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    segment: {
      type: String,
      enum: ['VIP', 'Regular', 'New', 'No-Show Risk'],
      default: 'Regular',
    },
    allergies: {
      type: [String],
      default: [],
    },
    preferences: {
      type: [String],
      default: [],
    },
    favoriteTable: {
      type: String,
      default: '',
      trim: true,
    },
    totalVisits: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalSpend: {
      type: Number,
      default: 0,
      min: 0,
    },
    averageSpend: {
      type: Number,
      default: 0,
      min: 0,
    },
    noShowCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    hostNotes: {
      type: String,
      default: '',
      trim: true,
    },
    lastVisitAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Guest', guestSchema);
