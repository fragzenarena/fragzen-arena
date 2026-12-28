import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, User, Phone, X, ShieldCheck, ArrowRight, KeyRound } from 'lucide-react';

const EMAIL_TYPOS = {
  'gnail.com': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gmial.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmail.con': 'gmail.com',
  'yaho.com': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'outlok.com': 'outlook.com',
  'hotnail.com': 'hotmail.com',
};

export default function AuthModal({ isOpen, onClose, onAuthSuccess, googleClientId }) {
  const [tab, setTab] = useState('register'); // 'register' | 'login' | 'forgot'
  const [registerStep, setRegisterStep] = useState('details'); // 'details' | 'otp'
  const [forgotStep, setForgotStep] = useState('email'); // 'email' | 'reset'

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const otpRefs = useRef([]);
  const googleBtnRef = useRef(null);

  useEffect(() => {
    if (!isOpen || !googleClientId || !googleBtnRef.current) return;
    let cancelled = false;

    const initGoogle = () => {
      if (cancelled || !window.google?.accounts?.id || !googleBtnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response) => {
          setError('');
          setLoading(true);
          try {
            const res = await fetch('/api/auth/google', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ credential: response.credential }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Google sign-in failed');
            onAuthSuccess(data.user, data.token);
            onClose();
          } catch (err) {
            setError(err.message);
          } finally {
            setLoading(false);
          }
        },
      });
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'filled_black',
        size: 'large',
        width: '100%',
        text: 'continue_with',
      });
    };

    if (window.google?.accounts?.id) {
      initGoogle();
    } else {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = initGoogle;
      document.head.appendChild(script);
    }

    return () => {
      cancelled = true;
    };
  }, [isOpen, googleClientId, tab, onAuthSuccess, onClose]);

  const handleOtpDigitChange = (index, val) => {
    const cleaned = val.replace(/\D/g, '');
    if (!cleaned) {
      const next = otp.padEnd(6, ' ').split('');
      next[index] = ' ';
      setOtp(next.join('').trimEnd());
      return;
    }
    if (cleaned.length > 1) {
      const pasted = cleaned.slice(0, 6);
      setOtp(pasted);
      const focusIdx = Math.min(pasted.length - 1, 5);
      otpRefs.current[focusIdx]?.focus();
      return;
    }
    const chars = Array.from({ length: 6 }, (_, i) => otp[i] || '');
    chars[index] = cleaned;
    setOtp(chars.join(''));
    if (index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    const pasted = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6);
    if (pasted) {
      e.preventDefault();
      setOtp(pasted);
      otpRefs.current[Math.min(pasted.length - 1, 5)]?.focus();
    }
  };

  if (!isOpen) return null;

  const resetMessages = () => {
    setError('');
    setInfoMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    resetMessages();

    if (tab === 'register' && registerStep === 'details') {
      const digits = phone.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '').replace(/^0(?=\d{10}$)/, '');
      if (!/^[6-9]\d{9}$/.test(digits)) {
        setError('Enter a valid 10-digit mobile number (e.g. 9876543210).');
        return;
      }
      const trimmedEmail = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(trimmedEmail)) {
        setError('Enter a valid email address (Gmail, Yahoo, Outlook, etc.).');
        return;
      }
      const domain = trimmedEmail.split('@')[1];
      if (EMAIL_TYPOS[domain]) {
        setError(`Wrong spelling "@${domain}" — did you mean "@${EMAIL_TYPOS[domain]}"?`);
        return;
      }
    }

    setLoading(true);
    try {
      if (tab === 'register') {
        if (registerStep === 'details') {
          const res = await fetch('/api/auth/send-register-otp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, phone, email, password }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to send code');
          setInfoMsg(data.message);
          setRegisterStep('otp');
          return;
        } else {
          const res = await fetch('/api/auth/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, phone, email, password, otp }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Verification failed');
          onAuthSuccess(data.user, data.token);
          onClose();
          return;
        }
      }

      if (tab === 'login') {
        const res = await fetch('/api/auth/signin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Login failed');
        onAuthSuccess(data.user, data.token);
        onClose();
        return;
      }

      if (tab === 'forgot') {
        if (forgotStep === 'email') {
          const res = await fetch('/api/auth/forgot-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Could not send reset code');
          setInfoMsg(data.message);
          setForgotStep('reset');
          return;
        } else {
          const res = await fetch('/api/auth/reset-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, otp, newPassword }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Password reset failed');
          setTab('login');
          setForgotStep('email');
          setOtp('');
          setNewPassword('');
          setInfoMsg(data.message);
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 110,
          background: 'rgba(5, 5, 7, 0.88)',
          backdropFilter: 'blur(12px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20,
        }}
      >
        <motion.div
          initial={{ y: 24, opacity: 0, scale: 0.95 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 24, opacity: 0, scale: 0.95 }}
          className="tactical-panel-glow"
          style={{ width: '100%', maxWidth: 440, padding: 28, position: 'relative' }}
        >
          <button
            onClick={onClose}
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
            FRAGZEN ARENA PLAYER ACCESS
          </div>
          <h3 className="font-hero" style={{ fontSize: 28, marginTop: 6, marginBottom: 18 }}>
            {tab === 'register' ? 'REGISTER SQUAD' : tab === 'login' ? 'PLAYER LOGIN' : 'RESET PASSWORD'}
          </h3>

          {/* Only 2 Tabs: Register & Login */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 6,
              padding: 4,
              borderRadius: 10,
              background: 'rgba(255,255,255,0.05)',
              marginBottom: 20,
            }}
          >
            {[
              { id: 'register', label: 'REGISTER' },
              { id: 'login', label: 'LOGIN' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setRegisterStep('details');
                  setForgotStep('email');
                  setOtp('');
                  resetMessages();
                }}
                className="font-display"
                style={{
                  padding: '9px 0',
                  borderRadius: 8,
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: 12,
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  background: tab === t.id ? '#ff1e2d' : 'transparent',
                  color: tab === t.id ? '#ffffff' : '#94a3b8',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
            {/* REGISTER FLOW */}
            {tab === 'register' && registerStep === 'details' && (
              <>
                <div>
                  <label className="font-display" style={{ fontSize: 11, color: '#94a3b8', display: 'block', marginBottom: 6 }}>
                    CAPTAIN / PLAYER NAME
                  </label>
                  <div style={{ position: 'relative' }}>
                    <User size={15} color="#94a3b8" style={{ position: 'absolute', left: 12, top: 14 }} />
                    <input
                      type="text"
                      placeholder="e.g. Faizan"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="input-field"
                      style={{ paddingLeft: 38 }}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="font-display" style={{ fontSize: 11, color: '#94a3b8', display: 'block', marginBottom: 6 }}>
                    MOBILE NUMBER
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Phone size={15} color="#ff1e2d" style={{ position: 'absolute', left: 12, top: 14 }} />
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={14}
                      placeholder="10-digit mobile (e.g. 9876543210)"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="input-field"
                      style={{ paddingLeft: 38 }}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="font-display" style={{ fontSize: 11, color: '#94a3b8', display: 'block', marginBottom: 6 }}>
                    EMAIL ADDRESS (GMAIL, YAHOO, OUTLOOK — CODE SENT HERE)
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Mail size={15} color="#ff1e2d" style={{ position: 'absolute', left: 12, top: 14 }} />
                    <input
                      type="email"
                      placeholder="player@gmail.com or @yahoo.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="input-field"
                      style={{ paddingLeft: 38 }}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="font-display" style={{ fontSize: 11, color: '#94a3b8', display: 'block', marginBottom: 6 }}>
                    PASSWORD
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Lock size={15} color="#94a3b8" style={{ position: 'absolute', left: 12, top: 14 }} />
                    <input
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="input-field"
                      style={{ paddingLeft: 38 }}
                      required
                    />
                  </div>
                </div>
              </>
            )}

            {tab === 'register' && registerStep === 'otp' && (
              <div>
                <label className="font-display" style={{ fontSize: 11, color: '#94a3b8', display: 'block', marginBottom: 10, textAlign: 'center', letterSpacing: '0.1em' }}>
                  ENTER 6-DIGIT GMAIL VERIFICATION CODE
                </label>
                <div
                  onPaste={handleOtpPaste}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
                    gap: 8,
                    maxWidth: 340,
                    margin: '0 auto',
                  }}
                >
                  {Array.from({ length: 6 }, (_, idx) => {
                    const digit = otp[idx] || '';
                    return (
                      <input
                        key={idx}
                        ref={(el) => (otpRefs.current[idx] = el)}
                        type="text"
                        inputMode="numeric"
                        autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                        maxLength={6}
                        value={digit}
                        onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        className="font-hero"
                        style={{
                          width: '100%',
                          height: 52,
                          textAlign: 'center',
                          fontSize: 24,
                          fontWeight: 800,
                          color: '#ffffff',
                          background: digit ? 'rgba(255, 30, 45, 0.14)' : 'rgba(5, 5, 8, 0.92)',
                          border: digit ? '1.5px solid #ff1e2d' : '1px solid rgba(255, 255, 255, 0.18)',
                          borderRadius: 10,
                          outline: 'none',
                          boxShadow: digit ? '0 0 12px rgba(255, 30, 45, 0.25)' : 'none',
                          transition: 'all 0.15s ease',
                        }}
                        required={idx === 0}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {/* LOGIN FLOW */}
            {tab === 'login' && (
              <>
                <div>
                  <label className="font-display" style={{ fontSize: 11, color: '#94a3b8', display: 'block', marginBottom: 6 }}>
                    GMAIL OR MOBILE NUMBER
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Mail size={15} color="#ff1e2d" style={{ position: 'absolute', left: 12, top: 14 }} />
                    <input
                      type="text"
                      placeholder="player@gmail.com or +91 9876543210"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="input-field"
                      style={{ paddingLeft: 38 }}
                      required
                    />
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <label className="font-display" style={{ fontSize: 11, color: '#94a3b8' }}>
                      PASSWORD
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setTab('forgot');
                        setForgotStep('email');
                        setOtp('');
                        resetMessages();
                      }}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#ff1e2d',
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div style={{ position: 'relative' }}>
                    <Lock size={15} color="#94a3b8" style={{ position: 'absolute', left: 12, top: 14 }} />
                    <input
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="input-field"
                      style={{ paddingLeft: 38 }}
                      required
                    />
                  </div>
                </div>
              </>
            )}

            {/* FORGOT PASSWORD FLOW */}
            {tab === 'forgot' && (
              <>
                <div>
                  <label className="font-display" style={{ fontSize: 11, color: '#94a3b8', display: 'block', marginBottom: 6 }}>
                    REGISTERED GMAIL ADDRESS
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Mail size={15} color="#ff1e2d" style={{ position: 'absolute', left: 12, top: 14 }} />
                    <input
                      type="email"
                      placeholder="player@gmail.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="input-field"
                      style={{ paddingLeft: 38 }}
                      disabled={forgotStep === 'reset'}
                      required
                    />
                  </div>
                </div>

                {forgotStep === 'reset' && (
                  <>
                    <div>
                      <label className="font-display" style={{ fontSize: 11, color: '#94a3b8', display: 'block', marginBottom: 6 }}>
                        6-DIGIT RESET CODE FROM GMAIL
                      </label>
                      <div style={{ position: 'relative' }}>
                        <KeyRound size={15} color="#ff1e2d" style={{ position: 'absolute', left: 12, top: 14 }} />
                        <input
                          type="text"
                          placeholder="6-digit reset code"
                          value={otp}
                          onChange={(e) => setOtp(e.target.value)}
                          className="input-field"
                          style={{ paddingLeft: 38, letterSpacing: '0.2em', fontWeight: 700 }}
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="font-display" style={{ fontSize: 11, color: '#94a3b8', display: 'block', marginBottom: 6 }}>
                        NEW PASSWORD
                      </label>
                      <div style={{ position: 'relative' }}>
                        <Lock size={15} color="#94a3b8" style={{ position: 'absolute', left: 12, top: 14 }} />
                        <input
                          type="password"
                          placeholder="Enter new password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="input-field"
                          style={{ paddingLeft: 38 }}
                          required
                        />
                      </div>
                    </div>
                  </>
                )}
              </>
            )}

            {infoMsg && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'rgba(34, 197, 94, 0.14)',
                  border: '1px solid rgba(34, 197, 94, 0.45)',
                  color: '#86efac',
                  fontSize: 12,
                }}
              >
                {infoMsg}
              </div>
            )}

            {error && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'rgba(255, 30, 45, 0.16)',
                  border: '1px solid rgba(255, 30, 45, 0.45)',
                  color: '#fca5a5',
                  fontSize: 12,
                }}
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary font-display"
              style={{
                padding: '14px 20px',
                fontSize: 13,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                marginTop: 4,
              }}
            >
              <ShieldCheck size={17} />
              {loading
                ? 'PLEASE WAIT...'
                : tab === 'register'
                ? registerStep === 'details'
                  ? 'SEND GMAIL VERIFICATION CODE'
                  : 'VERIFY & COMPLETE REGISTRATION'
                : tab === 'login'
                ? 'LOGIN TO ARENA'
                : forgotStep === 'email'
                ? 'SEND RESET CODE TO GMAIL'
                : 'UPDATE PASSWORD'}
              <ArrowRight size={16} />
            </button>

            {googleClientId && (tab === 'register' || tab === 'login') && (
              <div style={{ marginTop: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '8px 0 12px', color: '#64748b', fontSize: 11 }}>
                  <span style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.12)' }} />
                  <span className="font-display">OR</span>
                  <span style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.12)' }} />
                </div>
                <div ref={googleBtnRef} style={{ display: 'flex', justifyContent: 'center' }} />
              </div>
            )}
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
