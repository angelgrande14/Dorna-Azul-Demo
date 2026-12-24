const K = {
  navy: '#0b2a4a', mar: '#2a7fb8', cielo: '#cfe5f0', acero: '#dbe4ea', gris: '#8fa3b3', blanco: '#ffffff',
  arena: '#f3e4c3', carton: '#dcb67f', cartonOscuro: '#b98f58', madera: '#a9793f', piel: '#f0c39b',
  rojo: '#c63d31', verde: '#1f7d53', amarillo: '#f2b233', pantalon: '#4a657f',
};
const TR = `stroke="${K.navy}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
const en = (x, y, s, dentro, giro = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${s})">${dentro}</g>`;

function miniQr(x, y, lado) {
  const u = lado / 7;
  const celdas = [[0, 0, 3], [4, 0, 3], [0, 4, 3], [4, 4, 1], [6, 4, 1], [5, 5, 1], [4, 6, 1], [6, 6, 1], [3, 3, 1]];
  return celdas.map(([cx, cy, n]) =>
    `<rect x="${x + cx * u}" y="${y + cy * u}" width="${n * u}" height="${n * u}" fill="${K.navy}"/>` +
    (n === 3 ? `<rect x="${x + (cx + 1) * u}" y="${y + (cy + 1) * u}" width="${u}" height="${u}" fill="#fff"/>` : '')).join('');
}

function persona(x, y, { ropa = K.mar, izq = [-27, -50], der = [27, -50], animo = 'bien', s = 0.8 } = {}) {
  const brazo = ([hx, hy], lado) => {
    const d = `M${17 * lado} -82Q${(17 * lado + hx) / 2 + 9 * lado} ${(hy - 82) / 2 + 12} ${hx} ${hy}`;
    return `<path d="${d}" fill="none" stroke="${K.navy}" stroke-width="14" stroke-linecap="round"/>
      <path d="${d}" fill="none" stroke="${ropa}" stroke-width="9" stroke-linecap="round"/>
      <circle cx="${hx}" cy="${hy}" r="6" fill="${K.piel}" ${TR}/>`;
  };
  const boca = { bien: 'M-6 -103q6 7 12 0', mal: 'M-6 -99q6 -7 12 0', neutro: 'M-5 -101h10' }[animo];
  return en(x, y, s, `
    <path d="M-9 -44V-8M9 -44V-8" stroke="${K.navy}" stroke-width="15" stroke-linecap="round"/>
    <path d="M-9 -44V-8M9 -44V-8" stroke="${K.pantalon}" stroke-width="10" stroke-linecap="round"/>
    <path d="M-18 0v-11h15v11zM3 0v-11h15v11z" fill="#fff" ${TR}/>
    <path d="M-20 -38V-80q0 -13 13 -13h14q13 0 13 13v42z" fill="${ropa}" ${TR}/>
    <path d="M-12 -38v-34h24v34z" fill="#fff" ${TR}/>
    ${brazo(izq, -1)}${brazo(der, 1)}
    <circle cx="0" cy="-109" r="16" fill="${K.piel}" ${TR}/>
    <path d="M-17 -112a17 17 0 0 1 34 0z" fill="#fff" ${TR}/>
    <circle cx="-6" cy="-107" r="2" fill="${K.navy}"/><circle cx="6" cy="-107" r="2" fill="${K.navy}"/>
    <path d="${boca}" fill="none" ${TR}/>
    ${animo === 'mal' ? `<path d="M24 -128q7 10 0 14q-7 -4 0 -14z" fill="${K.mar}"/>` : ''}`);
}

const papel = (x, y, s = 1, giro = 0, cabecera = K.mar) => en(x, y, s, `
  <path d="M-16 -22h24l8 8v36h-32z" fill="#fff" ${TR}/><path d="M8 -22v8h8" fill="none" ${TR}/>
  <path d="M-10 -14h12" stroke="${cabecera}" stroke-width="4"/>
  <path d="M-10 -5h20M-10 2h20M-10 9h20M-10 16h12" stroke="${K.gris}" stroke-width="2"/>`, giro);

