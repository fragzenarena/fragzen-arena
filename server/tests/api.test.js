import test from 'node:test';
import assert from 'node:assert/strict';
import argon2 from 'argon2';
import { saveOtpToken, verifyOtpToken, readStore } from '../db.js';

test('Argon2id password hashing and verification', async () => {
  const hash = await argon2.hash('FragzenTest@2026', { type: argon2.argon2id });
  assert.ok(hash.startsWith('$argon2id$'));
  assert.equal(await argon2.verify(hash, 'FragzenTest@2026'), true);
  assert.equal(await argon2.verify(hash, 'WrongPassword'), false);
});

test('Stateless OTP token store saves, verifies once, and rejects reuse', async () => {
  await saveOtpToken('register:test@gmail.com', '654321', 60_000);
  assert.equal(await verifyOtpToken('register:test@gmail.com', '000000'), false);
  assert.equal(await verifyOtpToken('register:test@gmail.com', '654321'), true);
  assert.equal(await verifyOtpToken('register:test@gmail.com', '654321'), false);
});

test('Store schema exposes slots and menu defaults', () => {
  const store = readStore();
  assert.ok(Array.isArray(store.slots) && store.slots.length >= 1);
  assert.ok(Array.isArray(store.menu) && store.menu.length === 3);
});
