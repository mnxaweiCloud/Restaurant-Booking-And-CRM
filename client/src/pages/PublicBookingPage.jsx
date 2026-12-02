import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Search, Utensils, Sun, Coffee } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

function getDateOption(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dayLabel = offset === 0 ? 'TODAY' : d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
  const dateLabel = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return { iso, dayLabel, dateLabel };
}

const DIETARY_TAGS = ['Vegetarian', 'Gluten-Free Bun', 'Nut Allergy', 'Shellfish Allergy', 'Birthday', 'High Chair'];

export default function PublicBookingPage() {
  const { user } = useAuth();
  const dateOptions = [getDateOption(0), getDateOption(1), getDateOption(2)];

  const [partySize, setPartySize] = useState(4);
  const [date, setDate] = useState(dateOptions[0].iso);
  const [servicePeriod, setServicePeriod] = useState('lunch');
  const [zonePreference, setZonePreference] = useState('main');
  const [timeSlot, setTimeSlot] = useState('12:30 PM');
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [specialRequests, setSpecialRequests] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedReservation, setConfirmedReservation] = useState(null);

  const fetchAvailability = useCallback(async () => {
    setLoadingSlots(true);
    try {
      const res = await api.get('/public/availability', {
        params: { date, partySize, zone: zonePreference, servicePeriod },
      });
      const returnedSlots = res.data.slots || [];
      setSlots(returnedSlots);
      const currentValid = returnedSlots.find((s) => s.timeSlot === timeSlot && s.available);
      if (!currentValid) {
        const firstOpen = returnedSlots.find((s) => s.available);
        if (firstOpen) setTimeSlot(firstOpen.timeSlot);
      }
    } catch {
      setSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  }, [date, partySize, zonePreference, servicePeriod, timeSlot]);

  useEffect(() => {
    fetchAvailability();
  }, [fetchAvailability]);

  const toggleTag = (tag) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/public/reservations', {
        guestName,
        guestPhone,
        guestEmail,
        date,
        timeSlot,
        partySize,
        zonePreference,
        dietaryTags: selectedTags,
        specialRequests,
      });
      setConfirmedReservation(res.data.reservation);
      await fetchAvailability();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not complete reservation.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedDateObj = dateOptions.find((d) => d.iso === date) || { dateLabel: date };

  return (
    <div className="public-shell">
      <header className="public-header">
        <div className="public-header-inner">
          <Link to={user ? '/host' : '/login'} className="btn btn-outline btn-sm">
            <ArrowLeft size={15} />
            {user ? 'Back to Floor Plan' : 'Staff Login'}
          </Link>

          <div className="brand-block">
            <div className="brand-mark">TP</div>
            <div>
              <div className="brand-title">Main St. Bistro</div>
              <div className="brand-subtitle">Online Table Reservations</div>
            </div>
          </div>

          <Link to="/lookup" className="btn btn-secondary btn-sm">
            <Search size={14} />
            Lookup / Modify Booking
          </Link>
        </div>
      </header>

      <main className="public-main">
        {/* Left: 3-Step Reservation Form */}
        <form id="public-booking-form" onSubmit={handleSubmit} className="field-group">
          <div>
            <h1 className="section-heading">Book Your Table</h1>
            <p className="brand-subtitle">
              Real-time availability synced directly with our host stand to prevent double-bookings.
            </p>
          </div>

          {error && <div className="alert-banner alert-error">{error}</div>}

          {/* Step 1: Party Size & Date */}
          <section className="panel-surface">
            <h2 className="panel-title">1. Party Size &amp; Date</h2>

            <div className="field-group">
              <span className="field-label">Number of Guests</span>
              <div className="chip-row">
                {[2, 3, 4, 6].map((size) => (
                  <button
                    key={size}
                    type="button"
                    className={`filter-chip ${partySize === size ? 'active' : ''}`}
                    onClick={() => setPartySize(size)}
                  >
                    {size} Guests
                  </button>
                ))}
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field-group">
                <span className="field-label">Select Date</span>
                <div className="chip-row">
                  {dateOptions.map((opt) => (
                    <button
                      key={opt.iso}
                      type="button"
                      className={`filter-chip ${date === opt.iso ? 'active' : ''}`}
                      onClick={() => setDate(opt.iso)}
                    >
                      {opt.dayLabel} · {opt.dateLabel}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field-group">
                <span className="field-label">Service Period</span>
                <div className="segmented-control">
                  <button
                    type="button"
                    className={`segmented-btn ${servicePeriod === 'lunch' ? 'active' : ''}`}
                    onClick={() => setServicePeriod('lunch')}
                  >
                    Lunch
                  </button>
                  <button
                    type="button"
                    className={`segmented-btn ${servicePeriod === 'dinner' ? 'active' : ''}`}
                    onClick={() => setServicePeriod('dinner')}
                  >
                    Dinner
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Step 2: Time & Seating Area */}
          <section className="panel-surface">
            <h2 className="panel-title">2. Real-Time Time Slot &amp; Seating</h2>

            <div className="field-group">
              <span className="field-label">
                {servicePeriod === 'lunch' ? 'Lunch' : 'Dinner'} Slots {loadingSlots ? '(Checking...)' : ''}
              </span>
              <div className="slot-grid">
                {slots.map((slot) => (
                  <button
                    key={slot.timeSlot}
                    type="button"
                    disabled={!slot.available}
                    className={`slot-btn ${timeSlot === slot.timeSlot && slot.available ? 'active' : ''}`}
                    onClick={() => setTimeSlot(slot.timeSlot)}
                  >
                    <span>{slot.timeSlot}</span>
                    <span className="brand-subtitle">
                      {slot.available ? `${slot.openTableCount} open` : 'Full'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="field-group">
              <span className="field-label">Seating Area</span>
              <div className="zone-choice-grid">
                <button
                  type="button"
                  className={`zone-choice-card ${zonePreference === 'main' ? 'active' : ''}`}
                  onClick={() => setZonePreference('main')}
                >
                  <Utensils size={16} />
                  <strong>Main Dining</strong>
                  <span className="brand-subtitle">Cozy indoor booths</span>
                </button>
                <button
                  type="button"
                  className={`zone-choice-card ${zonePreference === 'patio' ? 'active' : ''}`}
                  onClick={() => setZonePreference('patio')}
                >
                  <Sun size={16} />
                  <strong>Sunny Patio</strong>
                  <span className="brand-subtitle">Outdoor terrace</span>
                </button>
                <button
                  type="button"
                  className={`zone-choice-card ${zonePreference === 'any' ? 'active' : ''}`}
                  onClick={() => setZonePreference('any')}
                >
                  <Coffee size={16} />
                  <strong>Any Zone</strong>
                  <span className="brand-subtitle">Best available fit</span>
                </button>
              </div>
            </div>
          </section>

          {/* Step 3: Guest Details */}
          <section className="panel-surface">
            <h2 className="panel-title">3. Guest Details &amp; Dietary Tags</h2>

            <div className="form-grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="pb-name">Full Name</label>
                <input
                  id="pb-name"
                  className="input"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Clara Beaumont"
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="pb-phone">Mobile Phone</label>
                <input
                  id="pb-phone"
                  className="input"
                  type="tel"
                  required
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="(415) 742-8810"
                />
              </div>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="pb-email">Email Address</label>
              <input
                id="pb-email"
                className="input"
                type="email"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                placeholder="clara.beaumont@design.co"
              />
            </div>

            <div className="field-group">
              <span className="field-label">Dietary &amp; Occasion Tags</span>
              <div className="chip-row">
                {DIETARY_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className={`filter-chip ${selectedTags.includes(tag) ? 'active' : ''}`}
                    onClick={() => toggleTag(tag)}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="pb-req">Special Requests</label>
              <textarea
                id="pb-req"
                rows={2}
                className="textarea"
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="Window booth if available..."
              />
            </div>
          </section>
        </form>

        {/* Right: Sticky Live Booking Summary */}
        <aside className="panel-surface sticky-summary" aria-label="Reservation Summary">
          <div className="brand-block">
            <div className="brand-mark">TP</div>
            <div>
              <h2 className="panel-title">Booking Summary</h2>
              <p className="brand-subtitle">Main St. Bistro · {servicePeriod.toUpperCase()}</p>
            </div>
          </div>

          <div>
            <div className="summary-row">
              <span className="brand-subtitle">Guest</span>
              <strong>{guestName || 'Your Name'}</strong>
            </div>
            <div className="summary-row">
              <span className="brand-subtitle">Date</span>
              <strong className="tabular">{selectedDateObj.dateLabel}</strong>
            </div>
            <div className="summary-row">
              <span className="brand-subtitle">Time</span>
              <strong className="tabular">{timeSlot}</strong>
            </div>
            <div className="summary-row">
              <span className="brand-subtitle">Party Size</span>
              <strong className="tabular">{partySize} Guests</strong>
            </div>
            <div className="summary-row">
              <span className="brand-subtitle">Seating</span>
              <strong>
                {zonePreference === 'main'
                  ? 'Main Dining'
                  : zonePreference === 'patio'
                    ? 'Sunny Patio'
                    : 'Best Available'}
              </strong>
            </div>
          </div>

          {confirmedReservation && (
            <div className="alert-banner alert-success">
              <CheckCircle2 size={18} />
              <div>
                <div>Reservation Confirmed!</div>
                <div className="tabular">
                  Code #{confirmedReservation.referenceCode} · Table {confirmedReservation.tableNumber}
                </div>
                <Link
                  to={`/lookup?code=${confirmedReservation.referenceCode}`}
                  className="btn btn-outline btn-sm"
                >
                  Manage Booking #{confirmedReservation.referenceCode}
                </Link>
              </div>
            </div>
          )}

          <button
            type="submit"
            form="public-booking-form"
            className="btn btn-primary"
            disabled={submitting || !slots.some((s) => s.timeSlot === timeSlot && s.available)}
          >
            {submitting ? 'Confirming...' : 'Confirm Reservation'}
          </button>

          <p className="brand-subtitle">
            Free cancellation up to 2 hours before seating. Instant confirmation code generated on submit.
          </p>
        </aside>
      </main>
    </div>
  );
}
