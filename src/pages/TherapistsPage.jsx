import React, { useState } from 'react';
import { UserRound, UserRoundPlus, Pencil, ChevronRight, UserX, UserCheck, Clock3, Camera } from 'lucide-react';
import { PageHeading, EmptyState, LoadingLine, InlineError, Modal, Field, SpaMassageIcon, PhotoPickerField, useApiData } from '../components/Common';
import { api } from '../api';

export function TherapistsPage({ user, refreshKey, onChanged, notify }) {
  const { data, loading, error } = useApiData('/api/therapists', refreshKey);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', role: 'Therapist', shift_schedule: '8:00 AM - 5:00 PM', phone: '', gender: 'female', photo_url: '' });
  const [saving, setSaving] = useState(false);
  const [togglingAttendance, setTogglingAttendance] = useState(null);
  const [photoTarget, setPhotoTarget] = useState(null);
  const [quickPhotoUrl, setQuickPhotoUrl] = useState('');
  const [savingPhoto, setSavingPhoto] = useState(false);

  const managers = ['owner', 'admin'].includes(user.role);
  const staff = ['owner', 'admin', 'receptionist'].includes(user.role);
  const therapists = data?.therapists || [];

  const open = (t = null) => {
    setEditing(t);
    setForm(
      t
        ? {
            name: t.name,
            role: t.role || 'Therapist',
            shift_schedule: t.shift_schedule || '',
            phone: t.phone || '',
            gender: t.gender || 'female',
            photo_url: t.photo_url || ''
          }
        : { name: '', role: 'Therapist', shift_schedule: '8:00 AM - 5:00 PM', phone: '', gender: 'female', photo_url: '' }
    );
    setShowModal(true);
  };

  const openQuickPhoto = (t) => {
    setPhotoTarget(t);
    setQuickPhotoUrl(t.photo_url || '');
  };

  const saveQuickPhoto = async (e) => {
    e.preventDefault();
    if (!photoTarget) return;
    setSavingPhoto(true);
    try {
      const res = await api(`/api/therapists/${photoTarget.id}/photo`, {
        method: 'PATCH',
        body: JSON.stringify({ photo_url: quickPhotoUrl })
      });
      notify(res.message || 'Staff photo updated.');
      setPhotoTarget(null);
      onChanged();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSavingPhoto(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    const cleanPhone = (form.phone || '').replace(/\D/g, '');
    if (cleanPhone && cleanPhone.length !== 11) {
      notify('Contact number must be exactly 11 digits (e.g. 09XXXXXXXXX).', 'error');
      return;
    }
    setSaving(true);
    try {
      await api(editing ? `/api/therapists/${editing.id}` : '/api/therapists', {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify({
          ...form,
          phone: cleanPhone,
          active: editing ? editing.active : true,
          is_absent: editing ? editing.is_absent : 0
        })
      });
      notify(editing ? 'Staff profile updated.' : 'Staff member added.');
      setShowModal(false);
      onChanged();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleAttendance = async (t) => {
    setTogglingAttendance(t.id);
    try {
      const res = await api(`/api/therapists/${t.id}/attendance`, {
        method: 'PATCH',
        body: JSON.stringify({ is_absent: !t.is_absent })
      });
      notify(res.message);
      onChanged();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setTogglingAttendance(null);
    }
  };

  const toggleActive = async (t) => {
    try {
      await api(`/api/therapists/${t.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: t.name,
          role: t.role || 'Therapist',
          shift_schedule: t.shift_schedule || '',
          phone: t.phone,
          gender: t.gender,
          active: !t.active,
          is_absent: t.is_absent
        })
      });
      notify(`Staff member ${t.active ? 'deactivated' : 'activated'}.`);
      onChanged();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const renderTherapistCard = (t, i) => (
    <div
      className={`therapist-card ${!t.active ? 'inactive-card' : ''} ${t.is_absent ? 'absent-therapist-card' : ''}`}
      key={t.id}
      style={{
        border: t.is_absent ? '1.5px solid #c29d59' : '1.5px solid var(--border-color, #d8e5db)',
        position: 'relative',
        background: 'var(--bg-card, #ffffff)'
      }}
    >
      <div className="therapist-card-top">
        <div
          className={`therapist-avatar avatar-tone-${i % 5}`}
          style={{
            background: 'rgba(47, 107, 78, 0.14)',
            color: 'var(--brand-primary, #234d38)',
            overflow: 'hidden',
            border: t.photo_url ? '1.5px solid #c29d59' : undefined
          }}
        >
          {t.photo_url ? (
            <img src={t.photo_url} alt={t.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
          ) : (
            <UserRound size={24} />
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          {Boolean(t.is_absent) ? (
            <span
              style={{
                background: '#b45309',
                color: '#ffffff',
                fontSize: '0.72rem',
                fontWeight: 800,
                padding: '3px 8px',
                borderRadius: '6px',
                letterSpacing: '0.04em'
              }}
            >
              ABSENT
            </span>
          ) : (
            <span
              style={{
                background: '#2e7d32',
                color: '#ffffff',
                fontSize: '0.72rem',
                fontWeight: 800,
                padding: '3px 8px',
                borderRadius: '6px',
                letterSpacing: '0.04em'
              }}
            >
              PRESENT
            </span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginLeft: 'auto' }}>
          {staff && (
            <button type="button" className="icon-button therapist-more" onClick={() => openQuickPhoto(t)} title="Change photo">
              <Camera size={15} />
            </button>
          )}
          {managers && (
            <button type="button" className="icon-button therapist-more" onClick={() => open(t)} title="Edit profile">
              <Pencil size={15} />
            </button>
          )}
        </div>
      </div>

      <div style={{ marginTop: '10px', marginBottom: '4px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
        <h3 style={{ fontSize: '1.12rem', fontWeight: 800, margin: 0 }}>{t.name}</h3>
        <span
          style={{
            fontSize: '0.72rem',
            fontWeight: 800,
            padding: '3px 9px',
            borderRadius: '14px',
            background: 'rgba(194, 157, 89, 0.16)',
            color: '#9c732b',
            border: '1px solid rgba(194, 157, 89, 0.35)',
            textTransform: 'uppercase',
            letterSpacing: '0.04em'
          }}
        >
          {t.role || 'Therapist'}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem', color: 'var(--brand-secondary, #2f6b4e)', fontWeight: 700, marginBottom: '4px' }}>
        <Clock3 size={14} />
        <span>{t.shift_schedule || 'Flexible Shift'}</span>
      </div>

      <p style={{ fontSize: '0.82rem', color: 'var(--text-muted, #5e7a6a)', marginBottom: '12px' }}>
        {t.phone || 'Branch roster'}
      </p>

      {/* QUICK ATTENDANCE BUTTON */}
      {staff && (
        <div style={{ marginBottom: '12px' }}>
          <button
            type="button"
            onClick={() => toggleAttendance(t)}
            disabled={togglingAttendance === t.id}
            style={{
              width: '100%',
              padding: '8px 10px',
              borderRadius: '8px',
              border: t.is_absent ? '1.5px solid #2e7d32' : '1.5px solid #c29d59',
              background: t.is_absent ? 'rgba(46, 125, 50, 0.12)' : 'rgba(194, 157, 89, 0.14)',
              color: t.is_absent ? '#2e7d32' : '#9c732b',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              transition: 'all 0.2s ease'
            }}
          >
            {t.is_absent ? <UserCheck size={16} /> : <UserX size={16} />}
            {t.is_absent ? 'Mark as PRESENT' : 'Mark as ABSENT'}
          </button>
        </div>
      )}

      <div className="therapist-card-bottom" style={{ borderTop: '1px solid var(--border-color, #d8e5db)', paddingTop: '10px' }}>
        <div>
          <strong>{t.active_appointments || 0}</strong>
          <span>Open appointments</span>
        </div>
        {managers && (
          <button className="text-button" onClick={() => toggleActive(t)}>
            {t.active ? 'Deactivate' : 'Activate'} <ChevronRight size={14} />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <PageHeading
        title="Therapist & staff roster"
        description="Manage your SPARAYA care team, shift schedules, and live attendance (ABSENT/PRESENT)."
        action={managers ? () => open() : null}
        actionLabel="Add staff member"
        actionIcon={UserRoundPlus}
      />

      {loading ? (
        <LoadingLine />
      ) : therapists.length > 0 ? (
        <div style={{ marginBottom: '32px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--brand-primary, #234d38)', letterSpacing: '0.02em', margin: 0 }}>
              SPARAYA Care Team ({therapists.length})
            </h2>
          </div>
          <div className="therapist-grid">
            {therapists.map((t, i) => renderTherapistCard(t, i))}
          </div>
        </div>
      ) : null}

      {error && <InlineError message={error} />}
      {!loading && !therapists.length && (
        <EmptyState icon={SpaMassageIcon} title="No therapist profiles" description="Add the therapists and specialists assigned to this branch." />
      )}

      {showModal && (
        <Modal title={editing ? 'Edit staff profile' : 'Add staff member'} subtitle="Update the specialist name, role, and shift schedule." onClose={() => setShowModal(false)}>
          <form onSubmit={save} className="modal-form">
            <Field label="Name" required value={form.name} onChange={(v) => setForm({ ...form, name: v })} placeholder="e.g. MISS JANE" />
            <div className="form-grid two">
              <Field
                label="Role"
                type="select"
                required
                value={form.role}
                onChange={(v) => setForm({ ...form, role: v })}
                options={[
                  { value: 'Head Therapist', label: 'Head Therapist' },
                  { value: 'Therapist', label: 'Therapist' },
                  { value: 'Therapist / Nail Tech', label: 'Therapist / Nail Tech' },
                  { value: 'Head Nail Tech', label: 'Head Nail Tech' },
                  { value: 'Hair Stylist', label: 'Hair Stylist' }
                ]}
              />
              <Field
                label="Shift schedule"
                value={form.shift_schedule}
                onChange={(v) => setForm({ ...form, shift_schedule: v })}
                placeholder="e.g. 8:00 AM - 5:00 PM"
              />
            </div>
            <Field label="Contact number (11 digits)" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} placeholder="09XXXXXXXXX" />
            <PhotoPickerField
              label="Staff Portrait Photo (Optional)"
              value={form.photo_url}
              defaultPreview=""
              circular
              showPresets={false}
              onChange={(url) => setForm({ ...form, photo_url: url })}
              hint="Displayed on the Care Team roster and public About section."
              notify={notify}
            />
            <div className="modal-actions">
              <button type="button" className="secondary-button" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="primary-button" disabled={saving}>{saving ? 'Saving...' : editing ? 'Save changes' : 'Add staff'}</button>
            </div>
          </form>
        </Modal>
      )}

      {photoTarget && (
        <Modal title="Update staff photo" subtitle={photoTarget.name} onClose={() => setPhotoTarget(null)}>
          <form onSubmit={saveQuickPhoto} className="modal-form">
            <PhotoPickerField
              label="Staff Portrait"
              value={quickPhotoUrl}
              defaultPreview=""
              circular
              showPresets={false}
              onChange={setQuickPhotoUrl}
              hint="Shown on the roster and SPARAYA About Care Team section."
              notify={notify}
            />
            <div className="modal-actions">
              <button type="button" className="secondary-button" onClick={() => setPhotoTarget(null)}>Cancel</button>
              <button className="primary-button" disabled={savingPhoto}>{savingPhoto ? 'Saving...' : 'Save photo'}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
