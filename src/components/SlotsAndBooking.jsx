import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import {
  Users,
  Calendar,
  Coffee,
  CheckCircle2,
  Mail,
  Loader2,
  Smartphone,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react';

const WIZARD_STEPS = [
  { num: 1, tag: '01', label: 'TEAM & SLOT' },
  { num: 2, tag: '02', label: 'PLAYERS 1–4' },
  { num: 3, tag: '03', label: 'FOOD OPTION' },
  { num: 4, tag: '04', label: 'PAYMENT' },
];

export default function SlotsAndBooking({
  slots,
  menu,
  user,
  token,
  onRequireAuth,
  onBookingSuccess,
  ticketsLive = false,
}) {
  const [step, setStep] = useState(1);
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
  const [utr, setUtr] = useState('');
  const [upiConfig, setUpiConfig] = useState({ upiId: 'fragzen.arena@upi', upiName: 'Fragzen Arena', ticketsLive });
  const [wlMsg, setWlMsg] = useState('');
  const [wlBusy, setWlBusy] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [error, setError] = useState('');
  const idempotencyRef = useRef(`fxa_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);

  useEffect(() => {
    if (!selectedSlotId && slots[0]?.id) {
      setSelectedSlotId(slots[0].id);
    }
  }, [slots, selectedSlotId]);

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
  const upiUri = `upi://pay?pa=${encodeURIComponent(upiConfig.upiId)}&pn=${encodeURIComponent(
    upiConfig.upiName
  )}&am=${grandTotal}&cu=INR&tn=${encodeURIComponent(`Fragzen Squad ${squadName || 'Booking'}`)}`;

  const handleNextStep = () => {
    setError('');
    if (step === 1) {
      if (!squadName.trim()) {
        setError('Enter your Team / Squad Name first.');
        return;
      }
      if (!date) {
        setError('Select a match date.');
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      for (let i = 0; i < 4; i++) {
        if (!players[i].name.trim() || !players[i].pubgId.trim()) {
          setError(`Enter Player ${i + 1} Name and PUBG ID / IGN.`);
          return;
        }
      }
      setStep(3);
      return;
    }
    if (step === 3) {
      if (!selectedDish) {
        setError('Choose 1 compulsory squad meal option to continue.');
        return;
      }
      if (!user || !token) {
        onRequireAuth();
        return;
      }
      setStep(4);
    }
  };

  const handleConfirmPayment = async () => {
    if (!user || !token) {
      onRequireAuth();
      return;
    }
    if (!utr.trim() || utr.trim().length < 6) {
      setError('Enter a valid UPI Transaction / UTR ID after scanning & paying.');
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
          'Idempotency-Key': idempotencyRef.current,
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
      if (!res.ok) throw new Error(data.error || 'Payment failed');
      setUtr('');
      onBookingSuccess(data.booking);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessingPayment(false);
    }
  };

  const isLive = Boolean(ticketsLive && upiConfig.ticketsLive);

  if (isLive && (!user || !token)) {
    return (
      <section style={{ position: 'relative', zIndex: 2, paddingTop: 110, paddingBottom: 84, background: '#050507', minHeight: '80vh' }}>
        <div className="container-xl">
          <div className="armor-plate-gold" style={{ maxWidth: 540, margin: '0 auto', padding: '32px 24px', textAlign: 'center' }}>
            <div className="font-display" style={{ fontSize: 11, fontWeight: 700, color: '#ff1e2d', letterSpacing: '0.16em' }}>
              STEP 00 // PLAYER ACCOUNT REQUIRED
            </div>
            <h2 className="font-hero" style={{ fontSize: 'clamp(24px, 4vw, 34px)', marginTop: 8, marginBottom: 10 }}>
              LOGIN OR REGISTER FIRST
            </h2>
            <p style={{ fontSize: 13, color: '#cbd5e1', lineHeight: 1.6, marginBottom: 22 }}>
              Create or log into your Fragzen Arena account first so your squad pass and receipt can be linked to your email &amp; mobile number.
            </p>
            <button
              type="button"
              onClick={onRequireAuth}
              className="btn-primary font-display"
              style={{ padding: '14px 28px', fontSize: 13, letterSpacing: '0.08em' }}
            >
              LOGIN / REGISTER TO BOOK SLOT
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!isLive) {
    return (
      <section style={{ position: 'relative', zIndex: 2, paddingTop: 40, paddingBottom: 72, background: '#050507' }}>
        <div className="container-xl">
          <div className="armor-plate-gold" style={{ maxWidth: 620, margin: '0 auto', overflow: 'hidden', textAlign: 'center' }}>
            <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', overflow: 'hidden' }}>
              <img
                src="/images/character-duo.webp"
                alt="Fragzen Arena Squad"
                loading="lazy"
                decoding="async"
                style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 18%', display: 'block' }}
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
              <h2 className="font-hero" style={{ fontSize: 'clamp(24px, 4.5vw, 38px)', marginTop: 6, marginBottom: 10 }}>
                {user ? 'YOU ARE ON THE WAITLIST!' : 'REGISTER FIRST TO JOIN WAITLIST'}
              </h2>

              {!user ? (
                <>
                  <p style={{ fontSize: 14, color: '#cbd5e1', lineHeight: 1.65, marginBottom: 22 }}>
                    Tickets for the 4-Match Most-Kills Championship (₹2,000 for 4 Players • Complimentary Meal Included) are opening soon. Register your account first — you&apos;ll be added to the Priority Waitlist automatically!
                  </p>
                  <button
                    type="button"
                    onClick={onRequireAuth}
                    className="btn-primary font-display"
                    style={{ padding: '15px 30px', fontSize: 13, letterSpacing: '0.1em' }}
                  >
                    REGISTER NOW TO JOIN WAITLIST
                  </button>
                </>
              ) : (
                <>
                  <div
                    style={{
                      padding: '16px 18px',
                      borderRadius: 6,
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
                        borderRadius: 4,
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
                  {wlMsg && <div style={{ fontSize: 13, color: '#cbd5e1', marginBottom: 14 }}>{wlMsg}</div>}
                  {error && <div style={{ fontSize: 12, color: '#fca5a5', marginBottom: 14 }}>{error}</div>}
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
    <section style={{ position: 'relative', zIndex: 2, paddingTop: 96, paddingBottom: 84, background: '#050507', minHeight: '85vh' }}>
      <div className="container-xl" style={{ maxWidth: 820 }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 26 }}>
          <div className="font-display" style={{ fontSize: 11, fontWeight: 700, color: '#ff1e2d', letterSpacing: '0.18em' }}>
            FRAGZEN ARENA • SQUAD REGISTRATION
          </div>
          <h2 className="font-hero" style={{ fontSize: 'clamp(26px, 4.5vw, 40px)', marginTop: 6 }}>
            BOOK YOUR 4-PLAYER SLOT
          </h2>
          <p style={{ fontSize: 13, color: '#94a3b8', marginTop: 6 }}>
            ₹2,000 per Squad • 1st Prize ₹10,000 • 2nd Prize ₹5,000 • Complimentary Meal Included
          </p>
        </div>

        {/* 4-Step Wizard Progress Bar */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            border: '1px solid rgba(255,255,255,0.12)',
            background: '#0a0b10',
            marginBottom: 22,
          }}
        >
          {WIZARD_STEPS.map((s) => {
            const active = step === s.num;
            const done = step > s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => {
                  if (done) {
                    setError('');
                    setStep(s.num);
                  }
                }}
                style={{
                  padding: '12px 8px',
                  border: 'none',
                  borderRight: s.num < 4 ? '1px solid rgba(255,255,255,0.08)' : 'none',
                  borderTop: active ? '2px solid #ff1e2d' : done ? '2px solid #22c55e' : '2px solid transparent',
                  background: active ? 'rgba(255, 30, 45, 0.12)' : 'transparent',
                  cursor: done ? 'pointer' : 'default',
                  textAlign: 'center',
                }}
              >
                <div className="font-esports" style={{ fontSize: 18, fontWeight: 800, color: active ? '#ff1e2d' : done ? '#22c55e' : '#64748b' }}>
                  {done ? '✓' : s.tag}
                </div>
                <div className="font-display" style={{ fontSize: 'clamp(9px, 2vw, 11px)', fontWeight: 700, color: active ? '#ffffff' : '#94a3b8', letterSpacing: '0.08em' }}>
                  {s.label}
                </div>
              </button>
            );
          })}
        </div>

        {/* Wizard Card */}
        <div className="armor-plate-gold" style={{ padding: 'clamp(18px, 4vw, 32px)' }}>
          <AnimatePresence mode="wait">
            {/* STEP 1: TEAM NAME & SLOT */}
            {step === 1 && (
              <motion.div key="step-1" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.18 }}>
                <div className="font-display" style={{ fontSize: 12, fontWeight: 700, color: '#ff1e2d', letterSpacing: '0.14em', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ShieldCheck size={16} /> STEP 01 // TEAM NAME &amp; TOURNAMENT SLOT
                </div>

                <div style={{ marginBottom: 18 }}>
                  <label className="font-display" style={{ fontSize: 11, color: '#cbd5e1', display: 'block', marginBottom: 6 }}>
                    TEAM / SQUAD NAME *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. FRAGZEN PREDATORS"
                    value={squadName}
                    onChange={(e) => setSquadName(e.target.value)}
                    className="input-field"
                  />
                </div>

                <div style={{ marginBottom: 18 }}>
                  <label className="font-display" style={{ fontSize: 11, color: '#cbd5e1', display: 'block', marginBottom: 6 }}>
                    MATCH DATE *
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Calendar size={15} color="#ff1e2d" style={{ position: 'absolute', left: 12, top: 14 }} />
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="input-field"
                      style={{ paddingLeft: 38 }}
                    />
                  </div>
                </div>

                <div>
                  <label className="font-display" style={{ fontSize: 11, color: '#cbd5e1', display: 'block', marginBottom: 8 }}>
                    TOURNAMENT EDITION
                  </label>
                  <div style={{ display: 'grid', gap: 10 }}>
                    {slots.map((slot) => {
                      const active = selectedSlot?.id === slot.id;
                      return (
                        <div
                          key={slot.id}
                          onClick={() => setSelectedSlotId(slot.id)}
                          style={{
                            padding: 14,
                            cursor: 'pointer',
                            border: active ? '1px solid #ff1e2d' : '1px solid rgba(255,255,255,0.12)',
                            background: active ? 'rgba(255, 30, 45, 0.12)' : 'rgba(255,255,255,0.02)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: 10,
                          }}
                        >
                          <div>
                            <div className="font-display" style={{ fontSize: 13, fontWeight: 700, color: '#ffffff' }}>
                              {slot.title}
                            </div>
                            <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>
                              {slot.time} • {slot.zone}
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div className="font-esports" style={{ fontSize: 20, color: '#22c55e', fontWeight: 800 }}>
                              {slot.remainingSquads ?? slot.maxSquads}/{slot.maxSquads} LEFT
                            </div>
                            <div style={{ fontSize: 11, color: '#ffb800', fontWeight: 700 }}>₹2,000</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}

            {/* STEP 2: 4 PLAYERS */}
            {step === 2 && (
              <motion.div key="step-2" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.18 }}>
                <div className="font-display" style={{ fontSize: 12, fontWeight: 700, color: '#ff1e2d', letterSpacing: '0.14em', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Users size={16} /> STEP 02 // ENTER 4 PLAYERS ({squadName})
                </div>

                <div style={{ display: 'grid', gap: 12 }}>
                  {players.map((player, idx) => (
                    <div
                      key={idx}
                      className="player-row-grid"
                      style={{
                        padding: 12,
                        background: 'rgba(255,255,255,0.025)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderLeft: '3px solid #ff1e2d',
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
                        style={{ padding: '10px 12px', fontSize: 13 }}
                      />
                      <input
                        type="text"
                        placeholder={`Player ${idx + 1} PUBG ID / IGN`}
                        value={player.pubgId}
                        onChange={(e) => {
                          const copy = [...players];
                          copy[idx].pubgId = e.target.value;
                          setPlayers(copy);
                        }}
                        className="input-field"
                        style={{ padding: '10px 12px', fontSize: 13 }}
                      />
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* STEP 3: FOOD OPTIONS */}
            {step === 3 && (
              <motion.div key="step-3" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.18 }}>
                <div className="font-display" style={{ fontSize: 12, fontWeight: 700, color: '#ff1e2d', letterSpacing: '0.14em', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Coffee size={16} /> STEP 03 // CHOOSE SQUAD MEAL (COMPULSORY)
                </div>
                <p style={{ fontSize: 12, color: '#94a3b8', marginBottom: 16 }}>
                  <strong style={{ color: '#22c55e' }}>Sandwiches</strong> are included inside your ₹2,000 ticket; Burgers &amp; Pizzas carry an upgrade charge.
                </p>

                <div style={{ display: 'grid', gap: 12 }}>
                  {menu.map((item) => {
                    const active = selectedDishId === item.id;
                    return (
                      <div
                        key={item.id}
                        onClick={() => setSelectedDishId(item.id)}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 12,
                          padding: 16,
                          cursor: 'pointer',
                          background: active ? 'rgba(255, 30, 45, 0.15)' : 'rgba(255,255,255,0.03)',
                          border: active ? '1.5px solid #ff1e2d' : '1px solid rgba(255,255,255,0.14)',
                          transition: 'all 0.18s ease',
                        }}
                      >
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 14, fontWeight: 700, color: '#ffffff' }}>{item.name}</div>
                          <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>{item.description}</div>
                        </div>
                        <span
                          className="font-display"
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            padding: '6px 10px',
                            background: item.extraPrice === 0 ? 'rgba(34, 197, 94, 0.14)' : 'rgba(255, 184, 0, 0.14)',
                            color: item.extraPrice === 0 ? '#22c55e' : '#ffb800',
                            border: item.extraPrice === 0 ? '1px solid rgba(34, 197, 94, 0.4)' : '1px solid rgba(255, 184, 0, 0.4)',
                            flexShrink: 0,
                          }}
                        >
                          {item.extraPrice === 0 ? 'INCLUDED' : `+₹${item.extraPrice}`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {/* STEP 4: PAYMENT PROCEED */}
            {step === 4 && (
              <motion.div key="step-4" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.18 }}>
                <div className="font-display" style={{ fontSize: 12, fontWeight: 700, color: '#ff1e2d', letterSpacing: '0.14em', marginBottom: 14 }}>
                  STEP 04 // SCAN &amp; PAY ₹{grandTotal} • {squadName}
                </div>

                {/* Bill Summary */}
                <div style={{ padding: 14, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                    <span style={{ color: '#cbd5e1' }}>4-Player Squad Ticket</span>
                    <span>₹2,000</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 8 }}>
                    <span style={{ color: '#cbd5e1' }}>{selectedDish?.name}</span>
                    <span style={{ color: extraPrice === 0 ? '#22c55e' : '#ffb800' }}>{extraPrice === 0 ? 'INCLUDED' : `+₹${extraPrice}`}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                    <strong className="font-display" style={{ fontSize: 14 }}>TOTAL PAYABLE</strong>
                    <strong className="font-esports" style={{ fontSize: 28, color: '#ff1e2d' }}>₹{grandTotal}</strong>
                  </div>
                </div>

                {/* UPI QR */}
                <div style={{ background: '#ffffff', borderRadius: 10, padding: 16, display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 14 }}>
                  <QRCodeSVG value={upiUri} size={170} level="M" />
                  <div style={{ color: '#050507', fontSize: 12, fontWeight: 700, marginTop: 10 }}>UPI ID: {upiConfig.upiId}</div>
                  <div style={{ color: '#475569', fontSize: 11 }}>GPay • PhonePe • Paytm • BHIM</div>
                </div>

                <a
                  href={upiUri}
                  className="btn-secondary font-display"
                  style={{ width: '100%', padding: '11px 14px', fontSize: 12, fontWeight: 700, textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 14 }}
                >
                  <Smartphone size={15} color="#ff1e2d" />
                  TAP TO PAY IN UPI APP (ON PHONE)
                </a>

                <div style={{ marginBottom: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <label className="font-display" style={{ fontSize: 11, color: '#cbd5e1' }}>
                      ENTER UPI TRANSACTION / UTR ID
                    </label>
                    <button
                      type="button"
                      onClick={() => setUtr(`TRIAL${Date.now().toString().slice(-7)}`)}
                      className="font-display"
                      style={{ background: 'rgba(255, 30, 45, 0.16)', border: '1px solid rgba(255, 30, 45, 0.45)', color: '#ff1e2d', fontSize: 10, fontWeight: 700, padding: '3px 8px', cursor: 'pointer' }}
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
              </motion.div>
            )}
          </AnimatePresence>

          {error && (
            <div style={{ padding: '10px 12px', background: 'rgba(255, 30, 45, 0.16)', border: '1px solid rgba(255, 30, 45, 0.45)', color: '#fca5a5', fontSize: 12, marginTop: 14 }}>
              {error}
            </div>
          )}

          {/* Wizard Navigation Buttons */}
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginTop: 22 }}>
            {step > 1 ? (
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setStep(step - 1);
                }}
                className="btn-secondary font-display"
                style={{ padding: '13px 18px', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <ArrowLeft size={15} /> BACK
              </button>
            ) : (
              <div />
            )}

            {step < 4 ? (
              <button
                type="button"
                onClick={handleNextStep}
                className="btn-primary font-display"
                style={{ padding: '13px 24px', fontSize: 12, letterSpacing: '0.08em', display: 'flex', alignItems: 'center', gap: 8 }}
              >
                {step === 1 ? 'NEXT: PLAYERS 1–4' : step === 2 ? 'NEXT: FOOD OPTIONS' : 'PROCEED TO PAYMENT'}
                <ArrowRight size={15} />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleConfirmPayment}
                disabled={processingPayment}
                className="btn-primary font-display"
                style={{ flex: 1, padding: '14px 20px', fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
              >
                {processingPayment ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    CONFIRMING &amp; PRINTING PASS...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={17} />
                    CONFIRM ₹{grandTotal} PAYMENT
                  </>
                )}
              </button>
            )}
          </div>

          <div className="font-display" style={{ fontSize: 11, color: '#94a3b8', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 14 }}>
            <Mail size={13} color="#ff1e2d" />
            Pass &amp; receipt sent automatically to {user ? user.email : 'your email'}
          </div>
        </div>
      </div>
    </section>
  );
}
