import React, { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import {
  Package, AlertTriangle, Boxes, Search, History, ArrowDownRight,
  ArrowUpRight, Pencil, ShieldCheck, Plus, CheckCircle2, FileSpreadsheet, Clock3
} from 'lucide-react';
import { PageHeading, StatCard, EmptyState, LoadingLine, InlineError, Modal, Field, useApiData } from '../components/Common';
import { api, money, titleCase } from '../api';

export function InventoryPage({ user, refreshKey, onChanged, notify }) {
  const { data, loading, error } = useApiData('/api/inventory', refreshKey);
  const [showItem, setShowItem] = useState(false);
  const [showMovement, setShowMovement] = useState(null);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [form, setForm] = useState({
    name: '',
    category: 'Massage',
    sku: '',
    unit: 'pcs',
    quantity: '0',
    minimum_quantity: '0',
    status_alert: 'SAFE',
    unit_price: '0',
    delivery_date: '',
    encoded_by: ''
  });
  const [movement, setMovement] = useState({ movement_type: 'stock-in', quantity: '1', note: '' });
  const [historyItem, setHistoryItem] = useState(null);
  const [historyRows, setHistoryRows] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const allItems = data?.items || [];

  const categories = useMemo(() => {
    const set = new Set(allItems.map((i) => i.category || 'General'));
    return ['ALL', ...Array.from(set).sort()];
  }, [allItems]);

  const items = allItems.filter((item) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      (item.sku || '').toLowerCase().includes(q) ||
      (item.category || '').toLowerCase().includes(q);
    const matchesCategory = categoryFilter === 'ALL' || (item.category || 'General') === categoryFilter;
    const isLow = item.minimum_quantity > 0 && item.quantity <= item.minimum_quantity;
    const isOrdered = String(item.status_alert || '').toUpperCase() === 'ORDERED';
    const matchesStatus =
      filter === 'all' ||
      (filter === 'ordered' && isOrdered) ||
      (filter === 'low' && isLow) ||
      (filter === 'safe' && !isOrdered && !isLow);
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const managers = ['owner', 'admin'].includes(user.role);

  const openItem = (item = null) => {
    setEditing(item);
    setForm(
      item
        ? {
            name: item.name,
            category: item.category || 'General',
            sku: item.sku || '',
            unit: item.unit || 'pcs',
            quantity: String(item.quantity ?? 0),
            minimum_quantity: String(item.minimum_quantity ?? 0),
            status_alert: item.status_alert || 'SAFE',
            unit_price: String(item.unit_price ?? 0),
            delivery_date: item.delivery_date || '',
            encoded_by: item.encoded_by || ''
          }
        : {
            name: '',
            category: 'Massage',
            sku: '',
            unit: 'pcs',
            quantity: '0',
            minimum_quantity: '0',
            status_alert: 'SAFE',
            unit_price: '0',
            delivery_date: '',
            encoded_by: ''
          }
    );
    setShowItem(true);
  };

  const saveItem = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api(editing ? `/api/inventory/${editing.id}` : '/api/inventory', {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify({
          ...form,
          quantity: Number(form.quantity || 0),
          minimum_quantity: Number(form.minimum_quantity || 0),
          unit_price: Number(form.unit_price || 0)
        })
      });
      notify(editing ? 'Inventory item updated.' : 'Inventory item added.');
      setShowItem(false);
      onChanged();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const saveMovement = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api(`/api/inventory/${showMovement.id}/movements`, {
        method: 'POST',
        body: JSON.stringify({ ...movement, quantity: Number(movement.quantity) })
      });
      notify('Stock movement recorded.');
      setShowMovement(null);
      onChanged();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const openHistory = async (item) => {
    setHistoryItem(item);
    setHistoryRows([]);
    setHistoryLoading(true);
    try {
      const result = await api(`/api/inventory/${item.id}/movements`);
      setHistoryRows(result.movements || []);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setHistoryLoading(false);
    }
  };

  const exportExcel = () => {
    if (!items.length) {
      notify('No inventory rows to export.', 'error');
      return;
    }
    const rows = items.map((item) => ({
      'SKU / ID': item.sku || '',
      'Product Name': item.name,
      'Category': item.category || 'General',
      'Current Stock': Number(item.quantity || 0),
      'Unit': item.unit || 'pcs',
      'Min Level': Number(item.minimum_quantity || 0),
      'Status Alert': item.status_alert || 'SAFE',
      'Price (PHP)': Number(item.unit_price || 0),
      'Delivery Date': item.delivery_date || '',
      'Encoded By': item.encoded_by || ''
    }));
    const worksheet = XLSX.utils.json_to_sheet(rows);
    worksheet['!cols'] = [
      { wch: 12 },
      { wch: 30 },
      { wch: 18 },
      { wch: 14 },
      { wch: 10 },
      { wch: 12 },
      { wch: 14 },
      { wch: 14 },
      { wch: 16 },
      { wch: 18 }
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'SPARAYA Inventory');
    XLSX.writeFile(workbook, 'SPARAYA-Inventory-List.xlsx');
    notify('Excel file (SPARAYA-Inventory-List.xlsx) downloaded.');
  };

  const orderedCount = allItems.filter((i) => String(i.status_alert || '').toUpperCase() === 'ORDERED').length;
  const lowCount = allItems.filter((i) => i.minimum_quantity > 0 && i.quantity <= i.minimum_quantity).length;

  return (
    <>
      <PageHeading
        title="Inventory control"
        description="Monitor SPAraya product stocks, minimum thresholds, ordered supplies, and export to Excel."
        secondaryAction={exportExcel}
        secondaryActionLabel="Export Excel (.xlsx)"
        secondaryActionIcon={FileSpreadsheet}
        action={managers ? () => openItem() : null}
        actionLabel="Add inventory item"
        actionIcon={Plus}
      />
      <div className="stats-grid compact-stats">
        <StatCard label="Active items" value={loading ? '—' : allItems.length} detail="SPARAYA supplies & products" icon={Package} tone="green" />
        <StatCard label="Low-stock alerts" value={loading ? '—' : lowCount} detail="At or below min level" icon={AlertTriangle} tone="rose" />
        <StatCard label="Ordered items" value={loading ? '—' : orderedCount} detail="Pending replenishment" icon={Clock3} tone="gold" />
        <StatCard label="Categories" value={loading ? '—' : Math.max(0, categories.length - 1)} detail="Grouped supply sections" icon={Boxes} tone="blue" />
      </div>
      <section className="panel table-panel">
        <div className="table-toolbar" style={{ flexWrap: 'wrap', gap: '12px' }}>
          <div className="filter-tabs">
            <button className={filter === 'all' ? 'selected' : ''} onClick={() => setFilter('all')}>All ({allItems.length})</button>
            <button className={filter === 'safe' ? 'selected' : ''} onClick={() => setFilter('safe')}>Safe</button>
            <button className={filter === 'ordered' ? 'selected' : ''} onClick={() => setFilter('ordered')}>Ordered ({orderedCount})</button>
            <button className={filter === 'low' ? 'selected' : ''} onClick={() => setFilter('low')}>Low stock ({lowCount})</button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <select
              className="table-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              style={{ maxWidth: '200px', height: '38px' }}
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat === 'ALL' ? 'All Categories' : cat}</option>
              ))}
            </select>
            <div className="toolbar-search">
              <Search size={16} />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search SKU, item, category" />
            </div>
          </div>
        </div>
        {error && <InlineError message={error} />}
        {loading ? (
          <LoadingLine />
        ) : items.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>SKU / ID</th>
                  <th>PRODUCT NAME</th>
                  <th>CATEGORY</th>
                  <th>CURRENT STOCK</th>
                  <th>MIN LEVEL</th>
                  <th>STATUS ALERT</th>
                  <th>UNIT PRICE</th>
                  <th>ACTION</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const isOrdered = String(item.status_alert || '').toUpperCase() === 'ORDERED';
                  const isLow = item.minimum_quantity > 0 && item.quantity <= item.minimum_quantity;
                  return (
                    <tr key={item.id}>
                      <td><strong className="cell-primary" style={{ fontFamily: 'monospace' }}>{item.sku || '—'}</strong></td>
                      <td>
                        <div className="cell-primary">{item.name}</div>
                        {(item.delivery_date || item.encoded_by) && (
                          <div className="cell-muted">
                            {[item.delivery_date, item.encoded_by].filter(Boolean).join(' · ')}
                          </div>
                        )}
                      </td>
                      <td><span className="cell-badge" style={{ padding: '3px 9px', borderRadius: '8px', fontSize: '0.78rem', fontWeight: 700, background: 'var(--chip-bg, #eaf3ed)', color: 'var(--chip-color, #1e4d35)' }}>{item.category || 'General'}</span></td>
                      <td><strong className="stock-number">{Number(item.quantity).toLocaleString()} <small>{item.unit}</small></strong></td>
                      <td>{Number(item.minimum_quantity).toLocaleString()} {item.unit}</td>
                      <td>
                        {isOrdered ? (
                          <span className="status-pill status-pending"><i /> ORDERED</span>
                        ) : isLow ? (
                          <span className="low-stock-pill"><AlertTriangle size={13} /> LOW STOCK</span>
                        ) : (
                          <span className="in-stock-pill"><CheckCircle2 size={13} /> SAFE</span>
                        )}
                      </td>
                      <td><span className="cell-primary">{Number(item.unit_price) > 0 ? money(item.unit_price) : '—'}</span></td>
                      <td>
                        <div className="action-row">
                          <button className="mini-action" onClick={() => openHistory(item)} title="View stock history">
                            <History size={15} />
                          </button>
                          {managers && (
                            <>
                              <button
                                className="mini-action confirm"
                                onClick={() => { setMovement({ movement_type: 'stock-in', quantity: '1', note: '' }); setShowMovement(item); }}
                                title="Stock in"
                              >
                                <ArrowDownRight size={15} />
                              </button>
                              <button
                                className="mini-action danger"
                                onClick={() => { setMovement({ movement_type: 'stock-out', quantity: '1', note: '' }); setShowMovement(item); }}
                                title="Stock out"
                              >
                                <ArrowUpRight size={15} />
                              </button>
                              <button className="mini-action" onClick={() => openItem(item)} title="Edit item">
                                <Pencil size={15} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={Package} title="No inventory items found" description="Try clearing filters or add a new supply item." />
        )}
      </section>
      <div className="inventory-footnote">
        <ShieldCheck size={16} /> Stock-out entries cannot exceed available quantity. Use Export Excel (.xlsx) to download the live workbook anytime.
      </div>

      {showItem && (
        <Modal title={editing ? 'Edit inventory item' : 'Add inventory item'} subtitle="Set product details, minimum stock level, and status alert." onClose={() => setShowItem(false)}>
          <form onSubmit={saveItem} className="modal-form">
            <Field label="Product name" required value={form.name} onChange={(v) => setForm({ ...form, name: v })} placeholder="e.g. Massage Oil 1 Gal" />
            <div className="form-grid two">
              <Field label="SKU / ID" value={form.sku} onChange={(v) => setForm({ ...form, sku: v })} placeholder="e.g. SPA-082" />
              <Field label="Category" value={form.category} onChange={(v) => setForm({ ...form, category: v })} placeholder="e.g. Massage, Facial, Nails" />
              <Field label="Unit" value={form.unit} onChange={(v) => setForm({ ...form, unit: v })} placeholder="pcs, gallons, bottle, pack" />
              <Field label="Minimum level" type="number" value={form.minimum_quantity} onChange={(v) => setForm({ ...form, minimum_quantity: v })} />
              <Field
                label="Status alert"
                type="select"
                value={form.status_alert}
                onChange={(v) => setForm({ ...form, status_alert: v })}
                options={[
                  { value: 'SAFE', label: 'SAFE' },
                  { value: 'ORDERED', label: 'ORDERED' },
                  { value: 'LOW STOCK', label: 'LOW STOCK' }
                ]}
              />
              <Field label="Unit price (PHP)" type="number" value={form.unit_price} onChange={(v) => setForm({ ...form, unit_price: v })} />
            </div>
            {!editing && (
              <Field label="Opening stock quantity" type="number" value={form.quantity} onChange={(v) => setForm({ ...form, quantity: v })} hint="Initial quantity will be logged as stock-in." />
            )}
            <div className="form-grid two">
              <Field label="Delivery date (optional)" value={form.delivery_date} onChange={(v) => setForm({ ...form, delivery_date: v })} placeholder="Leave blank if not needed" />
              <Field label="Encoded by (optional)" value={form.encoded_by} onChange={(v) => setForm({ ...form, encoded_by: v })} placeholder="Staff name" />
            </div>
            <div className="modal-actions">
              <button type="button" className="secondary-button" onClick={() => setShowItem(false)}>Cancel</button>
              <button className="primary-button" disabled={saving}>{saving ? 'Saving...' : editing ? 'Save changes' : 'Add item'}</button>
            </div>
          </form>
        </Modal>
      )}

      {historyItem && (
        <Modal title={`Stock movement history · ${historyItem.name}`} subtitle="Recorded stock-in and stock-out activity for this item." onClose={() => setHistoryItem(null)} wide>
          {historyLoading ? (
            <LoadingLine />
          ) : historyRows.length ? (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>TIMESTAMP</th>
                    <th>MOVEMENT</th>
                    <th>QUANTITY</th>
                    <th>NOTE</th>
                    <th>RECORDED BY</th>
                  </tr>
                </thead>
                <tbody>
                  {historyRows.map((row) => (
                    <tr key={row.id}>
                      <td>{new Date(row.created_at).toLocaleString('en-PH')}</td>
                      <td>
                        <span className={row.movement_type === 'stock-in' ? 'in-stock-pill' : 'low-stock-pill'}>
                          {titleCase(row.movement_type)}
                        </span>
                      </td>
                      <td>{row.quantity} {historyItem.unit}</td>
                      <td>{row.note || '—'}</td>
                      <td>{row.user_name || 'System'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon={History} title="No stock movements yet" description="Stock activity will be listed here after the first stock-in or stock-out entry." />
          )}
        </Modal>
      )}

      {showMovement && (
        <Modal title={movement.movement_type === 'stock-in' ? 'Record stock-in' : 'Record stock-out'} subtitle={`${showMovement.name} · Available: ${showMovement.quantity} ${showMovement.unit}`} onClose={() => setShowMovement(null)}>
          <form onSubmit={saveMovement} className="modal-form">
            <Field label="Movement type" type="select" value={movement.movement_type} onChange={(v) => setMovement({ ...movement, movement_type: v })} options={[{ value: 'stock-in', label: 'Stock-in · Add quantity' }, { value: 'stock-out', label: 'Stock-out · Deduct quantity' }]} />
            <Field label={`Quantity (${showMovement.unit})`} type="number" required value={movement.quantity} onChange={(v) => setMovement({ ...movement, quantity: v })} />
            <Field label="Note / reason" value={movement.note} onChange={(v) => setMovement({ ...movement, note: v })} placeholder="e.g. Weekly supply replenishment" />
            <div className="modal-actions">
              <button type="button" className="secondary-button" onClick={() => setShowMovement(null)}>Cancel</button>
              <button className="primary-button" disabled={saving}>{saving ? 'Saving...' : 'Record movement'}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