const camion = (x, y, s = 1) => en(x, y, s, `
  <rect x="-88" y="-90" width="108" height="74" rx="4" fill="#fff" ${TR}/>
  <path d="M-87 -62h106M-87 -50h106M-87 -38h106" stroke="${K.mar}" stroke-width="5"/>
  <path d="M20 -66h32q8 0 12 8l14 24q2 4 2 8v10h-60z" fill="${K.amarillo}" ${TR}/>
  <path d="M31 -56h19q4 0 6 4l9 17h-34z" fill="${K.cielo}" ${TR}/>
  <circle cx="-58" cy="-13" r="14" fill="${K.navy}"/><circle cx="-58" cy="-13" r="5" fill="${K.acero}"/>
  <circle cx="50" cy="-13" r="14" fill="${K.navy}"/><circle cx="50" cy="-13" r="5" fill="${K.acero}"/>`);

function palet(x, y, s = 1, { filas = 2, qr = false } = {}) {
  let cajas = '';
  for (let f = 0; f < filas; f++) {
    for (let c = 0; c < 3; c++) {
      const cx = -42 + c * 28, cy = -36 - f * 24;
      cajas += `<rect x="${cx}" y="${cy}" width="28" height="24" fill="${K.carton}" ${TR}/>
        <path d="M${cx + 10} ${cy + 1}v7h8v-7z" fill="${K.cartonOscuro}"/>`;
    }
  }
  return en(x, y, s, `${cajas}
    <path d="M-46 -12h92v5h-92zM-42 -7h12v7h-12zM-6 -7h12v7h-12zM30 -7h12v7h-12z" fill="${K.madera}" ${TR}/>
    ${qr ? `<rect x="-16" y="-54" width="32" height="32" rx="3" fill="#fff" ${TR}/>${miniQr(-11, -49, 22)}` : ''}`);
}

function estanteria(x, y, s = 1, { qr = false } = {}) {
  const caja = (cx, cy, w, h, color) => `<rect x="${cx}" y="${cy - h}" width="${w}" height="${h}" fill="${color}" ${TR}/>` +
    (qr ? `<rect x="${cx + w / 2 - 7}" y="${cy - h / 2 - 7}" width="14" height="14" fill="#fff"/>${miniQr(cx + w / 2 - 5, cy - h / 2 - 5, 10)}` : '');
  return en(x, y, s, `
    ${caja(-42, -8, 26, 24, K.carton)}${caja(-13, -8, 28, 27, K.carton)}${caja(18, -8, 24, 20, K.cielo)}
    ${caja(-40, -46, 32, 25, K.cielo)}${caja(-4, -46, 24, 20, K.carton)}
    ${caja(-42, -84, 24, 20, K.carton)}${caja(-12, -84, 26, 25, K.carton)}${caja(18, -84, 22, 18, K.cielo)}
    <path d="M-50 -8h100M-50 -46h100M-50 -84h100" stroke="${K.navy}" stroke-width="6"/>
    <path d="M-50 0v-116M50 0v-116" stroke="${K.navy}" stroke-width="6" stroke-linecap="round"/>`);
}

const ordenador = (x, y, s = 1) => en(x, y, s, `
  <path d="M-9 -10h18l5 10h-28z" fill="${K.gris}" ${TR}/>
  <rect x="-46" y="-70" width="92" height="60" rx="5" fill="${K.navy}"/><rect x="-40" y="-64" width="80" height="48" fill="#fff"/>
  <rect x="-40" y="-64" width="80" height="10" fill="${K.verde}"/>
  <path d="M-40 -44h80M-40 -35h80M-40 -26h80M-20 -54v38M0 -54v38M20 -54v38" stroke="#b9cbd6" stroke-width="1.8"/>`);

