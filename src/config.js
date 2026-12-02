// Todo lo que vas a querer cambiar sin buscar en el código vive aquí.

export const NEGOCIO = {
  nombre: 'Iconic Scents',
  ciudad: 'Mérida, Yucatán',
  // Número con código de país (52) y sin espacios ni signos.
  whatsapp: '529997664077',
  whatsappVisible: '999 766 4077',
  instagram: 'iconic._scents',
};

// Recargo por frasco premium (atomizador de aluminio) en decants que no lo
// traen incluido. Se suma por cada decant, sin importar el tamaño.
export const PREMIUM_EXTRA = 20;

// Tipos de perfume que ya incluyen el frasco premium en su precio.
export const PREMIUM_INCLUIDO_EN = ['diseñador'];

// Tamaños de decant que vendes, en ml.
export const TAMANOS = [5, 10, 30];

// Tamaños que solo van en frasco de vidrio (sin opción premium de aluminio).
export const ML_SOLO_VIDRIO = [30];

// Perfumes que salen en la fila de fotos de la portada (por su id en perfumes.json).
export const PORTADA_PERFUMES = [
  'lattafa-khamrah',
  'rasasi-hawas-ice',
  'ysl-libre-edp',
  'valentino-born-in-roma-intense',
  'afnan-9pm',
  'lattafa-yara',
];

// Ocasiones: cada perfume trae las suyas en data/fichas.json ("ocasiones").
export const OCASIONES = [
  { id: 'diario', nombre: 'Día a día y oficina', texto: 'Para llevar de diario sin cansar a nadie.' },
  { id: 'calor', nombre: 'Calor y vacaciones', texto: 'Frescos, para el clima de Mérida y la playa.' },
  { id: 'citas', nombre: 'Citas', texto: 'Para cuando quieres que se acerquen.' },
  { id: 'noche', nombre: 'Noche y fiesta', texto: 'Más dulces e intensos, para salir.' },
  { id: 'eventos', nombre: 'Eventos especiales', texto: 'Bodas, graduaciones y ocasiones formales.' },
];

// Estilos que aparecen como filtro en el catálogo (salen de la "familia" de cada ficha).
export const ESTILOS_FILTRO = ['fresco', 'dulce', 'afrutado', 'amaderado', 'especiado', 'floral', 'acuático', 'cítrico', 'aromático'];

// ml que lleva cada perfume dentro de un discovery set.
export const ML_POR_PERFUME_EN_SET = 5;

// Cuánto tardas en conseguir un frasco completo bajo pedido.
export const TIEMPO_BAJO_PEDIDO = 'entre 1 semana y 1 semana y media';

// Formas de pago (se acuerdan por WhatsApp).
export const FORMAS_DE_PAGO = ['transferencia', 'efectivo', 'tarjeta con terminal'];

// Envío gratis dentro de Mérida a partir de este total, en pesos.
export const ENVIO_GRATIS_DESDE = 500;

export const MENSAJES_BARRA = [
  'Envío gratis en Mérida desde $500',
  'Enviamos a toda la República',
  'Pagas por transferencia, en efectivo o con terminal',
  'Decants de 5, 10 y 30 ml rellenados a mano',
];
