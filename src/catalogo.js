// Catálogo: búsqueda en vivo, filtros combinables, orden y rejilla.
import {
  estado,
  precioDesde,
  tieneDecants,
  tieneFrasco,
  disponibleEnCatalogo,
} from './store.js';
import { tarjeta, pintarPrecios } from './tarjeta.js';
import { slug, esc, dinero, sinMovimiento, bloquearScroll, mayuscula, TIPO_ETIQUETA, GENERO_ETIQUETA } from './util.js';
import { ESTILOS_FILTRO, OCASIONES } from './config.js';

const f = {
  modo: 'decant',
  q: '',
  tipos: new Set(),
  generos: new Set(),
  estilos: new Set(),
  disponibles: false,
  favoritos: false,
  min: null,
  max: null,
  orden: 'relevancia',
  ocasiones: new Set(),
};

const $ = (s) => document.querySelector(s);
const escritorio = window.matchMedia('(min-width: 960px)');
let pintadoInicial = true;

const precioDe = (p) => (f.modo === 'frasco' ? p.frascoCompleto?.precio : precioDesde(p));

function enModo(p) {
  return f.modo === 'frasco' ? tieneFrasco(p) : tieneDecants(p);
}

function coincide(p, ignorar) {
  if (!enModo(p)) return false;
  if (f.q) {
    const notas = p.notas ? [...p.notas.salida, ...p.notas.corazon, ...p.notas.fondo].join(' ') : '';
    const texto = slug(`${p.nombre} ${p.marca} ${p.nombreExcel} ${(p.familia ?? []).join(' ')} ${notas}`).replace(/-/g, ' ');
    const palabras = slug(f.q).split('-').filter(Boolean);
    if (!palabras.every((w) => texto.includes(w))) return false;
  }
  if (ignorar !== 'tipo' && f.tipos.size && !f.tipos.has(p.tipo)) return false;
  if (ignorar !== 'genero' && f.generos.size && !f.generos.has(p.genero)) return false;
  if (ignorar !== 'estilo' && f.estilos.size && !(p.familia ?? []).some((x) => f.estilos.has(x))) return false;
  if (ignorar !== 'disponibles' && f.disponibles && !disponibleEnCatalogo(p, f.modo)) return false;
  if (ignorar !== 'favoritos' && f.favoritos && !estado.favoritos.has(p.id)) return false;
  const precio = precioDe(p);
  if (f.min != null && precio < f.min) return false;
  if (f.max != null && precio > f.max) return false;
  if (ignorar !== 'ocasion' && f.ocasiones.size && !(p.ocasiones ?? []).some((o) => f.ocasiones.has(o))) return false;
  return true;
}

function ordenar(lista) {
  const porNombre = (a, b) => a.nombre.localeCompare(b.nombre, 'es');
  const disp = (p) => (disponibleEnCatalogo(p, f.modo) ? 0 : 1);
  const r = [...lista];
  if (f.orden === 'nombre') r.sort(porNombre);
  else if (f.orden === 'precio-asc') r.sort((a, b) => precioDe(a) - precioDe(b) || porNombre(a, b));
  else if (f.orden === 'precio-desc') r.sort((a, b) => precioDe(b) - precioDe(a) || porNombre(a, b));
  else {
    // Recomendados: primero lo disponible, luego lo que más se vende.
    r.sort(
      (a, b) =>
        disp(a) - disp(b) ||
        (f.modo === 'frasco' ? (b.frascoCompleto.unidades > 0) - (a.frascoCompleto.unidades > 0) : 0) ||
        (a.ranking ?? 999) - (b.ranking ?? 999) ||
        porNombre(a, b),
    );
  }
  return r;
}

function contar() {
  const cuenta = (fn, ignorar) => estado.perfumes.filter((p) => coincide(p, ignorar) && fn(p)).length;
  const poner = (k, n) => {
    const el = document.querySelector(`[data-cuenta="${k}"]`);
    if (el) el.textContent = `(${n})`;
  };
  for (const t of ['diseñador', 'árabe', 'nicho']) poner(t, cuenta((p) => p.tipo === t, 'tipo'));
  for (const g of ['hombre', 'mujer', 'unisex']) poner(g, cuenta((p) => p.genero === g, 'genero'));
  for (const o of OCASIONES) poner(`ocasion-${o.id}`, cuenta((p) => (p.ocasiones ?? []).includes(o.id), 'ocasion'));
  for (const e of ESTILOS_FILTRO) poner(`estilo-${e}`, cuenta((p) => (p.familia ?? []).includes(e), 'estilo'));
  poner('disponibles', cuenta((p) => disponibleEnCatalogo(p, f.modo), 'disponibles'));
  poner('favoritos', cuenta((p) => estado.favoritos.has(p.id), 'favoritos'));
}

