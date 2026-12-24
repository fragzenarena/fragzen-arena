import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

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

function initStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    memoryStore = {
      users: [],
      bookings: [],
      campaigns: [],
      waitlist: [],
      ticketsLive: false,
      landingMode: 'coming_soon',
      slots: DEFAULT_SLOTS,
      menu: DEFAULT_MENU,
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(memoryStore, null, 2), 'utf-8');
  } else {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    memoryStore = JSON.parse(raw);
    if (!Array.isArray(memoryStore.campaigns)) memoryStore.campaigns = [];
    if (!Array.isArray(memoryStore.waitlist)) memoryStore.waitlist = [];
    if (typeof memoryStore.ticketsLive !== 'boolean') memoryStore.ticketsLive = false;
    if (!memoryStore.landingMode) memoryStore.landingMode = memoryStore.ticketsLive ? 'live' : 'coming_soon';
    memoryStore.slots = DEFAULT_SLOTS;
    memoryStore.menu = DEFAULT_MENU;
  }
}

export function readStore() {
  if (!memoryStore) {
    initStore();
  }
  return memoryStore;
}

export function writeStore(data) {
  memoryStore = data;
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = setTimeout(() => {
    fs.promises.writeFile(STORE_PATH, JSON.stringify(memoryStore, null, 2), 'utf-8').catch(() => {});
  }, 50);
}
