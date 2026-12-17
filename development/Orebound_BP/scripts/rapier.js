export const RAPIER_PATTERN = /^gto:[a-z_]+_rapier$/;

export function registerRapier({
  world,
  system,
  useDurability,
  cooldownTicks = 8,
}) {
  const cooldowns = new Map();

  world.afterEvents.itemUse.subscribe((event) => {
    const player = event.source;
    const item = event.itemStack;
    if (!player || player.typeId !== "minecraft:player"
      || !item || !RAPIER_PATTERN.test(item.typeId)) return;

    let equipped;
    try {
      equipped = player.getComponent("equippable")?.getEquipment("Mainhand");
    } catch {
      return;
    }
    if (!equipped || equipped.typeId !== item.typeId) return;

    const now = system.currentTick;
    const readyTick = cooldowns.get(player.id) ?? 0;
    if (now < readyTick) return;
    cooldowns.set(player.id, now + cooldownTicks);

    try {
      const direction = player.getViewDirection();
      const horizontalLength = Math.hypot(direction.x, direction.z);
      if (horizontalLength < 0.0001) return;
      player.applyImpulse({
        x: (direction.x / horizontalLength) * 1.25,
        y: 0.72 + Math.max(0, direction.y) * 0.22,
        z: (direction.z / horizontalLength) * 1.25,
      });
      player.playSound("item.trident.riptide_1");
      useDurability(player, 1);
    } catch (error) {
      console.warn(`[Orebound] Rapier propulsion unavailable: ${error}`);
      cooldowns.delete(player.id);
    }
  });

  world.afterEvents.playerLeave.subscribe((event) => {
    cooldowns.delete(event.playerId);
  });
}
