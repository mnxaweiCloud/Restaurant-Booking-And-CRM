const express = require('express');
const Reservation = require('../models/Reservation');
const Table = require('../models/Table');
const { requireAuth } = require('../middleware/auth');
const { requireFields } = require('../middleware/validate');
const {
  getTodayDateString,
  generateReferenceCode,
  findOrCreateGuest,
  findAvailableTables,
  applyGuestStats,
  inferServicePeriod,
} = require('../utils/crmHelpers');

const router = express.Router();
router.use(requireAuth);

// GET /api/reservations
router.get('/', async (req, res, next) => {
  try {
    const { date, servicePeriod, status, search } = req.query;
    const query = {};
    if (date && date !== 'all') query.date = date;
    if (servicePeriod && servicePeriod !== 'all') query.servicePeriod = servicePeriod;
    if (status && status !== 'all') {
      if (status === 'arriving') {
        query.status = { $in: ['confirmed', 'late'] };
      } else {
        query.status = status;
      }
    }

    let reservations = await Reservation.find(query)
      .populate('guestId')
      .populate('tableId')
      .sort({ date: -1, timeSlot: 1, createdAt: -1 });

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      reservations = reservations.filter(
        (r) =>
          r.guestName.toLowerCase().includes(q) ||
          r.referenceCode.toLowerCase().includes(q) ||
          (r.tableNumber && r.tableNumber.toLowerCase().includes(q)) ||
          r.guestPhone.toLowerCase().includes(q)
      );
    }

    res.json({ reservations });
  } catch (err) {
    next(err);
  }
});

// POST /api/reservations
router.post(
  '/',
  requireFields(['guestName', 'partySize', 'timeSlot']),
  async (req, res, next) => {
    try {
      const {
        guestName,
        guestPhone = '(415) 555-0199',
        guestEmail = '',
        date = getTodayDateString(),
        timeSlot,
        servicePeriod,
        partySize,
        zonePreference = 'any',
        tableId = null,
        dietaryTags = [],
        specialRequests = '',
        source = 'phone',
      } = req.body;

      const parsedParty = Number(partySize);
      const period = servicePeriod || inferServicePeriod(timeSlot);

      let assignedTable = null;
      if (tableId) {
        assignedTable = await Table.findById(tableId);
        if (!assignedTable) {
          return res.status(404).json({ error: 'Selected table not found.' });
        }
        const conflict = await Reservation.findOne({
          date,
          timeSlot,
          tableId: assignedTable._id,
          status: { $in: ['confirmed', 'late', 'seated'] },
        });
        if (conflict) {
          return res.status(409).json({
            error: `Table ${assignedTable.tableNumber} is already booked at ${timeSlot} on ${date}.`,
          });
        }
      } else {
        const openTables = await findAvailableTables({
          date,
          timeSlot,
          partySize: parsedParty,
          zonePreference,
          includeWalkinTables: true,
        });
        assignedTable = openTables[0] || null;
      }

      const guest = await findOrCreateGuest({
        name: guestName,
        phone: guestPhone,
        email: guestEmail,
        dietaryTags,
      });

      const referenceCode = await generateReferenceCode();
      const reservation = await Reservation.create({
        referenceCode,
        guestId: guest._id,
        guestName: guest.name,
        guestPhone: guest.phone,
        guestEmail: guest.email,
        date,
        timeSlot,
        servicePeriod: period,
        partySize: parsedParty,
        zonePreference,
        tableId: assignedTable ? assignedTable._id : null,
        tableNumber: assignedTable ? assignedTable.tableNumber : '',
        status: 'confirmed',
        source,
        dietaryTags,
        specialRequests,
        estimatedSpend: parsedParty * 38,
      });

      // If for today and table is currently available, mark table reserved
      if (assignedTable && date === getTodayDateString() && assignedTable.status === 'available') {
        assignedTable.status = 'reserved';
        assignedTable.activeReservationId = reservation._id;
        await assignedTable.save();
      }

      const populated = await Reservation.findById(reservation._id)
        .populate('guestId')
        .populate('tableId');

      res.status(201).json({ reservation: populated });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/reservations/:id/status
router.patch('/:id/status', requireFields(['status']), async (req, res, next) => {
  try {
    const { status, estimatedSpend } = req.body;
    const allowed = ['confirmed', 'late', 'seated', 'completed', 'cancelled', 'noshow'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: `Invalid status: ${status}` });
    }

    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) {
      return res.status(404).json({ error: 'Reservation not found.' });
    }

    const now = new Date();
    reservation.status = status;

    let table = reservation.tableId ? await Table.findById(reservation.tableId) : null;

    if (status === 'seated') {
      reservation.seatedAt = now;
      if (!table) {
        const openTables = await findAvailableTables({
          date: reservation.date,
          timeSlot: reservation.timeSlot,
          partySize: reservation.partySize,
          zonePreference: reservation.zonePreference,
          excludeReservationId: reservation._id,
          includeWalkinTables: true,
        });
        table = openTables.find((t) => t.status === 'available') || openTables[0] || null;
        if (table) {
          reservation.tableId = table._id;
          reservation.tableNumber = table.tableNumber;
        }
      }
      if (table) {
        table.status = 'seated';
        table.activeReservationId = reservation._id;
        table.seatedAt = now;
        await table.save();
      }
    } else if (status === 'late') {
      if (table) {
        table.status = 'overdue';
        table.activeReservationId = reservation._id;
        await table.save();
      }
    } else if (status === 'completed') {
      reservation.completedAt = now;
      if (reservation.seatedAt) {
        const diffMins = Math.max(15, Math.round((now - reservation.seatedAt) / 60000));
        reservation.turnMinutes = diffMins;
      } else {
        reservation.turnMinutes = 46;
      }
      if (estimatedSpend !== undefined) {
        reservation.estimatedSpend = Number(estimatedSpend);
      } else if (!reservation.estimatedSpend) {
        reservation.estimatedSpend = reservation.partySize * 38;
      }
      if (table) {
        table.status = 'available';
        table.activeReservationId = null;
        table.seatedAt = null;
        table.lastClearedAt = now;
        await table.save();
      }
      await applyGuestStats(reservation.guestId, {
        action: 'completed',
        spend: reservation.estimatedSpend,
        tableNumber: reservation.tableNumber,
      });
    } else if (status === 'noshow' || status === 'cancelled') {
      if (table && String(table.activeReservationId) === String(reservation._id)) {
        table.status = 'available';
        table.activeReservationId = null;
        table.seatedAt = null;
        table.lastClearedAt = now;
        await table.save();
      }
      if (status === 'noshow') {
        await applyGuestStats(reservation.guestId, { action: 'noshow' });
      }
    } else if (status === 'confirmed') {
      if (table) {
        table.status = 'reserved';
        table.activeReservationId = reservation._id;
        await table.save();
      }
    }

    await reservation.save();

    const populated = await Reservation.findById(reservation._id)
      .populate('guestId')
      .populate('tableId');

    res.json({ reservation: populated });
  } catch (err) {
    next(err);
  }
});

