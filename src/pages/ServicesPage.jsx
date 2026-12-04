import React, { useState } from 'react';
import { Plus, Pencil, ChevronRight, Sparkles, Camera, Image as ImageIcon } from 'lucide-react';
import { PageHeading, LoadingLine, InlineError, Modal, Field, PhotoPickerField, useApiData } from '../components/Common';
import { api, money } from '../api';

const SERVICE_IMAGES = {
  'back': '/samples/massage-back.jpg',
  'signature': '/samples/massage-signature.jpg',
  'tranquility': '/samples/massage-signature.jpg',
  'early bird': '/samples/massage-signature.jpg',
  'evening': '/samples/massage-spa-wellness.jpg',
  'package': '/samples/massage-spa-wellness.jpg',
  'sparaya': '/samples/massage-signature.jpg',
  'headspa': '/samples/headspa-scalp.jpg',
  'japanese': '/samples/headspa-scalp.jpg',
  'lash': '/samples/lash-extensions.jpg',
  'lashes': '/samples/lash-extensions.jpg',
  'wax': '/samples/waxing-body.jpg',
  'waxing': '/samples/waxing-body.jpg',
  'hot stone': '/samples/massage-hotstone.jpg',
  'stone': '/samples/massage-hotstone.jpg',
  'ventosa': '/samples/prod-compress.jpg',
  'scrub': '/samples/massage-scrub.jpg',
  'foot': '/samples/massage-footspa.jpg',
  'hand': '/samples/massage-footspa.jpg',
  'reflex': '/samples/massage-footspa.jpg',
  'ear candling': '/samples/massage-ear-candling.jpg',
  'candling': '/samples/massage-ear-candling.jpg',
  'facial': '/samples/massage-facial-glow.jpg',
  'warts': '/samples/massage-facial-glow.jpg',
  'radiance': '/samples/massage-facial-glow.jpg',
  'luminous': '/samples/massage-facial-glow.jpg',
  'manicure': '/samples/massage-manicure.jpg',
  'pedicure': '/samples/massage-pedicure.jpg',
  'gel': '/samples/massage-manicure.jpg',
  'iteracare': '/samples/prod-oil.jpg'
};

function getServiceImage(name = '') {
  const lower = name.toLowerCase();
  for (const [key, img] of Object.entries(SERVICE_IMAGES)) {
    if (lower.includes(key)) return img;
  }
  return '/samples/massage-signature.jpg';
}

