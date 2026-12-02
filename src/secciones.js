// Portada, ocasiones, frascos completos, comparador de tamaños y discovery sets.
import { OCASIONES, MENSAJES_BARRA, NEGOCIO, PREMIUM_EXTRA, TAMANOS, TIEMPO_BAJO_PEDIDO, FORMAS_DE_PAGO, ENVIO_GRATIS_DESDE } from './config.js';
import { estado, precioDesde, unidadesStock, hayDecantDisponible, setDisponible, agregarSet, tamanoEnInventario, tieneFrasco } from './store.js';
import { tarjeta, pintarPrecios } from './tarjeta.js';
import { enlaceWhatsApp } from './whatsapp.js';
import { dinero, esc, aviso, volarAlCarrito, sinMovimiento, ponerPrecio, fotoDe } from './util.js';

const $ = (s) => document.querySelector(s);
const pesosConDecimal = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 0, maximumFractionDigits: 1 });

/* ---------- Barra de mensajes que rotan ---------- */
export function barraMensajes() {
  const el = $('#mensaje-rotativo');
  let i = 0;
  el.textContent = MENSAJES_BARRA[0];
  if (MENSAJES_BARRA.length < 2) return;
  setInterval(() => {
    if (document.hidden) return;
    i = (i + 1) % MENSAJES_BARRA.length;
    if (sinMovimiento()) {
      el.textContent = MENSAJES_BARRA[i];
      return;
    }
    el.classList.add('cambiando');
    setTimeout(() => {
      el.textContent = MENSAJES_BARRA[i];
      el.classList.remove('cambiando');
    }, 260);
  }, 4200);
}

/* ---------- Textos que dependen de la configuración ---------- */
export function textosFijos() {
  document.querySelectorAll('[data-premium-extra]').forEach((e) => (e.textContent = dinero(PREMIUM_EXTRA)));
  document.querySelectorAll('[data-tiempo-pedido]').forEach(
    (e) =>
      (e.textContent = TIEMPO_BAJO_PEDIDO
        ? `Normalmente lo conseguimos en ${TIEMPO_BAJO_PEDIDO}, a veces antes.`
        : 'El tiempo de entrega te lo confirmamos por WhatsApp según el perfume.'),
  );
  const pagos = FORMAS_DE_PAGO.length > 1 ? `${FORMAS_DE_PAGO.slice(0, -1).join(', ')} o ${FORMAS_DE_PAGO.at(-1)}` : FORMAS_DE_PAGO[0];
  document.querySelectorAll('[data-formas-pago]').forEach((e) => (e.textContent = pagos));
  document.querySelectorAll('[data-envio-gratis]').forEach((e) => (e.textContent = dinero(ENVIO_GRATIS_DESDE)));
  document.querySelectorAll('[data-whatsapp-visible]').forEach((e) => (e.textContent = NEGOCIO.whatsappVisible));
  document.querySelectorAll('[data-whatsapp-directo]').forEach((a) => {
    a.href = enlaceWhatsApp('Hola, tengo una duda sobre los perfumes.');
    a.target = '_blank';
    a.rel = 'noopener';
  });
  document.querySelectorAll('[data-instagram-visible]').forEach((e) => (e.textContent = `@${NEGOCIO.instagram}`));
  document.querySelectorAll('[data-instagram]').forEach((a) => (a.href = `https://www.instagram.com/${NEGOCIO.instagram}/`));
}

/* ---------- Ficha de la portada ---------- */
export function portada() {
  const conDecant = estado.perfumes.filter(hayDecantDisponible);
  $('#dato-perfumes').textContent = estado.perfumes.length;
  $('#dato-desde').textContent = dinero(Math.min(...conDecant.map(precioDesde)));
  $('#dato-sets').textContent = estado.sets.length;
  const sellados = estado.perfumes.filter((p) => unidadesStock(p) > 0);
  $('#lista-sellados').innerHTML = sellados.length
    ? sellados
        .map(
          (p) =>
            `<li><button type="button" data-vista="${p.id}"><span>${esc(p.nombre)}</span><span class="sellado-precio">${dinero(p.frascoCompleto.precio)}</span></button></li>`,
        )
        .join('')
    : '<li class="sin-sellados">Ahorita todo es bajo pedido.</li>';
}

