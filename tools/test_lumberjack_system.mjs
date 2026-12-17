import assert from "node:assert/strict";
import {
  collectConnectedLeaves,
  collectConnectedLogs,
  collectConnectedStrippableBlocks,
  createStrippedPermutation,
  MAX_TREE_LEAVES,
  registerLumberjack,
  strippedBlockTypeId,
} from "../development/Orebound_BP/scripts/lumberjack.js";
import { ROLES } from "../development/Orebound_BP/scripts/data.js";

const key = (x, y, z) => `${x},${y},${z}`;
const blocks = new Map();
for (let y = 1; y <= 300; y++) blocks.set(key(0, y, 0), { typeId: "minecraft:oak_log" });
blocks.set(key(1, 150, 0), { typeId: "minecraft:spruce_log" });
for (let x = -4; x <= 4; x++) {
  for (let z = -4; z <= 4; z++) {
    for (let y = 297; y <= 303; y++) {
      if (x === 0 && z === 0) continue;
      blocks.set(key(x, y, z), {
        typeId: "minecraft:oak_leaves",
        permutation: { getState: (name) => name === "persistent_bit" ? false : undefined },
      });
    }
  }
}
blocks.set(key(5, 300, 0), {
  typeId: "minecraft:oak_leaves",
  permutation: { getState: () => true },
});
const getBlockAt = ({ x, y, z }) => blocks.get(key(x, y, z));
const logs = collectConnectedLogs({ x: 0, y: 0, z: 0 }, "minecraft:oak_log", getBlockAt);
assert.equal(logs.length, 300, "all connected logs are processed without a fixed trunk cap");
assert.ok(!logs.some((pos) => pos.x === 1 && pos.y === 150), "different tree species must remain");
const leaves = collectConnectedLeaves(logs, "minecraft:oak_leaves", getBlockAt);
assert.equal(leaves.length, MAX_TREE_LEAVES, "leaf detection must respect its safety cap");
assert.ok(!leaves.some((pos) => pos.x === 5 && pos.y === 300), "persistent leaves are not tree evidence");
console.log("PASS: unlimited connected logs, species isolation, bounded natural-leaf detection");

const smallTree = new Map([
  [key(0, 1, 0), { typeId: "minecraft:oak_log" }],
  [key(0, 2, 0), { typeId: "minecraft:oak_log" }],
  [key(0, 3, 0), { typeId: "minecraft:oak_log" }],
  [key(1, 3, 0), { typeId: "minecraft:oak_leaves", permutation: { getState: () => false } }],
  [key(2, 3, 0), { typeId: "minecraft:oak_leaves", permutation: { getState: () => false } }],
  [key(1, 2, 0), { typeId: "minecraft:spruce_log" }],
]);
const broken = [];
const dimension = {
  getBlock(position) { return smallTree.get(key(position.x, position.y, position.z)); },
  runCommand(command) {
    const [, x, y, z] = /^setblock (-?\d+) (-?\d+) (-?\d+) air destroy$/.exec(command);
    const positionKey = key(Number(x), Number(y), Number(z));
    if (!smallTree.has(positionKey)) return { successCount: 0 };
    broken.push(smallTree.get(positionKey).typeId);
    smallTree.delete(positionKey);
    return { successCount: 1 };
  },
};
const axeTypeId = Object.keys(ROLES).find((typeId) => ROLES[typeId] === "lumberjack_axe");
let durabilityUsed;
let breakHandler;
registerLumberjack({
  world: {
    beforeEvents: { playerInteractWithBlock: { subscribe() {} } },
    afterEvents: { playerBreakBlock: { subscribe(handler) { breakHandler = handler; } } },
  },
  system: { run() {} },
  roles: ROLES,
  remaining: () => 10,
  BlockPermutation: {},
  useDurability(_player, amount, slot, expectedTypeId) {
    durabilityUsed = { amount, slot, expectedTypeId };
  },
});
const player = { isSneaking: false, selectedSlotIndex: 2 };
breakHandler({
  player,
  dimension,
  block: { x: 0, y: 0, z: 0 },
  brokenBlockPermutation: { type: { id: "minecraft:oak_log" } },
  itemStackAfterBreak: { typeId: axeTypeId },
});
assert.equal(broken.filter((id) => id === "minecraft:oak_log").length, 3);
assert.equal(broken.filter((id) => id.endsWith("_leaves")).length, 0, "tree foliage must remain untouched");
assert.ok(smallTree.has(key(1, 3, 0)) && smallTree.has(key(2, 3, 0)), "leaves must remain");
assert.ok(smallTree.has(key(1, 2, 0)), "other wood species must remain");
assert.deepEqual(durabilityUsed, { amount: 3, slot: 2, expectedTypeId: axeTypeId });
console.log("PASS: tree felling drops matching logs only, preserves leaves, and accounts for extra durability");