const mesa = (x, y, ancho) => `<path d="M${x - ancho / 2} ${y - 30}h${ancho}M${x - ancho / 2 + 8} ${y - 28}v28M${x + ancho / 2 - 8} ${y - 28}v28"
  stroke="${K.madera}" stroke-width="7" stroke-linecap="round"/>`;

function movil(x, y, s = 1, pantalla = 'ok', giro = 0) {
  const fila = (cy, color, trazo) => `<circle cx="-8" cy="${cy}" r="3.6" fill="${color}"/><path d="M-1 ${cy}h${trazo}" stroke="${K.gris}" stroke-width="3"/>`;
  const dentro = {
    ok: `<circle cx="0" cy="-32" r="10" fill="${K.verde}"/><path d="M-5 -32l4 4 6-8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
    qr: miniQr(-10, -43, 20),
    form: `<path d="M-10 -48h20M-10 -38h20M-10 -28h13" stroke="${K.gris}" stroke-width="4"/><rect x="-10" y="-20" width="20" height="8" rx="2" fill="${K.verde}"/>`,
    aviso: `<path d="M0 -46l12 21h-24z" fill="${K.amarillo}" stroke="${K.navy}" stroke-width="2" stroke-linejoin="round"/><path d="M0 -39v6M0 -29v.5" stroke="${K.navy}" stroke-width="3" stroke-linecap="round"/>`,
    lista: fila(-46, K.verde, 11) + fila(-36, K.verde, 8) + fila(-26, K.rojo, 11) + fila(-16, K.verde, 7),
  }[pantalla];
  return en(x, y, s, `<rect x="-18" y="-64" width="36" height="64" rx="6" fill="${K.navy}"/>
    <rect x="-14" y="-57" width="28" height="50" rx="2" fill="#fff"/>${dentro}`, giro);
}

const lata = (x, y, s = 1, color = K.rojo) => en(x, y, s, `
  <path d="M-20 -20v14q0 7 20 7t20 -7v-14" fill="${color}" ${TR}/>
  <path d="M-19 -11q0 6 19 6t19 -6" fill="none" stroke="#fff" stroke-width="3"/>
  <ellipse cx="0" cy="-20" rx="20" ry="7" fill="${K.acero}" ${TR}/><ellipse cx="0" cy="-20" rx="6" ry="2" fill="none" stroke="${K.navy}" stroke-width="1.6"/>`);

const bascula = (x, y, s, texto, color) => en(x, y, s, `
  <path d="M34 -24v-34" stroke="${K.navy}" stroke-width="6"/>
  <rect x="6" y="-86" width="62" height="29" rx="5" fill="${K.navy}"/>
  <text x="37" y="-65" fill="${color}" font-size="19" font-weight="700" text-anchor="middle">${texto}</text>
  ${lata(-8, -26, 0.95)}
  <rect x="-44" y="-25" width="88" height="8" rx="3" fill="${K.gris}" ${TR}/>
  <path d="M-38 -17h76l6 17h-88z" fill="${K.acero}" ${TR}/>`);

const cinta = (x, y, s = 1) => en(x, y, s, `
  <path d="M-64 -20v20M64 -20v20" stroke="${K.navy}" stroke-width="7" stroke-linecap="round"/>
  ${lata(-54, -36, 0.95)}${lata(-6, -36, 0.95, K.mar)}${lata(42, -36, 0.95)}
  <rect x="-82" y="-35" width="164" height="17" rx="8" fill="${K.gris}" ${TR}/>
  ${[-66, -22, 22, 66].map((c) => `<circle cx="${c}" cy="-26.500" r="4" fill="${K.navy}"/>`).join('')}`);

const cajaPescado = (x, y, s = 1) => en(x, y, s, `
  ${[[-16, -34, -14], [14, -36, 10], [0, -30, -4]].map(([a, b, r]) => en(a, b, 1,
    `<path d="M-24 0q14 -15 34 -3l12 -9v24l-12 -9q-20 12 -34 -3z" fill="#a9c3d3" ${TR}/><circle cx="-14" cy="-2" r="1.800" fill="${K.navy}"/>`, r)).join('')}
  <path d="M-44 -28h88l-6 28h-76z" fill="${K.mar}" ${TR}/><path d="M-26 -14h14M-6 -14h14M14 -14h12" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`);

const termometro = (x, y, s = 1) => en(x, y, s, `
  <path d="M-5 -44a5 5 0 0 1 10 0v26a11 11 0 1 1 -10 0z" fill="#fff" ${TR}/>
  <circle cx="0" cy="-9" r="6" fill="${K.rojo}"/><path d="M0 -11v-20" stroke="${K.rojo}" stroke-width="4"/>`);

const bocadillo = (x, y, lineas, ancho = 84) => en(x, y, 1, `
  <path d="M${-ancho / 2} -24h${ancho}q8 0 8 8v30q0 8 -8 8h${-ancho + 26}l-15 13 3 -13h-14q-8 0 -8 -8v-30q0 -8 8 -8z" fill="#fff" ${TR}/>
  ${lineas.map((l, i) => `<text x="0" y="${(lineas.length === 1 ? 5 : -4) + i * 18}" font-size="16" font-weight="700" fill="${K.navy}" text-anchor="middle">${l}</text>`).join('')}`);

const calendario = (x, y, arriba, abajo, color) => en(x, y, 1, `
  <rect x="-30" y="-30" width="60" height="58" rx="6" fill="#fff" ${TR}/><path d="M-30 -14v-10q0 -6 6 -6h48q6 0 6 6v10z" fill="${color}" ${TR}/>
  <path d="M-15 -36v11M15 -36v11" ${TR}/>
  <text x="0" y="8" font-size="22" font-weight="800" fill="${K.navy}" text-anchor="middle">${arriba}</text>
  <text x="0" y="22" font-size="13" font-weight="700" fill="${K.navy}" text-anchor="middle">${abajo}</text>`);

const haz = (x1, y1, x2, y2, abre) =>
  `<path d="M${x1} ${y1}L${x2} ${y2 - abre}V${y2 + abre}z" fill="${K.rojo}" opacity=".22"/><path d="M${x1} ${y1}L${x2} ${y2}" stroke="${K.rojo}" stroke-width="2.500"/>`;

const boya = (x, y, color, signo) => en(x, y, 0.95, `
  <path d="M-32 9q8 -6 16 0t16 0 16 0 16 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
  <path d="M-12 0L-6 -28h12L12 0z" fill="${color}" ${TR}/><path d="M-8.500 -12h17" stroke="#fff" stroke-width="5"/>
  <path d="M-19 0h38q-3 10 -12 10h-14q-9 0 -12 -10z" fill="${color}" ${TR}/>
  <circle cx="0" cy="-40" r="13" fill="#fff" ${TR}/>
  <text x="0" y="-33.500" font-size="19" font-weight="800" text-anchor="middle" fill="${color}">${signo}</text>`);

const dorna = (x, y, s = 1) => en(x, y, s, `
  <path d="M0 0V-86" stroke="${K.madera}" stroke-width="5" stroke-linecap="round"/>
  <path d="M3 -84q46 26 40 72l-40 4z" fill="#fff" ${TR}/><path d="M9 -62q24 6 32 22M6 -36q24 0 37 8" fill="none" stroke="${K.mar}" stroke-width="4"/>
  <path d="M-52 -8q6 30 30 30h46q26 0 36 -36q-24 10 -58 10t-54 -4z" fill="${K.mar}" ${TR}/>
  <path d="M-49 2q22 5 54 5t50 -9" fill="none" stroke="#fff" stroke-width="4"/>`);

const ESCENAS = {
  hoy: [
    { titulo: 'Pedido', texto: ['Por teléfono o correo, sin', 'saber bien cuánto queda'], supuesto: true,
      dibujo: persona(-42, 40, { der: [20, -98], animo: 'neutro' }) + en(-24, -38, 0.9, `<path d="M-2 -12q9 9 0 22" fill="none" stroke="${K.navy}" stroke-width="7" stroke-linecap="round"/>`) + bocadillo(44, -40, ['¿Cuánto', 'nos queda?'], 92) + papel(48, 26, 0.8, 8) },
    { titulo: 'Recepción', texto: ['El albarán llega en papel y', 'se revisa a mano'],
      dibujo: camion(-30, 38, 0.86) + persona(72, 42, { der: [8, -58], izq: [-12, -58], animo: 'neutro', ropa: K.verde }) + papel(70, -6, 0.75, -6) },
    { titulo: 'Control', texto: ['Temperatura y caducidad se', 'apuntan en una hoja'], supuesto: true,
      dibujo: cajaPescado(-54, 40, 0.95) + persona(26, 42, { izq: [-34, -66], animo: 'neutro' }) + termometro(-6, 0, 0.75) + papel(80, 10, 0.95, 6) },
    { titulo: 'Almacenaje', texto: ['Se apunta en una hoja y', 'luego se copia a Excel'],
      dibujo: estanteria(-62, 42, 0.82) + persona(18, 44, { der: [26, -62], animo: 'mal', ropa: K.verde }) + papel(43, -10, 0.7, 8) + ordenador(84, 40, 0.72) + `<path d="M58 -30q22 -14 28 8m-8 -6l8 7 7 -9" fill="none" stroke="${K.rojo}" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>` },
    { titulo: 'Producción', texto: ['Consumos y mermas van', 'en otro papel más'], supuesto: true,
      dibujo: persona(-4, 26, { izq: [-32, -44], der: [34, -44], animo: 'neutro', s: 0.82 }) + cinta(-6, 44, 0.98) + papel(84, -14, 0.85, 10, K.rojo) },
    { titulo: 'Pesaje', texto: ['Se pesan latas y la media', 'se calcula a mano'],
      dibujo: bascula(-46, 42, 0.95, '112 g', '#ffd77a') + persona(56, 44, { izq: [-22, -62], der: [12, -60], animo: 'neutro', ropa: K.verde }) + papel(48, -6, 0.7, -5) },
    { titulo: 'Expedición', texto: ['Se prepara el palet y se', 'escribe otro albarán'], supuesto: true,
      dibujo: palet(-76, 42, 0.8) + camion(48, 38, 0.8) + persona(-14, 46, { der: [24, -64], animo: 'neutro', s: 0.76 }) + papel(8, -10, 0.65, 8) },
    { titulo: 'Recuento', texto: ['Toda la plantilla, un día', 'entero, contando a mano'],
      dibujo: [[-88, 22, K.verde], [-44, 14, K.mar], [2, 22, K.verde]].map(([a, b, c]) => persona(a, b, { animo: 'mal', ropa: c, s: 0.72 })).join('') +
        [[-66, 48, K.mar], [-20, 50, K.verde], [28, 48, K.mar]].map(([a, b, c]) => persona(a, b, { animo: 'mal', ropa: c, s: 0.74, der: [12, -58], izq: [-12, -58] }) + papel(a, b - 40, 0.55)).join('') +
        calendario(84, -22, '1 día', 'al mes', K.rojo) + palet(86, 48, 0.6, { filas: 1 }) },
    { titulo: 'Cuadre', texto: ['Se compara con Excel y se', 'busca dónde está el fallo'], supuesto: true,
      dibujo: persona(52, 30, { izq: [-26, -64], der: [15, -92], animo: 'mal' }) + mesa(-8, 48, 170) + ordenador(-20, 16, 0.85) + papel(-78, 0, 0.75, -8) + papel(-74, -10, 0.75, 6, K.rojo) + bocadillo(-14, -72, ['¿Y esto?'], 74) },
  ],
  app: [
    { titulo: 'Pedido', texto: ['Marcas lo que falta y sale', 'el pedido ya preparado'],
      dibujo: movil(-52, 42, 1.65, 'aviso') + persona(40, 42, { der: [30, -84] }) + lata(92, 42, 0.9) },
    { titulo: 'Recepción', texto: ['Formulario corto y ya queda', 'apuntado, sin copiar nada'],
      dibujo: camion(-30, 38, 0.86) + persona(70, 42, { izq: [-22, -68], ropa: K.verde }) + movil(46, 2, 0.7, 'form', -6) },
    { titulo: 'Control', texto: ['Temperatura y caducidad', 'en el móvil, y sale el QR'],
      dibujo: palet(-56, 42, 1.02, { qr: true }) + persona(30, 44, { der: [30, -70] }) + movil(58, 4, 0.8, 'ok', 6) + termometro(96, 40, 0.8) },
    { titulo: 'Almacenaje', texto: ['Se escanea el palet y la', 'estantería. Nada más'],
      dibujo: estanteria(-58, 42, 0.86, { qr: true }) + haz(30, -18, -46, -22, 13) + persona(62, 44, { izq: [-32, -72], ropa: K.verde }) + movil(34, 0, 0.7, 'qr', -8) },
    { titulo: 'Producción', texto: ['Se escanea lo que se gasta', 'y nace el lote nuevo'],
      dibujo: cinta(-34, 44, 0.86) + persona(68, 44, { izq: [-28, -66] }) + movil(42, 6, 0.78, 'ok', -6) },
    { titulo: 'Pesaje', texto: ['Si el peso se sale del', 'margen, avisa al momento'],
      dibujo: bascula(-52, 42, 0.95, '109 g', '#ff9d8f') + persona(76, 44, { izq: [-30, -70], ropa: K.verde }) + movil(46, 10, 0.98, 'aviso', -4) },
    { titulo: 'Expedición', texto: ['Se escanean los palets y el', 'albarán se genera solo'],
      dibujo: palet(-76, 42, 0.8, { qr: true }) + camion(50, 38, 0.8) + persona(-14, 46, { der: [24, -66], s: 0.76 }) + movil(6, 4, 0.66, 'ok', 6) },
    { titulo: 'Recuento', texto: ['Una persona, una zona al', 'día y la planta no para'],
      dibujo: estanteria(-60, 42, 0.86, { qr: true }) + persona(26, 44, { izq: [-28, -72] }) + movil(0, 4, 0.72, 'qr', -8) + calendario(86, -8, '30', 'min/día', K.verde) },
    { titulo: 'Cuadre', texto: ['Solo se revisa lo que', 'no coincide'],
      dibujo: movil(-44, 42, 1.65, 'lista') + persona(48, 42, { izq: [-30, -78], ropa: K.verde }) },
  ],
};

const RESUMEN = {
  hoy: { cifra: '1.440 h', texto: ['al año solo recontando', '15 personas × 8 h × 12', '(supuesto nuestro)'], color: K.rojo },
  app: { cifra: '230 h', texto: ['al año recontando', '30 min al día + 1 general', '(supuesto nuestro)'], color: K.verde },
};

function mapaProceso(tipo, vertical = false) {
  const color = tipo === 'hoy' ? K.rojo : K.verde;
  const puesto = (i) => {
    if (vertical) return [210, 135 + i * 325];
    return i < 5 ? [160 + i * 320, 130] : [1440 - (i - 5) * 320, 535];
  };
  const ancho = vertical ? 420 : 1600, alto = vertical ? 325 * 9 + 230 : 745;

  const tramo = (i) => {
    const [x1, y1] = puesto(i), [x2, y2] = puesto(i + 1);
    if (vertical) return `M${x1 - 108} ${y1 + 10}C${x1 - 190} ${y1 + 90} ${x2 - 190} ${y2 - 90} ${x2 - 108} ${y2 + 10}`;
    if (y1 !== y2) return `M${x1 + 108} ${y1}C${x1 + 152} ${y1 + 60} ${x2 + 152} ${y2 - 60} ${x2 + 108} ${y2}`;
    const s = Math.sign(x2 - x1), x = x1 + 112 * s;
    return tipo === 'hoy'
      ? `M${x} ${y1 + 14}c${74 * s} 12 ${84 * s} -58 ${48 * s} -58c${-36 * s} 0 ${-26 * s} 70 ${48 * s} 58`
      : `M${x} ${y1 + 10}q${48 * s} -24 ${96 * s} 0`;
  };
  const rutas = ESCENAS[tipo].slice(0, -1).map((_, i) =>
    `<path d="${tramo(i)}" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round" ${tipo === 'hoy' ? 'stroke-dasharray="2 11"' : 'stroke-dasharray="16 10"'}/>`).join('');

  const isla = `<path d="M-118 22C-124 -26 -84 -52 -22 -54C48 -58 112 -46 119 2C125 44 82 66 10 68C-62 70 -112 62 -118 22Z"`;
  const islas = ESCENAS[tipo].map((e, i) => {
    const [x, y] = puesto(i);
    return `<g transform="translate(${x} ${y})">
      ${isla} fill="#fff" stroke="#fff" stroke-width="15" stroke-linejoin="round" opacity=".7"/>
      ${isla} fill="${K.arena}" stroke="#d9c08c" stroke-width="2.500"/>
      ${e.dibujo}
      ${boya(128, 62, color, tipo === 'hoy' ? '!' : '✓')}
      <circle cx="-112" cy="-50" r="19" fill="${K.navy}"/><text x="-112" y="-42.500" font-size="22" font-weight="800" fill="#fff" text-anchor="middle">${i + 1}</text>
      ${e.supuesto ? `<circle cx="-80" cy="-68" r="13" fill="${K.amarillo}" ${TR}/><text x="-80" y="-61.500" font-size="18" font-weight="800" fill="${K.navy}" text-anchor="middle">?</text>` : ''}
      <text x="0" y="112" font-size="27" font-weight="700" fill="${K.navy}" text-anchor="middle" font-family="Georgia, serif">${e.titulo}</text>
      ${e.texto.map((l, j) => `<text x="0" y="${140 + j * 25}" font-size="20.500" fill="#243b52" text-anchor="middle">${l}</text>`).join('')}
    </g>`;
  }).join('');

  const r = RESUMEN[tipo], [rx, ry] = vertical ? [210, 325 * 9 + 90] : [160, 560];
  const resumen = `<g transform="translate(${rx} ${ry})"><rect x="-138" y="-92" width="276" height="190" rx="16" fill="#fff" stroke="${r.color}" stroke-width="4"/>
    <text x="0" y="-24" font-size="58" font-weight="800" fill="${r.color}" text-anchor="middle">${r.cifra}</text>
    ${r.texto.map((l, j) => `<text x="0" y="${16 + j * 29}" font-size="${j ? 19 : 21}" font-weight="${j ? 400 : 700}" fill="${K.navy}" text-anchor="middle">${l}</text>`).join('')}</g>`;

  const olas = [];
  const tapaTexto = (x, y) => ESCENAS[tipo].some((_, i) => {
    const [cx, cy] = puesto(i);
    return Math.abs(x + 18 - cx) < 165 && y > cy + 60 && y < cy + 185;
  });
  for (let y = 26; y < alto; y += 62) {
    for (let x = (y / 62) % 2 < 1 ? 30 : 130; x < ancho; x += 205) {
      if (!tapaTexto(x, y)) olas.push(`M${x} ${y}q9 -8 18 0t18 0`);
    }
  }
  const nombre = tipo === 'hoy' ? 'Mapa del proceso actual, en papel y Excel' : 'Mapa del proceso con la app';
  return `<svg viewBox="0 0 ${ancho} ${alto}" role="img" aria-label="${nombre}" font-family="'Segoe UI', system-ui, sans-serif">
    <rect width="${ancho}" height="${alto}" rx="18" fill="${tipo === 'hoy' ? '#d6e6ec' : '#cde8ee'}"/>
    <path d="${olas.join('')}" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round" opacity=".75"/>
    ${rutas}${islas}${resumen}</svg>`;
}
