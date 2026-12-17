import { world, system, ItemStack, BlockTypes, BlockPermutation } from "@minecraft/server";
import { ROLES, GREAT_BASE } from "./data.js";
import { breakArea, isExcavatorBreakable, isPickaxeBreakable } from "./area_tools.js";
import { registerLumberjack } from "./lumberjack.js";
import { registerWeapons } from "./weapons.js";
import { registerRapier } from "./rapier.js";
import "./gems.js";

// ===== Orebound =====
const METALS = {
  tin: ["tin"],
  silver: ["silver"],
  lead: ["lead"],
  nickel: ["nickel"],
  aluminum: ["aluminum", "aluminium"],
  zinc: ["zinc"],
  platinum: ["platinum"],
  titanium: ["titanium"],
  uranium: ["uranium"],
};

const UNBREAKABLE = new Set([
  "minecraft:bedrock", "minecraft:barrier", "minecraft:command_block", "minecraft:chain_command_block",
  "minecraft:repeating_command_block", "minecraft:structure_block", "minecraft:reinforced_deepslate",
  "minecraft:end_portal_frame", "minecraft:end_portal", "minecraft:portal", "minecraft:mob_spawner",
  "minecraft:jigsaw", "minecraft:light_block",
]);

function toolType(item) {
  return item ? ROLES[item.typeId] : undefined;
}

function getBlock(dim, x, y, z) {
  try {
    return dim.getBlock({ x, y, z });
  } catch {
    return undefined;
  }
}

function isLeaf(id) {
  return id.includes("leaves");
}

function destroy(dim, x, y, z) {
  if (![x, y, z].every(Number.isFinite)) return false;
  try {
    const result = dim.runCommand(`setblock ${Math.trunc(x)} ${Math.trunc(y)} ${Math.trunc(z)} air destroy`);
    return result.successCount > 0;
  } catch {
    return false;
  }
}

function useDurability(player, amount, slot = player.selectedSlotIndex, expectedTypeId) {
  const inv = player.getComponent("inventory")?.container;
  if (!inv) return;
  const item = inv.getItem(slot);
  if (!item || (expectedTypeId && item.typeId !== expectedTypeId)) return;
  const dur = item.getComponent("minecraft:durability");
  if (!dur) return;
  dur.damage = Math.min(dur.maxDurability, dur.damage + amount);
  if (dur.damage >= dur.maxDurability) {
    inv.setItem(slot, undefined);
    player.playSound("random.break");
  } else {
    inv.setItem(slot, item);
  }
}

function remaining(item) {
  const dur = item.getComponent("minecraft:durability");
  return dur ? dur.maxDurability - dur.damage : 0;
}

registerLumberjack({ world, system, roles: ROLES, useDurability, remaining, BlockPermutation });
registerWeapons({ world, ItemStack, greatBase: GREAT_BASE });
registerRapier({ world, system, useDurability, cooldownTicks: 8 });

function cutLeaves(player, origin, dim, item) {
  const budget = remaining(item) - 1;
  let count = 0;
  const R = 3;
  for (let dx = -R; dx <= R; dx++)
    for (let dy = -R; dy <= R; dy++)
      for (let dz = -R; dz <= R; dz++) {
        if (count >= budget) return count;
        if (dx === 0 && dy === 0 && dz === 0) continue;
        const b = getBlock(dim, origin.x + dx, origin.y + dy, origin.z + dz);
        if (!b || !isLeaf(b.typeId)) continue;
        if (destroy(dim, b.x, b.y, b.z)) count++;
      }
  return count;
}

const SCYTHE_CROPS = {
  "minecraft:wheat": { seed: "minecraft:wheat_seeds", maxGrowth: 7 },
  "minecraft:carrots": { seed: "minecraft:carrot", maxGrowth: 7 },
  "minecraft:potatoes": { seed: "minecraft:potato", maxGrowth: 7 },
  "minecraft:beetroot": { seed: "minecraft:beetroot_seeds", maxGrowth: 3 },
};

const pendingScytheInteractions = new Set();
const lockedCropPositions = new Set();

function reservePlantingItem(inv, typeId) {
  for (let slot = 0; slot < inv.size; slot++) {
    const stack = inv.getItem(slot);
    if (stack?.typeId !== typeId || stack.amount < 1) continue;

    if (stack.amount === 1) {
      inv.setItem(slot, undefined);
    } else {
      stack.amount -= 1;
      inv.setItem(slot, stack);
    }
    return { slot, typeId };
  }
  return undefined;
}

function restorePlantingItem(inv, reservation) {
  const stack = inv.getItem(reservation.slot);
  if (stack?.typeId === reservation.typeId) {
    stack.amount += 1;
    inv.setItem(reservation.slot, stack);
  } else if (!stack) {
    inv.setItem(reservation.slot, new ItemStack(reservation.typeId, 1));
  } else {
    throw new Error(`Inventory slot ${reservation.slot} changed while replanting`);
  }
}

