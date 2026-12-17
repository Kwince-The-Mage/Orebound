import assert from "node:assert/strict";
import {
  breakArea,
  isExcavatorBreakable,
  isPickaxeBreakable,
  planeOffsets,
} from "../development/Orebound_BP/scripts/area_tools.js";
import { ROLES } from "../development/Orebound_BP/scripts/data.js";

for (const rotation of [{ x: 0, y: 0 }, { x: 0, y: 90 }, { x: 60, y: 0 }]) {
  const offsets = planeOffsets(rotation);
  assert.equal(offsets.length, 9);
  assert.equal(new Set(offsets.map((offset) => offset.join(","))).size, 9);
  assert.ok(offsets.some(([x, y, z]) => x === 0 && y === 0 && z === 0));
}
assert.ok(Object.entries(ROLES).filter(([id]) => id.endsWith("_excavator")).every(([, role]) => role === "excavator"));
assert.ok(Object.entries(ROLES).filter(([id]) => id.endsWith("_shovel")).every(([, role]) => role === "shovel"));
assert.equal(ROLES["gto:wood_hammer"], "hammer");
assert.equal(ROLES["gto:wood_excavator"], "excavator");
assert.equal(ROLES["gto:tin_shovel"], "shovel");

const tagged = (...tags) => ({
  hasTag: (tag) => tags.includes(tag),
});
assert.ok(isPickaxeBreakable(tagged("stone")));
assert.ok(isPickaxeBreakable(tagged("metal")));
assert.ok(!isPickaxeBreakable(tagged("dirt")));
assert.ok(isExcavatorBreakable(tagged("dirt")));
assert.ok(isExcavatorBreakable(tagged("sand")));
assert.ok(isExcavatorBreakable(tagged("gravel")));
assert.ok(!isExcavatorBreakable(tagged("stone")));

const blocks = new Map();
for (const [x, y, z] of planeOffsets({ x: 0, y: 0 })) {
  if (x === 0 && y === 0 && z === 0) continue;
  blocks.set(`${x},${y},${z}`, {
    x, y, z, isAir: false, isLiquid: false, typeId: "minecraft:stone",
    hasTag: (tag) => tag === "stone",
  });
}
blocks.set("-1,-1,0", {
  x: -1, y: -1, z: 0, isAir: false, isLiquid: false, typeId: "minecraft:dirt",
  hasTag: (tag) => tag === "dirt",
});
blocks.set("1,1,0", {
  x: 1, y: 1, z: 0, isAir: false, isLiquid: false, typeId: "minecraft:bedrock",
  hasTag: (tag) => tag === "stone",
});
const destroyed = [];
const used = breakArea({
  rotation: { x: 0, y: 0 },
  origin: { x: 0, y: 0, z: 0 },
  dimension: {},
  budget: 4,
  getBlock: (_dimension, x, y, z) => blocks.get(`${x},${y},${z}`),
  isCompatible: isPickaxeBreakable,
  isUnbreakable: (block) => block.typeId === "minecraft:bedrock",
  destroy: (_dimension, x, y, z) => {
    destroyed.push(`${x},${y},${z}`);
    return true;
  },
});
assert.equal(used, 4, "area break must not exceed available durability budget");
assert.equal(new Set(destroyed).size, destroyed.length, "each adjacent block may be broken at most once");
assert.ok(!destroyed.includes("-1,-1,0"), "hammer must not affect incompatible blocks");
assert.ok(!destroyed.includes("1,1,0"), "protected blocks must not be changed");
const excavatorBlocks = new Map(
  planeOffsets({ x: 0, y: 0 })
    .filter(([x, y, z]) => x !== 0 || y !== 0 || z !== 0)
    .map(([x, y, z]) => [`${x},${y},${z}`, {
      x, y, z, isAir: false, isLiquid: false, typeId: "minecraft:dirt",
      hasTag: (tag) => tag === "dirt",
    }]),
);
excavatorBlocks.set("1,1,0", {
  x: 1, y: 1, z: 0, isAir: false, isLiquid: false, typeId: "minecraft:stone",
  hasTag: (tag) => tag === "stone",
});
let excavatorDestroyed = 0;
const excavated = breakArea({
  rotation: { x: 0, y: 0 },
  origin: { x: 0, y: 0, z: 0 },
  dimension: {},
  budget: 8,
  getBlock: (_dimension, x, y, z) => excavatorBlocks.get(`${x},${y},${z}`),
  isCompatible: isExcavatorBreakable,
  isUnbreakable: () => false,
  destroy: () => {
    excavatorDestroyed++;
    return true;
  },
});
assert.equal(excavated, 7);
assert.equal(excavatorDestroyed, 7);
console.log("PASS: 3x3 planes, orientation, compatibility, protected blocks, and durability budget");
