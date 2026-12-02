import { useState, useEffect, useCallback } from 'react';
import { MessageSquare, CheckCircle2, X, Plus } from 'lucide-react';
import api from '../api/client';
import AppShell from '../components/AppShell';
import StatusBadge from '../components/StatusBadge';

function getMinutesWaited(createdAt) {
  const diff = Math.max(1, Math.round((Date.now() - new Date(createdAt).getTime()) / 60000));
  return `${diff}m`;
}

export default function WaitlistPage() {
  const [waitlist, setWaitlist] = useState([]);
  const [openTables, setOpenTables] = useState([]);
  const [selectedEntryId, setSelectedEntryId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [showAddModal, setShowAddModal] = useState(false);
  const [newWalkin, setNewWalkin] = useState({
    guestName: '',
    phone: '',
    partySize: 2,
    quotedWaitMinutes: 15,
    zonePreference: 'any',
    notes: '',
  });

  const loadData = useCallback(async () => {
    try {
      const [wRes, tRes] = await Promise.all([api.get('/waitlist'), api.get('/tables')]);
      const entries = wRes.data.waitlist || [];
      const available = (tRes.data.tables || []).filter(
        (t) => t.status === 'available' && t.bookingMode !== 'blocked'
      );

      setWaitlist(entries);
      setOpenTables(available);

      const firstActive = entries.find((e) => ['waiting', 'notified'].includes(e.status));
      if (!selectedEntryId && firstActive) {
        setSelectedEntryId(firstActive._id);
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to load waitlist.' });
    }
  }, [selectedEntryId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const waitingEntries = waitlist.filter((w) => w.status === 'waiting');
  const notifiedEntries = waitlist.filter((w) => w.status === 'notified');
  const seatedEntries = waitlist.filter((w) => w.status === 'seated');
  const activeEntries = waitlist.filter((w) => ['waiting', 'notified'].includes(w.status));

  const selectedEntry =
    activeEntries.find((e) => e._id === selectedEntryId) || activeEntries[0] || null;

  const handleNotify = async (entry) => {
    try {
      await api.patch(`/waitlist/${entry._id}/notify`);
      setFeedback({
        type: 'success',
        text: `Table-ready SMS notification triggered for ${entry.guestName} (${entry.phone}).`,
      });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Could not send notification.' });
    }
  };

  const handleSeatAtTable = async (table) => {
    if (!selectedEntry) {
      setFeedback({ type: 'error', text: 'No active waitlist party selected to seat.' });
      return;
    }
    try {
      await api.post(`/waitlist/${selectedEntry._id}/seat`, { tableId: table._id });
      setFeedback({
        type: 'success',
        text: `Seated ${selectedEntry.guestName} (${selectedEntry.partySize}p) at Table ${table.tableNumber}.`,
      });
      setSelectedEntryId(null);
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Could not assign table.' });
    }
  };

  const handleCancelEntry = async (entry) => {
    try {
      await api.patch(`/waitlist/${entry._id}/cancel`);
      setFeedback({ type: 'success', text: `Removed ${entry.guestName} from waitlist.` });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Could not cancel entry.' });
    }
  };

  const handleAddWalkin = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/waitlist', newWalkin);
      setShowAddModal(false);
      setNewWalkin({
        guestName: '',
        phone: '',
        partySize: 2,
        quotedWaitMinutes: 15,
        zonePreference: 'any',
        notes: '',
      });
      setSelectedEntryId(res.data.entry._id);
      setFeedback({ type: 'success', text: `Added ${res.data.entry.guestName} to walk-in queue.` });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Could not add walk-in.' });
    }
  };

  return (
    <AppShell
      statusPillText="Quoted Wait: 10–15 min"
      primaryActionLabel="Add Walk-In"
      onPrimaryAction={() => setShowAddModal(true)}
    >
      <main className="workspace-2col">
        {/* LEFT: Live Waitlist Queue */}
        <section className="panel" aria-label="Waitlist Queue">
          {feedback.text && (
            <div className={`alert-banner ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
              {feedback.text}
            </div>
          )}

          <div className="floor-toolbar">
            <div>
              <h1 className="section-heading">Waitlist &amp; Walk-In Queue</h1>
              <p className="brand-subtitle">
                Send SMS table-ready alerts or assign parties directly to open floor tables in one click.
              </p>
            </div>
            <div className="chip-row">
              <span className="badge badge-waiting tabular">Waiting ({waitingEntries.length})</span>
              <span className="badge badge-notified tabular">Notified ({notifiedEntries.length})</span>
              <span className="badge badge-completed tabular">Seated ({seatedEntries.length})</span>
            </div>
          </div>

          <div className="field-group">
            {activeEntries.length === 0 && (
              <div className="inspector-card">
                <p className="brand-subtitle">Waitlist queue is currently clear. Click &ldquo;Add Walk-In&rdquo; to quote a wait time.</p>
              </div>
            )}

            {activeEntries.map((entry) => (
              <div
                key={entry._id}
                className={`waitlist-card ${selectedEntry?._id === entry._id ? 'selected' : ''}`}
                onClick={() => setSelectedEntryId(entry._id)}
              >
                <div className="brand-block">
                  <div className="party-badge">{entry.partySize}p</div>
                  <div>
                    <div className="brand-title-row">
                      <span className="queue-guest-name">{entry.guestName}</span>
                      <StatusBadge status={entry.status} />
                    </div>
                    <div className="queue-meta">
                      <span className="tabular">Waited {getMinutesWaited(entry.createdAt)}</span>
                      <span className="tabular">· Quoted {entry.quotedWaitMinutes}m</span>
                      <span>· Zone: {entry.zonePreference}</span>
                    </div>
                    {entry.notes && <div className="brand-subtitle">{entry.notes}</div>}
                  </div>
                </div>

                <div className="chip-row">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleNotify(entry);
                    }}
                  >
                    <MessageSquare size={14} />
                    {entry.status === 'notified' ? 'Resend SMS' : 'Send SMS'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCancelEntry(entry);
                    }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          {seatedEntries.length > 0 && (
            <div className="field-group">
              <span className="field-label">Recently Seated Walk-Ins</span>
              {seatedEntries.slice(0, 4).map((s) => (
                <div key={s._id} className="open-table-row">
                  <div>
                    <span className="queue-guest-name">{s.guestName}</span>{' '}
                    <span className="brand-subtitle tabular">
                      · {s.partySize}p · Table {s.tableNumber}
                    </span>
                  </div>
                  <StatusBadge status="seated" />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* RIGHT: Available Floor Tables Ready to Assign */}
        <aside className="panel" aria-label="Available Floor Tables">
          <div>
            <span className="badge badge-available">Ready Now</span>
            <h2 className="panel-title">Open Floor Tables</h2>
            <p className="brand-subtitle">
              {selectedEntry
                ? `Click Assign to seat ${selectedEntry.guestName} (${selectedEntry.partySize}p) immediately.`
                : 'Select a waiting party on the left to assign a table.'}
            </p>
          </div>

          <div className="field-group">
            {openTables.length === 0 && (
              <p className="brand-subtitle">All tables are currently occupied or reserved.</p>
            )}
            {openTables.map((table) => {
              const fitsParty = !selectedEntry || table.seats >= selectedEntry.partySize;
              return (
                <div key={table._id} className="open-table-row">
                  <div>
                    <div className="queue-guest-name tabular">
                      Table {table.tableNumber} · {table.seats} Seats
                    </div>
                    <div className="brand-subtitle">
                      {table.zone} {table.notes ? `· ${table.notes}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`btn btn-sm ${fitsParty ? 'btn-primary' : 'btn-outline'}`}
                    disabled={!selectedEntry}
                    onClick={() => handleSeatAtTable(table)}
                  >
                    <CheckCircle2 size={14} />
                    Assign
                  </button>
                </div>
              );
            })}
          </div>
        </aside>
      </main>

      {/* Add Walk-In Modal */}
      {showAddModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="panel-header">
              <h2 className="section-heading">Add Walk-In Party</h2>
              <button type="button" className="icon-btn" onClick={() => setShowAddModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleAddWalkin} className="field-group">
              <div className="field-group">
                <label className="field-label" htmlFor="wi-name">Guest Name</label>
                <input
                  id="wi-name"
                  className="input"
                  required
                  value={newWalkin.guestName}
                  onChange={(e) => setNewWalkin({ ...newWalkin, guestName: e.target.value })}
                  placeholder="e.g. Jordan Taylor"
                />
              </div>
              <div className="form-grid-2">
                <div className="field-group">
                  <label className="field-label" htmlFor="wi-phone">Mobile Phone</label>
                  <input
                    id="wi-phone"
                    className="input"
                    required
                    value={newWalkin.phone}
                    onChange={(e) => setNewWalkin({ ...newWalkin, phone: e.target.value })}
                    placeholder="(415) 555-0182"
                  />
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="wi-size">Party Size</label>
                  <select
                    id="wi-size"
                    className="select"
                    value={newWalkin.partySize}
                    onChange={(e) => setNewWalkin({ ...newWalkin, partySize: Number(e.target.value) })}
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>{n} Guests</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-grid-2">
                <div className="field-group">
                  <label className="field-label" htmlFor="wi-wait">Quoted Wait (min)</label>
                  <input
                    id="wi-wait"
                    type="number"
                    min="5"
                    max="120"
                    className="input"
                    value={newWalkin.quotedWaitMinutes}
                    onChange={(e) =>
                      setNewWalkin({ ...newWalkin, quotedWaitMinutes: Number(e.target.value) })
                    }
                  />
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="wi-zone">Zone Preference</label>
                  <select
                    id="wi-zone"
                    className="select"
                    value={newWalkin.zonePreference}
                    onChange={(e) => setNewWalkin({ ...newWalkin, zonePreference: e.target.value })}
                  >
                    <option value="any">Any Zone</option>
                    <option value="main">Main Dining</option>
                    <option value="patio">Sunny Patio</option>
                    <option value="bar">Counter Bar</option>
                  </select>
                </div>
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="wi-notes">Notes</label>
                <input
                  id="wi-notes"
                  className="input"
                  value={newWalkin.notes}
                  onChange={(e) => setNewWalkin({ ...newWalkin, notes: e.target.value })}
                  placeholder="High chair, outdoor preferred..."
                />
              </div>
              <div className="action-grid">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">
                  <Plus size={15} />
                  Add to Waitlist
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
