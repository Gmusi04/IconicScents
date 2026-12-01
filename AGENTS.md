# Iconic Scents — notas para agentes

Tienda estática hecha con Vite + HTML/CSS/JS sin framework.

- Datos: `public/data/perfumes.json` y `public/data/discovery-sets.json`, generados con
  `scripts/excel_a_json.py` desde el Excel del negocio. El script respeta marca/tipo/género editados a mano.
- Configuración (WhatsApp, recargo premium, tiempo bajo pedido): `src/config.js`.
- Fotos: `public/img/<nombre-del-perfume>.jpg`; se detectan solas (plugin en `vite.config.js`).
- Reglas de contenido: no inventar notas, reseñas ni cifras; nunca decir "clon", "inspirado en" o
  "alternativa a"; textos en español de México, sin guiones largos.