function chips() {
  const c = [];
  const chip = (texto, accion) =>
    `<button type="button" class="chip" data-quitar="${accion}" aria-label="Quitar filtro: ${esc(texto)}">${esc(texto)} <span aria-hidden="true">×</span></button>`;
  f.ocasiones.forEach((o) => c.push(chip(OCASIONES.find((x) => x.id === o)?.nombre ?? o, `ocasion:${o}`)));
  f.tipos.forEach((t) => c.push(chip(TIPO_ETIQUETA[t], `tipo:${t}`)));
  f.generos.forEach((g) => c.push(chip(GENERO_ETIQUETA[g], `genero:${g}`)));
  f.estilos.forEach((e) => c.push(chip(mayuscula(e), `estilo:${e}`)));
  if (f.disponibles) c.push(chip('Solo disponibles', 'disponibles'));
  if (f.favoritos) c.push(chip('Mis favoritos', 'favoritos'));
  if (f.min != null) c.push(chip(`Desde ${dinero(f.min)}`, 'min'));
  if (f.max != null) c.push(chip(`Hasta ${dinero(f.max)}`, 'max'));
  if (c.length > 1) c.push(`<button type="button" class="chip chip-limpiar" data-quitar="todo">Quitar todo</button>`);
  $('#chips-activos').innerHTML = c.join('');
  const activos = f.tipos.size + f.generos.size + f.estilos.size + f.ocasiones.size + f.disponibles + f.favoritos + (f.min != null) + (f.max != null);
  const cont = $('#filtros-activos');
  cont.hidden = !activos;
  cont.textContent = activos;
}

function vacio() {
  const sugerencia = f.favoritos && !estado.favoritos.size
    ? 'Todavía no guardas favoritos. Toca el corazón de un perfume para tenerlo a la mano.'
    : 'Prueba con otra palabra o quita algún filtro.';
  return `<div class="vacio-catalogo">
    <p class="vacio-titulo">No encontré nada con eso.</p>
    <p>${sugerencia}</p>
    <button type="button" class="btn btn-linea" data-quitar="todo">Ver todo el catálogo</button>
  </div>`;
}

// Una nota editorial que rompe la rejilla de vez en cuando.
function notaEditorial() {
  return f.modo === 'frasco'
    ? `<aside class="nota-rejilla"><p class="nota-rejilla-titulo">¿No está el que buscas?</p><p>Si tiene precio de frasco completo te lo conseguimos bajo pedido. Y si no aparece aquí, pregúntanos por WhatsApp.</p></aside>`
    : `<aside class="nota-rejilla"><p class="nota-rejilla-titulo">¿Primera vez con un perfume?</p><p>Empieza con 5 ml. Si te enamora, el de 30 ml te sale más barato por mililitro.</p><a class="btn-texto" href="#t-comparador">Comparar tamaños</a></aside>`;
}

export function pintar() {
  const lista = ordenar(estado.perfumes.filter((p) => coincide(p)));
  const rejilla = $('#rejilla');
  const html = lista.map((p) => tarjeta(p, f.modo));
  if (lista.length > 6 && !f.q) html.splice(5, 0, notaEditorial());

  const aplicar = () => {
    rejilla.innerHTML = lista.length ? html.join('') : vacio();
    rejilla.setAttribute('aria-busy', 'false');
    pintarPrecios(rejilla);
    if (!sinMovimiento() && !document.startViewTransition) {
      rejilla.querySelectorAll('.tarjeta').forEach((el, i) => {
        el.style.animationDelay = `${Math.min(i, 8) * 30}ms`;
        el.classList.add('aparece');
      });
    }
  };

  if (!pintadoInicial && document.startViewTransition && !sinMovimiento()) document.startViewTransition(aplicar);
  else aplicar();
  pintadoInicial = false;

  const n = lista.length;
  $('#resultados').textContent = `${n} ${n === 1 ? 'perfume' : 'perfumes'}`;
  contar();
  chips();
}

/* ---------- Formulario de filtros ---------- */
function leerFormulario() {
  const form = $('#filtros');
  const d = new FormData(form);
  f.orden = d.get('orden');
  f.disponibles = d.has('disponibles');
  f.favoritos = d.has('favoritos');
  f.tipos = new Set(d.getAll('tipo'));
  f.generos = new Set(d.getAll('genero'));
  f.estilos = new Set(d.getAll('estilo'));
  f.ocasiones = new Set(d.getAll('ocasion'));
  const num = (v) => (v === '' || v == null ? null : Math.max(0, Number(v)));
  f.min = num(d.get('min'));
  f.max = num(d.get('max'));
  if (f.min != null && f.max != null && f.min > f.max) [f.min, f.max] = [f.max, f.min];
}

function escribirFormulario() {
  const form = $('#filtros');
  form.orden.value = f.orden;
  form.disponibles.checked = f.disponibles;
  form.favoritos.checked = f.favoritos;
  form.querySelectorAll('[name="tipo"]').forEach((i) => (i.checked = f.tipos.has(i.value)));
  form.querySelectorAll('[name="genero"]').forEach((i) => (i.checked = f.generos.has(i.value)));
  form.querySelectorAll('[name="estilo"]').forEach((i) => (i.checked = f.estilos.has(i.value)));
  form.querySelectorAll('[name="ocasion"]').forEach((i) => (i.checked = f.ocasiones.has(i.value)));
  form.min.value = f.min ?? '';
  form.max.value = f.max ?? '';
}

