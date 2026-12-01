// Tarjeta de perfume y su "configurador" (tamaño + frasco + precio + botones).
// El mismo configurador se usa en la tarjeta y en la vista rápida.
import { PREMIUM_EXTRA, TAMANOS } from './config.js';
import {
  estado,
  precioDecant,
  precioDesde,
  tipoFrasco,
  tamanoEnInventario,
  hayDecantDisponible,
  tieneDecants,
  tieneFrasco,
  unidadesStock,
  agregarDecant,
  agregarFrasco,
  alternarFavorito,
} from './store.js';
import { dinero, esc, fotoDe, ponerPrecio, aviso, volarAlCarrito, mayuscula, TIPO_ETIQUETA, GENERO_ETIQUETA } from './util.js';

// Selección de cada perfume (tamaño y frasco), compartida entre tarjeta y modal.
const selecciones = new Map();
export function seleccion(p) {
  if (!selecciones.has(p.id)) {
    const primero = TAMANOS.find((ml) => tamanoEnInventario(p, ml)) ?? TAMANOS.find((ml) => p.precios[ml]);
    selecciones.set(p.id, { ml: primero, premium: false, cantidad: 1 });
  }
  return selecciones.get(p.id);
}

const corazon = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/></svg>`;

export function visual(p, { grande = false } = {}) {
  const foto = fotoDe(p);
  if (foto) {
    return `<div class="visual con-foto"><img src="${foto}" alt="${esc(p.marca)} ${esc(p.nombre)}" loading="lazy" decoding="async" width="720" height="630"></div>`;
  }
  return `<div class="visual placa placa-${esc(p.tipo ? p.tipo.normalize('NFD').replace(/[̀-ͯ]/g, '') : 'otro')}${grande ? ' placa-grande' : ''}" role="img" aria-label="${esc(p.marca)} ${esc(p.nombre)}">
    <span class="placa-marca">${esc(p.marca || 'Iconic Scents')}</span>
    <span class="placa-nombre">${esc(p.nombre)}</span>
    <span class="placa-pie" aria-hidden="true"></span>
  </div>`;
}

function etiquetas(p) {
  return [TIPO_ETIQUETA[p.tipo], GENERO_ETIQUETA[p.genero]].filter(Boolean).map(esc).join(' · ');
}

export function botonFavorito(p) {
  const fav = estado.favoritos.has(p.id);
  return `<button type="button" class="btn-fav" data-fav="${p.id}" aria-pressed="${fav}" aria-label="${fav ? 'Quitar de favoritos' : 'Guardar en favoritos'}: ${esc(p.nombre)}">${corazon}</button>`;
}

/* ---------- Configurador de decant ---------- */
function frascoHTML(p, sel) {
  const tipo = tipoFrasco(p, sel.ml);
  if (tipo === 'vidrio') {
    return `<p class="frasco-incluido frasco-vidrio">El de ${sel.ml} ml va en frasco de vidrio</p>`;
  }
  if (tipo === 'premium-incluido') {
    return `<p class="frasco-incluido"><span aria-hidden="true">✦</span> Frasco premium incluido</p>`;
  }
  return `<div class="frasco-opciones" role="radiogroup" aria-label="Frasco">
    <button type="button" role="radio" data-premium="0" aria-checked="${!sel.premium}">Normal</button>
    <button type="button" role="radio" data-premium="1" aria-checked="${sel.premium}">Premium <small>+${dinero(PREMIUM_EXTRA)}</small></button>
  </div>`;
}

export const familiaTexto = (p) => (p.familia ?? []).map(mayuscula).join(' · ');

export function configDecant(p, { contexto = 'tarjeta' } = {}) {
  if (!tieneDecants(p)) return '';
  const sel = seleccion(p);
  const disponible = hayDecantDisponible(p);
  const tamanos = TAMANOS.filter((ml) => p.precios[ml])
    .map((ml) => {
      const hay = tamanoEnInventario(p, ml);
      return `<button type="button" role="radio" class="tamano" data-ml="${ml}" aria-checked="${sel.ml === ml}" ${hay ? '' : 'disabled'}
        aria-label="${hay ? `${ml} ml, ${dinero(p.precios[ml])}` : `Agotado en ${ml} ml`}">
        <span class="tamano-ml">${ml} ml</span>
        <span class="tamano-precio">${hay ? dinero(p.precios[ml]) : 'Agotado'}</span>
      </button>`;
    })
    .join('');

  const frasco = `<div class="frasco-zona" data-frasco-zona="${tipoFrasco(p, sel.ml)}">${frascoHTML(p, sel)}</div>`;

  if (!disponible) {
    return `<div class="config config-agotado" data-config="${p.id}">
      <p class="agotado-nota">Se nos acabó para decants.</p>
      ${tieneFrasco(p) ? `<button type="button" class="btn-texto" data-ver-frasco="${p.id}">Pídelo en frasco completo</button>` : ''}
    </div>`;
  }

  return `<div class="config" data-config="${p.id}" data-contexto="${contexto}">
    <div class="tamanos" role="radiogroup" aria-label="Tamaño del decant">${tamanos}</div>
    ${frasco}
    <div class="config-pie">
      <output class="precio" aria-live="polite" aria-label="Precio"></output>
      <div class="config-botones">
        <button type="button" class="btn btn-verde btn-agregar" data-agregar-decant>Agregar</button>
        <button type="button" class="btn-texto btn-rapida" data-compra-rapida>Compra rápida</button>
      </div>
    </div>
  </div>`;
}

/* ---------- Configurador de frasco completo ---------- */
export function estadoFrasco(p) {
  const n = unidadesStock(p);
  return n > 0
    ? `<span class="sello sello-stock">Disponible, en stock</span>`
    : `<span class="sello sello-pedido">Bajo pedido</span>`;
}

export function configFrasco(p) {
  if (!tieneFrasco(p)) return '';
  const sel = seleccion(p);
  const n = unidadesStock(p);
  return `<div class="config config-frasco" data-config-frasco="${p.id}">
    <p class="frasco-nota">${n > 0 ? `${n === 1 ? 'Nos queda 1 sellado' : `Nos quedan ${n} sellados`}. Si pides más, el resto va bajo pedido.` : 'Lo conseguimos cuando nos lo pidas. El precio es de referencia y te lo confirmamos por WhatsApp.'}</p>
    <div class="config-pie">
      <p class="precio precio-fijo">${dinero(p.frascoCompleto.precio)}</p>
      <div class="cantidad" role="group" aria-label="Cantidad">
        <button type="button" data-cant="-1" aria-label="Uno menos">−</button>
        <output data-cant-valor>${sel.cantidad}</output>
        <button type="button" data-cant="1" aria-label="Uno más">+</button>
      </div>
      <button type="button" class="btn btn-verde btn-agregar" data-agregar-frasco>Agregar</button>
    </div>
  </div>`;
}

/* ---------- Tarjeta completa ---------- */
export function tarjeta(p, modo = 'decant') {
  const desde = precioDesde(p);
  const linea =
    modo === 'frasco'
      ? estadoFrasco(p)
      : `<p class="desde">Desde <strong>${dinero(desde)}</strong> en ${Math.min(...Object.keys(p.precios).map(Number))} ml</p>`;
  return `<article class="tarjeta" data-id="${p.id}" style="view-transition-name: t-${p.id}">
    <div class="tarjeta-visual">
      <button type="button" class="ver-rapido" data-vista="${p.id}" aria-label="Vista rápida de ${esc(p.nombre)}">${visual(p)}</button>
      ${botonFavorito(p)}
    </div>
    <div class="tarjeta-cuerpo">
      <p class="tarjeta-marca">${esc(p.marca)}${p.marca && etiquetas(p) ? ' <span aria-hidden="true">/</span> ' : ''}<span class="tarjeta-tipo">${etiquetas(p)}</span></p>
      <h3 class="tarjeta-nombre"><button type="button" data-vista="${p.id}">${esc(p.nombre)}</button></h3>
      ${p.familia?.length ? `<p class="tarjeta-familia">${esc(familiaTexto(p))}</p>` : ''}
      ${linea}
      ${modo === 'frasco' ? configFrasco(p) : configDecant(p)}
    </div>
  </article>`;
}

/* ---------- Comportamiento (delegado en todo el documento) ---------- */
export function refrescarConfigs(id) {
  const p = estado.porId.get(id);
  const sel = seleccion(p);
  document.querySelectorAll(`[data-config="${id}"]`).forEach((c) => {
    c.querySelectorAll('[data-ml]').forEach((b) => b.setAttribute('aria-checked', String(+b.dataset.ml === sel.ml)));
    const zona = c.querySelector('[data-frasco-zona]');
    if (zona && zona.dataset.frascoZona !== tipoFrasco(p, sel.ml)) {
      zona.dataset.frascoZona = tipoFrasco(p, sel.ml);
      zona.innerHTML = frascoHTML(p, sel);
    }
    c.querySelectorAll('[data-premium]').forEach((b) =>
      b.setAttribute('aria-checked', String((b.dataset.premium === '1') === sel.premium)),
    );
    const precio = c.querySelector('.precio');
    if (precio) ponerPrecio(precio, precioDecant(p, sel.ml, sel.premium));
  });
  document.querySelectorAll(`[data-config-frasco="${id}"] [data-cant-valor]`).forEach((o) => (o.textContent = sel.cantidad));
}

export function refrescarFavoritos() {
  document.querySelectorAll('[data-fav]').forEach((b) => {
    const fav = estado.favoritos.has(b.dataset.fav);
    b.setAttribute('aria-pressed', String(fav));
    const nombre = estado.porId.get(b.dataset.fav)?.nombre ?? '';
    b.setAttribute('aria-label', `${fav ? 'Quitar de favoritos' : 'Guardar en favoritos'}: ${nombre}`);
  });
}

// Mover la selección con flechas dentro de un grupo de radios.
function flechas(e) {
  const grupo = e.target.closest('[role="radiogroup"]');
  if (!grupo || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
  const opciones = [...grupo.querySelectorAll('[role="radio"]:not([disabled])')];
  const i = opciones.indexOf(e.target);
  if (i < 0) return;
  const paso = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
  const sig = opciones[(i + paso + opciones.length) % opciones.length];
  sig.focus();
  sig.click();
  e.preventDefault();
}

export function activarTarjetas({ abrirVista, abrirCarrito, verFrasco }) {
  document.addEventListener('keydown', flechas);
  document.addEventListener('click', (e) => {
    const t = e.target;

    const fav = t.closest('[data-fav]');
    if (fav) {
      const queda = alternarFavorito(fav.dataset.fav);
      if (queda) fav.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' });
      return;
    }

    const vista = t.closest('[data-vista]');
    if (vista) return abrirVista(vista.dataset.vista);

    const vf = t.closest('[data-ver-frasco]');
    if (vf) return verFrasco(vf.dataset.verFrasco);

    const config = t.closest('[data-config]');
    if (config) {
      const p = estado.porId.get(config.dataset.config);
      const sel = seleccion(p);
      const ml = t.closest('[data-ml]');
      const prem = t.closest('[data-premium]');
      if (ml && !ml.disabled) {
        sel.ml = +ml.dataset.ml;
        refrescarConfigs(p.id);
      } else if (prem) {
        sel.premium = prem.dataset.premium === '1';
        refrescarConfigs(p.id);
      } else if (t.closest('[data-agregar-decant], [data-compra-rapida]')) {
        const boton = t.closest('button');
        const r = agregarDecant(p.id, sel.ml, sel.premium);
        if (!r.ok) return aviso(r.mensaje);
        if (t.closest('[data-compra-rapida]')) return abrirCarrito({ alFormulario: true });
        volarAlCarrito(boton);
        confirmarBoton(boton);
        aviso(`${p.nombre}, ${sel.ml} ml, va en tu pedido.`);
      }
      return;
    }

    const cf = t.closest('[data-config-frasco]');
    if (cf) {
      const p = estado.porId.get(cf.dataset.configFrasco);
      const sel = seleccion(p);
      const cant = t.closest('[data-cant]');
      if (cant) {
        sel.cantidad = Math.max(1, Math.min(20, sel.cantidad + Number(cant.dataset.cant)));
        refrescarConfigs(p.id);
      } else if (t.closest('[data-agregar-frasco]')) {
        const boton = t.closest('button');
        const r = agregarFrasco(p.id, sel.cantidad);
        if (!r.ok) return aviso(r.mensaje);
        volarAlCarrito(boton);
        confirmarBoton(boton);
        aviso(r.mensaje || `${p.nombre} en frasco completo va en tu pedido.`);
        sel.cantidad = 1;
        refrescarConfigs(p.id);
      }
    }
  });
}

function confirmarBoton(boton) {
  if (!boton) return;
  boton.dataset.texto ??= boton.textContent;
  clearTimeout(boton._t);
  boton.classList.add('listo');
  boton.textContent = 'Agregado';
  boton._t = setTimeout(() => {
    boton.classList.remove('listo');
    boton.textContent = boton.dataset.texto;
  }, 1300);
}

// Inicializa los precios de los configuradores que acaban de pintarse.
export function pintarPrecios(raiz = document) {
  raiz.querySelectorAll('[data-config]').forEach((c) => {
    const p = estado.porId.get(c.dataset.config);
    const sel = seleccion(p);
    const precio = c.querySelector('.precio');
    if (precio && !precio.dataset.valor) ponerPrecio(precio, precioDecant(p, sel.ml, sel.premium));
  });
}
