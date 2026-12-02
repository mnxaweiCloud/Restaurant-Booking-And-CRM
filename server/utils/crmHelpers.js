const Guest = require('../models/Guest');
const Table = require('../models/Table');
const Reservation = require('../models/Reservation');

function normalizePhone(phone) {
  return String(phone || '').replace(/\D/g, '');
}

function getTodayDateString() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

async function generateReferenceCode() {
  for (let i = 0; i < 15; i += 1) {
    const num = Math.floor(1000 + Math.random() * 9000);
    const code = `TP-${num}`;
    const exists = await Reservation.exists({ referenceCode: code });
    if (!exists) return code;
  }
  return `TP-${Date.now().toString().slice(-5)}`;
}

async function findOrCreateGuest({ name, phone, email = '', dietaryTags = [] }) {
  const cleanPhone = String(phone || '').trim();
  const digits = normalizePhone(cleanPhone);

  let guest = null;
  if (digits.length >= 7) {
    const allGuests = await Guest.find();
    guest = allGuests.find((g) => normalizePhone(g.phone) === digits) || null;
  }
  if (!guest && email) {
    guest = await Guest.findOne({ email: String(email).trim().toLowerCase() });
  }

  const allergyKeywords = ['allergy', 'gluten', 'nut', 'shellfish', 'dairy', 'vegan', 'vegetarian'];
  const incomingAllergies = dietaryTags.filter((tag) =>
    allergyKeywords.some((kw) => tag.toLowerCase().includes(kw))
  );
  const incomingPrefs = dietaryTags.filter((tag) => !incomingAllergies.includes(tag));

  if (guest) {
    let dirty = false;
    if (email && !guest.email) {
      guest.email = email.trim().toLowerCase();
      dirty = true;
    }
    incomingAllergies.forEach((tag) => {
      if (!guest.allergies.includes(tag)) {
        guest.allergies.push(tag);
        dirty = true;
      }
    });
    incomingPrefs.forEach((tag) => {
      if (!guest.preferences.includes(tag)) {
        guest.preferences.push(tag);
        dirty = true;
      }
    });
    if (dirty) await guest.save();
    return guest;
  }

  guest = await Guest.create({
    name: String(name || 'Walk-In Guest').trim(),
    phone: cleanPhone || '(415) 000-0000',
    email: String(email || '').trim().toLowerCase(),
    segment: 'New',
    allergies: incomingAllergies,
    preferences: incomingPrefs,
    totalVisits: 0,
    totalSpend: 0,
    averageSpend: 0,
  });

  return guest;
}

/**
 * Find tables available for a given date, timeSlot, partySize, and optional zonePreference.
 */
async function findAvailableTables({
  date,
  timeSlot,
  partySize,
  zonePreference = 'any',
  excludeReservationId = null,
  includeWalkinTables = false,
}) {
  const tableQuery = {
    seats: { $gte: Number(partySize) || 1 },
    bookingMode: includeWalkinTables ? { $ne: 'blocked' } : 'online',
  };
  if (zonePreference && zonePreference !== 'any') {
    tableQuery.zone = zonePreference;
  }

  const candidateTables = await Table.find(tableQuery).sort({ seats: 1, tableNumber: 1 });
  if (candidateTables.length === 0) return [];

  const conflictQuery = {
    date,
    timeSlot,
    status: { $in: ['confirmed', 'late', 'seated'] },
  };
  if (excludeReservationId) {
    conflictQuery._id = { $ne: excludeReservationId };
  }

  const conflictingReservations = await Reservation.find(conflictQuery).select('tableId');
  const busyTableIds = new Set(
    conflictingReservations
      .map((r) => (r.tableId ? r.tableId.toString() : null))
      .filter(Boolean)
  );

  return candidateTables.filter((t) => !busyTableIds.has(t._id.toString()));
}

async function applyGuestStats(guestId, { action, spend = 0, tableNumber = '' }) {
  const guest = await Guest.findById(guestId);
  if (!guest) return null;

  if (action === 'completed') {
    guest.totalVisits += 1;
    const addedSpend = Number(spend) || 0;
    guest.totalSpend += addedSpend;
    guest.averageSpend =
      guest.totalVisits > 0 ? Math.round(guest.totalSpend / guest.totalVisits) : 0;
    guest.lastVisitAt = new Date();
    if (tableNumber && !guest.favoriteTable) {
      guest.favoriteTable = tableNumber;
    }
    if (guest.totalVisits >= 8 && guest.segment !== 'VIP') {
      guest.segment = 'VIP';
    } else if (guest.segment === 'New') {
      guest.segment = 'Regular';
    }
  } else if (action === 'noshow') {
    guest.noShowCount += 1;
    if (guest.segment !== 'VIP') {
      guest.segment = 'No-Show Risk';
    }
  }

  await guest.save();
  return guest;
}

const SERVICE_SLOTS = {
  lunch: ['11:30 AM', '11:45 AM', '12:00 PM', '12:15 PM', '12:30 PM', '1:00 PM', '1:30 PM', '2:00 PM'],
  dinner: ['5:30 PM', '6:00 PM', '6:30 PM', '7:00 PM', '7:30 PM', '8:00 PM', '8:30 PM', '9:00 PM'],
};

function inferServicePeriod(timeSlot) {
  const upper = String(timeSlot || '').toUpperCase();
  if (upper.includes('AM')) return 'lunch';
  const hourMatch = upper.match(/^(\d+):/);
  if (!hourMatch) return 'lunch';
  const hour = Number(hourMatch[1]);
  if (hour === 12 || hour <= 3) return 'lunch';
  return 'dinner';
}

module.exports = {
  normalizePhone,
  getTodayDateString,
  generateReferenceCode,
  findOrCreateGuest,
  findAvailableTables,
  applyGuestStats,
  SERVICE_SLOTS,
  inferServicePeriod,
};
