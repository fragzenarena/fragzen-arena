import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import compression from 'compression';
import crypto from 'crypto';
import dns from 'dns';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import * as XLSX from 'xlsx';
import { connectDatabase, readStore, writeStore, saveOtpToken, verifyOtpToken } from './db.js';
import { sendBookingEmail, sendReminderEmail, sendMarketingEmail, sendOtpEmail } from './mailer.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'frag-xena-toredo-super-secret-2026';
const ADMIN_PASSCODE = process.env.ADMIN_PASSCODE || 'FRAGZEN2026';
const IS_PROD = process.env.NODE_ENV === 'production';

// Latency circular buffer for p50 / p95 / p99 monitoring
const latencySamples = [];
function recordLatency(ms) {
  latencySamples.push(ms);
  if (latencySamples.length > 500) latencySamples.shift();
}
function getLatencyStats() {
  if (latencySamples.length === 0) return { p50: 0, p95: 0, count: 0 };
  const sorted = [...latencySamples].sort((a, b) => a - b);
  const p50 = sorted[Math.floor(sorted.length * 0.5)] || 0;
  const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] || 0;
  return { p50: Number(p50.toFixed(1)), p95: Number(p95.toFixed(1)), count: sorted.length };
}

// Argon2id password hashing + backward-compatible bcrypt verification
async function hashPassword(plain) {
  return argon2.hash(plain, { type: argon2.argon2id });
}
async function verifyPassword(plain, storedHash) {
  if (!storedHash) return false;
  if (storedHash.startsWith('$argon2')) {
    return argon2.verify(storedHash, plain);
  }
  return bcrypt.compare(plain, storedHash);
}

// Strip NoSQL operator keys ($...) & prototype pollution keys
function sanitizeObject(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(sanitizeObject);
  const clean = {};
  for (const [k, v] of Object.entries(obj)) {
    if (k.startsWith('$') || k === '__proto__' || k === 'constructor') continue;
    clean[k] = sanitizeObject(v);
  }
  return clean;
}

// Email domain typo guard + MX verification (allows Gmail, Yahoo, Outlook, etc., blocks typos like @gnail.com)
const EMAIL_TYPO_SUGGESTIONS = {
  'gnail.com': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gmial.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmaill.com': 'gmail.com',
  'yaho.com': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'yaho.in': 'yahoo.in',
  'outlok.com': 'outlook.com',
  'outllok.com': 'outlook.com',
  'hotnail.com': 'hotmail.com',
  'hotmal.com': 'hotmail.com',
  'icloud.co': 'icloud.com',
};

async function validateRealEmail(rawEmail) {
  const email = String(rawEmail || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) {
    return { ok: false, error: 'Enter a valid email address (e.g. name@gmail.com or name@yahoo.com).' };
  }
  const domain = email.split('@')[1];
  if (EMAIL_TYPO_SUGGESTIONS[domain]) {
    return {
      ok: false,
      error: `Invalid email domain "@${domain}". Did you mean "@${EMAIL_TYPO_SUGGESTIONS[domain]}"?`,
    };
  }
  try {
    const mx = await Promise.race([
      dns.promises.resolveMx(domain),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000)),
    ]);
    if (!Array.isArray(mx) || mx.length === 0) {
      return { ok: false, error: `Email domain "@${domain}" cannot receive emails. Check spelling.` };
    }
  } catch (err) {
    if (err.message !== 'timeout') {
      return { ok: false, error: `Email domain "@${domain}" is not valid. Check spelling.` };
    }
  }
  return { ok: true, email };
}

function normalizeIndianPhone(rawPhone) {
  let digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (!/^[6-9]\d{9}$/.test(digits)) {
    return { ok: false, error: 'Enter a valid 10-digit mobile number (e.g. 9876543210).' };
  }
  return { ok: true, phone: digits };
}

// Stateless OTP helpers (MongoDB + memory)
async function createOtp(email, purpose) {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  await saveOtpToken(`${purpose}:${email}`, code, 10 * 60 * 1000);
  return code;
}

async function verifyOtp(email, purpose, code) {
  return verifyOtpToken(`${purpose}:${email}`, code);
}

app.use(compression());
app.use(cors({ origin: true, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));

// API timeouts, sanitization, structured logging & OpenTelemetry-style trace IDs
app.use((req, res, next) => {
  req.setTimeout(15000);
  res.setTimeout(15000);
  if (req.body && typeof req.body === 'object') req.body = sanitizeObject(req.body);
  if (req.query && typeof req.query === 'object') req.query = sanitizeObject(req.query);

  const traceId = req.headers['x-trace-id'] || crypto.randomUUID();
  res.setHeader('X-Trace-Id', traceId);
  const start = performance.now();

  res.on('finish', () => {
    if (req.path.startsWith('/api/')) {
      const durationMs = Number((performance.now() - start).toFixed(1));
      recordLatency(durationMs);
      if (process.env.NODE_ENV !== 'test') {
        console.log(
          JSON.stringify({
            ts: new Date().toISOString(),
            traceId,
            method: req.method,
            path: req.path,
            status: res.statusCode,
            durationMs,
          })
        );
      }
    }
  });
  next();
});

// Rate limiting
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many auth attempts. Please wait a few minutes.' },
});
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 150,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Rate limit exceeded. Slow down slightly.' },
});
app.use('/api/auth', authLimiter);
app.use('/api', apiLimiter);

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name, provider: user.provider, role: 'player' },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function setAuthCookie(res, name, token, maxAgeMs) {
  res.cookie(name, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: IS_PROD,
    maxAge: maxAgeMs,
  });
}