function destroyCropForDrops(dim, x, y, z) {
  try {
    const result = dim.runCommand(
      `setblock ${Math.trunc(x)} ${Math.trunc(y)} ${Math.trunc(z)} air destroy`,
    );
    return result.successCount > 0;
  } catch (error) {
    console.warn(`[Orebound] Could not harvest crop at ${x},${y},${z}: ${error}`);
    return false;
  }
}

function harvestCrops(player, origin, dim, item) {
  let inv;
  try {
    inv = player.getComponent("inventory")?.container;
  } catch (error) {
    console.error(`[Orebound] Could not access player inventory for scythe harvest: ${error}`);
    return 0;
  }
  if (!inv) return 0;

  const budget = Math.min(9, Math.max(0, remaining(item) - 1));
  if (budget <= 0) return 0;

  let count = 0;
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      if (count >= budget) return count;

      const x = origin.x + dx;
      const y = origin.y;
      const z = origin.z + dz;
      const positionKey = `${dim.id}:${x},${y},${z}`;
      if (lockedCropPositions.has(positionKey)) continue;
      lockedCropPositions.add(positionKey);

      try {
        const cropBlock = getBlock(dim, x, y, z);
        if (!cropBlock) continue;

        const crop = SCYTHE_CROPS[cropBlock.typeId];
        if (!crop) continue;

        let growth;
        try {
          growth = cropBlock.permutation.getState("growth");
        } catch (error) {
          console.warn(`[Orebound] Could not read crop growth at ${x},${y},${z}: ${error}`);
          continue;
        }
        if (typeof growth !== "number" || growth < crop.maxGrowth) continue;

        const cropType = cropBlock.typeId;
        const farmland = getBlock(dim, x, y - 1, z);
        const canReplant = farmland?.typeId === "minecraft:farmland";
        if (!destroyCropForDrops(dim, x, y, z)) continue;
        count++;

        if (!canReplant) continue;
        const emptyBlock = getBlock(dim, x, y, z);
        if (!emptyBlock?.isAir) continue;

        let reservation;
        try {
          reservation = reservePlantingItem(inv, crop.seed);
        } catch (error) {
          console.error(`[Orebound] Could not reserve ${crop.seed} for replanting: ${error}`);
          continue;
        }
        if (!reservation) continue;

        try {
          emptyBlock.setPermutation(BlockPermutation.resolve(cropType, { growth: 0 }));
          const replanted = getBlock(dim, x, y, z);
          const replantedGrowth = replanted?.permutation?.getState("growth");
          if (
            replanted?.typeId !== cropType
            || typeof replantedGrowth !== "number"
            || replantedGrowth !== 0
          ) {
            throw new Error("Replanted block verification failed");
          }
        } catch (error) {
          try {
            emptyBlock.setPermutation(BlockPermutation.resolve("minecraft:air"));
          } catch (cleanupError) {
            console.warn(
              `[Orebound] Could not leave failed replant position empty at ${x},${y},${z}: ${cleanupError}`,
            );
          }
          try {
            restorePlantingItem(inv, reservation);
          } catch (restoreError) {
            console.error(
              `[Orebound] Could not restore ${crop.seed} after replanting failed: ${restoreError}`,
            );
          }
          console.warn(`[Orebound] Could not replant ${cropType} at ${x},${y},${z}: ${error}`);
        }
      } finally {
        lockedCropPositions.delete(positionKey);
      }
    }
  }
  return count;
}

world.beforeEvents.playerInteractWithBlock.subscribe((event) => {
  const { player, block, itemStack } = event;
  if (
    !player.isSneaking
    || toolType(itemStack) !== "scythe"
    || !SCYTHE_CROPS[block.typeId]
  ) {
    return;
  }

  event.cancel = true;
  if (event.isFirstEvent === false) return;

  const dim = player.dimension;
  const origin = { x: block.x, y: block.y, z: block.z };
  const key = `${player.id}:${dim.id}:${origin.x},${origin.y},${origin.z}`;
  if (pendingScytheInteractions.has(key)) return;
  pendingScytheInteractions.add(key);

  let selectedSlot;
  try {
    selectedSlot = player.selectedSlotIndex;
  } catch (error) {
    pendingScytheInteractions.delete(key);
    console.error(`[Orebound] Could not read selected slot for scythe harvest: ${error}`);
    return;
  }

  try {
    system.run(() => {
      try {
        const used = harvestCrops(player, origin, dim, itemStack);
        if (used > 0) useDurability(player, used, selectedSlot, itemStack.typeId);
      } catch (error) {
        console.error(`[Orebound] Scythe crop interaction failed: ${error}`);
      } finally {
        pendingScytheInteractions.delete(key);
      }
    });
  } catch (error) {
    pendingScytheInteractions.delete(key);
    console.error(`[Orebound] Could not schedule scythe crop harvest: ${error}`);
  }
});

