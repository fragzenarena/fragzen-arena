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
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            style={{ position: 'relative', zIndex: 2, textAlign: 'center', width: '100%', maxWidth: 460 }}
          >
            <img
              src="/images/fragzen-logo.jpg"
              alt="Fragzen Arena Logo"
              style={{
                width: '100%',
                maxWidth: 340,
                borderRadius: 14,
                border: '1px solid rgba(255, 30, 45, 0.45)',
                boxShadow: '0 0 40px rgba(255, 30, 45, 0.35)',
                margin: '0 auto 22px',
                display: 'block',
              }}
            />

            <p style={{ fontSize: 12, color: '#cbd5e1', letterSpacing: '0.24em', textTransform: 'uppercase' }}>
              PLAY • COMPETE • CONQUER
            </p>

            <div style={{ marginTop: 22 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 8, fontWeight: 700 }}>
                <span style={{ color: '#94a3b8' }}>ENTERING ARENA</span>
                <span style={{ color: '#ff1e2d' }}>{progress}%</span>
              </div>
              <div style={{ width: '100%', height: 8, background: 'rgba(255,255,255,0.1)', borderRadius: 999, overflow: 'hidden' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${progress}%`,
                    background: 'linear-gradient(90deg, #ff1e2d, #e2e8f0)',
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