function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const bearer = header.startsWith('Bearer ') ? header.slice(7) : null;
  const token = bearer || req.cookies?.fxa_session;
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    brand: 'Fragzen Arena',
    latency: getLatencyStats(),
    smtpConfigured: Boolean(process.env.BREVO_API_KEY || (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD)),
  });
});

app.get('/api/config', (req, res) => {
  const store = readStore();
  if (req.query.track === '1') {
    const today = new Date().toISOString().slice(0, 10);
    store.totalVisits = (store.totalVisits || 0) + 1;
    if (!store.dailyVisits || typeof store.dailyVisits !== 'object') store.dailyVisits = {};
    store.dailyVisits[today] = (store.dailyVisits[today] || 0) + 1;
    writeStore(store);
  }
  res.json({
    upiId: process.env.UPI_ID || 'fragzen.arena@upi',
    upiName: process.env.UPI_NAME || 'Fragzen Arena',
    ticketsLive: Boolean(store.ticketsLive),
    landingMode: store.landingMode || (store.ticketsLive ? 'live' : 'coming_soon'),
    googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  });
});

// Public Waitlist (Requires Registered Account)
app.post('/api/waitlist', authMiddleware, async (req, res) => {
  const store = readStore();
  if (!Array.isArray(store.waitlist)) store.waitlist = [];
  const user = store.users.find((u) => u.id === req.user.id);
  const email = (user?.email || req.user.email).toLowerCase();
  const name = user?.name || req.user.name || 'Player';
  const phone = user?.phone || '';

  if (store.waitlist.some((w) => w.email === email)) {
    return res.json({
      ok: true,
      alreadyJoined: true,
      message: `You are on the priority waitlist! Once tickets go live we will update you at ${email}.`,
    });
  }

  const entry = {
    id: `wl_${Date.now()}`,
    name,
    phone,
    email,
    createdAt: new Date().toISOString(),
  };
  store.waitlist.unshift(entry);
  writeStore(store);

  await sendMarketingEmail({
    to: email,
    subject: 'You’re on the Fragzen Arena Priority Waitlist!',
    headline: `You’re Registered & Waitlisted, ${name}!`,
    bodyText: `Thanks for registering on Fragzen Arena Bengaluru.\n\nOnly 25 Squad Slots will be released for our 4-Match Most-Kills Championship (₹10,000 1st Prize • ₹5,000 Runner-Up).\n\nOnce tickets go live, we will update you immediately on this Gmail!`,
  });

  res.status(201).json({
    ok: true,
    message: `You are on the priority waitlist! Once tickets go live we will update you at ${email}.`,
  });
});