// POST /api/reservations/:id/assign-table
router.post('/:id/assign-table', requireFields(['tableId']), async (req, res, next) => {
  try {
    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) {
      return res.status(404).json({ error: 'Reservation not found.' });
    }
    const newTable = await Table.findById(req.body.tableId);
    if (!newTable) {
      return res.status(404).json({ error: 'Table not found.' });
    }

    // Release old table if it pointed to this reservation
    if (reservation.tableId && String(reservation.tableId) !== String(newTable._id)) {
      const oldTable = await Table.findById(reservation.tableId);
      if (oldTable && String(oldTable.activeReservationId) === String(reservation._id)) {
        oldTable.status = 'available';
        oldTable.activeReservationId = null;
        oldTable.seatedAt = null;
        await oldTable.save();
      }
    }

    reservation.tableId = newTable._id;
    reservation.tableNumber = newTable.tableNumber;
    await reservation.save();

    if (reservation.status === 'seated') {
      newTable.status = 'seated';
      newTable.seatedAt = reservation.seatedAt || new Date();
    } else if (reservation.status === 'late') {
      newTable.status = 'overdue';
    } else if (reservation.status === 'confirmed') {
      newTable.status = 'reserved';
    }
    newTable.activeReservationId = reservation._id;
    await newTable.save();

    const populated = await Reservation.findById(reservation._id)
      .populate('guestId')
      .populate('tableId');

    res.json({ reservation: populated });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/reservations/:id
router.patch('/:id', async (req, res, next) => {
  try {
    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) {
      return res.status(404).json({ error: 'Reservation not found.' });
    }

    const editable = ['timeSlot', 'date', 'partySize', 'zonePreference', 'dietaryTags', 'specialRequests'];
    editable.forEach((field) => {
      if (req.body[field] !== undefined) reservation[field] = req.body[field];
    });
    if (req.body.timeSlot) {
      reservation.servicePeriod = inferServicePeriod(req.body.timeSlot);
    }

    await reservation.save();
    const populated = await Reservation.findById(reservation._id)
      .populate('guestId')
      .populate('tableId');

    res.json({ reservation: populated });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
