import React, { useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  MapPin,
  ChevronRight,
  Trophy,
  Clock,
  ExternalLink,
  Gamepad2,
  Flame,
  Smartphone,
} from 'lucide-react';

const ARENA_MAPS_URL =
  'https://www.google.com/maps/search/?api=1&query=39%2F40+Lady+Curzon+Rd+Infantry+Road+Shivaji+Nagar+Bengaluru+560001';

const PLAYER_SLIDES = [
  {
    id: 'fragzen-banner',
    badge: 'OFFICIAL ARENA',
    title: 'PLAY • COMPETE • CONQUER',
    subtitle: '25 Squad Slots • 4 Intense Matches • Most Kills Wins',
    img: '/images/fz-emblem.webp?v=2',
  },
  {
    id: 'duo',
    badge: 'SQUAD SHOWDOWN',
    title: 'ENTER WITH YOUR SQUAD',
    subtitle: 'Drop into Bengaluru’s premier offline mobile battleground.',
    img: '/images/character-duo.webp',
  },
  {
    id: 'mobile',
    badge: 'PHONE ONLY TOURNAMENT',
    title: 'IPHONE & ANDROID BATTLEGROUND',
    subtitle: 'Bring your phone only (no laptops). Dedicated high-speed Wi-Fi.',
    img: '/images/mobile-squad.webp',
  },
  {
    id: 'prize',
    badge: 'CHAMPIONSHIP REWARDS',
    title: '₹10,000 1ST • ₹5,000 RUNNER-UP',
    subtitle: '1st Winner takes ₹10,000 • Runner-Up takes ₹5,000 across 4 matches.',
    img: '/images/prize-trophy.webp',
  },
];

const MATCH_ROTATION = [
  { num: '01', map: 'ERANGEL', time: '02:00 PM', mode: 'CLASSIC • QUALIFIER 1', focus: '4-Match Kill Race begins — every elimination counts toward Top 4.' },
  { num: '02', map: 'MIRAMAR', time: '03:05 PM', mode: 'DESERT • QUALIFIER 2', focus: 'Long-range rotations & high-kill fights across Miramar.' },
  { num: '03', map: 'SANHOK', time: '04:10 PM', mode: 'FAST ZONE • QUALIFIER 3', focus: 'Fast-paced hot drops to climb the Top 4 Kill Leaderboard.' },
  { num: '04', map: 'VIKENDI', time: '05:15 PM', mode: 'FINAL QUALIFIER 4', focus: 'Top 4 highest-kill squads after Match 4 qualify for TDM Playoffs!' },
  { num: '05', map: 'TDM FINALS', time: '06:20 PM', mode: 'TOP 4 → TOP 2 SHOWDOWN', focus: 'Top 4 play TDM knockouts — Final 2 battle in TDM for 1st (₹10K) & 2nd (₹5K)!' },
];