// ===== Unify drops from other addons' ores =====
function metalOf(name) {
  for (const [metal, aliases] of Object.entries(METALS)) {
    if (aliases.some((a) => name.includes(a))) return metal;
  }
  return undefined;
}

function isForeign(id) {
  return !id.startsWith("minecraft:") && !id.startsWith("gto:");
}

function unifyDrops(dim, loc) {
  let items;
  try {
    items = dim.getEntities({ type: "minecraft:item", location: loc, maxDistance: 4 });
  } catch {
    return;
  }
  for (const e of items) {
    try {
      const stack = e.getComponent("minecraft:item")?.itemStack;
      if (!stack || !isForeign(stack.typeId)) continue;
      const name = stack.typeId.split(":")[1];
      const metal = metalOf(name);
      if (!metal) continue;
      let newId;
      if (name.includes("raw")) newId = `gto:raw_${metal}`;
      else if (name.includes("ingot")) newId = `gto:${metal}_ingot`;
      else if (name.includes("nugget")) newId = `gto:${metal}_nugget`;
      if (!newId) continue;
      const pos = e.location;
      const amount = stack.amount;
      e.remove();
      dim.spawnItem(new ItemStack(newId, amount), pos);
    } catch {
      /* entity vanished */
    }
  }
}

world.afterEvents.playerBreakBlock.subscribe((ev) => {
  const { player, block, dimension, brokenBlockPermutation: perm, itemStackAfterBreak: item } = ev;
  const id = perm.type.id;
  const loc = { x: block.x, y: block.y, z: block.z };


  // Foreign ore (from another addon) -> unify its drops
  if (isForeign(id) && id.includes("ore")) {
    system.runTimeout(() => unifyDrops(dimension, loc), 2);
  }

  const type = toolType(item);
  if (!type) return;

  if (player.isSneaking) return;

  let used = 0;
  if (type === "hammer" && isPickaxeBreakable(perm)) {
    used = breakArea({
      rotation: player.getRotation(),
      origin: loc,
      dimension,
      budget: remaining(item),
      getBlock,
      isCompatible: isPickaxeBreakable,
      isUnbreakable: (candidate) => UNBREAKABLE.has(candidate.typeId),
      destroy,
    });
  } else if (type === "excavator" && isExcavatorBreakable(perm)) {
    used = breakArea({
      rotation: player.getRotation(),
      origin: loc,
      dimension,
      budget: remaining(item),
      getBlock,
      isCompatible: isExcavatorBreakable,
      isUnbreakable: (candidate) => UNBREAKABLE.has(candidate.typeId),
      destroy,
    });
  } else if (type === "scythe" && isLeaf(id)) {
    used = cutLeaves(player, loc, dimension, item);
  }
  if (used > 0) useDurability(player, used);
});

// ===== Announce detected foreign ores =====
world.afterEvents.playerSpawn.subscribe((ev) => {
  if (!ev.initialSpawn) return;
  try {
    const foreign = BlockTypes.getAll().filter((t) => isForeign(t.id) && /_ore|ore_/.test(t.id));
    if (foreign.length > 0) {
      ev.player.sendMessage(
        `§6[Orebound]§r Detectei §e${foreign.length}§r minérios de outros addons. Os drops de metais compatíveis serão unificados.`
      );
    }
  } catch {
    /* BlockTypes unavailable */
  }
});


// ===== Orebound cave crystal growth (per placed/generated cluster block) =====
const CRYSTAL_IDS = new Set([
  "gto:crystal_cluster_black",
  "gto:crystal_cluster_blue",
  "gto:crystal_cluster_brown",
  "gto:crystal_cluster_cyan",
  "gto:crystal_cluster_gray",
  "gto:crystal_cluster_green",
  "gto:crystal_cluster_light_blue",
  "gto:crystal_cluster_light_gray",
  "gto:crystal_cluster_lime",
  "gto:crystal_cluster_magenta",
  "gto:crystal_cluster_orange",
  "gto:crystal_cluster_pink",
  "gto:crystal_cluster_purple",
  "gto:crystal_cluster_red",
  "gto:crystal_cluster_white",
  "gto:crystal_cluster_yellow"
]);
system.runInterval(() => {
  for (const player of world.getAllPlayers()) {
    try {
      const dim = player.dimension, p = player.location;
      for (let dx=-12; dx<=12; dx+=3) for (let dy=-8; dy<=8; dy+=4) for (let dz=-12; dz<=12; dz+=3) {
        const b = getBlock(dim, Math.floor(p.x)+dx, Math.floor(p.y)+dy, Math.floor(p.z)+dz);
        if (!b || !CRYSTAL_IDS.has(b.typeId)) continue;
        const stage = b.permutation.getState("gto:growth");
        if (typeof stage === "number" && stage < 2 && Math.random() < 0.006) {
          b.setPermutation(b.permutation.withState("gto:growth", stage+1));
        }
      }
    } catch { /* chunk may unload during scan */ }
  }
}, 200);
