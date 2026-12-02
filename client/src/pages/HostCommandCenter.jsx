import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Clock,
  Hourglass,
  Users,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  X,
  ExternalLink,
} from 'lucide-react';
import api from '../api/client';
import AppShell from '../components/AppShell';
import StatusBadge from '../components/StatusBadge';

const ZONE_INFO = [
  { key: 'main', title: 'Main Dining Room', sub: 'Window & Booths' },
  { key: 'patio', title: 'Sunny Patio', sub: 'Outdoor Terrace' },
  { key: 'bar', title: 'Burger Counter Bar', sub: 'Walk-in Friendly' },
];

function getTodayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function HostCommandCenter() {
  const [servicePeriod, setServicePeriod] = useState('lunch');
  const [tables, setTables] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [waitlistCount, setWaitlistCount] = useState(0);
  const [queueFilter, setQueueFilter] = useState('all');
  const [zoneFilter, setZoneFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTableId, setSelectedTableId] = useState(null);
  const [selectedReservationId, setSelectedReservationId] = useState(null);
  const [mobileTab, setMobileTab] = useState('floor'); // floor | queue | guest
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // New Booking Modal
  const [showModal, setShowModal] = useState(false);
  const [newBooking, setNewBooking] = useState({
    guestName: '',
    guestPhone: '(415) 555-0148',
    timeSlot: '1:00 PM',
    partySize: 4,
    zonePreference: 'any',
    specialRequests: '',
    dietaryTag: '',
  });

  const loadData = useCallback(async () => {
    try {
      const today = getTodayStr();
      const [tablesRes, resRes, waitRes] = await Promise.all([
        api.get('/tables'),
        api.get('/reservations', { params: { date: today, servicePeriod } }),
        api.get('/waitlist'),
      ]);
      const loadedTables = tablesRes.data.tables || [];
      const loadedReservations = resRes.data.reservations || [];
      const activeWait = (waitRes.data.waitlist || []).filter((w) =>
        ['waiting', 'notified'].includes(w.status)
      ).length;

      setTables(loadedTables);
      setReservations(loadedReservations);
      setWaitlistCount(activeWait);

      if (!selectedReservationId && !selectedTableId && loadedReservations.length > 0) {
        setSelectedReservationId(loadedReservations[0]._id);
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to sync floor data.' });
    } finally {
      setLoading(false);
    }
  }, [servicePeriod, selectedReservationId, selectedTableId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeReservations = reservations.filter((r) => r.status !== 'cancelled');
  const totalSeats = tables.reduce((acc, t) => acc + t.seats, 0) || 40;
  const seatedCovers = activeReservations
    .filter((r) => r.status === 'seated')
    .reduce((acc, r) => acc + r.partySize, 0);

  const filteredQueue = activeReservations.filter((r) => {
    if (queueFilter === 'arriving' && !['confirmed', 'late'].includes(r.status)) return false;
    if (queueFilter === 'seated' && r.status !== 'seated') return false;
    if (queueFilter === 'completed' && r.status !== 'completed') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        r.guestName.toLowerCase().includes(q) ||
        r.referenceCode.toLowerCase().includes(q) ||
        (r.tableNumber && r.tableNumber.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const selectedTable = tables.find((t) => t._id === selectedTableId) || null;
  const selectedReservation =
    reservations.find((r) => r._id === selectedReservationId) ||
    (selectedTable?.activeReservationId?._id
      ? reservations.find((r) => r._id === selectedTable.activeReservationId._id) ||
        selectedTable.activeReservationId
      : null);

  const selectedGuest = selectedReservation?.guestId || null;

  const handleStatusTransition = async (reservationId, nextStatus) => {
    try {
      await api.patch(`/reservations/${reservationId}/status`, { status: nextStatus });
      setFeedback({ type: 'success', text: `Updated reservation to ${nextStatus}.` });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Could not update status.' });
    }
  };

  const handleAssignTable = async (reservationId, tableId) => {
    try {
      await api.post(`/reservations/${reservationId}/assign-table`, { tableId });
      setFeedback({ type: 'success', text: 'Assigned table to reservation.' });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Could not assign table.' });
    }
  };

  const handleToggleTableStatus = async (table, status) => {
    try {
      await api.patch(`/tables/${table._id}`, { status });
      setFeedback({ type: 'success', text: `Table ${table.tableNumber} marked ${status}.` });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Could not update table.' });
    }
  };

  const handleCreateBooking = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        guestName: newBooking.guestName,
        guestPhone: newBooking.guestPhone,
        date: getTodayStr(),
        timeSlot: newBooking.timeSlot,
        servicePeriod,
        partySize: Number(newBooking.partySize),
        zonePreference: newBooking.zonePreference,
        specialRequests: newBooking.specialRequests,
        dietaryTags: newBooking.dietaryTag ? [newBooking.dietaryTag] : [],
      };
      const res = await api.post('/reservations', payload);
      setShowModal(false);
      setNewBooking({
        guestName: '',
        guestPhone: '(415) 555-0148',
        timeSlot: servicePeriod === 'lunch' ? '1:00 PM' : '7:00 PM',
        partySize: 4,
        zonePreference: 'any',
        specialRequests: '',
        dietaryTag: '',
      });
      setSelectedReservationId(res.data.reservation._id);
      setSelectedTableId(null);
      setFeedback({
        type: 'success',
        text: `Booking #${res.data.reservation.referenceCode} added for ${res.data.reservation.guestName}.`,
      });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to create booking.' });
    }
  };

  return (
    <AppShell
      servicePeriod={servicePeriod}
      onServicePeriodChange={(p) => {
        setServicePeriod(p);
        setSelectedReservationId(null);
      }}
      statusPillText={`${seatedCovers} / ${totalSeats} Covers`}
      primaryActionLabel="New Booking"
      onPrimaryAction={() => setShowModal(true)}
    >
      {/* Mobile Segmented Switcher */}
      <div className="mobile-segment-tabs" role="tablist" aria-label="Mobile command views">
        <button
          type="button"
          className={`filter-chip ${mobileTab === 'floor' ? 'active' : ''}`}
          onClick={() => setMobileTab('floor')}
        >
          Floor
        </button>
        <button
          type="button"
          className={`filter-chip ${mobileTab === 'queue' ? 'active' : ''}`}
          onClick={() => setMobileTab('queue')}
        >
          Queue ({filteredQueue.length})
        </button>
        <button
          type="button"
          className={`filter-chip ${mobileTab === 'guest' ? 'active' : ''}`}
          onClick={() => setMobileTab('guest')}
        >
          Inspector
        </button>
      </div>

      <main className="workspace-3col">
        {/* LEFT COLUMN: Live Reservation Queue */}
        <aside className={`panel ${mobileTab !== 'queue' ? 'mobile-hidden' : ''}`} aria-label="Live Reservation Queue">
          <div className="panel-header">
            <h1 className="panel-title">Reservations</h1>
            <span className="badge badge-reserved tabular">{filteredQueue.length}</span>
          </div>

          <div className="search-box">
            <Search size={15} className="search-box-icon" />
            <input
              type="search"
              className="input"
              placeholder="Search guest, #code, or table..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="chip-row" role="group" aria-label="Filter reservations by status">
            {[
              { id: 'all', label: 'All' },
              { id: 'arriving', label: 'Arriving' },
              { id: 'seated', label: 'Seated' },
              { id: 'completed', label: 'Done' },
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                className={`filter-chip ${queueFilter === chip.id ? 'active' : ''}`}
                onClick={() => setQueueFilter(chip.id)}
              >
                {chip.label}
              </button>
            ))}
            <Link to="/waitlist" className="filter-chip">
              Waitlist ({waitlistCount})
            </Link>
          </div>

          <div className="queue-list">
            {loading && <p className="brand-subtitle">Syncing live reservations...</p>}
            {!loading && filteredQueue.length === 0 && (
              <p className="brand-subtitle">No matching reservations for this filter.</p>
            )}
            {filteredQueue.map((res) => {
              const isSelected = selectedReservation?._id === res._id;
              const guestObj = res.guestId;
              return (
                <button
                  key={res._id}
                  type="button"
                  className={`queue-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => {
                    setSelectedReservationId(res._id);
                    setSelectedTableId(res.tableId?._id || res.tableId || null);
                    setMobileTab('guest');
                  }}
                >
                  <div className="queue-card-top">
                    <div>
                      <div className="queue-guest-name">{res.guestName}</div>
                      <div className="queue-meta">
                        <span className="tabular">{res.timeSlot}</span>
                        <span>· {res.partySize}p</span>
                        {res.tableNumber && <span className="tabular">· {res.tableNumber}</span>}
                      </div>
                    </div>
                    <StatusBadge status={res.status} />
                  </div>

                  <div className="chip-row">
                    {guestObj?.segment === 'VIP' && <StatusBadge status="VIP" />}
                    {res.dietaryTags?.map((tag) => (
                      <span key={tag} className="badge badge-neutral">
                        {tag}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* CENTER COLUMN: Interactive Live Floor Plan */}
        <section className={`panel ${mobileTab !== 'floor' ? 'mobile-hidden' : ''}`} aria-label="Live Floor Plan">
          {feedback.text && (
            <div className={`alert-banner ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
              <span>{feedback.text}</span>
            </div>
          )}

          <div className="floor-toolbar">
            <div className="chip-row" role="group" aria-label="Floor zones">
              {[
                { id: 'all', label: 'All Zones' },
                { id: 'main', label: 'Main Dining' },
                { id: 'patio', label: 'Sunny Patio' },
                { id: 'bar', label: 'Counter Bar' },
              ].map((z) => (
                <button
                  key={z.id}
                  type="button"
                  className={`filter-chip ${zoneFilter === z.id ? 'active' : ''}`}
                  onClick={() => setZoneFilter(z.id)}
                >
                  {z.label}
                </button>
              ))}
            </div>

            <div className="kpi-mini-row">
              <div className="kpi-mini">
                <Clock size={14} />
                <span>Avg Turn:</span>
                <strong className="tabular">48m</strong>
              </div>
              <div className="kpi-mini">
                <Hourglass size={14} />
                <span>Waitlist:</span>
                <strong className="tabular">{waitlistCount} parties</strong>
              </div>
            </div>
          </div>

          <div className="panel-header">
            <h2 className="section-heading">Floor Overview</h2>
            <div className="legend-row">
              <span className="legend-item"><span className="legend-swatch available" />Available</span>
              <span className="legend-item"><span className="legend-swatch seated" />Seated</span>
              <span className="legend-item"><span className="legend-swatch reserved" />Reserved</span>
              <span className="legend-item"><span className="legend-swatch overdue" />Overdue</span>
            </div>
          </div>

          {ZONE_INFO.filter((z) => zoneFilter === 'all' || zoneFilter === z.key).map((zone) => {
            const zoneTables = tables.filter((t) => t.zone === zone.key);
            const zoneSeats = zoneTables.reduce((acc, t) => acc + t.seats, 0);
            return (
              <div key={zone.key} className="zone-section">
                <div className="zone-header">
                  <span className="zone-title">{zone.title}</span>
                  <span className="table-seats">
                    {zoneTables.length} Tables · {zoneSeats} Seats
                  </span>
                </div>

                <div className="tables-grid">
                  {zoneTables.map((table) => {
                    const activeRes = table.activeReservationId;
                    const isSelected = selectedTable?._id === table._id;
                    return (
                      <button
                        key={table._id}
                        type="button"
                        className={`table-card status-${table.status} ${isSelected ? 'selected' : ''}`}
                        onClick={() => {
                          setSelectedTableId(table._id);
                          setSelectedReservationId(activeRes?._id || null);
                          setMobileTab('guest');
                        }}
                      >
                        <div className="table-card-head">
                          <span className="table-num">{table.tableNumber}</span>
                          <StatusBadge status={table.status} />
                        </div>

                        <div className="table-guest">
                          {activeRes ? activeRes.guestName : table.bookingMode === 'blocked' ? 'Blocked' : 'Open Table'}
                        </div>

                        <div className="table-sub tabular">
                          {table.seats} seats · {table.serverName}
                          {activeRes ? ` · ${activeRes.timeSlot}` : ''}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>

        {/* RIGHT COLUMN: Guest Quick-Peek & Table Inspector */}
        <aside
          className={`panel inspector-aside ${mobileTab !== 'guest' ? 'mobile-hidden' : ''}`}
          aria-label="Guest Quick-Peek Inspector"
        >
          <div className="panel-header">
            <h2 className="panel-title">Quick-Peek Inspector</h2>
            {selectedTable && <span className="badge badge-neutral tabular">{selectedTable.tableNumber}</span>}
          </div>

          {!selectedReservation && !selectedTable && (
            <div className="inspector-card">
              <p className="brand-subtitle">
                Select any reservation from the queue or click a table on the floor plan to inspect guest notes and manage seating.
              </p>
            </div>
          )}

          {selectedReservation && (
            <div className="inspector-card">
              <div className="panel-header">
                <div>
                  <div className="brand-title">{selectedReservation.guestName}</div>
                  <div className="brand-subtitle tabular">
                    #{selectedReservation.referenceCode} · {selectedReservation.guestPhone}
                  </div>
                </div>
                <StatusBadge status={selectedReservation.status} />
              </div>

              <div className="chip-row">
                {selectedGuest?.segment && <StatusBadge status={selectedGuest.segment} />}
                {selectedReservation.dietaryTags?.map((tag) => (
                  <span key={tag} className="badge badge-allergy">{tag}</span>
                ))}
                {selectedGuest?.allergies?.map((a) => (
                  <span key={a} className="badge badge-allergy">{a}</span>
                ))}
              </div>

              <div className="kv-grid">
                <div className="kv-cell">
                  <span className="kv-label">Time &amp; Party</span>
                  <span className="kv-value tabular">
                    {selectedReservation.timeSlot} · {selectedReservation.partySize}p
                  </span>
                </div>
                <div className="kv-cell">
                  <span className="kv-label">Assigned Table</span>
                  <span className="kv-value tabular">
                    {selectedReservation.tableNumber || 'Unassigned'}
                  </span>
                </div>
                <div className="kv-cell">
                  <span className="kv-label">Guest Visits</span>
                  <span className="kv-value tabular">
                    {selectedGuest ? `${selectedGuest.totalVisits} visits` : '1st visit'}
                  </span>
                </div>
                <div className="kv-cell">
                  <span className="kv-label">Avg Spend</span>
                  <span className="kv-value tabular">
                    {selectedGuest ? `$${selectedGuest.averageSpend}` : '$0'}
                  </span>
                </div>
              </div>

              {(selectedReservation.specialRequests || selectedGuest?.hostNotes) && (
                <div className="note-box">
                  <strong>Host &amp; Dietary Notes:</strong>{' '}
                  {selectedReservation.specialRequests || selectedGuest?.hostNotes}
                </div>
              )}

              {/* Assign Table Selector if needed */}
              {['confirmed', 'late'].includes(selectedReservation.status) && (
                <div className="field-group">
                  <label className="field-label" htmlFor="assign-table-select">Reassign Table</label>
                  <select
                    id="assign-table-select"
                    className="select"
                    value={selectedReservation.tableId?._id || selectedReservation.tableId || ''}
                    onChange={(e) => {
                      if (e.target.value) handleAssignTable(selectedReservation._id, e.target.value);
                    }}
                  >
                    <option value="">Select open table...</option>
                    {tables
                      .filter((t) => t.status === 'available' || t.tableNumber === selectedReservation.tableNumber)
                      .map((t) => (
                        <option key={t._id} value={t._id}>
                          {t.tableNumber} ({t.seats} seats · {t.zone})
                        </option>
                      ))}
                  </select>
                </div>
              )}

              <div className="inspector-divider" />

              {/* Real-time Status Transitions */}
              <div className="action-grid">
                {['confirmed', 'late'].includes(selectedReservation.status) && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleStatusTransition(selectedReservation._id, 'seated')}
                  >
                    <CheckCircle2 size={15} />
                    Seat Party
                  </button>
                )}

                {selectedReservation.status === 'seated' && (
                  <button
                    type="button"
                    className="btn btn-success"
                    onClick={() => handleStatusTransition(selectedReservation._id, 'completed')}
                  >
                    <CheckCircle2 size={15} />
                    Complete Turn
                  </button>
                )}

                {selectedReservation.status === 'confirmed' && (
                  <button
                    type="button"
                    className="btn btn-warning"
                    onClick={() => handleStatusTransition(selectedReservation._id, 'late')}
                  >
                    <AlertTriangle size={15} />
                    Mark 15m Late
                  </button>
                )}

                {['confirmed', 'late'].includes(selectedReservation.status) && (
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => handleStatusTransition(selectedReservation._id, 'noshow')}
                  >
                    Mark No-Show
                  </button>
                )}
              </div>

              <Link
                to={`/lookup?code=${selectedReservation.referenceCode}`}
                className="btn btn-outline btn-sm"
              >
                <ExternalLink size={14} />
                Open Booking Details (#{selectedReservation.referenceCode})
              </Link>
            </div>
          )}

          {selectedTable && !selectedReservation && (
            <div className="inspector-card">
              <div className="panel-header">
                <div>
                  <div className="brand-title">Table {selectedTable.tableNumber}</div>
                  <div className="brand-subtitle">
                    {selectedTable.zone.toUpperCase()} · {selectedTable.seats} seats · Server: {selectedTable.serverName}
                  </div>
                </div>
                <StatusBadge status={selectedTable.status} />
              </div>

              {selectedTable.notes && <div className="note-box">{selectedTable.notes}</div>}

              <div className="action-grid">
                {selectedTable.status !== 'available' && (
                  <button
                    type="button"
                    className="btn btn-success"
                    onClick={() => handleToggleTableStatus(selectedTable, 'available')}
                  >
                    Mark Available
                  </button>
                )}
                {selectedTable.status === 'available' && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setShowModal(true)}
                  >
                    <Users size={15} />
                    Book Table
                  </button>
                )}
                <Link to="/waitlist" className="btn btn-outline">
                  <Sparkles size={15} />
                  Match Walk-In
                </Link>
              </div>
            </div>
          )}
        </aside>
      </main>

      {/* New Booking Modal */}
      {showModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="new-booking-title">
          <div className="modal-card">
            <div className="panel-header">
              <h2 id="new-booking-title" className="section-heading">
                New {servicePeriod === 'lunch' ? 'Lunch' : 'Dinner'} Booking
              </h2>
              <button type="button" className="icon-btn" onClick={() => setShowModal(false)} aria-label="Close">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateBooking} className="field-group">
              <div className="field-group">
                <label className="field-label" htmlFor="nb-name">Guest Name</label>
                <input
                  id="nb-name"
                  className="input"
                  required
                  value={newBooking.guestName}
                  onChange={(e) => setNewBooking({ ...newBooking, guestName: e.target.value })}
                  placeholder="e.g. Clara Beaumont"
                />
              </div>

              <div className="form-grid-2">
                <div className="field-group">
                  <label className="field-label" htmlFor="nb-phone">Phone</label>
                  <input
                    id="nb-phone"
                    className="input"
                    required
                    value={newBooking.guestPhone}
                    onChange={(e) => setNewBooking({ ...newBooking, guestPhone: e.target.value })}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="nb-time">Time Slot</label>
                  <select
                    id="nb-time"
                    className="select"
                    value={newBooking.timeSlot}
                    onChange={(e) => setNewBooking({ ...newBooking, timeSlot: e.target.value })}
                  >
                    {(servicePeriod === 'lunch'
                      ? ['11:30 AM', '12:00 PM', '12:30 PM', '1:00 PM', '1:30 PM', '2:00 PM']
                      : ['5:30 PM', '6:00 PM', '6:30 PM', '7:00 PM', '7:30 PM', '8:00 PM', '8:30 PM']
                    ).map((slot) => (
                      <option key={slot} value={slot}>{slot}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-grid-2">
                <div className="field-group">
                  <label className="field-label" htmlFor="nb-size">Party Size</label>
                  <select
                    id="nb-size"
                    className="select"
                    value={newBooking.partySize}
                    onChange={(e) => setNewBooking({ ...newBooking, partySize: Number(e.target.value) })}
                  >
                    {[1, 2, 3, 4, 5, 6, 8].map((n) => (
                      <option key={n} value={n}>{n} Guests</option>
                    ))}
                  </select>
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="nb-zone">Zone Preference</label>
                  <select
                    id="nb-zone"
                    className="select"
                    value={newBooking.zonePreference}
                    onChange={(e) => setNewBooking({ ...newBooking, zonePreference: e.target.value })}
                  >
                    <option value="any">Best Available</option>
                    <option value="main">Main Dining</option>
                    <option value="patio">Sunny Patio</option>
                    <option value="bar">Counter Bar</option>
                  </select>
                </div>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="nb-dietary">Dietary / Occasion Tag</label>
                <input
                  id="nb-dietary"
                  className="input"
                  value={newBooking.dietaryTag}
                  onChange={(e) => setNewBooking({ ...newBooking, dietaryTag: e.target.value })}
                  placeholder="e.g. Nut Allergy, Birthday"
                />
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="nb-notes">Seating Note</label>
                <input
                  id="nb-notes"
                  className="input"
                  value={newBooking.specialRequests}
                  onChange={(e) => setNewBooking({ ...newBooking, specialRequests: e.target.value })}
                  placeholder="e.g. Window booth preferred"
                />
              </div>

              <div className="action-grid">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Confirm Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