// Step 1 of Register: Send 6-digit Email verification code
app.post('/api/auth/send-register-otp', async (req, res) => {
  const { name, phone, email, password } = req.body;
  if (!name || !phone || !email || !password) {
    return res.status(400).json({ error: 'Name, 10-digit mobile number, email, and password are required.' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }
  const phoneCheck = normalizeIndianPhone(phone);
  if (!phoneCheck.ok) return res.status(400).json({ error: phoneCheck.error });

  const emailCheck = await validateRealEmail(email);
  if (!emailCheck.ok) return res.status(400).json({ error: emailCheck.error });

  const normalizedEmail = emailCheck.email;
  const normalizedPhone = phoneCheck.phone;
  const store = readStore();
  if (store.users.some((u) => u.email === normalizedEmail || (u.phone && u.phone === normalizedPhone))) {
    return res.status(409).json({ error: 'An account with this email or mobile number already exists.' });
  }
  const code = await createOtp(normalizedEmail, 'register');
  const mail = await sendOtpEmail({ to: normalizedEmail, code, purpose: 'register' });
  if (!mail.sent) {
    return res.status(500).json({
      error: `Could not send verification code.${mail.note ? ` (${mail.note})` : ' Check email settings.'}`,
    });
  }
  res.json({ ok: true, message: `6-digit verification code sent to ${normalizedEmail}` });
});

// Step 2 of Register: Verify Email code & create account
app.post('/api/auth/signup', async (req, res) => {
  const { name, phone, email, password, otp } = req.body;
  if (!name || !phone || !email || !password || !otp) {
    return res.status(400).json({ error: 'All fields and the 6-digit verification code are required.' });
  }
  const phoneCheck = normalizeIndianPhone(phone);
  if (!phoneCheck.ok) return res.status(400).json({ error: phoneCheck.error });
  const emailCheck = await validateRealEmail(email);
  if (!emailCheck.ok) return res.status(400).json({ error: emailCheck.error });

  const normalizedEmail = emailCheck.email;
  const normalizedPhone = phoneCheck.phone;
  if (!(await verifyOtp(normalizedEmail, 'register', otp))) {
    return res.status(400).json({ error: 'Invalid or expired verification code.' });
  }
  const store = readStore();
  if (store.users.some((u) => u.email === normalizedEmail || (u.phone && u.phone === normalizedPhone))) {
    return res.status(409).json({ error: 'An account with this Gmail or mobile number already exists.' });
  }
  const passwordHash = await hashPassword(password);
  const newUser = {
    id: `usr_${Date.now()}`,
    name: name.trim(),
    phone: normalizedPhone,
    email: normalizedEmail,
    provider: 'gmail',
    gmailVerified: true,
    passwordHash,
    createdAt: new Date().toISOString(),
  };
  store.users.push(newUser);

  // If Waitlisting is ON (tickets not live yet), automatically add registered user to Waitlist
  let waitlisted = false;
  if (!store.ticketsLive) {
    if (!Array.isArray(store.waitlist)) store.waitlist = [];
    if (!store.waitlist.some((w) => w.email === normalizedEmail)) {
      store.waitlist.unshift({
        id: `wl_${Date.now()}`,
        name: newUser.name,
        phone: newUser.phone,
        email: normalizedEmail,
        createdAt: new Date().toISOString(),
      });
      waitlisted = true;
    }
  }
  writeStore(store);

  if (waitlisted) {
    sendMarketingEmail({
      to: normalizedEmail,
      subject: 'Registered & Waitlisted — Fragzen Arena Bengaluru',
      headline: `Welcome, ${newUser.name}!`,
      bodyText: `Your Fragzen Arena account is verified and you are now on the Priority Waitlist.\n\nOnce the 25 Squad Slots go live, we will update you immediately on this Gmail!`,
    }).catch(() => {});
  }

  const token = signToken(newUser);
  setAuthCookie(res, 'fxa_session', token, 7 * 24 * 60 * 60 * 1000);
  res.status(201).json({
    token,
    waitlisted,
    user: {
      id: newUser.id,
      name: newUser.name,
      phone: newUser.phone,
      email: newUser.email,
      provider: newUser.provider,
      gmailVerified: newUser.gmailVerified,
    },
  });
});

// Forgot Password Step 1: Send 6-digit Reset Code to Gmail
app.post('/api/auth/forgot-password', async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Enter your registered Gmail address.' });
  const normalizedEmail = email.trim().toLowerCase();
  const store = readStore();
  const user = store.users.find((u) => u.email === normalizedEmail);
  if (!user) {
    return res.status(404).json({ error: 'No account found with this Gmail address.' });
  }
  const code = await createOtp(normalizedEmail, 'reset');
  const mail = await sendOtpEmail({ to: normalizedEmail, code, purpose: 'reset' });
  if (!mail.sent) {
    return res.status(500).json({ error: 'Could not send reset email.' });
  }
  res.json({ ok: true, message: `Password reset code sent to ${normalizedEmail}` });
});

// Forgot Password Step 2: Verify Reset Code & Save New Password
app.post('/api/auth/reset-password', async (req, res) => {
  const { email, otp, newPassword } = req.body;
  if (!email || !otp || !newPassword) {
    return res.status(400).json({ error: 'Gmail, reset code, and new password are required.' });
  }
  const normalizedEmail = email.trim().toLowerCase();
  if (!(await verifyOtp(normalizedEmail, 'reset', otp))) {
    return res.status(400).json({ error: 'Invalid or expired reset code.' });
  }
  const store = readStore();
  const user = store.users.find((u) => u.email === normalizedEmail);
  if (!user) return res.status(404).json({ error: 'Account not found.' });
  user.passwordHash = await hashPassword(newPassword);
  writeStore(store);
  res.json({ ok: true, message: 'Password updated! You can now log in.' });
});

// Google OAuth Sign-In (verifies Google ID token when GOOGLE_CLIENT_ID is configured)
app.post('/api/auth/google', async (req, res) => {
  const { credential } = req.body;
  const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!googleClientId) {
    return res.status(503).json({ error: 'Google Sign-In is not configured on the server yet.' });
  }
  if (!credential) {
    return res.status(400).json({ error: 'Missing Google credential.' });
  }
  try {
    const infoRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`, {
      signal: AbortSignal.timeout(6000),
    });
    const payload = await infoRes.json();
    if (!infoRes.ok || payload.aud !== googleClientId || payload.email_verified !== 'true') {
      return res.status(401).json({ error: 'Google token verification failed.' });
    }
    const normalizedEmail = String(payload.email || '').trim().toLowerCase();
    const store = readStore();
    let user = store.users.find((u) => u.email === normalizedEmail);
    let waitlisted = false;
    if (!user) {
      user = {
        id: `usr_${Date.now()}`,
        name: payload.name || normalizedEmail.split('@')[0],
        phone: '',
        email: normalizedEmail,
        provider: 'google',
        gmailVerified: true,
        passwordHash: null,
        createdAt: new Date().toISOString(),
      };
      store.users.push(user);
    }
    if (!store.ticketsLive) {
      if (!Array.isArray(store.waitlist)) store.waitlist = [];
      if (!store.waitlist.some((w) => w.email === normalizedEmail)) {
        store.waitlist.unshift({
          id: `wl_${Date.now()}`,
          name: user.name,
          phone: user.phone || '',
          email: normalizedEmail,
          createdAt: new Date().toISOString(),
        });
        waitlisted = true;
      }
    }
    writeStore(store);
    const token = signToken(user);
    setAuthCookie(res, 'fxa_session', token, 7 * 24 * 60 * 60 * 1000);
    return res.json({
      token,
      waitlisted,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone || '',
        email: user.email,
        provider: user.provider,
        gmailVerified: true,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: `Google sign-in error: ${err.message}` });
  }
});

// Login (supports Email or 10-digit Mobile Number)
app.post('/api/auth/signin', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email/Mobile and password are required.' });
  }
  const rawId = email.trim().toLowerCase();
  const phoneDigits = rawId.replace(/\D/g, '');
  const cleanPhone = phoneDigits.length === 12 && phoneDigits.startsWith('91') ? phoneDigits.slice(2) : phoneDigits;
  const store = readStore();
  const user = store.users.find(
    (u) => u.email === rawId || (u.phone && (u.phone === rawId || (cleanPhone.length === 10 && u.phone === cleanPhone)))
  );
  if (!user || !user.passwordHash) {
    return res.status(401).json({ error: 'Invalid credentials.' });
  }
  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid credentials.' });
  }
  if (!user.passwordHash.startsWith('$argon2')) {
    user.passwordHash = await hashPassword(password);
    writeStore(store);
  }
  const token = signToken(user);
  setAuthCookie(res, 'fxa_session', token, 7 * 24 * 60 * 60 * 1000);
  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      phone: user.phone || '',
      email: user.email,
      provider: user.provider,
      gmailVerified: user.gmailVerified,
    },
  });
});

// Gmail Quick Landing Sign-In
app.post('/api/auth/gmail', (req, res) => {
  const { email, name } = req.body;
  if (!email || !email.trim().toLowerCase().endsWith('@gmail.com')) {
    return res.status(400).json({ error: 'Please enter a valid @gmail.com address.' });
  }
  const normalizedEmail = email.trim().toLowerCase();
  const store = readStore();
  let user = store.users.find((u) => u.email === normalizedEmail);
  if (!user) {
    user = {
      id: `usr_${Date.now()}`,
      name: (name && name.trim()) || normalizedEmail.split('@')[0],
      email: normalizedEmail,
      provider: 'gmail',
      gmailVerified: true,
      passwordHash: null,
      createdAt: new Date().toISOString(),
    };
    store.users.push(user);
    writeStore(store);
  }
  const token = signToken(user);
  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      provider: user.provider,
      gmailVerified: true,
    },
  });
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  const store = readStore();
  const user = store.users.find((u) => u.id === req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  res.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      provider: user.provider,
      gmailVerified: user.gmailVerified,
    },
  });
});

// Public Slots with live booked count
app.get('/api/slots', (_req, res) => {
  const store = readStore();
  const slotsWithAvailability = store.slots.map((slot) => {
    const bookedCount = store.bookings.filter(
      (b) => b.slotId === slot.id && b.paymentStatus === 'PAID'
    ).length;
    return {
      ...slot,
      bookedSquads: bookedCount,
      remainingSquads: Math.max(0, slot.maxSquads - bookedCount),
    };
  });
  res.json({ slots: slotsWithAvailability });
});

// Public Toredo Cafe Menu
app.get('/api/menu', (_req, res) => {
  const store = readStore();
  res.json({ menu: store.menu });
});

// Create Booking + UPI QR Scanner Payment + Gmail Receipt
app.post('/api/bookings', authMiddleware, async (req, res) => {
  const { slotId, date, squadName, players, foodItems, paymentMethod, utr } = req.body;

  if (!utr || utr.trim().length < 6) {
    return res.status(400).json({
      error: 'Please enter a valid UPI Transaction / UTR Reference ID after scanning & paying.',
    });
  }

  if (!slotId || !date || !squadName || !Array.isArray(players) || players.length !== 4) {
    return res.status(400).json({
      error: 'Slot, date, squad name, and exactly 4 PUBG players are required.',
    });
  }

  for (const p of players) {
    if (!p.name?.trim() || !p.pubgId?.trim()) {
      return res.status(400).json({ error: 'Each of the 4 players must have a name and PUBG ID.' });
    }
  }

  const store = readStore();
  const idempotencyKey = req.headers['idempotency-key']?.toString().trim();
  if (idempotencyKey) {
    const existing = store.bookings.find((b) => b.idempotencyKey === idempotencyKey && b.userId === req.user.id);
    if (existing) {
      return res.status(200).json({ booking: existing, idempotentReplay: true });
    }
  }
  if (!store.ticketsLive) {
    return res.status(403).json({
      error: 'Tickets are not live yet! Join the Notify Me waitlist and we will update you once tickets go live.',
    });
  }
  if (store.bookings.some((b) => b.userId === req.user.id)) {
    return res.status(409).json({
      error: 'One booking per account only. Your squad slot is already locked and cannot be booked again.',
    });
  }
  const slot = store.slots.find((s) => s.id === slotId);
  if (!slot) {
    return res.status(404).json({ error: 'Selected tournament slot not found.' });
  }

  const bookedCount = store.bookings.filter(
    (b) => b.slotId === slot.id && b.date === date && b.paymentStatus === 'PAID'
  ).length;
  if (bookedCount >= slot.maxSquads) {
    return res.status(409).json({ error: 'This slot is full for the selected date.' });
  }

  const validatedFood = [];
  let foodExtraTotal = 0;
  if (Array.isArray(foodItems)) {
    for (const item of foodItems) {
      const menuEntry = store.menu.find((m) => m.id === item.id);
      if (menuEntry) {
        validatedFood.push({
          id: menuEntry.id,
          name: menuEntry.name,
          extraPrice: menuEntry.extraPrice || 0,
          qty: 1,
        });
        foodExtraTotal += menuEntry.extraPrice || 0;
      }
    }
  }

  if (validatedFood.length !== 1) {
    return res.status(400).json({
      error: 'Please choose 1 compulsory meal option (Sandwiches, Burgers, or Pizzas) for your squad.',
    });
  }

  const squadPrice = 2000;
  const foodTotal = foodExtraTotal;
  const totalAmount = squadPrice + foodExtraTotal;
  const bookingCode = `FXA-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
  const transactionId = utr.trim();

  const owner = store.users.find((u) => u.id === req.user.id);
  const booking = {
    id: `bkg_${Date.now()}`,
    ...(idempotencyKey ? { idempotencyKey } : {}),
    bookingCode,
    userId: req.user.id,
    userEmail: req.user.email,
    userPhone: owner?.phone || '',
    squadName: squadName.trim(),
    players: players.map((p) => ({ name: p.name.trim(), pubgId: p.pubgId.trim() })),
    slotId: slot.id,
    slotLabel: `${slot.title} (${slot.time})`,
    map: slot.map,
    zone: slot.zone,
    date,
    foodItems: validatedFood,
    squadPrice,
    foodTotal,
    totalAmount,
    paymentMethod: paymentMethod || 'UPI Direct',
    transactionId,
    paymentStatus: 'PAID',
    createdAt: new Date().toISOString(),
  };

  const emailResult = await sendBookingEmail(booking);
  booking.emailStatus = {
    mode: emailResult.mode,
    sent: emailResult.sent,
    note: emailResult.note,
  };
  booking.emailHtml = emailResult.html;

  store.bookings.unshift(booking);
  writeStore(store);

  res.status(201).json({ booking });
});

app.get('/api/bookings/my', authMiddleware, (req, res) => {
  const store = readStore();
  const bookings = store.bookings.filter((b) => b.userId === req.user.id);
  res.json({ bookings });
});

app.delete('/api/bookings/:id', authMiddleware, (_req, res) => {
  return res.status(403).json({
    error: 'Bookings are final and cannot be cancelled once payment is completed.',
  });
});

function adminMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const bearer = header.startsWith('Bearer ') ? header.slice(7) : null;
  const token = bearer || req.cookies?.fxa_admin_session;
  if (!token) {
    return res.status(401).json({ error: 'Admin authentication required' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role !== 'admin') {
      return res.status(403).json({ error: 'Organizer access only' });
    }
    req.admin = decoded;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired admin session' });
  }
}

// Admin Login
app.post('/api/admin/login', (req, res) => {
  const { passcode } = req.body;
  if (!passcode || passcode !== ADMIN_PASSCODE) {
    return res.status(401).json({ error: 'Invalid organizer passcode.' });
  }
  const token = jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: '24h' });
  setAuthCookie(res, 'fxa_admin_session', token, 24 * 60 * 60 * 1000);
  res.json({ token });
});

