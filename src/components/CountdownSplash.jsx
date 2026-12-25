import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function CountdownSplash({ onComplete }) {
  const [step, setStep] = useState(3); // 3 -> 2 -> 1 -> 'GO'

  useEffect(() => {
    const t1 = setTimeout(() => setStep(2), 900);
    const t2 = setTimeout(() => setStep(1), 1800);
    const t3 = setTimeout(() => setStep('GO'), 2700);
    const t4 = setTimeout(() => onComplete(), 3600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: '#040406',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        padding: 24,
      }}
    >
      {/* Dramatic Arena Character Backdrop */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'url(/images/character-duo.webp)',
          backgroundSize: 'cover',
          backgroundPosition: 'center 20%',
          opacity: 0.28,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(circle, rgba(255,30,45,0.28) 0%, rgba(4,4,6,0.95) 70%)',
        }}
      />

      {/* Expanding Crimson Shockwave Ring */}
      <motion.div
        key={`ring-${step}`}
        initial={{ scale: 0.4, opacity: 0.9 }}
        animate={{ scale: 2.2, opacity: 0 }}
        transition={{ duration: 0.85, ease: 'easeOut' }}
        style={{
          position: 'absolute',
          width: 240,
          height: 240,
          borderRadius: '50%',
          border: '3px solid #ff1e2d',
          boxShadow: '0 0 40px rgba(255, 30, 45, 0.7)',
        }}
      />

      <div style={{ position: 'relative', zIndex: 2, textAlign: 'center' }}>
        <div
          className="font-display"
          style={{ fontSize: 12, fontWeight: 700, color: '#ff1e2d', letterSpacing: '0.28em', marginBottom: 16 }}
        >
          FRAGZEN ARENA • TICKETS ARE LIVE
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={String(step)}
            initial={{ scale: 2.2, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.6, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="font-hero gradient-text"
            style={{
              fontSize: step === 'GO' ? 'clamp(42px, 9vw, 84px)' : 'clamp(96px, 20vw, 160px)',
              lineHeight: 0.95,
              textShadow: '0 0 50px rgba(255, 30, 45, 0.6)',
            }}
          >
            {step === 'GO' ? 'START BOOKING!' : step}
          </motion.div>
        </AnimatePresence>

        <div style={{ fontSize: 13, color: '#cbd5e1', marginTop: 18, letterSpacing: '0.14em' }}>
          25 SQUAD SLOTS • ₹15,000 PRIZE POOL
        </div>
      </div>
    </motion.div>
  );
}
