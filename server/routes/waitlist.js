const express = require('express');
const WaitlistEntry = require('../models/WaitlistEntry');
const Table = require('../models/Table');
const Reservation = require('../models/Reservation');
const { requireAuth } = require('../middleware/auth');
const { requireFields } = require('../middleware/validate');
const {
  getTodayDateString,
  generateReferenceCode,
  findOrCreateGuest,
} = require('../utils/crmHelpers');

const router = express.Router();
router.use(requireAuth);

// GET /api/waitlist
router.get('/', async (req, res, next) => {
  try {
    const entries = await WaitlistEntry.find()
      .populate('tableId')
      .sort({ createdAt: 1 });
    res.json({ waitlist: entries });
  } catch (err) {
    next(err);
  }
});

// POST /api/waitlist
router.post('/', requireFields(['guestName', 'phone', 'partySize']), async (req, res, next) => {
  try {
    const {
      guestName,
      phone,
      partySize,
      quotedWaitMinutes = 15,
      zonePreference = 'any',
      dietaryTags = [],
      notes = '',
    } = req.body;

    const entry = await WaitlistEntry.create({
      guestName: guestName.trim(),
      phone: phone.trim(),
      partySize: Number(partySize),
      quotedWaitMinutes: Number(quotedWaitMinutes),
      zonePreference,
      dietaryTags,
      notes,
      status: 'waiting',
    });

    res.status(201).json({ entry });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/waitlist/:id/notify
router.patch('/:id/notify', async (req, res, next) => {
  try {
    const entry = await WaitlistEntry.findById(req.params.id);
    if (!entry) {
      return res.status(404).json({ error: 'Waitlist entry not found.' });
    }
    if (entry.status === 'seated' || entry.status === 'cancelled') {
      return res.status(400).json({ error: `Cannot notify a ${entry.status} party.` });
    }

    entry.status = 'notified';
    entry.notifiedAt = new Date();
    entry.notes = entry.notes
      ? `${entry.notes} · SMS ready alert sent`
      : 'Table-ready SMS alert sent';
    await entry.save();

    res.json({ entry });
  } catch (err) {
    next(err);
  }
});

// POST /api/waitlist/:id/seat — One-click assign to an available table
router.post('/:id/seat', requireFields(['tableId']), async (req, res, next) => {
  try {
    const entry = await WaitlistEntry.findById(req.params.id);
    if (!entry) {
      return res.status(404).json({ error: 'Waitlist entry not found.' });
    }
    if (entry.status === 'seated') {
      return res.status(400).json({ error: 'Party is already seated.' });
    }

    const table = await Table.findById(req.body.tableId);
    if (!table) {
      return res.status(404).json({ error: 'Table not found.' });
    }
    if (table.status !== 'available') {
      return res.status(400).json({ error: `Table ${table.tableNumber} is currently ${table.status}.` });
    }

    const now = new Date();
    const guest = await findOrCreateGuest({
      name: entry.guestName,
      phone: entry.phone,
      dietaryTags: entry.dietaryTags,
    });

    const hour = now.getHours();
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 === 0 ? 12 : hour % 12;
    const mins = String(now.getMinutes()).padStart(2, '0');
    const timeSlot = `${hour12}:${mins} ${ampm}`;
    const servicePeriod = hour >= 16 ? 'dinner' : 'lunch';

    const referenceCode = await generateReferenceCode();
    const reservation = await Reservation.create({
      referenceCode,
      guestId: guest._id,
      guestName: entry.guestName,
      guestPhone: entry.phone,
      date: getTodayDateString(),
      timeSlot,
      servicePeriod,
      partySize: entry.partySize,
      zonePreference: entry.zonePreference,
      tableId: table._id,
      tableNumber: table.tableNumber,
      status: 'seated',
      source: 'walkin',
      dietaryTags: entry.dietaryTags,
      specialRequests: entry.notes,
      estimatedSpend: entry.partySize * 34,
      seatedAt: now,
    });

    table.status = 'seated';
    table.activeReservationId = reservation._id;
    table.seatedAt = now;
    await table.save();

    entry.status = 'seated';
    entry.tableId = table._id;
    entry.tableNumber = table.tableNumber;
    entry.seatedAt = now;
    await entry.save();

    res.json({ entry, table, reservation });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/waitlist/:id/cancel
router.patch('/:id/cancel', async (req, res, next) => {
  try {
    const entry = await WaitlistEntry.findById(req.params.id);
    if (!entry) {
      return res.status(404).json({ error: 'Waitlist entry not found.' });
    }
    entry.status = 'cancelled';
    await entry.save();
    res.json({ entry });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
