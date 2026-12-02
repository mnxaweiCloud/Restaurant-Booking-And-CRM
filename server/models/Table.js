const mongoose = require('mongoose');

const tableSchema = new mongoose.Schema(
  {
    tableNumber: {
      type: String,
      required: [true, 'Table number is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    zone: {
      type: String,
      enum: ['main', 'patio', 'bar'],
      required: true,
    },
    seats: {
      type: Number,
      required: true,
      min: 1,
      max: 16,
    },
    shape: {
      type: String,
      enum: ['booth', 'round', 'rect', 'stool'],
      default: 'rect',
    },
    serverName: {
      type: String,
      default: 'Maya Lin',
      trim: true,
    },
    bookingMode: {
      type: String,
      enum: ['online', 'walkin', 'blocked'],
      default: 'online',
    },
    status: {
      type: String,
      enum: ['available', 'seated', 'reserved', 'overdue'],
      default: 'available',
    },
    mergedWith: {
      type: [String],
      default: [],
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
    activeReservationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Reservation',
      default: null,
    },
    seatedAt: {
      type: Date,
      default: null,
    },
    lastClearedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Table', tableSchema);
