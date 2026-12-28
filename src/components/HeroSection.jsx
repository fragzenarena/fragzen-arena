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
    img: '/images/fz-emblem.webp',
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
    subtitle: 'Top kill-leaders across 4 matches take home ₹15,000 in cash.',
    img: '/images/prize-trophy.webp',
  },
];

export default function HeroSection({ onBookNow, slots, onSecretAdmin, ticketsLive }) {
  const stageRef = useRef(null);
  const [activeSlide, setActiveSlide] = useState(0);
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
                padding: '6px 14px',
                borderRadius: 999,
                background: 'rgba(255, 46, 67, 0.16)',
                border: '1px solid rgba(255, 46, 67, 0.45)',
                color: '#ffb800',
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: '0.1em',
                marginBottom: 18,
              }}
            >
              <Flame size={14} color="#ff1e2d" /> {ticketsLive ? 'PLAY • COMPETE • CONQUER' : 'COMING SOON • BENGALURU'}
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

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 10 }}>
              {[
                { label: '1ST PRIZE', val: '₹10,000', color: '#ff1e2d' },
                { label: 'RUNNER-UP', val: '₹5,000', color: '#e2e8f0' },
                { label: 'FORMAT', val: '4 MATCHES', color: '#ffffff' },
                { label: 'SLOTS', val: `${totalRemaining}/25`, color: '#ff1e2d' },
              ].map((stat) =>
                stat.label === 'FORMAT' ? (
                  <button
                    key={stat.label}
                    type="button"
                    onClick={() => handleSecretStatTap(stat.label)}
                    className="armor-plate"
                    style={{
                      padding: '12px 14px',
                      textAlign: 'left',
                      userSelect: 'none',
                      WebkitUserSelect: 'none',
                      touchAction: 'manipulation',
                      cursor: 'default',
                    }}
                  >
                    <div className="font-display" style={{ fontSize: 10, color: '#94a3b8', fontWeight: 600 }}>
                      {stat.label}
                    </div>
                    <div className="font-display" style={{ fontSize: 20, fontWeight: 800, lineHeight: 1.2, color: stat.color, marginTop: 2 }}>
                      {stat.val}
                    </div>
                  </button>
                ) : (
                  <div
                    key={stat.label}
                    className="armor-plate"
                    style={{ padding: '12px 14px' }}
                  >
                    <div className="font-display" style={{ fontSize: 10, color: '#94a3b8', fontWeight: 600 }}>
                      {stat.label}
                    </div>
                    <div className="font-display" style={{ fontSize: 20, fontWeight: 800, lineHeight: 1.2, color: stat.color, marginTop: 2 }}>
                      {stat.val}
                    </div>
                  </div>
                )
              )}
            </div>
          </motion.div>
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
                        padding: '8px 14px',
                        fontSize: 12,
                        fontWeight: 700,
                        borderRadius: 8,
                        cursor: 'pointer',
                        border: activeSlide === idx ? '1px solid #ff1e2d' : '1px solid rgba(255,255,255,0.2)',
                        background: activeSlide === idx ? '#ff1e2d' : 'rgba(5,5,7,0.75)',
                        color: '#ffffff',
                      }}
                    >
                      0{idx + 1}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ position: 'relative', width: '100%', height: 'clamp(340px, 44vw, 520px)', overflow: 'hidden', display: 'flex', alignItems: 'flex-end', borderRadius: 16 }}>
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
                        padding: '8px 14px',
                        fontSize: 12,
                        fontWeight: 700,
                        borderRadius: 8,
                        cursor: 'pointer',
                        border: activeSlide === idx ? '1px solid #ff1e2d' : '1px solid rgba(255,255,255,0.2)',
                        background: activeSlide === idx ? '#ff1e2d' : 'rgba(5,5,7,0.75)',
                        color: '#ffffff',
                      }}
                    >
                      0{idx + 1}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {/* Info Cards */}
      <div className="container-xl" style={{ paddingTop: 24 }}>
        <div className="responsive-2col">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            whileHover={{ y: -4 }}
            className="armor-plate"
            style={{ padding: 22 }}
          >
            <div className="font-display" style={{ fontSize: 11, fontWeight: 700, color: '#ffb800', marginBottom: 6 }}>
              PRIZE POOL • 4 MATCHES
            </div>
            <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
              <Trophy size={28} color="#ffb800" />
              <div>
                <div className="font-hero" style={{ fontSize: 26, lineHeight: 1.05 }}>
                  1ST: ₹10,000 • 2ND: ₹5,000
                </div>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>Most Kills across 4 matches wins</div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            whileHover={{ y: -4 }}
            className="armor-plate"
            style={{ padding: 22 }}
          >
            <div className="font-display" style={{ fontSize: 11, fontWeight: 700, color: '#ff2e43', marginBottom: 6 }}>
              DEVICE RULE • PHONE ONLY
            </div>
            <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
              <Smartphone size={28} color="#ff2e43" />
              <div>
                <div className="font-hero" style={{ fontSize: 26, lineHeight: 1.05 }}>
                  IPHONE &amp; ANDROID ONLY
                </div>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>Bring your phone only — no laptops</div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            whileHover={{ y: -4 }}
            className="armor-plate"
            style={{ padding: 22 }}
          >
            <div className="font-display" style={{ fontSize: 11, fontWeight: 700, color: '#ffb800', marginBottom: 6 }}>
              FRAGZEN ARENA • BENGALURU
            </div>
            <p style={{ fontSize: 12, color: '#e2e8f0', lineHeight: 1.5, display: 'flex', gap: 6, marginBottom: 10 }}>
              <MapPin size={16} color="#ff2e43" style={{ flexShrink: 0, marginTop: 2 }} />
              3rd &amp; 4th Floor, 39/40, Lady Curzon Rd, off Infantry Rd, Shivaji Nagar, Bengaluru 560001
            </p>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="font-display" style={{ fontSize: 11, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Clock size={12} color="#ffb800" /> Opens 1:00 PM
              </span>
              <a
                href={ARENA_MAPS_URL}
                target="_blank"
                rel="noreferrer"
                className="font-display"
                style={{ fontSize: 11, fontWeight: 700, background: '#ff2e43', color: '#fff', padding: '5px 10px', borderRadius: 6, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                MAPS <ExternalLink size={11} />
              </a>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
