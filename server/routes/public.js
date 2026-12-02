const express = require('express');
const Reservation = require('../models/Reservation');
const Table = require('../models/Table');
const { requireFields, isValidEmail } = require('../middleware/validate');
const {
  normalizePhone,
  getTodayDateString,
  generateReferenceCode,
  findOrCreateGuest,
  findAvailableTables,
  SERVICE_SLOTS,
  inferServicePeriod,
} = require('../utils/crmHelpers');

const router = express.Router();

// GET /api/public/availability?date=YYYY-MM-DD&partySize=4&zone=any&servicePeriod=lunch
router.get('/availability', async (req, res, next) => {
  try {
    const date = req.query.date || getTodayDateString();
    const partySize = Math.max(1, Number(req.query.partySize) || 2);
    const zonePreference = req.query.zone || 'any';
    const servicePeriod = req.query.servicePeriod === 'dinner' ? 'dinner' : 'lunch';

    const slotsList = SERVICE_SLOTS[servicePeriod];
    const slots = await Promise.all(
      slotsList.map(async (timeSlot) => {
        const availableTables = await findAvailableTables({
          date,
          timeSlot,
          partySize,
          zonePreference,
          includeWalkinTables: false,
        });
        return {
          timeSlot,
          available: availableTables.length > 0,
          openTableCount: availableTables.length,
          bestTable: availableTables[0]
            ? {
                id: availableTables[0]._id,
                tableNumber: availableTables[0].tableNumber,
                zone: availableTables[0].zone,
                seats: availableTables[0].seats,
              }
            : null,
        };
      })
    );

    res.json({ date, partySize, zone: zonePreference, servicePeriod, slots });
  } catch (err) {
    next(err);
  }
});

