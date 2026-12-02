const express = require('express');
const Table = require('../models/Table');
const { requireAuth, requireRole } = require('../middleware/auth');
const { requireFields } = require('../middleware/validate');

const router = express.Router();
router.use(requireAuth);

// GET /api/tables
router.get('/', async (req, res, next) => {
  try {
    const { zone, status } = req.query;
    const query = {};
    if (zone && zone !== 'all') query.zone = zone;
    if (status && status !== 'all') query.status = status;

    const tables = await Table.find(query)
      .populate({
        path: 'activeReservationId',
        populate: { path: 'guestId' },
      })
      .sort({ zone: 1, tableNumber: 1 });

    res.json({ tables });
  } catch (err) {
    next(err);
  }
});

// POST /api/tables (Admin / Manager only)
router.post(
  '/',
  requireRole('admin', 'manager'),
  requireFields(['tableNumber', 'zone', 'seats']),
  async (req, res, next) => {
    try {
      const { tableNumber, zone, seats, shape, serverName, bookingMode, notes } = req.body;
      const table = await Table.create({
        tableNumber: tableNumber.trim().toUpperCase(),
        zone,
        seats: Number(seats),
        shape: shape || 'rect',
        serverName: serverName || (zone === 'patio' ? 'Carlos R.' : zone === 'bar' ? 'Samira K.' : 'Maya Lin'),
        bookingMode: bookingMode || 'online',
        status: 'available',
        notes: notes || '',
      });
      res.status(201).json({ table });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/tables/:id
router.patch('/:id', async (req, res, next) => {
  try {
    const table = await Table.findById(req.params.id);
    if (!table) {
      return res.status(404).json({ error: 'Table not found.' });
    }

    const hostFields = ['status', 'serverName', 'notes'];
    const managerFields = ['tableNumber', 'zone', 'seats', 'shape', 'bookingMode', 'mergedWith'];
    const isManager = ['admin', 'manager'].includes(req.user.role);

    const attemptedManagerChange = managerFields.some((f) => req.body[f] !== undefined);
    if (attemptedManagerChange && !isManager) {
      return res.status(403).json({
        error: 'Only Admin/Manager roles can modify floor layout properties (seats, zone, booking mode). Use Demo Manager login to edit layout.',
      });
    }

    hostFields.forEach((field) => {
      if (req.body[field] !== undefined) table[field] = req.body[field];
    });

    if (isManager) {
      managerFields.forEach((field) => {
        if (req.body[field] !== undefined) table[field] = req.body[field];
      });
    }

    if (req.body.status === 'available') {
      table.activeReservationId = null;
      table.seatedAt = null;
      table.lastClearedAt = new Date();
    } else if (req.body.status === 'seated' && !table.seatedAt) {
      table.seatedAt = new Date();
    }

    await table.save();
    const populated = await Table.findById(table._id).populate({
      path: 'activeReservationId',
      populate: { path: 'guestId' },
    });

    res.json({ table: populated });
  } catch (err) {
    next(err);
  }
});

// POST /api/tables/merge (Admin / Manager only)
router.post(
  '/merge',
  requireRole('admin', 'manager'),
  requireFields(['primaryTableId', 'secondaryTableId']),
  async (req, res, next) => {
    try {
      const { primaryTableId, secondaryTableId } = req.body;
      if (primaryTableId === secondaryTableId) {
        return res.status(400).json({ error: 'Select two distinct tables to merge.' });
      }

      const [primary, secondary] = await Promise.all([
        Table.findById(primaryTableId),
        Table.findById(secondaryTableId),
      ]);

      if (!primary || !secondary) {
        return res.status(404).json({ error: 'One or both tables not found.' });
      }
      if (primary.status === 'seated' || secondary.status === 'seated') {
        return res.status(400).json({ error: 'Cannot merge tables that are currently seated.' });
      }

      primary.seats += secondary.seats;
      primary.mergedWith = Array.from(new Set([...primary.mergedWith, secondary.tableNumber]));
      primary.notes = `Merged with ${secondary.tableNumber}`;
      await primary.save();

      secondary.bookingMode = 'blocked';
      secondary.notes = `Combined into ${primary.tableNumber}`;
      secondary.status = 'available';
      await secondary.save();

      res.json({ primary, secondary });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/tables/:id (Admin / Manager only)
router.delete('/:id', requireRole('admin', 'manager'), async (req, res, next) => {
  try {
    const table = await Table.findById(req.params.id);
    if (!table) {
      return res.status(404).json({ error: 'Table not found.' });
    }
    if (table.status === 'seated') {
      return res.status(400).json({ error: 'Cannot delete a currently seated table.' });
    }
    await table.deleteOne();
    res.json({ deletedId: req.params.id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