// Admin Backup Download (JSON snapshot)
app.get('/api/admin/backup.json', adminMiddleware, (_req, res) => {
  const store = readStore();
  res.setHeader('Content-Disposition', 'attachment; filename="fragzen-backup.json"');
  res.json({ exportedAt: new Date().toISOString(), ...store });
});

// Admin Overview (All Squads, Marketing Funnel, Revenue, Velocity, Latency & Pagination)
app.get('/api/admin/overview', adminMiddleware, (req, res) => {
  const store = readStore();
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
  const bookings = store.bookings || [];
  const users = store.users || [];
  const totalBookings = bookings.length;
  const totalRevenue = bookings.reduce((sum, b) => sum + (Number(b.totalAmount) || 0), 0);
  const prizePool = 15000;
  const netProfit = totalRevenue - prizePool;

  const mealCounts = { Sandwiches: 0, Burgers: 0, Pizzas: 0 };
  let upgradeRevenue = 0;
  let upgradedSquads = 0;
  const dailyMap = {};

  for (const b of bookings) {
    const dishName = b.foodItems?.[0]?.name || '';
    const extra = Number(b.foodTotal) || 0;
    upgradeRevenue += extra;
    if (extra > 0) upgradedSquads += 1;

    if (dishName.toLowerCase().includes('burger')) mealCounts.Burgers += 1;
    else if (dishName.toLowerCase().includes('pizza')) mealCounts.Pizzas += 1;
    else mealCounts.Sandwiches += 1;

    const day = (b.createdAt || '').slice(0, 10) || 'Unknown';
    if (!dailyMap[day]) dailyMap[day] = { date: day, bookings: 0, revenue: 0 };
    dailyMap[day].bookings += 1;
    dailyMap[day].revenue += Number(b.totalAmount) || 0;
  }

  const bookedUserIds = new Set(bookings.map((b) => b.userId));
  const unconvertedLeads = users
    .filter((u) => !bookedUserIds.has(u.id))
    .map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone || '',
      createdAt: u.createdAt,
    }));

  const convertedUsers = users.length - unconvertedLeads.length;
  const conversionRate = users.length > 0 ? Math.round((convertedUsers / users.length) * 100) : 0;
  const upgradeRate = totalBookings > 0 ? Math.round((upgradedSquads / totalBookings) * 100) : 0;
  const avgTicket = totalBookings > 0 ? Math.round(totalRevenue / totalBookings) : 0;

  res.json({
    stats: {
      totalBookings,
      maxSlots: 25,
      remainingSlots: Math.max(0, 25 - totalBookings),
      fillRate: Math.round((totalBookings / 25) * 100),
      totalPlayers: totalBookings * 4,
      totalRevenue,
      prizePool,
      netProfit,
      avgTicket,
      upgradeRevenue,
      upgradeRate,
      mealCounts,
      totalUsers: users.length,
      convertedUsers,
      unconvertedCount: unconvertedLeads.length,
      conversionRate,
      waitlistCount: (store.waitlist || []).length,
      totalVisits: store.totalVisits || 0,
      todayVisits: store.dailyVisits?.[new Date().toISOString().slice(0, 10)] || 0,
      ticketsLive: Boolean(store.ticketsLive),
      landingMode: store.landingMode || (store.ticketsLive ? 'live' : 'coming_soon'),
      dailyVelocity: Object.values(dailyMap).sort((a, b) => a.date.localeCompare(b.date)),
      latency: getLatencyStats(),
      smtpConfigured: Boolean(process.env.BREVO_API_KEY || (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD)),
      gmailUser: process.env.GMAIL_USER || '',
    },
    pagination: {
      page,
      limit,
      totalBookings,
      totalPages: Math.max(1, Math.ceil(totalBookings / limit)),
    },
    waitlist: store.waitlist || [],
    unconvertedLeads,
    bookings: bookings
      .slice((page - 1) * limit, page * limit)
      .map(({ emailHtml: _omit, ...rest }) => rest),
  });
});

