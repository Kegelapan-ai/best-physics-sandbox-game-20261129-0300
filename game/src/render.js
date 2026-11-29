// Gravitasi — Sandbox Runtuh: all drawing. Canvas 2D, 1280x720 logical.
// Screens: title, play, paused, over (mission result).
import { FIELD, MODES, PALETTE, PARTS } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const MODE_NAMES = Object.fromEntries(MODES.map((m) => [m.id, m.name]));

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const W = FIELD.width, H = FIELD.height;

  function drawSky(s) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, PALETTE.skyTop); g.addColorStop(0.55, PALETTE.skyMid); g.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Sun.
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath(); ctx.arc(1080, 90, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,217,77,0.25)';
    ctx.beginPath(); ctx.arc(1080, 90, 62, 0, Math.PI * 2); ctx.fill();
    // Clouds.
    ctx.fillStyle = PALETTE.cloud;
    for (const c of s.clouds) {
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 52 * c.s, 20 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + 34 * c.s, c.y + 6 * c.s, 36 * c.s, 16 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x - 36 * c.s, c.y + 7 * c.s, 32 * c.s, 14 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Hills.
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath(); ctx.moveTo(0, FIELD.groundY);
    ctx.quadraticCurveTo(220, 560, 480, FIELD.groundY);
    ctx.quadraticCurveTo(760, 580, 1040, FIELD.groundY);
    ctx.quadraticCurveTo(1180, 600, 1280, FIELD.groundY);
    ctx.lineTo(1280, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  }

  function drawGround() {
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, FIELD.groundY, W, H - FIELD.groundY);
    ctx.fillStyle = PALETTE.groundTop;
    ctx.fillRect(0, FIELD.groundY, W, 10);
    ctx.fillStyle = PALETTE.groundDark;
    for (let x = 20; x < W; x += 90) { ctx.fillRect(x, FIELD.groundY + 22, 26, 6); ctx.fillRect(x + 40, FIELD.groundY + 38, 18, 5); }
  }

  function drawFlag(x, y, label) {
    ctx.strokeStyle = '#5d4a2e'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 92); ctx.stroke();
    ctx.fillStyle = PALETTE.good;
    ctx.beginPath(); ctx.moveTo(x, y - 92); ctx.lineTo(x + 52, y - 78); ctx.lineTo(x, y - 64); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1d2733'; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(label, x - 8, y + 22);
  }

  function drawBody(b) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);
    ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
    if (b.kind === 'circle') {
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = b.dark; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, b.r - 2, 0, Math.PI * 2); ctx.stroke();
      if (b.type === 'roda') {
        ctx.fillStyle = '#c8d2dc';
        ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#c8d2dc'; ctx.lineWidth = 4;
        for (let i = 0; i < 4; i += 1) {
          const a = (i * Math.PI) / 2;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * (b.r - 4), Math.sin(a) * (b.r - 4)); ctx.stroke();
        }
      } else if (b.type === 'balon') {
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath(); ctx.ellipse(-b.r * 0.35, -b.r * 0.4, b.r * 0.28, b.r * 0.16, -0.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#8a5a28'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, b.r); ctx.lineTo(0, b.r + 22); ctx.stroke();
      } else if (b.type === 'bom') {
        ctx.fillStyle = '#ffd94d';
        ctx.beginPath(); ctx.arc(0, -b.r - 2, 3, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, -b.r); ctx.lineTo(4, -b.r - 8); ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(Math.max(0, Math.ceil(b.fuse))), 0, 1);
      } else if (b.type === 'bola') {
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath(); ctx.arc(-7, -8, 6, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.fillStyle = b.color;
      roundRect(ctx, -b.w / 2, -b.h / 2, b.w, b.h, 5); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = b.dark; ctx.lineWidth = 3;
      roundRect(ctx, -b.w / 2 + 1, -b.h / 2 + 1, b.w - 2, b.h - 2, 5); ctx.stroke();
      if (b.type === 'kayu' || b.type === 'kotak') {
        ctx.strokeStyle = 'rgba(138,90,40,0.7)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-b.w / 2 + 8, 0); ctx.lineTo(b.w / 2 - 8, 0); ctx.stroke();
        ctx.beginPath(); ctx.arc(-b.w / 4, -b.h / 4, 3, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(b.w / 4, b.h / 4, 3, 0, Math.PI * 2); ctx.stroke();
      } else if (b.type === 'baja') {
        ctx.fillStyle = b.dark;
        for (const [kx, ky] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          ctx.beginPath(); ctx.arc(kx * (b.w / 2 - 10), ky * (b.h / 2 - 6), 3, 0, Math.PI * 2); ctx.fill();
        }
      } else if (b.type === 'ground' || b.type === 'cliff') {
        ctx.fillStyle = PALETTE.groundTop;
        ctx.fillRect(-b.w / 2, -b.h / 2, b.w, 8);
      }
    }
    ctx.restore();
  }

  function drawToolbar(s, ghost) {
    const y = 636;
    ctx.fillStyle = 'rgba(34,48,63,0.94)';
    roundRect(ctx, 8, y, W - 16, 76, 12); ctx.fill();
    ctx.strokeStyle = PALETTE.toolbarEdge; ctx.lineWidth = 2;
    roundRect(ctx, 8, y, W - 16, 76, 12); ctx.stroke();
    // Part slots.
    PARTS.forEach((p, i) => {
      const x = 20 + i * 108;
      const sel = s.selected === i;
      ctx.fillStyle = sel ? '#f2c94c' : '#2c3e50';
      roundRect(ctx, x, y + 8, 100, 60, 8); ctx.fill();
      if (sel) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; roundRect(ctx, x, y + 8, 100, 60, 8); ctx.stroke(); }
      // Mini icon.
      ctx.save(); ctx.translate(x + 50, y + 30);
      ctx.fillStyle = p.color;
      if (p.kind === 'circle') { ctx.beginPath(); ctx.arc(0, 0, Math.min(16, p.r * 0.6), 0, Math.PI * 2); ctx.fill(); }
      else { ctx.fillRect(-26, -8, 52, 16); }
      ctx.restore();
      ctx.fillStyle = sel ? '#1d2733' : '#eef1f5';
      ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(p.name, x + 50, y + 62);
      ctx.fillStyle = sel ? '#1d2733' : '#f2c94c'; ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText(`[${p.key}]`, x + 88, y + 20);
    });
    // Action buttons.
    const btns = [
      ['Spasi: Jeda', s.paused ? 'LANJUT' : 'JEDA'],
      ['G: Gravitasi', s.gravityName.toUpperCase()],
      ['W: Angin', s.windOn ? 'ANGIN ON' : 'ANGIN OFF'],
      ['R: Ulang', 'RESET'],
    ];
    btns.forEach(([label, val], i) => {
      const x = 790 + i * 118;
      ctx.fillStyle = '#31465e';
      roundRect(ctx, x, y + 8, 110, 60, 8); ctx.fill();
      ctx.fillStyle = '#aeb9c6'; ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(label, x + 55, y + 30);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(val, x + 55, y + 52);
    });
    // Ghost preview hint.
    if (ghost && ghost.visible) {
      ctx.save(); ctx.globalAlpha = 0.55;
      ctx.translate(ghost.x, ghost.y); ctx.rotate(ghost.angle);
      ctx.fillStyle = ghost.part.color;
      if (ghost.part.kind === 'circle') { ctx.beginPath(); ctx.arc(0, 0, ghost.part.r, 0, Math.PI * 2); ctx.fill(); }
      else ctx.fillRect(-ghost.part.w / 2, -ghost.part.h / 2, ghost.part.w, ghost.part.h);
      ctx.restore();
      ctx.fillStyle = '#1d2733'; ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Klik untuk menaruh — roda mouse: putar', ghost.x, Math.max(24, ghost.y - 44));
    }
  }

  function drawHud(s) {
    ctx.fillStyle = 'rgba(29,39,51,0.92)';
    roundRect(ctx, 8, 8, W - 16, 64, 10); ctx.fill();
    // Line 1: title left, score right — never overlapping.
    ctx.fillStyle = '#fff'; ctx.font = 'bold 20px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('GRAVITASI — Sandbox Runtuh', 22, 32);
    ctx.fillStyle = '#f2c94c'; ctx.textAlign = 'right';
    ctx.fillText(`SKOR ${s.score}`, W - 22, 32);
    // Line 2: objective left, mode stats right.
    ctx.fillStyle = '#aeb9c6'; ctx.font = '14px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(s.goalText, 22, 58);
    ctx.fillStyle = '#eef1f5'; ctx.textAlign = 'right';
    ctx.fillText(`Mode: ${MODE_NAMES[s.mode] || s.mode}   Bagian: ${s.bodies.filter((b) => !b.static).length}/120   Koin: ${s.coinsGot}   Runtuh: ${s.knocked}`, W - 22, 58);
    // Message toast, below the taller panel.
    if (s.messageT > 0 && s.message) {
      ctx.fillStyle = 'rgba(29,39,51,0.9)';
      const mw = ctx.measureText(s.message).width + 36;
      roundRect(ctx, (W - mw) / 2, 84, mw, 36, 10); ctx.fill();
      ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 17px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(s.message, W / 2, 108);
    }
  }

  function drawCoins(s) {
    for (const c of s.coins) {
      if (!c.active) continue;
      ctx.save(); ctx.translate(c.x, c.y);
      ctx.scale(Math.max(0.25, Math.abs(Math.cos(c.spin))), 1);
      ctx.fillStyle = '#f2c94c'; ctx.beginPath(); ctx.arc(0, 0, c.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c79a1d'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#8a6a00'; ctx.font = 'bold 14px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('C', 0, 1);
      ctx.restore();
    }
  }

  function drawParticles(s) {
    for (const p of s.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawOverlay(title, lines, accent) {
    // Left-side panel (x 40..620): the built scene stays visible on the right.
    ctx.fillStyle = 'rgba(10,18,28,0.45)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(29,39,51,0.96)';
    roundRect(ctx, 40, 150, 580, 380, 16); ctx.fill();
    ctx.strokeStyle = accent; ctx.lineWidth = 3;
    roundRect(ctx, 40, 150, 580, 380, 16); ctx.stroke();
    ctx.fillStyle = accent; ctx.font = 'bold 40px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(title, 330, 215);
    ctx.fillStyle = '#eef1f5'; ctx.font = '17px system-ui, sans-serif';
    lines.forEach((line, i) => ctx.fillText(line, 330, 262 + i * 30));
    ctx.fillStyle = '#aeb9c6'; ctx.font = '14px system-ui, sans-serif';
    ctx.fillText('Mode: 1 Bebas · 2 Menara · 3 Jembatan · 4 Terbang', 330, 262 + lines.length * 30 + 18);
  }

  function draw(s, screen, best, ghost) {
    ctx.save();
    if (s.shake > 0) ctx.translate(Math.sin(s.elapsed * 61) * s.shake * 0.5, Math.cos(s.elapsed * 53) * s.shake * 0.5);
    drawSky(s);
    drawGround();
    // Flags for the goal modes.
    if (s.mode === 'jembatan') drawFlag(1040, 540, 'FINISH');
    if (s.mode === 'terbang') drawFlag(640, 190, 'LANGIT');
    for (const b of s.bodies) drawBody(b);
    drawCoins(s);
    drawParticles(s);
    ctx.restore();
    drawToolbar(s, ghost);
    drawHud(s);
    if (screen === SCREEN_TITLE) {
      drawOverlay('GRAVITASI', [
        'Sandbox fisika: bangun, luncurkan, runtuhkan.',
        'Pilih bagian di toolbar (1-7), klik untuk menaruh,',
        'seret balok untuk memindah, klik bom untuk meledak.',
        'Runtuhkan menara, seberangkan roda, terbangkan muatan.',
      ], '#f2c94c');
      ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 20px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Tekan Enter / klik untuk mulai', 330, 478);
      ctx.fillStyle = '#aeb9c6'; ctx.font = '14px system-ui, sans-serif';
      ctx.fillText(`Skor terbaik: ${best}`, 330, 506);
    } else if (screen === SCREEN_PAUSED) {
      drawOverlay('JEDA', ['Game dijeda.', 'Spasi / P untuk lanjut, R untuk ulang mode.'], '#7ec8f2');
    } else if (screen === SCREEN_OVER) {
      drawOverlay('MISI SELESAI!', [
        `Skor: ${s.score}   ·   Koin: ${s.coinsGot}   ·   Runtuh: ${s.knocked}`,
        s.goalText,
        'Tekan R untuk main lagi, atau ganti mode (1-4).',
      ], '#58c96b');
      ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 20px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Tekan Enter untuk lanjut main', 330, 478);
    }
  }

  return { draw };
}
