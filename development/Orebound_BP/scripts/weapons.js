export const DAGGER_PENETRATION = Object.freeze({
  "gto:wood_dagger": 0.02,
  "gto:stone_dagger": 0.03,
  "gto:copper_dagger": 0.04,
  "gto:iron_dagger": 0.06,
  "gto:gold_dagger": 0.04,
  "gto:diamond_dagger": 0.12,
  "gto:emerald_dagger": 0.10,
  "gto:redstone_dagger": 0.08,
  "gto:lapis_dagger": 0.08,
  "gto:tin_dagger": 0.05,
  "gto:aluminum_dagger": 0.07,
  "gto:zinc_dagger": 0.09,
  "gto:lead_dagger": 0.11,
  "gto:silver_dagger": 0.13,
  "gto:nickel_dagger": 0.15,
  "gto:platinum_dagger": 0.18,
  "gto:uranium_dagger": 0.20,
  "gto:titanium_dagger": 0.20,
  "gto:netherite_dagger": 0.22,
});

export const BEHEADING_HEADS = Object.freeze({
  "minecraft:zombie": "minecraft:zombie_head",
  "minecraft:husk": "minecraft:zombie_head",
  "minecraft:drowned": "minecraft:zombie_head",
  "minecraft:zombie_villager": "minecraft:zombie_head",
  "minecraft:skeleton": "minecraft:skeleton_skull",
  "minecraft:stray": "minecraft:skeleton_skull",
  "minecraft:bogged": "minecraft:skeleton_skull",
  "minecraft:wither_skeleton": "minecraft:wither_skeleton_skull",
  "minecraft:creeper": "minecraft:creeper_head",
  "minecraft:piglin": "minecraft:piglin_head",
  "minecraft:piglin_brute": "minecraft:piglin_head",
  "minecraft:ender_dragon": "minecraft:dragon_head",
  "minecraft:player": "minecraft:player_head",
});

export function getBeheadingLevel(item) {
  try {
    const lore = item.getLore();
    const match = /Beheading (V|IV|III|II|I)\b/.exec(lore.join("\n").replace(/§./g, ""));
    return match ? ["", "I", "II", "III", "IV", "V"].indexOf(match[1]) : 0;
  } catch {
    return 0;
  }
}

export function setBeheadingLevel(item, level) {
  const roman = ["", "I", "II", "III", "IV", "V"];
  const lore = item.getLore().filter((line) => !/Beheading/.test(line.replace(/§./g, "")));
  lore.push(`§r§7Beheading ${roman[level]}`);
  item.setLore(lore);
}

export function getBeheadingChance(item, greatBase) {
  const base = greatBase[item.typeId];
  if (base === undefined) return 0;
  return Math.min(50, base + 5 * getBeheadingLevel(item));
}

export function registerWeapons({
  world,
  ItemStack,
  greatBase,
}) {
  world.afterEvents.entityHurt.subscribe((event) => {
    const attacker = event.damageSource?.damagingEntity;
    if (!attacker || attacker.typeId !== "minecraft:player") return;
    let weapon;
    try {
      weapon = attacker.getComponent("equippable")?.getEquipment("Mainhand");
    } catch {
      return;
    }
    const bonus = weapon ? DAGGER_PENETRATION[weapon.typeId] ?? 0 : 0;
    if (bonus <= 0) return;
    try {
      if (event.hurtEntity?.isValid()) {
        event.hurtEntity.applyDamage(event.damage * bonus);
      }
    } catch {
      // Target may have despawned or changed dimension during the event.
    }
  });

  const tomePattern = /^gto:beheading_tome_([1-5])$/;
  world.afterEvents.itemUse.subscribe((event) => {
    const player = event.source;
    const tomeMatch = tomePattern.exec(event.itemStack?.typeId ?? "");
    if (!tomeMatch || player?.typeId !== "minecraft:player") return;

    const tomeLevel = Number(tomeMatch[1]);
    const equippable = player.getComponent("equippable");
    const inventory = player.getComponent("inventory")?.container;
    if (!inventory) return;

    let target;
    let targetLocation;
    try {
      const offhand = equippable?.getEquipment("Offhand");
      if (offhand && greatBase[offhand.typeId] !== undefined) {
        target = offhand;
        targetLocation = { offhand: true };
      } else {
        for (let slot = 0; slot < inventory.size; slot++) {
          const item = inventory.getItem(slot);
          if (item && greatBase[item.typeId] !== undefined) {
            target = item;
            targetLocation = { slot };
            break;
          }
        }
      }
    } catch {
      return;
    }

    if (!target) {
      try {
        player.onScreenDisplay.setActionBar("§cSegure uma Espada Pesada na mão secundária (ou deixe uma no inventário).");
      } catch {
        // Action bar unavailable.
      }
      return;
    }

    const currentLevel = getBeheadingLevel(target);
    let nextLevel;
    if (currentLevel === 0 || tomeLevel > currentLevel) nextLevel = tomeLevel;
    else if (tomeLevel === currentLevel && currentLevel < 5) nextLevel = currentLevel + 1;
    else {
      try {
        player.onScreenDisplay.setActionBar(`§cA espada já tem Beheading ${["", "I", "II", "III", "IV", "V"][currentLevel]}.`);
      } catch {
        // Action bar unavailable.
      }
      return;
    }

    setBeheadingLevel(target, nextLevel);
    if (targetLocation.offhand) {
      equippable.setEquipment("Offhand", target);
    } else {
      inventory.setItem(targetLocation.slot, target);
    }

    try {
      const heldSlot = player.selectedSlotIndex;
      const held = inventory.getItem(heldSlot);
      if (held && tomePattern.test(held.typeId)) {
        if (held.amount > 1) {
          held.amount -= 1;
          inventory.setItem(heldSlot, held);
        } else {
          inventory.setItem(heldSlot, undefined);
        }
      }
    } catch {
      // The tome remains if the inventory transaction cannot be completed.
    }

    try {
      player.onScreenDisplay.setActionBar(
        `§6Beheading ${["", "I", "II", "III", "IV", "V"][nextLevel]} aplicado §7(chance de decapitar: ${getBeheadingChance(target, greatBase)}%)`,
      );
    } catch {
      // Action bar unavailable.
    }
  });

  world.afterEvents.entityDie.subscribe((event) => {
    const killer = event.damageSource?.damagingEntity;
    if (!killer || killer.typeId !== "minecraft:player") return;
    let weapon;
    try {
      weapon = killer.getComponent("equippable")?.getEquipment("Mainhand");
    } catch {
      return;
    }
    if (!weapon || greatBase[weapon.typeId] === undefined) return;
    if (Math.random() * 100 >= getBeheadingChance(weapon, greatBase)) return;

    let dimension;
    let position;
    let typeId;
    try {
      dimension = event.deadEntity.dimension;
      position = event.deadEntity.location;
      typeId = event.deadEntity.typeId;
    } catch {
      return;
    }

    let head;
    try {
      const headTypeId = BEHEADING_HEADS[typeId];
      head = new ItemStack(headTypeId ?? "gto:trophy_head", 1);
      if (!headTypeId) {
        head.setLore([`§r§7${typeId.replace("minecraft:", "").replace(/_/g, " ")}`]);
      }
    } catch {
      return;
    }

    try {
      dimension.spawnItem(head, { x: position.x, y: position.y + 0.5, z: position.z });
      dimension.spawnParticle("minecraft:large_explosion", position);
      killer.onScreenDisplay.setActionBar("§c✂ Decapitação!");
    } catch {
      // Drop or effect unavailable.
    }
  });
}
