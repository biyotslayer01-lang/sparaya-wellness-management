import React, { useState } from 'react';
import {
  ArrowRight, Clock3, ShieldCheck, Check, Sparkles,
  Phone, MapPin, Heart, Award, Star,
  ChevronRight, Navigation, Users, Gem, Search, X, TrendingUp, Ticket
} from 'lucide-react';
import { Field, useApiData } from '../components/Common';
import { api, money, todayString } from '../api';
import { ThemeToggle } from '../context/ThemeContext';

const SERVICE_IMAGES = {
  // Headspa
  'headspa': '/samples/headspa-scalp.jpg',
  'japanese': '/samples/headspa-scalp.jpg',
  // Lashes
  'lash': '/samples/lash-extensions.jpg',
  'lashes': '/samples/lash-extensions.jpg',
  // Waxing
  'wax': '/samples/waxing-body.jpg',
  'waxing': '/samples/waxing-body.jpg',
  // Facials & Warts
  'facial': '/samples/massage-facial-glow.jpg',
  'warts': '/samples/massage-facial-glow.jpg',
  'radiance': '/samples/massage-facial-glow.jpg',
  'luminous': '/samples/massage-facial-glow.jpg',
  'peel': '/samples/massage-facial.jpg',
  // Signatures & Packages
  'tranquility': '/samples/massage-signature.jpg',
  'early bird': '/samples/massage-signature.jpg',
  'evening': '/samples/massage-spa-wellness.jpg',
  'package': '/samples/massage-spa-wellness.jpg',
  'sparaya': '/samples/massage-signature.jpg',
  // Massages
  'back': '/samples/massage-back.jpg',
  'head & neck': '/samples/massage-back.jpg',
  'hot stone': '/samples/massage-hotstone.jpg',
  'stone': '/samples/massage-hotstone.jpg',
  'ventosa': '/samples/prod-compress.jpg',
  'scrub': '/samples/massage-scrub.jpg',
  'sauna': '/samples/prod-compress.jpg',
  // Hands & Feet
  'reflexology': '/samples/massage-footspa.jpg',
  'foot': '/samples/massage-footspa.jpg',
  'hand': '/samples/massage-footspa.jpg',
  'manicure': '/samples/massage-manicure.jpg',
  'pedicure': '/samples/massage-pedicure.jpg',
  'nail': '/samples/massage-manicure.jpg',
  'gel': '/samples/massage-manicure.jpg',
  // Addons
  'ear candling': '/samples/massage-ear-candling.jpg',
  'iteracare': '/samples/prod-oil.jpg'
};

function getServiceImage(name = '') {
  const lower = name.toLowerCase();
  for (const [key, img] of Object.entries(SERVICE_IMAGES)) {
    if (lower.includes(key)) return img;
  }
  return '/samples/massage-signature.jpg';
}

const CATEGORIES = [
  'All Rituals',
  'Best Sellers',
  'Early Bird & Evening Promos',
  'Wellness Packages',
  'Japanese Headspa',
  'Facial Rituals & Warts',
  'Restorative Massage',
  'Hand & Foot Reflexology',
  'Nails, Lashes & Waxing'
];

