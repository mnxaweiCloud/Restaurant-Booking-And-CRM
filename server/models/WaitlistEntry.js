const mongoose = require('mongoose');

const waitlistEntrySchema = new mongoose.Schema(
  {
    guestName: {
      type: String,
      required: [true, 'Guest name is required'],
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    partySize: {
      type: Number,
      required: true,
      min: 1,
      max: 16,
    },
    quotedWaitMinutes: {
      type: Number,
      default: 15,
      min: 0,
      max: 180,
    },
    zonePreference: {
      type: String,
      enum: ['any', 'main', 'patio', 'bar'],
      default: 'any',
    },
    dietaryTags: {
      type: [String],
      default: [],
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: ['waiting', 'notified', 'seated', 'cancelled'],
      default: 'waiting',
    },
    tableId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Table',
      default: null,
    },
    tableNumber: {
      type: String,
      default: '',
    },
    notifiedAt: {
      type: Date,
      default: null,
    },
    seatedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('WaitlistEntry', waitlistEntrySchema);
