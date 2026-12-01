import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';

// Expone la lista de fotos de public/img como `import fotos from 'virtual:fotos'`,
// así basta con soltar una foto en la carpeta para que la tienda la use.
function fotos() {
  const id = 'virtual:fotos';
  const resuelto = '\0' + id;
  const carpeta = path.resolve('public/img');
  const listar = () =>
    fs.existsSync(carpeta) ? fs.readdirSync(carpeta).filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f)) : [];
  return {
    name: 'fotos-de-perfumes',
    resolveId: (i) => (i === id ? resuelto : null),
    load: (i) => (i === resuelto ? `export default ${JSON.stringify(listar())};` : null),
    configureServer(server) {
      const recargar = (f) => {
        if (!f.startsWith(carpeta)) return;
        const m = server.moduleGraph.getModuleById(resuelto);
        if (m) server.moduleGraph.invalidateModule(m);
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.add(carpeta);
      server.watcher.on('add', recargar);
      server.watcher.on('unlink', recargar);
    },
  };
}

export default defineConfig({
  // Rutas relativas: funciona igual en Netlify que en GitHub Pages (subcarpeta).
  base: './',
  plugins: [fotos()],
});
