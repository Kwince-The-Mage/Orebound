export const MAX_TREE_LEAVES = 256;
const MAX_LEAF_DISTANCE = 6;
const NETHER_FOLIAGE = Object.freeze({
  "minecraft:crimson": "minecraft:nether_wart_block",
  "minecraft:warped": "minecraft:warped_wart_block",
});

function parseLogFamily(typeId) {
  const separator = typeId.indexOf(":");
  if (separator < 0) return undefined;
  const namespace = typeId.slice(0, separator);
  const name = typeId.slice(separator + 1).replace(/^stripped_/, "");
  const match = /^(.*)_(log|wood|stem|hyphae)$/.exec(name);
  if (!match) return undefined;
  return { namespace, family: match[1] };
}

export function strippedBlockTypeId(typeId) {
  const separator = typeId.indexOf(":");
  if (separator < 0) return undefined;
  const namespace = typeId.slice(0, separator);
  const name = typeId.slice(separator + 1);
  if (name.startsWith("stripped_") || !/^(.*)_(log|wood|stem|hyphae)$/.test(name)) return undefined;
  return `${namespace}:stripped_${name}`;
}

export function createStrippedPermutation(sourcePermutation, BlockPermutation) {
  const targetTypeId = strippedBlockTypeId(sourcePermutation.type.id);
  if (!targetTypeId) return undefined;
  let target = BlockPermutation.resolve(targetTypeId);
  const sourceStates = sourcePermutation.getAllStates();
  for (const [name, value] of Object.entries(target.getAllStates())) {
    if (!(name in sourceStates)) continue;
    try {
      target = target.withState(name, sourceStates[name]);
    } catch {
      // Only states accepted by the stripped block can be preserved.
    }
  }
  return target;
}

export function collectConnectedStrippableBlocks(origin, sourceTypeId, getBlockAt, BlockPermutation) {
  const family = parseLogFamily(sourceTypeId);
  if (!family || !strippedBlockTypeId(sourceTypeId)) return [];
  const queue = [origin];
  const visited = new Set([`${origin.x},${origin.y},${origin.z}`]);
  const blocks = [];
  let head = 0;
  while (head < queue.length) {
    const position = queue[head++];
    const block = getBlockAt(position);
    if (!block || !strippedBlockTypeId(block.typeId) || !isLogFamily(block.typeId, family)) continue;
    const permutation = createStrippedPermutation(block.permutation, BlockPermutation);
    if (!permutation) continue;
    blocks.push({ position, sourceTypeId: block.typeId, permutation });
    for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
      const next = { x: position.x + dx, y: position.y + dy, z: position.z + dz };
      const key = `${next.x},${next.y},${next.z}`;
      if (visited.has(key)) continue;
      visited.add(key);
      const neighbor = getBlockAt(next);
      if (neighbor && strippedBlockTypeId(neighbor.typeId) && isLogFamily(neighbor.typeId, family)) queue.push(next);
    }
  }
  return blocks;
}

export function collectConnectedLogs(origin, originTypeId, getBlockAt) {
  const family = parseLogFamily(originTypeId);
  if (!family) return [];

  const queue = [origin];
  const visited = new Set([`${origin.x},${origin.y},${origin.z}`]);
  const logs = [];
  let head = 0;
  while (head < queue.length) {
    const current = queue[head++];
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dz = -1; dz <= 1; dz++) {
          if (dx === 0 && dy === 0 && dz === 0) continue;
          const position = { x: current.x + dx, y: current.y + dy, z: current.z + dz };
          const key = `${position.x},${position.y},${position.z}`;
          if (visited.has(key)) continue;
          visited.add(key);
          const block = getBlockAt(position);
          const candidateFamily = block && parseLogFamily(block.typeId);
          if (candidateFamily?.namespace !== family.namespace || candidateFamily?.family !== family.family) continue;
          logs.push(position);
          queue.push(position);
        }
      }
    }
  }
  return logs;
}

function isNaturalLeaf(block) {
  try {
    return block.permutation.getState("persistent_bit") !== true;
  } catch {
    return true;
  }
}

function foliageTypeForFamily(family) {
  const key = `${family.namespace}:${family.family}`;
  return NETHER_FOLIAGE[key] ?? `${key}_leaves`;
}

export function collectConnectedLeaves(logs, leafTypeId, getBlockAt, maxLeaves = MAX_TREE_LEAVES) {
  const queue = [];
  const visited = new Set();
  const leaves = [];
  const addLeaf = (position, distance) => {
    if (distance > MAX_LEAF_DISTANCE || leaves.length >= maxLeaves) return;
    const key = `${position.x},${position.y},${position.z}`;
    if (visited.has(key)) return;
    visited.add(key);
    const block = getBlockAt(position);
    if (!block || block.typeId !== leafTypeId || !isNaturalLeaf(block)) return;
    leaves.push(position);
    queue.push({ position, distance });
  };

  for (const log of logs) {
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dz = -1; dz <= 1; dz++) {
          if (dx === 0 && dy === 0 && dz === 0) continue;
          addLeaf({ x: log.x + dx, y: log.y + dy, z: log.z + dz }, 1);
        }
      }
    }
  }

  let head = 0;
  while (head < queue.length && leaves.length < maxLeaves) {
    const { position, distance } = queue[head++];
    if (distance >= MAX_LEAF_DISTANCE) continue;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dz = -1; dz <= 1; dz++) {
          if (dx === 0 && dy === 0 && dz === 0) continue;
          addLeaf(
            { x: position.x + dx, y: position.y + dy, z: position.z + dz },
            distance + 1,
          );
        }
      }
    }
  }
  return leaves;
}