/* ---------- Ocasiones (salen de los discovery sets) ---------- */
export const nombreCorto = (s) => s.nombre.replace(/\s+(Hombre|Mujer)$/, '');

export function ocasiones(alElegir) {
  const cont = $('#ocasiones');
  cont.innerHTML = OCASIONES.map((o, i) => {
    const n = estado.perfumes.filter((p) => (p.ocasiones ?? []).includes(o.id)).length;
    return `<button type="button" class="ocasion ocasion-${i % 4}" data-ocasion="${o.id}">
        <span class="ocasion-nombre">${esc(o.nombre)}</span>
        <span class="ocasion-extra">${esc(o.texto)}</span>
        <span class="ocasion-cuenta">${n} perfumes <span aria-hidden="true">→</span></span>
      </button>`;
  }).join('');
  cont.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ocasion]');
    if (b) alElegir(b.dataset.ocasion);
  });
}

/* ---------- Frascos completos destacados ---------- */
export function frascosDestacados(alVerTodos) {
  const todos = estado.perfumes.filter(tieneFrasco);
  const enStock = todos
    .filter((p) => unidadesStock(p) > 0)
    .sort((a, b) => (a.ranking ?? 999) - (b.ranking ?? 999) || a.nombre.localeCompare(b.nombre, 'es'));
  $('#total-frascos').textContent = todos.length;
  $('#frascos-stock').textContent = `${enStock.length} ${enStock.length === 1 ? 'frasco sellado' : 'frascos sellados'}`;
  $('#fila-frascos').innerHTML = enStock
    .map((p) => {
      const foto = fotoDe(p);
      return `<li><button type="button" class="frasco-mini" data-vista="${p.id}" aria-label="${esc(p.nombre)}, ${dinero(p.frascoCompleto.precio)}">
        <span class="frasco-mini-foto">${foto ? `<img src="${foto}" alt="" loading="lazy" decoding="async">` : `<span class="frasco-mini-placa">${esc(p.nombre)}</span>`}</span>
        <span class="frasco-mini-nombre">${esc(p.nombre)}</span>
        <span class="frasco-mini-precio">${dinero(p.frascoCompleto.precio)}</span>
      </button></li>`;
    })
    .join('');
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-ver-todos-frascos]')) alVerTodos();
  });
}

/* ---------- Comparador de tamaños ---------- */
function botellaSVG(ml) {
  // Las tres comparten ancho; la altura del líquido es proporcional a los ml.
  const alto = { 5: 70, 10: 104, 30: 190 }[ml] ?? 100;
  const y = 210 - alto;
  return `<svg viewBox="0 0 80 240" class="botella-svg" aria-hidden="true">
    <rect x="31" y="${y - 30}" width="18" height="14" rx="2" class="tapa"/>
    <rect x="35" y="${y - 16}" width="10" height="10" class="cuello"/>
    <rect x="14" y="${y - 6}" width="52" height="${alto + 6}" rx="9" class="vidrio"/>
    <clipPath id="clip-${ml}"><rect x="14" y="${y - 6}" width="52" height="${alto + 6}" rx="9"/></clipPath>
    <rect x="14" y="${y - 6}" width="52" height="${alto + 6}" class="liquido" clip-path="url(#clip-${ml})" style="--alto:${alto + 6}px"/>
    <line x1="22" y1="${y + 6}" x2="22" y2="${y + alto - 10}" class="brillo"/>
  </svg>`;
}