// Admin Excel (.xlsx) Export (3 Sheets: Squad Bookings, Meal Summary, Unconverted Leads)
app.get('/api/admin/export.xlsx', adminMiddleware, (_req, res) => {
  const store = readStore();
  const bookings = store.bookings || [];
  const users = store.users || [];

  const rows = bookings.map((b, i) => ({
    '#': i + 1,
    'Booking Code': b.bookingCode,
    'Match Date': b.date,
    'Squad Name': b.squadName,
    'Player 1': b.players?.[0] ? `${b.players[0].name} (${b.players[0].pubgId})` : '',
    'Player 2': b.players?.[1] ? `${b.players[1].name} (${b.players[1].pubgId})` : '',
    'Player 3': b.players?.[2] ? `${b.players[2].name} (${b.players[2].pubgId})` : '',
    'Player 4': b.players?.[3] ? `${b.players[3].name} (${b.players[3].pubgId})` : '',
    'Meal Choice': b.foodItems?.[0]?.name || 'Complimentary Sandwiches',
    'Total Paid (INR)': b.totalAmount,
    'Payment Method': b.paymentMethod,
    'Transaction ID': b.transactionId,
    'Customer Gmail': b.userEmail,
    'Mobile Number': b.userPhone || '',
    'Booked At': b.createdAt,
  }));

  const mealCounts = { Sandwiches: 0, Burgers: 0, Pizzas: 0 };
  for (const b of bookings) {
    const dishName = b.foodItems?.[0]?.name || '';
    if (dishName.toLowerCase().includes('burger')) mealCounts.Burgers += 1;
    else if (dishName.toLowerCase().includes('pizza')) mealCounts.Pizzas += 1;
    else mealCounts.Sandwiches += 1;
  }

  const summaryRows = [
    { 'Meal Option': 'Complimentary Sandwiches (For 4)', 'Squad Count': mealCounts.Sandwiches },
    { 'Meal Option': 'Burgers Upgrade (For 4)', 'Squad Count': mealCounts.Burgers },
    { 'Meal Option': 'Pizzas Upgrade (Squad Combo)', 'Squad Count': mealCounts.Pizzas },
  ];

  const bookedUserIds = new Set(bookings.map((b) => b.userId));
  const leadRows = users
    .filter((u) => !bookedUserIds.has(u.id))
    .map((u, i) => ({
      '#': i + 1,
      Name: u.name,
      'Mobile Number': u.phone || '',
      Gmail: u.email,
      'Registered At': u.createdAt,
    }));

  const wb = XLSX.utils.book_new();
  const wsBookings = XLSX.utils.json_to_sheet(rows);
  const wsMeals = XLSX.utils.json_to_sheet(summaryRows);
  const wsLeads = XLSX.utils.json_to_sheet(leadRows);
  const wsWaitlist = XLSX.utils.json_to_sheet(
    (store.waitlist || []).map((w, i) => ({
      '#': i + 1,
      Name: w.name,
      'Mobile Number': w.phone,
      Gmail: w.email,
      'Joined At': w.createdAt,
    }))
  );
  XLSX.utils.book_append_sheet(wb, wsBookings, 'Squad Bookings');
  XLSX.utils.book_append_sheet(wb, wsMeals, 'Meal Summary');
  XLSX.utils.book_append_sheet(wb, wsLeads, 'Unconverted Leads');
  XLSX.utils.book_append_sheet(wb, wsWaitlist, 'Notify Me Waitlist');

  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', 'attachment; filename="Fragzen-Arena-Bookings.xlsx"');
  res.send(buffer);
});

