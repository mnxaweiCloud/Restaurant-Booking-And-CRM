import { useState, useEffect, useCallback } from 'react';
import { Plus, Merge, Trash2, X, ShieldAlert } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import AppShell from '../components/AppShell';
import StatusBadge from '../components/StatusBadge';

const ZONES = [
  { key: 'main', label: 'Main Dining Room', server: 'Maya Lin' },
  { key: 'patio', label: 'Sunny Patio', server: 'Carlos R.' },
  { key: 'bar', label: 'Burger Counter Bar', server: 'Samira K.' },
];

export default function TableManagementPage() {
  const { user, demoLogin } = useAuth();
  const isManager = user && ['admin', 'manager'].includes(user.role);

  const [tables, setTables] = useState([]);
  const [zoneFilter, setZoneFilter] = useState('all');
  const [selectedTableId, setSelectedTableId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [editForm, setEditForm] = useState({
    seats: 4,
    shape: 'rect',
    serverName: 'Maya Lin',
    bookingMode: 'online',
    notes: '',
  });

  const [showAddModal, setShowAddModal] = useState(false);
  const [newTable, setNewTable] = useState({
    tableNumber: '',
    zone: 'main',
    seats: 4,
    shape: 'rect',
    serverName: 'Maya Lin',
    bookingMode: 'online',
  });

  const [showMergeModal, setShowMergeModal] = useState(false);
  const [mergePair, setMergePair] = useState({ primaryTableId: '', secondaryTableId: '' });

  const loadTables = useCallback(async () => {
    try {
      const res = await api.get('/tables');
      const list = res.data.tables || [];
      setTables(list);
      if (!selectedTableId && list.length > 0) {
        setSelectedTableId(list[0]._id);
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to load tables.' });
    }
  }, [selectedTableId]);

  useEffect(() => {
    loadTables();
  }, [loadTables]);

  const selectedTable = tables.find((t) => t._id === selectedTableId) || null;

  useEffect(() => {
    if (selectedTable) {
      setEditForm({
        seats: selectedTable.seats,
        shape: selectedTable.shape,
        serverName: selectedTable.serverName,
        bookingMode: selectedTable.bookingMode,
        notes: selectedTable.notes || '',
      });
    }
  }, [selectedTable]);

  const totalSeats = tables.reduce((acc, t) => acc + t.seats, 0);

  const handleSaveTable = async (e) => {
    e.preventDefault();
    if (!selectedTable) return;
    try {
      const payload = isManager
        ? {
            seats: Number(editForm.seats),
            shape: editForm.shape,
            serverName: editForm.serverName,
            bookingMode: editForm.bookingMode,
            notes: editForm.notes,
          }
        : {
            serverName: editForm.serverName,
            notes: editForm.notes,
          };

      await api.patch(`/tables/${selectedTable._id}`, payload);
      setFeedback({ type: 'success', text: `Saved properties for ${selectedTable.tableNumber}.` });
      await loadTables();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Could not save table.' });
    }
  };

  const handleCreateTable = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/tables', newTable);
      setShowAddModal(false);
      setNewTable({ tableNumber: '', zone: 'main', seats: 4, shape: 'rect', serverName: 'Maya Lin', bookingMode: 'online' });
      setSelectedTableId(res.data.table._id);
      setFeedback({ type: 'success', text: `Created table ${res.data.table.tableNumber}.` });
      await loadTables();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Could not add table.' });
    }
  };

  const handleMergeTables = async (e) => {
    e.preventDefault();
    try {
      await api.post('/tables/merge', mergePair);
      setShowMergeModal(false);
      setFeedback({ type: 'success', text: 'Adjacent tables merged successfully.' });
      await loadTables();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Could not merge tables.' });
    }
  };

  const handleDeleteTable = async (table) => {
    try {
      await api.delete(`/tables/${table._id}`);
      setSelectedTableId(null);
      setFeedback({ type: 'success', text: `Removed table ${table.tableNumber}.` });
      await loadTables();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.error || 'Could not delete table.' });
    }
  };

  return (
    <AppShell
      statusPillText={`${tables.length} Tables · ${totalSeats} Seats`}
      primaryActionLabel={isManager ? 'Add Table' : undefined}
      onPrimaryAction={isManager ? () => setShowAddModal(true) : undefined}
    >
      <main className="workspace-3col">
        {/* LEFT COLUMN: Zones & Layout Actions */}
        <aside className="panel" aria-label="Floor Sections and Servers">
          <div>
            <h1 className="panel-title">Floor Setup</h1>
            <p className="brand-subtitle">Configure zones, server sections, and online capacity.</p>
          </div>

          {!isManager && (
            <div className="alert-banner alert-info">
              <ShieldAlert size={16} />
              <div>
                Host view: layout structure requires Manager role.{' '}
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => demoLogin('admin')}
                >
                  Switch to Demo Manager
                </button>
              </div>
            </div>
          )}

          <div className="field-group">
            <span className="field-label">Active Zones</span>
            <button
              type="button"
              className={`queue-card ${zoneFilter === 'all' ? 'selected' : ''}`}
              onClick={() => setZoneFilter('all')}
            >
              <div className="queue-guest-name">All Floor Zones</div>
              <div className="queue-meta tabular">{tables.length} Tables · {totalSeats} Seats</div>
            </button>

            {ZONES.map((z) => {
              const count = tables.filter((t) => t.zone === z.key).length;
              return (
                <button
                  key={z.key}
                  type="button"
                  className={`queue-card ${zoneFilter === z.key ? 'selected' : ''}`}
                  onClick={() => setZoneFilter(z.key)}
                >
                  <div className="queue-guest-name">{z.label}</div>
                  <div className="queue-meta tabular">{count} Tables · {z.server}</div>
                </button>
              );
            })}
          </div>

          {isManager && (
            <div className="field-group">
              <span className="field-label">Layout Actions</span>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowMergeModal(true)}
              >
                <Merge size={15} />
                Merge Adjacent Tables
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setShowAddModal(true)}
              >
                <Plus size={15} />
                Add Table
              </button>
            </div>
          )}
        </aside>

        {/* CENTER COLUMN: Spatial Floor Map */}
        <section className="panel" aria-label="Spatial Floor Map">
          {feedback.text && (
            <div className={`alert-banner ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
              {feedback.text}
            </div>
          )}

          <div className="panel-header">
            <div>
              <h2 className="section-heading">Spatial Floor Map</h2>
              <p className="brand-subtitle">
                Select any table to inspect capacity, shape, server assignment, or online booking mode.
              </p>
            </div>
            <div className="legend-row">
              <span className="legend-item"><span className="legend-swatch available" />Online</span>
              <span className="legend-item"><span className="legend-swatch reserved" />Walk-in Only</span>
              <span className="legend-item"><span className="legend-swatch overdue" />Blocked</span>
            </div>
          </div>

          {ZONES.filter((z) => zoneFilter === 'all' || zoneFilter === z.key).map((zone) => {
            const zoneTables = tables.filter((t) => t.zone === zone.key);
            return (
              <div key={zone.key} className="zone-section">
                <div className="zone-header">
                  <span className="zone-title">{zone.label}</span>
                  <span className="table-seats">Server: {zone.server}</span>
                </div>

                <div className="tables-grid">
                  {zoneTables.map((table) => {
                    const modeColor =
                      table.bookingMode === 'online'
                        ? 'available'
                        : table.bookingMode === 'walkin'
                          ? 'reserved'
                          : 'overdue';
                    return (
                      <button
                        key={table._id}
                        type="button"
                        className={`table-card status-${modeColor} ${selectedTable?._id === table._id ? 'selected' : ''}`}
                        onClick={() => setSelectedTableId(table._id)}
                      >
                        <div className="table-card-head">
                          <span className="table-num">{table.tableNumber}</span>
                          <span className="badge badge-neutral">{table.shape}</span>
                        </div>
                        <div className="table-guest tabular">{table.seats} Seats</div>
                        <div className="table-sub">
                          {table.bookingMode === 'online'
                            ? 'Bookable Online'
                            : table.bookingMode === 'walkin'
                              ? 'Walk-in Only'
                              : 'Blocked'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>

        {/* RIGHT COLUMN: Table Configuration Inspector */}
        <aside className="panel inspector-aside" aria-label="Table Properties Inspector">
          <div className="panel-header">
            <h2 className="panel-title">Table Properties</h2>
            {selectedTable && <StatusBadge status={selectedTable.status} />}
          </div>

          {selectedTable ? (
            <form onSubmit={handleSaveTable} className="inspector-card">
              <div className="panel-header">
                <span className="brand-title">Table {selectedTable.tableNumber}</span>
                <span className="badge badge-neutral">{selectedTable.zone}</span>
              </div>

              <div className="form-grid-2">
                <div className="field-group">
                  <label className="field-label" htmlFor="tm-seats">Seats</label>
                  <input
                    id="tm-seats"
                    type="number"
                    min="1"
                    max="16"
                    className="input"
                    disabled={!isManager}
                    value={editForm.seats}
                    onChange={(e) => setEditForm({ ...editForm, seats: e.target.value })}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="tm-shape">Shape</label>
                  <select
                    id="tm-shape"
                    className="select"
                    disabled={!isManager}
                    value={editForm.shape}
                    onChange={(e) => setEditForm({ ...editForm, shape: e.target.value })}
                  >
                    <option value="booth">Booth</option>
                    <option value="round">Round</option>
                    <option value="rect">Rectangle</option>
                    <option value="stool">Counter Stool</option>
                  </select>
                </div>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="tm-server">Assigned Server</label>
                <input
                  id="tm-server"
                  className="input"
                  value={editForm.serverName}
                  onChange={(e) => setEditForm({ ...editForm, serverName: e.target.value })}
                />
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="tm-mode">Availability Mode</label>
                <select
                  id="tm-mode"
                  className="select"
                  disabled={!isManager}
                  value={editForm.bookingMode}
                  onChange={(e) => setEditForm({ ...editForm, bookingMode: e.target.value })}
                >
                  <option value="online">Bookable Online</option>
                  <option value="walkin">Walk-in Only</option>
                  <option value="blocked">Blocked</option>
                </select>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="tm-notes">Table Notes</label>
                <input
                  id="tm-notes"
                  className="input"
                  value={editForm.notes}
                  onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                  placeholder="Window corner, heater nearby..."
                />
              </div>

              <button type="submit" className="btn btn-primary">
                Save Table Changes
              </button>

              {isManager && selectedTable.status !== 'seated' && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => handleDeleteTable(selectedTable)}
                >
                  <Trash2 size={14} />
                  Delete Table
                </button>
              )}
            </form>
          ) : (
            <div className="inspector-card">
              <p className="brand-subtitle">Select a table from the floor map to inspect or update its settings.</p>
            </div>
          )}
        </aside>
      </main>

      {/* Add Table Modal */}
      {showAddModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="panel-header">
              <h2 className="section-heading">Add Floor Table</h2>
              <button type="button" className="icon-btn" onClick={() => setShowAddModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleCreateTable} className="field-group">
              <div className="form-grid-2">
                <div className="field-group">
                  <label className="field-label" htmlFor="nt-num">Table Code</label>
                  <input
                    id="nt-num"
                    className="input"
                    required
                    placeholder="e.g. T7"
                    value={newTable.tableNumber}
                    onChange={(e) => setNewTable({ ...newTable, tableNumber: e.target.value })}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="nt-zone">Zone</label>
                  <select
                    id="nt-zone"
                    className="select"
                    value={newTable.zone}
                    onChange={(e) => setNewTable({ ...newTable, zone: e.target.value })}
                  >
                    <option value="main">Main Dining</option>
                    <option value="patio">Sunny Patio</option>
                    <option value="bar">Counter Bar</option>
                  </select>
                </div>
              </div>
              <div className="form-grid-2">
                <div className="field-group">
                  <label className="field-label" htmlFor="nt-seats">Seats</label>
                  <input
                    id="nt-seats"
                    type="number"
                    min="1"
                    max="16"
                    className="input"
                    value={newTable.seats}
                    onChange={(e) => setNewTable({ ...newTable, seats: Number(e.target.value) })}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="nt-shape">Shape</label>
                  <select
                    id="nt-shape"
                    className="select"
                    value={newTable.shape}
                    onChange={(e) => setNewTable({ ...newTable, shape: e.target.value })}
                  >
                    <option value="rect">Rectangle</option>
                    <option value="round">Round</option>
                    <option value="booth">Booth</option>
                    <option value="stool">Stool</option>
                  </select>
                </div>
              </div>
              <div className="action-grid">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Table</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Merge Tables Modal */}
      {showMergeModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="panel-header">
              <h2 className="section-heading">Merge Adjacent Tables</h2>
              <button type="button" className="icon-btn" onClick={() => setShowMergeModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleMergeTables} className="field-group">
              <div className="field-group">
                <label className="field-label" htmlFor="m-primary">Primary Table</label>
                <select
                  id="m-primary"
                  className="select"
                  required
                  value={mergePair.primaryTableId}
                  onChange={(e) => setMergePair({ ...mergePair, primaryTableId: e.target.value })}
                >
                  <option value="">Select primary table...</option>
                  {tables.filter((t) => t.status !== 'seated').map((t) => (
                    <option key={t._id} value={t._id}>{t.tableNumber} ({t.seats} seats · {t.zone})</option>
                  ))}
                </select>
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="m-secondary">Combine With</label>
                <select
                  id="m-secondary"
                  className="select"
                  required
                  value={mergePair.secondaryTableId}
                  onChange={(e) => setMergePair({ ...mergePair, secondaryTableId: e.target.value })}
                >
                  <option value="">Select adjacent table...</option>
                  {tables.filter((t) => t.status !== 'seated' && t._id !== mergePair.primaryTableId).map((t) => (
                    <option key={t._id} value={t._id}>{t.tableNumber} ({t.seats} seats · {t.zone})</option>
                  ))}
                </select>
              </div>
              <div className="action-grid">
                <button type="button" className="btn btn-secondary" onClick={() => setShowMergeModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Merge Tables</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
