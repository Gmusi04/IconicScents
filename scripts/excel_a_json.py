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

Qué NO se pisa: si ya editaste a mano marca, tipo, genero o nombre en
perfumes.json, el script respeta lo que pusiste.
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

# Marca y tipo de cada perfume. El Excel no trae estos datos, así que salen de
# tu catálogo anterior o del propio nombre. Los que dicen None no los conozco
# con seguridad: llénalos tú en perfumes.json.
# formato: "Nombre en Excel": (marca, nombre a mostrar, tipo)
MARCAS = {
    "9am Femme": ("Afnan", "9am Femme", "árabe"),
    "Aether Extrait": ("French Avenue", "Aether Extrait", "árabe"),
    "Afnan 9am Dive": ("Afnan", "9am Dive", "árabe"),
    "Afnan 9pm": ("Afnan", "9pm", "árabe"),
    "Afnan 9pm Rebel": ("Afnan", "9pm Rebel", "árabe"),
    "Ahmed Al Maghribi Kaaf": ("Ahmed Al Maghribi", "Kaaf", "árabe"),
    "Arabiyat Prestige Marwa": ("Arabiyat Prestige", "Marwa", "árabe"),
    "Armaf Island Bliss": ("Armaf", "Island Bliss", "árabe"),
    "Bharara King": ("Bharara", "King", "árabe"),
    "Blue Artisan Teal": (None, "Blue Artisan Teal", None),
    "Bvlgari Aqva": ("Bvlgari", "Aqva", "diseñador"),
    "Chanel Chance Eau Fraiche": ("Chanel", "Chance Eau Fraîche", "diseñador"),
    "Club de Nuit Iconic": ("Armaf", "Club de Nuit Iconic", "árabe"),
    "Club de Nuit Intense": ("Armaf", "Club de Nuit Intense", "árabe"),
    "Club de Nuit Milestone": ("Armaf", "Club de Nuit Milestone", "árabe"),
    "Coach Signature": ("Coach", "Signature", "diseñador"),
    "Eter Arabian Sky": (None, "Eter Arabian Sky", None),
    "Forbidden Fruit": (None, "Forbidden Fruit", None),
    "Game of Spades King": ("Jo Milano", "Game of Spades King", "árabe"),
    "Grey Vetiver": ("Tom Ford", "Grey Vetiver", "diseñador"),
    "Hooked Pour Femme": (None, "Hooked Pour Femme", None),
    "Khadlaj Island": ("Khadlaj", "Island", "árabe"),
    "Lattafa Afeef": ("Lattafa", "Afeef", "árabe"),
    "Lattafa Art of Universe": ("Lattafa", "Art of Universe", "árabe"),
    "Lattafa Asad": ("Lattafa", "Asad", "árabe"),
    "Lattafa Asad Elixir": ("Lattafa", "Asad Elixir", "árabe"),
    "Lattafa His Confession": ("Lattafa", "His Confession", "árabe"),
    "Lattafa Jasoor": ("Lattafa", "Jasoor", "árabe"),
    "Lattafa Khamrah": ("Lattafa", "Khamrah", "árabe"),
    "Lattafa Yara": ("Lattafa", "Yara", "árabe"),
    "Lattafa Yara Tous": ("Lattafa", "Yara Tous", "árabe"),
    "Liquid Brun": ("French Avenue", "Liquid Brun", "árabe"),
    "Mancera Wave Musk": ("Mancera", "Wave Musk", "nicho"),
    "Mont Blanc Legend": ("Montblanc", "Legend", "diseñador"),
    "Nautica Voyage": ("Nautica", "Voyage", "diseñador"),
    "Nitro Green": ("Dumont", "Nitro Green", "árabe"),
    "Nitro Red": ("Dumont", "Nitro Red", "árabe"),
    "Odyssey Aqua": ("Armaf", "Odyssey Aqua", "árabe"),
    "Odyssey Mandarin Sky": ("Armaf", "Odyssey Mandarin Sky", "árabe"),
    "Odyssey Mega": ("Armaf", "Odyssey Mega", "árabe"),
    "Qaed al Fursan": ("Lattafa", "Qaed al Fursan", "árabe"),
    "Ralph’s Club": ("Ralph Lauren", "Ralph’s Club", "diseñador"),
    "Rasasi Hawas For Her": ("Rasasi", "Hawas For Her", "árabe"),
    "Rasasi Hawas For Him": ("Rasasi", "Hawas For Him", "árabe"),
    "Rasasi Hawas Ice": ("Rasasi", "Hawas Ice", "árabe"),
    "Rasasi Hawas Tropical": ("Rasasi", "Hawas Tropical", "árabe"),
    "Rayhaan Acuatica": ("Rayhaan", "Acuatica", "árabe"),
    "Rome Pour Femme": ("MP", "Rome Pour Femme", "árabe"),
    "Stallion 53": (None, "Stallion 53", None),
    "Supremacy Collectors Edition": ("Afnan", "Supremacy Collector’s Edition", "árabe"),
    "Tag Donna di Terra": ("Armaf", "Tag Donna di Terra", "árabe"),
    "Tag Him Uomo Rosso": ("Armaf", "Tag Him Uomo Rosso", "árabe"),
    "Turathi Electric": ("Afnan", "Turathi Electric", "árabe"),
    "Valentino Born in Roma Intense": ("Valentino", "Born in Roma Intense", "diseñador"),
    "Vulcan Feu": ("French Avenue", "Vulcan Feu", "árabe"),
    "YSL Libre EDP": ("Yves Saint Laurent", "Libre EDP", "diseñador"),
}

