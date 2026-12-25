import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail,
  Ticket,
  Coffee,
  Users,
  CheckCircle2,
  Eye,
  X,
  LogOut,
  Lock,
} from 'lucide-react';

export default function Dashboard({ user, bookings, onBookMore, onLogout }) {
  const [previewBooking, setPreviewBooking] = useState(null);

  return (
    <section
      style={{
        position: 'relative',
        zIndex: 2,
        minHeight: 'calc(100vh - 120px)',
        paddingTop: 32,
        paddingBottom: 80,
        backgroundImage: 'url(/images/hero-arena.webp)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, rgba(5,5,7,0.78) 0%, rgba(5,5,7,0.94) 100%)',
          zIndex: 0,
        }}
      />
      <div className="container-xl" style={{ position: 'relative', zIndex: 2 }}>
      {/* Header Bar with Gaming Character Banner */}
      <div
        className="armor-plate-gold"
        style={{
          position: 'relative',
          overflow: 'hidden',
          padding: 26,
          marginBottom: 28,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <img
          src="/images/character-duo.webp"
          alt="Fragzen Arena Player Dashboard"
          loading="lazy"
          decoding="async"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center 20%',
            opacity: 0.35,
            zIndex: 0,
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(90deg, rgba(5,5,7,0.92) 0%, rgba(5,5,7,0.55) 100%)',
            zIndex: 1,
          }}
        />
        <div style={{ position: 'relative', zIndex: 2 }}>
          <div className="font-display" style={{ fontSize: 11, fontWeight: 700, color: '#ff1e2d', letterSpacing: '0.16em' }}>
            PLAYER COMMAND CENTER
          </div>
          <h2 className="font-hero" style={{ fontSize: 'clamp(24px, 4vw, 34px)', marginTop: 4 }}>
            WELCOME, <span style={{ color: '#ff1e2d' }}>{user.name.toUpperCase()}</span>
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6, fontSize: 13, color: '#cbd5e1' }}>
            <Mail size={14} color="#ff1e2d" />
            <span>Synced Gmail: {user.email}</span>
          </div>
        </div>

        <div style={{ position: 'relative', zIndex: 2, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {bookings.length === 0 ? (
            <button
              onClick={onBookMore}
              className="btn-primary font-display"
              style={{
                padding: '11px 18px',
                borderRadius: 10,
                fontSize: 12,
                cursor: 'pointer',
              }}
            >
              BOOK SQUAD SLOT
            </button>
          ) : (
            <div
              className="font-display"
              style={{
                padding: '11px 16px',
                borderRadius: 10,
                fontSize: 12,
                fontWeight: 700,
                background: 'rgba(34, 197, 94, 0.12)',
                border: '1px solid rgba(34, 197, 94, 0.35)',
                color: '#22c55e',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Lock size={14} />
              1 SQUAD PASS PER ACCOUNT
            </div>
          )}
          <button
            onClick={onLogout}
            className="btn-secondary font-mono"
            style={{
              padding: '11px 16px',
              borderRadius: 10,
              fontSize: 12,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <LogOut size={15} color="#ff4d00" />
            LOGOUT
          </button>
        </div>
      </div>

      {/* Bookings Grid */}
      {bookings.length === 0 ? (
        <div
          className="armor-plate"
          style={{
            position: 'relative',
            overflow: 'hidden',
            padding: '56px 28px',
            textAlign: 'center',
          }}
        >
          <img
            src="/images/prize-trophy.webp"
            alt="Fragzen Arena Prize Pool"
            loading="lazy"
            decoding="async"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: 0.35,
              zIndex: 0,
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(180deg, rgba(5,5,7,0.65) 0%, rgba(5,5,7,0.92) 100%)',
              zIndex: 1,
            }}
          />
          <div style={{ position: 'relative', zIndex: 2 }}>
            <Ticket size={42} color="#ff1e2d" style={{ margin: '0 auto 14px' }} />
            <h3 className="font-hero" style={{ fontSize: 26, marginBottom: 8 }}>
              NO ACTIVE SQUAD BOOKINGS YET
            </h3>
            <p style={{ fontSize: 14, color: '#e2e8f0', maxWidth: 480, margin: '0 auto 22px' }}>
              Reserve a 4-player PUBG squad slot in Bengaluru for ₹2,000 (complimentary meal included) and get your pass in Gmail.
            </p>
            <button
              onClick={onBookMore}
              className="btn-primary font-display"
              style={{ padding: '14px 28px', fontSize: 13 }}
            >
              BOOK YOUR FIRST SLOT
            </button>
          </div>
        </div>
      ) : (
        <div className="responsive-2col">
          {bookings.map((b) => (
            <motion.div
              key={b.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              className="tactical-panel-glow"
              style={{ borderRadius: 20, padding: 24, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <span
                    className="font-mono"
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      padding: '5px 10px',
                      borderRadius: 8,
                      background: 'rgba(255, 77, 0, 0.16)',
                      color: '#ff4d00',
                    }}
                  >
                    {b.bookingCode}
                  </span>
                  <span
                    className="font-mono"
                    style={{
                      fontSize: 11,
                      color: '#22c55e',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    <CheckCircle2 size={14} /> PAID ₹{b.totalAmount}
                  </span>
                </div>

                <h3 className="font-display" style={{ fontSize: 20, fontWeight: 800, marginBottom: 4 }}>
                  {b.squadName}
                </h3>
                <div className="font-mono" style={{ fontSize: 12, color: '#00f0ff', marginBottom: 14 }}>
                  {b.slotLabel} • {b.date}
                </div>

                {/* Players */}
                <div
                  style={{
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid rgba(255,255,255,0.06)',
                    borderRadius: 12,
                    padding: 12,
                    marginBottom: 14,
                  }}
                >
                  <div className="font-mono" style={{ fontSize: 10, color: '#94a3b8', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Users size={12} color="#ff4d00" /> 4-PLAYER ROSTER
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: 12 }}>
                    {b.players.map((p, idx) => (
                      <div key={idx} style={{ color: '#e2e8f0' }}>
                        {p.name} <span style={{ color: '#ff9500' }}>({p.pubgId})</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Food */}
                {b.foodItems && b.foodItems.length > 0 && (
                  <div
                    style={{
                      background: 'rgba(0, 240, 255, 0.05)',
                      border: '1px solid rgba(0, 240, 255, 0.18)',
                      borderRadius: 12,
                      padding: 12,
                      marginBottom: 14,
                    }}
                  >
                    <div className="font-mono" style={{ fontSize: 10, color: '#00f5d4', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
                      <Coffee size={12} /> SQUAD MEAL PASS
                    </div>
                    {b.foodItems.map((f) => (
                      <div key={f.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#cbd5e1' }}>
                        <span>{f.name}</span>
                        <span style={{ color: f.extraPrice > 0 ? '#f2a900' : '#22c55e' }}>
                          {f.extraPrice > 0 ? `+₹${f.extraPrice}` : 'INCLUDED'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="font-mono" style={{ fontSize: 11, color: '#94a3b8', marginBottom: 16 }}>
                  Gmail Status:{' '}
                  <span style={{ color: b.emailStatus?.sent ? '#22c55e' : '#ff9500' }}>
                    {b.emailStatus?.sent ? 'Delivered to Gmail' : 'In-App Receipt Ready'}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  onClick={() => setPreviewBooking(b)}
                  className="btn-secondary font-mono"
                  style={{
                    flex: 1,
                    padding: '10px 12px',
                    borderRadius: 10,
                    fontSize: 12,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                  }}
                >
                  <Eye size={14} color="#ff1e2d" />
                  VIEW GMAIL RECEIPT
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Gmail Receipt Preview Modal */}
      <AnimatePresence>
        {previewBooking && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 120,
              background: 'rgba(5,5,7,0.88)',
              backdropFilter: 'blur(10px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 20,
            }}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="tactical-panel"
              style={{
                width: '100%',
                maxWidth: 680,
                maxHeight: '90vh',
                overflowY: 'auto',
                borderRadius: 20,
                padding: 24,
                position: 'relative',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div>
                  <div className="font-mono" style={{ fontSize: 11, color: '#00f0ff' }}>
                    GMAIL DISPATCH PREVIEW • TO: {previewBooking.userEmail}
                  </div>
                  <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
                    {previewBooking.emailStatus?.note}
                  </div>
                </div>
                <button
                  onClick={() => setPreviewBooking(null)}
                  style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
                >
                  <X size={22} />
                </button>
              </div>

              <div
                dangerouslySetInnerHTML={{ __html: previewBooking.emailHtml }}
                style={{ borderRadius: 14, overflow: 'hidden' }}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </section>
  );
}