function getBlock(dimension, position) {
  try {
    return dimension.getBlock(position);
  } catch {
    return undefined;
  }
}

function isLogFamily(typeId, family) {
  const candidate = parseLogFamily(typeId);
  return candidate?.namespace === family.namespace && candidate?.family === family.family;
}

function destroyBlock(dimension, position) {
  try {
    const result = dimension.runCommand(
      `setblock ${Math.trunc(position.x)} ${Math.trunc(position.y)} ${Math.trunc(position.z)} air destroy`,
    );
    return result.successCount > 0;
  } catch (error) {
    console.warn(`[Orebound] Could not harvest connected tree block at ${position.x},${position.y},${position.z}: ${error}`);
    return false;
  }
}

function harvestTree(dimension, origin, originTypeId) {
  const family = parseLogFamily(originTypeId);
  if (!family) return { logs: 0 };
  const getBlockAt = (position) => getBlock(dimension, position);
  const logs = collectConnectedLogs(origin, originTypeId, getBlockAt);
  if (logs.length === 0) return { logs: 0 };

  const leaves = collectConnectedLeaves(
    logs,
    foliageTypeForFamily(family),
    getBlockAt,
  );
  if (leaves.length === 0) return { logs: 0 };

  let brokenLogs = 0;
  for (const position of logs) {
    const block = getBlockAt(position);
    if (block && isLogFamily(block.typeId, family) && destroyBlock(dimension, position)) brokenLogs++;
  }
  return { logs: brokenLogs };
}

export function registerLumberjack({ world, system, roles, useDurability, remaining, BlockPermutation }) {
  const pendingStrips = new Set();
  const supportedStripTypes = new Set();
  world.beforeEvents.playerInteractWithBlock.subscribe((event) => {
    const item = event.itemStack;
    const block = event.block;
    if (!event.player.isSneaking || !item || roles[item.typeId] !== "lumberjack_axe"
      || !strippedBlockTypeId(block.typeId)) return;

    if (event.isFirstEvent === false) {
      if (supportedStripTypes.has(block.typeId)) event.cancel = true;
      return;
    }
    try {
      if (!createStrippedPermutation(block.permutation, BlockPermutation)) return;
    } catch {
      return;
    }
    supportedStripTypes.add(block.typeId);
    event.cancel = true;
    const origin = { x: block.x, y: block.y, z: block.z };
    const sourceTypeId = block.typeId;
    const dimension = event.dimension;
    const player = event.player;
    const originKey = `${event.player.id}:${origin.x},${origin.y},${origin.z}`;
    if (pendingStrips.has(originKey)) return;
    pendingStrips.add(originKey);
    const selectedSlot = player.selectedSlotIndex;
    try {
      system.run(() => {
        try {
          const current = getBlock(dimension, origin);
          if (!current || current.typeId !== sourceTypeId) return;
          const inventory = player.getComponent("inventory")?.container;
          const currentItem = inventory?.getItem(selectedSlot);
          if (player.selectedSlotIndex !== selectedSlot || currentItem?.typeId !== item.typeId) return;
          const budget = remaining(currentItem);
          const connected = collectConnectedStrippableBlocks(
            origin,
            sourceTypeId,
            (position) => getBlock(dimension, position),
            BlockPermutation,
          );
          let stripped = 0;
          for (const target of connected.slice(0, budget)) {
            const targetBlock = getBlock(dimension, target.position);
            if (!targetBlock || targetBlock.typeId !== target.sourceTypeId) continue;
            targetBlock.setPermutation(target.permutation);
            stripped++;
          }
          if (stripped > 0) useDurability(player, stripped, selectedSlot, item.typeId);
        } catch (error) {
          console.error(`[Orebound] Lumberjack area stripping failed: ${error}`);
        } finally {
          pendingStrips.delete(originKey);
        }
      });
    } catch (error) {
      pendingStrips.delete(originKey);
      console.error(`[Orebound] Could not schedule Lumberjack Axe stripping: ${error}`);
    }
  });

  world.afterEvents.playerBreakBlock.subscribe((event) => {
    const item = event.itemStackAfterBreak;
    if (!item || roles[item.typeId] !== "lumberjack_axe" || event.player.isSneaking) return;

    const originTypeId = event.brokenBlockPermutation.type.id;
    if (!parseLogFamily(originTypeId)) return;

    let selectedSlot;
    try {
      selectedSlot = event.player.selectedSlotIndex;
    } catch (error) {
      console.error(`[Orebound] Could not read Lumberjack Axe slot: ${error}`);
      return;
    }

    const origin = { x: event.block.x, y: event.block.y, z: event.block.z };
    try {
      const harvested = harvestTree(event.dimension, origin, originTypeId);
      if (harvested.logs > 0) useDurability(event.player, harvested.logs, selectedSlot, item.typeId);
    } catch (error) {
      console.error(`[Orebound] Lumberjack tree processing failed: ${error}`);
    }
  });
}
