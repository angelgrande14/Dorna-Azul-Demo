(() => {
  const GRUPOS = { entra: ['Lo que entra', '#cfe5f0'], hay: ['Lo que hay', '#f3e4c3'], sale: ['Lo que sale', '#d5ecdf'], revisa: ['Lo que se comprueba', '#fbe3ad'] };
  const CAJAS = {
    proveedor: [10, 60, 'Proveedor', 'entra', 'A quién se le compra.', { Nombre: 'Bateas do Sur', Producto: 'Mejillón cocido' }],
    pedido: [10, 185, 'Pedido', 'entra', 'Lo que se pide a cada proveedor. Cuando llega, la entrada ya sale rellena.', { Proveedor: 'Envases Miño', 'Latas OL-120': '12.000 ud', 'Cajas de cartón': '1.500 ud', Estado: 'Recibido' }],
    albaran: [10, 310, 'Albarán', 'entra', 'Lo que dice el papel y lo que llega de verdad, línea a línea.', { Fecha: '3 nov 2026', 'En el papel': '640 kg', Recibido: '640 kg', Temperatura: '−20 °C' }],
    producto: [222, 60, 'Producto', 'hay', 'Materia prima, envases y conservas, con su mínimo, su peso y su coste.', { Nombre: 'Mejillones en escabeche', Código: 'PT-MEJ', 'Peso objetivo': '115 g', Margen: '±3 %', Coste: '1,34 € por lata' }],
    lote: [222, 185, 'Lote', 'hay', 'Todo lo que se compró o se fabricó junto. Un lote fabricado recuerda de qué lotes salió.', { Código: 'F-261104', 'Sale de': 'ME-2611-03', Fabricado: '4 nov 2026', Caduca: '31 dic 2031' }],
    ubicacion: [434, 60, 'Ubicación', 'hay', 'El sitio exacto: cámara, estantería o muelle.', { Código: 'T1-04', Zona: 'Terminado 1', 'Último recuento': 'hace 2 días' }],
    palet: [434, 185, 'Palet con QR', 'hay', 'Cada palet o caja con su etiqueta. Debajo del QR se lee, sin móvil, a qué sitio va y qué tipo de producto es. Lo demás está en la app.', { QR: 'DA-1040', 'T1-04': 'Terminado 1, hueco 4', 'PT-MEJ': 'Terminado, mejillón', Lote: 'F-261214' }, qrConCodigo('DA-1040', 'T1-04', 'PT-MEJ')],
    movimiento: [434, 310, 'Movimiento', 'hay', 'El corazón de todo. Cada entrada, consumo, merma o salida es una línea que no se borra.', { Palet: 'DA-1040', Qué: 'Expedición', Cantidad: '−1.200 latas', Quién: 'Uxía', Cuándo: '17 dic, 12:10' }],
    stock: [434, 435, 'Stock', 'hay', 'No se escribe nunca. Es la suma de los movimientos.', { Producción: '+3.600', Expedición: '−1.200', Quedan: '2.400 latas' }],
    recuento: [646, 310, 'Recuento', 'revisa', 'Lo contado a ciegas. Si no cuadra, crea un ajuste con su motivo.', { Palet: 'DA-1034', Apuntado: '360 kg', Contado: '345 kg', Ajuste: '−15 kg, merma' }],
    pesaje: [222, 310, 'Pesaje', 'revisa', 'Las latas pesadas de cada lote. Si algo se sale del margen, el lote queda retenido.', { Lote: 'F-261223', Pesos: '115, 116, 114, 109, 115', Resultado: 'Retenido' }],
    envio: [222, 435, 'Envío', 'sale', 'Qué palets salieron, cuándo y a qué precio.', { Fecha: '10 nov 2026', Lote: 'F-261104', Latas: '1.500', Precio: '2,18 € por lata' }],
    cliente: [10, 435, 'Cliente', 'sale', 'Quién compra y en qué país está. De aquí sale el mapa.', { Nombre: 'Distribuidor París', País: 'Francia' }],
  };
  const W = 160, H = 62;
  const FLECHAS = [['proveedor', 'pedido'], ['pedido', 'albaran'], ['albaran', 'lote'], ['producto', 'lote'], ['lote', 'palet'], ['ubicacion', 'palet'], ['palet', 'movimiento'], ['movimiento', 'stock'], ['recuento', 'movimiento', 'ajuste'], ['lote', 'pesaje'], ['movimiento', 'envio'], ['envio', 'cliente']];

  const flecha = ([a, b, t]) => {
    const [x1, y1] = CAJAS[a], [x2, y2] = CAJAS[b];
    let d;
    if (x1 === x2) d = `M${x1 + W / 2} ${y1 + H}V${y2 - 9}`;
    else if (y1 === y2) d = x1 < x2 ? `M${x1 + W} ${y1 + H / 2}H${x2 - 9}` : `M${x1} ${y1 + H / 2}H${x2 + W + 9}`;
    else if (x1 < x2) d = `M${x1 + W} ${y1 + H / 2}C${x1 + W + 34} ${y1 + H / 2} ${x2 - 40} ${y2 + H / 2} ${x2 - 9} ${y2 + H / 2}`;
    else d = `M${x1} ${y1 + H - 12}C${x1 - 30} ${y1 + H} ${x2 + W + 30} ${y2 - 20} ${x2 + W + 7} ${y2 + 14}`;
    return `<path d="${d}" fill="none" stroke="${K.navy}" stroke-width="2.500" marker-end="url(#punta)"/>${t ? `<text x="${(x1 + x2 + W) / 2 + 2}" y="${y1 + H / 2 - 13}" text-anchor="middle" font-size="13.500" fill="#3b5064">${t}</text>` : ''}`;
  };
  const caja = ([id, [x, y, nombre, grupo]]) => `<g class="caja" data-caja="${id}" tabindex="0" role="button" aria-label="${nombre}"><rect x="${x}" y="${y}" width="${W}" height="${H}" rx="10" fill="${GRUPOS[grupo][1]}" stroke="${K.navy}" stroke-width="2.500" ${id === 'stock' ? 'stroke-dasharray="8 6"' : ''}/><text x="${x + W / 2}" y="${y + H / 2 + 7}" text-anchor="middle" font-size="19" font-weight="700" fill="${K.navy}">${nombre}</text></g>`;
  const leyenda = Object.values(GRUPOS).map(([t, c], i) => `<rect x="${10 + i * 200}" y="8" width="20" height="20" rx="4" fill="${c}" stroke="${K.navy}" stroke-width="1.500"/><text x="${38 + i * 200}" y="24" font-size="16" fill="#3b5064">${t}</text>`).join('');

  $('#diagrama').innerHTML = `<div class="modelo-rejilla"><div class="con-scroll"><svg id="modelo-svg" viewBox="0 0 816 510" style="min-width:620px" role="group" aria-label="Esquema de lo que guarda la app">
    <defs><marker id="punta" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${K.navy}"/></marker></defs>
    ${leyenda}${FLECHAS.map(flecha).join('')}${Object.entries(CAJAS).map(caja).join('')}</svg></div><div class="ejemplo" id="modelo-ejemplo" aria-live="polite"></div></div>`;

  function elegir(id) {
    const [, , nombre, , texto, datos, dibujo = ''] = CAJAS[id];
    $$('#modelo-svg .caja').forEach((g) => g.classList.toggle('elegida', g.dataset.caja === id));
    $('#modelo-ejemplo').innerHTML = `<h3>${nombre}</h3><p>${texto}</p>${dibujo}<dl>${Object.entries(datos).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
  }
  $('#modelo-svg').addEventListener('click', (ev) => { const g = ev.target.closest('.caja'); if (g) elegir(g.dataset.caja); });
  $('#modelo-svg').addEventListener('keydown', (ev) => {
    const g = ev.target.closest('.caja');
    if (g && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); elegir(g.dataset.caja); }
  });
  elegir('movimiento');
})();
