import json
import re
import subprocess
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
BP = ROOT / "development" / "Orebound_BP"
RP = ROOT / "development" / "Orebound_RP"
GEMS = ("ruby", "topaz", "opal", "peridot", "rose_quartz", "sapphire", "aquamarine")
TOOLS = (
    "hammer", "scythe", "excavator", "lumberjack_axe", "dagger", "rapier",
    "greatsword", "sword", "pickaxe", "axe", "shovel", "shovel_basic", "hoe", "shears",
)


def check_js(path):
    result = subprocess.run(["node", "--check", str(path)], cwd=ROOT, text=True, capture_output=True)
    assert result.returncode == 0, result.stderr or result.stdout


print("=== Gem tool removal tests ===")

check_js(BP / "scripts/main.js")
check_js(BP / "scripts/data.js")
check_js(BP / "scripts/gems.js")
print("PASS: JavaScript syntax")

for gem in GEMS:
    for tool in TOOLS:
        item = BP / "items" / f"{gem}_{tool}.json"
        recipe = BP / "recipes" / f"{gem}_{tool}.json"
        texture = RP / "textures/items" / f"{gem}_{tool}.png"
        assert not item.exists(), f"Orphan gem item remains: {item}"
        assert not recipe.exists(), f"Orphan gem recipe remains: {recipe}"
        assert not texture.exists(), f"Orphan gem tool texture remains: {texture}"
print("PASS: 84 gem tool items, recipes, and textures removed")

armor_slots = ("helmet", "chestplate", "leggings", "boots")
for gem in GEMS:
    for slot in armor_slots:
        item = BP / "items" / f"{gem}_{slot}.json"
        recipe = BP / "recipes" / f"{gem}_{slot}.json"
        texture = RP / "textures/items" / f"{gem}_{slot}.png"
        attachable = RP / "attachables" / f"{gem}_{slot}.attachable.json"
        assert not item.exists(), f"Gem armor item remains: {item}"
        assert not recipe.exists(), f"Gem armor recipe remains: {recipe}"
        assert not texture.exists(), f"Gem armor texture remains: {texture}"
        assert not attachable.exists(), f"Gem armor attachable remains: {attachable}"
print("PASS: 28 gem armor items, recipes, and textures removed")

references = []
pattern = re.compile(
    r'gto:(?:' + '|'.join(GEMS) + r')_(?:' + '|'.join(TOOLS + armor_slots) + r')'
)
for base in (BP, RP):
    for path in base.rglob("*"):
        if path.is_file() and path.suffix in (".js", ".json"):
            try:
                text = path.read_text(encoding="utf-8")
            except UnicodeDecodeError:
                continue
            if pattern.search(text):
                references.append(path.as_posix())
assert not references, f"Gem tool references remain: {references}"
print("PASS: no gem tool identifiers remain in scripts or JSON")

texture_data = json.loads((RP / "textures/item_texture.json").read_text(encoding="utf-8"))["texture_data"]
for key in texture_data:
    if key.startswith(tuple(f"gto_{gem}_" for gem in GEMS)):
        raise AssertionError(f"Gem equipment texture registration remains: {key}")
print("PASS: gem equipment texture registrations removed")

for pack in (BP, RP):
    for language_file in (pack / "texts").glob("*.lang"):
        assert not re.search(
            r"^item\.gto:(?:" + "|".join(GEMS) + r")_.+=",
            language_file.read_text(encoding="utf-8"),
            re.MULTILINE,
        ), f"Gem equipment localization remains: {language_file}"

gem_ores = [
    "ruby", "topaz", "opal", "peridot", "rose_quartz", "sapphire", "aquamarine"
]
for gem in gem_ores:
    assert (BP / "items" / f"{gem}.json").is_file(), f"Gem item missing: {gem}"
    assert (RP / "textures/items" / f"{gem}.png").is_file(), f"Gem texture missing: {gem}"
    assert f"gto_{gem}" in texture_data, f"Gem texture registration missing: {gem}"
print("PASS: gemstone items preserved")

assert not (BP / "blocks" / "opal_light.json").exists()
assert not (RP / "textures/blocks/opal_light.png").exists()
assert "gto:opal_light" not in (BP / "scripts/gems.js").read_text(encoding="utf-8")
print("PASS: Opal armor light ability and its block are removed")

metal_axe_ids = [
    "aluminum", "copper", "diamond", "gold", "iron", "lead", "netherite",
    "nickel", "platinum", "silver", "stone", "tin", "titanium", "uranium",
    "wood", "zinc",
]
for material in metal_axe_ids:
    assert (BP / "items" / f"{material}_lumberjack_axe.json").is_file()
print("PASS: 16 non-gem lumberjack axe variants preserved")

print("RESULTADO: TODOS OS TESTES DE REMOÇÃO DAS FERRAMENTAS DAS GEMAS PASSARAM")
