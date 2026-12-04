import React, { useState } from 'react';
import { Sparkles, Mail, LockKeyhole, Eye, EyeOff, CircleAlert, ArrowRight, ArrowLeft, MapPin, Phone, ShieldCheck, RefreshCw } from 'lucide-react';
import { ThemeToggle } from '../context/ThemeContext';
import { api } from '../api';

export function LoginPage({ onLogin, onVerifyCaptcha, notify }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [captchaStep, setCaptchaStep] = useState(null);
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [refreshingCaptcha, setRefreshingCaptcha] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await onLogin(email, password);
      if (result?.requiresCaptcha) {
        setCaptchaStep({
          pendingToken: result.pendingToken,
          captchaToken: result.captchaToken,
          captchaImage: result.captchaImage,
          firstName: result.firstName || 'Staff'
        });
        setCaptchaAnswer('');
        notify('Password verified. Complete the CAPTCHA check to enter the portal.');
      }
    } catch (err) {
      const msg = err.message || 'Incorrect email or password. Please try again.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const refreshCaptcha = async () => {
    if (!captchaStep?.pendingToken) return;
    setRefreshingCaptcha(true);
    setError('');
    try {
      const next = await api('/api/auth/refresh-captcha', {
        method: 'POST',
        body: JSON.stringify({ pendingToken: captchaStep.pendingToken })
      });
      setCaptchaStep((old) => old ? { ...old, captchaToken: next.captchaToken, captchaImage: next.captchaImage } : null);
      setCaptchaAnswer('');
    } catch (err) {
      setError(err.message || 'Session expired. Please sign in again.');
      setCaptchaStep(null);
    } finally {
      setRefreshingCaptcha(false);
    }
  };

  const submitCaptcha = async (event) => {
    event.preventDefault();
    if (!captchaStep) return;
    setError('');
    setLoading(true);
    try {
      await onVerifyCaptcha({
        pendingToken: captchaStep.pendingToken,
        captchaToken: captchaStep.captchaToken,
        answer: captchaAnswer
      });
    } catch (err) {
      const msg = err.message || 'Incorrect CAPTCHA code. Please try again.';
      setError(msg);
      notify(msg, 'error');
      if (err.data?.expired) {
        setCaptchaStep(null);
      } else if (err.data?.captchaToken && err.data?.captchaImage) {
        setCaptchaStep((old) => old ? { ...old, captchaToken: err.data.captchaToken, captchaImage: err.data.captchaImage } : null);
        setCaptchaAnswer('');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      {/* Floating Theme Toggle on Login Page */}
      <div style={{ position: 'absolute', top: '20px', right: '20px', zIndex: 100 }}>
        <ThemeToggle />
      </div>
      <div className="login-visual">
        {/* Subtle Ambient Glow Background Orbits */}
        <div style={{ position: 'absolute', top: '-10%', left: '-10%', width: '400px', height: '400px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(134,239,172,0.15) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: '-15%', right: '-10%', width: '450px', height: '450px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(47,107,78,0.25) 0%, transparent 70%)', pointerEvents: 'none' }} />

        {/* SINGLE CENTERED HERO LOGO CARD - ROUND SPARAYA LOGO */}
        <div style={{
          width: '220px',
          height: '220px',
          background: '#123225',
          borderRadius: '50%',
          padding: '0px',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45), 0 0 36px rgba(194, 157, 89, 0.25)',
          border: '2.5px solid #c29d59',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 28px',
          position: 'relative',
          zIndex: 2,
          overflow: 'hidden'
        }}>
          <img
            src="/sparaya-logo.jpg"
            alt="SPARAYA Wellness and Beauty Center"
            style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', display: 'block' }}
          />
        </div>

        {/* ELEGANT TYPOGRAPHY & LINING */}
        <div style={{ maxWidth: '420px', margin: '0 auto', position: 'relative', zIndex: 2 }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
            marginBottom: '18px'
          }}>
            <span style={{ width: '42px', height: '1px', background: 'linear-gradient(90deg, transparent, #c29d59)' }} />
            <span style={{ width: '7px', height: '7px', transform: 'rotate(45deg)', background: '#c29d59', display: 'inline-block' }} />
            <span style={{ width: '42px', height: '1px', background: 'linear-gradient(90deg, #c29d59, transparent)' }} />
          </div>

          <h2 style={{
            fontSize: '1.85rem',
            fontWeight: 800,
            lineHeight: 1.35,
            letterSpacing: '-0.01em',
            color: '#f2f7f4',
            margin: '0 0 14px',
            fontFamily: "'Playfair Display', Georgia, serif"
          }}>
            “A Touch of <span style={{ color: '#e2c286', fontStyle: 'italic' }}>SPAraya</span>, A Touch of Care.”
          </h2>

          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '6px 18px',
            borderRadius: '20px',
            background: 'rgba(194, 157, 89, 0.12)',
            border: '1px solid rgba(194, 157, 89, 0.45)',
            marginBottom: '24px'
          }}>
            <span style={{
              fontSize: '0.76rem',
              letterSpacing: '0.18em',
              fontWeight: 800,
              color: '#f5e1b8',
              textTransform: 'uppercase'
            }}>
              SPARAYA MANAGEMENT PORTAL
            </span>
          </div>

          {/* DELICATE DIVIDER LINE */}
          <div style={{ width: '100%', height: '1px', background: 'linear-gradient(90deg, transparent, rgba(194, 157, 89, 0.45), transparent)', margin: '0 auto 18px' }} />

          <div style={{ fontSize: '0.82rem', letterSpacing: '0.07em', color: '#c8ded1', fontWeight: 600, textTransform: 'uppercase', lineHeight: 1.75 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
              <MapPin size={15} color="#e2c286" style={{ flexShrink: 0 }} />
              <span>2nd Flr Brigino General Hospital Bldg, in front of SM San Jose, SJDM Bulacan</span>
            </div>
            <div style={{
              color: '#e2c286',
              fontWeight: 800,
              marginTop: '12px',
              paddingTop: '10px',
              borderTop: '1px solid rgba(194, 157, 89, 0.25)',
              letterSpacing: '0.12em',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px'
            }}>
              <Phone size={15} color="#e2c286" />
              <span>CONTACT US NOW: 0932 432 4742</span>
            </div>
          </div>
        </div>
      </div>
      <div className="login-panel">
        <div className="login-panel-inner">
          <div className="mobile-login-brand">
            <div className="mobile-logo-card">
              <img src="/sparaya-logo.jpg" alt="SPARAYA Wellness and Beauty Center" className="brand-logo brand-logo-mobile" style={{ borderRadius: '50%' }} />
            </div>
          </div>

          {/* PROMINENT CUSTOMER APPOINTMENT BOOKING BANNER */}
          <div className="client-callout-card" style={{
            background: 'linear-gradient(135deg, #f8faf8 0%, #edf6f1 100%)',
            border: '1.5px solid #c4ded0',
            borderRadius: '16px',
            padding: '18px 22px',
            marginBottom: '30px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '14px',
            boxShadow: '0 8px 24px rgba(35, 77, 56, 0.06)'
          }}>
            <div>
              <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#2f6b4e', letterSpacing: '0.1em', display: 'flex', alignItems: 'center', gap: '6px', textTransform: 'uppercase' }}>
                <Sparkles size={14} color="#c29d59" /> ONLINE RESERVATION
              </span>
              <strong style={{ fontSize: '1.08rem', color: '#183324', display: 'block', marginTop: '3px', fontFamily: "'Playfair Display', Georgia, serif" }}>
                Looking to Book an Appointment?
              </strong>
              <p style={{ margin: '3px 0 0', fontSize: '0.86rem', color: '#4b6b58' }}>
                Explore our full massage rituals and reserve online in seconds.
              </p>
            </div>
            <a
              href="#book"
              onClick={(e) => {
                e.preventDefault();
                window.location.hash = '#book';
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                background: 'linear-gradient(135deg, #234d38 0%, #2f6b4e 100%)',
                color: '#ffffff',
                padding: '11px 20px',
                borderRadius: '12px',
                fontSize: '0.92rem',
                fontWeight: 700,
                whiteSpace: 'nowrap',
                textDecoration: 'none',
                boxShadow: '0 4px 16px rgba(35, 77, 56, 0.3)',
                transition: 'all 0.2s ease'
              }}
            >
              Visit Website <ArrowRight size={17} />
            </a>
          </div>

          {captchaStep ? (
            <>
              <div className="login-kicker"><span className="kicker-line" /> SECURITY VERIFICATION</div>
              <h1>Verify <em>access.</em></h1>
              <p className="login-subtitle">
                Hi <strong>{captchaStep.firstName}</strong>, complete the CAPTCHA challenge below before entering the SPARAYA portal.
              </p>

              <form className="login-form" onSubmit={submitCaptcha}>
                <div
                  style={{
                    background: 'var(--bg-card-alt, #f1f6f2)',
                    border: '1.5px solid #c29d59',
                    borderRadius: '16px',
                    padding: '16px',
                    marginBottom: '16px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', gap: '8px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', fontWeight: 800, color: 'var(--brand-primary, #234d38)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      <ShieldCheck size={16} color="#c29d59" /> Human Check
                    </span>
                    <button
                      type="button"
                      onClick={refreshCaptcha}
                      disabled={refreshingCaptcha || loading}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        background: 'var(--bg-card, #ffffff)',
                        color: 'var(--brand-primary, #234d38)',
                        border: '1px solid var(--border-color, #d8e5db)',
                        borderRadius: '8px',
                        padding: '5px 10px',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        cursor: refreshingCaptcha ? 'wait' : 'pointer'
                      }}
                    >
                      <RefreshCw size={13} /> New Code
                    </button>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
                    <img
                      src={captchaStep.captchaImage}
                      alt="Security verification code"
                      style={{
                        width: '220px',
                        height: '56px',
                        borderRadius: '10px',
                        border: '1.5px solid var(--border-color, #d8e5db)',
                        display: 'block',
                        userSelect: 'none'
                      }}
                    />
                  </div>

                  <label className="field-label" style={{ display: 'block', marginBottom: '6px' }}>
                    Enter the 6-character code above
                  </label>
                  <input
                    type="text"
                    value={captchaAnswer}
                    onChange={(e) => setCaptchaAnswer(e.target.value.toUpperCase())}
                    placeholder="e.g. A7K9PM"
                    maxLength={8}
                    required
                    autoFocus
                    autoComplete="off"
                    style={{
                      width: '100%',
                      padding: '12px 14px',
                      borderRadius: '10px',
                      border: '1.5px solid var(--border-color, #d8e5db)',
                      background: 'var(--bg-card, #ffffff)',
                      color: 'var(--text-primary)',
                      fontSize: '1.08rem',
                      fontWeight: 800,
                      letterSpacing: '0.22em',
                      textAlign: 'center',
                      textTransform: 'uppercase'
                    }}
                  />
                </div>

                {error && (
                  <div className="login-error-alert" style={{ marginBottom: '12px' }}>
                    <CircleAlert size={20} style={{ flexShrink: 0 }} />
                    <span>{error}</span>
                  </div>
                )}

                <button className="primary-button login-submit" type="submit" disabled={loading || !captchaAnswer.trim()} style={{ marginTop: '4px' }}>
                  {loading ? 'Verifying...' : 'Verify & Enter Portal'} <ArrowRight size={19} />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCaptchaStep(null);
                    setCaptchaAnswer('');
                    setError('');
                  }}
                  style={{
                    marginTop: '10px',
                    width: '100%',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    background: 'transparent',
                    color: 'var(--text-secondary, #3b5747)',
                    border: '1px solid var(--border-color, #d8e5db)',
                    borderRadius: '10px',
                    padding: '10px 14px',
                    fontSize: '0.86rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  <ArrowLeft size={15} /> Back to Sign In
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="login-kicker"><span className="kicker-line" /> STAFF PORTAL</div>
              <h1>Welcome <em>back.</em></h1>
              <p className="login-subtitle">Sign in to manage your branch operations.</p>
              <form className="login-form" onSubmit={submit}>
                <label className="field-label">Email address</label>
                <div className="input-icon-wrap">
                  <Mail size={19} />
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="owner@sparaya.com" required autoComplete="username" />
                </div>
                <label className="field-label">Password</label>
                <div className="input-icon-wrap">
                  <LockKeyhole size={19} />
                  <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" required autoComplete="current-password" />
                  <button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)} aria-label="Toggle password visibility">
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>

                {error && (
                  <div className="login-error-alert" style={{ marginTop: '14px' }}>
                    <CircleAlert size={20} style={{ flexShrink: 0 }} />
                    <span>{error}</span>
                  </div>
                )}
                <button className="primary-button login-submit" type="submit" disabled={loading} style={{ marginTop: '16px' }}>
                  {loading ? 'Signing in...' : 'Sign in to workspace'} <ArrowRight size={19} />
                </button>
              </form>
            </>
          )}
          <div className="login-legal">Authorized personnel only · Activity may be recorded for security.</div>
        </div>
      </div>
    </div>
  );
}