app.post('/api/admin/test-email', adminMiddleware, async (req, res) => {
  const { to } = req.body;
  const targetEmail = (to && to.trim()) || process.env.GMAIL_USER;
  if (!targetEmail) {
    return res.status(400).json({ error: 'Provide a recipient email or set GMAIL_USER in .env' });
  }
  const sampleBooking = {
    bookingCode: 'FXA-TEST1',
    squadName: 'TEST SQUAD',
    slotLabel: 'DEBUT 4-MATCH SERIES // EDITION 01 (02:00 PM - 06:30 PM)',
    date: new Date().toISOString().split('T')[0],
    transactionId: 'TXNTEST1234',
    paymentMethod: 'UPI Direct',
    totalAmount: 2000,
    squadPrice: 2000,
    userEmail: targetEmail,
    players: [
      { name: 'Player 1', pubgId: 'ID101' },
      { name: 'Player 2', pubgId: 'ID102' },
      { name: 'Player 3', pubgId: 'ID103' },
      { name: 'Player 4', pubgId: 'ID104' },
    ],
    foodItems: [{ name: 'Complimentary Sandwiches (For 4)', extraPrice: 0, qty: 1 }],
  };
  const result = await sendBookingEmail(sampleBooking);
  res.json(result);
});

app.post('/api/admin/send-reminders', adminMiddleware, async (_req, res) => {
  const store = readStore();
  const bookings = store.bookings || [];
  let sentCount = 0;
  let failedCount = 0;

  for (const b of bookings) {
    const r = await sendReminderEmail(b);
    if (r.sent) sentCount += 1;
    else failedCount += 1;
  }

  res.json({
    total: bookings.length,
    sentCount,
    failedCount,
  });
});

// Marketing Automation: Nudge Unconverted Leads
app.post('/api/admin/nudge-leads', adminMiddleware, async (_req, res) => {
  const store = readStore();
  const bookings = store.bookings || [];
  const users = store.users || [];
  const bookedIds = new Set(bookings.map((b) => b.userId));
  const leads = users.filter((u) => !bookedIds.has(u.id));
  const remaining = Math.max(0, 25 - bookings.length);

  let sentCount = 0;
  for (const lead of leads) {
    const r = await sendMarketingEmail({
      to: lead.email,
      subject: `Only ${remaining}/25 Squad Slots Left — Fragzen Arena Bengaluru`,
      headline: `Your Squad Slot Is Waiting, ${lead.name}!`,
      bodyText: `You registered on Fragzen Arena, and only ${remaining} out of 25 squad slots remain for our 4-Match Most-Kills Championship.\n\n1st Prize: ₹10,000 • Runner-Up: ₹5,000\nTicket: ₹2,000 for 4 Players (Complimentary Meal Included)\n\nLock your squad before slots sell out!`,
    });
    if (r.sent) sentCount += 1;
  }

  res.json({ totalLeads: leads.length, sentCount });
});

