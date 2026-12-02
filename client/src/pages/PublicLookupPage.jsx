import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CalendarPlus, Info, X } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function PublicLookupPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const initialCode = searchParams.get('code') || 'TP-4829';

  const [lookupCode, setLookupCode] = useState(initialCode);
  const [lookupPhone, setLookupPhone] = useState('');
  const [reservation, setReservation] = useState(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [showEditModal, setShowEditModal] = useState(false);
  const [editTime, setEditTime] = useState('1:00 PM');
  const [editPartySize, setEditPartySize] = useState(4);
  const [editNotes, setEditNotes] = useState('');

  const runLookup = useCallback(async (codeVal, phoneVal) => {
    setError('');
    setFeedback('');
    try {
      const res = await api.get('/public/reservations/lookup', {
        params: { code: codeVal, phone: phoneVal },
      });
      const found = res.data.reservation;
      setReservation(found);
      setEditTime(found.timeSlot);
      setEditPartySize(found.partySize);
      setEditNotes(found.specialRequests || '');
    } catch (err) {
      setReservation(null);
      setError(err.response?.data?.error || 'Reservation not found.');
    }
  }, []);

  useEffect(() => {
    if (initialCode) {
      runLookup(initialCode, '');
    }
  }, [initialCode, runLookup]);

  const handleFind = (e) => {
    e.preventDefault();
    runLookup(lookupCode, lookupPhone);
  };

  const handleModify = async (e) => {
    e.preventDefault();
    if (!reservation) return;
    setError('');
    try {
      const res = await api.patch(`/public/reservations/${reservation.referenceCode}`, {
        timeSlot: editTime,
        partySize: Number(editPartySize),
        specialRequests: editNotes,
      });
      setReservation(res.data.reservation);
      setShowEditModal(false);
      setFeedback('Reservation updated and synced with the host stand.');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update reservation.');
    }
  };

  const handleCancel = async () => {
    if (!reservation) return;
    setError('');
    try {
      const res = await api.post(`/public/reservations/${reservation.referenceCode}/cancel`);
      setReservation(res.data.reservation);
      setFeedback('Reservation has been cancelled and your table was released.');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not cancel reservation.');
    }
  };

  const handleStaffStatus = async (status) => {
    if (!reservation) return;
    try {
      const res = await api.patch(`/reservations/${reservation._id}/status`, { status });
      setReservation(res.data.reservation);
      setFeedback(`Staff action: marked reservation as ${status}.`);
    } catch (err) {
      setError(err.response?.data?.error || 'Staff action failed.');
    }
  };

  return (
    <div className="public-shell">
      <header className="public-header">
        <div className="public-header-inner">
          <Link to={user ? '/host' : '/book'} className="btn btn-outline btn-sm">
            <ArrowLeft size={15} />
            {user ? 'Back to CRM' : 'New Booking'}
          </Link>

          <div className="brand-block">
            <div className="brand-mark">TP</div>
            <span className="brand-title">
              Main St. Bistro · {reservation ? `#${reservation.referenceCode}` : 'Booking Lookup'}
            </span>
          </div>

          <Link to="/book" className="btn btn-primary btn-sm">
            <CalendarPlus size={14} />
            Book Another Table
          </Link>
        </div>
      </header>

      <main className="public-main">
        {/* Left: Confirmation Card & Actions */}
        <section className="field-group">
          {error && <div className="alert-banner alert-error">{error}</div>}
          {feedback && <div className="alert-banner alert-success">{feedback}</div>}

          {reservation ? (
            <>
              <div className="panel-surface">
                <div className="panel-header">
                  <div>
                    <span className="table-seats tabular">
                      CONFIRMATION #{reservation.referenceCode}
                    </span>
                    <h1 className="section-heading">
                      {reservation.guestName} · {reservation.partySize} Guests
                    </h1>
                    <p className="brand-subtitle">
                      {reservation.date} at {reservation.timeSlot} ·{' '}
                      {reservation.tableNumber ? `Table ${reservation.tableNumber}` : 'Best Available Table'}
                    </p>
                  </div>
                  <StatusBadge status={reservation.status} />
                </div>

                {reservation.dietaryTags?.length > 0 && (
                  <div className="chip-row">
                    {reservation.dietaryTags.map((tag) => (
                      <span key={tag} className="badge badge-vip">{tag}</span>
                    ))}
                    {reservation.depositPaid > 0 && (
                      <span className="badge badge-available tabular">
                        ${reservation.depositPaid} Deposit Paid
                      </span>
                    )}
                  </div>
                )}

                <div className="kv-grid">
                  <div className="kv-cell">
                    <span className="kv-label">Date</span>
                    <span className="kv-value tabular">{reservation.date}</span>
                  </div>
                  <div className="kv-cell">
                    <span className="kv-label">Time</span>
                    <span className="kv-value tabular">{reservation.timeSlot}</span>
                  </div>
                  <div className="kv-cell">
                    <span className="kv-label">Party</span>
                    <span className="kv-value tabular">{reservation.partySize} Guests</span>
                  </div>
                  <div className="kv-cell">
                    <span className="kv-label">Phone</span>
                    <span className="kv-value tabular">{reservation.guestPhone}</span>
                  </div>
                </div>

                {reservation.specialRequests && (
                  <div className="note-box">
                    <strong>Special Requests:</strong> {reservation.specialRequests}
                  </div>
                )}

                {!['cancelled', 'completed', 'noshow'].includes(reservation.status) && (
                  <div className="chip-row">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => setShowEditModal(true)}
                    >
                      Modify Reservation
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={handleCancel}
                    >
                      Cancel Booking
                    </button>

                    {user && (
                      <>
                        <button
                          type="button"
                          className="btn btn-warning"
                          onClick={() => handleStaffStatus('late')}
                        >
                          Mark 15m Late
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline"
                          onClick={() => handleStaffStatus('noshow')}
                        >
                          Mark No-Show
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div className="alert-banner alert-info">
                <Info size={18} />
                <div>
                  <strong>Arrival Grace Window Active:</strong>{' '}
                  {reservation.tableNumber ? `Table ${reservation.tableNumber}` : 'Your table'} is held for 15 minutes past{' '}
                  {reservation.timeSlot}. Try demo lookup code <strong>TP-4829</strong> anytime.
                </div>
              </div>
            </>
          ) : (
            <div className="panel-surface">
              <h2 className="panel-title">Look Up Any Reservation</h2>
              <p className="brand-subtitle">
                Enter your confirmation code (for example <strong>TP-4829</strong>) or mobile phone number on the right.
              </p>
            </div>
          )}
        </section>

        {/* Right: Lookup Form */}
        <aside className="panel-surface sticky-summary">
          <h2 className="panel-title">Booking Lookup</h2>
          <p className="brand-subtitle">
            Guests can enter their confirmation code or phone number to view, modify, or cancel.
          </p>

          <form onSubmit={handleFind} className="field-group">
            <div className="field-group">
              <label className="field-label" htmlFor="lk-code">Confirmation Code</label>
              <input
                id="lk-code"
                className="input tabular"
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value)}
                placeholder="TP-4829"
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="lk-phone">Mobile Phone (Optional)</label>
              <input
                id="lk-phone"
                className="input"
                type="tel"
                value={lookupPhone}
                onChange={(e) => setLookupPhone(e.target.value)}
                placeholder="(415) 742-8810"
              />
            </div>

            <button type="submit" className="btn btn-primary">
              Find Reservation
            </button>
          </form>
        </aside>
      </main>

      {showEditModal && reservation && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="panel-header">
              <h2 className="section-heading">Modify #{reservation.referenceCode}</h2>
              <button type="button" className="icon-btn" onClick={() => setShowEditModal(false)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleModify} className="field-group">
              <div className="form-grid-2">
                <div className="field-group">
                  <label className="field-label" htmlFor="ed-time">New Time</label>
                  <select
                    id="ed-time"
                    className="select"
                    value={editTime}
                    onChange={(e) => setEditTime(e.target.value)}
                  >
                    {[
                      '11:30 AM',
                      '11:45 AM',
                      '12:00 PM',
                      '12:15 PM',
                      '12:30 PM',
                      '1:00 PM',
                      '1:30 PM',
                      '6:00 PM',
                      '6:30 PM',
                      '7:00 PM',
                      '7:30 PM',
                      '8:00 PM',
                    ].map((slot) => (
                      <option key={slot} value={slot}>{slot}</option>
                    ))}
                  </select>
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="ed-size">Party Size</label>
                  <select
                    id="ed-size"
                    className="select"
                    value={editPartySize}
                    onChange={(e) => setEditPartySize(Number(e.target.value))}
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>{n} Guests</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="ed-notes">Special Requests</label>
                <textarea
                  id="ed-notes"
                  rows={2}
                  className="textarea"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                />
              </div>

              <div className="action-grid">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