export default function HeroSection({ onBookNow, slots, onSecretAdmin, ticketsLive }) {
  const stageRef = useRef(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [selectedMatch, setSelectedMatch] = useState(0);
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 900;
  const secretTapRef = useRef({ count: 0, timer: null });

  const handleSecretStatTap = (label) => {
    if (label !== 'FORMAT') return;
    const ref = secretTapRef.current;
    ref.count += 1;
    if (ref.timer) clearTimeout(ref.timer);
    if (ref.count >= 7) {
      ref.count = 0;
      if (onSecretAdmin) onSecretAdmin();
      return;
    }
    ref.timer = setTimeout(() => {
      ref.count = 0;
    }, 4000);
  };

  const { scrollYProgress: stageScroll } = useScroll({
    target: stageRef,
    offset: ['start end', 'end start'],
  });
  const stageRotateX = useTransform(stageScroll, [0, 0.5, 1], isMobile ? [0, 0, 0] : [10, 0, -8]);
  const stageScale = useTransform(stageScroll, [0, 0.45, 1], isMobile ? [1, 1, 1] : [0.95, 1, 0.97]);

  const totalRemaining = slots.reduce((acc, s) => acc + (s.remainingSquads ?? s.maxSquads), 0);

  return (
    <section style={{ position: 'relative', zIndex: 2, paddingBottom: 48 }}>
      {/* Full-Screen Animated Game Character Background Hero */}
      <div
        style={{
          position: 'relative',
          minHeight: isMobile ? 'auto' : '92vh',
          display: isMobile ? 'block' : 'flex',
          alignItems: 'center',
          overflow: 'hidden',
          borderBottom: '1px solid rgba(255, 30, 45, 0.45)',
          background: '#050507',
        }}
      >
        {isMobile ? (
          <div style={{ position: 'relative', width: '100%', paddingTop: 68 }}>
            <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', overflow: 'hidden' }}>
              <img
                src="/images/character-lobby.webp"
                alt="Fragzen Arena Hero"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: 'center 15%',
                  display: 'block',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(180deg, rgba(5,5,8,0.12) 0%, rgba(5,5,8,0.2) 55%, #050507 100%)',
                }}
              />
            </div>
          </div>
        ) : (
          <>
            <motion.div
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ repeat: Infinity, duration: 14, ease: 'easeInOut' }}
              className="hero-bg-image"
              style={{
                position: 'absolute',
                inset: 0,
                backgroundImage: 'url(/images/character-lobby.webp)',
                zIndex: 0,
              }}
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background:
                  'linear-gradient(90deg, rgba(5,5,8,0.92) 0%, rgba(5,5,8,0.68) 46%, rgba(5,5,8,0.18) 100%), linear-gradient(180deg, rgba(5,5,8,0.15) 0%, rgba(5,5,8,0.88) 100%)',
                zIndex: 1,
              }}
            />
          </>
        )}

        <div className="container-xl" style={{ position: 'relative', zIndex: 2, paddingTop: isMobile ? 8 : 108, paddingBottom: isMobile ? 36 : 56 }}>
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            style={{ maxWidth: 640 }}
          >
            <div
              className="font-display"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 12px',
                borderRadius: 2,
                background: 'rgba(255, 30, 45, 0.14)',
                borderLeft: '3px solid #ff1e2d',
                borderTop: '1px solid rgba(255, 30, 45, 0.35)',
                borderRight: '1px solid rgba(255, 30, 45, 0.35)',
                borderBottom: '1px solid rgba(255, 30, 45, 0.35)',
                color: '#f8fafc',
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.14em',
                marginBottom: 16,
              }}
            >
              <Flame size={13} color="#ff1e2d" /> {ticketsLive ? 'LIVE TOURNAMENT • BENGALURU' : 'EDITION 01 • BENGALURU'}
            </div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
              className="font-hero"
              style={{
                fontSize: 'clamp(32px, 5vw, 62px)',
                lineHeight: 1.06,
                letterSpacing: '0.06em',
                marginBottom: 18,
              }}
            >
              FRAGZEN <br />
              <span className="gradient-text">ARENA</span>
            </motion.h1>

            <p style={{ fontSize: 'clamp(15px, 1.8vw, 17px)', lineHeight: 1.65, color: '#e2e8f0', maxWidth: 540, marginBottom: 26 }}>
              Only <strong style={{ color: '#ff1e2d' }}>25 Squad Slots</strong> for our debut{' '}
              <strong style={{ color: '#ffffff' }}>4-Match Most-Kills Championship</strong> in{' '}
              Bengaluru. The ticket is <strong style={{ color: '#ff1e2d' }}>₹2,000 for 4 players</strong>{' '}
              with a <strong style={{ color: '#e2e8f0' }}>complimentary meal included</strong>. Bring your
              phone only (iPhone or Android — no laptops).
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginBottom: 28 }}>
              <button
                onClick={onBookNow}
                className="btn-primary font-display"
                style={{
                  padding: '15px 28px',
                  fontSize: 14,
                  letterSpacing: '0.08em',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <Gamepad2 size={18} />
                {ticketsLive ? 'BOOK 4-PLAYER SQUAD • ₹2,000' : 'COMING SOON • JOIN WAITLIST'}
                <ChevronRight size={18} />
              </button>
            </div>

            {/* Sharp Architectural Broadcast Telemetry Strip */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)',
                background: 'rgba(9, 10, 15, 0.92)',
                border: '1px solid rgba(255, 255, 255, 0.14)',
                borderTop: '2px solid #ff1e2d',
              }}
            >
              {[
                { idx: '01', label: '1ST PRIZE', val: '₹10,000', color: '#ff1e2d' },
                { idx: '02', label: 'RUNNER-UP', val: '₹5,000', color: '#e2e8f0' },
                { idx: '03', label: 'FORMAT', val: '4 MATCHES', color: '#ffffff' },
                { idx: '04', label: 'SLOTS LEFT', val: `${totalRemaining}/25`, color: '#ff1e2d' },
              ].map((stat, i) => {
                const cellStyle = {
                  padding: '12px 14px',
                  textAlign: 'left',
                  background: 'transparent',
                  border: 'none',
                  borderRight: (isMobile ? i % 2 === 0 : i < 3) ? '1px solid rgba(255,255,255,0.1)' : 'none',
                  borderBottom: isMobile && i < 2 ? '1px solid rgba(255,255,255,0.1)' : 'none',
                };
                return stat.label === 'FORMAT' ? (
                  <button
                    key={stat.label}
                    type="button"
                    onClick={() => handleSecretStatTap(stat.label)}
                    style={{
                      ...cellStyle,
                      userSelect: 'none',
                      WebkitUserSelect: 'none',
                      touchAction: 'manipulation',
                      cursor: 'default',
                    }}
                  >
                    <div className="font-display" style={{ fontSize: 10, color: '#94a3b8', fontWeight: 700, letterSpacing: '0.12em' }}>
                      <span style={{ color: '#ff1e2d' }}>{stat.idx}</span> // {stat.label}
                    </div>
                    <div className="font-esports" style={{ fontSize: 28, fontWeight: 800, lineHeight: 1.05, color: stat.color, marginTop: 4 }}>
                      {stat.val}
                    </div>
                  </button>
                ) : (
                  <div key={stat.label} style={cellStyle}>
                    <div className="font-display" style={{ fontSize: 10, color: '#94a3b8', fontWeight: 700, letterSpacing: '0.12em' }}>
                      <span style={{ color: '#ff1e2d' }}>{stat.idx}</span> // {stat.label}
                    </div>
                    <div className="font-esports" style={{ fontSize: 28, fontWeight: 800, lineHeight: 1.05, color: stat.color, marginTop: 4 }}>
                      {stat.val}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Live Esports Broadcast Ticker Strip */}
      <div
        style={{
          background: '#08090d',
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
          overflow: 'hidden',
          padding: '10px 0',
        }}
      >
        <div className="esports-ticker-track font-display" style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.16em', color: '#cbd5e1' }}>
          {[0, 1].map((dup) => (
            <div key={dup} style={{ display: 'flex', alignItems: 'center', gap: 28, paddingRight: 28 }}>
              <span><strong style={{ color: '#ff1e2d' }}>●</strong> EDITION 01 BENGALURU</span>
              <span>//</span>
              <span>4 MAPS: ERANGEL • MIRAMAR • SANHOK • VIKENDI + TDM FINALS</span>
              <span>//</span>
              <span>MOST KILLS TOP 4 → TDM FOR 1ST &amp; 2ND</span>
              <span>//</span>
              <span style={{ color: '#ffffff' }}>1ST ₹10,000 • 2ND ₹5,000</span>
              <span>//</span>
              <span>PHONE ONLY (NO LAPTOPS)</span>
              <span>//</span>
              <span>25 SQUAD SLOTS</span>
              <span>//</span>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive 3D Character & Arena Showcase Stage (100% Full-Width Fit + Fixed Button Position) */}
      <div ref={stageRef} className="container-xl" style={{ paddingTop: 48, perspective: 1400 }}>
        <motion.div
          style={{ rotateX: stageRotateX, scale: stageScale, transformStyle: 'preserve-3d', width: '100%' }}
          className="armor-plate-gold"
        >
          {isMobile ? (
            <div style={{ borderRadius: 16, overflow: 'hidden', background: '#090a0f' }}>
              <div style={{ position: 'relative', width: '100%', height: 230, overflow: 'hidden' }}>
                <motion.img
                  key={PLAYER_SLIDES[activeSlide].id}
                  src={PLAYER_SLIDES[activeSlide].img}
                  alt={PLAYER_SLIDES[activeSlide].title}
                  loading="lazy"
                  decoding="async"
                  initial={{ opacity: 0.4, scale: 1.04 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.45 }}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: activeSlide === 0 ? 'contain' : 'cover',
                    objectPosition: 'center 20%',
                    background: '#000000',
                    display: 'block',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(180deg, transparent 60%, #090a0f 100%)',
                  }}
                />
              </div>
              <div style={{ padding: '16px 18px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <div className="font-display" style={{ fontSize: 11, fontWeight: 700, color: '#ffb800', letterSpacing: '0.12em', marginBottom: 4 }}>
                    {PLAYER_SLIDES[activeSlide].badge}
                  </div>
                  <h2 className="font-hero" style={{ fontSize: 24, lineHeight: 1.06 }}>
                    {PLAYER_SLIDES[activeSlide].title}
                  </h2>
                  <p style={{ fontSize: 13, color: '#cbd5e1', marginTop: 6 }}>
                    {PLAYER_SLIDES[activeSlide].subtitle}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {PLAYER_SLIDES.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setActiveSlide(idx)}
                      className="font-display"
                      style={{
                        padding: '8px 12px',
                        fontSize: 10,
                        fontWeight: 700,
                        letterSpacing: '0.1em',
                        borderRadius: 2,
                        cursor: 'pointer',
                        border: activeSlide === idx ? '1px solid #ff1e2d' : '1px solid rgba(255,255,255,0.2)',
                        background: activeSlide === idx ? '#ff1e2d' : 'rgba(5,5,7,0.85)',
                        color: '#ffffff',
                      }}
                    >
                      0{idx + 1} • {['ARENA', 'SQUADS', 'MOBILE', 'PRIZE'][idx]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ position: 'relative', width: '100%', height: 'clamp(340px, 44vw, 520px)', overflow: 'hidden', display: 'flex', alignItems: 'flex-end', borderRadius: 2 }}>
              <motion.img
                key={PLAYER_SLIDES[activeSlide].id}
                src={PLAYER_SLIDES[activeSlide].img}
                alt={PLAYER_SLIDES[activeSlide].title}
                loading="lazy"
                decoding="async"
                initial={{ opacity: 0.35, scale: 1.06 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.55 }}
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: activeSlide === 0 ? 'contain' : 'cover',
                  objectPosition: 'center 15%',
                  background: '#000000',
                  zIndex: 0,
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(180deg, rgba(5,5,8,0.05) 30%, rgba(5,5,8,0.9) 95%)',
                  zIndex: 1,
                }}
              />

              <div style={{ position: 'relative', zIndex: 2, width: '100%', padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 16 }}>
                <div>
                  <div className="font-display" style={{ fontSize: 12, fontWeight: 700, color: '#ffb800', letterSpacing: '0.12em', marginBottom: 4 }}>
                    {PLAYER_SLIDES[activeSlide].badge}
                  </div>
                  <h2 className="font-hero" style={{ fontSize: 'clamp(26px, 4vw, 44px)', lineHeight: 1.02 }}>
                    {PLAYER_SLIDES[activeSlide].title}
                  </h2>
                  <p style={{ fontSize: 14, color: '#e2e8f0', marginTop: 6 }}>
                    {PLAYER_SLIDES[activeSlide].subtitle}
                  </p>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {PLAYER_SLIDES.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setActiveSlide(idx)}
                      className="font-display"
                      style={{
                        padding: '9px 16px',
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: '0.12em',
                        borderRadius: 2,
                        cursor: 'pointer',
                        border: activeSlide === idx ? '1px solid #ff1e2d' : '1px solid rgba(255,255,255,0.2)',
                        background: activeSlide === idx ? '#ff1e2d' : 'rgba(5,5,7,0.85)',
                        color: '#ffffff',
                      }}
                    >
                      0{idx + 1} // {['ARENA', 'SQUADS', 'MOBILE LAN', '10K & 5K PRIZE'][idx]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {/* 4-Match Championship Map Rotation & Live Capacity Meter */}
      <div className="container-xl" style={{ paddingTop: 28 }}>
        <div
          style={{
            background: 'linear-gradient(165deg, rgba(12, 13, 19, 0.96), rgba(5, 5, 8, 0.99))',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            borderTop: '2px solid rgba(255, 30, 45, 0.75)',
          }}
        >
          <div
            style={{
              padding: '14px 20px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div className="font-display" style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.15em', color: '#e2e8f0' }}>
              <span style={{ color: '#ff1e2d' }}>TOURNAMENT FORMAT</span> // 4 MAPS (MOST KILLS → TOP 4) + TDM FINALS
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="font-display" style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', letterSpacing: '0.1em' }}>
                CAPACITY: <strong style={{ color: '#ffffff' }}>{25 - totalRemaining}/25</strong> BOOKED
              </span>
              <div style={{ display: 'flex', gap: 2 }}>
                {Array.from({ length: 10 }, (_, idx) => {
                  const filled = idx < Math.round(((25 - totalRemaining) / 25) * 10);
                  return (
                    <span
                      key={idx}
                      style={{
                        width: 8,
                        height: 10,
                        background: filled ? '#ff1e2d' : 'rgba(255, 255, 255, 0.12)',
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(5, 1fr)',
            }}
          >
            {MATCH_ROTATION.map((m, idx) => {
              const isSelected = selectedMatch === idx;
              const isTdm = m.num === '05';
              return (
                <button
                  key={m.num}
                  type="button"
                  onClick={() => setSelectedMatch(idx)}
                  style={{
                    gridColumn: isMobile && isTdm ? '1 / -1' : undefined,
                    textAlign: 'left',
                    padding: '16px 16px',
                    cursor: 'pointer',
                    background: isSelected ? 'rgba(255, 30, 45, 0.14)' : isTdm ? 'rgba(255, 184, 0, 0.04)' : 'transparent',
                    border: 'none',
                    borderRight: (isMobile ? (!isTdm && idx % 2 === 0) : idx < 4) ? '1px solid rgba(255, 255, 255, 0.08)' : 'none',
                    borderBottom: isMobile && idx < 4 ? '1px solid rgba(255, 255, 255, 0.08)' : 'none',
                    borderTop: isSelected ? '2px solid #ff1e2d' : isTdm ? '2px solid #ffb800' : '2px solid transparent',
                    transition: 'background 0.18s ease',
                  }}
                >
                  <div className="font-display" style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', color: isTdm ? '#ffb800' : isSelected ? '#ff1e2d' : '#64748b' }}>
                    {isTdm ? 'FINALS' : `MATCH ${m.num}`} • {m.time}
                  </div>
                  <div className="font-esports" style={{ fontSize: 26, fontWeight: 800, color: '#ffffff', lineHeight: 1.05, marginTop: 4 }}>
                    {m.map}
                  </div>
                  <div className="font-display" style={{ fontSize: 10, color: '#94a3b8', marginTop: 4, letterSpacing: '0.05em' }}>
                    {m.mode}
                  </div>
                </button>
              );
            })}
          </div>

          <div
            style={{
              padding: '12px 20px',
              borderTop: '1px solid rgba(255, 255, 255, 0.08)',
              background: 'rgba(255, 255, 255, 0.02)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <span className="font-display" style={{ fontSize: 11, color: '#cbd5e1' }}>
              <strong style={{ color: '#ff1e2d' }}>RULE:</strong> {MATCH_ROTATION[selectedMatch].focus}
            </span>
            <span className="font-display" style={{ fontSize: 10, color: '#ffb800', fontWeight: 700, letterSpacing: '0.08em' }}>
              4 MATCHES (HIGHEST KILLS) → TOP 4 → TDM FOR 1ST &amp; RUNNER-UP
            </span>
          </div>
        </div>
      </div>

      {/* Unified Pro Esports Tournament Briefing Bar */}
      <div className="container-xl" style={{ paddingTop: 28 }}>
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          style={{
            display: 'grid',
            gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)',
            background: 'linear-gradient(165deg, rgba(14, 15, 22, 0.96), rgba(6, 7, 10, 0.99))',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            borderTop: '2px solid #ff1e2d',
          }}
        >
          {/* 01 // PRIZE POOL */}
          <div
            style={{
              padding: '24px 26px',
              borderRight: isMobile ? 'none' : '1px solid rgba(255, 255, 255, 0.1)',
              borderBottom: isMobile ? '1px solid rgba(255, 255, 255, 0.1)' : 'none',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span className="font-display" style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', color: '#94a3b8' }}>
                <span style={{ color: '#ff1e2d' }}>01</span> // PRIZE POOL
              </span>
              <Trophy size={16} color="#ffb800" />
            </div>
            <div>
              <div className="font-esports" style={{ fontSize: 34, fontWeight: 800, lineHeight: 1, color: '#ffffff' }}>
                1ST <span style={{ color: '#ff1e2d' }}>₹10K</span> • 2ND <span style={{ color: '#ffb800' }}>₹5K</span>
              </div>
              <div className="font-display" style={{ fontSize: 12, color: '#e2e8f0', marginTop: 8, fontWeight: 600 }}>
                1st Prize: <strong style={{ color: '#ffb800' }}>₹10,000</strong> &nbsp;•&nbsp; Runner-Up: <strong>₹5,000</strong>
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
                Most kills across 4 matches wins
              </div>
            </div>
          </div>

          {/* 02 // DEVICE RULE */}
          <div
            style={{
              padding: '24px 26px',
              borderRight: isMobile ? 'none' : '1px solid rgba(255, 255, 255, 0.1)',
              borderBottom: isMobile ? '1px solid rgba(255, 255, 255, 0.1)' : 'none',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span className="font-display" style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', color: '#94a3b8' }}>
                <span style={{ color: '#ff1e2d' }}>02</span> // DEVICE RULE
              </span>
              <Smartphone size={16} color="#ff1e2d" />
            </div>
            <div>
              <div className="font-esports" style={{ fontSize: 36, fontWeight: 800, lineHeight: 1, color: '#ffffff' }}>
                PHONE <span style={{ color: '#ff1e2d' }}>ONLY</span>
              </div>
              <div className="font-display" style={{ fontSize: 12, color: '#e2e8f0', marginTop: 8, fontWeight: 600 }}>
                iPhone &amp; Android Smartphones
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
                No laptops or external gear required
              </div>
            </div>
          </div>

          {/* 03 // ARENA HQ */}
          <div
            style={{
              padding: '24px 26px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span className="font-display" style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', color: '#94a3b8' }}>
                <span style={{ color: '#ff1e2d' }}>03</span> // ARENA HQ
              </span>
              <MapPin size={16} color="#ff1e2d" />
            </div>
            <div>
              <div className="font-esports" style={{ fontSize: 36, fontWeight: 800, lineHeight: 1, color: '#ffffff' }}>
                BENGALURU <span style={{ color: '#ff1e2d' }}>LAN</span>
              </div>
              <div style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.45, marginTop: 8 }}>
                3rd &amp; 4th Floor, 39/40 Lady Curzon Rd, Shivaji Nagar 560001
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
                <span className="font-display" style={{ fontSize: 11, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Clock size={12} color="#ffb800" /> Opens 1:00 PM
                </span>
                <a
                  href={ARENA_MAPS_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="font-display esports-chamfer"
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: '0.1em',
                    background: '#ff1e2d',
                    color: '#ffffff',
                    padding: '6px 12px',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  DIRECTIONS <ExternalLink size={11} />
                </a>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Pro Tournament Rules Strip */}
        <div
          style={{
            marginTop: 18,
            display: 'grid',
            gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(4, 1fr)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            background: 'rgba(8, 9, 13, 0.92)',
          }}
        >
          {[
            { tag: 'RULE 01', text: '4 Players Per Squad' },
            { tag: 'RULE 02', text: 'No Emulators / Tablets' },
            { tag: 'RULE 03', text: 'Check-In 20m Early' },
            { tag: 'INCLUDED', text: 'Complimentary Squad Meal' },
          ].map((r, i) => (
            <div
              key={r.tag}
              style={{
                padding: '12px 16px',
                borderRight: (isMobile ? i % 2 === 0 : i < 3) ? '1px solid rgba(255,255,255,0.08)' : 'none',
                borderBottom: isMobile && i < 2 ? '1px solid rgba(255,255,255,0.08)' : 'none',
              }}
            >
              <div className="font-display" style={{ fontSize: 10, fontWeight: 700, color: '#ff1e2d', letterSpacing: '0.14em' }}>
                {r.tag}
              </div>
              <div className="font-display" style={{ fontSize: 12, fontWeight: 600, color: '#e2e8f0', marginTop: 2 }}>
                {r.text}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