// Marketing Automation: Custom Email Broadcast
app.post('/api/admin/broadcast', adminMiddleware, async (req, res) => {
  const { target, subject, headline, message } = req.body;
  if (!subject?.trim() || !message?.trim()) {
    return res.status(400).json({ error: 'Subject and message are required.' });
  }

  const store = readStore();
  const bookings = store.bookings || [];
  const users = store.users || [];
  const bookedIds = new Set(bookings.map((b) => b.userId));

  let recipients = [];
  if (target === 'booked') {
    recipients = [...new Set(bookings.map((b) => b.userEmail))];
  } else if (target === 'leads') {
    recipients = [...new Set(users.filter((u) => !bookedIds.has(u.id)).map((u) => u.email))];
  } else {
    recipients = [...new Set(users.map((u) => u.email))];
  }

  let sentCount = 0;
  for (const email of recipients) {
    const r = await sendMarketingEmail({
      to: email,
      subject: subject.trim(),
      headline: (headline && headline.trim()) || subject.trim(),
      bodyText: message.trim(),
    });
    if (r.sent) sentCount += 1;
  }

  res.json({ totalRecipients: recipients.length, sentCount });
});

// Instagram Marketing Automation (Draft -> Ask Organizer Approval -> Publish)
app.get('/api/admin/instagram/campaigns', adminMiddleware, (_req, res) => {
  const store = readStore();
  res.json({
    campaigns: store.campaigns || [],
    igConfigured: Boolean(
      process.env.INSTAGRAM_ACCESS_TOKEN && process.env.INSTAGRAM_BUSINESS_ID
    ),
  });
});

app.post('/api/admin/instagram/generate', adminMiddleware, (_req, res) => {
  const store = readStore();
  const remaining = Math.max(0, 25 - (store.bookings || []).length);
  const now = Date.now();

  const generated = [
    {
      id: `ig_${now}_1`,
      type: 'INSTAGRAM POST / REEL',
      title: 'Bangalore Squad Showdown Launch',
      image: '/images/character-duo.jpg',
      targeting: 'Bengaluru (+25 km) • Ages 16–28 • PUBG Mobile / BGMI / Esports',
      caption: `🔥 BENGALURU GAMERS — IT'S TIME TO DROP! 🔥\n\nFragzen Arena presents the 4-Match Most-Kills PUBG Mobile Championship right in the heart of Bengaluru (Lady Curzon Rd, off Infantry Rd)!\n\n🏆 1st Prize: ₹10,000\n🥈 Runner-Up: ₹5,000\n🎟️ Squad Ticket: ₹2,000 (4 Players + Complimentary Meal Included)\n📱 Phone Only (iPhone & Android — No Laptops)\n⚡ Only ${remaining}/25 Squad Slots Left!\n\nLock your squad now before slots sell out! Link in bio.`,
      hashtags: '#FragzenArena #BangaloreGaming #BengaluruEsports #PUBGMobileIndia #BGMIBangalore #BengaluruEvents #MobileEsports #LadyCurzonRoad',
      status: 'PENDING_APPROVAL',
      createdAt: new Date().toISOString(),
    },
    {
      id: `ig_${now}_2`,
      type: 'INSTAGRAM STORY / AD',
      title: '₹15,000 Prize Pool + Phone-Only Drop',
      image: '/images/prize-trophy.jpg',
      targeting: 'Koramangala, Indiranagar, HSR, MG Road, Shivaji Nagar • Mobile Gamers',
      caption: `4 MATCHES. MOST KILLS WINS. ₹15,000 CASH ON THE LINE. 💀🏆\n\nBring your 4-player squad & your phones to Fragzen Arena Bengaluru!\n✅ ₹2,000 per squad (4 Players)\n✅ Complimentary Meal Included\n✅ Only ${remaining} slots remaining!\n\nTap the link in bio to register & print your official pass instantly.`,
      hashtags: '#PUBGBangalore #BGMIIndia #EsportsBengaluru #FragzenArena #GamingCommunityIndia',
      status: 'PENDING_APPROVAL',
      createdAt: new Date().toISOString(),
    },
    {
      id: `ig_${now}_3`,
      type: 'URGENCY SCARCITY POST',
      title: `Only ${remaining}/25 Slots Left in Bengaluru`,
      image: '/images/mobile-squad.jpg',
      targeting: 'Bengaluru College & Esports Lookalike Audience (18–26)',
      caption: `⏳ SLOTS FILLING FAST — ONLY ${remaining} OF 25 SQUAD SLOTS LEFT!\n\nDon't miss Bengaluru's hottest offline mobile battleground at Fragzen Arena.\n🎯 4 Matches (Erangel • Miramar • Sanhok • Vikendi)\n🍔 Complimentary Meal Included in ₹2,000 Ticket\n\nRegister your 4-player roster now & get your pass in Gmail!`,
      hashtags: '#FragzenArena #BengaluruGamers #PUBGTournament #BangaloreNightlife #EsportsIndia',
      status: 'PENDING_APPROVAL',
      createdAt: new Date().toISOString(),
    },
  ];

  store.campaigns = [...generated, ...(store.campaigns || [])];
  writeStore(store);
  res.status(201).json({ campaigns: store.campaigns });
});

