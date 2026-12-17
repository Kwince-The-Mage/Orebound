import assert from "node:assert/strict";
import {
  BEHEADING_HEADS,
  DAGGER_PENETRATION,
  getBeheadingChance,
  getBeheadingLevel,
  registerWeapons,
  setBeheadingLevel,
} from "../development/Orebound_BP/scripts/weapons.js";
import { GREAT_BASE } from "../development/Orebound_BP/scripts/data.js";

const materials = [
  "wood", "stone", "copper", "iron", "gold", "diamond", "emerald", "redstone", "lapis",
  "tin", "aluminum", "zinc", "lead", "silver", "nickel", "platinum", "uranium", "titanium", "netherite",
];
for (const material of materials) {
  assert.ok(DAGGER_PENETRATION[`gto:${material}_dagger`] > 0);
  assert.ok(GREAT_BASE[`gto:${material}_greatsword`] > 0);
}
assert.equal(getBeheadingChance({ typeId: "gto:wood_greatsword" }, GREAT_BASE), 2);
assert.equal(getBeheadingChance({ typeId: "gto:titanium_greatsword" }, GREAT_BASE), 25);
assert.equal(getBeheadingChance({ typeId: "minecraft:sword" }, GREAT_BASE), 0);

const loreItem = {
  lore: [],
  getLore() { return this.lore; },
  setLore(lore) { this.lore = lore; },
};
assert.equal(getBeheadingLevel(loreItem), 0);
for (let level = 1; level <= 5; level++) {
  setBeheadingLevel(loreItem, level);
  assert.equal(getBeheadingLevel(loreItem), level);
}
assert.ok(loreItem.lore.some((line) => line.includes("Beheading V")));

assert.equal(BEHEADING_HEADS["minecraft:zombie"], "minecraft:zombie_head");
assert.equal(BEHEADING_HEADS["minecraft:skeleton"], "minecraft:skeleton_skull");
assert.equal(BEHEADING_HEADS["minecraft:creeper"], "minecraft:creeper_head");
assert.equal(BEHEADING_HEADS["minecraft:player"], "minecraft:player_head");

let hurtHandler;
let tomeHandler;
let dieHandler;
const subscriptions = {
  afterEvents: {
    entityHurt: { subscribe(handler) { hurtHandler = handler; } },
    itemUse: { subscribe(handler) { tomeHandler = handler; } },
    entityDie: { subscribe(handler) { dieHandler = handler; } },
  },
};
registerWeapons({
  world: subscriptions,
  ItemStack: class {
    constructor(typeId, amount) { this.typeId = typeId; this.amount = amount; }
  },
  greatBase: GREAT_BASE,
});
assert.equal(typeof hurtHandler, "function");
assert.equal(typeof tomeHandler, "function");
assert.equal(typeof dieHandler, "function");
console.log("PASS: Stage 2 registers dagger penetration and greatsword Beheading with all 19 variants");
