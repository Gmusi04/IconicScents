"""Convierte Negocio_Decants.xlsx en los JSON que usa la tienda.

Uso:
    python3 scripts/excel_a_json.py ruta/a/Negocio_Decants.xlsx

Genera (o actualiza) public/data/perfumes.json y public/data/discovery-sets.json.

Qué se toma del Excel cada vez que lo corres:
  - Precios de decant 5/10/30 ml y de frasco completo  -> hoja "Lista de Precios"
    (si un perfume no está ahí, se usan los precios de "Inventario")
  - ml disponibles para decants                       -> "Inventario", columna "ml Restantes"
  - Unidades selladas de frasco completo               -> tabla "Frascos Completos - Stock"
  - Discovery sets (precio, para quién, ocasión, perfumes) -> hoja "Discovery Sets"
  - Orden de "lo que más se lleva"                     -> hoja "Ventas" (solo el orden, no las cantidades)

Marca, tipo, género, familia, ocasiones y notas NO vienen en el Excel: salen de
data/fichas.json (una ficha por perfume, con el mismo nombre que en el Excel).
Un perfume con "ocultar": true en su ficha no se publica en la página.

Nunca se publica nada de las hojas de compras, deudas, pendientes, ventas por
cliente ni consignación: de "Ventas" solo se usa el orden de lo más vendido.
"""

import json
import re
import sys
import unicodedata
from collections import Counter
from pathlib import Path

import openpyxl

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / "public" / "data"

FICHAS = RAIZ / "data" / "fichas.json"


def slug(texto):
    t = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")


def num(v):
    if v is None or v == "":
        return None
    try:
        return int(round(float(v)))
    except (TypeError, ValueError):
        return None


def filas(ws):
    for r in ws.iter_rows(values_only=True):
        yield list(r)


def leer_lista_precios(wb):
    precios = {}
    for r in filas(wb["Lista de Precios"]):
        if r[0] and isinstance(r[1], (int, float)):
            precios[r[0].strip()] = {
                "5": num(r[1]), "10": num(r[2]), "30": num(r[3]), "completo": num(r[6]),
            }
    return precios


def leer_inventario(wb):
    inv, stock = {}, {}
    en_stock = False
    for r in filas(wb["Inventario"]):
        if r[0] and "Frascos Completos" in str(r[0]):
            en_stock = True
            continue
        if not r[0] or r[0] == "Producto":
            continue
        nombre = str(r[0]).strip()
        if en_stock:
            if isinstance(r[1], (int, float)):
                stock[nombre] = {"unidades": num(r[1]) or 0, "precio": num(r[2])}
        elif isinstance(r[5], (int, float)):
            inv[nombre] = {
                "mlRestantes": max(0, num(r[5]) or 0),
                "5": num(r[6]), "10": num(r[7]), "completo": num(r[8]),
            }
    return inv, stock


def leer_discovery(wb):
    ws = wb["Discovery Sets"]
    resumen, detalle = {}, {}
    actual = None
    for r in filas(ws):
        a = r[0]
        if not a:
            continue
        a = str(a).strip()
        if a.startswith("Discovery Set") and isinstance(r[4], (int, float)):
            resumen[a] = {
                "para": r[1], "ocasion": r[2],
                "precioSeparado": num(r[3]), "precio": num(r[4]),
            }
            continue
        m = re.match(r"^\d+\.\s+(Discovery Set .+)$", a)
        if m:
            actual = m.group(1).strip()
            detalle[actual] = []
            continue
        if actual and a not in ("Perfume",) and isinstance(r[1], (int, float)):
            detalle[actual].append({"nombreExcel": a, "ml": num(r[1])})
    sets = []
    for nombre, info in resumen.items():
        sets.append({
            "id": slug(nombre.replace("Discovery Set", "")),
            "nombre": nombre.replace("Discovery Set", "").strip(),
            **info,
            "perfumes": detalle.get(nombre, []),
        })
    return sets


def leer_ranking(wb):
    """Orden de perfumes por decants vendidos (sin regalos, promos ni sets)."""
    c = Counter()
    for r in filas(wb["Ventas"]):
        if r[1] and r[2] and str(r[2]).startswith("Decant") and isinstance(r[3], (int, float)):
            c[str(r[1]).strip()] += int(r[3])
    return [n for n, _ in c.most_common()]


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    wb = openpyxl.load_workbook(sys.argv[1], data_only=True)

    lista = leer_lista_precios(wb)
    inv, stock = leer_inventario(wb)
    sets = leer_discovery(wb)
    ranking = leer_ranking(wb)

    fichas = json.loads(FICHAS.read_text(encoding="utf-8")) if FICHAS.exists() else {}

    nombres = list(dict.fromkeys(list(lista) + list(inv) + list(stock)))
    perfumes, faltantes = [], []
    for n in nombres:
        ficha = fichas.get(n, {})
        if ficha.get("ocultar"):
            continue
        lp, iv, st = lista.get(n, {}), inv.get(n, {}), stock.get(n, {})
        precios = {
            "5": lp.get("5") or iv.get("5"),
            "10": lp.get("10") or iv.get("10"),
            "30": lp.get("30"),
        }
        precios = {k: v for k, v in precios.items() if v}
        completo = lp.get("completo") or st.get("precio") or iv.get("completo")
        if not precios and not completo:
            continue

        p = {
            "id": ficha.get("id") or slug(n),
            "nombreExcel": n,
            "nombre": ficha.get("nombre") or n,
            "marca": ficha.get("marca", ""),
            "tipo": ficha.get("tipo", ""),
            "genero": ficha.get("genero", ""),
            "familia": ficha.get("familia", []),
            "ocasiones": ficha.get("ocasiones", []),
            "notas": ficha.get("notas"),
            "precios": precios,
            "mlDisponibles": iv.get("mlRestantes", 0) if n in inv else 0,
            "frascoCompleto": {"precio": completo, "unidades": st.get("unidades", 0)} if completo else None,
            "ranking": (ranking.index(n) + 1) if n in ranking else None,
        }
        perfumes.append(p)
        if not ficha:
            faltantes.append(f"  {n}: no tiene ficha en data/fichas.json (sale sin marca ni notas)")
        else:
            falta = [k for k in ("marca", "tipo", "genero", "notas") if not p[k]]
            if falta:
                faltantes.append(f"  {n}: falta {', '.join(falta)}")

    perfumes.sort(key=lambda p: p["nombre"].lower())
    ids = {p["nombreExcel"]: p["id"] for p in perfumes}
    for s in sets:
        s["perfumes"] = [ids[p["nombreExcel"]] for p in s["perfumes"] if p["nombreExcel"] in ids]

    SALIDA.mkdir(parents=True, exist_ok=True)
    (SALIDA / "perfumes.json").write_text(json.dumps(perfumes, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (SALIDA / "discovery-sets.json").write_text(
        json.dumps(sets, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(f"{len(perfumes)} perfumes y {len(sets)} discovery sets guardados en {SALIDA}")
    if faltantes:
        print("Revisa estas fichas en data/fichas.json:")
        print("\n".join(faltantes))


if __name__ == "__main__":
    main()
