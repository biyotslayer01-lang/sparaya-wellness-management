import React, { useState, useEffect } from 'react';
import {
  AlertTriangle, ArrowUpRight, CheckCircle2, ChevronRight, ClipboardList,
  LayoutDashboard, CalendarDays, Users, Sparkles, Boxes, Wallet,
  FileBarChart2, UserCog, Plus, X
} from 'lucide-react';
import { api, titleCase } from '../api';

export function SpaMassageIcon({ size = 18, strokeWidth = 1.9, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12.2 3.2c1.2-.1 2.1.8 2.1 2.1 0 1.4-.9 2.6-2 2.8-1.1.1-2-.7-2-2 0-1.4.8-2.8 1.9-2.9Z" />
      <path d="M9.6 8.6C7.4 9.5 5.9 11.7 5 14.8" />
      <path d="M11.6 9c1.2 1.7 2 3.6 2.5 5.6" />
      <path d="M9.7 10.8c.7 1.4 1.6 2.8 2.6 4.1" />
      <path d="M15.8 16.4c.5-1.4 1.9-2.1 3-1.6 1 .5 1.4 1.8.8 3" />
      <path d="M3.5 17.4c2.1.9 4.2.8 6.4-.5 1.8-1 3.3-.9 4.9.3 1.4 1.1 3 2.1 5.7 2.5H4" />
    </svg>
  );
}

export const ROLE_LABELS = {
  owner: 'Business Owner',
  admin: 'Administrator',
  receptionist: 'Receptionist',
  therapist: 'Massage Therapist'
};

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard, roles: ['owner', 'admin', 'receptionist', 'therapist'] },
  { id: 'appointments', label: 'Appointments', icon: CalendarDays, roles: ['owner', 'admin', 'receptionist', 'therapist'] },
  { id: 'customers', label: 'Customers', icon: Users, roles: ['owner', 'admin', 'receptionist'] },
  { id: 'therapists', label: 'Therapists & Staff', icon: SpaMassageIcon, roles: ['owner', 'admin', 'receptionist'] },
  { id: 'services', label: 'Services & prices', icon: Sparkles, roles: ['owner', 'admin'] },
  { id: 'inventory', label: 'Inventory', icon: Boxes, roles: ['owner', 'admin', 'receptionist'] },
  { id: 'transactions', label: 'Transactions', icon: Wallet, roles: ['owner', 'admin', 'receptionist'] },
  { id: 'reports', label: 'Sales reports', icon: FileBarChart2, roles: ['owner', 'admin'] },
  { id: 'users', label: 'User accounts', icon: UserCog, roles: ['owner', 'admin'] }
];

export const PAGE_TITLES = {
  dashboard: ['Good day', 'Here is what is happening at your branch today.'],
  appointments: ['Appointments', 'Manage reservations, walk-ins, and therapist schedules.'],
  customers: ['Customer directory', 'Keep customer details organized and easy to retrieve.'],
  therapists: ['Therapist & staff roster', 'Manage roles, shift schedules, and live attendance (ABSENT/PRESENT).'],
  services: ['Services & pricing', 'Maintain the services offered by your branch.'],
  inventory: ['Inventory control', 'Track SPAraya supplies, stock levels, replenishment alerts, and Excel exports.'],
  transactions: ['Transactions', 'Record customer payments and review transaction history.'],
  reports: ['Sales reports', 'Review recorded sales and therapist workload summaries.'],
  users: ['User accounts', 'Control access based on each team member’s responsibilities.']
};

export function getPageFromHash() {
  const hash = window.location.hash.replace(/^#\/?/, '');
  return NAV_ITEMS.some((item) => item.id === hash) ? hash : 'dashboard';
}

export function useApiData(path, refreshKey) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setLoading(true);
    api(path)
      .then((result) => { if (active) { setData(result); setError(''); } })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [path, refreshKey]);
  return { data, loading, error };
}

