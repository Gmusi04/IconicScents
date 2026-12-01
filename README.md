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

Eso reescribe `public/data/perfumes.json` y `public/data/discovery-sets.json` con los precios de "Lista de Precios", los ml de "Inventario", las unidades selladas de "Frascos Completos - Stock" y los sets de "Discovery Sets". Lo que hayas corregido a mano (marca, tipo, género) se respeta. Necesitas Python 3 con `openpyxl` (`pip install openpyxl`).

**B. A mano.** Abre `public/data/perfumes.json` y cambia los números de cada perfume (los comentarios de este ejemplo son solo para explicarte; en el archivo no van):

```json
{
  "id": "lattafa-khamrah",
  "nombreExcel": "Lattafa Khamrah",
  "nombre": "Khamrah",
  "marca": "Lattafa",
  "tipo": "árabe",              // diseñador, árabe o nicho
  "genero": "",                 // hombre, mujer o vacío
  "precios": { "5": 90, "10": 160, "30": 400 },
  "mlDisponibles": 50,          // ml que te quedan para decants
  "frascoCompleto": { "precio": 900, "unidades": 0 },  // null si no lo vendes completo
  "ranking": 1                  // orden en "Los que más se llevan"
}
```

- Si `mlDisponibles` no alcanza para un tamaño, ese tamaño sale como "Agotado".
- `unidades` mayor a 0 muestra "Disponible, en stock"; con 0 se puede pedir "Bajo pedido".

## Agregar un perfume nuevo

Agrégalo al Excel y corre `npm run datos`, o copia un bloque en `perfumes.json` y cámbiale los datos (el `id` debe ser único, en minúsculas y con guiones). Para su foto, pon un archivo en `public/img/` con su nombre, por ejemplo `public/img/lattafa-khamrah.jpg` (también acepta `Lattafa Khamrah.jpg`, `.png` o `.webp`). Si no hay foto, se muestra una tarjeta con el nombre y la marca.

## Cambiar el número de WhatsApp y otros ajustes

Todo está en `src/config.js`:

- `whatsapp`: número con 52 y sin espacios (`529997664077`).
- `PREMIUM_EXTRA`: lo que cuesta el frasco premium en árabes y nicho (hoy $20).
- `TIEMPO_BAJO_PEDIDO`: cuánto tardas en conseguir un frasco bajo pedido (está pendiente).
- `MENSAJES_BARRA`: los avisos que rotan arriba.

## Publicarla gratis

**Netlify (lo más fácil):** entra a netlify.com, "Add new site" → "Import from GitHub", escoge este repositorio y dale Deploy. El archivo `netlify.toml` ya le dice cómo construirla. Cada vez que subas cambios se actualiza sola.

**GitHub Pages:** en el repositorio ve a Settings → Pages → Source y elige "GitHub Actions". El flujo `.github/workflows/pages.yml` publica la tienda cada vez que subes cambios a `main`.

Cuando tengas tu dirección final, cambia `og:image` en `index.html` por la dirección completa (por ejemplo `https://tu-sitio.netlify.app/og.jpg`) para que la vista previa se vea al compartir el link.
