import fotos from 'virtual:fotos';

const fmt = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });
export const dinero = (n) => fmt.format(n);

export const slug = (t) =>
  String(t)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

export const sinMovimiento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Fotos en public/img: se encuentran por nombre de archivo, por ejemplo
// "lattafa-khamrah.jpg" o "Lattafa Khamrah.jpg".
const mapaFotos = new Map(fotos.map(([f, v]) => [slug(f.replace(/\.[a-z0-9]+$/i, '')), `${encodeURIComponent(f)}?v=${v}`]));
export function fotoDe(p) {
  const opciones = [p.id, slug(p.nombreExcel), slug(`${p.marca} ${p.nombre}`), slug(p.nombre)];
  for (const o of opciones) if (mapaFotos.has(o)) return `img/${mapaFotos.get(o)}`;
  return null;
}

export const TIPO_ETIQUETA = { 'diseñador': 'Diseñador', 'árabe': 'Árabe', nicho: 'Nicho' };
export const GENERO_ETIQUETA = { hombre: 'Para él', mujer: 'Para ella', unisex: 'Unisex' };

export const mayuscula = (t) => (t ? t[0].toUpperCase() + t.slice(1) : '');

/* ---------- Avisos (toast) ---------- */
let zonaAvisos;
export function aviso(texto) {
  if (!texto) return;
  zonaAvisos ??= document.getElementById('avisos');
  // Los diálogos abiertos tapan todo lo demás, así que el aviso va dentro.
  const dialogo = [...document.querySelectorAll('dialog[open]')].pop();
  const padre = dialogo ?? document.body;
  if (zonaAvisos.parentElement !== padre) padre.append(zonaAvisos);
  while (zonaAvisos.children.length > 1) zonaAvisos.firstElementChild.remove();
  const el = document.createElement('div');
  el.className = 'aviso';
  el.textContent = texto;
  zonaAvisos.append(el);
  setTimeout(() => {
    el.classList.add('saliendo');
    el.addEventListener('animationend', () => el.remove(), { once: true });
    if (sinMovimiento()) el.remove();
  }, 3800);
}

/* ---------- Precio que cambia con una transición corta ---------- */
export function ponerPrecio(el, valor) {
  const texto = valor == null ? '—' : dinero(valor);
  const previo = el.dataset.valor;
  if (previo === String(valor)) return;
  el.dataset.valor = String(valor);
  if (previo === undefined || sinMovimiento()) {
    el.innerHTML = `<span>${texto}</span>`;
    return;
  }
  const sube = Number(valor) > Number(previo);
  const viejo = el.querySelector('span:last-child');
  const nuevo = document.createElement('span');
  nuevo.textContent = texto;
  nuevo.className = sube ? 'entra-arriba' : 'entra-abajo';
  if (viejo) {
    viejo.className = sube ? 'sale-arriba' : 'sale-abajo';
    viejo.addEventListener('animationend', () => viejo.remove(), { once: true });
  }
  el.append(nuevo);
}

/* ---------- La gotita que vuela al carrito ---------- */
export function volarAlCarrito(origen) {
  const destinos = [...document.querySelectorAll('[data-destino-carrito]')].filter(
    (d) => d.getClientRects().length && getComputedStyle(d).visibility !== 'hidden',
  );
  const destino = destinos.find((d) => {
    const r = d.getBoundingClientRect();
    return r.top >= 0 && r.bottom <= innerHeight;
  });
  const rebotar = () => {
    destinos.forEach((d) => {
      d.classList.remove('recibe');
      void d.offsetWidth;
      d.classList.add('recibe');
    });
  };
  if (!origen || !destino || sinMovimiento()) return rebotar();
  const a = origen.getBoundingClientRect();
  const b = destino.getBoundingClientRect();
  const gota = document.createElement('div');
  gota.className = 'gota';
  gota.style.left = `${a.left + a.width / 2 - 7}px`;
  gota.style.top = `${a.top + a.height / 2 - 7}px`;
  document.body.append(gota);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const anim = gota.animate(
    [
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 70}px) scale(.9)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(.4)`, opacity: 0.6 },
    ],
    { duration: 560, easing: 'cubic-bezier(.3,.0,.2,1)' },
  );
  anim.onfinish = () => {
    gota.remove();
    rebotar();
  };
}

/* ---------- Bloqueo de scroll y foco para paneles ---------- */
let bloqueos = 0;
export function bloquearScroll(si) {
  bloqueos = Math.max(0, bloqueos + (si ? 1 : -1));
  document.documentElement.classList.toggle('sin-scroll', bloqueos > 0);
}

export function atraparFoco(contenedor, e) {
  if (e.key !== 'Tab') return;
  const f = [...contenedor.querySelectorAll('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])')].filter(
    (x) => x.getClientRects().length,
  );
  if (!f.length) return;
  const [primero, ultimo] = [f[0], f[f.length - 1]];
  if (e.shiftKey && document.activeElement === primero) {
    ultimo.focus();
    e.preventDefault();
  } else if (!e.shiftKey && document.activeElement === ultimo) {
    primero.focus();
    e.preventDefault();
  }
}