export function Field({
  label,
  value,
  onChange,
  type = 'text',
  placeholder = '',
  required = false,
  options = [],
  min,
  maxLength,
  disabled = false,
  hint = ''
}) {
  const isPhone = type === 'tel' || /mobile|phone|contact/i.test(label);

  const handleInputChange = (e) => {
    let val = e.target.value;
    if (isPhone) {
      // Strictly allow only numbers (digits 0-9), max 11 numbers (e.g. 09XXXXXXXXX)
      val = val.replace(/\D/g, '').slice(0, 11);
    }
    onChange(val);
  };

  return (
    <label className="field-wrap">
      <span className="field-label">{label}{required && <i> *</i>}</span>
      {type === 'select' ? (
        <select value={value ?? ''} onChange={(e) => onChange(e.target.value)} required={required} disabled={disabled}>
          <option value="">{placeholder || 'Select an option'}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      ) : type === 'textarea' ? (
        <textarea value={value ?? ''} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} rows={3} disabled={disabled} />
      ) : (
        <input
          type={isPhone ? 'tel' : type}
          value={value ?? ''}
          onChange={handleInputChange}
          placeholder={isPhone && !placeholder ? '09XXXXXXXXX' : placeholder}
          required={required}
          min={min}
          maxLength={isPhone ? 11 : maxLength}
          inputMode={isPhone ? 'numeric' : undefined}
          pattern={isPhone ? '[0-9]{11}' : undefined}
          disabled={disabled}
        />
      )}
      {hint ? (
        <small className="field-hint">{hint}</small>
      ) : isPhone && value && value.length > 0 && value.length < 11 ? (
        <small className="field-hint" style={{ color: '#b95138' }}>
          {11 - value.length} more digit{11 - value.length > 1 ? 's' : ''} needed (11 numbers required)
        </small>
      ) : null}
    </label>
  );
}

export function Modal({ title, subtitle, onClose, children, wide = false }) {
  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`modal-card ${wide ? 'modal-wide' : ''}`}>
        <div className="modal-head">
          <div>
            <h3>{title}</h3>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button className="icon-button" onClick={onClose}><X size={19} /></button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function Toast({ toast, onClose }) {
  return (
    <div className={`toast ${toast.type === 'error' ? 'toast-error' : ''}`}>
      <span className="toast-icon">{toast.type === 'error' ? <AlertTriangle size={17} /> : <CheckCircle2 size={17} />}</span>
      <span>{toast.message}</span>
      <button onClick={onClose}><X size={15} /></button>
    </div>
  );
}

export function PageHeading({
  kicker = 'BRANCH OPERATIONS',
  title,
  description,
  action,
  actionLabel,
  actionIcon: ActionIcon = Plus,
  secondaryAction,
  secondaryActionLabel,
  secondaryActionIcon: SecondaryActionIcon = Plus
}) {
  return (
    <div className="page-heading">
      <div>
        <div className="section-kicker">{kicker}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        {secondaryAction && (
          <button
            type="button"
            className="secondary-button heading-action"
            onClick={secondaryAction}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <SecondaryActionIcon size={17} /> {secondaryActionLabel}
          </button>
        )}
        {action && (
          <button className="primary-button heading-action" onClick={action}>
            <ActionIcon size={17} /> {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}

export function StatCard({ label, value, detail, icon: Icon, tone = 'green', trend }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${tone}`}><Icon size={19} /></div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-detail">{trend && <span className="stat-trend"><ArrowUpRight size={13} /></span>}{detail}</div>
    </div>
  );
}

export function StatusPill({ status }) {
  const text = titleCase(status || 'pending');
  return <span className={`status-pill status-${String(status || 'pending').toLowerCase()}`}><i />{text}</span>;
}

export function EmptyState({ icon: Icon = ClipboardList, title, description }) {
  return (
    <div className="empty-state">
      <div className="empty-icon"><Icon size={23} /></div>
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  );
}

export function LoadingLine() {
  return <div className="loading-line"><span /><span /><span /></div>;
}

export function InlineError({ message }) {
  return <div className="inline-error"><AlertTriangle size={16} />{message}</div>;
}

export function ReceiptIcon() {
  return <ClipboardList size={19} />;
}

export function MapPinIcon() {
  return <span className="map-pin-icon">⌖</span>;
}
