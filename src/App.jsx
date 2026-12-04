import React, { useCallback, useEffect, useState } from 'react';
import { Flower2, ShieldCheck, LogOut, AlertCircle } from 'lucide-react';
import { api, initializeSecurity } from './api';
import { Toast, Modal, getPageFromHash } from './components/Common';
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';

import { DashboardPage } from './pages/DashboardPage';
import { AppointmentsPage } from './pages/AppointmentsPage';
import { CustomersPage } from './pages/CustomersPage';
import { TherapistsPage } from './pages/TherapistsPage';
import { ServicesPage } from './pages/ServicesPage';
import { InventoryPage } from './pages/InventoryPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { ReportsPage } from './pages/ReportsPage';
import { UsersPage } from './pages/UsersPage';
import { LoginPage } from './pages/LoginPage';
import { BookingPage } from './pages/BookingPage';
import { ChangePasswordModal } from './pages/ChangePasswordModal';

function PageRenderer({ page, user, refreshKey, onChanged, notify, setPage }) {
  const props = { user, refreshKey, onChanged, notify, setPage };
  switch (page) {
    case 'appointments': return <AppointmentsPage {...props} />;
    case 'customers': return <CustomersPage {...props} />;
    case 'therapists': return <TherapistsPage {...props} />;
    case 'services': return <ServicesPage {...props} />;
    case 'inventory': return <InventoryPage {...props} />;
    case 'transactions': return <TransactionsPage {...props} />;
    case 'reports': return <ReportsPage {...props} />;
    case 'users': return <UsersPage {...props} />;
    default: return <DashboardPage {...props} />;
  }
}

const SITE_CLOSED = false;

function App() {
  if (SITE_CLOSED) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        background: 'radial-gradient(circle at 30% 20%, #183827 0%, #0d1712 70%)',
        color: '#f2f7f4',
        textAlign: 'center',
        fontFamily: "'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif"
      }}>
        <div style={{
          width: '140px',
          height: '140px',
          borderRadius: '50%',
          overflow: 'hidden',
          border: '2.5px solid rgba(134, 239, 172, 0.7)',
          boxShadow: '0 16px 40px rgba(0,0,0,0.45)',
          marginBottom: '24px'
        }}>
          <img src="/sparaya-logo.jpg" alt="SPARAYA" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        </div>
        <h1 style={{ fontFamily: 'Georgia, serif', fontSize: 'clamp(1.6rem, 4vw, 2.2rem)', margin: '0 0 12px', color: '#ffffff' }}>
          Temporarily Unavailable
        </h1>
        <p style={{ maxWidth: '420px', color: '#c8ded1', fontSize: '0.98rem', lineHeight: 1.6, margin: 0 }}>
          This website is currently closed for updates and maintenance. Please check back again soon.
        </p>
      </div>
    );
  }

  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const [page, setPageState] = useState(getPageFromHash);
  const [refreshKey, setRefreshKey] = useState(0);
  const [toast, setToast] = useState(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showSignoutModal, setShowSignoutModal] = useState(false);

  const navigate = useCallback((next) => {
    window.location.hash = next;
    setPageState(next);
    setMobileNav(false);
  }, []);

  const [hash, setHash] = useState(() => window.location.hash);

  useEffect(() => {
    const onHashChange = () => {
      setHash(window.location.hash);
      setPageState(getPageFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type });
    window.clearTimeout(notify.timer);
    notify.timer = window.setTimeout(() => setToast(null), 3600);
  }, []);
  const changed = useCallback(() => setRefreshKey((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await initializeSecurity();
        const result = await api('/api/auth/me');
        if (active) setUser(result.user);
      } catch (_error) {
        if (active) setUser(null);
      } finally {
        if (active) setBooting(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const login = async (email, password) => {
    const result = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    if (result.requiresCaptcha) {
      return result;
    }
    setUser(result.user);
    navigate('dashboard');
    notify(`Welcome back, ${result.user.full_name.split(' ')[0]}.`);
    return result;
  };

  const verifyCaptcha = async ({ pendingToken, captchaToken, answer }) => {
    const result = await api('/api/auth/verify-captcha', {
      method: 'POST',
      body: JSON.stringify({ pendingToken, captchaToken, answer })
    });
    setUser(result.user);
    navigate('dashboard');
    notify(`Welcome back, ${result.user.full_name.split(' ')[0]}.`);
    return result;
  };

  const logout = async () => {
    try { await api('/api/auth/logout', { method: 'POST' }); } catch (_error) { /* clear local session */ }
    setUser(null);
    setShowSignoutModal(false);
    navigate('login');
    notify('You have been signed out.');
  };

  const handleRequestSignout = () => {
    setShowSignoutModal(true);
  };

  if (booting) {
    return (
      <div className="boot-screen">
        <div className="brand-mark"><Flower2 size={27} /></div>
        <div className="loading-orbit" />
        <p>Preparing your workspace...</p>
      </div>
    );
  }

  const isBookingPath = window.location.pathname === '/book' || hash === '#book' || hash === '#/book';
  const isLoginPath = hash === '#login' || hash === '#/login';

  if (isBookingPath || (!user && !isLoginPath)) return (
    <>
      <BookingPage notify={notify} />
      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </>
  );
  if (!user) return (
    <>
      <LoginPage onLogin={login} onVerifyCaptcha={verifyCaptcha} notify={notify} />
      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </>
  );

  return (
    <div className="app-shell">
      <Sidebar
        user={user}
        page={page}
        setPage={navigate}
        logout={handleRequestSignout}
        mobileNav={mobileNav}
        setMobileNav={setMobileNav}
        onChangePassword={() => setShowPasswordModal(true)}
      />
      <main className="main-area">
        <Topbar user={user} page={page} setMobileNav={setMobileNav} logout={handleRequestSignout} />
        <div className="page-content">
          <PageRenderer page={page} user={user} refreshKey={refreshKey} onChanged={changed} notify={notify} setPage={navigate} />
        </div>
        <footer className="app-footer">
          <span>© {new Date().getFullYear()} SPARAYA Wellness and Beauty Center</span>
          <span><ShieldCheck size={13} /> Secure management workspace</span>
        </footer>
      </main>
      {showPasswordModal && <ChangePasswordModal onClose={() => setShowPasswordModal(false)} notify={notify} />}
      
      {/* SIGN OUT CONFIRMATION MODAL */}
      {showSignoutModal && (
        <Modal
          title="Sign out confirmation"
          subtitle="Are you sure you want to log out of your workspace?"
          onClose={() => setShowSignoutModal(false)}
        >
          <div style={{ padding: '8px 0 6px' }}>
            <p style={{ color: 'var(--text-secondary, #3b5747)', fontSize: '0.98rem', lineHeight: 1.5, margin: '0 0 20px' }}>
              You will be signed out from your current staff session and returned to the SPARAYA Wellness and Beauty Center sign-in screen.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button
                type="button"
                className="secondary-button"
                onClick={() => setShowSignoutModal(false)}
                style={{ padding: '10px 18px' }}
              >
                Stay signed in
              </button>
              <button
                type="button"
                onClick={logout}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: 'linear-gradient(135deg, #234d38 0%, #2f6b4e 100%)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '10px 20px',
                  fontSize: '0.92rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(35, 77, 56, 0.35)'
                }}
              >
                <LogOut size={16} /> Yes, Sign out
              </button>
            </div>
          </div>
        </Modal>
      )}

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </div>
  );
}

export default App;