function limpiar() {
  Object.assign(f, { q: '', tipos: new Set(), generos: new Set(), estilos: new Set(), ocasiones: new Set(), disponibles: false, favoritos: false, min: null, max: null });
  $('#buscar').value = '';
  escribirFormulario();
}

function abrirPanel(abrir) {
  const form = $('#filtros');
  if (escritorio.matches) return;
  form.classList.toggle('abierto', abrir);
  $('#abrir-filtros').setAttribute('aria-expanded', String(abrir));
  document.body.classList.toggle('con-velo', abrir);
  bloquearScroll(abrir);
  if (abrir) form.querySelector('select, input')?.focus();
  else $('#abrir-filtros').focus();
}

export function cambiarModo(modo) {
  f.modo = modo;
  document.querySelectorAll('[data-modo]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.modo === modo)));
  $('#nota-precio').textContent = modo === 'frasco' ? '(frasco completo)' : '(precio desde)';
  pintar();
}

export function filtrarPorOcasion(setId) {
  limpiar();
  f.ocasiones = new Set([setId]);
  escribirFormulario();
  cambiarModo('decant');
  document.getElementById('catalogo').scrollIntoView({ behavior: sinMovimiento() ? 'auto' : 'smooth' });
}

export function verEnFrascos(id) {
  limpiar();
  const p = estado.porId.get(id);
  f.q = p.nombre;
  $('#buscar').value = p.nombre;
  cambiarModo('frasco');
  document.getElementById('catalogo').scrollIntoView({ behavior: sinMovimiento() ? 'auto' : 'smooth' });
}

export function iniciarCatalogo() {
  const form = $('#filtros');
  $('#opciones-ocasion').innerHTML = OCASIONES.map(
    (o) =>
      `<label class="opcion"><input type="checkbox" name="ocasion" value="${o.id}" /> <span>${esc(o.nombre)}</span> <span class="cuenta" data-cuenta="ocasion-${o.id}"></span></label>`,
  ).join('');
  $('#opciones-estilo').innerHTML = ESTILOS_FILTRO.map(
    (e) =>
      `<label class="opcion"><input type="checkbox" name="estilo" value="${e}" /> <span>${mayuscula(e)}</span> <span class="cuenta" data-cuenta="estilo-${e}"></span></label>`,
  ).join('');
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.addEventListener('click', () => {
    escribirFormulario();
    abrirPanel(false);
  });
  form.before(velo);

  let espera;
  $('#buscar').addEventListener('input', (e) => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      f.q = e.target.value.trim();
      pintar();
    }, 120);
  });

  document.querySelectorAll('[data-modo]').forEach((b) => b.addEventListener('click', () => cambiarModo(b.dataset.modo)));

  // En escritorio se aplica al momento; en celular, con el botón Aplicar.
  form.addEventListener('change', () => {
    if (escritorio.matches) {
      leerFormulario();
      pintar();
    }
  });
  form.addEventListener('input', (e) => {
    if (escritorio.matches && e.target.type === 'number') {
      clearTimeout(espera);
      espera = setTimeout(() => {
        leerFormulario();
        pintar();
      }, 300);
    }
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    leerFormulario();
    pintar();
    abrirPanel(false);
  });
  $('#limpiar-filtros').addEventListener('click', () => {
    limpiar();
    pintar();
    if (!escritorio.matches) abrirPanel(false);
  });
  $('#abrir-filtros').addEventListener('click', () => {
    escribirFormulario();
    abrirPanel(true);
  });
  $('#cerrar-filtros').addEventListener('click', () => {
    escribirFormulario();
    abrirPanel(false);
  });
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && form.classList.contains('abierto')) {
      escribirFormulario();
      abrirPanel(false);
    }
  });
  document.addEventListener('click', (e) => {
    const q = e.target.closest('[data-quitar]');
    if (!q) return;
    const [k, v] = q.dataset.quitar.split(':');
    if (k === 'todo') limpiar();
    else if (k === 'tipo') f.tipos.delete(v);
    else if (k === 'genero') f.generos.delete(v);
    else if (k === 'estilo') f.estilos.delete(v);
    else if (k === 'ocasion') f.ocasiones.delete(v);
    else f[k] = k === 'min' || k === 'max' ? null : false;
    escribirFormulario();
    pintar();
  });
  escritorio.addEventListener('change', () => {
    form.classList.remove('abierto');
    if (document.body.classList.contains('con-velo')) {
      document.body.classList.remove('con-velo');
      bloquearScroll(false);
    }
  });

  pintar();
}

export const filtroFavoritosActivo = () => f.favoritos;
