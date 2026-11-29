// Gravitasi — Sandbox Runtuh: every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 664 };
export const STEP = 1 / 60;
export const GRAVITY = { normal: 980, low: 320, zero: 0, reverse: -620 };
export const BEST_KEY = 'gravitasi-runtuh.best';

// Toolbar parts, in slot order (keys 1..7). w/h in px, r for circles.
export const PARTS = [
  { id: 'kayu', name: 'Balok Kayu', key: '1', kind: 'box', w: 132, h: 26, density: 1.0, friction: 0.55, rest: 0.05, color: '#c98f4e', dark: '#8a5a28', desc: 'Ringan, gampang runtuh' },
  { id: 'baja', name: 'Balok Baja', key: '2', kind: 'box', w: 132, h: 26, density: 2.6, friction: 0.45, rest: 0.02, color: '#7d9bb5', dark: '#4a6a86', desc: 'Berat, kokoh' },
  { id: 'kotak', name: 'Kotak Kayu', key: '3', kind: 'box', w: 58, h: 58, density: 1.0, friction: 0.6, rest: 0.05, color: '#d9a45f', dark: '#8a5a28', desc: 'Susun menara' },
  { id: 'bola', name: 'Bola Karet', key: '4', kind: 'circle', r: 24, density: 0.9, friction: 0.35, rest: 0.72, color: '#e5534b', dark: '#9c2b25', desc: 'Memantul tinggi' },
  { id: 'roda', name: 'Roda', key: '5', kind: 'circle', r: 32, density: 1.4, friction: 0.55, rest: 0.25, color: '#3f4a5a', dark: '#232b36', desc: 'Menggelinding jauh' },
  { id: 'balon', name: 'Balon', key: '6', kind: 'circle', r: 27, density: 0.12, friction: 0.4, rest: 0.3, color: '#f2c94c', dark: '#c79a1d', lift: 1150, desc: 'Terbang ke atas' },
  { id: 'bom', name: 'Bom', key: '7', kind: 'circle', r: 21, density: 1.2, friction: 0.5, rest: 0.1, color: '#2b2f38', dark: '#14161c', bomb: true, desc: 'Klik: meledak!' },
];

export const MODES = [
  { id: 'bebas', name: 'Bebas', desc: 'Sandbox bebas: bangun apa saja, runtuhkan sesukamu.' },
  { id: 'menara', name: 'Menara Runtuh', desc: 'Runtuhkan menara! Bom tersedia 3x. Tiap balok jatuh = +25.' },
  { id: 'jembatan', name: 'Jembatan', desc: 'Bangun jembatan di atas jurang, antar bola ke bendera. +500.' },
  { id: 'terbang', name: 'Terbang', desc: 'Angkat muatan dengan balon sampai ke bendera langit. +500.' },
];

export const PALETTE = {
  skyTop: '#7ec8f2', skyMid: '#bfe6f7', skyLow: '#ffe9b8',
  sun: '#ffd94d', cloud: '#ffffff',
  hillFar: '#8fc98a', hillNear: '#5da85e',
  ground: '#8a6a42', groundTop: '#6fbf5a', groundDark: '#5d4a2e',
  panel: '#1d2733', panelEdge: '#33465c', text: '#f2f5f7', muted: '#aeb9c6',
  accent: '#f2c94c', danger: '#e5534b', good: '#58c96b',
  toolbar: '#22303f', toolbarEdge: '#3d546e',
};
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
