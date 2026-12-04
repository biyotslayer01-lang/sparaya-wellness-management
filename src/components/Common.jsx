import React, { useState, useEffect } from 'react';
import {
  AlertTriangle, ArrowUpRight, CheckCircle2, ChevronRight, ClipboardList,
  LayoutDashboard, CalendarDays, Users, Sparkles, Boxes, Wallet,
  FileBarChart2, UserCog, Plus, X, Camera, Upload, RotateCcw, Image as ImageIcon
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
  { id: 'services', label: 'Services & prices', icon: Sparkles, roles: ['owner', 'admin', 'receptionist'] },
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

export const SAMPLE_PHOTO_PRESETS = [
  { label: 'Signature Massage', url: '/samples/massage-signature.jpg' },
  { label: 'Wellness Sanctuary', url: '/samples/massage-spa-wellness.jpg' },
  { label: 'Japanese Headspa', url: '/samples/headspa-scalp.jpg' },
  { label: 'Facial Glow', url: '/samples/massage-facial-glow.jpg' },
  { label: 'Back Relief', url: '/samples/massage-back.jpg' },
  { label: 'Hot Stone', url: '/samples/massage-hotstone.jpg' },
  { label: 'Reflexology & Foot', url: '/samples/massage-footspa.jpg' },
  { label: 'Manicure', url: '/samples/massage-manicure.jpg' },
  { label: 'Pedicure', url: '/samples/massage-pedicure.jpg' },
  { label: 'Lash Extensions', url: '/samples/lash-extensions.jpg' },
  { label: 'Waxing', url: '/samples/waxing-body.jpg' },
  { label: 'Body Scrub', url: '/samples/massage-scrub.jpg' },
  { label: 'SPARAYA Logo', url: '/sparaya-logo.jpg' }
];

export function compressImageFile(file, maxDim = 960, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) {
      reject(new Error('Please select a valid image file (PNG, JPG, or WebP).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file could not be decoded as an image.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const targetW = Math.max(1, Math.round((img.width || 1) * scale));
        const targetH = Math.max(1, Math.round((img.height || 1) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Image processing is unavailable in this browser.'));
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const output = canvas.toDataURL('image/jpeg', quality);
        resolve(output);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function PhotoPickerField({
  label = 'Photo',
  value = '',
  defaultPreview = '/samples/massage-signature.jpg',
  onChange,
  hint = '',
  circular = false,
  showPresets = true,
  notify
}) {
  const [showGallery, setShowGallery] = useState(false);
  const [processing, setProcessing] = useState(false);
  const activeSrc = value || defaultPreview;

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setProcessing(true);
    try {
      const compressed = await compressImageFile(file, circular ? 600 : 960, 0.82);
      onChange(compressed);
    } catch (err) {
      if (notify) notify(err.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <span className="field-label" style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700 }}>
        {label}
      </span>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
          flexWrap: 'wrap',
          padding: '12px',
          borderRadius: '14px',
          border: '1.5px solid var(--border-color, #d8e5db)',
          background: 'var(--bg-card-alt, #f1f6f2)'
        }}
      >
        <div
          style={{
            width: circular ? '72px' : '110px',
            height: '72px',
            borderRadius: circular ? '50%' : '12px',
            overflow: 'hidden',
            border: '1.5px solid #c29d59',
            background: '#123225',
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          {activeSrc ? (
            <img src={activeSrc} alt={label} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
          ) : (
            <ImageIcon size={22} color="#e2c286" />
          )}
        </div>

        <div style={{ flex: 1, minWidth: '180px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 12px',
                borderRadius: '8px',
                background: 'linear-gradient(135deg, #234d38 0%, #2f6b4e 100%)',
                color: '#ffffff',
                border: '1px solid #c29d59',
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: processing ? 'wait' : 'pointer'
              }}
            >
              <Upload size={14} />
              <span>{processing ? 'Processing...' : 'Upload Photo'}</span>
              <input type="file" accept="image/*" onChange={handleFile} disabled={processing} style={{ display: 'none' }} />
            </label>

            {showPresets && (
              <button
                type="button"
                className="secondary-button"
                onClick={() => setShowGallery((old) => !old)}
                style={{ padding: '7px 11px', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
              >
                <Camera size={14} /> {showGallery ? 'Hide Presets' : 'Choose Preset'}
              </button>
            )}

            {value && (
              <button
                type="button"
                className="secondary-button"
                onClick={() => onChange('')}
                style={{ padding: '7px 11px', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
              >
                <RotateCcw size={13} /> Reset Default
              </button>
            )}
          </div>

          <input
            type="text"
            value={value.startsWith('data:image/') ? '' : value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={value.startsWith('data:image/') ? 'Custom uploaded image ready (click Reset to clear)' : 'Or paste image URL (https://...) or /samples/...'}
            style={{
              width: '100%',
              padding: '7px 10px',
              borderRadius: '8px',
              border: '1px solid var(--border-color, #d8e5db)',
              background: 'var(--bg-card, #ffffff)',
              color: 'var(--text-primary)',
              fontSize: '0.8rem'
            }}
          />
        </div>
      </div>

      {showPresets && showGallery && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(84px, 1fr))',
            gap: '8px',
            padding: '10px',
            borderRadius: '12px',
            border: '1px solid var(--border-color, #d8e5db)',
            background: 'var(--bg-card, #ffffff)',
            maxHeight: '210px',
            overflowY: 'auto'
          }}
        >
          {SAMPLE_PHOTO_PRESETS.map((preset) => (
            <button
              key={preset.url}
              type="button"
              onClick={() => {
                onChange(preset.url);
                setShowGallery(false);
              }}
              style={{
                padding: '4px',
                borderRadius: '10px',
                border: value === preset.url ? '2px solid #c29d59' : '1px solid var(--border-color, #d8e5db)',
                background: 'var(--bg-card-alt, #f1f6f2)',
                cursor: 'pointer',
                textAlign: 'center'
              }}
            >
              <img src={preset.url} alt={preset.label} style={{ width: '100%', height: '48px', objectFit: 'cover', borderRadius: '6px', display: 'block', marginBottom: '4px' }} />
              <span style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-primary)', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {preset.label}
              </span>
            </button>
          ))}
        </div>
      )}

      {hint && <span className="field-hint">{hint}</span>}
    </div>
  );
}
