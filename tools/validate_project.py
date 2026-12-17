import json
import sys
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BP = ROOT / "development" / "Orebound_BP"
RP = ROOT / "development" / "Orebound_RP"

errors = []
ids = set()


def load(path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        errors.append(f"JSON inválido: {path}: {exc}")
        return {}


def check_uuid(value, label):
    try:
        parsed = str(uuid.UUID(value))
    except (AttributeError, TypeError, ValueError):
        errors.append(f"UUID inválido: {label}")
        return

    if parsed in ids:
        errors.append(f"UUID duplicado: {label}")
    else:
        ids.add(parsed)


bp = load(BP / "manifest.json")
rp = load(RP / "manifest.json")

for label, manifest in [("BP", bp), ("RP", rp)]:
    header = manifest.get("header", {})
    check_uuid(header.get("uuid", ""), f"{label} header")

    for module in manifest.get("modules", []):
        check_uuid(module.get("uuid", ""), f"{label} module")

bp_deps = bp.get("dependencies", [])
rp_uuid = rp.get("header", {}).get("uuid")

if not any(dep.get("uuid") == rp_uuid for dep in bp_deps):
    errors.append("BP não possui dependência do RP correto")

if not any(
    dep.get("module_name") == "@minecraft/server"
    and dep.get("version") == "1.15.0"
    for dep in bp_deps
):
    errors.append("Dependência estável da Script API não encontrada")

script = next(
    (module for module in bp.get("modules", []) if module.get("type") == "script"),
    None,
)

if not script:
    errors.append("Módulo de script ausente")
else:
    script_file = BP / script.get("entry", "")
    if not script_file.is_file():
        errors.append(f"Entrada de script ausente: {script_file}")

if errors:
    print("FALHAS ENCONTRADAS:")
    for error in errors:
        print("-", error)
    sys.exit(1)

print("VALIDAÇÃO CONCLUÍDA")
print("JSON: OK")
print("UUIDs: OK")
print("Dependência BP/RP: OK")
print("Script API: OK")
print("Arquivo principal: OK")
