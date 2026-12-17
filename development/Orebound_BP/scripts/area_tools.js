export function planeOffsets(rotation) {
  const offsets = [];
  if (Math.abs(rotation.x) > 50) {
    for (let x = -1; x <= 1; x++) {
      for (let z = -1; z <= 1; z++) offsets.push([x, 0, z]);
    }
  } else {
    const yaw = (rotation.y * Math.PI) / 180;
    const directionX = -Math.sin(yaw);
    const directionZ = Math.cos(yaw);
    if (Math.abs(directionX) > Math.abs(directionZ)) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) offsets.push([0, y, z]);
      }
    } else {
      for (let x = -1; x <= 1; x++) {
        for (let y = -1; y <= 1; y++) offsets.push([x, y, 0]);
      }
    }
  }
  return offsets;
}

export function isPickaxeBreakable(block) {
  return block.hasTag("stone")
    || block.hasTag("metal")
    || block.hasTag("minecraft:is_pickaxe_item_destructible");
}

export function isExcavatorBreakable(block) {
  return block.hasTag("dirt")
    || block.hasTag("sand")
    || block.hasTag("gravel")
    || block.hasTag("minecraft:is_shovel_item_destructible");
}

export function breakArea({
  rotation,
  origin,
  dimension,
  budget,
  getBlock,
  isCompatible,
  isUnbreakable,
  destroy,
}) {
  let count = 0;
  for (const [ox, oy, oz] of planeOffsets(rotation)) {
    if (ox === 0 && oy === 0 && oz === 0) continue;
    if (count >= budget) break;
    const block = getBlock(dimension, origin.x + ox, origin.y + oy, origin.z + oz);
    if (!block || block.isAir || block.isLiquid || isUnbreakable(block) || !isCompatible(block)) continue;
    if (destroy(dimension, block.x, block.y, block.z)) count++;
  }
  return count;
}
