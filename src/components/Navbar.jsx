import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutDashboard, LogOut, Mail, Shield, Menu, X } from 'lucide-react';

export default function Navbar({ user, activeView, setActiveView, onOpenAuth, onLogout, ticketsLive }) {
  const [mobileOpen, setMobileOpen] = useState(false);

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
        position: 'sticky',
        top: 0,
        zIndex: 60,
        width: '100%',
        background: 'rgba(5, 5, 7, 0.92)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        borderBottom: '1px solid rgba(255, 30, 45, 0.32)',
      }}
    >
      <div
        className="container-xl"
        style={{
          height: 70,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}
      >
        {/* Official FZ Emblem Logo */}
        <div
          onClick={() => handleNav('home')}
          style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', flexShrink: 0 }}
        >
          <div
            style={{
              background: '#000000',
              borderRadius: 10,
              width: 48,
              height: 48,
              overflow: 'hidden',
              border: '1px solid rgba(255, 30, 45, 0.75)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 16px rgba(255, 30, 45, 0.35)',
            }}
          >
            <img
              src="/images/fz-emblem.jpg"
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
          <span className="font-hero" style={{ fontSize: 18, letterSpacing: '0.06em', color: '#ffffff' }}>
            FRAG<span style={{ color: '#ff1e2d' }}>Z</span>EN ARENA
          </span>
        </div>

        {/* Center-Right Desktop Navigation (Sharp Underline Tabs, Zero AI Pills) */}
        <nav className="desktop-nav" style={{ gap: 28 }}>
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className="font-display"
                style={{
                  background: 'transparent',
                  color: isActive ? '#ffffff' : '#94a3b8',
                  border: 'none',
                  borderBottom: isActive ? '2px solid #ff1e2d' : '2px solid transparent',
                  padding: '22px 4px',
                  fontSize: 13,
                  fontWeight: 700,
                  letterSpacing: '0.12em',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  transition: 'color 0.2s ease, border-color 0.2s ease',
                }}
              >
                {item.id === 'dashboard' && <LayoutDashboard size={14} color="#ff1e2d" />}
                {item.label}
              </button>
            );
          })}

          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginLeft: 8 }}>
              <div
                onClick={() => handleNav('dashboard')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  padding: '7px 12px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.14)',
                  borderRadius: 6,
                  cursor: 'pointer',
                }}
              >
                <Mail size={13} color="#ff1e2d" />
                <span className="font-display" style={{ fontSize: 12, color: '#f1f5f9' }}>
                  {user.email}
                </span>
              </div>
              <button
                onClick={onLogout}
                className="font-display"
                style={{
                  background: 'transparent',
                  color: '#cbd5e1',
                  border: '1px solid rgba(255, 30, 45, 0.45)',
                  borderRadius: 6,
                  padding: '7px 14px',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <LogOut size={13} color="#ff1e2d" />
                LOGOUT
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="font-display"
              style={{
                marginLeft: 8,
                background: '#ff1e2d',
                color: '#ffffff',
                border: 'none',
                borderRadius: 6,
                padding: '10px 20px',
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: '0.1em',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 7,
                boxShadow: '0 0 20px rgba(255, 30, 45, 0.4)',
              }}
            >
              <Shield size={14} />
              REGISTER / LOGIN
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
