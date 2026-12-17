import assert from "node:assert/strict";
import { RAPIER_PATTERN, registerRapier } from "../development/Orebound_BP/scripts/rapier.js";
import { readdirSync } from "node:fs";

const rapierIds = readdirSync("./development/Orebound_BP/items")
  .filter((name) => name.endsWith("_rapier.json"))
  .map((name) => `gto:${name.replace(/\.json$/, "")}`);
assert.equal(rapierIds.length, 19);
for (const id of rapierIds) assert.match(id, RAPIER_PATTERN);

let useHandler;
let leaveHandler;
const currentTick = { value: 100 };
const world = {
  afterEvents: {
    itemUse: { subscribe(handler) { useHandler = handler; } },
    playerLeave: { subscribe(handler) { leaveHandler = handler; } },
  },
};
const impulses = [];
const sounds = [];
let durabilityUsed = 0;
const player = {
  id: "player-1",
  typeId: "minecraft:player",
  getComponent(type) {
    if (type === "equippable") {
      return { getEquipment: () => ({ typeId: "gto:iron_rapier" }) };
    }
  },
  getViewDirection() { return { x: 3, y: 0.5, z: 4 }; },
  applyImpulse(vector) { impulses.push(vector); },
  playSound(sound) { sounds.push(sound); },
};

registerRapier({
  world,
  system: { get currentTick() { return currentTick.value; } },
  useDurability(_player, amount) { durabilityUsed += amount; },
  cooldownTicks: 8,
});

useHandler({ source: player, itemStack: { typeId: "gto:iron_rapier" } });
assert.equal(impulses.length, 1);
assert.ok(impulses[0].x > 0);
assert.ok(impulses[0].z > 0);
assert.ok(impulses[0].y > 0);
assert.deepEqual(sounds, ["item.trident.riptide_1"]);
assert.equal(durabilityUsed, 1);

useHandler({ source: player, itemStack: { typeId: "gto:iron_rapier" } });
assert.equal(impulses.length, 1, "cooldown prevents repeated activation in the same use window");

currentTick.value = 108;
useHandler({ source: player, itemStack: { typeId: "gto:diamond_rapier" } });
assert.equal(impulses.length, 1, "unequipped Rapier variants must not activate");

player.getComponent = (type) => type === "equippable"
  ? { getEquipment: () => ({ typeId: "gto:diamond_rapier" }) }
  : undefined;
useHandler({ source: player, itemStack: { typeId: "gto:diamond_rapier" } });
assert.equal(impulses.length, 2);
assert.equal(durabilityUsed, 2);

useHandler({ source: player, itemStack: { typeId: "minecraft:iron_sword" } });
assert.equal(impulses.length, 2, "non-Rapier items must not activate");

leaveHandler({ playerId: "player-1" });
console.log("PASS: 19 Rapier IDs are registered; mainhand use, forward impulse, cooldown, and incompatible items are handled");