export function ServicesPage({ user, refreshKey, onChanged, notify }) {
  const { data, loading, error } = useApiData('/api/services', refreshKey);
  const { data: mediaData } = useApiData('/api/public/media', refreshKey);

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', price: '0', duration_minutes: '60', image_url: '' });
  const [saving, setSaving] = useState(false);

  const [photoTarget, setPhotoTarget] = useState(null);
  const [quickPhotoUrl, setQuickPhotoUrl] = useState('');
  const [savingPhoto, setSavingPhoto] = useState(false);

  const [showMediaModal, setShowMediaModal] = useState(false);
  const [mediaForm, setMediaForm] = useState({ hero_image: '', brand_logo: '' });
  const [savingMedia, setSavingMedia] = useState(false);

  const managers = ['owner', 'admin'].includes(user?.role);
  const staff = ['owner', 'admin', 'receptionist'].includes(user?.role);
  const services = data?.services || [];
  const siteMedia = mediaData?.media || { hero_image: '', brand_logo: '' };

  const open = (s = null) => {
    setEditing(s);
    setForm(
      s
        ? { name: s.name, description: s.description || '', price: String(s.price), duration_minutes: String(s.duration_minutes), image_url: s.image_url || '' }
        : { name: '', description: '', price: '0', duration_minutes: '60', image_url: '' }
    );
    setShowModal(true);
  };

  const openQuickPhoto = (s) => {
    setPhotoTarget(s);
    setQuickPhotoUrl(s.image_url || '');
  };

  const openSiteMedia = () => {
    setMediaForm({
      hero_image: siteMedia.hero_image || '',
      brand_logo: siteMedia.brand_logo || ''
    });
    setShowMediaModal(true);
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api(editing ? `/api/services/${editing.id}` : '/api/services', {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          duration_minutes: Number(form.duration_minutes),
          active: editing ? editing.active : true
        })
      });
      notify(editing ? 'Service updated.' : 'Service added.');
      setShowModal(false);
      onChanged();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const saveQuickPhoto = async (e) => {
    e.preventDefault();
    if (!photoTarget) return;
    setSavingPhoto(true);
    try {
      const res = await api(`/api/services/${photoTarget.id}/photo`, {
        method: 'PATCH',
        body: JSON.stringify({ image_url: quickPhotoUrl })
      });
      notify(res.message || 'Treatment photo updated.');
      setPhotoTarget(null);
      onChanged();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSavingPhoto(false);
    }
  };

  const saveSiteMedia = async (e) => {
    e.preventDefault();
    setSavingMedia(true);
    try {
      await api('/api/media', {
        method: 'PUT',
        body: JSON.stringify(mediaForm)
      });
      notify('Website photos updated.');
      setShowMediaModal(false);
      onChanged();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSavingMedia(false);
    }
  };

  const toggle = async (s) => {
    try {
      await api(`/api/services/${s.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: s.name,
          description: s.description,
          price: s.price,
          duration_minutes: s.duration_minutes,
          image_url: s.image_url || '',
          active: !s.active
        })
      });
      notify(`Service ${s.active ? 'hidden' : 'activated'}.`);
      onChanged();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  return (
    <>
      <PageHeading
        title="Services & pricing"
        description={managers ? 'Maintain your service menu, prices, and website treatment photos.' : 'Update treatment card photos and front-page showcase images.'}
        action={managers ? () => open() : null}
        actionLabel="Add service"
        actionIcon={Plus}
        secondaryAction={staff ? openSiteMedia : null}
        secondaryActionLabel="Website photos"
        secondaryActionIcon={ImageIcon}
      />
      <div className="service-note">
        <div className="note-icon"><Sparkles size={17} /></div>
        <p>
          <strong>Live Photo Editing:</strong> Click the camera icon on any treatment card—or <strong>Website photos</strong> above—to change service photos, the Front Page welcome banner, or the SPARAYA logo anytime.
        </p>
      </div>
      {error && <InlineError message={error} />}
      <div className="service-grid">
        {loading ? (
          <LoadingLine />
        ) : (
          services.map((s) => (
            <div className={`service-card ${!s.active ? 'inactive-card' : ''}`} key={s.id} style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              <div style={{ position: 'relative', height: '140px', width: '100%', margin: '-16px -16px 14px -16px', overflow: 'hidden' }}>
                <img
                  src={s.image_url || getServiceImage(s.name)}
                  alt={s.name}
                  style={{ width: 'calc(100% + 32px)', height: '100%', objectFit: 'cover', display: 'block' }}
                />
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(17,39,28,0.85) 0%, rgba(17,39,28,0.1) 60%, transparent 100%)' }} />
                <span style={{ position: 'absolute', bottom: '10px', left: '12px', background: 'rgba(35,77,56,0.9)', color: '#fff', fontSize: '0.72rem', fontWeight: 800, padding: '3px 8px', borderRadius: '6px', letterSpacing: '0.04em' }}>
                  {s.active ? 'BRANCH SERVICE' : 'HIDDEN'}
                </span>
                <div style={{ position: 'absolute', top: '10px', right: '10px', display: 'flex', gap: '6px' }}>
                  {staff && (
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => openQuickPhoto(s)}
                      title="Change photo"
                      style={{ background: 'rgba(18, 50, 37, 0.85)', color: '#e2c286', border: '1px solid rgba(194, 157, 89, 0.65)', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      <Camera size={14} />
                    </button>
                  )}
                  {managers && (
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => open(s)}
                      title="Edit service details"
                      style={{ background: 'rgba(0,0,0,0.55)', color: '#fff', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none' }}
                    >
                      <Pencil size={14} />
                    </button>
                  )}
                </div>
              </div>
              <h3 style={{ marginTop: '4px' }}>{s.name}</h3>
              <p style={{ flex: 1 }}>{s.description}</p>
              <div className="service-card-foot" style={{ marginTop: 'auto' }}>
                <div>
                  <strong>{Number(s.price) > 0 ? money(s.price) : 'Set price'}</strong>
                  <span>{s.duration_minutes} min · {s.active ? 'Available' : 'Inactive'}</span>
                </div>
                {managers ? (
                  <button className="text-button" onClick={() => toggle(s)}>
                    {s.active ? 'Hide service' : 'Activate'} <ChevronRight size={14} />
                  </button>
                ) : (
                  <button className="text-button" onClick={() => openQuickPhoto(s)}>
                    Change photo <ChevronRight size={14} />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {showModal && managers && (
        <Modal title={editing ? 'Edit service' : 'Add service'} subtitle="Service price, duration, and card photo shown on the booking menu." onClose={() => setShowModal(false)}>
          <form onSubmit={save} className="modal-form">
            <Field label="Service name" required value={form.name} onChange={(v) => setForm({ ...form, name: v })} placeholder="e.g. Signature Massage" />
            <Field label="Description" type="textarea" value={form.description} onChange={(v) => setForm({ ...form, description: v })} placeholder="Short service description" />
            <div className="form-grid two">
              <Field label="Price (PHP)" type="number" required value={form.price} onChange={(v) => setForm({ ...form, price: v })} hint="Enter the actual branch price." />
              <Field label="Duration (minutes)" type="number" required value={form.duration_minutes} onChange={(v) => setForm({ ...form, duration_minutes: v })} />
            </div>
            <PhotoPickerField
              label="Treatment Photo"
              value={form.image_url}
              defaultPreview={getServiceImage(form.name)}
              onChange={(url) => setForm({ ...form, image_url: url })}
              hint="Upload from device or choose a preset photo to display on the booking page."
              notify={notify}
            />
            <div className="modal-actions">
              <button type="button" className="secondary-button" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="primary-button" disabled={saving}>{saving ? 'Saving...' : editing ? 'Save changes' : 'Add service'}</button>
            </div>
          </form>
        </Modal>
      )}

      {photoTarget && (
        <Modal title="Update treatment photo" subtitle={photoTarget.name} onClose={() => setPhotoTarget(null)}>
          <form onSubmit={saveQuickPhoto} className="modal-form">
            <PhotoPickerField
              label="Card Cover Image"
              value={quickPhotoUrl}
              defaultPreview={getServiceImage(photoTarget.name)}
              onChange={setQuickPhotoUrl}
              hint="Changes appear immediately on the public SPARAYA booking menu."
              notify={notify}
            />
            <div className="modal-actions">
              <button type="button" className="secondary-button" onClick={() => setPhotoTarget(null)}>Cancel</button>
              <button className="primary-button" disabled={savingPhoto}>{savingPhoto ? 'Saving...' : 'Save photo'}</button>
            </div>
          </form>
        </Modal>
      )}

      {showMediaModal && (
        <Modal title="Website Showcase Photos" subtitle="Customize the Front Page welcome photo and official SPARAYA logo." onClose={() => setShowMediaModal(false)}>
          <form onSubmit={saveSiteMedia} className="modal-form">
            <PhotoPickerField
              label="Front Page Hero Photo"
              value={mediaForm.hero_image}
              defaultPreview="/samples/massage-signature.jpg"
              onChange={(url) => setMediaForm((old) => ({ ...old, hero_image: url }))}
              hint="Main welcoming sanctuary image on the landing front page."
              notify={notify}
            />
            <PhotoPickerField
              label="Brand Logo"
              value={mediaForm.brand_logo}
              defaultPreview="/sparaya-logo.jpg"
              circular
              onChange={(url) => setMediaForm((old) => ({ ...old, brand_logo: url }))}
              hint="Shown on the navigation bar, About badge, and footer."
              notify={notify}
            />
            <div className="modal-actions">
              <button type="button" className="secondary-button" onClick={() => setShowMediaModal(false)}>Cancel</button>
              <button className="primary-button" disabled={savingMedia}>{savingMedia ? 'Saving...' : 'Save website photos'}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
