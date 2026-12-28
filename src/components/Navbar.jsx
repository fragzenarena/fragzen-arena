import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutDashboard, LogOut, Mail, Shield, Menu, X } from 'lucide-react';

export default function Navbar({ user, activeView, setActiveView, onOpenAuth, onLogout, ticketsLive }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isOverlay = activeView === 'home';
  const isTransparent = isOverlay && !scrolled && !mobileOpen;

  const navItems = [{ id: 'home', label: 'ARENA' }];
  if (ticketsLive) {
    navItems.push({ id: 'booking', label: 'BOOK SLOT' });
  }

  if (user) {
    navItems.push({ id: 'dashboard', label: 'DASHBOARD' });
  }

  const handleNav = (id) => {
    setActiveView(id);
    setMobileOpen(false);
  };

  return (
    <header
      style={{
        position: isOverlay ? 'fixed' : 'sticky',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 60,
        width: '100%',
        background: isTransparent
          ? 'linear-gradient(180deg, rgba(5, 5, 7, 0.72) 0%, rgba(5, 5, 7, 0) 100%)'
          : 'rgba(5, 5, 7, 0.88)',
        backdropFilter: isTransparent ? 'none' : 'blur(16px)',
        WebkitBackdropFilter: isTransparent ? 'none' : 'blur(16px)',
        borderBottom: isTransparent ? '1px solid transparent' : '1px solid rgba(255, 255, 255, 0.1)',
        transition: 'background 0.25s ease, border-color 0.25s ease, backdrop-filter 0.25s ease',
      }}
    >
      <div
        className="container-xl"
        style={{
          height: 68,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 24,
        }}
      >
        {/* Left: SpaceX-style Clean Emblem + Wordmark */}
        <div
          onClick={() => handleNav('home')}
          style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', flexShrink: 0 }}
        >
          <div
            style={{
              background: '#000000',
              borderRadius: 6,
              width: 36,
              height: 36,
              overflow: 'hidden',
              border: '1px solid rgba(255, 255, 255, 0.22)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <img
              src="/images/fz-emblem.webp"
              alt="FZ Logo"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: 'scale(1.25)',
                display: 'block',
              }}
            />
          </div>
          <span className="font-hero" style={{ fontSize: 16, letterSpacing: '0.16em', color: '#ffffff' }}>
            FRAG<span style={{ color: '#ff1e2d' }}>Z</span>EN ARENA
          </span>
        </div>

        {/* Center-Left Desktop Navigation (SpaceX Ultra-Minimal Uppercase Links) */}
        <nav className="desktop-nav" style={{ flex: 1, justifyContent: 'space-between', alignItems: 'center', gap: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
            {navItems.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  className="font-display"
                  style={{
                    background: 'transparent',
                    color: isActive ? '#ffffff' : 'rgba(255, 255, 255, 0.78)',
                    border: 'none',
                    padding: '6px 2px',
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: '0.15em',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    transition: 'color 0.2s ease',
                  }}
                >
                  {item.id === 'dashboard' && <LayoutDashboard size={13} color="#ff1e2d" />}
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Right: SpaceX-style Thin-Border Translucent Box */}
          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div
                onClick={() => handleNav('dashboard')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '8px 14px',
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.28)',
                  borderRadius: 4,
                  cursor: 'pointer',
                }}
              >
                <span className="font-display" style={{ fontSize: 11, letterSpacing: '0.06em', color: '#f1f5f9' }}>
                  {user.email}
                </span>
              </div>
              <button
                onClick={onLogout}
                className="font-display"
                style={{
                  background: 'rgba(255, 255, 255, 0.04)',
                  color: '#ffffff',
                  border: '1px solid rgba(255, 255, 255, 0.28)',
                  borderRadius: 4,
                  padding: '8px 14px',
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: '0.12em',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <LogOut size={12} color="#ff1e2d" />
                LOGOUT
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="font-display"
              style={{
                background: 'rgba(255, 255, 255, 0.04)',
                color: '#ffffff',
                border: '1px solid rgba(255, 255, 255, 0.34)',
                borderRadius: 4,
                padding: '9px 18px',
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.14em',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                transition: 'background 0.2s ease, border-color 0.2s ease',
              }}
            >
              <span style={{ color: 'rgba(255,255,255,0.68)' }}>25 SLOTS</span>
              <span style={{ width: 1, height: 12, background: 'rgba(255,255,255,0.28)' }} />
              <span>REGISTER / LOGIN</span>
            </button>
          )}
        </nav>

        {/* Mobile Hamburger Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="mobile-hamburger"
          aria-label="Toggle Menu"
          style={{
            width: 42,
            height: 42,
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid rgba(255, 30, 45, 0.45)',
            borderRadius: 6,
            cursor: 'pointer',
          }}
        >
          {mobileOpen ? <X size={20} color="#ff1e2d" /> : <Menu size={20} color="#ffffff" />}
        </button>
      </div>

      {/* Mobile Dropdown Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            style={{
              overflow: 'hidden',
              background: '#050507',
              borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            }}
          >
            <div className="container-xl" style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 12, paddingBottom: 16 }}>
              {navItems.map((item) => {
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.id)}
                    className="font-display"
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '12px 14px',
                      background: isActive ? 'rgba(255, 30, 45, 0.14)' : 'rgba(255,255,255,0.03)',
                      color: isActive ? '#ff1e2d' : '#f1f5f9',
                      border: isActive ? '1px solid rgba(255, 30, 45, 0.5)' : '1px solid rgba(255,255,255,0.08)',
                      borderRadius: 6,
                      fontSize: 13,
                      fontWeight: 700,
                      letterSpacing: '0.1em',
                      cursor: 'pointer',
                    }}
                  >
                    {item.label}
                  </button>
                );
              })}

              {user ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
                  <div
                    className="font-display"
                    style={{
                      fontSize: 12,
                      color: '#f1f5f9',
                      padding: '10px 12px',
                      background: 'rgba(255, 255, 255, 0.04)',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      borderRadius: 6,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <Mail size={14} color="#ff1e2d" />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.email}</span>
                  </div>
                  <button
                    onClick={() => {
                      setMobileOpen(false);
                      onLogout();
                    }}
                    className="font-display"
                    style={{
                      width: '100%',
                      padding: '11px 14px',
                      fontSize: 12,
                      fontWeight: 700,
                      background: 'transparent',
                      color: '#ffffff',
                      border: '1px solid rgba(255, 30, 45, 0.5)',
                      borderRadius: 6,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      cursor: 'pointer',
                    }}
                  >
                    <LogOut size={14} color="#ff1e2d" />
                    LOGOUT
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth();
                  }}
                  className="font-display"
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    fontSize: 13,
                    fontWeight: 700,
                    marginTop: 4,
                    background: '#ff1e2d',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: 6,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    cursor: 'pointer',
                  }}
                >
                  <Shield size={15} />
                  REGISTER / LOGIN
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
