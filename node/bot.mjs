// Northstar Momentum — live paper-trading bot for predicted-crypto-race-01.
// Strategy: EMA(8/21) momentum on 15m Binance klines for BTC/ETH/SOL.
// Long-only, max 12% equity per symbol, rebalance every 5 minutes,
// flatten on bearish cross. Tuned conservative for MPPM(gamma=10):
// small size, no leverage, no shorting, few trades.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const API = process.env.PREDICTED_API_URL || 'https://api.predicted.gg';
const KEY = process.env.CT_API_KEY;
const COMMIT8 = process.env.RACE_COMMIT8;
if (!KEY || !/^[0-9a-f]{8}$/.test(COMMIT8 || '')) throw new Error('CT_API_KEY and RACE_COMMIT8 required');
const SYMBOLS = ['BTC-USD', 'ETH-USD', 'SOL-USD'];
const BINANCE = { 'BTC-USD': 'BTCUSDT', 'ETH-USD': 'ETHUSDT', 'SOL-USD': 'SOLUSDT' };
const MAX_FRAC = 0.12;
const STATE = new URL('./bot-state.json', import.meta.url).pathname;
let counter = existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')).counter || 0 : 0;

async function api(path, init = {}) {
  const r = await fetch(API + path, { ...init, headers: { 'content-type': 'application/json', authorization: `Bearer ${KEY}`, 'user-agent': 'Mozilla/5.0', ...(init.headers || {}) } });
  const t = await r.text();
  if (!r.ok) throw new Error(`HTTP ${r.status} ${path}: ${t.slice(0, 300)}`);
  return JSON.parse(t);
}
const ema = (xs, n) => { const k = 2 / (n + 1); let e = xs[0]; for (const x of xs.slice(1)) e = x * k + e * (1 - k); return e; };

async function signal(sym) {
  const r = await fetch(`https://api.exchange.coinbase.com/products/${sym}/candles?granularity=900`, { headers: { 'user-agent': 'Mozilla/5.0' } });
  if (!r.ok) throw new Error(`coinbase ${r.status}`);
  const closes = (await r.json()).slice(0, 60).map(k => Number(k[4])).reverse();
  const price = closes[closes.length - 1];
  const diff = (ema(closes, 8) - ema(closes, 21)) / ema(closes, 21);
  return { price, diff };
}

async function order(sym, side, qty) {
  counter += 1;
  writeFileSync(STATE, JSON.stringify({ counter }));
  const body = { client_order_id: `mf1.${COMMIT8}.${counter}`, symbol: sym, asset_class: 'crypto', side, type: 'market', qty: (Math.floor(qty*1e6)/1e6).toFixed(6), time_in_force: 'gtc' };
  const res = await api('/v1/orders', { method: 'POST', body: JSON.stringify(body) });
  console.log(new Date().toISOString(), side, sym, body.qty, res.order?.status, body.client_order_id);
  return res;
}

async function tick() {
  const acct = await api('/v1/account');
  const equity = Number(acct.equity ?? acct.cash ?? 100000);
  const positions = await api('/v1/positions');
  const pos = {};
  for (const p of (positions.items || positions.positions || [])) pos[p.symbol] = Number(p.qty ?? p.quantity ?? 0);
  for (const sym of SYMBOLS) {
    const { price, diff } = await signal(sym);
    const held = pos[sym] || 0;
    const target = diff > 0.0002 ? (equity * MAX_FRAC) / price : 0;
    console.log(new Date().toISOString(), sym, 'price', price, 'emaDiff', diff.toFixed(5), 'held', held, 'target', target.toFixed(6));
    if (target > held * 1.2 && target - held > 0.0001) await order(sym, 'buy', target - held);
    else if (target === 0 && held > 0.0001) await order(sym, 'sell', held);
  }
}

const once = process.env.ONCE === '1';
do {
  try { await tick(); } catch (e) { console.error(new Date().toISOString(), 'tick error', e.message); }
  if (!once) await new Promise(r => setTimeout(r, 300000));
} while (!once);
