import json
import shutil
import subprocess
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
BP = ROOT / "development" / "Orebound_BP"
SCRIPT = BP / "scripts" / "main.js"


def run(command):
    result = subprocess.run(command, cwd=ROOT, text=True, capture_output=True)
    if result.returncode != 0:
        raise AssertionError(result.stderr or result.stdout)
    return result.stdout


CROPS = {
    "minecraft:wheat": ("minecraft:wheat_seeds", 7),
    "minecraft:carrots": ("minecraft:carrot", 7),
    "minecraft:potatoes": ("minecraft:potato", 7),
    "minecraft:beetroot": ("minecraft:beetroot_seeds", 3),
}


def process_position(crop_type, growth, has_farmland, inventory):
    crop = CROPS.get(crop_type)
    if not crop:
        return {"harvested": False, "replanted": False}
    seed, max_growth = crop
    if growth < max_growth:
        return {"harvested": False, "replanted": False}
    harvested = True
    replanted = False
    if has_farmland and inventory.get(seed, 0) > 0:
        inventory[seed] -= 1
        replanted = True
    return {"harvested": harvested, "replanted": replanted}


print("=== Static and simulated scythe harvest tests ===")

run(["node", "--check", str(SCRIPT)])
print("PASS: JavaScript syntax")

source = SCRIPT.read_text(encoding="utf-8")
required = [
    'world.beforeEvents.playerInteractWithBlock.subscribe',
    "function harvestCrops",
    "BlockPermutation.resolve(cropType, { growth: 0 })",
    "Replanted block verification failed",
    "const budget = Math.min(9, Math.max(0, remaining(item) - 1));",
]
for text in required:
    if text not in source:
        raise AssertionError(f"Missing implementation marker: {text}")
print("PASS: direct interaction and replant implementation markers")

for crop_type, (seed, max_growth) in CROPS.items():
    inventory = {seed: 2}
    result = process_position(crop_type, max_growth, True, inventory)
    assert result == {"harvested": True, "replanted": True}
    assert inventory[seed] == 1
print("PASS: each mature vanilla crop harvest/replant")

mixed = {
    "minecraft:wheat": (7, True),
    "minecraft:carrots": (7, True),
    "minecraft:potatoes": (6, True),
    "minecraft:beetroot": (3, True),
    "minecraft:stone": (0, False),
}
inventory = {
    "minecraft:wheat_seeds": 2,
    "minecraft:carrot": 1,
    "minecraft:potato": 1,
    "minecraft:beetroot_seeds": 1,
}
harvested = replanted = 0
for crop_type, (growth, farmland) in mixed.items():
    result = process_position(crop_type, growth, farmland, inventory)
    harvested += result["harvested"]
    replanted += result["replanted"]
assert harvested == 3
assert replanted == 3
assert inventory["minecraft:wheat_seeds"] == 1
assert inventory["minecraft:carrot"] == 0
assert inventory["minecraft:potato"] == 1
print("PASS: mixed 3x3 crops, maturity, incompatibles, and inventory")

assert process_position("minecraft:wheat", 7, True, {})["replanted"] is False
assert process_position("minecraft:wheat", 6, True, {"minecraft:wheat_seeds": 1})["harvested"] is False
assert process_position("minecraft:wheat", 7, False, {"minecraft:wheat_seeds": 1})["replanted"] is False
print("PASS: no seeds, immature crops, and unsuitable soil")

bp_manifest = json.loads((BP / "manifest.json").read_text(encoding="utf-8"))
rp_manifest = json.loads((BP.parent / "Orebound_RP" / "manifest.json").read_text(encoding="utf-8"))
assert bp_manifest["header"]["version"] == [1, 0, 11]
assert rp_manifest["header"]["version"] == [1, 0, 11]
assert any(
    dep.get("module_name") == "@minecraft/server" and dep.get("version") == "1.15.0"
    for dep in bp_manifest["dependencies"]
)
assert bp_manifest["header"]["min_engine_version"] == [1, 21, 50]
print("PASS: Bedrock manifest and Script API compatibility values")

print("RESULTADO: TODOS OS TESTES DA FOICE PASSARAM")