app.put('/api/admin/instagram/campaigns/:id', adminMiddleware, (req, res) => {
  const store = readStore();
  const c = (store.campaigns || []).find((item) => item.id === req.params.id);
  if (!c) return res.status(404).json({ error: 'Campaign not found' });
  if (typeof req.body.caption === 'string') c.caption = req.body.caption;
  if (typeof req.body.hashtags === 'string') c.hashtags = req.body.hashtags;
  writeStore(store);
  res.json({ campaign: c });
});

app.post('/api/admin/instagram/campaigns/:id/approve', adminMiddleware, async (req, res) => {
  const store = readStore();
  const c = (store.campaigns || []).find((item) => item.id === req.params.id);
  if (!c) return res.status(404).json({ error: 'Campaign not found' });

  const igToken = process.env.INSTAGRAM_ACCESS_TOKEN;
  const igUserId = process.env.INSTAGRAM_BUSINESS_ID;
  const publicBaseUrl = process.env.PUBLIC_BASE_URL;

  if (igToken && igUserId && publicBaseUrl) {
    try {
      const fullCaption = `${c.caption}\n\n${c.hashtags}`;
      const imageUrl = `${publicBaseUrl.replace(/\/$/, '')}${c.image}`;
      const createRes = await fetch(
        `https://graph.facebook.com/v19.0/${igUserId}/media?image_url=${encodeURIComponent(
          imageUrl
        )}&caption=${encodeURIComponent(fullCaption)}&access_token=${encodeURIComponent(igToken)}`,
        { method: 'POST' }
      );
      const createData = await createRes.json();
      if (!createData.id) {
        throw new Error(createData.error?.message || 'Meta Graph media creation failed');
      }

      const pubRes = await fetch(
        `https://graph.facebook.com/v19.0/${igUserId}/media_publish?creation_id=${createData.id}&access_token=${encodeURIComponent(
          igToken
        )}`,
        { method: 'POST' }
      );
      const pubData = await pubRes.json();
      if (!pubData.id) {
        throw new Error(pubData.error?.message || 'Meta Graph publish failed');
      }

      c.status = 'PUBLISHED_LIVE';
      c.publishedAt = new Date().toISOString();
      c.igMediaId = pubData.id;
      writeStore(store);
      return res.json({ campaign: c, note: 'Published live to Instagram!' });
    } catch (err) {
      return res.status(502).json({ error: `Instagram API error: ${err.message}` });
    }
  }

  c.status = 'APPROVED_READY';
  c.approvedAt = new Date().toISOString();
  writeStore(store);
  res.json({
    campaign: c,
    note: 'Approved! Caption copied & poster ready (add INSTAGRAM_ACCESS_TOKEN, INSTAGRAM_BUSINESS_ID & PUBLIC_BASE_URL in .env for 1-click auto-post).',
  });
});

app.delete('/api/admin/instagram/campaigns/:id', adminMiddleware, (req, res) => {
  const store = readStore();
  store.campaigns = (store.campaigns || []).filter((item) => item.id !== req.params.id);
  writeStore(store);
  res.json({ ok: true });
});

app.post('/api/admin/toggle-tickets', adminMiddleware, async (req, res) => {
  const { live, notifyAll, landingMode } = req.body;
  const store = readStore();
  if (typeof live === 'boolean') {
    store.ticketsLive = live;
    store.landingMode = landingMode || (live ? 'live' : 'coming_soon');
  } else if (landingMode) {
    store.landingMode = landingMode;
    store.ticketsLive = landingMode === 'live';
  }
  writeStore(store);

  let notifiedCount = 0;
  let totalRecipients = 0;
  let lastError = null;
  if (store.ticketsLive && notifyAll) {
    const detectedBase = `${req.headers['x-forwarded-proto'] || req.protocol}://${req.get('host')}`;
    const baseUrl = (process.env.PUBLIC_BASE_URL || detectedBase).replace(/\/$/, '');
    const emails = [
      ...new Set(
        [
          ...(store.waitlist || []).map((w) => w.email),
          ...(store.users || []).map((u) => u.email),
        ].filter(Boolean)
      ),
    ];
    totalRecipients = emails.length;
    for (const email of emails) {
      const r = await sendMarketingEmail({
        to: email,
        subject: 'Fragzen Arena — Squad Slots Are Now Open',
        headline: 'Your Fragzen Arena Squad Access Is Ready',
        bodyText: `Hi Player,\n\nRegistration for the Fragzen Arena 4-Match Championship (25 Squad Slots, Bengaluru) is now open.\n\nYou can open the booking page below to reserve your squad slot and view your pass details:`,
        ctaText: 'Open Fragzen Arena Booking',
        ctaUrl: `${baseUrl}/?live=1`,
      });
      if (r.sent) {
        notifiedCount += 1;
      } else if (r.note) {
        lastError = r.note;
      }
    }
  }

  res.json({ ticketsLive: store.ticketsLive, landingMode: store.landingMode, notifiedCount, totalRecipients, lastError });
});

app.delete('/api/admin/bookings/:id', adminMiddleware, (req, res) => {
  const store = readStore();
  const idx = store.bookings.findIndex((b) => b.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Booking not found' });
  }
  store.bookings.splice(idx, 1);
  writeStore(store);
  res.json({ ok: true });
});

// Serve built frontend: cache hashed assets, never cache index.html
const distPath = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
  app.use(
    express.static(distPath, {
      maxAge: '7d',
      etag: true,
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html') || filePath.includes(`${path.sep}images${path.sep}`)) {
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        }
      },
    })
  );
  app.get('*', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

await connectDatabase();

app.listen(PORT, () => {
  console.log(`Fragzen Arena server running on http://localhost:${PORT}`);
});
