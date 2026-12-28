import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function Preloader({ onComplete }) {
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          return 100;
        }
        return Math.min(100, prev + Math.floor(Math.random() * 10) + 6);
      });
    }, 40);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (progress === 100) {
      const t1 = setTimeout(() => setExiting(true), 250);
      const t2 = setTimeout(() => onComplete(), 750);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [progress, onComplete]);

  return (
    <AnimatePresence>
      {!exiting && (
        <motion.div
          key="game-preloader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.45 }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: '#050507',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'radial-gradient(circle, rgba(255,30,45,0.22) 0%, rgba(5,5,7,0.96) 70%)',
            }}
          />

          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            style={{ position: 'relative', zIndex: 2, textAlign: 'center', width: '100%', maxWidth: 420 }}
          >
            {/* Tactical Crosshair Radar (No Logo) */}
            <div
              style={{
                width: 84,
                height: 84,
                margin: '0 auto 22px',
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 2.2, ease: 'linear' }}
                style={{
                  position: 'absolute',
                  inset: 0,
                  border: '2px solid rgba(255, 30, 45, 0.25)',
                  borderTop: '2px solid #ff1e2d',
                  borderRadius: '50%',
                }}
              />
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ repeat: Infinity, duration: 3.4, ease: 'linear' }}
                style={{
                  position: 'absolute',
                  inset: 12,
                  border: '1px dashed rgba(255, 255, 255, 0.35)',
                  borderRadius: '50%',
                }}
              />
              <span className="font-esports" style={{ fontSize: 24, fontWeight: 800, color: '#ffffff', letterSpacing: '0.06em' }}>
                {progress}%
              </span>
            </div>

            <div className="font-hero" style={{ fontSize: 22, letterSpacing: '0.18em', color: '#ffffff', marginBottom: 6 }}>
              FRAG<span style={{ color: '#ff1e2d' }}>Z</span>EN ARENA
            </div>
            <p className="font-display" style={{ fontSize: 11, color: '#94a3b8', letterSpacing: '0.26em', textTransform: 'uppercase' }}>
              BENGALURU MOBILE ESPORTS
            </p>

            <div style={{ marginTop: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, marginBottom: 8, fontWeight: 700, letterSpacing: '0.14em' }}>
                <span style={{ color: '#94a3b8' }}>LOADING TOURNAMENT LOBBY</span>
                <span style={{ color: '#ff1e2d' }}>{progress}%</span>
              </div>
              <div style={{ width: '100%', height: 4, background: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${progress}%`,
                    background: '#ff1e2d',
                    transition: 'width 0.1s linear',
                  }}
                />
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
