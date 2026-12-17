import json
import re
import subprocess
import struct
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
BP = ROOT / "development" / "Orebound_BP"
RP = ROOT / "development" / "Orebound_RP"
MAIN = BP / "scripts" / "main.js"
DATA = BP / "scripts" / "data.js"


def check_js(path):
    result = subprocess.run(
        ["node", "--check", str(path)],
        cwd=ROOT,
        text=True,
        capture_output=True,
    )
    assert result.returncode == 0, result.stderr or result.stdout


def png_ihdr(path):
    data = path.read_bytes()[:26]
    assert data[:8] == b"\x89PNG\r\n\x1a\n"
    assert data[12:16] == b"IHDR"
    return struct.unpack(">IIBB", data[16:26])


print("=== Lumberjack axe and tool role validation ===")
for pack in [BP, RP]:
    for json_file in pack.rglob("*.json"):
        json.loads(json_file.read_text(encoding="utf-8"))
print("PASS: all Behavior Pack and Resource Pack JSON files parse")

for path in [
    MAIN,
    DATA,
    BP / "scripts" / "gems.js",
    BP / "scripts" / "lumberjack.js",
    BP / "scripts" / "area_tools.js",
]:
    check_js(path)
print("PASS: modified JavaScript syntax")

main_source = MAIN.read_text(encoding="utf-8")
data_source = DATA.read_text(encoding="utf-8")
assert 'from "./powder.js"' not in main_source
assert 'from "@minecraft/server-ui"' not in main_source
assert "registerPowderSystem" not in main_source
assert "registerLumberjack" in main_source
assert not (BP / "scripts" / "powder.js").exists()
assert "server-ui" not in (BP / "manifest.json").read_text(encoding="utf-8")
assert "type === \"excavator\"" in main_source and "type === \"shovel\"" not in main_source
bp_manifest = json.loads((BP / "manifest.json").read_text(encoding="utf-8"))
rp_manifest = json.loads((RP / "manifest.json").read_text(encoding="utf-8"))
assert bp_manifest["header"]["version"] == rp_manifest["header"]["version"] == [1, 0, 11]
assert any(
    dependency.get("uuid") == rp_manifest["header"]["uuid"]
    and dependency.get("version") == rp_manifest["header"]["version"]
    for dependency in bp_manifest["dependencies"]
)
print("PASS: powdering is removed from runtime; Excavator has an exclusive area role")

recipe_ids = []
for recipe_file in (BP / "recipes").glob("*.json"):
    recipe = json.loads(recipe_file.read_text(encoding="utf-8"))
    recipe_type = next((value for key, value in recipe.items() if key.startswith("minecraft:recipe_")), None)
    if isinstance(recipe_type, dict) and "description" in recipe_type:
        recipe_ids.append(recipe_type["description"]["identifier"])
assert len(recipe_ids) == len(set(recipe_ids)), "Duplicate crafting recipe identifiers"
print("PASS: all recipe JSON files parse and recipe identifiers are unique")

atlas = json.loads((RP / "textures" / "item_texture.json").read_text(encoding="utf-8"))["texture_data"]
pt_names = (RP / "texts" / "pt_BR.lang").read_text(encoding="utf-8")
en_names = (RP / "texts" / "en_US.lang").read_text(encoding="utf-8")
axe_files = sorted((BP / "items").glob("*_lumberjack_axe.json"))
assert len(axe_files) == 19, f"Expected 19 Lumberjack Axe variants, found {len(axe_files)}"
registered = set()
for file in axe_files:
    definition = json.loads(file.read_text(encoding="utf-8"))["minecraft:item"]
    identifier = definition["description"]["identifier"]
    material = identifier.split(":", 1)[1].removesuffix("_battle_axe")
    registered.add(identifier)
    assert f'"{identifier}": "lumberjack_axe"' in data_source
    components = definition["components"]
    assert components["minecraft:max_stack_size"] == 1
    assert isinstance(components["minecraft:durability"]["max_durability"], int)
    assert "minecraft:is_axe" in components["minecraft:tags"]["tags"]
    assert components["minecraft:enchantable"]["slot"] == "axe"
    texture_key = f"gto_{material}_lumberjack_axe"
    texture_path = RP / (atlas[texture_key]["textures"] + ".png")
    assert texture_path.is_file()
    width, height, bit_depth, color_type = png_ihdr(texture_path)
    assert (width, height, bit_depth, color_type) == (16, 16, 8, 6)
    assert f"item.{identifier}=Machado de Lenhador de " in pt_names
    assert "Lumberjack Axe" in en_names.split(f"item.{identifier}=", 1)[1].splitlines()[0]
    recipe = json.loads((BP / "recipes" / f"{material}_lumberjack_axe.json").read_text(encoding="utf-8"))
    assert recipe["minecraft:recipe_shaped"]["result"]["item"] == identifier
assert len(registered) == 19
assert "Machado de Batalha" not in pt_names and "Battle Axe" not in en_names
print("PASS: all 19 Lumberjack Axe variants retain valid IDs, roles, recipes, names, and 16x16 textures")

roles = dict(re.findall(r'"([^"]+)":\s*"([^"]+)"', data_source))
excavators = [item_id for item_id in roles if item_id.endswith("_excavator")]
shovels = [item_id for item_id in roles if item_id.endswith("_shovel")]
assert excavators and all(roles[item_id] == "excavator" for item_id in excavators)
assert shovels and all(roles[item_id] == "shovel" for item_id in shovels)
print("PASS: Excavator and ordinary shovel roles are distinct")

for item_file in (BP / "items").glob("*.json"):
    definition = json.loads(item_file.read_text(encoding="utf-8"))["minecraft:item"]
    icon = definition["components"].get("minecraft:icon")
    if not icon:
        continue
    texture_key = icon["textures"]["default"]
    assert texture_key in atlas, f"Unregistered icon texture {texture_key} in {item_file.name}"
    assert (RP / (atlas[texture_key]["textures"] + ".png")).is_file(), f"Missing texture for {item_file.name}"
print("PASS: all item icon references resolve through the Resource Pack atlas")
