import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MongoClient } from 'mongodb';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

const DEFAULT_SLOTS = [
  {
    id: 'slot-series-1',
    title: 'DEBUT 4-MATCH SERIES // EDITION 01',
    map: '4 Matches (Erangel • Miramar • Sanhok • Vikendi)',
    mode: 'Most Kills Wins • TPP Squad (4 Players)',
    time: '02:00 PM - 06:30 PM',
    zone: 'Fragzen Arena HQ • High-Speed Wi-Fi',
    maxSquads: 25,
    pricePerSquad: 2000,
    prizePool: '1st: ₹10,000 • Runner-Up: ₹5,000',
  },
];

const DEFAULT_MENU = [
  {
    id: 'dish-sandwiches',
    name: 'Complimentary Sandwiches (For 4)',
    category: 'Included',
    description: '4 Grilled Club Sandwiches — covered inside your ₹2,000 ticket.',
    extraPrice: 0,
    tag: 'INCLUDED (₹0 EXTRA)',
    prepTime: '10 min',
  },
  {
    id: 'dish-burgers',
    name: 'Burgers Upgrade (For 4)',
    category: 'Upgrade',
    description: 'Upgrade to 4 Double Smash Burgers with melted cheddar & smoky sauce.',
    extraPrice: 400,
    tag: '+₹400 EXTRA',
    prepTime: '12 min',
  },
  {
    id: 'dish-pizzas',
    name: 'Pizzas Upgrade (Squad Combo)',
    category: 'Upgrade',
    description: 'Upgrade to 2 Large Artisan Pizzas loaded with cheese & toppings.',
    extraPrice: 600,
    tag: '+₹600 EXTRA',
    prepTime: '15 min',
  },
];

// High-concurrency in-memory cache for 1000+ req/sec throughput
let memoryStore = null;
let flushTimer = null;
let mongoCollection = null;
let otpCollection = null;
const memoryOtpMap = new Map();

function createDefaultStore() {
  return {
    users: [],
    bookings: [],
    campaigns: [],
    waitlist: [],
    totalVisits: 0,
    dailyVisits: {},
    ticketsLive: false,
    landingMode: 'coming_soon',
    slots: DEFAULT_SLOTS,
    menu: DEFAULT_MENU,
  };
}

function normalizeStore(raw) {
  const store = raw && typeof raw === 'object' ? { ...raw } : createDefaultStore();
  if (!Array.isArray(store.users)) store.users = [];
  if (!Array.isArray(store.bookings)) store.bookings = [];
  if (!Array.isArray(store.campaigns)) store.campaigns = [];
  if (!Array.isArray(store.waitlist)) store.waitlist = [];
  if (typeof store.totalVisits !== 'number') store.totalVisits = 0;
  if (!store.dailyVisits || typeof store.dailyVisits !== 'object') store.dailyVisits = {};
  if (typeof store.ticketsLive !== 'boolean') store.ticketsLive = false;
  if (!store.landingMode) store.landingMode = store.ticketsLive ? 'live' : 'coming_soon';
  store.slots = DEFAULT_SLOTS;
  store.menu = DEFAULT_MENU;
  return store;
}

function initFileStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    memoryStore = createDefaultStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(memoryStore, null, 2), 'utf-8');
  } else {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    memoryStore = normalizeStore(JSON.parse(raw));
  }
}

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    initFileStore();
    console.log('Database: using local JSON store (server/data/store.json)');
    return;
  }

  try {
    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
    await client.connect();
    const db = client.db('fragzen');
    mongoCollection = db.collection('app_state');
    otpCollection = db.collection('otp_tokens');
    otpCollection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }).catch(() => {});

    const existing = await mongoCollection.findOne({ _id: 'fragzen_store' });
    if (existing) {
      const { _id, ...rest } = existing;
      memoryStore = normalizeStore(rest);
    } else {
      memoryStore = createDefaultStore();
      await mongoCollection.updateOne(
        { _id: 'fragzen_store' },
        { $set: memoryStore },
        { upsert: true }
      );
    }
    console.log('Database: connected to MongoDB Atlas (fragzen.app_state)');
  } catch (err) {
    console.error('MongoDB connection failed, falling back to local JSON store:', err.message);
    mongoCollection = null;
    initFileStore();
  }
}

export function readStore() {
  if (!memoryStore) {
    initFileStore();
  }
  return memoryStore;
}

export function writeStore(data) {
  memoryStore = data;
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = setTimeout(() => {
    if (mongoCollection) {
      const { _id, ...payload } = memoryStore;
      mongoCollection
        .updateOne({ _id: 'fragzen_store' }, { $set: payload }, { upsert: true })
        .catch((err) => console.error('MongoDB write error:', err.message));
      return;
    }
    fs.promises.writeFile(STORE_PATH, JSON.stringify(memoryStore, null, 2), 'utf-8').catch(() => {});
  }, 50);
}

export async function saveOtpToken(key, code, ttlMs = 10 * 60 * 1000) {
  const expiresAt = new Date(Date.now() + ttlMs);
  memoryOtpMap.set(key, { code, expiresAt: expiresAt.getTime() });
  if (otpCollection) {
    await otpCollection
      .updateOne({ _id: key }, { $set: { code, expiresAt } }, { upsert: true })
      .catch(() => {});
  }
}

export async function verifyOtpToken(key, code) {
  const trimmed = String(code || '').trim();
  const mem = memoryOtpMap.get(key);
  if (mem && Date.now() <= mem.expiresAt && mem.code === trimmed) {
    memoryOtpMap.delete(key);
    if (otpCollection) otpCollection.deleteOne({ _id: key }).catch(() => {});
    return true;
  }
  if (otpCollection) {
    const doc = await otpCollection.findOne({ _id: key }).catch(() => null);
    if (doc && new Date(doc.expiresAt).getTime() >= Date.now() && doc.code === trimmed) {
      memoryOtpMap.delete(key);
      await otpCollection.deleteOne({ _id: key }).catch(() => {});
      return true;
    }
  }
  return false;
}
