// Everything you see: sky, blocks with their wet faces, water and its moving surface, the diver, the
// flag, the HUD, and the title, pause, drowned and won screens. Flat colours and hand-drawn shapes;
// the game loads no images.
import {
  AIR, BASIN, BLOCKS, CORAL, FLAG, GRASS, KELP, ROCK, SAND, SHELL, SHELL_GOAL, TIDE, TILE, VIEW,
} from './config.js';
import { MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON, TOOL_BUILD, TOOL_MINE } from './game.js';
import { PHASE_PASANG } from './tide.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const INK = '#eaf7f8';
const CYAN = '#5fe0ea';
const AMBER = '#ffc861';

// A rounded rectangle path; callers fill or stroke it afterwards.
function rounded(g, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + radius, y);
  g.arcTo(x + w, y, x + w, y + h, radius);
  g.arcTo(x + w, y + h, x, y + h, radius);
  g.arcTo(x, y + h, x, y, radius);
  g.arcTo(x, y, x + w, y, radius);
  g.closePath();
}

function panel(g, x, y, w, h, alpha = 0.55) {
  g.fillStyle = `rgba(5, 22, 30, ${alpha})`;
  rounded(g, x, y, w, h, 12);
  g.fill();
  g.strokeStyle = 'rgba(170, 232, 240, 0.25)';
  g.lineWidth = 2;
  g.stroke();
}

