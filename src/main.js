import '@fontsource-variable/fraunces/opsz.css';
import '@fontsource-variable/fraunces/opsz-italic.css';
import '@fontsource-variable/instrument-sans/index.css';
import { cargarDatos, alCambiar } from './store.js';
import { activarTarjetas, refrescarFavoritos } from './tarjeta.js';
import { iniciarCatalogo, pintar, filtrarPorOcasion, verEnFrascos, filtroFavoritosActivo, cambiarModo } from './catalogo.js';
import { iniciarCarrito, abrirCarrito, cerrarCarrito } from './carrito.js';
import { iniciarModal, abrirVista, cerrarVista, vistaAbierta } from './modal.js';
import { barraMensajes, textosFijos, portada, ocasiones, frascosDestacados, comparador, iniciarSets, sets } from './secciones.js';

const rejilla = document.getElementById('rejilla');

function esqueleto() {
  rejilla.innerHTML = Array.from(
    { length: 6 },
    () => `<div class="tarjeta tarjeta-cargando" aria-hidden="true"><div class="visual"></div><div class="tarjeta-cuerpo"><span></span><span></span><span></span></div></div>`,
  ).join('');
}

async function cargar() {
  const [perfumes, discovery] = await Promise.all(
    ['data/perfumes.json', 'data/discovery-sets.json'].map((u) =>
      fetch(u, { cache: 'no-cache' }).then((r) => {
        if (!r.ok) throw new Error(u);
        return r.json();
      }),
    ),
  );
  cargarDatos(perfumes, discovery);
}

async function iniciar() {
  textosFijos();
  barraMensajes();
  esqueleto();
  iniciarModal();

  activarTarjetas({
    abrirVista,
    abrirCarrito: (op) => {
      if (vistaAbierta()) cerrarVista();
      abrirCarrito(op);
    },
    verFrasco: (id) => {
      if (vistaAbierta()) cerrarVista();
      verEnFrascos(id);
    },
  });

  try {
    await cargar();
  } catch {
    rejilla.setAttribute('aria-busy', 'false');
    rejilla.innerHTML = `<div class="vacio-catalogo"><p class="vacio-titulo">No pude cargar el catálogo.</p><p>Revisa tu conexión y vuelve a intentar.</p><button class="btn btn-linea" onclick="location.reload()">Reintentar</button></div>`;
    return;
  }

  portada();
  ocasiones(filtrarPorOcasion);
  frascosDestacados(() => {
    cambiarModo('frasco');
    document.getElementById('catalogo').scrollIntoView({ behavior: 'smooth' });
  });
  iniciarCatalogo();
  comparador();
  iniciarSets();
  iniciarCarrito();

  // Cerrar el carrito si se navega a una sección desde dentro de él.
  document.getElementById('carrito').addEventListener('click', (e) => {
    if (e.target.closest('a[href^="#"]')) cerrarCarrito();
  });

  alCambiar((motivo) => {
    if (motivo === 'favorito') {
      refrescarFavoritos();
      if (filtroFavoritosActivo()) pintar();
    } else {
      sets();
    }
  });
}

iniciar();