export function comparador() {
  const select = $('#comparador-perfume');
  const opciones = estado.perfumes.filter((p) => TAMANOS.every((ml) => p.precios[ml]));
  const inicial = [...opciones].sort((a, b) => (a.ranking ?? 999) - (b.ranking ?? 999))[0];
  select.innerHTML = opciones
    .map((p) => `<option value="${p.id}" ${p === inicial ? 'selected' : ''}>${esc(p.nombre)}${p.marca ? ` · ${esc(p.marca)}` : ''}</option>`)
    .join('');

  const cont = $('#botellas');
  cont.innerHTML = TAMANOS.map(
    (ml) => `<figure class="botella" data-botella="${ml}">
      ${botellaSVG(ml)}
      <figcaption>
        <span class="botella-ml">${ml} ml</span>
        <span class="botella-veces">${ml === 5 ? 'la medida para probar' : `${ml / 5} veces un 5 ml`}</span>
        <output class="botella-precio"></output>
        <span class="botella-porml"></span>
      </figcaption>
    </figure>`,
  ).join('');

  const pintarComparador = () => {
    const p = estado.porId.get(select.value);
    if (!p) return;
    TAMANOS.forEach((ml) => {
      const fig = cont.querySelector(`[data-botella="${ml}"]`);
      ponerPrecio(fig.querySelector('.botella-precio'), p.precios[ml]);
      fig.querySelector('.botella-porml').textContent = `${pesosConDecimal.format(p.precios[ml] / ml)} por ml`;
      fig.classList.toggle('botella-agotada', !tamanoEnInventario(p, ml));
    });
  };
  select.addEventListener('change', pintarComparador);
  pintarComparador();

  // Las botellas se llenan cuando aparecen en pantalla.
  if ('IntersectionObserver' in window && !sinMovimiento()) {
    const io = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((e) => e.isIntersecting)) {
          cont.classList.add('llenas');
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(cont);
  } else cont.classList.add('llenas');
}

/* ---------- Discovery sets ---------- */
let setsPara = '';

// Collage con las fotos de los perfumes del set.
function collage(perfumes) {
  const fotos = perfumes.map((p) => ({ p, foto: fotoDe(p) }));
  return `<div class="set-collage set-collage-${Math.min(fotos.length, 5)}" aria-hidden="true">${fotos
    .map(({ p, foto }) =>
      foto
        ? `<img src="${foto}" alt="" loading="lazy" decoding="async">`
        : `<span class="set-collage-placa">${esc(p.nombre)}</span>`,
    )
    .join('')}</div>`;
}

export function sets() {
  const cont = $('#sets-lista');
  cont.innerHTML = estado.sets
    .filter((s) => !setsPara || s.para === setsPara)
    .map((s) => {
      const hay = setDisponible(s);
      const ahorro = (s.precioSeparado ?? 0) - s.precio;
      const perfumes = s.perfumes.map((id) => estado.porId.get(id)).filter(Boolean);
      const para = s.para === 'Hombre' ? 'Para él' : s.para === 'Mujer' ? 'Para ella' : s.para;
      return `<article class="set${hay ? '' : ' set-agotado'}" id="set-${s.id}">
        ${collage(perfumes)}
        <div class="set-cuerpo">
          <p class="set-para">${esc(para)} · ${perfumes.length} perfumes de 5 ml</p>
          <h3 class="set-nombre">${esc(nombreCorto(s))}</h3>
          <ul class="set-perfumes">${perfumes
            .map((p) => `<li><button type="button" data-vista="${p.id}">${esc(p.nombre)}</button></li>`)
            .join('')}</ul>
          <div class="set-pie">
            <p class="set-precio">${dinero(s.precio)}${ahorro > 0 ? ` <s>${dinero(s.precioSeparado)}</s>` : ''}</p>
            ${ahorro > 0 ? `<span class="sello sello-ahorro">Ahorras ${dinero(ahorro)}</span>` : ''}
          </div>
          ${hay
            ? `<button type="button" class="btn btn-verde btn-set" data-agregar-set="${s.id}">Agregar set</button>`
            : `<button type="button" class="btn btn-set" disabled>Agotado por ahora</button>`}
        </div>
      </article>`;
    })
    .join('');
}

export function iniciarSets() {
  document.querySelectorAll('[data-sets-para]').forEach((b) =>
    b.addEventListener('click', () => {
      setsPara = b.dataset.setsPara;
      document.querySelectorAll('[data-sets-para]').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
      sets();
    }),
  );
  $('#sets-lista').addEventListener('click', (e) => {
    const b = e.target.closest('[data-agregar-set]');
    if (!b) return;
    const s = estado.setsPorId.get(b.dataset.agregarSet);
    const r = agregarSet(s.id);
    if (!r.ok) return aviso(r.mensaje);
    volarAlCarrito(b);
    aviso(`Discovery Set ${s.nombre} va en tu pedido.`);
  });
  sets();
}
