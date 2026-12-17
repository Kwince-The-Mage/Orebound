// Orebound - gem abilities (imported by main.js)
import * as mc from "@minecraft/server";
import { SET_EFFECTS } from "./data.js";

const { world, system } = mc;

function getBlock(dim, x, y, z) {
  try { return dim.getBlock({ x, y, z }); } catch { return undefined; }
}
function mainhand(p) {
  try { return p.getComponent("equippable")?.getEquipment("Mainhand"); } catch { return undefined; }
}

// ============ Ruby: sprouts beside diamonds (30% of them = 3 in 10), decided by the diamond's position ============
const DIAMOND_IDS = new Set([
  "minecraft:diamond_ore", "minecraft:deepslate_diamond_ore",
  "gto:granite_diamond_ore", "gto:diorite_diamond_ore", "gto:andesite_diamond_ore",
]);
const RUBY_FOR = {
  "minecraft:stone": "gto:ruby_ore", "minecraft:deepslate": "gto:deepslate_ruby_ore",
  "minecraft:granite": "gto:granite_ruby_ore", "minecraft:diorite": "gto:diorite_ruby_ore",
  "minecraft:andesite": "gto:andesite_ruby_ore",
};
const NEIGH = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
function hash3(x, y, z) {
  let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) >>> 0;
  h ^= h >>> 13; h = Math.imul(h, 1274126177) >>> 0; h ^= h >>> 16;
  return h >>> 0;
}
system.runInterval(() => {
  for (const p of world.getAllPlayers()) {
    try {
      const l = p.location;
      const dim = p.dimension;
      if (l.y > 40 || dim.id !== "minecraft:overworld") continue;
      const px = Math.floor(l.x), py = Math.floor(l.y), pz = Math.floor(l.z);
      // Bounded local scan: 1,521 block reads/player per pass instead of 10,625.
      // Repeated passes while players explore eventually cover newly loaded ore.
      for (let dx = -6; dx <= 6; dx++)
        for (let dz = -6; dz <= 6; dz++)
          for (let dy = -4; dy <= 4; dy++) {
            const y = py + dy;
            if (y < -64 || y > 16) continue;
            const b = getBlock(dim, px + dx, y, pz + dz);
            if (!b || !DIAMOND_IDS.has(b.typeId)) continue;
            const h = hash3(b.x, b.y, b.z);
            if (h % 100 >= 30) continue;
            const n = NEIGH[(h >>> 8) % 6];
            const nb = getBlock(dim, b.x + n[0], b.y + n[1], b.z + n[2]);
            const ruby = nb && RUBY_FOR[nb.typeId];
            if (ruby) nb.setType(ruby);
          }
    } catch { /* chunk not ready */ }
  }
}, 200);

const ARMOR_RE = /^gto:([a-z_]+?)_(helmet|chestplate|leggings|boots)$/;
function worn(p) {
  const out = { counts: {}, ids: [] };
  const eq = p.getComponent("equippable");
  if (!eq) return out;
  for (const s of ["Head", "Chest", "Legs", "Feet"]) {
    const it = eq.getEquipment(s);
    if (!it) continue;
    out.ids.push(it.typeId);
    const m = ARMOR_RE.exec(it.typeId);
    if (m) out.counts[m[1]] = (out.counts[m[1]] ?? 0) + 1;
  }
  return out;
}
function effect(p, name, amp, dur) {
  try { p.addEffect(name, dur, { amplifier: amp, showParticles: false }); } catch { /* unknown effect */ }
}

// ============ Material armor set bonuses ============
system.runInterval(() => {
  for (const p of world.getAllPlayers()) {
    try {
      const w = worn(p);
      for (const [mat, n] of Object.entries(w.counts)) {
        if (n < 4) continue;
        for (const [name, amp] of SET_EFFECTS[mat] ?? []) effect(p, name, amp, name === "night_vision" ? 260 : 80);
      }
    } catch { /* ignore */ }
  }
}, 20);
