import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

catalog = {
    "project": "Orebound",
    "catalog_version": "1.0.0",
    "status": "initial_inventory",
    "base_metals": [
        {"id": "aluminio", "name": "Alumínio"},
        {"id": "estanho", "name": "Estanho"},
        {"id": "zinco", "name": "Zinco"},
        {"id": "chumbo", "name": "Chumbo"},
        {"id": "prata", "name": "Prata"},
        {"id": "niquel", "name": "Níquel"},
        {"id": "platina", "name": "Platina"},
        {"id": "uranio", "name": "Urânio"},
        {"id": "titanio", "name": "Titânio"},
    ],
    "gems": [
        {"id": "rubi", "name": "Rubi"},
        {"id": "topazio", "name": "Topázio"},
        {"id": "opala", "name": "Opala"},
        {"id": "peridoto", "name": "Peridoto"},
        {"id": "quartzo_rosa", "name": "Quartzo Rosa"},
        {"id": "safira", "name": "Safira"},
        {"id": "agua_marinha", "name": "Água Marinha"},
    ],
    "alloys": [
        {
            "id": "tirânio",
            "name": "Tirânio",
            "ingredients": ["Urânio", "Titânio"],
        },
        {
            "id": "alunique",
            "name": "Alunique",
            "ingredients": ["Alumínio", "Níquel"],
        },
    ],
    "standard_tool_families": [
        "marreta",
        "machado_lenhador",
        "tesoura",
        "foice",
        "pa",
    ],
    "gem_tool_policy": {
        "special_gem_tools": False,
        "note": "Gemas não recebem ferramentas especiais próprias.",
    },
    "known_armor_effects": {
        "estanho": "haste",
        "aluminio": "jump_boost",
        "zinco": "speed",
        "chumbo": "resistance",
        "prata": "night_vision",
        "niquel": "fire_resistance",
        "platina": "regeneration",
        "uranio": "strength",
        "titanio": "resistance_II",
    },
    "known_gem_properties": {
        "rubi": [
            "espada: dano 10",
            "roubo de vida 3",
            "armadura: espinhos II",
        ],
        "topazio": ["fundição automática", "efeito de fogo II"],
        "opala": [
            "iluminação em área 5x5",
            "pressa",
            "alta durabilidade",
            "baixo dano",
        ],
        "peridoto": [
            "enxada: fertilização",
            "machado: velocidade na natureza",
            "armadura: reparação",
        ],
        "agua_marinha": ["efeitos relacionados ao ambiente aquático"],
    },
    "pending_specifications": [
        "Propriedades completas das gemas",
        "Receitas e proporções das ligas",
        "Durabilidade e dano de cada material",
        "Níveis e duração dos efeitos",
        "Balanceamento e geração dos minérios",
        "IDs e texturas definitivos",
        "Especificações completas das ferramentas",
    ],
}

path = ROOT / "docs/catalogo_oficial.json"
path.write_text(
    json.dumps(catalog, indent=2, ensure_ascii=False) + "\n",
    encoding="utf-8",
)

print(f"Catálogo inicial criado: {path.relative_to(ROOT)}")
print(f"Metais: {len(catalog['base_metals'])}")
print(f"Gemas: {len(catalog['gems'])}")
print(f"Ligas: {len(catalog['alloys'])}")
