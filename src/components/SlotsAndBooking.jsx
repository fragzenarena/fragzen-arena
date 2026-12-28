import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import {
  Users,
  Calendar,
  Coffee,
  CheckCircle2,
  Mail,
  ShieldCheck,
  X,
  Loader2,
  Smartphone,
} from 'lucide-react';

export default function SlotsAndBooking({
  slots,
  menu,
  user,
  token,
  onRequireAuth,
  onBookingSuccess,
  showMenuOnly = false,
  onSwitchToBooking,
  ticketsLive = false,
}) {
  const [selectedSlotId, setSelectedSlotId] = useState(slots[0]?.id || '');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [squadName, setSquadName] = useState('');
  const [players, setPlayers] = useState([
    { name: '', pubgId: '' },
    { name: '', pubgId: '' },
    { name: '', pubgId: '' },
    { name: '', pubgId: '' },
  ]);
  const [selectedDishId, setSelectedDishId] = useState('');
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [utr, setUtr] = useState('');
  const [upiConfig, setUpiConfig] = useState({ upiId: 'fragzen.arena@upi', upiName: 'Fragzen Arena', ticketsLive });
  const [wlMsg, setWlMsg] = useState('');
  const [wlBusy, setWlBusy] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.upiId) setUpiConfig(d);
      })
      .catch(() => {});
  }, []);

  const handleJoinWaitlist = async () => {
    if (!user || !token) {
      onRequireAuth();
      return;
    }
    setWlBusy(true);
    setWlMsg('');
    setError('');
    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to join waitlist');
      setWlMsg(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setWlBusy(false);
    }
  };

  const selectedSlot = slots.find((s) => s.id === selectedSlotId) || slots[0];
  const selectedDish = menu.find((m) => m.id === selectedDishId) || null;
  const extraPrice = selectedDish?.extraPrice || 0;
  const grandTotal = 2000 + extraPrice;

  const handleOpenPayment = (e) => {
    e.preventDefault();
    setError('');
    if (!user || !token) {
      onRequireAuth();
      return;
    }
    if (!squadName.trim()) {
      setError('Enter your PUBG Squad Name.');
      return;
    }
    for (let i = 0; i < 4; i++) {
      if (!players[i].name.trim() || !players[i].pubgId.trim()) {
        setError(`Please fill in Player ${i + 1} Name and PUBG Character ID.`);
        return;
      }
    }
    if (!selectedDish) {
      setError('Please select 1 compulsory meal option (Sandwiches, Burgers, or Pizzas) for your squad.');
      return;
    }
    setPaymentModalOpen(true);
  };

  const upiUri = `upi://pay?pa=${encodeURIComponent(upiConfig.upiId)}&pn=${encodeURIComponent(upiConfig.upiName)}&am=${grandTotal}&cu=INR&tn=${encodeURIComponent(`Fragzen Squad ${squadName || 'Booking'}`)}`;

  const handleConfirmPayment = async () => {
    if (!utr.trim() || utr.trim().length < 6) {
      setError('Please enter your UPI Transaction / UTR ID after scanning & paying.');
      return;
    }
    setProcessingPayment(true);
    setError('');
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          slotId: selectedSlot.id,
          date,
          squadName,
          players,
          foodItems: selectedDish ? [{ id: selectedDish.id, qty: 1 }] : [],
          paymentMethod: 'UPI QR Scanner',
          utr: utr.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Payment failed');
      }
      setUtr('');
      setPaymentModalOpen(false);
      onBookingSuccess(data.booking);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessingPayment(false);
    }
  };

  const isLive = Boolean(ticketsLive && upiConfig.ticketsLive);

  if (!isLive) {
    return (
      <section
        style={{
          position: 'relative',
          zIndex: 2,
          paddingTop: 40,
          paddingBottom: 72,
          background: '#050507',
        }}
      >
        <div className="container-xl" style={{ position: 'relative', zIndex: 2 }}>
          <div className="armor-plate-gold" style={{ maxWidth: 620, margin: '0 auto', overflow: 'hidden', textAlign: 'center' }}>
            <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', overflow: 'hidden' }}>
              <img
                src="/images/character-duo.webp"
                alt="Fragzen Arena Squad"
                loading="lazy"
                decoding="async"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: 'center 18%',
                  display: 'block',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(180deg, transparent 45%, rgba(12, 7, 9, 0.96) 100%)',
                }}
              />
            </div>
            <div style={{ padding: '16px 24px 28px' }}>
            <div className="font-display" style={{ fontSize: 11, fontWeight: 700, color: '#ff1e2d', letterSpacing: '0.16em' }}>
              PRE-LAUNCH WAITLIST • 25 SQUAD SLOTS
            </div>
            <h2 className="font-hero" style={{ fontSize: 'clamp(28px, 4.5vw, 40px)', marginTop: 6, marginBottom: 10 }}>
              {user ? 'YOU ARE ON THE WAITLIST!' : 'REGISTER FIRST TO JOIN WAITLIST'}
            </h2>

            {!user ? (
              <>
                <p style={{ fontSize: 14, color: '#cbd5e1', lineHeight: 1.65, marginBottom: 22 }}>
                  Tickets for the 4-Match Most-Kills Championship (₹2,000 for 4 Players • Complimentary Meal Included) are opening soon. Register your account with your Mobile Number &amp; Gmail first — you&apos;ll be added to the Priority Waitlist automatically!
                </p>
                <button
                  type="button"
                  onClick={onRequireAuth}
                  className="btn-primary font-display"
                  style={{ padding: '15px 30px', fontSize: 14, letterSpacing: '0.08em' }}
                >
                  REGISTER NOW TO JOIN WAITLIST
                </button>
              </>
            ) : (
              <>
                <div
                  style={{
                    padding: '16px 18px',
                    borderRadius: 12,
                    background: 'rgba(34, 197, 94, 0.14)',
                    border: '1px solid rgba(34, 197, 94, 0.45)',
                    color: '#86efac',
                    fontSize: 14,
                    lineHeight: 1.6,
                    marginBottom: 18,
                  }}
                >
                  <strong>Registration &amp; Waitlist Confirmed!</strong>
                  <div
                    style={{
                      margin: '10px auto',
                      padding: '8px 12px',
                      borderRadius: 8,
                      background: 'rgba(5, 5, 8, 0.58)',
                      border: '1px solid rgba(134, 239, 172, 0.35)',
                      color: '#ffffff',
                      fontWeight: 700,
                      fontSize: 'clamp(10px, 3vw, 14px)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      maxWidth: '100%',
                      boxSizing: 'border-box',
                    }}
                    title={user.email}
                  >
                    {user.email}
                  </div>
                  Locked on the priority waitlist. Once tickets go live, we will update you immediately!
                </div>
                {wlMsg && (
                  <div style={{ fontSize: 13, color: '#cbd5e1', marginBottom: 14 }}>{wlMsg}</div>
                )}
                {error && (
                  <div style={{ fontSize: 12, color: '#fca5a5', marginBottom: 14 }}>{error}</div>
                )}
                <button
                  type="button"
                  onClick={handleJoinWaitlist}
                  disabled={wlBusy}
                  className="btn-secondary font-display"
                  style={{ padding: '11px 22px', fontSize: 12, fontWeight: 700 }}
                >
                  {wlBusy ? 'CHECKING...' : 'RESEND WAITLIST CONFIRMATION'}
                </button>
              </>
            )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      style={{
        position: 'relative',
        zIndex: 2,
        paddingTop: 56,
        paddingBottom: 80,
        backgroundImage: 'url(/images/character-duo.webp)',
        backgroundSize: 'cover',
        backgroundPosition: 'center top',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, rgba(3,4,8,0.72) 0%, rgba(8,6,16,0.58) 50%, rgba(3,4,8,0.84) 100%)',
          zIndex: 0,
        }}
      />
      <div className="container-xl" style={{ position: 'relative', zIndex: 2 }}>
        <div style={{ marginBottom: 28 }}>
          <div className="font-mono" style={{ fontSize: 12, color: '#ff1e38', letterSpacing: '0.18em' }}>
            25 SQUAD SLOTS • 4 MATCHES (MOST KILLS WINS) • ₹2,000 / 4 PLAYERS
          </div>
          <h2 className="font-display" style={{ fontSize: 'clamp(26px, 4vw, 38px)', fontWeight: 800, marginTop: 6 }}>
            LOCK YOUR <span className="gradient-text">PUBG SLOT</span> &amp; MEAL PASS
          </h2>
        </div>

      <form onSubmit={handleOpenPayment}>
        <div className="responsive-2col">
          {/* Left: Slot + 4 Players */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            {/* 1. Select Slot */}
            <div className="tactical-panel" style={{ borderRadius: 4, borderTop: '2px solid #ff1e2d', padding: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
                <h3 className="font-display" style={{ fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Calendar size={18} color="#ff4d00" /> 1. SELECT MATCH LOBBY
                </h3>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="input-field"
                  style={{ width: 'auto', padding: '6px 10px', fontSize: 12 }}
                  required
                />
              </div>

              <div style={{ display: 'grid', gap: 10 }}>
                {slots.map((slot) => {
                  const active = slot.id === selectedSlot?.id;
                  const isLive = Boolean(ticketsLive && upiConfig.ticketsLive);

  if (!isLive) {
    return (
      <section
        style={{
          position: 'relative',
          zIndex: 2,
          paddingTop: 40,
          paddingBottom: 72,
          background: '#050507',
        }}
      >
        <div className="container-xl" style={{ position: 'relative', zIndex: 2 }}>
          <div className="armor-plate-gold" style={{ maxWidth: 620, margin: '0 auto', overflow: 'hidden', textAlign: 'center' }}>
            <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', overflow: 'hidden' }}>
              <img
                src="/images/character-duo.webp"
                alt="Fragzen Arena Squad"
                loading="lazy"
                decoding="async"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: 'center 18%',
                  display: 'block',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(180deg, transparent 45%, rgba(12, 7, 9, 0.96) 100%)',
                }}
              />
            </div>
            <div style={{ padding: '16px 24px 28px' }}>
            <div className="font-display" style={{ fontSize: 11, fontWeight: 700, color: '#ff1e2d', letterSpacing: '0.16em' }}>
              PRE-LAUNCH WAITLIST • 25 SQUAD SLOTS
            </div>
            <h2 className="font-hero" style={{ fontSize: 'clamp(28px, 4.5vw, 40px)', marginTop: 6, marginBottom: 10 }}>
              {user ? 'YOU ARE ON THE WAITLIST!' : 'REGISTER FIRST TO JOIN WAITLIST'}
            </h2>

            {!user ? (
              <>
                <p style={{ fontSize: 14, color: '#cbd5e1', lineHeight: 1.65, marginBottom: 22 }}>
                  Tickets for the 4-Match Most-Kills Championship (₹2,000 for 4 Players • Complimentary Meal Included) are opening soon. Register your account with your Mobile Number &amp; Gmail first — you&apos;ll be added to the Priority Waitlist automatically!
                </p>
                <button
                  type="button"
                  onClick={onRequireAuth}
                  className="btn-primary font-display"
                  style={{ padding: '15px 30px', fontSize: 14, letterSpacing: '0.08em' }}
                >
                  REGISTER NOW TO JOIN WAITLIST
                </button>
              </>
            ) : (
              <>
                <div
                  style={{
                    padding: '16px 18px',
                    borderRadius: 12,
                    background: 'rgba(34, 197, 94, 0.14)',
                    border: '1px solid rgba(34, 197, 94, 0.45)',
                    color: '#86efac',
                    fontSize: 14,
                    lineHeight: 1.6,
                    marginBottom: 18,
                  }}
                >
                  <strong>Registration &amp; Waitlist Confirmed!</strong>
                  <div
                    style={{
                      margin: '10px auto',
                      padding: '8px 12px',
                      borderRadius: 8,
                      background: 'rgba(5, 5, 8, 0.58)',
                      border: '1px solid rgba(134, 239, 172, 0.35)',
                      color: '#ffffff',
                      fontWeight: 700,
                      fontSize: 'clamp(10px, 3vw, 14px)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      maxWidth: '100%',
                      boxSizing: 'border-box',
                    }}
                    title={user.email}
                  >
                    {user.email}
                  </div>
                  Locked on the priority waitlist. Once tickets go live, we will update you immediately!
                </div>
                {wlMsg && (
                  <div style={{ fontSize: 13, color: '#cbd5e1', marginBottom: 14 }}>{wlMsg}</div>
                )}
                {error && (
                  <div style={{ fontSize: 12, color: '#fca5a5', marginBottom: 14 }}>{error}</div>
                )}
                <button
                  type="button"
                  onClick={handleJoinWaitlist}
                  disabled={wlBusy}
                  className="btn-secondary font-display"
                  style={{ padding: '11px 22px', fontSize: 12, fontWeight: 700 }}
                >
                  {wlBusy ? 'CHECKING...' : 'RESEND WAITLIST CONFIRMATION'}
                </button>
              </>
            )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
                    <div
                      key={slot.id}
                      onClick={() => setSelectedSlotId(slot.id)}
                      style={{
                        padding: 14,
                        borderRadius: 12,
                        cursor: 'pointer',
                        border: active ? '1px solid #ff4d00' : '1px solid rgba(255,255,255,0.08)',
                        background: active ? 'rgba(255, 77, 0, 0.12)' : 'rgba(255,255,255,0.02)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 10,
                        transition: 'all 0.2s ease',
                      }}
                    >
                      <div>
                        <div className="font-display" style={{ fontSize: 13, fontWeight: 700 }}>
                          {slot.title}
                        </div>
                        <div className="font-mono" style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>
                          {slot.time} • {slot.zone}
                        </div>
                        <div className="font-mono" style={{ fontSize: 11, color: '#ff9500', marginTop: 2 }}>
                          🏆 {slot.prizePool}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div className="font-mono" style={{ fontSize: 12, color: '#00f0ff', fontWeight: 700 }}>
                          {slot.remainingSquads ?? slot.maxSquads}/{slot.maxSquads} LEFT
                        </div>
                        <div className="font-mono" style={{ fontSize: 11, color: '#ff9500' }}>
                          ₹2,000
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 2. Squad Roster */}
            <div className="tactical-panel" style={{ borderRadius: 4, borderTop: '2px solid #ff1e2d', padding: 24 }}>
              <h3 className="font-display" style={{ fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                <Users size={18} color="#ff4d00" /> 2. 4-PLAYER SQUAD ROSTER
              </h3>

              <div style={{ marginBottom: 16 }}>
                <label className="font-mono" style={{ fontSize: 11, color: '#94a3b8', display: 'block', marginBottom: 6 }}>
                  SQUAD / CLAN NAME
                </label>
                <input
                  type="text"
                  placeholder="e.g. FRAGZEN PREDATORS"
                  value={squadName}
                  onChange={(e) => setSquadName(e.target.value)}
                  className="input-field"
                />
              </div>

              <div style={{ display: 'grid', gap: 10 }}>
                {players.map((player, idx) => (
                  <div
                    key={idx}
                    className="player-row-grid"
                    style={{
                      padding: 12,
                      borderRadius: 4,
                      background: 'rgba(255,255,255,0.025)',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderLeft: '2px solid #ff1e2d',
                    }}
                  >
                    <input
                      type="text"
                      placeholder={`Player ${idx + 1} Name`}
                      value={player.name}
                      onChange={(e) => {
                        const copy = [...players];
                        copy[idx].name = e.target.value;
                        setPlayers(copy);
                      }}
                      className="input-field"
                      style={{ padding: '9px 12px', fontSize: 13 }}
                    />
                    <input
                      type="text"
                      placeholder={`PUBG ID / IGN #${idx + 1}`}
                      value={player.pubgId}
                      onChange={(e) => {
                        const copy = [...players];
                        copy[idx].pubgId = e.target.value;
                        setPlayers(copy);
                      }}
                      className="input-field"
                      style={{ padding: '9px 12px', fontSize: 13 }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Compulsory 1-of-3 Squad Meal Choice + Main Bill */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            <div className="tactical-panel" style={{ borderRadius: 4, borderTop: '2px solid #ff1e2d', padding: 24 }}>
              <h3 className="font-display" style={{ fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <Coffee size={18} color="#ff1e38" /> 3. CHOOSE SQUAD MEAL (COMPULSORY)
              </h3>
              <p style={{ fontSize: 12, color: '#94a3b8', marginBottom: 16 }}>
                Select 1 option for your squad. <strong style={{ color: '#22c55e' }}>Sandwiches</strong> are covered inside your ₹2,000 ticket; Burgers &amp; Pizzas carry an upgrade charge.
              </p>

              <div style={{ display: 'grid', gap: 12 }}>
                {menu.map((item) => {
                  const active = selectedDishId === item.id;
                  const isLive = Boolean(ticketsLive && upiConfig.ticketsLive);

  if (!isLive) {
    return (
      <section
        style={{
          position: 'relative',
          zIndex: 2,
          paddingTop: 40,
          paddingBottom: 72,
          background: '#050507',
        }}
      >
        <div className="container-xl" style={{ position: 'relative', zIndex: 2 }}>
          <div className="armor-plate-gold" style={{ maxWidth: 620, margin: '0 auto', overflow: 'hidden', textAlign: 'center' }}>
            <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', overflow: 'hidden' }}>
              <img
                src="/images/character-duo.webp"
                alt="Fragzen Arena Squad"
                loading="lazy"
                decoding="async"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: 'center 18%',
                  display: 'block',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(180deg, transparent 45%, rgba(12, 7, 9, 0.96) 100%)',
                }}
              />
            </div>
            <div style={{ padding: '16px 24px 28px' }}>
            <div className="font-display" style={{ fontSize: 11, fontWeight: 700, color: '#ff1e2d', letterSpacing: '0.16em' }}>
              PRE-LAUNCH WAITLIST • 25 SQUAD SLOTS
            </div>
            <h2 className="font-hero" style={{ fontSize: 'clamp(28px, 4.5vw, 40px)', marginTop: 6, marginBottom: 10 }}>
              {user ? 'YOU ARE ON THE WAITLIST!' : 'REGISTER FIRST TO JOIN WAITLIST'}
            </h2>

            {!user ? (
              <>
                <p style={{ fontSize: 14, color: '#cbd5e1', lineHeight: 1.65, marginBottom: 22 }}>
                  Tickets for the 4-Match Most-Kills Championship (₹2,000 for 4 Players • Complimentary Meal Included) are opening soon. Register your account with your Mobile Number &amp; Gmail first — you&apos;ll be added to the Priority Waitlist automatically!
                </p>
                <button
                  type="button"
                  onClick={onRequireAuth}
                  className="btn-primary font-display"
                  style={{ padding: '15px 30px', fontSize: 14, letterSpacing: '0.08em' }}
                >
                  REGISTER NOW TO JOIN WAITLIST
                </button>
              </>
            ) : (
              <>
                <div
                  style={{
                    padding: '16px 18px',
                    borderRadius: 12,
                    background: 'rgba(34, 197, 94, 0.14)',
                    border: '1px solid rgba(34, 197, 94, 0.45)',
                    color: '#86efac',
                    fontSize: 14,
                    lineHeight: 1.6,
                    marginBottom: 18,
                  }}
                >
                  <strong>Registration &amp; Waitlist Confirmed!</strong>
                  <div
                    style={{
                      margin: '10px auto',
                      padding: '8px 12px',
                      borderRadius: 8,
                      background: 'rgba(5, 5, 8, 0.58)',
                      border: '1px solid rgba(134, 239, 172, 0.35)',
                      color: '#ffffff',
                      fontWeight: 700,
                      fontSize: 'clamp(10px, 3vw, 14px)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      maxWidth: '100%',
                      boxSizing: 'border-box',
                    }}
                    title={user.email}
                  >
                    {user.email}
                  </div>
                  Locked on the priority waitlist. Once tickets go live, we will update you immediately!
                </div>
                {wlMsg && (
                  <div style={{ fontSize: 13, color: '#cbd5e1', marginBottom: 14 }}>{wlMsg}</div>
                )}
                {error && (
                  <div style={{ fontSize: 12, color: '#fca5a5', marginBottom: 14 }}>{error}</div>
                )}
                <button
                  type="button"
                  onClick={handleJoinWaitlist}
                  disabled={wlBusy}
                  className="btn-secondary font-display"
                  style={{ padding: '11px 22px', fontSize: 12, fontWeight: 700 }}
                >
                  {wlBusy ? 'CHECKING...' : 'RESEND WAITLIST CONFIRMATION'}
                </button>
              </>
            )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedDishId(item.id)}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 12,
                        padding: 14,
                        cursor: 'pointer',
                        background: active ? 'rgba(255, 30, 56, 0.16)' : 'rgba(255,255,255,0.03)',
                        border: active ? '1px solid #ff1e38' : '1px solid rgba(59,130,246,0.28)',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 14, fontWeight: 700 }}>{item.name}</div>
                        <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 3 }}>{item.description}</div>
                      </div>

                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <span
                          className="font-mono"
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            padding: '5px 10px',
                            background: item.extraPrice === 0 ? 'rgba(34, 197, 94, 0.14)' : 'rgba(242, 169, 0, 0.14)',
                            color: item.extraPrice === 0 ? '#22c55e' : '#f2a900',
                            border: item.extraPrice === 0 ? '1px solid rgba(34, 197, 94, 0.4)' : '1px solid rgba(242, 169, 0, 0.4)',
                          }}
                        >
                          {item.extraPrice === 0 ? 'INCLUDED' : `+₹${item.extraPrice}`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Unified Main Bill Summary */}
            <div className="tactical-panel-glow" style={{ borderRadius: 4, borderTop: '2px solid #ff1e2d', padding: 24 }}>
              <div className="font-mono" style={{ fontSize: 11, color: '#3b82f6', marginBottom: 12 }}>
                CHECKOUT SUMMARY
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 8 }}>
                <span style={{ color: '#cbd5e1' }}>4-Player Ticket (Complimentary Meal Included)</span>
                <span className="font-mono">₹2,000</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 14 }}>
                <span style={{ color: '#cbd5e1' }}>
                  Meal Choice: {selectedDish ? selectedDish.name : 'Not selected'}
                </span>
                <span className="font-mono" style={{ color: extraPrice === 0 ? '#22c55e' : '#f2a900' }}>
                  {selectedDish ? (extraPrice === 0 ? 'INCLUDED' : `+₹${extraPrice}`) : '—'}
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingTop: 14,
                  borderTop: '1px solid rgba(255,255,255,0.1)',
                  marginBottom: 18,
                }}
              >
                <span className="font-display" style={{ fontSize: 16, fontWeight: 700 }}>
                  TOTAL PAYABLE
                </span>
                <span className="font-display" style={{ fontSize: 28, fontWeight: 900, color: '#ff4d00' }}>
                  ₹{grandTotal}
                </span>
              </div>

              {error && (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'rgba(239, 68, 68, 0.14)',
                    border: '1px solid rgba(239, 68, 68, 0.4)',
                    color: '#fca5a5',
                    fontSize: 12,
                    marginBottom: 14,
                  }}
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="btn-primary font-display"
                style={{
                  width: '100%',
                  padding: '15px 20px',
                  borderRadius: 12,
                  fontSize: 14,
                  letterSpacing: '0.08em',
                }}
              >
                {user ? `PROCEED TO PAY ₹${grandTotal}` : 'SIGN IN WITH GMAIL TO BOOK'}
              </button>

              <div
                className="font-mono"
                style={{
                  fontSize: 11,
                  color: '#94a3b8',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  marginTop: 12,
                }}
              >
                <Mail size={13} color="#00f0ff" />
                Instant confirmation & pass sent to {user ? user.email : 'your Gmail'}
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* Direct Payment Gateway Modal */}
      <AnimatePresence>
        {paymentModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 100,
              background: 'rgba(5, 5, 7, 0.85)',
              backdropFilter: 'blur(10px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 20,
            }}
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              className="tactical-panel-glow"
              style={{ width: '100%', maxWidth: 480, borderRadius: 22, padding: 28, position: 'relative' }}
            >
              <button
                onClick={() => setPaymentModalOpen(false)}
                style={{
                  position: 'absolute',
                  top: 18,
                  right: 18,
                  background: 'transparent',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                }}
              >
                <X size={20} />
              </button>

              <div className="font-display" style={{ fontSize: 11, fontWeight: 700, color: '#ff1e2d', letterSpacing: '0.16em' }}>
                SCAN &amp; PAY VIA UPI
              </div>
              <h3 className="font-hero" style={{ fontSize: 24, marginTop: 4, marginBottom: 14 }}>
                PAY ₹{grandTotal} • {squadName}
              </h3>

              {/* Live Scannable UPI QR Code */}
              <div
                style={{
                  background: '#ffffff',
                  borderRadius: 14,
                  padding: 16,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  marginBottom: 16,
                }}
              >
                <QRCodeSVG value={upiUri} size={180} level="M" />
                <div style={{ color: '#050507', fontSize: 12, fontWeight: 700, marginTop: 10 }}>
                  UPI ID: {upiConfig.upiId}
                </div>
                <div style={{ color: '#475569', fontSize: 11, marginTop: 2 }}>
                  GPay • PhonePe • Paytm • BHIM
                </div>
              </div>

              <a
                href={upiUri}
                className="btn-secondary font-display"
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  fontSize: 12,
                  fontWeight: 700,
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  marginBottom: 14,
                }}
              >
                <Smartphone size={15} color="#ff1e2d" />
                TAP TO PAY IN UPI APP (ON PHONE)
              </a>

              <div style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <label className="font-display" style={{ fontSize: 11, color: '#cbd5e1' }}>
                    ENTER UPI TRANSACTION / UTR ID
                  </label>
                  <button
                    type="button"
                    onClick={() => setUtr(`TRIAL${Date.now().toString().slice(-7)}`)}
                    className="font-display"
                    style={{
                      background: 'rgba(255, 30, 45, 0.16)',
                      border: '1px solid rgba(255, 30, 45, 0.45)',
                      color: '#ff1e2d',
                      fontSize: 10,
                      fontWeight: 700,
                      padding: '3px 8px',
                      borderRadius: 6,
                      cursor: 'pointer',
                    }}
                  >
                    AUTO-FILL TRIAL UTR
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="e.g. 435812345678 (or click Auto-Fill Trial UTR)"
                  value={utr}
                  onChange={(e) => setUtr(e.target.value)}
                  className="input-field"
                />
              </div>

              {error && (
                <div
                  style={{
                    padding: '9px 12px',
                    borderRadius: 8,
                    background: 'rgba(255, 30, 45, 0.16)',
                    border: '1px solid rgba(255, 30, 45, 0.45)',
                    color: '#fca5a5',
                    fontSize: 12,
                    marginBottom: 12,
                  }}
                >
                  {error}
                </div>
              )}

              <button
                onClick={handleConfirmPayment}
                disabled={processingPayment}
                className="btn-primary font-display"
                style={{
                  width: '100%',
                  padding: '14px 20px',
                  fontSize: 13,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                {processingPayment ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    CONFIRMING &amp; SENDING GMAIL...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={18} />
                    CONFIRM ₹{grandTotal} PAYMENT
                  </>
                )}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </section>
  );
}
