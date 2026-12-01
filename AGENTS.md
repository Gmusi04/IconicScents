# Iconic Scents — notas para agentes

Tienda estática hecha con Vite + HTML/CSS/JS sin framework.

- Datos: `public/data/perfumes.json` y `public/data/discovery-sets.json`, generados con
  `scripts/excel_a_json.py` desde el Excel del negocio (precios, ml, stock, sets) más `data/fichas.json`
  (marca, tipo, género, familia, notas; `"ocultar": true` lo saca de la página).
- Nunca publicar datos personales del Excel: compras, deudas, pendientes, clientes, consignación.
- El decant de 30 ml va solo en frasco de vidrio (`ML_SOLO_VIDRIO`), sin opción premium.
- Configuración (WhatsApp, recargo premium, tiempo bajo pedido): `src/config.js`.
- Fotos: `public/img/<nombre-del-perfume>.jpg`; se detectan solas (plugin en `vite.config.js`).
- Reglas de contenido: no inventar notas, reseñas ni cifras; nunca decir "clon", "inspirado en" o
  "alternativa a"; textos en español de México, sin guiones largos.
