import React, { useEffect, useState, useCallback } from 'react';
import { motion, useScroll, AnimatePresence } from 'framer-motion';
import Preloader from './components/Preloader.jsx';
import TacticalCanvas from './components/TacticalCanvas.jsx';
import Navbar from './components/Navbar.jsx';
import HeroSection from './components/HeroSection.jsx';
import SlotsAndBooking from './components/SlotsAndBooking.jsx';
import AuthModal from './components/AuthModal.jsx';
import Dashboard from './components/Dashboard.jsx';
import AdminDashboard from './components/AdminDashboard.jsx';
import TicketPrinterModal from './components/TicketPrinterModal.jsx';
import CountdownSplash from './components/CountdownSplash.jsx';

export default function App() {
  const [loaded, setLoaded] = useState(false);
  const [activeView, setActiveView] = useState(() => {
    if (window.location.pathname === '/admin' || window.location.hash === '#admin') {
      return 'admin';
    }
    return 'home';
  }); // 'home' | 'booking' | 'dashboard' | 'admin'
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('fxa_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('fxa_token') || '');

  const [slots, setSlots] = useState([]);
  const [menu, setMenu] = useState([]);
  const [ticketsLive, setTicketsLive] = useState(false);
  const [googleClientId, setGoogleClientId] = useState('');
  const [showCountdown, setShowCountdown] = useState(() => {
    return new URLSearchParams(window.location.search).get('live') === '1';
  });
  const [bookings, setBookings] = useState([]);
  const [printedTicket, setPrintedTicket] = useState(null);
  const [toast, setToast] = useState('');
  const [pendingBookingAfterAuth, setPendingBookingAfterAuth] = useState(false);
  const trackedRef = React.useRef(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4500);
  };

  const fetchPublicData = useCallback(async () => {
    try {
      const trackParam = !trackedRef.current ? '?track=1' : '';
      trackedRef.current = true;
      const [slotsRes, menuRes, cfgRes] = await Promise.all([
        fetch('/api/slots'),
        fetch('/api/menu'),
        fetch(`/api/config${trackParam}`),
      ]);
      if (slotsRes.ok) {
        const sData = await slotsRes.json();
        setSlots(sData.slots || []);
      }
      if (menuRes.ok) {
        const mData = await menuRes.json();
        setMenu(mData.menu || []);
      }
      if (cfgRes.ok) {
        const cData = await cfgRes.json();
        const isLive = Boolean(cData.ticketsLive);
        setTicketsLive(isLive);
        if (cData.googleClientId) setGoogleClientId(cData.googleClientId);
        const fromGmail = new URLSearchParams(window.location.search).get('live') === '1';
        if (isLive && fromGmail) {
          setShowCountdown(true);
          setActiveView('booking');
        } else if (fromGmail && !isLive) {
          setShowCountdown(false);
        }
      }
    } catch {
      // ignore initial offline error
    }
  }, []);

  const fetchMyBookings = useCallback(async (authToken) => {
    if (!authToken) return;
    try {
      const res = await fetch('/api/bookings/my', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setBookings(data.bookings || []);
      }
    } catch {
      // ignore
    }
  }, []);

  const openSecretAdmin = useCallback(() => {
    window.history.pushState({}, '', '/admin');
    setActiveView('admin');
  }, []);

  useEffect(() => {
    fetchPublicData();
  }, [fetchPublicData]);

  // Stealth Shortcut: Press Spacebar 7 times on desktop (when not typing in an input) -> opens /admin
  useEffect(() => {
    let spaceCount = 0;
    let resetTimer = null;

    const handleKeyDown = (e) => {
      if (e.code !== 'Space') return;
      const tag = (e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) {
        return;
      }
      spaceCount += 1;
      if (resetTimer) clearTimeout(resetTimer);
      if (spaceCount >= 7) {
        spaceCount = 0;
        e.preventDefault();
        openSecretAdmin();
        return;
      }
      resetTimer = setTimeout(() => {
        spaceCount = 0;
      }, 2500);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (resetTimer) clearTimeout(resetTimer);
    };
  }, [openSecretAdmin]);

  useEffect(() => {
    if (token) {
      fetchMyBookings(token);
    }
  }, [token, fetchMyBookings]);

  const handleAuthSuccess = (nextUser, nextToken) => {
    setUser(nextUser);
    setToken(nextToken);
    localStorage.setItem('fxa_user', JSON.stringify(nextUser));
    localStorage.setItem('fxa_token', nextToken);
    showToast(`Signed in as ${nextUser.email}`);
    if (pendingBookingAfterAuth && ticketsLive) {
      setPendingBookingAfterAuth(false);
      setActiveView('booking');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleLogout = () => {
    setUser(null);
    setToken('');
    setBookings([]);
    localStorage.removeItem('fxa_user');
    localStorage.removeItem('fxa_token');
    setActiveView('home');
    showToast('Logged out of Fragzen Arena');
  };

  const handleBookingSuccess = (booking) => {
    setBookings((prev) => [booking, ...prev]);
    fetchPublicData();
    setPrintedTicket(booking);
    showToast(`Payment done! Printing ticket ${booking.bookingCode}`);
  };

  const { scrollYProgress } = useScroll();

  return (
    <div style={{ minHeight: '100vh', position: 'relative' }}>
      {/* Scroll-Driven Dark Red to Electric Blue Progress Rail */}
      <motion.div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          height: 3,
          background: 'linear-gradient(90deg, #ff1e2d, #e2e8f0)',
          transformOrigin: '0%',
          scaleX: scrollYProgress,
          zIndex: 9998,
        }}
      />
      {!loaded && !showCountdown && <Preloader onComplete={() => setLoaded(true)} />}
      {showCountdown && (
        <CountdownSplash
          onComplete={() => {
            setShowCountdown(false);
            setLoaded(true);
            window.history.replaceState({}, '', '/');
          }}
        />
      )}
      <TacticalCanvas />

      <Navbar
        user={user}
        activeView={activeView}
        setActiveView={(id) => {
          if (id === 'booking' && !user) {
            setPendingBookingAfterAuth(true);
            setAuthModalOpen(true);
            return;
          }
          setActiveView(id);
        }}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={handleLogout}
        ticketsLive={ticketsLive}
      />

      <main style={{ position: 'relative', zIndex: 2, minHeight: '70vh', visibility: showCountdown ? 'hidden' : 'visible' }}>
        <AnimatePresence mode="wait">
          {activeView === 'home' && (
            <motion.div
              key="view-home"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <HeroSection
                slots={slots}
                ticketsLive={ticketsLive}
                onBookNow={() => {
                  if (!user) {
                    if (ticketsLive) setPendingBookingAfterAuth(true);
                    setAuthModalOpen(true);
                    return;
                  }
                  if (!ticketsLive) {
                    setActiveView('dashboard');
                  } else {
                    setActiveView('booking');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                }}
                onSecretAdmin={openSecretAdmin}
              />
              {!ticketsLive && (
                <SlotsAndBooking
                  slots={slots}
                  menu={menu}
                  user={user}
                  token={token}
                  ticketsLive={ticketsLive}
                  onRequireAuth={() => setAuthModalOpen(true)}
                  onBookingSuccess={handleBookingSuccess}
                />
              )}
            </motion.div>
          )}

          {activeView === 'booking' && ticketsLive && (
            <motion.div
              key="view-booking"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <SlotsAndBooking
                slots={slots}
                menu={menu}
                user={user}
                token={token}
                ticketsLive={ticketsLive}
                onRequireAuth={() => setAuthModalOpen(true)}
                onBookingSuccess={handleBookingSuccess}
              />
            </motion.div>
          )}

          {activeView === 'dashboard' && user && (
            <motion.div
              key="view-dashboard"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <Dashboard
                user={user}
                bookings={bookings}
                onBookMore={() => setActiveView('booking')}
                onLogout={handleLogout}
              />
            </motion.div>
          )}

          {activeView === 'admin' && (
            <motion.div
              key="view-admin"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <AdminDashboard
                onClose={() => {
                  window.history.pushState({}, '', '/');
                  setActiveView('home');
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
        googleClientId={googleClientId}
      />

      <TicketPrinterModal
        booking={printedTicket}
        onClose={() => {
          setPrintedTicket(null);
          setActiveView('dashboard');
        }}
      />

      {toast && (
        <div
          className="tactical-panel-glow font-mono"
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 150,
            padding: '12px 18px',
            borderRadius: 12,
            fontSize: 12,
            color: '#f8fafc',
          }}
        >
          {toast}
        </div>
      )}

      <footer
        style={{
          position: 'relative',
          zIndex: 2,
          background: '#040406',
          borderTop: '2px solid #ff1e2d',
          padding: '24px 0',
        }}
      >
        <div className="container-xl footer-bar">
          {/* Compact Brand */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                background: '#000000',
                borderRadius: 6,
                width: 38,
                height: 38,
                overflow: 'hidden',
                border: '1px solid rgba(255, 30, 45, 0.65)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <img
                src="/images/fz-emblem.webp"
                alt="Fragzen Arena"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  transform: 'scale(1.25)',
                }}
              />
            </div>
            <div style={{ textAlign: 'left' }}>
              <div className="font-hero" style={{ fontSize: 14, color: '#ffffff', lineHeight: 1.1 }}>
                FRAG<span style={{ color: '#ff1e2d' }}>Z</span>EN ARENA
              </div>
              <div style={{ fontSize: 9, color: '#94a3b8', letterSpacing: '0.14em' }}>
                PLAY • COMPETE • CONQUER
              </div>
            </div>
          </div>

          {/* Compact Links */}
          <div className="footer-links" style={{ fontSize: 12 }}>
            <button
              onClick={() => {
                setActiveView('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              style={{ background: 'transparent', border: 'none', color: '#cbd5e1', fontSize: 12, fontWeight: 600, cursor: 'pointer', padding: 0 }}
            >
              Arena
            </button>
            <button
              onClick={() => {
                setActiveView('booking');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              style={{ background: 'transparent', border: 'none', color: '#cbd5e1', fontSize: 12, fontWeight: 600, cursor: 'pointer', padding: 0 }}
            >
              Book Slot
            </button>
            <a
              href="mailto:fragzenarena@gmail.com"
              style={{ color: '#ff1e2d', fontWeight: 600, textDecoration: 'none' }}
            >
              fragzenarena@gmail.com
            </a>
          </div>

          {/* Copyright & Powered By */}
          <div className="footer-meta">
            <span>© 2026 Fragzen Arena. All Rights Reserved.</span>
            <span className="footer-dot">•</span>
            <span>
              Powered by <strong style={{ color: '#e2e8f0' }}>Maadrip</strong>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
