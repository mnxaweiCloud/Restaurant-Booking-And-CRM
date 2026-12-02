const express = require('express');
const Guest = require('../models/Guest');
const Reservation = require('../models/Reservation');
const { requireAuth } = require('../middleware/auth');
const { requireFields } = require('../middleware/validate');

const router = express.Router();
router.use(requireAuth);

// GET /api/guests
router.get('/', async (req, res, next) => {
  try {
    const { search, segment } = req.query;
    let guests = await Guest.find().sort({ totalVisits: -1, updatedAt: -1 });

    if (segment && segment !== 'all') {
      if (segment === 'Allergy') {
        guests = guests.filter((g) => g.allergies && g.allergies.length > 0);
      } else {
        guests = guests.filter((g) => g.segment === segment);
      }
    }

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      guests = guests.filter(
        (g) =>
          g.name.toLowerCase().includes(q) ||
          g.phone.toLowerCase().includes(q) ||
          (g.email && g.email.toLowerCase().includes(q)) ||
          g.allergies.some((a) => a.toLowerCase().includes(q)) ||
          g.preferences.some((p) => p.toLowerCase().includes(q))
      );
    }

    res.json({ guests });
  } catch (err) {
    next(err);
  }
});

// GET /api/guests/:id
router.get('/:id', async (req, res, next) => {
  try {
    const guest = await Guest.findById(req.params.id);
    if (!guest) {
      return res.status(404).json({ error: 'Guest profile not found.' });
    }
    const history = await Reservation.find({ guestId: guest._id })
      .sort({ date: -1, createdAt: -1 })
      .limit(15);

    res.json({ guest, history });
  } catch (err) {
    next(err);
  }
});

// POST /api/guests
router.post('/', requireFields(['name', 'phone']), async (req, res, next) => {
  try {
    const {
      name,
      phone,
      email = '',
      segment = 'Regular',
      allergies = [],
      preferences = [],
      favoriteTable = '',
      hostNotes = '',
    } = req.body;

    const guest = await Guest.create({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim().toLowerCase(),
      segment,
      allergies,
      preferences,
      favoriteTable,
      hostNotes,
    });

    res.status(201).json({ guest });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/guests/:id
router.patch('/:id', async (req, res, next) => {
  try {
    const guest = await Guest.findById(req.params.id);
    if (!guest) {
      return res.status(404).json({ error: 'Guest profile not found.' });
    }

    const fields = [
      'name',
      'phone',
      'email',
      'segment',
      'allergies',
      'preferences',
      'favoriteTable',
      'hostNotes',
    ];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) guest[f] = req.body[f];
    });

    await guest.save();
    res.json({ guest });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
