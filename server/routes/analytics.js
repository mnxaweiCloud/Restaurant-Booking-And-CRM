const express = require('express');
const Reservation = require('../models/Reservation');
const Table = require('../models/Table');
const WaitlistEntry = require('../models/WaitlistEntry');
const { requireAuth } = require('../middleware/auth');
const { getTodayDateString } = require('../utils/crmHelpers');

const router = express.Router();
router.use(requireAuth);

// GET /api/analytics?range=today|week&period=all|lunch|dinner
router.get('/', async (req, res, next) => {
  try {
    const { range = 'today', period = 'all' } = req.query;
    const today = getTodayDateString();

    const resQuery = {};
    if (range === 'today') {
      resQuery.date = today;
    } else {
      const weekStart = new Date();
      weekStart.setDate(weekStart.getDate() - 6);
      const y = weekStart.getFullYear();
      const m = String(weekStart.getMonth() + 1).padStart(2, '0');
      const d = String(weekStart.getDate()).padStart(2, '0');
      resQuery.date = { $gte: `${y}-${m}-${d}` };
    }

    if (period !== 'all') {
      resQuery.servicePeriod = period;
    }

    const [reservations, tables, waitlist] = await Promise.all([
      Reservation.find(resQuery).populate('tableId'),
      Table.find(),
      WaitlistEntry.find(),
    ]);

    const seatedOrCompleted = reservations.filter((r) =>
      ['seated', 'completed'].includes(r.status)
    );
    const bookedCovers = seatedOrCompleted
      .filter((r) => r.source !== 'walkin')
      .reduce((acc, r) => acc + r.partySize, 0);
    const walkinCovers = seatedOrCompleted
      .filter((r) => r.source === 'walkin')
      .reduce((acc, r) => acc + r.partySize, 0);
    const totalCoversSeated = bookedCovers + walkinCovers;

    const totalRevenue = seatedOrCompleted.reduce(
      (acc, r) => acc + (Number(r.estimatedSpend) || r.partySize * 36),
      0
    );

    const completedWithTurns = reservations.filter(
      (r) => r.status === 'completed' && typeof r.turnMinutes === 'number'
    );
    const avgTurnMinutes =
      completedWithTurns.length > 0
        ? Math.round(
            completedWithTurns.reduce((acc, r) => acc + r.turnMinutes, 0) /
              completedWithTurns.length
          )
        : 48;

    const totalTables = tables.length || 14;
    const activeTables = tables.filter((t) =>
      ['seated', 'reserved', 'overdue'].includes(t.status)
    ).length;
    const tableUtilizationPct = Math.round((activeTables / totalTables) * 100);

    const nonCancelled = reservations.filter((r) => r.status !== 'cancelled');
    const noShows = reservations.filter((r) => r.status === 'noshow');
    const noShowRatePct =
      nonCancelled.length > 0
        ? Number(((noShows.length / nonCancelled.length) * 100).toFixed(1))
        : 0;

    // Peak hours breakdown
    const hourBuckets =
      period === 'dinner'
        ? ['5 PM', '6 PM', '7 PM', '8 PM', '9 PM']
        : period === 'lunch'
          ? ['11 AM', '12 PM', '1 PM', '2 PM', '3 PM']
          : ['11 AM', '12 PM', '1 PM', '2 PM', '6 PM', '7 PM', '8 PM'];

    const bucketMap = Object.fromEntries(hourBuckets.map((b) => [b, 0]));
    reservations
      .filter((r) => ['confirmed', 'seated', 'completed', 'late'].includes(r.status))
      .forEach((r) => {
        const match = String(r.timeSlot || '').match(/^(\d+):\d+\s*(AM|PM)/i);
        if (!match) return;
        const label = `${Number(match[1])} ${match[2].toUpperCase()}`;
        if (bucketMap[label] !== undefined) {
          bucketMap[label] += r.partySize;
        }
      });

    const peakHours = hourBuckets.map((hour) => ({
      hour,
      covers: bucketMap[hour],
    }));

    // Zone utilization breakdown
    const zonesMeta = [
      { key: 'main', label: 'Main Dining Room' },
      { key: 'patio', label: 'Sunny Patio' },
      { key: 'bar', label: 'Burger Counter Bar' },
    ];

    const tableZoneById = new Map(tables.map((t) => [t._id.toString(), t.zone]));

    const zoneBreakdown = zonesMeta.map((z) => {
      const zoneTables = tables.filter((t) => t.zone === z.key);
      const zoneCovers = seatedOrCompleted
        .filter((r) => {
          const tableZone = r.tableId?._id
            ? tableZoneById.get(r.tableId._id.toString())
            : r.tableId
              ? tableZoneById.get(r.tableId.toString())
              : null;
          return (tableZone || r.zonePreference) === z.key;
        })
        .reduce((acc, r) => acc + r.partySize, 0);

      const zoneSeats = zoneTables.reduce((acc, t) => acc + t.seats, 0) || 1;
      const activeZoneTables = zoneTables.filter((t) =>
        ['seated', 'reserved', 'overdue'].includes(t.status)
      ).length;
      const pct = zoneTables.length
        ? Math.min(100, Math.max(Math.round((activeZoneTables / zoneTables.length) * 100), Math.min(100, Math.round((zoneCovers / (zoneSeats * 1.5)) * 100))))
        : 0;

      return {
        zone: z.key,
        label: z.label,
        covers: zoneCovers,
        utilizationPct: pct,
        tableCount: zoneTables.length,
      };
    });

    const totalRatioCovers = Math.max(1, bookedCovers + walkinCovers);

    res.json({
      range,
      period,
      kpis: {
        coversSeated: totalCoversSeated,
        bookedCovers,
        walkinCovers,
        avgTurnMinutes,
        tableUtilizationPct,
        activeTables,
        totalTables,
        noShowRatePct,
        noShowCount: noShows.length,
        totalRevenue,
        waitlistWaiting: waitlist.filter((w) => ['waiting', 'notified'].includes(w.status)).length,
      },
      peakHours,
      zoneBreakdown,
      sourceRatio: {
        bookedPct: Math.round((bookedCovers / totalRatioCovers) * 100),
        walkinPct: Math.round((walkinCovers / totalRatioCovers) * 100),
        bookedCovers,
        walkinCovers,
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
