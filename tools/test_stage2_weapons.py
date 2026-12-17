import json
import struct
import subprocess
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
BP = ROOT / "development" / "Orebound_BP"
RP = ROOT / "development" / "Orebound_RP"
MATERIALS = (
    "wood", "stone", "copper", "iron", "gold", "diamond", "emerald", "redstone", "lapis",
    "tin", "aluminum", "zinc", "lead", "silver", "nickel", "platinum", "uranium", "titanium", "netherite",
)


def run_node_check(path):
    result = subprocess.run(["node", "--check", str(path)], cwd=ROOT, text=True, capture_output=True)
    assert result.returncode == 0, result.stderr or result.stdout


print("=== Stage 2 weapon audit and validation ===")
run_node_check(BP / "scripts" / "main.js")
run_node_check(BP / "scripts" / "weapons.js")
run_node_check(BP / "scripts" / "gems.js")
print("PASS: weapon JavaScript syntax")

atlas = json.loads((RP / "textures" / "item_texture.json").read_text(encoding="utf-8"))["texture_data"]
en = (RP / "texts" / "en_US.lang").read_text(encoding="utf-8")
pt = (RP / "texts" / "pt_BR.lang").read_text(encoding="utf-8")

for kind in ("dagger", "greatsword"):
    files = sorted((BP / "items").glob(f"*_{kind}.json"))
    assert len(files) == 19, f"Expected 19 {kind} variants, found {len(files)}"
    registered = set()
    for item_file in files:
        item = json.loads(item_file.read_text(encoding="utf-8"))["minecraft:item"]
        identifier = item["description"]["identifier"]
        material = identifier.split(":", 1)[1].removesuffix(f"_{kind}")
        assert material in MATERIALS
        registered.add(identifier)
        components = item["components"]
        assert components["minecraft:max_stack_size"] == 1
        assert isinstance(components["minecraft:damage"], int)
        assert isinstance(components["minecraft:durability"]["max_durability"], int)
        assert components["minecraft:enchantable"]["slot"] == "sword"
        assert "minecraft:is_sword" in components["minecraft:tags"]["tags"]
        texture_key = f"gto_{material}_{kind}"
        assert texture_key in atlas
        texture_file = RP / (atlas[texture_key]["textures"] + ".png")
        assert texture_file.is_file()
        assert f"item.{identifier}=" in en
        assert f"item.{identifier}=" in pt
        recipe_file = BP / "recipes" / f"{material}_{kind}.json"
        recipe = json.loads(recipe_file.read_text(encoding="utf-8"))
        result = next(
            value["result"]["item"]
            for value in recipe.values()
            if isinstance(value, dict) and "result" in value
        )
        assert result == identifier
    assert len(registered) == 19
    print(f"PASS: 19 {kind} variants have IDs, recipes, textures, durability, damage, and names")

source = (BP / "scripts" / "weapons.js").read_text(encoding="utf-8")
assert "DAGGER_PENETRATION" in source
assert "BEHEADING_HEADS" in source
assert "registerWeapons" in source
print("PASS: dedicated weapon module contains dagger and greatsword mechanics")

harpia_matches = []
for pack in (BP, RP):
    for path in pack.rglob("*"):
        if path.is_file() and path.suffix.lower() in (".json", ".js", ".lang", ".png"):
            if "harpia" in path.name.lower() or "harpy" in path.name.lower():
                harpia_matches.append(str(path))
assert not harpia_matches, f"Unexpected invented Harpia files: {harpia_matches}"
print("PASS: no duplicate or invented Harpia identifiers found")

main_source = (BP / "scripts" / "main.js").read_text(encoding="utf-8")
rapier_source = (BP / "scripts" / "rapier.js").read_text(encoding="utf-8")
assert 'registerRapier' in main_source
assert 'world.afterEvents.itemUse.subscribe' in rapier_source
assert 'entityHit' not in rapier_source
assert 'getComponent("equippable")' in rapier_source
assert 'applyImpulse' in rapier_source
assert 'cooldowns' in rapier_source
print("PASS: Rapier uses the use-interaction event, requires Mainhand equipment, and excludes left-hit handling")

for json_file in BP.rglob("*.json"):
    json.loads(json_file.read_text(encoding="utf-8"))
for json_file in RP.rglob("*.json"):
    json.loads(json_file.read_text(encoding="utf-8"))
print("PASS: Behavior Pack and Resource Pack JSON files parse")
