import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

ore_registry_path = ROOT / "docs/registro_minerios.json"
ores = json.loads(ore_registry_path.read_text(encoding="utf-8"))

rocks = {
    "stone": "",
    "deepslate": "deepslate_",
    "diorite": "diorite_",
    "granite": "granite_",
    "andesite": "andesite_",
}

blocks = []

for ore in ores["ores"]:
    for rock, prefix in rocks.items():
        blocks.append(
            {
                "id": f"orebound:{prefix}{ore['id']}_ore",
                "name": f"Minério de {ore['name']}",
                "ore_id": ore["id"],
                "host_rock": rock,
                "texture": None,
                "loot_table": None,
                "implementation": "pending",
                "generation": "disabled",
            }
        )

registry = {
    "namespace": "orebound",
    "status": "design_only",
    "total_blocks": len(blocks),
    "host_rocks": list(rocks),
    "blocks": blocks,
    "pending": [
        "Texturas oficiais",
        "Resistência e tempo de mineração",
        "Ferramenta necessária",
        "Loot tables",
        "Testes de importação no Bedrock",
    ],
}

output_path = ROOT / "docs/registro_blocos.json"
output_path.write_text(
    json.dumps(registry, indent=2, ensure_ascii=False) + "\n",
    encoding="utf-8",
)

print("Registro de blocos criado.")
print("Total:", len(blocks))
