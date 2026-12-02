const mongoose = require('mongoose');

const reservationSchema = new mongoose.Schema(
  {
    referenceCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    guestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Guest',
      required: true,
    },
    guestName: {
      type: String,
      required: true,
      trim: true,
    },
    guestPhone: {
      type: String,
      required: true,
      trim: true,
    },
    guestEmail: {
      type: String,
      default: '',
      trim: true,
      lowercase: true,
    },
    date: {
      type: String, // YYYY-MM-DD
      required: true,
      index: true,
    },
    timeSlot: {
      type: String, // e.g., "12:30 PM"
      required: true,
    },
    servicePeriod: {
      type: String,
      enum: ['lunch', 'dinner'],
      default: 'lunch',
    },
    partySize: {
      type: Number,
      required: true,
      min: 1,
      max: 16,
    },
    zonePreference: {
      type: String,
      enum: ['any', 'main', 'patio', 'bar'],
      default: 'any',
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
    status: {
      type: String,
      enum: ['confirmed', 'late', 'seated', 'completed', 'cancelled', 'noshow'],
      default: 'confirmed',
    },
    source: {
      type: String,
      enum: ['online', 'phone', 'walkin'],
      default: 'online',
    },
    dietaryTags: {
      type: [String],
      default: [],
    },
    specialRequests: {
      type: String,
      default: '',
      trim: true,
    },
    depositPaid: {
      type: Number,
      default: 0,
    },
    estimatedSpend: {
      type: Number,
      default: 0,
    },
    seatedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    turnMinutes: {
      type: Number,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Reservation', reservationSchema);
