# Iconic Scents · tienda web

Tienda de decants y frascos completos en Mérida. El cliente arma su pedido y lo manda por WhatsApp; no hay pago en línea.

Hecha con Vite y JavaScript simple, sin frameworks. Todo es estático, así que se publica gratis en Netlify o GitHub Pages.

## Probarla en tu compu

```bash
npm install
npm run dev
```

Abre http://localhost:5173.

## Cambiar precios o stock

Tienes dos caminos:

**A. Desde tu Excel (recomendado).** Actualiza `Negocio_Decants.xlsx` como siempre y corre:

```bash
npm run datos -- ruta/a/Negocio_Decants.xlsx
```

Eso reescribe `public/data/perfumes.json` y `public/data/discovery-sets.json` con los precios de "Lista de Precios", los ml de "Inventario", las unidades selladas de "Frascos Completos - Stock" y los sets de "Discovery Sets". La marca, el género y las notas salen de `data/fichas.json`. De tu Excel nunca se publican compras, deudas, pendientes, clientes ni consignación; de la hoja Ventas solo se usa el orden de lo más vendido. Necesitas Python 3 con `openpyxl` (`pip install openpyxl`).

**B. A mano (cambio rápido).** Abre `public/data/perfumes.json` y cambia los números. Ojo: la próxima vez que corras el script con el Excel, se reemplaza con lo del Excel. Los comentarios de este ejemplo son solo para explicarte; en el archivo no van:

```json
{
  "id": "lattafa-khamrah",
  "nombreExcel": "Lattafa Khamrah",
  "nombre": "Khamrah",
  "marca": "Lattafa",
  "tipo": "árabe",              // viene de data/fichas.json
  "genero": "unisex",           // viene de data/fichas.json
  "precios": { "5": 90, "10": 160, "30": 400 },
  "mlDisponibles": 50,          // ml que te quedan para decants
  "frascoCompleto": { "precio": 900, "unidades": 0 },  // null si no lo vendes completo
  "ranking": 1                  // orden en "Los que más se llevan"
}
```

- Si `mlDisponibles` no alcanza para un tamaño, ese tamaño sale como "Agotado".
- `unidades` mayor a 0 muestra "Disponible, en stock"; con 0 se puede pedir "Bajo pedido".

## Marca, género, estilo y notas

El Excel no trae estos datos, así que viven aparte en `data/fichas.json`, una ficha por perfume con el mismo nombre que en el Excel:

```json
"Lattafa Khamrah": {
  "id": "lattafa-khamrah",
  "nombre": "Khamrah",
  "marca": "Lattafa",
  "tipo": "árabe",
  "genero": "unisex",
  "familia": ["ámbar", "especiado", "dulce"],
  "ocasiones": ["noche", "citas", "eventos"],
  "notas": {
    "salida": ["canela", "nuez moscada", "bergamota"],
    "corazon": ["dátiles", "praliné", "nardo"],
    "fondo": ["vainilla", "haba tonka", "maderas ambaradas", "mirra", "benjuí"]
  }
}
```

- `genero`: `hombre`, `mujer` o `unisex`.
- `ocasiones`: en qué atajos de "¿Para cuándo lo quieres?" sale el perfume. Valores: `diario` (día a día y oficina), `calor` (calor y vacaciones), `citas`, `noche` (noche y fiesta) y `eventos` (eventos especiales). Los nombres y textos de cada ocasión están en `src/config.js` (`OCASIONES`).
- Las notas salen de Parfumo y de tiendas que coinciden entre sí. Si no estás seguro de un perfume, deja `"notas": null` y la página no muestra esa parte.
- Para que un perfume NO salga en la página aunque esté en tu Excel, su ficha lleva `"ocultar": true` (así está el Grey Vetiver).

Después de editar fichas corre otra vez `npm run datos -- ruta/al/Excel.xlsx`.

## Agregar un perfume nuevo

Agrégalo al Excel, agrégale su ficha en `data/fichas.json` y corre `npm run datos`. Para su foto, pon un archivo en `public/img/` con su nombre, por ejemplo `public/img/lattafa-khamrah.jpg` (también acepta `Lattafa Khamrah.jpg`, `.png` o `.webp`). Si no hay foto, se muestra una tarjeta con el nombre y la marca.

## Cambiar el número de WhatsApp y otros ajustes

Todo está en `src/config.js`:

- `whatsapp`: número con 52 y sin espacios (`529997664077`).
- `PREMIUM_EXTRA`: lo que cuesta el frasco premium en árabes y nicho (hoy $20).
- `ML_SOLO_VIDRIO`: tamaños que solo van en frasco de vidrio (hoy el de 30 ml).
- `TIEMPO_BAJO_PEDIDO`: cuánto tardas en conseguir un frasco bajo pedido (está pendiente).
- `MENSAJES_BARRA`: los avisos que rotan arriba.

## Publicarla gratis

**Netlify (lo más fácil):** entra a netlify.com, "Add new site" → "Import from GitHub", escoge este repositorio y dale Deploy. El archivo `netlify.toml` ya le dice cómo construirla. Cada vez que subas cambios se actualiza sola.

**GitHub Pages:** en el repositorio ve a Settings → Pages → Source y elige "GitHub Actions". El flujo `.github/workflows/pages.yml` publica la tienda cada vez que subes cambios a `main`.

Cuando tengas tu dirección final, cambia `og:image` en `index.html` por la dirección completa (por ejemplo `https://tu-sitio.netlify.app/og.jpg`) para que la vista previa se vea al compartir el link.