export function BookingPage({ notify }) {
  const { data: serviceData, loading: servicesLoading } = useApiData('/api/public/services', 0);
  const { data: mediaData } = useApiData('/api/public/media', 0);
  const { data: therapistData } = useApiData('/api/public/therapists', 0);
  const [selectedCategory, setSelectedCategory] = useState('All Rituals');
  const [serviceSearch, setServiceSearch] = useState('');

  const siteMedia = mediaData?.media || {};
  const heroPhoto = siteMedia.hero_image || '/samples/massage-signature.jpg';
  const brandLogo = siteMedia.brand_logo || '/sparaya-logo.jpg';
  const careTeamList = therapistData?.therapists || [];

  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    email: '',
    service_id: '',
    appointment_date: todayString(),
    start_time: '14:00',
    founding_guest_control_no: '',
    notes: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [complete, setComplete] = useState(false);

  const services = serviceData?.services || [];

  const update = (key, value) => setForm((old) => ({ ...old, [key]: value }));

  const scrollToSection = (e, sectionId) => {
    e.preventDefault();
    const elem = document.getElementById(sectionId);
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectServiceCard = (service) => {
    update('service_id', String(service.id));
    const formElem = document.getElementById('reservation-section');
    if (formElem) {
      formElem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const selectedService = services.find((s) => String(s.id) === String(form.service_id));
  const estimatedTotal = Number(selectedService?.price || 0);

  const filteredServices = services.filter((s) => {
    const name = s.name.toLowerCase();
    const desc = (s.description || '').toLowerCase();
    const searchQuery = serviceSearch.trim().toLowerCase();

    if (searchQuery) {
      const priceText = String(s.price || '');
      const matchesSearch = name.includes(searchQuery) || desc.includes(searchQuery) || priceText.includes(searchQuery);
      if (!matchesSearch) return false;
    }

    if (selectedCategory === 'All Rituals') return true;
    if (selectedCategory === 'Best Sellers') return Boolean(s.is_bestseller);
    if (selectedCategory === 'Early Bird & Evening Promos') {
      return name.includes('early bird') || name.includes('evening');
    }
    if (selectedCategory === 'Wellness Packages') {
      return name.includes('sparaya wellness package');
    }
    if (selectedCategory === 'Japanese Headspa') {
      return name.includes('headspa') || name.includes('japanese');
    }
    if (selectedCategory === 'Facial Rituals & Warts') {
      return name.includes('facial') || name.includes('warts') || name.includes('luminous') || name.includes('radiance');
    }
    if (selectedCategory === 'Restorative Massage') {
      return name.includes('relief') || name.includes('back') || name.includes('stone') || name.includes('ventosa') || name.includes('iteracare') || name.includes('ear candling');
    }
    if (selectedCategory === 'Hand & Foot Reflexology') {
      return name.includes('reflexology');
    }
    if (selectedCategory === 'Nails, Lashes & Waxing') {
      return name.includes('manicure') || name.includes('pedicure') || name.includes('footspa') || name.includes('gel') || name.includes('lashes') || name.includes('wax') || name.includes('tint');
    }
    return true;
  });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.service_id) {
      notify('Please select a service or package ritual first.', 'error');
      return;
    }
    const cleanPhone = form.phone.replace(/\D/g, '');
    if (cleanPhone.length !== 11) {
      notify('Please enter a valid 11-digit mobile number (e.g. 09XXXXXXXXX).', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await api('/api/public/appointments', {
        method: 'POST',
        body: JSON.stringify({ ...form, phone: cleanPhone, notes: form.notes })
      });
      setComplete(true);
      notify('Appointment request received! Check your email for confirmation.');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="sparaya-booking-page" style={{ minHeight: '100vh', background: 'var(--bg-body, #f8faf8)', color: 'var(--text-primary, #183324)' }}>

      {/* TOP ANNOUNCEMENT BANNER */}
      <div className="sparaya-top-banner" style={{ background: 'linear-gradient(90deg, #123225 0%, #234d38 50%, #123225 100%)', borderBottom: '1px solid rgba(194, 157, 89, 0.35)', color: '#f2f7f4', padding: '10px 14px', fontSize: '0.84rem', textAlign: 'center', fontWeight: 600, letterSpacing: '0.02em', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <Sparkles size={14} color="#e2c286" style={{ flexShrink: 0 }} />
        <span><strong>EARLY BIRD PROMO:</strong> Signature Tranquility Massage from ₱149 (8:00 AM – 10:00 AM)</span>
        <button type="button" onClick={(e) => scrollToSection(e, 'services-menu')} style={{ background: 'transparent', border: 'none', color: '#e2c286', textDecoration: 'underline', fontWeight: 800, cursor: 'pointer', fontSize: '0.84rem', padding: 0 }}>View Promos ➔</button>
      </div>

      {/* NAVIGATION BAR: ABOUT | HOW IT WORKS | TREATMENTS | LOCATION | BOOK NOW */}
      <nav className="sparaya-navbar" style={{ background: 'var(--bg-card, #ffffff)', borderBottom: '1px solid var(--border-color, #d8e5db)', position: 'sticky', top: 0, zIndex: 100, backdropFilter: 'blur(10px)', boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
        <div className="sparaya-nav-inner" style={{ maxWidth: '1240px', margin: '0 auto', padding: '12px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>

          {/* Logo & Brand Identity */}
          <div className="sparaya-nav-brand" style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', minWidth: 0 }} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <div className="sparaya-nav-logo" style={{ width: '44px', height: '44px', flexShrink: 0, borderRadius: '50%', background: '#132e22', border: '1.5px solid #c29d59', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', boxShadow: '0 4px 12px rgba(35,77,56,0.25)' }}>
              <img src={brandLogo} alt="SPARAYA" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="sparaya-nav-title" style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.35rem', fontWeight: 800, color: 'var(--brand-primary, #234d38)', letterSpacing: '0.04em', lineHeight: 1.1 }}>
                SPARAYA
              </div>
              <div className="sparaya-nav-brand-sub" style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--brand-secondary, #2f6b4e)', letterSpacing: '0.06em', textTransform: 'uppercase', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                Wellness &amp; Beauty Center
              </div>
            </div>
          </div>

          {/* Nav Links in Exact Requested Sequence */}
          <div className="sparaya-nav-actions" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
            <div className="sparaya-nav-desktop-links" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <button
                type="button"
                onClick={(e) => scrollToSection(e, 'about-sparaya')}
                className="nav-menu-link"
                style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary, #3b5747)', fontWeight: 700, fontSize: '0.94rem', padding: '8px 13px', borderRadius: '8px', cursor: 'pointer', transition: 'all 0.2s ease' }}
              >
                About
              </button>
              <button
                type="button"
                onClick={(e) => scrollToSection(e, 'how-it-works')}
                className="nav-menu-link"
                style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary, #3b5747)', fontWeight: 700, fontSize: '0.94rem', padding: '8px 13px', borderRadius: '8px', cursor: 'pointer', transition: 'all 0.2s ease' }}
              >
                How It Works
              </button>
              <button
                type="button"
                onClick={(e) => scrollToSection(e, 'services-menu')}
                className="nav-menu-link"
                style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary, #3b5747)', fontWeight: 700, fontSize: '0.94rem', padding: '8px 13px', borderRadius: '8px', cursor: 'pointer', transition: 'all 0.2s ease' }}
              >
                Treatments
              </button>
              <button
                type="button"
                onClick={(e) => scrollToSection(e, 'branch-location')}
                className="nav-menu-link"
                style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary, #3b5747)', fontWeight: 700, fontSize: '0.94rem', padding: '8px 13px', borderRadius: '8px', cursor: 'pointer', transition: 'all 0.2s ease' }}
              >
                Location
              </button>
            </div>
            <button
              type="button"
              className="sparaya-nav-book-btn"
              onClick={(e) => scrollToSection(e, 'reservation-section')}
              style={{
                background: 'linear-gradient(135deg, #234d38 0%, #2f6b4e 100%)',
                color: '#ffffff',
                border: '1px solid rgba(194, 157, 89, 0.5)',
                padding: '9px 18px',
                borderRadius: '12px',
                fontWeight: 800,
                fontSize: '0.9rem',
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(35,77,56,0.3)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                whiteSpace: 'nowrap',
                transition: 'all 0.2s ease'
              }}
            >
              Book Now ➔
            </button>
            <ThemeToggle />
          </div>
        </div>

        {/* Mobile Quick Jump Sub-Nav (exact same order on mobile <= 860px) */}
        <div className="sparaya-mobile-subnav">
          <button type="button" onClick={(e) => scrollToSection(e, 'about-sparaya')}>About</button>
          <button type="button" onClick={(e) => scrollToSection(e, 'how-it-works')}>How It Works</button>
          <button type="button" onClick={(e) => scrollToSection(e, 'services-menu')}>Treatments</button>
          <button type="button" onClick={(e) => scrollToSection(e, 'branch-location')}>Location</button>
        </div>
      </nav>

      {/* FRONT PAGE WELCOME HERO (Heartwarming first impression when discovered online or on Google) */}
      <section
        id="front-page"
        className="sparaya-hero-section"
        style={{
          position: 'relative',
          overflow: 'hidden',
          padding: '64px 20px 76px',
          background: 'radial-gradient(circle at 82% 18%, rgba(194, 157, 89, 0.14) 0%, transparent 50%), radial-gradient(circle at 12% 85%, rgba(47, 107, 78, 0.12) 0%, transparent 55%), linear-gradient(180deg, var(--bg-card-alt, #f1f6f2) 0%, var(--bg-body, #f8faf8) 100%)'
        }}
      >
        <div className="sparaya-hero-grid" style={{ maxWidth: '1240px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '42px', alignItems: 'center' }}>

          {/* Left Column: Warm, Heartfelt Welcome */}
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(194, 157, 89, 0.14)', color: 'var(--brand-primary, #234d38)', border: '1px solid rgba(194, 157, 89, 0.48)', borderRadius: '30px', padding: '6px 16px', fontSize: '0.8rem', fontWeight: 800, letterSpacing: '0.08em', marginBottom: '20px' }}>
              <Gem size={14} color="#c29d59" />
              <span>WELCOME HOME TO STILLNESS · SJDM BULACAN</span>
            </div>

            <h1 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(2.25rem, 4.8vw, 3.35rem)', lineHeight: 1.15, fontWeight: 800, color: 'var(--brand-primary, #234d38)', margin: '0 0 18px' }}>
              Pause, Breathe, &amp; Let Gentle Hands <span style={{ color: 'var(--brand-secondary, #2f6b4e)', fontStyle: 'italic' }}>Care For You</span>
            </h1>

            <p style={{ fontSize: '1.08rem', lineHeight: 1.72, color: 'var(--text-secondary, #3b5747)', marginBottom: '18px', maxWidth: '560px' }}>
              Life moves fast, and you carry so much every single day. At <strong>SPAraya Wellness and Beauty Center</strong>, our doors open into a calm, comforting sanctuary where warm hospitality, soothing aromas, and healing touch gently restore your body and spirit.
            </p>

            {/* Warm Promise Quote Box */}
            <div style={{
              background: 'var(--bg-card, #ffffff)',
              borderLeft: '3.5px solid #c29d59',
              borderRadius: '0 16px 16px 0',
              padding: '14px 18px',
              marginBottom: '28px',
              maxWidth: '540px',
              boxShadow: '0 6px 20px rgba(35, 77, 56, 0.05)'
            }}>
              <p style={{ margin: 0, fontFamily: "'Playfair Display', Georgia, serif", fontStyle: 'italic', fontSize: '1.02rem', color: 'var(--brand-primary, #234d38)', lineHeight: 1.5 }}>
                “Beauty. Wellness. Relaxation. Where every guest is welcomed like family, and every touch comes with care.”
              </p>
            </div>

            <div className="sparaya-hero-cta" style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '30px' }}>
              <button
                type="button"
                onClick={(e) => scrollToSection(e, 'services-menu')}
                style={{
                  background: 'linear-gradient(135deg, #234d38 0%, #2f6b4e 100%)',
                  color: '#ffffff',
                  border: '1px solid rgba(194, 157, 89, 0.45)',
                  padding: '14px 28px',
                  borderRadius: '14px',
                  fontWeight: 800,
                  fontSize: '1rem',
                  cursor: 'pointer',
                  boxShadow: '0 6px 20px rgba(35,77,56,0.28)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                Explore Our Treatments <ArrowRight size={18} />
              </button>
              <button
                type="button"
                onClick={(e) => scrollToSection(e, 'reservation-section')}
                style={{
                  background: 'var(--bg-card, #ffffff)',
                  color: 'var(--brand-primary, #234d38)',
                  border: '1.5px solid #c29d59',
                  padding: '14px 24px',
                  borderRadius: '14px',
                  fontWeight: 800,
                  fontSize: '0.98rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                Reserve a Session
              </button>
            </div>

            {/* Warm Trust Reassurances */}
            <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', borderTop: '1px solid var(--border-color, #d8e5db)', paddingTop: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-secondary, #3b5747)' }}>
                <Heart size={16} color="#c29d59" /> Sincere, Gentle Care
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-secondary, #3b5747)' }}>
                <Check size={17} color="#2f6b4e" /> 10 Certified Specialists
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-secondary, #3b5747)' }}>
                <Clock3 size={16} color="#2f6b4e" /> 8:00 AM – 12:00 MN Daily
              </div>
            </div>
          </div>

          {/* Right Column: Serene Front Page Sanctuary Visual Card */}
          <div style={{ position: 'relative' }}>
            <div style={{
              borderRadius: '28px',
              overflow: 'hidden',
              boxShadow: '0 24px 54px -10px rgba(18, 50, 37, 0.26)',
              border: '2px solid rgba(194, 157, 89, 0.55)',
              background: '#123225',
              position: 'relative'
            }}>
              <img
                src={heroPhoto}
                alt="SPARAYA Wellness and Beauty Center Sanctuary"
                className="sparaya-hero-img"
                style={{ width: '100%', height: '410px', objectFit: 'cover', display: 'block' }}
              />
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(14, 38, 28, 0.94) 0%, rgba(14, 38, 28, 0.25) 55%, transparent 100%)' }} />

              {/* Floating Official Badge */}
              <div style={{ position: 'absolute', top: '20px', left: '20px', background: 'rgba(18, 50, 37, 0.9)', border: '1px solid rgba(194, 157, 89, 0.65)', backdropFilter: 'blur(8px)', padding: '8px 16px', borderRadius: '24px', fontWeight: 800, fontSize: '0.82rem', color: '#f5e1b8', boxShadow: '0 4px 15px rgba(0,0,0,0.2)', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <Sparkles size={14} color="#e2c286" />
                <span>Your Escape to Tranquility</span>
              </div>

              {/* Bottom Heartwarming Sanctuary Note */}
              <div style={{ position: 'absolute', bottom: '24px', left: '24px', right: '24px', color: '#ffffff' }}>
                <div style={{ fontSize: '0.78rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#e2c286', fontWeight: 800, marginBottom: '4px' }}>
                  Restorative Bodywork, Japanese Headspa &amp; Beauty
                </div>
                <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.5rem', fontWeight: 800, lineHeight: 1.25, marginBottom: '6px' }}>
                  A Touch of SPAraya, A Touch of Care
                </div>
                <div style={{ fontSize: '0.9rem', color: '#d5e5dc', lineHeight: 1.45 }}>
                  Designed to wrap every visit in warmth, calm lighting, and unhurried comfort right in front of SM City San Jose.
                </div>
              </div>
            </div>

            {/* Floating Hospitality Highlight */}
            <div className="sparaya-hero-float-badge" style={{
              position: 'absolute',
              bottom: '-18px',
              right: '14px',
              background: 'var(--bg-card, #ffffff)',
              border: '1.5px solid rgba(194, 157, 89, 0.5)',
              padding: '12px 18px',
              borderRadius: '18px',
              boxShadow: '0 12px 30px rgba(0,0,0,0.12)',
              display: 'flex',
              alignItems: 'center',
              gap: '12px'
            }}>
              <div style={{ width: '44px', height: '44px', borderRadius: '50%', overflow: 'hidden', border: '1.5px solid #c29d59', flexShrink: 0 }}>
                <img src={brandLogo} alt="SPARAYA" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
              <div>
                <div style={{ fontSize: '0.76rem', color: '#c29d59', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Early Bird Starts At ₱149</div>
                <div style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--brand-primary, #234d38)' }}>Warm, Accessible Self-Care</div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* SECTION 1: ABOUT SPARAYA */}
      <section id="about-sparaya" style={{ padding: '72px 20px', background: 'var(--bg-card, #ffffff)', borderTop: '1px solid var(--border-color, #d8e5db)' }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '44px' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#c29d59', display: 'block', marginBottom: '8px' }}>
              ABOUT SPARAYA
            </span>
            <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '2.3rem', fontWeight: 800, margin: '0 0 12px', color: 'var(--brand-primary, #234d38)' }}>
              Our Story, Heart, &amp; Purpose
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', margin: '12px 0 14px' }}>
              <span style={{ width: '50px', height: '1px', background: 'linear-gradient(90deg, transparent, #c29d59)' }} />
              <span style={{ width: '7px', height: '7px', transform: 'rotate(45deg)', background: '#c29d59', display: 'inline-block' }} />
              <span style={{ width: '50px', height: '1px', background: 'linear-gradient(90deg, #c29d59, transparent)' }} />
            </div>
            <p style={{ color: 'var(--text-secondary, #3b5747)', fontSize: '1.02rem', maxWidth: '680px', margin: '0 auto', lineHeight: 1.65 }}>
              Built from a dream to make thoughtful wellness and beauty accessible to everyone in our community.
            </p>
          </div>

          {/* History & Founder Banner (No dates as requested) */}
          <div style={{
            background: 'linear-gradient(135deg, #123225 0%, #1d4433 100%)',
            borderRadius: '24px',
            padding: 'clamp(24px, 4vw, 42px)',
            border: '1.5px solid rgba(194, 157, 89, 0.45)',
            color: '#f2f7f4',
            marginBottom: '32px',
            boxShadow: '0 18px 40px rgba(18, 50, 37, 0.18)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
            gap: '28px',
            alignItems: 'center'
          }}>
            <div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '5px 14px', borderRadius: '20px', background: 'rgba(194, 157, 89, 0.16)', border: '1px solid rgba(194, 157, 89, 0.45)', color: '#e2c286', fontSize: '0.76rem', fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: '14px' }}>
                <Award size={14} color="#e2c286" />
                <span>OUR HERITAGE</span>
              </div>
              <h3 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.75rem', fontWeight: 800, margin: '0 0 14px', color: '#ffffff', lineHeight: 1.25 }}>
                From SPAraiso to <span style={{ color: '#e2c286', fontStyle: 'italic' }}>SPAraya</span>
              </h3>
              <p style={{ fontSize: '0.96rem', lineHeight: 1.7, color: '#d5e5dc', margin: '0 0 14px' }}>
                The business originally started as <strong>SPAraiso</strong>, our founder’s first massage spa and wellness center offering holistic massage, wellness, and salon services to provide clients with a complete beauty and relaxation experience.
              </p>
              <p style={{ fontSize: '0.96rem', lineHeight: 1.7, color: '#d5e5dc', margin: 0 }}>
                To evolve with modern wellness trends and elevated client care, the establishment underwent a full transformation and rebrand into <strong>SPAraya Wellness and Beauty Center</strong> — a serene, refined, and aesthetic-inspired sanctuary.
              </p>
            </div>

            <div style={{
              background: 'rgba(13, 29, 21, 0.55)',
              borderRadius: '20px',
              padding: '26px',
              border: '1px solid rgba(194, 157, 89, 0.35)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '18px' }}>
                <div style={{ width: '62px', height: '62px', borderRadius: '50%', overflow: 'hidden', border: '2px solid #c29d59', flexShrink: 0 }}>
                  <img src={brandLogo} alt="SPAraya" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
                <div>
                  <span style={{ fontSize: '0.74rem', color: '#e2c286', fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', display: 'block' }}>
                    FOUNDER &amp; OWNER
                  </span>
                  <strong style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.22rem', color: '#ffffff', display: 'block', marginTop: '2px' }}>
                    Katrina May Bardos Llanera
                  </strong>
                </div>
              </div>
              <div style={{ height: '1px', background: 'linear-gradient(90deg, rgba(194, 157, 89, 0.4), transparent)', marginBottom: '16px' }} />
              <p style={{ fontSize: '0.9rem', color: '#c8ded1', lineHeight: 1.6, margin: 0, fontStyle: 'italic' }}>
                “SPAraya – A Touch of Beauty, A Touch of Wellness, A Touch of Care.”
              </p>
            </div>
          </div>

          {/* Vision & Mission Two-Column Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '24px', marginBottom: '32px' }}>
            <div style={{
              background: 'var(--bg-card-alt, #f1f6f2)',
              borderRadius: '22px',
              padding: '30px 28px',
              border: '1.5px solid var(--border-color, #d8e5db)',
              borderTop: '3px solid #c29d59',
              boxShadow: '0 8px 26px rgba(35, 77, 56, 0.05)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'rgba(194, 157, 89, 0.16)', color: '#c29d59', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Star size={19} />
                </div>
                <h3 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.35rem', fontWeight: 800, margin: 0, color: 'var(--brand-primary, #234d38)' }}>
                  Our Vision
                </h3>
              </div>
              <p style={{ fontSize: '0.96rem', lineHeight: 1.7, color: 'var(--text-secondary, #3b5747)', margin: 0 }}>
                To become a trusted and leading wellness and beauty center recognized for providing exceptional beauty, relaxation, and wellness services. We envision a community where everyone feels beautiful, confident, refreshed, and valued through quality care, professional service, and a relaxing experience.
              </p>
            </div>

            <div style={{
              background: 'var(--bg-card-alt, #f1f6f2)',
              borderRadius: '22px',
              padding: '30px 28px',
              border: '1.5px solid var(--border-color, #d8e5db)',
              borderTop: '3px solid #2f6b4e',
              boxShadow: '0 8px 26px rgba(35, 77, 56, 0.05)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'var(--chip-bg, #eaf3ed)', color: 'var(--brand-secondary, #2f6b4e)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Heart size={19} />
                </div>
                <h3 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.35rem', fontWeight: 800, margin: 0, color: 'var(--brand-primary, #234d38)' }}>
                  Our Mission
                </h3>
              </div>
              <p style={{ fontSize: '0.94rem', lineHeight: 1.65, color: 'var(--text-secondary, #3b5747)', margin: '0 0 14px' }}>
                To provide high-quality, affordable, and personalized wellness and beauty services that promote relaxation, confidence, and overall well-being through five core commitments:
              </p>
              <div style={{ display: 'grid', gap: '8px', fontSize: '0.88rem', color: 'var(--text-secondary, #3b5747)' }}>
                <div><strong style={{ color: 'var(--brand-primary, #234d38)' }}>1. Quality Service:</strong> Treatments delivered with professionalism and detail.</div>
                <div><strong style={{ color: 'var(--brand-primary, #234d38)' }}>2. Customer Satisfaction:</strong> Making every guest feel welcomed and valued.</div>
                <div><strong style={{ color: 'var(--brand-primary, #234d38)' }}>3. Beauty &amp; Wellness:</strong> Helping clients look their best and feel confident.</div>
                <div><strong style={{ color: 'var(--brand-primary, #234d38)' }}>4. Professional Excellence:</strong> Continuously elevating skills and facilities.</div>
                <div><strong style={{ color: 'var(--brand-primary, #234d38)' }}>5. Trust &amp; Relationships:</strong> A warm, clean, safe sanctuary for all.</div>
              </div>
            </div>
          </div>

          {/* S-P-A-R-A-Y-A Core Values */}
          <div style={{
            background: 'var(--bg-card-alt, #f1f6f2)',
            borderRadius: '22px',
            padding: 'clamp(22px, 3vw, 32px)',
            border: '1.5px solid var(--border-color, #d8e5db)',
            marginBottom: '32px'
          }}>
            <div style={{ textAlign: 'center', marginBottom: '22px' }}>
              <span style={{ fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.14em', color: '#c29d59', textTransform: 'uppercase' }}>
                OUR PILLARS
              </span>
              <h3 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.5rem', fontWeight: 800, margin: '4px 0 0', color: 'var(--brand-primary, #234d38)' }}>
                The S-P-A-R-A-Y-A Core Values
              </h3>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 155px), 1fr))', gap: '12px' }}>
              {[
                ['S', 'Service Excellence', 'Giving our best in everything we do.'],
                ['P', 'Professionalism', 'Integrity, respect, and responsibility.'],
                ['A', 'Affordability', 'Quality beauty and wellness made accessible.'],
                ['R', 'Respect', 'Treating every guest and staff with kindness.'],
                ['A', 'Accountability', 'Responsibility for actions and care.'],
                ['Y', 'Your Satisfaction', 'Our clients’ happiness is our priority.'],
                ['A', 'Appreciation', 'Grateful for everyone who chooses SPAraya.']
              ].map(([letter, title, desc], idx) => (
                <div key={idx} style={{
                  background: 'var(--bg-card, #ffffff)',
                  border: '1px solid var(--border-color, #d8e5db)',
                  borderRadius: '16px',
                  padding: '16px 14px',
                  textAlign: 'center'
                }}>
                  <div style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #234d38 0%, #2f6b4e 100%)',
                    border: '1.5px solid #c29d59',
                    color: '#e2c286',
                    fontFamily: 'Georgia, serif',
                    fontWeight: 800,
                    fontSize: '1.05rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '8px'
                  }}>
                    {letter}
                  </div>
                  <strong style={{ display: 'block', fontSize: '0.88rem', color: 'var(--brand-primary, #234d38)', marginBottom: '4px' }}>
                    {title}
                  </strong>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary, #3b5747)', lineHeight: 1.4, display: 'block' }}>
                    {desc}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Care Team & Specialists Roster */}
          <div style={{
            background: 'var(--bg-card-alt, #f1f6f2)',
            borderRadius: '22px',
            padding: 'clamp(22px, 3vw, 32px)',
            border: '1.5px solid var(--border-color, #d8e5db)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
              <div>
                <span style={{ fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.12em', color: '#c29d59', textTransform: 'uppercase' }}>
                  CERTIFIED CARE TEAM
                </span>
                <h3 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.45rem', fontWeight: 800, margin: '4px 0 0', color: 'var(--brand-primary, #234d38)' }}>
                  Meet Our Wellness &amp; Beauty Specialists
                </h3>
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', fontWeight: 700, color: 'var(--brand-secondary, #2f6b4e)', background: 'var(--bg-card, #ffffff)', border: '1px solid var(--border-color, #d8e5db)', padding: '6px 14px', borderRadius: '20px' }}>
                <Users size={15} />
                <span>Dedicated Daily Shifts (8:00 AM – 12:00 MN)</span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: '12px' }}>
              {(careTeamList.length > 0
                ? careTeamList
                : [
                    { name: 'MISS JANE', role: 'Head Therapist', shift_schedule: '4:00 PM – 12:00 MN' },
                    { name: 'MISS RR', role: 'Therapist', shift_schedule: '8:00 AM – 5:00 PM' },
                    { name: 'MISS KIT', role: 'Therapist', shift_schedule: '8:00 AM – 5:00 PM' },
                    { name: 'MISS SANVIRA', role: 'Therapist', shift_schedule: '8:00 AM – 5:00 PM' },
                    { name: 'MISS MELY', role: 'Therapist', shift_schedule: '8:00 AM – 5:00 PM' },
                    { name: 'MISS MARY', role: 'Therapist', shift_schedule: '4:00 PM – 12:00 MN' },
                    { name: 'SIR ALBERT', role: 'Therapist', shift_schedule: '4:00 PM – 12:00 MN' },
                    { name: 'MISS IRENE', role: 'Head Nail Tech', shift_schedule: '11:00 AM – 8:00 PM' },
                    { name: 'MISS GWEN', role: 'Therapist / Nail Tech', shift_schedule: '11:00 AM – 8:00 PM' },
                    { name: 'SIR DONG', role: 'Hair Stylist', shift_schedule: '8:00 AM – 5:00 PM' }
                  ]
              ).map((member) => (
                <div key={member.id || member.name} style={{
                  background: 'var(--bg-card, #ffffff)',
                  border: '1px solid var(--border-color, #d8e5db)',
                  borderRadius: '14px',
                  padding: '14px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px'
                }}>
                  {member.photo_url ? (
                    <img
                      src={member.photo_url}
                      alt={member.name}
                      style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover', border: '1.5px solid #c29d59', flexShrink: 0 }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '50%',
                        background: 'var(--chip-bg, #eaf3ed)',
                        border: '1px solid rgba(194, 157, 89, 0.4)',
                        color: 'var(--brand-primary, #234d38)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                        fontSize: '0.88rem',
                        flexShrink: 0
                      }}
                    >
                      {String(member.name || 'S').split(' ').slice(-1)[0].slice(0, 2)}
                    </div>
                  )}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#c29d59', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '2px' }}>
                      {member.role || 'Therapist'}
                    </div>
                    <strong style={{ fontSize: '0.96rem', color: 'var(--brand-primary, #234d38)', display: 'block', marginBottom: '3px' }}>
                      {member.name}
                    </strong>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.76rem', color: 'var(--text-secondary, #3b5747)', fontWeight: 600 }}>
                      <Clock3 size={12} color="#2f6b4e" />
                      <span>{member.shift_schedule || 'Flexible Shift'}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: HOW IT WORKS */}
      <section id="how-it-works" style={{ padding: '64px 20px', background: 'var(--bg-card-alt, #f1f6f2)', borderTop: '1px solid var(--border-color, #d8e5db)', borderBottom: '1px solid var(--border-color, #d8e5db)' }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto', textAlign: 'center' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#c29d59' }}>
            EFFORTLESS &amp; FAST
          </span>
          <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '2.2rem', fontWeight: 800, margin: '8px 0 35px', color: 'var(--brand-primary, #234d38)' }}>
            How Online Reservation Works
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '24px' }}>
            <div style={{ background: 'var(--bg-card, #ffffff)', borderRadius: '20px', padding: '32px 24px', textAlign: 'left', border: '1px solid var(--border-color, #d8e5db)' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'linear-gradient(135deg, #234d38 0%, #2f6b4e 100%)', border: '1.5px solid #c29d59', color: '#e2c286', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1.2rem', marginBottom: '18px' }}>
                1
              </div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: '0 0 10px', color: 'var(--brand-primary, #234d38)' }}>
                Select Your Treatment
              </h3>
              <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary, #3b5747)', lineHeight: 1.55, margin: 0 }}>
                Browse our complete menu of Massages, Japanese Headspa, Facial Rituals, or Nail &amp; Lash services below.
              </p>
            </div>

            <div style={{ background: 'var(--bg-card, #ffffff)', borderRadius: '20px', padding: '32px 24px', textAlign: 'left', border: '1px solid var(--border-color, #d8e5db)' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'linear-gradient(135deg, #234d38 0%, #2f6b4e 100%)', border: '1.5px solid #c29d59', color: '#e2c286', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1.2rem', marginBottom: '18px' }}>
                2
              </div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: '0 0 10px', color: 'var(--brand-primary, #234d38)' }}>
                Pick Date &amp; Time
              </h3>
              <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary, #3b5747)', lineHeight: 1.55, margin: 0 }}>
                Choose your preferred appointment date and time slot between 8:00 AM and 12:00 MN daily.
              </p>
            </div>

            <div style={{ background: 'var(--bg-card, #ffffff)', borderRadius: '20px', padding: '32px 24px', textAlign: 'left', border: '1px solid var(--border-color, #d8e5db)' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'linear-gradient(135deg, #234d38 0%, #2f6b4e 100%)', border: '1.5px solid #c29d59', color: '#e2c286', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1.2rem', marginBottom: '18px' }}>
                3
              </div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: '0 0 10px', color: 'var(--brand-primary, #234d38)' }}>
                Instant Email Confirmation
              </h3>
              <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary, #3b5747)', lineHeight: 1.55, margin: 0 }}>
                Receive full reservation details straight to your email with your exact arrive-by reminder and bill summary.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: TREATMENTS MENU */}
      <section id="services-menu" style={{ padding: '70px 20px 50px', maxWidth: '1240px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '36px' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#c29d59' }}>
            TREATMENTS &amp; PACKAGES
          </span>
          <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '2.4rem', fontWeight: 800, margin: '6px 0 12px', color: 'var(--brand-primary, #234d38)' }}>
            SPARAYA Wellness &amp; Beauty Services
          </h2>
          <p style={{ color: 'var(--text-secondary, #3b5747)', fontSize: '1.02rem', maxWidth: '650px', margin: '0 auto' }}>
            Tap any treatment card below to pre-select it and jump straight to the booking form.
          </p>

          <div className="sparaya-category-pills" style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '8px', marginTop: '24px' }}>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                style={{
                  background: selectedCategory === cat ? 'linear-gradient(135deg, #234d38 0%, #2f6b4e 100%)' : 'var(--bg-card, #ffffff)',
                  color: selectedCategory === cat ? '#ffffff' : 'var(--text-secondary, #3b5747)',
                  border: selectedCategory === cat ? '1px solid #c29d59' : '1px solid var(--border-color, #d8e5db)',
                  padding: '8px 16px',
                  borderRadius: '25px',
                  fontSize: '0.88rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  transition: 'all 0.2s ease',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: selectedCategory === cat ? '0 4px 12px rgba(35,77,56,0.25)' : 'none'
                }}
              >
                {cat === 'Best Sellers' && <TrendingUp size={14} color={selectedCategory === cat ? '#e2c286' : '#c29d59'} />}
                {cat}
              </button>
            ))}
          </div>

          {/* Search list directly below category choices */}
          <div style={{ maxWidth: '580px', margin: '18px auto 0' }}>
            <div
              className="sparaya-service-search"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                background: 'var(--bg-card, #ffffff)',
                border: '1.5px solid var(--border-color, #d8e5db)',
                borderRadius: '14px',
                padding: '10px 14px',
                boxShadow: '0 6px 18px rgba(35, 77, 56, 0.05)'
              }}
            >
              <Search size={18} color="#c29d59" style={{ flexShrink: 0 }} />
              <input
                type="text"
                value={serviceSearch}
                onChange={(e) => setServiceSearch(e.target.value)}
                placeholder="Search treatment, ritual, or price (e.g. Headspa, Ventosa, Nails)..."
                aria-label="Search treatments and packages"
                style={{
                  flex: 1,
                  minWidth: 0,
                  border: 'none',
                  outline: 'none',
                  background: 'transparent',
                  color: 'var(--text-primary, #183324)',
                  fontSize: '0.94rem',
                  fontWeight: 600
                }}
              />
              {serviceSearch && (
                <button
                  type="button"
                  onClick={() => setServiceSearch('')}
                  aria-label="Clear treatment search"
                  style={{
                    background: 'var(--chip-bg, #eaf3ed)',
                    color: 'var(--brand-primary, #234d38)',
                    border: 'none',
                    borderRadius: '50%',
                    width: '26px',
                    height: '26px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    flexShrink: 0
                  }}
                >
                  <X size={14} />
                </button>
              )}
            </div>
            <div style={{ marginTop: '8px', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted, #5e7a6a)' }}>
              {serviceSearch.trim()
                ? `Showing ${filteredServices.length} matching treatment${filteredServices.length === 1 ? '' : 's'} in ${selectedCategory}`
                : selectedCategory === 'Best Sellers'
                  ? 'Best Sellers are ranked dynamically from guest bookings over the last 7 days'
                  : `Showing ${filteredServices.length} available treatment${filteredServices.length === 1 ? '' : 's'}`}
            </div>
          </div>
        </div>

        <div className="sparaya-services-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: '20px', marginBottom: '44px' }}>
          {servicesLoading ? (
            <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px' }}>
              Loading treatment rituals...
            </div>
          ) : filteredServices.length === 0 ? (
            <div
              style={{
                gridColumn: '1 / -1',
                background: 'var(--bg-card, #ffffff)',
                border: '1.5px solid var(--border-color, #d8e5db)',
                borderRadius: '20px',
                padding: '38px 24px',
                textAlign: 'center'
              }}
            >
              <div style={{ width: '48px', height: '48px', margin: '0 auto 14px', borderRadius: '50%', background: 'var(--chip-bg, #eaf3ed)', color: '#c29d59', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {selectedCategory === 'Best Sellers' ? <TrendingUp size={22} /> : <Search size={22} />}
              </div>
              <h3 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.3rem', fontWeight: 800, color: 'var(--brand-primary, #234d38)', margin: '0 0 8px' }}>
                {selectedCategory === 'Best Sellers' && !serviceSearch.trim()
                  ? 'No Recent Best Sellers Recorded Yet'
                  : 'No Matching Treatments Found'}
              </h3>
              <p style={{ color: 'var(--text-secondary, #3b5747)', fontSize: '0.94rem', maxWidth: '520px', margin: '0 auto 18px', lineHeight: 1.55 }}>
                {selectedCategory === 'Best Sellers' && !serviceSearch.trim()
                  ? 'Best Sellers highlight our top treatments automatically based on actual bookings from the last 7 days. Explore All Rituals to book your session.'
                  : 'Try another keyword or clear your search filter to see all available SPARAYA treatments.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setServiceSearch('');
                  setSelectedCategory('All Rituals');
                }}
                style={{
                  background: 'linear-gradient(135deg, #234d38 0%, #2f6b4e 100%)',
                  color: '#ffffff',
                  border: '1px solid #c29d59',
                  padding: '10px 22px',
                  borderRadius: '25px',
                  fontSize: '0.88rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                View All Rituals
              </button>
            </div>
          ) : (
            filteredServices.map((svc) => {
              const isSelected = String(form.service_id) === String(svc.id);
              const cardImage = svc.image_url || getServiceImage(svc.name);
              return (
                <div
                  key={svc.id}
                  onClick={() => handleSelectServiceCard(svc)}
                  style={{
                    background: 'var(--bg-card, #ffffff)',
                    borderRadius: '22px',
                    overflow: 'hidden',
                    border: isSelected ? '2.5px solid #c29d59' : '1.5px solid var(--border-color, #d8e5db)',
                    boxShadow: isSelected ? '0 16px 36px rgba(47,107,78,0.22)' : '0 6px 20px rgba(0,0,0,0.03)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    transition: 'all 0.3s ease',
                    position: 'relative',
                    transform: isSelected ? 'translateY(-4px)' : 'none'
                  }}
                >
                  <div style={{ position: 'relative', height: '170px', width: '100%', overflow: 'hidden', background: '#132e22' }}>
                    <img
                      src={cardImage}
                      alt={svc.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(17,39,28,0.85) 0%, rgba(17,39,28,0.1) 60%, transparent 100%)' }} />

                    {svc.is_bestseller && (
                      <div style={{ position: 'absolute', top: '12px', left: '12px', background: 'linear-gradient(135deg, #c29d59 0%, #e2c286 100%)', color: '#123225', padding: '4px 10px', borderRadius: '20px', fontSize: '0.72rem', fontWeight: 900, letterSpacing: '0.05em', display: 'inline-flex', alignItems: 'center', gap: '4px', boxShadow: '0 4px 12px rgba(0,0,0,0.25)' }}>
                        <TrendingUp size={12} /> BEST SELLER
                      </div>
                    )}

                    <div style={{ position: 'absolute', bottom: '10px', left: '14px', background: 'rgba(18, 50, 37, 0.92)', border: '1px solid rgba(194, 157, 89, 0.45)', color: '#e2c286', fontSize: '0.78rem', fontWeight: 800, padding: '3px 9px', borderRadius: '6px', letterSpacing: '0.04em' }}>
                      {svc.duration_minutes} MINS RITUAL
                    </div>

                    {isSelected && (
                      <div style={{ position: 'absolute', top: '12px', right: '12px', background: '#2f6b4e', border: '1px solid #c29d59', color: '#ffffff', padding: '4px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Check size={12} /> SELECTED
                      </div>
                    )}
                  </div>

                  <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'space-between' }}>
                    <div>
                      <h3 style={{ fontSize: '1.16rem', fontWeight: 800, color: 'var(--brand-primary, #234d38)', margin: '0 0 8px', lineHeight: 1.3 }}>
                        {svc.name}
                      </h3>
                      <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary, #3b5747)', lineHeight: 1.5, margin: '0 0 16px' }}>
                        {svc.description}
                      </p>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border-color-light, #e8f0ea)', paddingTop: '14px' }}>
                      <div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted, #5e7a6a)', fontWeight: 600, display: 'block' }}>Rate</span>
                        <strong style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--brand-primary, #234d38)' }}>
                          {money(svc.price)}
                        </strong>
                      </div>

                      <button
                        type="button"
                        style={{
                          background: isSelected ? 'linear-gradient(135deg, #234d38 0%, #2f6b4e 100%)' : 'var(--chip-bg, #eaf3ed)',
                          color: isSelected ? '#ffffff' : 'var(--brand-primary, #234d38)',
                          border: isSelected ? '1px solid #c29d59' : '1px solid transparent',
                          padding: '9px 16px',
                          borderRadius: '10px',
                          fontSize: '0.86rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px'
                        }}
                      >
                        {isSelected ? 'Selected' : 'Choose'} <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* FOUNDING GUEST REWARDS SHOWCASE */}
        <div
          id="founding-guest-rewards"
          style={{
            background: 'linear-gradient(145deg, #102a1f 0%, #1d4432 58%, #123225 100%)',
            borderRadius: '26px',
            border: '1.5px solid rgba(194, 157, 89, 0.55)',
            boxShadow: '0 18px 44px rgba(18, 50, 37, 0.18)',
            padding: 'clamp(22px, 3.5vw, 38px)',
            color: '#f2f7f4'
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))', gap: '28px', alignItems: 'center' }}>
            {/* Card Identity & Tiers */}
            <div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(194, 157, 89, 0.16)', border: '1px solid rgba(194, 157, 89, 0.45)', color: '#e2c286', padding: '5px 14px', borderRadius: '25px', fontSize: '0.76rem', fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '14px' }}>
                <Ticket size={14} /> LOYALTY PRIVILEGE CARD
              </div>

              <h3 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(1.65rem, 3vw, 2.2rem)', fontWeight: 800, color: '#e2c286', margin: '0 0 6px', lineHeight: 1.15 }}>
                Founding Guest Rewards
              </h3>
              <p style={{ fontSize: '0.96rem', color: '#c8ded1', margin: '0 0 22px', lineHeight: 1.6 }}>
                Thank you for supporting SPARAYA! Present your physical <strong style={{ color: '#e2c286' }}>Founding Guest</strong> card on every regular visit to collect stamps and unlock exclusive loyalty discounts.
              </p>

              <div style={{ display: 'grid', gap: '12px', marginBottom: '20px' }}>
                <div style={{ background: 'rgba(255, 255, 255, 0.06)', border: '1px solid rgba(194, 157, 89, 0.35)', borderRadius: '14px', padding: '14px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                  <div>
                    <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#e2c286', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                      5th Visit Milestone
                    </div>
                    <div style={{ fontSize: '1.08rem', fontWeight: 800, color: '#ffffff', marginTop: '2px' }}>
                      10% OFF on Regular Services
                    </div>
                  </div>
                  <div style={{ background: 'linear-gradient(135deg, #c29d59 0%, #e2c286 100%)', color: '#123225', fontWeight: 900, fontSize: '0.92rem', padding: '6px 12px', borderRadius: '10px', flexShrink: 0 }}>
                    10% OFF
                  </div>
                </div>

                <div style={{ background: 'rgba(194, 157, 89, 0.14)', border: '1.5px solid #c29d59', borderRadius: '14px', padding: '14px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                  <div>
                    <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#e2c286', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                      10th Visit Milestone
                    </div>
                    <div style={{ fontSize: '1.08rem', fontWeight: 800, color: '#ffffff', marginTop: '2px' }}>
                      50% OFF on Regular Services
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#c8ded1', marginTop: '2px' }}>
                      Minimum 1,000 pesos regular service spend
                    </div>
                  </div>
                  <div style={{ background: 'linear-gradient(135deg, #c29d59 0%, #e2c286 100%)', color: '#123225', fontWeight: 900, fontSize: '0.92rem', padding: '6px 12px', borderRadius: '10px', flexShrink: 0 }}>
                    50% OFF
                  </div>
                </div>
              </div>
            </div>

            {/* 10-Stamp Physical Card Mirror + Rules */}
            <div style={{ background: 'rgba(10, 29, 21, 0.72)', border: '1px solid rgba(194, 157, 89, 0.4)', borderRadius: '20px', padding: '22px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '16px', borderBottom: '1px solid rgba(194, 157, 89, 0.25)', paddingBottom: '12px' }}>
                <div>
                  <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.2rem', fontWeight: 800, color: '#e2c286' }}>
                    SPAraya Founding Guest
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#a1c2b0' }}>10-Visit Stamp Tracker</div>
                </div>
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#e2c286', border: '1px solid rgba(194, 157, 89, 0.5)', padding: '4px 10px', borderRadius: '8px', letterSpacing: '0.05em' }}>
                  Control No. Required
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: '10px', marginBottom: '18px' }}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((visit) => {
                  const isRewardSpot = visit === 5 || visit === 10;
                  return (
                    <div
                      key={visit}
                      style={{
                        aspectRatio: '1 / 1',
                        borderRadius: '50%',
                        background: isRewardSpot ? 'linear-gradient(135deg, #c29d59 0%, #e2c286 100%)' : 'rgba(255, 255, 255, 0.94)',
                        border: isRewardSpot ? '2px solid #ffffff' : '2px solid #c29d59',
                        color: '#123225',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 900,
                        fontSize: isRewardSpot ? '0.72rem' : '0.84rem',
                        lineHeight: 1.05,
                        boxShadow: isRewardSpot ? '0 4px 14px rgba(226, 194, 134, 0.35)' : 'none'
                      }}
                    >
                      <span>{visit}</span>
                      {visit === 5 && <span style={{ fontSize: '0.6rem', fontWeight: 800 }}>10%</span>}
                      {visit === 10 && <span style={{ fontSize: '0.6rem', fontWeight: 800 }}>50%</span>}
                    </div>
                  );
                })}
              </div>

              <div style={{ fontSize: '0.79rem', color: '#c8ded1', lineHeight: 1.55, marginBottom: '16px', background: 'rgba(255, 255, 255, 0.04)', borderRadius: '12px', padding: '12px 14px', border: '1px solid rgba(194, 157, 89, 0.2)' }}>
                <strong style={{ color: '#e2c286', display: 'block', marginBottom: '4px' }}>Card Guidelines:</strong>
                Cannot avail if the service is categorized as packages or already at its discount price. One discount can avail per service. Non-transferable &middot; One reward per guest.
              </div>

              <button
                type="button"
                onClick={(e) => scrollToSection(e, 'reservation-section')}
                style={{
                  width: '100%',
                  background: 'linear-gradient(135deg, #c29d59 0%, #e2c286 100%)',
                  color: '#123225',
                  border: 'none',
                  padding: '11px 18px',
                  borderRadius: '12px',
                  fontSize: '0.9rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                <Award size={16} /> Book &amp; Enter Founding Guest Control No.
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: LOCATION & GOOGLE MAPS */}
      <section id="branch-location" style={{ padding: '64px 20px', background: 'var(--bg-card, #ffffff)', borderTop: '1px solid var(--border-color, #d8e5db)', borderBottom: '1px solid var(--border-color, #d8e5db)' }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '32px' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#c29d59' }}>
              VISIT OUR SANCTUARY
            </span>
            <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '2.2rem', fontWeight: 800, margin: '6px 0 10px', color: 'var(--brand-primary, #234d38)' }}>
              SPARAYA Branch Location
            </h2>
            <p style={{ color: 'var(--text-secondary, #3b5747)', fontSize: '0.98rem' }}>
              Conveniently located in front of SM City San Jose del Monte along Quirino Highway.
            </p>
          </div>

          <div style={{
            background: 'var(--bg-card, #ffffff)',
            borderRadius: '24px',
            overflow: 'hidden',
            border: '1.5px solid var(--border-color, #d8e5db)',
            boxShadow: '0 12px 35px rgba(35,77,56,0.08)'
          }}>
            <div style={{
              padding: '20px 24px',
              borderBottom: '1px solid var(--border-color, #d8e5db)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '14px',
              background: 'var(--bg-card-alt, #f1f6f2)'
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <MapPin size={19} color="#c29d59" />
                  <strong style={{ fontSize: '1.1rem', color: 'var(--brand-primary, #234d38)' }}>
                    SPARAYA Wellness and Beauty Center
                  </strong>
                </div>
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary, #3b5747)' }}>
                  2nd Floor Brigino General Hospital Building, in front of SM City San Jose, San Jose del Monte, Bulacan
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <a
                  href="https://www.google.com/maps/dir/?api=1&destination=14.7854,121.0746&travelmode=driving"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    background: 'linear-gradient(135deg, #234d38 0%, #2f6b4e 100%)',
                    color: '#ffffff',
                    padding: '9px 18px',
                    borderRadius: '10px',
                    fontSize: '0.86rem',
                    fontWeight: 700,
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    boxShadow: '0 4px 12px rgba(35,77,56,0.25)'
                  }}
                >
                  <Navigation size={15} color="#e2c286" /> Get Directions ↗
                </a>
                <a
                  href="tel:09324324742"
                  style={{
                    background: 'var(--bg-card, #ffffff)',
                    color: 'var(--brand-primary, #234d38)',
                    border: '1px solid var(--border-color, #d8e5db)',
                    padding: '9px 16px',
                    borderRadius: '10px',
                    fontSize: '0.86rem',
                    fontWeight: 700,
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px'
                  }}
                >
                  <Phone size={15} color="#c29d59" /> Call 0932 432 4742
                </a>
              </div>
            </div>

            <div style={{ width: '100%', height: '320px', background: '#eaf3ed' }}>
              <iframe
                title="Sparaya Wellness Location"
                src="https://maps.google.com/maps?q=14.7854,121.0746+(SPARAYA%20Wellness%20and%20Beauty%20Center)&t=&z=17&ie=UTF8&iwloc=B&output=embed"
                width="100%"
                height="100%"
                style={{ border: 0, display: 'block' }}
                loading="lazy"
                allowFullScreen
              />
            </div>

            <div style={{ padding: '16px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', fontSize: '0.86rem' }}>
              <div>
                <strong>Opening Hours:</strong> 8:00 AM – 12:00 MN Daily (Early Bird Promos until 3:00 PM)
              </div>
              <div style={{ display: 'flex', gap: '18px', alignItems: 'center', flexWrap: 'wrap' }}>
                <a
                  href="https://www.facebook.com/search/top?q=Sparaya%20Wellness%20and%20Beauty%20Center"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', textDecoration: 'none', color: 'inherit' }}
                >
                  <img src="/icon-fb.png" alt="Facebook" style={{ width: '22px', height: '22px', borderRadius: '50%', objectFit: 'cover', display: 'block' }} />
                  <span>Facebook: <strong>Sparaya Wellness and Beauty Center</strong></span>
                </a>
                <a
                  href="https://www.instagram.com/sparaya.official"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', textDecoration: 'none', color: 'inherit' }}
                >
                  <img src="/icon-ig.jpg" alt="Instagram" style={{ width: '22px', height: '22px', borderRadius: '6px', objectFit: 'cover', display: 'block' }} />
                  <span>Instagram: <strong>@sparaya.official</strong></span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: BOOK NOW (RESERVATION FORM) */}
      <section id="reservation-section" style={{ padding: '64px 20px 80px', background: 'var(--bg-card-alt, #f1f6f2)' }}>
        <div style={{ maxWidth: '980px', margin: '0 auto' }}>

          <div style={{ textAlign: 'center', marginBottom: '32px' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#c29d59' }}>
              BOOK NOW · SCHEDULE YOUR VISIT
            </span>
            <h2 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '2.3rem', fontWeight: 800, margin: '6px 0 10px', color: 'var(--brand-primary, #234d38)' }}>
              Reserve Your Sanctuary Session
            </h2>
            <p style={{ color: 'var(--text-secondary, #3b5747)', fontSize: '0.98rem' }}>
              Fill out your details below to book your ritual and receive an instant email confirmation.
            </p>
          </div>

          <div style={{
            background: 'var(--bg-card, #ffffff)',
            borderRadius: '24px',
            padding: 'clamp(20px, 4vw, 36px)',
            border: '1.5px solid var(--border-color, #d8e5db)',
            borderTop: '3px solid #c29d59',
            boxShadow: '0 12px 35px rgba(35,77,56,0.06)'
          }}>
            {complete ? (
              <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                <div style={{ width: '70px', height: '70px', borderRadius: '50%', background: '#eaf3ed', border: '1.5px solid #c29d59', color: '#2f6b4e', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
                  <Check size={38} />
                </div>
                <h3 style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.8rem', fontWeight: 800, color: 'var(--brand-primary, #234d38)', marginBottom: '12px' }}>
                  Reservation Request Received!
                </h3>
                <p style={{ color: 'var(--text-secondary, #3b5747)', fontSize: '1.05rem', maxWidth: '520px', margin: '0 auto 26px', lineHeight: 1.6 }}>
                  Maraming salamat po, <strong>{form.full_name}</strong>! Ipinaalam na namin sa SPARAYA receptionist ang inyong appointment. Nagpadala rin po kami ng paalala sa inyong email: <strong>{form.email}</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setComplete(false);
                    setForm({
                      full_name: '',
                      phone: '',
                      email: '',
                      service_id: '',
                      appointment_date: todayString(),
                      start_time: '14:00',
                      founding_guest_control_no: '',
                      notes: ''
                    });
                  }}
                  style={{
                    background: 'linear-gradient(135deg, #234d38 0%, #2f6b4e 100%)',
                    color: '#ffffff',
                    border: '1px solid #c29d59',
                    padding: '12px 26px',
                    borderRadius: '12px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Book Another Session
                </button>
              </div>
            ) : (
              <form onSubmit={submit}>

                <div style={{
                  background: 'var(--bg-card-alt, #f1f6f2)',
                  border: selectedService ? '1.5px solid #c29d59' : '1px dashed var(--border-color, #d8e5db)',
                  borderRadius: '16px',
                  padding: '18px 20px',
                  marginBottom: '26px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px'
                }}>
                  <div>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted, #5e7a6a)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Selected Treatment
                    </span>
                    <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--brand-primary, #234d38)', marginTop: '2px' }}>
                      {selectedService ? selectedService.name : 'No treatment selected yet'}
                    </div>
                    {selectedService && (
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary, #3b5747)', marginTop: '2px' }}>
                        {selectedService.duration_minutes} Minutes · Rate: {money(selectedService.price)}
                      </div>
                    )}
                  </div>

                  {!selectedService && (
                    <button
                      type="button"
                      onClick={(e) => scrollToSection(e, 'services-menu')}
                      style={{ background: 'transparent', border: 'none', color: 'var(--brand-secondary, #2f6b4e)', fontWeight: 800, fontSize: '0.88rem', cursor: 'pointer' }}
                    >
                      Choose from Menu ➔
                    </button>
                  )}
                </div>

                <div className="form-grid two" style={{ marginBottom: '20px' }}>
                  <Field
                    label="Full Name"
                    required
                    value={form.full_name}
                    onChange={(v) => update('full_name', v)}
                    placeholder="e.g. Maria Santos"
                  />
                  <Field
                    label="Mobile Number (11 digits)"
                    required
                    value={form.phone}
                    onChange={(v) => update('phone', v)}
                    placeholder="09324324742"
                    hint="For appointment SMS verification"
                  />
                </div>

                <div className="form-grid two" style={{ marginBottom: '20px' }}>
                  <Field
                    label="Email Address"
                    type="email"
                    required
                    value={form.email}
                    onChange={(v) => update('email', v)}
                    placeholder="name@gmail.com"
                    hint="Where we will send your arrive-by reminder and bill breakdown"
                  />

                  <div>
                    <label className="field-label" style={{ display: 'block', marginBottom: '6px', fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      Treatment / Ritual <span style={{ color: 'var(--brand-secondary, #2f6b4e)' }}>*</span>
                    </label>
                    <select
                      value={form.service_id}
                      onChange={(e) => update('service_id', e.target.value)}
                      required
                      style={{
                        width: '100%',
                        height: '46px',
                        borderRadius: '10px',
                        border: '1.5px solid var(--border-color, #d8e5db)',
                        padding: '0 12px',
                        background: 'var(--bg-card, #ffffff)',
                        color: 'var(--text-primary)',
                        fontSize: '0.92rem',
                        fontWeight: 600,
                        outline: 'none'
                      }}
                    >
                      <option value="">-- Choose Ritual or Package --</option>
                      {services.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.duration_minutes} min) — {money(s.price)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-grid two" style={{ marginBottom: '20px' }}>
                  <Field
                    label="Appointment Date"
                    type="date"
                    required
                    value={form.appointment_date}
                    onChange={(v) => update('appointment_date', v)}
                  />

                  <Field
                    label="Session Time"
                    type="time"
                    required
                    value={form.start_time}
                    onChange={(v) => update('start_time', v)}
                    hint="Operating Hours: 8:00 AM – 12:00 MN"
                  />
                </div>

                <div style={{ marginBottom: '20px' }}>
                  <Field
                    label="Founding Guest Card Control No. (Optional)"
                    value={form.founding_guest_control_no}
                    onChange={(v) => update('founding_guest_control_no', v)}
                    placeholder="e.g. 000271"
                    hint="Present your physical card upon arrival to collect your visit stamp or 5th/10th visit regular-service reward."
                  />
                </div>

                <Field
                  label="Special Requests / Health Notes (Optional)"
                  type="textarea"
                  value={form.notes}
                  onChange={(v) => update('notes', v)}
                  placeholder="e.g. Focus on neck and shoulder tightness, prefer soft pressure, early bird promo request..."
                />

                <div className="sparaya-bill-summary" style={{
                  borderTop: '2px solid var(--border-color, #d8e5db)',
                  paddingTop: '20px',
                  marginTop: '24px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '16px'
                }}>
                  <div>
                    <span style={{ fontSize: '0.82rem', color: 'var(--text-muted, #5e7a6a)', fontWeight: 700, textTransform: 'uppercase' }}>
                      Estimated Total to Pay
                    </span>
                    <div style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--brand-primary, #234d38)', lineHeight: 1.1 }}>
                      {money(estimatedTotal)}
                    </div>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary, #3b5747)' }}>
                      Pay securely at the counter via Cash or GCash
                    </span>
                  </div>

                  <button
                    type="submit"
                    className="sparaya-submit-btn"
                    disabled={submitting}
                    style={{
                      background: 'linear-gradient(135deg, #234d38 0%, #2f6b4e 100%)',
                      color: '#ffffff',
                      border: '1px solid rgba(194, 157, 89, 0.5)',
                      padding: '15px 36px',
                      borderRadius: '14px',
                      fontSize: '1.05rem',
                      fontWeight: 800,
                      cursor: submitting ? 'not-allowed' : 'pointer',
                      boxShadow: '0 8px 24px rgba(35,77,56,0.3)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px'
                    }}
                  >
                    {submitting ? 'Confirming...' : 'Complete Reservation'} <ArrowRight size={20} />
                  </button>
                </div>

              </form>
            )}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{ background: '#132e22', color: '#c8ded1', padding: '50px 20px 30px', borderTop: '2px solid rgba(194, 157, 89, 0.35)' }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '35px', marginBottom: '40px' }}>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
              <div style={{ width: '44px', height: '44px', borderRadius: '50%', background: '#123225', border: '1.5px solid #c29d59', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                <img src={brandLogo} alt="SPARAYA" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
              </div>
              <span style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '1.4rem', fontWeight: 800, color: '#ffffff', letterSpacing: '0.04em' }}>
                SPARAYA
              </span>
            </div>
            <p style={{ fontSize: '0.9rem', lineHeight: 1.6, color: '#a1c2b0', margin: 0 }}>
              Wellness and Beauty Center Services. A Touch of Beauty, A Touch of Wellness, A Touch of Care in San Jose del Monte, Bulacan.
            </p>
          </div>

          <div>
            <h4 style={{ color: '#e2c286', fontSize: '1rem', fontWeight: 800, margin: '0 0 14px' }}>Contact &amp; Visit</h4>
            <p style={{ fontSize: '0.88rem', lineHeight: 1.6, margin: '0 0 8px', display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <MapPin size={15} color="#e2c286" style={{ flexShrink: 0, marginTop: '3px' }} />
              <span>2nd Floor Brigino General Hospital Building, in front of SM City San Jose, SJDM Bulacan</span>
            </p>
            <p style={{ fontSize: '0.88rem', margin: '0 0 8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Phone size={15} color="#e2c286" style={{ flexShrink: 0 }} />
              <span>Hotline: <a href="tel:09324324742" style={{ color: '#86efac', textDecoration: 'none', fontWeight: 700 }}>0932 432 4742</a></span>
            </p>
            <p style={{ fontSize: '0.88rem', margin: '0 0 12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Clock3 size={15} color="#e2c286" style={{ flexShrink: 0 }} />
              <span>Daily Sessions: 8:00 AM – 12:00 MN</span>
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.86rem' }}>
              <a
                href="https://www.facebook.com/search/top?q=Sparaya%20Wellness%20and%20Beauty%20Center"
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: '#c8ded1', textDecoration: 'none' }}
              >
                <img src="/icon-fb.png" alt="Facebook" style={{ width: '20px', height: '20px', borderRadius: '50%', objectFit: 'cover', display: 'block' }} />
                <span><strong style={{ color: '#ffffff' }}>Sparaya Wellness and Beauty Center</strong></span>
              </a>
              <a
                href="https://www.instagram.com/sparaya.official"
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: '#c8ded1', textDecoration: 'none' }}
              >
                <img src="/icon-ig.jpg" alt="Instagram" style={{ width: '20px', height: '20px', borderRadius: '5px', objectFit: 'cover', display: 'block' }} />
                <span><strong style={{ color: '#ffffff' }}>@sparaya.official</strong></span>
              </a>
            </div>
          </div>

          <div>
            <h4 style={{ color: '#ffffff', fontSize: '1rem', fontWeight: 800, margin: '0 0 14px' }}>Staff &amp; Management</h4>
            <p style={{ fontSize: '0.88rem', lineHeight: 1.5, color: '#a1c2b0', marginBottom: '14px' }}>
              Staff and management can access appointments, inventory, care team attendance, and daily reports.
            </p>
            <a
              href="#login"
              onClick={(e) => {
                e.preventDefault();
                window.location.hash = '#login';
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'rgba(194, 157, 89, 0.14)',
                color: '#e2c286',
                border: '1px solid rgba(194, 157, 89, 0.45)',
                padding: '9px 16px',
                borderRadius: '8px',
                textDecoration: 'none',
                fontWeight: 700,
                fontSize: '0.85rem'
              }}
            >
              Sign In to Management ➔
            </a>
          </div>

        </div>

        <div style={{ maxWidth: '1240px', margin: '0 auto', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', fontSize: '0.82rem', color: '#7a9f87' }}>
          <div>© {new Date().getFullYear()} SPARAYA Wellness and Beauty Center. All rights reserved.</div>
          <div>A Touch of Beauty · Wellness · Care</div>
        </div>
      </footer>

    </div>
  );
}
