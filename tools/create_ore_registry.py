import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

ores = [
    ("aluminio", "Alumínio", 0, 90, "stone"),
    ("estanho", "Estanho", -24, 64, "stone"),
    ("zinco", "Zinco", -32, 56, "stone"),
    ("chumbo", "Chumbo", -48, 32, "stone"),
    ("prata", "Prata", -56, 16, "stone"),
    ("niquel", "Níquel", -64, 0, "stone"),
    ("platina", "Platina", -60, -16, "deepslate"),
    ("uranio", "Urânio", -64, -24, "deepslate"),
    ("titanio", "Titânio", -64, -38, "deepslate"),
]

host_rocks = ["stone", "deepslate", "diorite", "granite", "andesite"]

registry = {
    "namespace": "orebound",
    "status": "design_only",
    "notes": [
        "Alturas preservadas das especificações históricas do Orebound.",
        "Pesos, tamanhos de veios e probabilidades ainda não definidos.",
        "Rochas hospedeiras registradas; implementação requer testes no Bedrock.",
    ],
    "host_rocks": host_rocks,
    "ores": [],
}

for ore_id, name, min_y, max_y, layer in ores:
    registry["ores"].append(
        {
            "id": ore_id,
            "name": name,
            "block_id": f"orebound:{ore_id}_ore",
            "raw_item_id": f"orebound:raw_{ore_id}",
            "min_y": min_y,
            "max_y": max_y,
            "primary_layer": layer,
            "host_rocks": host_rocks,
            "generation": {
                "enabled": False,
                "vein_size": None,
                "attempts_per_chunk": None,
                "weight": None,
            },
            "drops": {
                "silk_touch": "self",
                "fortune": "pending",
                "raw_quantity": "pending",
            },
        }
    )

path = ROOT / "docs/registro_minerios.json"
path.write_text(
    json.dumps(registry, indent=2, ensure_ascii=False) + "\n",
    encoding="utf-8",
)

print(f"Registro criado: {path.relative_to(ROOT)}")
print(f"Minérios registrados: {len(ores)}")
print("Geração permanece desativada até a implementação.")