// POST /api/public/reservations — Public customer booking (no auth required)
router.post(
  '/reservations',
  requireFields(['guestName', 'guestPhone', 'date', 'timeSlot', 'partySize']),
  async (req, res, next) => {
    try {
      const {
        guestName,
        guestPhone,
        guestEmail = '',
        date,
        timeSlot,
        partySize,
        zonePreference = 'any',
        dietaryTags = [],
        specialRequests = '',
      } = req.body;

      if (guestEmail && !isValidEmail(guestEmail)) {
        return res.status(400).json({ error: 'Please provide a valid email address.' });
      }

      const parsedParty = Number(partySize);
      const openTables = await findAvailableTables({
        date,
        timeSlot,
        partySize: parsedParty,
        zonePreference,
        includeWalkinTables: false,
      });

      if (openTables.length === 0) {
        return res.status(409).json({
          error: `No tables are available for ${parsedParty} guests at ${timeSlot} on ${date} in that zone. Please select another time slot or seating area.`,
        });
      }

      const assignedTable = openTables[0];
      const guest = await findOrCreateGuest({
        name: guestName,
        phone: guestPhone,
        email: guestEmail,
        dietaryTags,
      });

      const referenceCode = await generateReferenceCode();
      const servicePeriod = inferServicePeriod(timeSlot);

      const reservation = await Reservation.create({
        referenceCode,
        guestId: guest._id,
        guestName: guest.name,
        guestPhone: guest.phone,
        guestEmail: guest.email,
        date,
        timeSlot,
        servicePeriod,
        partySize: parsedParty,
        zonePreference: assignedTable.zone,
        tableId: assignedTable._id,
        tableNumber: assignedTable.tableNumber,
        status: 'confirmed',
        source: 'online',
        dietaryTags,
        specialRequests,
        depositPaid: parsedParty >= 4 ? 40 : 0,
        estimatedSpend: parsedParty * 38,
      });

      if (date === getTodayDateString() && assignedTable.status === 'available') {
        assignedTable.status = 'reserved';
        assignedTable.activeReservationId = reservation._id;
        await assignedTable.save();
      }

      const populated = await Reservation.findById(reservation._id).populate('tableId');
      res.status(201).json({ reservation: populated });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/public/reservations/lookup?code=TP-4829&phone=...
router.get('/reservations/lookup', async (req, res, next) => {
  try {
    const rawCode = String(req.query.code || '').replace(/^#/, '').trim().toUpperCase();
    const rawPhone = normalizePhone(req.query.phone || '');

    if (!rawCode && !rawPhone) {
      return res.status(400).json({ error: 'Enter a confirmation code or phone number.' });
    }

    let reservation = null;
    if (rawCode) {
      reservation = await Reservation.findOne({ referenceCode: rawCode }).populate('tableId');
    }

    if (!reservation && rawPhone.length >= 7) {
      const candidates = await Reservation.find()
        .populate('tableId')
        .sort({ date: -1, createdAt: -1 });
      reservation =
        candidates.find((r) => normalizePhone(r.guestPhone) === rawPhone) || null;
    }

    if (!reservation) {
      return res.status(404).json({
        error: 'No reservation matched that confirmation code or phone number.',
      });
    }

    res.json({ reservation });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/public/reservations/:code — Guest self-service modify
router.patch('/reservations/:code', async (req, res, next) => {
  try {
    const cleanCode = req.params.code.replace(/^#/, '').trim().toUpperCase();
    const reservation = await Reservation.findOne({ referenceCode: cleanCode });
    if (!reservation) {
      return res.status(404).json({ error: 'Reservation not found.' });
    }
    if (['cancelled', 'completed', 'noshow'].includes(reservation.status)) {
      return res.status(400).json({
        error: `Cannot modify a reservation that is already ${reservation.status}.`,
      });
    }

    const nextDate = req.body.date || reservation.date;
    const nextTime = req.body.timeSlot || reservation.timeSlot;
    const nextParty = Number(req.body.partySize || reservation.partySize);
    const nextZone = req.body.zonePreference || reservation.zonePreference;

    const needsTableCheck =
      nextDate !== reservation.date ||
      nextTime !== reservation.timeSlot ||
      nextParty !== reservation.partySize ||
      nextZone !== reservation.zonePreference;

    if (needsTableCheck) {
      const openTables = await findAvailableTables({
        date: nextDate,
        timeSlot: nextTime,
        partySize: nextParty,
        zonePreference: nextZone,
        excludeReservationId: reservation._id,
        includeWalkinTables: false,
      });

      if (openTables.length === 0) {
        return res.status(409).json({
          error: `No tables available for ${nextParty} guests at ${nextTime} on ${nextDate}.`,
        });
      }

      const oldTable = reservation.tableId ? await Table.findById(reservation.tableId) : null;
      const newTable = openTables[0];

      if (oldTable && String(oldTable._id) !== String(newTable._id)) {
        if (String(oldTable.activeReservationId) === String(reservation._id)) {
          oldTable.status = 'available';
          oldTable.activeReservationId = null;
          await oldTable.save();
        }
      }

      reservation.tableId = newTable._id;
      reservation.tableNumber = newTable.tableNumber;

      if (nextDate === getTodayDateString() && newTable.status === 'available') {
        newTable.status = 'reserved';
        newTable.activeReservationId = reservation._id;
        await newTable.save();
      }
    }

    reservation.date = nextDate;
    reservation.timeSlot = nextTime;
    reservation.partySize = nextParty;
    reservation.zonePreference = nextZone;
    reservation.servicePeriod = inferServicePeriod(nextTime);
    if (req.body.specialRequests !== undefined) {
      reservation.specialRequests = req.body.specialRequests;
    }

    await reservation.save();
    const populated = await Reservation.findById(reservation._id).populate('tableId');
    res.json({ reservation: populated });
  } catch (err) {
    next(err);
  }
});

// POST /api/public/reservations/:code/cancel
router.post('/reservations/:code/cancel', async (req, res, next) => {
  try {
    const cleanCode = req.params.code.replace(/^#/, '').trim().toUpperCase();
    const reservation = await Reservation.findOne({ referenceCode: cleanCode });
    if (!reservation) {
      return res.status(404).json({ error: 'Reservation not found.' });
    }
    if (reservation.status === 'completed') {
      return res.status(400).json({ error: 'Cannot cancel a completed reservation.' });
    }

    reservation.status = 'cancelled';
    await reservation.save();

    if (reservation.tableId) {
      const table = await Table.findById(reservation.tableId);
      if (table && String(table.activeReservationId) === String(reservation._id)) {
        table.status = 'available';
        table.activeReservationId = null;
        table.seatedAt = null;
        await table.save();
      }
    }

    const populated = await Reservation.findById(reservation._id).populate('tableId');
    res.json({ reservation: populated });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