export function formatTime(seconds) {
  const total = Math.floor(seconds);
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const g = canvas.getContext('2d', { alpha: false });
  let t = 0;
  // On touch screens the HTML bar already shows the slots, so the canvas hotbar stays hidden.
  let touchUi = false;

  function drawSky() {
    const sky = g.createLinearGradient(0, 0, 0, VIEW.height);
    sky.addColorStop(0, '#08202c');
    sky.addColorStop(0.55, '#14515f');
    sky.addColorStop(1, '#0a2b36');
    g.fillStyle = sky;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    g.fillStyle = 'rgba(255, 238, 190, 0.13)';
    g.beginPath();
    g.arc(VIEW.width * 0.78, VIEW.height * 0.2, 110, 0, Math.PI * 2);
    g.fill();
  }

  // Small per-block marks that make each material readable.
  function blockMarks(id, sx, sy, x, y, wet) {
    if (id === GRASS) {
      g.strokeStyle = wet ? '#6fae6b' : '#8ed77f';
      g.lineWidth = 2;
      for (let i = 0; i < 4; i += 1) {
        const px = sx + 5 + i * 9;
        g.beginPath();
        g.moveTo(px, sy + 3);
        g.lineTo(px + 2, sy - 4);
        g.stroke();
      }
    } else if (id === SAND) {
      g.fillStyle = 'rgba(120, 90, 30, 0.28)';
      for (let i = 0; i < 5; i += 1) {
        const n = (x * 13 + y * 7 + i * 29) % 31;
        g.fillRect(sx + 4 + n, sy + 5 + ((n * 3) % 28), 3, 3);
      }
    } else if (id === CORAL) {
      g.fillStyle = 'rgba(255, 220, 210, 0.5)';
      g.beginPath();
      g.arc(sx + 12, sy + 24, 5, 0, Math.PI * 2);
      g.arc(sx + 26, sy + 14, 4, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(110, 20, 20, 0.35)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(sx + 10, sy + 34);
      g.lineTo(sx + 18, sy + 20);
      g.lineTo(sx + 16, sy + 8);
      g.stroke();
    } else if (id === KELP) {
      g.strokeStyle = wet ? '#6fd9a0' : '#79e6ae';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(sx + 20, sy + TILE);
      g.quadraticCurveTo(sx + 12, sy + 20, sx + 22, sy + 2);
      g.stroke();
      g.fillStyle = 'rgba(20, 90, 55, 0.55)';
      g.beginPath();
      g.ellipse(sx + 12, sy + 18, 7, 3, -0.5, 0, Math.PI * 2);
      g.fill();
    } else if (id === SHELL) {
      g.fillStyle = 'rgba(255, 244, 214, 0.95)';
      g.beginPath();
      g.moveTo(sx + 20, sy + 32);
      g.arc(sx + 20, sy + 32, 13, Math.PI, 0);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(180, 120, 90, 0.6)';
      g.lineWidth = 1.5;
      for (let i = -2; i <= 2; i += 1) {
        g.beginPath();
        g.moveTo(sx + 20, sy + 32);
        g.lineTo(sx + 20 + i * 6, sy + 19);
        g.stroke();
      }
    } else if (id === ROCK) {
      g.fillStyle = 'rgba(255,255,255,0.06)';
      g.fillRect(sx + 8, sy + 10, 10, 6);
    }
  }

  // A buried shell keeps the rock's face until a neighbour opens up.
  function drawHiddenShell(sx, sy, wet) {
    g.fillStyle = wet ? BLOCKS[ROCK].wet : BLOCKS[ROCK].color;
    g.fillRect(sx, sy, TILE, TILE);
    g.fillStyle = 'rgba(0,0,0,0.16)';
    g.fillRect(sx + 5, sy + 6, 8, 5);
    g.fillRect(sx + 22, sy + 20, 11, 6);
    g.strokeStyle = 'rgba(0,0,0,0.22)';
    g.strokeRect(sx + 0.5, sy + 0.5, TILE - 1, TILE - 1);
  }

  function drawTiles(game) {
    const { world, camera } = game;
    const x0 = Math.max(0, Math.floor(camera.x / TILE));
    const y0 = Math.max(0, Math.floor(camera.y / TILE));
    const x1 = Math.min(world.width - 1, x0 + Math.ceil(VIEW.width / TILE));
    const y1 = Math.min(world.height - 1, y0 + Math.ceil(VIEW.height / TILE));

    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const id = world.get(x, y);
        if (id === AIR) continue;
        const sx = Math.round(x * TILE - camera.x);
        const sy = Math.round(y * TILE - camera.y);
        const wet = world.wet(x, y);
        if (id === SHELL && !world.revealed(x, y)) {
          drawHiddenShell(sx, sy, wet);
          continue;
        }
        const kind = BLOCKS[id];
        g.fillStyle = wet && kind.wet ? kind.wet : kind.color;
        g.fillRect(sx, sy, TILE, TILE);
        g.fillStyle = 'rgba(255,255,255,0.07)';
        g.fillRect(sx, sy, TILE, 4);
        g.fillStyle = 'rgba(0,0,0,0.18)';
        g.fillRect(sx, sy + TILE - 4, TILE, 4);
        g.strokeStyle = 'rgba(0,0,0,0.22)';
        g.lineWidth = 1;
        g.strokeRect(sx + 0.5, sy + 0.5, TILE - 1, TILE - 1);
        blockMarks(id, sx, sy, x, y, wet);
      }
    }
  }

  function drawWater(game) {
    const { world, camera } = game;
    const lineY = world.state.waterLine * TILE - camera.y;
    const leftPx = (BASIN.left - 1) * TILE - camera.x;
    const rightPx = (BASIN.right + 2) * TILE - camera.x;

    // Tint every flooded cell in the pool's reach.
    g.fillStyle = 'rgba(42, 148, 178, 0.42)';
    for (let x = BASIN.left - 1; x <= BASIN.right + 1; x += 1) {
      for (let y = Math.max(0, Math.floor(world.state.waterLine) - 1); y < world.height; y += 1) {
        if (!world.flooded(x, y)) continue;
        g.fillRect(Math.round(x * TILE - camera.x), Math.round(y * TILE - camera.y), TILE, TILE);
      }
    }

    const onScreen = lineY < world.height * TILE - camera.y && rightPx > 0 && leftPx < VIEW.width;
    if (onScreen) {
      const start = Math.max(0, leftPx);
      const end = Math.min(VIEW.width, rightPx);
      g.strokeStyle = 'rgba(190, 248, 255, 0.85)';
      g.lineWidth = 3;
      g.beginPath();
      for (let px = start; px <= end; px += 8) {
        const y = lineY + Math.sin(px * 0.02 + t * 1.6) * 3;
        if (px === start) g.moveTo(px, y);
        else g.lineTo(px, y);
      }
      g.stroke();

      g.fillStyle = 'rgba(210, 252, 255, 0.35)';
      for (let i = 0; i < 7; i += 1) {
        const px = ((i * 173 + t * 26) % 1200) + 40;
        g.fillRect(px, lineY - 8 - ((i * 7) % 10), 26, 4);
      }
    }

    if (game.player.submerged()) {
      g.fillStyle = 'rgba(220, 250, 255, 0.5)';
      const c = game.player.center();
      for (let i = 0; i < 6; i += 1) {
        const bx = c.x * TILE - camera.x + Math.sin(t * 2 + i) * 12 + i * 3;
        const by = c.y * TILE - camera.y - ((t * 60 + i * 37) % 120);
        g.beginPath();
        g.arc(bx, by, 3 + (i % 3), 0, Math.PI * 2);
        g.fill();
      }
    }
  }

  function drawFlag(game) {
    const { world, camera } = game;
    const x = FLAG.column * TILE - camera.x + TILE / 2;
    const ground = world.state.surface[FLAG.column] * TILE - camera.y;
    const top = ground - FLAG.height * TILE;
    if (x < -80 || x > VIEW.width + 80) return;

    g.strokeStyle = '#dfe9ea';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(x, ground);
    g.lineTo(x, top);
    g.stroke();

    g.fillStyle = '#ff6b5e';
    g.beginPath();
    g.moveTo(x + 3, top + 2);
    g.lineTo(x + 58 + Math.sin(t * 3) * 4, top + 16);
    g.lineTo(x + 3, top + 34);
    g.closePath();
    g.fill();

    g.fillStyle = 'rgba(5, 22, 30, 0.75)';
    g.font = `bold 14px ${FONT}`;
    g.textAlign = 'left';
    g.fillText('48', x + 8, top - 8);
  }

  function drawPlayer(game) {
    const { player, camera } = game;
    const b = player.body;
    const px = b.x * TILE - camera.x;
    const py = b.y * TILE - camera.y;
    const w = 0.72 * TILE;
    const h = 1.66 * TILE;
    const facingRight = b.facing > 0;

    g.fillStyle = '#ff9a3c';
    g.fillRect(px - 4, py + h - 12, 10, 8);
    g.fillStyle = '#2a7d92';
    rounded(g, px, py, w, h - 4, 7);
    g.fill();
    g.fillStyle = '#3fa3b8';
    g.fillRect(px + 4, py + 4, w - 8, h * 0.34);
    g.fillStyle = '#d9f6ff';
    rounded(g, px + (facingRight ? w - 15 : 4), py + 9, 12, 8, 4);
    g.fill();
    g.fillStyle = '#0b2c36';
    g.fillRect(px + (facingRight ? w - 7 : 6), py + 11, 3, 4);
    g.fillStyle = '#c9d6da';
    rounded(g, px + (facingRight ? 3 : w - 9), py + 22, 6, 16, 3);
    g.fill();
    g.fillStyle = 'rgba(0,0,0,0.2)';
    g.fillRect(px + 2, py + h - 8, w - 4, 4);
  }

  function drawAim(game, pointer) {
    const cell = game.cellAt(pointer.x, pointer.y);
    const sx = Math.round(cell.x * TILE - game.camera.x);
    const sy = Math.round(cell.y * TILE - game.camera.y);

    if (!game.player.reaches(cell.x, cell.y)) {
      g.strokeStyle = 'rgba(255, 120, 110, 0.5)';
      g.lineWidth = 2;
      g.setLineDash([6, 6]);
      g.strokeRect(sx + 1, sy + 1, TILE - 2, TILE - 2);
      g.setLineDash([]);
      return;
    }

    const building = game.run.tool === TOOL_BUILD;
    const wet = game.world.wet(cell.x, cell.y);
    g.strokeStyle = building ? CYAN : wet ? '#8ff4ff' : AMBER;
    g.lineWidth = 3;
    g.strokeRect(sx + 1, sy + 1, TILE - 2, TILE - 2);

    const id = game.world.get(cell.x, cell.y);
    if (!building && id !== AIR && game.strikes && game.strikeNeed) {
      const need = game.strikeNeed(cell.x, cell.y);
      const left = game.strikes.get(`${cell.x},${cell.y}`);
      if (need > 0 && left !== undefined && left < need) {
        const progress = 1 - left / need;
        g.fillStyle = 'rgba(0,0,0,0.28)';
        g.fillRect(sx + 4, sy + TILE - 8, TILE - 8, 4);
        g.fillStyle = CYAN;
        g.fillRect(sx + 4, sy + TILE - 8, (TILE - 8) * progress, 4);
      }
    }
    if (building && id === AIR) {
      const stocked = game.run.bag[game.run.slot] > 0;
      g.fillStyle = stocked ? 'rgba(95, 224, 234, 0.22)' : 'rgba(255, 90, 80, 0.22)';
      g.fillRect(sx + 3, sy + 3, TILE - 6, TILE - 6);
    }
  }

  function statRow(x, y, label, value, color) {
    g.textAlign = 'right';
    g.fillStyle = 'rgba(220, 245, 248, 0.72)';
    g.font = `600 14px ${FONT}`;
    g.fillText(label, x - 96, y);
    g.fillStyle = color;
    g.font = `800 26px ${FONT}`;
    g.fillText(value, x, y + 2);
  }

  function drawHud(game) {
    const { run, tide } = game;
    const mining = run.tool === TOOL_MINE;

    // Mode, the loudest label on screen.
    panel(g, 18, 16, 268, 74, 0.6);
    g.fillStyle = mining ? 'rgba(255, 200, 97, 0.2)' : 'rgba(95, 224, 234, 0.2)';
    rounded(g, 22, 20, 260, 66, 9);
    g.fill();
    g.fillStyle = mining ? AMBER : CYAN;
    g.font = `900 42px ${FONT}`;
    g.textAlign = 'left';
    g.fillText(mining ? 'TAMBANG' : 'BANGUN', 38, 68);
    g.fillStyle = 'rgba(230, 250, 252, 0.7)';
    g.font = `600 12px ${FONT}`;
    g.fillText(mining ? 'KETUK BLOK UNTUK MENAMBANG' : 'KETUK BLOK UNTUK MENARUH', 40, 86);

    // Tide phase, countdown and fill.
    const rising = tide.state.phase === PHASE_PASANG;
    panel(g, 18, 100, 268, 76, 0.5);
    g.textAlign = 'left';
    g.fillStyle = rising ? '#7fdcff' : '#ffd07a';
    g.font = `800 20px ${FONT}`;
    g.fillText(rising ? 'PASANG' : 'SURUT', 32, 128);
    g.textAlign = 'right';
    g.fillStyle = 'rgba(230, 250, 252, 0.75)';
    g.font = `600 13px ${FONT}`;
    g.fillText(`${Math.ceil(tide.phaseLeft())} dtk`, 270, 127);
    g.fillStyle = 'rgba(255,255,255,0.12)';
    rounded(g, 32, 144, 238, 12, 6);
    g.fill();
    g.fillStyle = rising ? '#4fc6e8' : '#e8b25a';
    rounded(g, 32, 144, Math.max(6, 238 * tide.fill()), 12, 6);
    g.fill();
    g.textAlign = 'left';
    g.fillStyle = 'rgba(230, 250, 252, 0.62)';
    g.font = `600 11px ${FONT}`;
    g.fillText(rising ? 'air naik — menaruh blok terkunci' : 'air turun — menambang lebih lambat', 32, 168);

    // Counters.
    panel(g, VIEW.width - 300, 16, 282, 118, 0.55);
    statRow(VIEW.width - 34, 44, 'KERANG', `${run.shells} / ${SHELL_GOAL}`, run.shells >= SHELL_GOAL ? '#8df0a8' : INK);
    statRow(VIEW.width - 34, 82, 'MENARA', `${run.tower} / ${FLAG.goal}`, run.tower >= FLAG.goal ? '#8df0a8' : INK);
    statRow(VIEW.width - 34, 120, 'SKOR', String(run.score), AMBER);

    // Objective, centred at the top.
    const objective = run.shells >= SHELL_GOAL
      ? `Bangun ${FLAG.goal} blok menara di bendera, kolom 48`
      : `Kumpulkan ${SHELL_GOAL - run.shells} kerang lagi di batu cekungan`;
    g.textAlign = 'center';
    g.font = `700 17px ${FONT}`;
    const textW = g.measureText(objective).width;
    panel(g, VIEW.width / 2 - textW / 2 - 16, 18, textW + 32, 40, 0.5);
    g.fillStyle = run.shells >= SHELL_GOAL ? CYAN : INK;
    g.fillText(objective, VIEW.width / 2, 45);

    // A short toast under the objective.
    if (run.message) {
      g.font = `600 16px ${FONT}`;
      g.fillStyle = 'rgba(8, 30, 38, 0.66)';
      const mw = g.measureText(run.message).width + 28;
      rounded(g, VIEW.width / 2 - mw / 2, 66, mw, 30, 8);
      g.fill();
      g.fillStyle = 'rgba(235, 252, 255, 0.9)';
      g.fillText(run.message, VIEW.width / 2, 87);
    }

    // Hotbar, desktop only: the touch bar draws its own slots.
    const slotW = 128;
    const barW = slotW * 3 + 16;
    const startX = VIEW.width / 2 - barW / 2;
    const barY = VIEW.height - 104;
    if (!touchUi && game.run.bag) {
      [0, 1, 2].forEach((i) => {
        const item = game.inventorySlot ? game.inventorySlot(i) : null;
        const x = startX + i * (slotW + 8);
        const active = run.slot === i;
        panel(g, x, barY, slotW, 88, active ? 0.72 : 0.45);
        if (active) {
          g.strokeStyle = CYAN;
          g.lineWidth = 3;
          rounded(g, x, barY, slotW, 88, 12);
          g.stroke();
        }
        const id = item ? item.id : AIR;
        const swatch = id === SAND ? '#e6cd86' : id === CORAL ? '#ff7a6b' : '#3faf72';
        g.fillStyle = swatch;
        rounded(g, x + 12, barY + 12, 30, 30, 5);
        g.fill();
        g.strokeStyle = 'rgba(0,0,0,0.3)';
        g.strokeRect(x + 12.5, barY + 12.5, 29, 29);
        g.fillStyle = INK;
        g.textAlign = 'left';
        g.font = `800 16px ${FONT}`;
        g.fillText(item ? item.name : '', x + 50, barY + 32);
        g.fillStyle = 'rgba(230, 250, 252, 0.75)';
        g.font = `600 12px ${FONT}`;
        g.fillText(`${run.bag[i]} blok`, x + 50, barY + 50);
        g.textAlign = 'right';
        g.fillStyle = 'rgba(230, 250, 252, 0.5)';
        g.font = `700 12px ${FONT}`;
        g.fillText(`[${i + 1}]`, x + slotW - 10, barY + 26);
        g.textAlign = 'left';
      });
    }
    if (!touchUi) {
      g.textAlign = 'center';
      g.fillStyle = 'rgba(226, 248, 251, 0.5)';
      g.font = `600 12px ${FONT}`;
      g.fillText('A/D gerak · W lompat · Q ganti mode · 1/2/3 slot · R ulang · M bunyi', VIEW.width / 2, VIEW.height - 8);
    }

    // Air meter, while the head is under.
    if (run.air > 0.35) {
      const p = Math.min(1, run.air / TIDE.drown);
      const warn = p > 0.55;
      g.fillStyle = warn ? 'rgba(255, 70, 60, 0.16)' : 'rgba(60, 190, 220, 0.12)';
      g.fillRect(0, 0, VIEW.width, VIEW.height);
      const w = 260;
      const x = VIEW.width / 2 - w / 2;
      const y = 112;
      g.fillStyle = 'rgba(4, 18, 24, 0.7)';
      rounded(g, x, y, w, 54, 10);
      g.fill();
      g.textAlign = 'center';
      g.fillStyle = warn ? '#ff8b7f' : CYAN;
      g.font = `800 18px ${FONT}`;
      g.fillText(`UDARA ${Math.max(0, TIDE.drown - run.air).toFixed(1)} dtk`, VIEW.width / 2, y + 23);
      g.fillStyle = 'rgba(255,255,255,0.15)';
      rounded(g, x + 16, y + 34, w - 32, 9, 5);
      g.fill();
      g.fillStyle = warn ? '#ff6b5e' : '#5fe0ea';
      rounded(g, x + 16, y + 34, (w - 32) * (1 - p), 9, 5);
      g.fill();
    }

    // A brief note when a wet block was struck.
    if (run.wetFlash > 0) {
      g.fillStyle = `rgba(120, 240, 255, ${run.wetFlash * 1.2})`;
      g.font = `700 14px ${FONT}`;
      g.textAlign = 'left';
      g.fillText('BASAH — tambang cepat', 300, 100);
    }
  }

  function overlay(alpha = 0.6) {
    g.fillStyle = `rgba(3, 15, 21, ${alpha})`;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  function drawTitle(game) {
    overlay(0.5);
    g.strokeStyle = 'rgba(95, 224, 234, 0.28)';
    g.lineWidth = 3;
    for (let row = 0; row < 3; row += 1) {
      g.beginPath();
      for (let x = 0; x <= VIEW.width; x += 10) {
        const y = 250 + row * 26 + Math.sin(x * 0.014 + t * 1.2 + row) * 8;
        if (x === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }

    g.textAlign = 'center';
    g.fillStyle = INK;
    g.font = `900 104px ${FONT}`;
    g.fillText('TIDEPOOL', VIEW.width / 2, 215);
    g.fillStyle = CYAN;
    g.font = `700 22px ${FONT}`;
    g.fillText('kolam pasang voxel — gali kerang, bangun menara, jangan tenggelam', VIEW.width / 2, 258);

    panel(g, VIEW.width / 2 - 430, 292, 860, 250, 0.6);
    g.textAlign = 'left';
    g.fillStyle = AMBER;
    g.font = `800 19px ${FONT}`;
    g.fillText('CARA MAIN', VIEW.width / 2 - 398, 328);
    g.fillStyle = INK;
    g.font = `600 16px ${FONT}`;
    const instructions = [
      ['Gali 20 kerang di batu cekungan (kolom 24–40).', 358],
      ['Pasang menaikkan air ke baris 26,5 dan mengunci penempatan blok.', 384],
      ['Batu di bawah garis air jadi BASAH: 3x lebih cepat ditambang.', 410],
      ['Terendam lebih dari 8 detik = gagal. Naik ke permukaan!', 436],
      ['Lalu tumpuk 5 blok menara di bendera, kolom 48.', 462],
    ];
    instructions.forEach(([text, y]) => g.fillText(text, VIEW.width / 2 - 398, y));
    g.fillStyle = 'rgba(200, 240, 246, 0.8)';
    g.font = `600 14px ${FONT}`;
    g.fillText('Keyboard: A/D gerak · W lompat · Q ganti TAMBANG/BANGUN · 1/2/3 slot · R ulang', VIEW.width / 2 - 398, 502);
    g.fillText('Sentuh: tombol di layar, atau ketuk blok untuk menambang/menaruh', VIEW.width / 2 - 398, 524);

    g.textAlign = 'center';
    g.fillStyle = INK;
    g.font = `800 24px ${FONT}`;
    g.fillText('Tekan SPASI, klik, atau tombol mulai', VIEW.width / 2, 600);
    g.fillStyle = 'rgba(200, 240, 246, 0.6)';
    g.font = `600 14px ${FONT}`;
    g.fillText(`Siklus air ${TIDE.cycle} detik · air surut baris ${TIDE.low} · air pasang baris ${TIDE.high}`, VIEW.width / 2, 636);
    drawHud(game);
  }

  function drawEnd(game, won) {
    const { run } = game;
    overlay(0.66);
    g.textAlign = 'center';
    g.fillStyle = won ? '#8df0a8' : '#ff8b7f';
    g.font = `900 66px ${FONT}`;
    g.fillText(won ? 'MENARA BERDIRI!' : 'TENGGELAM', VIEW.width / 2, 236);
    g.fillStyle = INK;
    g.font = `600 22px ${FONT}`;
    g.fillText(run.reason, VIEW.width / 2, 282);
    g.font = `700 26px ${FONT}`;
    g.fillText(`SKOR ${run.score}`, VIEW.width / 2, 342);
    g.font = `600 18px ${FONT}`;
    g.fillStyle = 'rgba(226, 248, 251, 0.82)';
    g.fillText(`Kerang ${run.shells} · Menara ${run.tower}/${FLAG.goal} · Waktu ${formatTime(run.time)}`, VIEW.width / 2, 378);
    g.fillStyle = INK;
    g.font = `800 22px ${FONT}`;
    g.fillText('Tekan R, klik, atau tombol ↻ untuk main lagi', VIEW.width / 2, 460);
  }

  function drawPause() {
    overlay(0.5);
    g.textAlign = 'center';
    g.fillStyle = INK;
    g.font = `900 54px ${FONT}`;
    g.fillText('JEDA', VIEW.width / 2, 330);
    g.font = `600 20px ${FONT}`;
    g.fillText('Tekan P atau ketuk untuk lanjut', VIEW.width / 2, 376);
  }

  /** Paint one frame of the game in whatever mode it is in. */
  function draw(game, pointer, dt = 0) {
    t += dt;
    drawSky();
    drawTiles(game);
    drawWater(game);
    drawFlag(game);
    drawPlayer(game);

    switch (game.run.mode) {
      case MODE_PLAY:
        drawAim(game, pointer);
        drawHud(game);
        break;
      case MODE_PAUSED:
        drawHud(game);
        drawPause();
        break;
      case MODE_TITLE:
        drawTitle(game);
        break;
      case MODE_WON:
        drawEnd(game, true);
        break;
      case MODE_LOST:
        drawEnd(game, false);
        break;
      default:
        break;
    }
  }

  /** Tell the renderer whether the HTML touch bar is visible, so it hides its duplicate hotbar. */
  function setTouchUi(value) {
    touchUi = value;
  }

  return { draw, setTouchUi };
}
