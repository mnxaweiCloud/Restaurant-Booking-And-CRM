import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, UserPlus, X, CalendarPlus } from 'lucide-react';
import api from '../api/client';
import AppShell from '../components/AppShell';
import StatusBadge from '../components/StatusBadge';

function getInitials(name) {
  return String(name || 'G')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export default function GuestCrmPage() {
  const [guests, setGuests] = useState([]);
  const [segmentFilter, setSegmentFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState({ guest: null, history: [] });
  const [hostNotesDraft, setHostNotesDraft] = useState('');
  const [segmentDraft, setSegmentDraft] = useState('Regular');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [showAddModal, setShowAddModal] = useState(false);
  const [newGuest, setNewGuest] = useState({
    name: '',
    phone: '',
    email: '',
    segment: 'Regular',
    allergy: '',
    favoriteTable: '',
    hostNotes: '',
  });

  const loadGuests = useCallback(async () => {
    try {
      const res = await api.get('/guests', {
        params: { segment: segmentFilter, search: searchQuery },
      });
      const list = res.data.guests || [];
      setGuests(list);
      if (!selectedId && list.length > 0) {
        setSelectedId(list[0]._id);
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to load guest directory.' });
    }
  }, [segmentFilter, searchQuery, selectedId]);

  useEffect(() => {
    loadGuests();
  }, [loadGuests]);

  useEffect(() => {
    if (!selectedId) {
      setDetail({ guest: null, history: [] });
      return;
    }
    api
      .get(`/guests/${selectedId}`)
      .then((res) => {
        setDetail({ guest: res.data.guest, history: res.data.history || [] });
        setHostNotesDraft(res.data.guest.hostNotes || '');
        setSegmentDraft(res.data.guest.segment || 'Regular');
      })
      .catch(() => {});
  }, [selectedId]);

  const handleSaveGuest = async (e) => {
    e.preventDefault();
    if (!detail.guest) return;
    try {
      await api.patch(`/guests/${detail.guest._id}`, {
        hostNotes: hostNotesDraft,
        segment: segmentDraft,
      });
      setFeedback({ type: 'success', text: `Updated profile for ${detail.guest.name}.` });
      await loadGuests();
      const updated = await api.get(`/guests/${detail.guest._id}`);
      setDetail({ guest: updated.data.guest, history: updated.data.history || [] });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Could not update guest.' });
    }
  };

  const handleCreateGuest = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/guests', {
        name: newGuest.name,
        phone: newGuest.phone,
        email: newGuest.email,
        segment: newGuest.segment,
        allergies: newGuest.allergy ? [newGuest.allergy] : [],
        favoriteTable: newGuest.favoriteTable,
        hostNotes: newGuest.hostNotes,
      });
      setShowAddModal(false);
      setNewGuest({ name: '', phone: '', email: '', segment: 'Regular', allergy: '', favoriteTable: '', hostNotes: '' });
      setSelectedId(res.data.guest._id);
      setFeedback({ type: 'success', text: `Added ${res.data.guest.name} to Guest CRM.` });
      await loadGuests();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Could not create guest.' });
    }
  };

  return (
    <AppShell
      statusPillText={`${guests.length} Profiles`}
      primaryActionLabel="Add Guest"
      onPrimaryAction={() => setShowAddModal(true)}
    >
      <main className="workspace-2col">
        {/* LEFT: Searchable Guest Directory */}
        <section className="panel" aria-label="Guest Directory">
          {feedback.text && (
            <div className={`alert-banner ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
              {feedback.text}
            </div>
          )}

          <div className="floor-toolbar">
            <div>
              <h1 className="section-heading">Guest Directory</h1>
              <p className="brand-subtitle">
                Track dining preferences, allergies, lifetime spend, and booking reliability.
              </p>
            </div>
            <div className="search-box">
              <Search size={15} className="search-box-icon" />
              <input
                type="search"
                className="input"
                placeholder="Search name, phone, or tag..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="chip-row" role="group" aria-label="Filter guests by segment">
            {[
              { id: 'all', label: 'All Guests' },
              { id: 'VIP', label: 'VIP' },
              { id: 'Regular', label: 'Regular' },
              { id: 'Allergy', label: 'Allergy / Dietary' },
              { id: 'No-Show Risk', label: 'No-Show Risk' },
            ].map((seg) => (
              <button
                key={seg.id}
                type="button"
                className={`filter-chip ${segmentFilter === seg.id ? 'active' : ''}`}
                onClick={() => setSegmentFilter(seg.id)}
              >
                {seg.label}
              </button>
            ))}
          </div>

          <div className="guest-grid">
            {guests.map((g) => (
              <button
                key={g._id}
                type="button"
                className={`guest-card ${selectedId === g._id ? 'selected' : ''}`}
                onClick={() => setSelectedId(g._id)}
              >
                <div className="panel-header">
                  <div className="brand-block">
                    <div className="avatar-circle">{getInitials(g.name)}</div>
                    <div>
                      <div className="queue-guest-name">{g.name}</div>
                      <div className="brand-subtitle tabular">{g.phone}</div>
                    </div>
                  </div>
                  <StatusBadge status={g.segment} />
                </div>

                <div className="kv-grid">
                  <div className="kv-cell">
                    <span className="kv-label">Visits</span>
                    <span className="kv-value tabular">{g.totalVisits}</span>
                  </div>
                  <div className="kv-cell">
                    <span className="kv-label">Avg Spend</span>
                    <span className="kv-value tabular">${g.averageSpend}</span>
                  </div>
                </div>

                <div className="chip-row">
                  {g.favoriteTable && <span className="badge badge-neutral tabular">Fav: {g.favoriteTable}</span>}
                  {g.allergies?.map((a) => (
                    <span key={a} className="badge badge-allergy">{a}</span>
                  ))}
                  {g.noShowCount > 0 && (
                    <span className="badge badge-late tabular">{g.noShowCount} No-Show</span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* RIGHT: Detailed Guest Profile Drawer */}
        <aside className="panel" aria-label="Guest Profile Details">
          <h2 className="panel-title">Guest Profile</h2>

          {detail.guest ? (
            <div className="inspector-card">
              <div className="panel-header">
                <div className="brand-block">
                  <div className="avatar-circle">{getInitials(detail.guest.name)}</div>
                  <div>
                    <div className="brand-title">{detail.guest.name}</div>
                    <div className="brand-subtitle tabular">{detail.guest.phone}</div>
                    {detail.guest.email && <div className="brand-subtitle">{detail.guest.email}</div>}
                  </div>
                </div>
                <StatusBadge status={detail.guest.segment} />
              </div>

              <div className="kv-grid">
                <div className="kv-cell">
                  <span className="kv-label">Total Visits</span>
                  <span className="kv-value tabular">{detail.guest.totalVisits}</span>
                </div>
                <div className="kv-cell">
                  <span className="kv-label">Lifetime Spend</span>
                  <span className="kv-value tabular">${detail.guest.totalSpend}</span>
                </div>
                <div className="kv-cell">
                  <span className="kv-label">Avg Spend</span>
                  <span className="kv-value tabular">${detail.guest.averageSpend}</span>
                </div>
                <div className="kv-cell">
                  <span className="kv-label">Favorite Table</span>
                  <span className="kv-value tabular">{detail.guest.favoriteTable || 'Any'}</span>
                </div>
              </div>

              {(detail.guest.allergies?.length > 0 || detail.guest.preferences?.length > 0) && (
                <div className="chip-row">
                  {detail.guest.allergies?.map((a) => (
                    <span key={a} className="badge badge-allergy">{a}</span>
                  ))}
                  {detail.guest.preferences?.map((p) => (
                    <span key={p} className="badge badge-neutral">{p}</span>
                  ))}
                </div>
              )}

              <form onSubmit={handleSaveGuest} className="field-group">
                <div className="field-group">
                  <label className="field-label" htmlFor="gp-segment">CRM Segment</label>
                  <select
                    id="gp-segment"
                    className="select"
                    value={segmentDraft}
                    onChange={(e) => setSegmentDraft(e.target.value)}
                  >
                    <option value="VIP">VIP</option>
                    <option value="Regular">Regular</option>
                    <option value="New">New</option>
                    <option value="No-Show Risk">No-Show Risk</option>
                  </select>
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="gp-notes">Host Notes &amp; Preferences</label>
                  <textarea
                    id="gp-notes"
                    rows={3}
                    className="textarea"
                    value={hostNotesDraft}
                    onChange={(e) => setHostNotesDraft(e.target.value)}
                  />
                </div>

                <button type="submit" className="btn btn-primary btn-sm">
                  Save Guest Notes
                </button>
              </form>

              <div className="inspector-divider" />

              <div className="field-group">
                <span className="field-label">Recent Reservations ({detail.history.length})</span>
                {detail.history.length === 0 && (
                  <p className="brand-subtitle">No reservation records yet.</p>
                )}
                {detail.history.slice(0, 5).map((h) => (
                  <div key={h._id} className="open-table-row">
                    <div>
                      <div className="queue-guest-name tabular">
                        {h.date} · {h.timeSlot}
                      </div>
                      <div className="brand-subtitle tabular">
                        #{h.referenceCode} · {h.partySize}p · {h.tableNumber || 'Unassigned'}
                      </div>
                    </div>
                    <StatusBadge status={h.status} />
                  </div>
                ))}
              </div>

              <Link to="/book" className="btn btn-outline btn-sm">
                <CalendarPlus size={14} />
                Book Table for {detail.guest.name.split(' ')[0]}
              </Link>
            </div>
          ) : (
            <div className="inspector-card">
              <p className="brand-subtitle">Select a guest card to view visit history and notes.</p>
            </div>
          )}
        </aside>
      </main>

      {/* Add Guest Modal */}
      {showAddModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="panel-header">
              <h2 className="section-heading">Add Guest Profile</h2>
              <button type="button" className="icon-btn" onClick={() => setShowAddModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleCreateGuest} className="field-group">
              <div className="field-group">
                <label className="field-label" htmlFor="ag-name">Full Name</label>
                <input
                  id="ag-name"
                  className="input"
                  required
                  value={newGuest.name}
                  onChange={(e) => setNewGuest({ ...newGuest, name: e.target.value })}
                />
              </div>
              <div className="form-grid-2">
                <div className="field-group">
                  <label className="field-label" htmlFor="ag-phone">Phone</label>
                  <input
                    id="ag-phone"
                    className="input"
                    required
                    value={newGuest.phone}
                    onChange={(e) => setNewGuest({ ...newGuest, phone: e.target.value })}
                    placeholder="(415) 555-0190"
                  />
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="ag-seg">Segment</label>
                  <select
                    id="ag-seg"
                    className="select"
                    value={newGuest.segment}
                    onChange={(e) => setNewGuest({ ...newGuest, segment: e.target.value })}
                  >
                    <option value="Regular">Regular</option>
                    <option value="VIP">VIP</option>
                    <option value="New">New</option>
                    <option value="No-Show Risk">No-Show Risk</option>
                  </select>
                </div>
              </div>
              <div className="form-grid-2">
                <div className="field-group">
                  <label className="field-label" htmlFor="ag-allergy">Allergy / Dietary</label>
                  <input
                    id="ag-allergy"
                    className="input"
                    value={newGuest.allergy}
                    onChange={(e) => setNewGuest({ ...newGuest, allergy: e.target.value })}
                    placeholder="e.g. Nut Allergy"
                  />
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="ag-table">Favorite Table</label>
                  <input
                    id="ag-table"
                    className="input"
                    value={newGuest.favoriteTable}
                    onChange={(e) => setNewGuest({ ...newGuest, favoriteTable: e.target.value })}
                    placeholder="e.g. T1"
                  />
                </div>
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="ag-notes">Host Notes</label>
                <textarea
                  id="ag-notes"
                  rows={2}
                  className="textarea"
                  value={newGuest.hostNotes}
                  onChange={(e) => setNewGuest({ ...newGuest, hostNotes: e.target.value })}
                />
              </div>
              <div className="action-grid">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">
                  <UserPlus size={15} />
                  Create Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