assert.equal(strippedBlockTypeId("minecraft:oak_log"), "minecraft:stripped_oak_log");
assert.equal(strippedBlockTypeId("minecraft:oak_planks"), undefined);
assert.equal(strippedBlockTypeId("minecraft:stripped_oak_log"), undefined);
const permutationFactory = {
  resolve(typeId) {
    return {
      type: { id: typeId },
      states: { pillar_axis: "y", waterlogged_bit: false },
      getAllStates() { return this.states; },
      withState(name, value) {
        return { ...this, states: { ...this.states, [name]: value } };
      },
    };
  },
};
const sourcePermutation = {
  type: { id: "minecraft:oak_log" },
  getAllStates: () => ({ pillar_axis: "x", waterlogged_bit: true }),
};
assert.deepEqual(
  createStrippedPermutation(sourcePermutation, permutationFactory).states,
  { pillar_axis: "x", waterlogged_bit: true },
  "compatible orientation and relevant states must be preserved",
);
const stripMap = new Map([
  [key(0, 0, 0), { typeId: "minecraft:oak_log", permutation: sourcePermutation }],
  [key(1, 0, 0), { typeId: "minecraft:oak_log", permutation: sourcePermutation }],
  [key(1, 1, 0), {
    typeId: "minecraft:oak_wood",
    permutation: { ...sourcePermutation, type: { id: "minecraft:oak_wood" } },
  }],
  [key(2, 1, 0), { typeId: "minecraft:spruce_log", permutation: sourcePermutation }],
  [key(0, 0, 1), { typeId: "minecraft:oak_planks", permutation: sourcePermutation }],
]);
const stripped = collectConnectedStrippableBlocks(
  { x: 0, y: 0, z: 0 },
  "minecraft:oak_log",
  getPosition(stripMap),
  permutationFactory,
);
assert.equal(stripped.length, 3, "area stripping must use six-face connectivity");
assert.deepEqual(
  stripped.map(({ permutation }) => permutation.type.id).sort(),
  ["minecraft:stripped_oak_log", "minecraft:stripped_oak_log", "minecraft:stripped_oak_wood"],
);
console.log("PASS: Shift-strip mapping preserves states, uses six directions, and excludes other blocks");

const stripWorld = new Map([
  [key(0, 0, 0), makeLogBlock(0, 0, 0)],
  [key(1, 0, 0), makeLogBlock(1, 0, 0)],
  [key(2, 0, 0), makeLogBlock(2, 0, 0)],
]);
let interactHandler;
let scheduled;
let stripDurability;
registerLumberjack({
  world: {
    beforeEvents: {
      playerInteractWithBlock: { subscribe(handler) { interactHandler = handler; } },
    },
    afterEvents: { playerBreakBlock: { subscribe() {} } },
  },
  system: { run(callback) { scheduled = callback; } },
  roles: ROLES,
  remaining: () => 2,
  BlockPermutation: permutationFactory,
  useDurability(_player, amount, slot, expectedTypeId) {
    stripDurability = { amount, slot, expectedTypeId };
  },
});
const activeAxe = { typeId: axeTypeId };
const stripPlayer = {
  id: "p1",
  isSneaking: true,
  selectedSlotIndex: 4,
  getComponent: () => ({ container: { getItem: () => activeAxe } }),
};
const stripEvent = {
  player: stripPlayer,
  itemStack: activeAxe,
  block: { ...stripWorld.get(key(0, 0, 0)), typeId: "minecraft:oak_log" },
  dimension: { getBlock: getPosition(stripWorld) },
  isFirstEvent: true,
};
interactHandler(stripEvent);
assert.equal(stripEvent.cancel, true, "Shift interaction must suppress vanilla single-block handling");
scheduled();
assert.equal(stripWorld.get(key(0, 0, 0)).permutation.type.id, "minecraft:stripped_oak_log");
assert.equal(stripWorld.get(key(1, 0, 0)).permutation.type.id, "minecraft:stripped_oak_log");
assert.equal(stripWorld.get(key(2, 0, 0)).permutation.type.id, "minecraft:oak_log", "durability limits processed blocks");
assert.deepEqual(stripDurability, { amount: 2, slot: 4, expectedTypeId: axeTypeId });
const noShift = { ...stripEvent, player: { ...stripPlayer, isSneaking: false }, cancel: false };
interactHandler(noShift);
assert.equal(noShift.cancel, false, "normal interaction must remain vanilla behavior");
console.log("PASS: Shift interaction performs area stripping, limits wear, and leaves normal interaction intact");

function getPosition(map) {
  return ({ x, y, z }) => map.get(key(x, y, z));
}

function makeLogBlock(x, y, z) {
  return {
    x, y, z, typeId: "minecraft:oak_log",
    permutation: sourcePermutation,
    setPermutation(permutation) {
      this.permutation = permutation;
      this.typeId = permutation.type.id;
    },
  };
}