# Género solo cuando el propio nombre lo dice.
GENERO_EN_NOMBRE = [
    (r"\b(femme|for her|donna)\b", "mujer"),
    (r"\b(for him|uomo)\b", "hombre"),
]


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

    previo = {}
    ruta = SALIDA / "perfumes.json"
    if ruta.exists():
        for p in json.loads(ruta.read_text(encoding="utf-8")):
            previo[p["nombreExcel"]] = p

    genero_set = {}
    for s in sets:
        g = {"Hombre": "hombre", "Mujer": "mujer"}.get(s["para"])
        for p in s["perfumes"]:
            if g:
                genero_set.setdefault(p["nombreExcel"], g)

    nombres = list(dict.fromkeys(list(lista) + list(inv) + list(stock)))
    perfumes, faltantes = [], []
    for n in nombres:
        lp, iv, st = lista.get(n, {}), inv.get(n, {}), stock.get(n, {})
        precios = {
            "5": lp.get("5") or iv.get("5"),
            "10": lp.get("10") or iv.get("10"),
            "30": lp.get("30"),
        }
        precios = {k: v for k, v in precios.items() if v}
        completo = lp.get("completo") or st.get("precio") or iv.get("completo")

        marca, nombre, tipo = MARCAS.get(n, (None, n, None))
        genero = None
        for patron, g in GENERO_EN_NOMBRE:
            if re.search(patron, n, re.I):
                genero = g
        genero = genero or genero_set.get(n)

        viejo = previo.get(n, {})
        p = {
            "id": viejo.get("id") or slug(n),
            "nombreExcel": n,
            "nombre": viejo.get("nombre") or nombre,
            "marca": viejo.get("marca") or marca or "",
            "tipo": viejo.get("tipo") or tipo or "",
            "genero": viejo.get("genero") or genero or "",
            "precios": precios,
            "mlDisponibles": iv.get("mlRestantes", 0) if n in inv else 0,
            "frascoCompleto": {"precio": completo, "unidades": st.get("unidades", 0)} if completo else None,
            "ranking": (ranking.index(n) + 1) if n in ranking else None,
        }
        if not precios and not completo:
            continue
        perfumes.append(p)
        falta = [k for k in ("marca", "tipo", "genero") if not p[k]]
        if falta:
            faltantes.append(f"  {n}: falta {', '.join(falta)}")

    perfumes.sort(key=lambda p: p["nombre"].lower())
    ids = {p["nombreExcel"]: p["id"] for p in perfumes}
    for s in sets:
        s["perfumes"] = [ids.get(p["nombreExcel"], slug(p["nombreExcel"])) for p in s["perfumes"]]

    SALIDA.mkdir(parents=True, exist_ok=True)
    ruta.write_text(json.dumps(perfumes, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (SALIDA / "discovery-sets.json").write_text(
        json.dumps(sets, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(f"{len(perfumes)} perfumes y {len(sets)} discovery sets guardados en {SALIDA}")
    if faltantes:
        print("Datos que no vienen en el Excel (llénalos en perfumes.json si quieres):")
        print("\n".join(faltantes))


if __name__ == "__main__":
    main()
