const panel = (() => {
  const { productos, paises, clientes, corte, fin } = DATOS;
  const ventas = [];
  for (let i = 0; i < DATOS.lineas.length; i += 5) {
    const [dia, cliente, producto, cajas, precio] = DATOS.lineas.slice(i, i + 5);
    const periodo = dia >= corte ? 1 : 0, latas = cajas * DATOS.latasPorCaja, importe = (latas * precio) / 100, f = fecha(dia);
    ventas.push({ dia, cliente, pais: clientes[cliente][1], producto, periodo, latas, importe, margen: importe - latas * productos[producto].coste[periodo], mes: (f.getUTCMonth() + 1) % 12, semana: f.getUTCDay() - 1 });
  }
  const MEDIDAS = {
    importe: { nombre: 'Euros', formato: (n) => `${corto(n)} €`, largo: 'ventas' },
    latas: { nombre: 'Latas', formato: corto, largo: 'latas' },
    margen: { nombre: 'Margen', formato: (n) => `${corto(n)} €`, largo: 'margen' },
  };
  const e = { medida: 'importe', mercado: 'todo', producto: -1, pais: -1, vista: 'mundo', simular: 2, centimos: 5 };
  const raiz = $('#panel');

  const elegir = ({ periodo = 1, conPais = true, conProducto = true, conMercado = true } = {}) => ventas.filter((v) =>
    v.periodo === periodo && (!conMercado || e.mercado === 'todo' || v.pais !== 0) &&
    (!conPais || e.pais < 0 || v.pais === e.pais) && (!conProducto || e.producto < 0 || v.producto === e.producto));
  const sumar = (filas, m = e.medida) => filas.reduce((s, v) => s + v[m], 0);
  function porClave(filas, clave, cuantos, m = e.medida) {
    const r = Array(cuantos).fill(0);
    filas.forEach((v) => { r[v[clave]] += v[m]; });
    return r;
  }
  const orden = (valores) => valores.map((v, i) => [i, v]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const fmt = (n) => MEDIDAS[e.medida].formato(n);
  const mezcla = (a, b, t) => `rgb(${a.map((c, i) => Math.round(c + (b[i] - c) * t)).join(',')})`;
  const azul = (t) => (t < 0.5 ? mezcla([232, 243, 249], [104, 167, 206], t * 2) : mezcla([104, 167, 206], [16, 66, 105], (t - 0.5) * 2));
  const tinta = (t) => (t > 0.52 ? '#fff' : K.navy);

  raiz.innerHTML = `
    <div class="filtros">
      <div class="campo">Ver en<div class="chips" data-grupo="medida">${Object.entries(MEDIDAS).map(([k, m]) => `<button type="button" data-valor="${k}">${m.nombre}</button>`).join('')}</div></div>
      <div class="campo">Mercado<div class="chips" data-grupo="mercado"><button type="button" data-valor="todo">Todo</button><button type="button" data-valor="fuera">Solo exportación</button></div></div>
      <label class="campo">Producto<select id="filtro-producto"><option value="-1">Todos los productos</option>${productos.map((p, i) => `<option value="${i}">${p.nombre}</option>`).join('')}</select></label>
      <button type="button" class="filtro-pais" id="quitar-pais" hidden></button>
    </div>
    <div class="frases" id="frases" aria-live="polite"></div>
    <div class="kpis" id="kpis"></div>
    <div class="rejilla">
      <div class="cuadro c8" id="cuadro-mapa"><div class="cuadro-cabeza"><div><h3>A dónde van las latas</h3><p>Más oscuro, más compra; España, en amarillo. Toca un país para ver solo lo suyo.</p></div>
        <div class="chips" data-grupo="vista"><button type="button" data-valor="mundo">Mundo</button><button type="button" data-valor="europa">Europa</button></div></div><div id="mapa"></div></div>
      <div class="cuadro c4" id="cuadro-paises"><h3>Quién compra más</h3><p>Últimos 12 meses, hasta el 30 de noviembre</p><div class="barras" id="barras-pais"></div></div>
      <div class="cuadro c7" id="cuadro-meses"><h3>Mes a mes</h3><p><span style="color:${K.mar};font-weight:700">Últimos 12 meses</span> frente al <span style="font-weight:700">año anterior</span> (línea discontinua)</p><div id="meses"></div></div>
      <div class="cuadro c5" id="cuadro-dias"><h3>Qué días se vende, y qué</h3><p>De cada producto, qué parte sale cada día</p><div class="con-scroll" id="dias-semana"></div></div>
      <div class="cuadro c12" id="cuadro-calendario"><h3>Un año, día a día</h3><p>Cada cuadro es un día laborable. Más oscuro, más salió ese día.</p><div class="con-scroll" id="calendario"></div></div>
      <div class="cuadro c12" id="cuadro-gustos"><h3>Qué compra cada país</h3><p>Reparto de lo que compra cada uno. Cada fila suma 100 %.</p><div class="con-scroll" id="gustos"></div></div>
      <div class="cuadro c5" id="cuadro-burbujas"><h3>Vender mucho no es ganar mucho</h3><p>A la derecha, lo que más se vende. Arriba, lo que más deja.</p><div id="burbujas"></div></div>
      <div class="cuadro c7" id="cuadro-rentable"><h3>Qué producto deja más dinero</h3><p>Margen sobre el coste de fabricar cada lata</p><div class="con-scroll" id="rentable"></div></div>
      <div class="cuadro c5" id="cuadro-simular"><h3>¿Y si cambias el precio?</h3><p>Elige un producto y mueve los céntimos</p><div class="grupo" id="simulador">
        <label class="campo filtros" style="margin:0"><select id="simular-producto" aria-label="Producto">${productos.map((p, i) => `<option value="${i}" ${i === e.simular ? 'selected' : ''}>${p.nombre}</option>`).join('')}</select></label>
        <label class="deslizador">Céntimos por lata<output id="centimos-valor"></output><input id="centimos" type="range" min="-20" max="30" step="1" value="${e.centimos}"></label><div id="simular-resultado" class="grupo" aria-live="polite"></div></div></div>
      <div class="cuadro c7" id="cuadro-frios"><h3>Clientes que se están enfriando</h3><p>Llevan mucho más de lo normal sin pedir. Una llamada a tiempo puede recuperarlos.</p><div class="con-scroll" id="frios"></div></div>
    </div>`;

  function pintarFrases() {
    const filas = elegir(), fuera = porClave(elegir({ conPais: false }).filter((v) => v.pais !== 0), 'pais', paises.length);
    const [primero] = orden(fuera), frases = [];
    if (e.pais >= 0) {
      const [[p, v]] = orden(porClave(elegir({ conProducto: false }), 'producto', productos.length));
      frases.push(`Lo que más compra <b>${paises[e.pais].nombre}</b> es <b>${productos[p].corto.toLowerCase()}</b>: ${pct(v / sumar(elegir({ conProducto: false })))} de su total.`);
    } else {
      const [[p]] = orden(porClave(ventas.filter((v) => v.periodo === 1 && v.pais === primero[0]), 'producto', productos.length));
      frases.push(`<b>${paises[primero[0]].nombre}</b> es el país de fuera que más compra${e.producto < 0 ? '' : ` ${productos[e.producto].corto.toLowerCase()}`}: ${pct(primero[1] / fuera.reduce((s, v) => s + v, 0))} de la exportación.${e.producto < 0 ? ` Sobre todo, ${productos[p].corto.toLowerCase()}.` : ''}`);
    }
    const dias = porClave(filas, 'semana', 5), [[mejor, v]] = orden(dias), flojo = dias.indexOf(Math.min(...dias));
    frases.push(`El <b>${DIAS[mejor].toLowerCase()}</b> es el día fuerte: ${pct(v / sumar(filas))} de lo que sale. El más flojo, el ${DIAS[flojo].toLowerCase()}.`);
    const base = elegir({ conProducto: false }), latas = porClave(base, 'producto', productos.length, 'latas'), margen = porClave(base, 'producto', productos.length, 'margen');
    const mas = orden(latas)[0][0], rico = orden(margen.map((m, i) => (latas[i] ? m / latas[i] : 0)))[0][0];
    frases.push(mas === rico ? `<b>${productos[mas].corto}</b> es lo que más se vende y lo que más deja por lata.` : `Lo más vendido es <b>${productos[mas].corto.toLowerCase()}</b>, pero deja ${eur(margen[mas] / latas[mas], 2)} por lata. El <b>${productos[rico].corto.toLowerCase()}</b> deja ${eur(margen[rico] / latas[rico], 2)}.`);
    const antes = Object.fromEntries(rentabilidad(0).map((r) => [r.i, r.parte]));
    const [caida] = rentabilidad().filter((r) => antes[r.i]).map((r) => [r.corto, (r.parte - antes[r.i]) * 100]).sort((a, b) => a[1] - b[1]);
    if (caida && caida[1] < -3) frases.push(`Ojo con el <b>${caida[0].toLowerCase()}</b>: su margen ha bajado ${num(-caida[1], 1)} puntos en un año.`);
    $('#frases').innerHTML = frases.map((f) => `<p>${f}</p>`).join('');
  }

  function pintarKpis() {
    const a = elegir(), b = elegir({ periodo: 0 });
    const v = [a, b].map((f) => ({ importe: sumar(f, 'importe'), latas: sumar(f, 'latas'), margen: sumar(f, 'margen'), fuera: sumar(f.filter((x) => x.pais !== 0), 'importe') }));
    const cambio = (n, unidad) => (b.length ? `<small class="${n >= 0 ? 'mas' : 'menos'}">${signo(n, 1)} ${unidad} en un año</small>` : '<small>Sin ventas el año anterior</small>');
    const rel = (k) => (v[0][k] / v[1][k] - 1) * 100, parte = (i, k) => (v[i][k] / v[i].importe) * 100;
    $('#kpis').innerHTML = [
      ['Ventas', `${corto(v[0].importe)} €`, cambio(rel('importe'), '%')],
      ['Latas', corto(v[0].latas), cambio(rel('latas'), '%')],
      ['Margen', `${num(parte(0, 'margen'), 1)} %`, cambio(parte(0, 'margen') - parte(1, 'margen'), 'puntos')],
      ['Se exporta', `${num(parte(0, 'fuera'))} %`, cambio(parte(0, 'fuera') - parte(1, 'fuera'), 'puntos')],
    ].map(([t, n, c]) => `<div><span>${t}</span><b>${n}</b><br>${c}</div>`).join('');
  }

  // desplazamiento en px de cada etiqueta respecto a su ciudad, y alineación
  const ROTULOS = {
    europa: { ES: [0, 34, 'middle'], PT: [-13, 2, 'end'], FR: [0, 62, 'middle'], IT: [58, 74, 'middle'], DE: [-52, 34, 'middle'], GB: [-36, -62, 'middle'], BE: [11, 16, 'start'], NL: [22, -46, 'middle'], CH: [12, 8, 'start'] },
    mundo: { US: [-84, 8, 'middle'], CA: [-62, -34, 'middle'], MX: [-14, 14, 'end'], JP: [-4, 30, 'middle'], AE: [8, 28, 'middle'] },
  };

  function pintarMapa() {
    const caja = $('#mapa'), marco = DATOS.mapa[e.vista], w = Math.max(300, caja.clientWidth), u = marco[2] / w;
    const valores = porClave(elegir({ conPais: false }), 'pais', paises.length);
    const maximo = Math.max(...valores.slice(1), 1), porId = Object.fromEntries(paises.map((p, i) => [p.id, i]));
    const letra = (w < 560 ? 11.5 : 15) * u, [ox, oy] = DATOS.mapa.origen, total = valores.reduce((s, v) => s + v, 0) || 1;
    const formas = DATOS.mapa.paises.map(([id, d]) => {
      const i = porId[id];
      if (i === undefined || !valores[i]) return `<path class="pais" d="${d}"/>`;
      return `<path class="pais activo ${i === e.pais ? 'elegido' : ''}" data-pais="${i}" d="${d}" style="fill:${i === 0 ? K.amarillo : azul(0.12 + 0.88 * Math.sqrt(valores[i] / maximo))}" data-globo="${paises[i].nombre}: ${fmt(valores[i])}\n${pct(valores[i] / total, 1)} del total"/>`;
    }).join('');
    const rutas = paises.map((p, i) => {
      if (i === 0 || !valores[i]) return '';
      const [x, y] = p.xy, dx = x - ox, dy = y - oy, alza = Math.hypot(dx, dy) * 0.22;
      return `<path d="M${ox} ${oy}Q${ox + dx / 2} ${oy + dy / 2 - alza} ${x} ${y}" fill="none" stroke="${K.rojo}" stroke-width="${(1.3 + 5.5 * Math.sqrt(valores[i] / maximo)) * u}" stroke-linecap="round" opacity="${e.pais < 0 || e.pais === i ? 0.7 : 0.12}" pointer-events="none"/>
        <circle cx="${x}" cy="${y}" r="${(2.5 + 6 * Math.sqrt(valores[i] / maximo)) * u}" fill="${K.rojo}" stroke="#fff" stroke-width="${1.5 * u}" pointer-events="none"/>`;
    }).join('');
    const rotulo = (x, y, t, n, ancla) => `<g text-anchor="${ancla}" paint-order="stroke" stroke="#fff" stroke-width="${4 * u}" stroke-linejoin="round" fill="${K.navy}" pointer-events="none"><text x="${x}" y="${y}" font-size="${letra}" font-weight="700">${t}</text><text x="${x}" y="${y + letra * 1.12}" font-size="${letra * 0.95}">${n}</text></g>`;
    const escala = w / 860;
    let rotulos = Object.entries(ROTULOS[e.vista]).map(([iso, [dx, dy, ancla]]) => {
      const i = paises.findIndex((p) => p.iso === iso), sinSitio = w < 560 && (iso === 'CA' || iso === 'AE');
      return valores[i] && !sinSitio ? rotulo(paises[i].xy[0] + dx * u * escala, paises[i].xy[1] + dy * u * escala, paises[i].nombre, fmt(valores[i]), ancla) : '';
    }).join('');
    if (e.vista === 'mundo') {
      const europa = paises.reduce((s, p, i) => s + (i && ROTULOS.europa[p.iso] ? valores[i] : 0), 0);
      if (europa) rotulos += rotulo(ox + 64 * u * escala, oy - 78 * u * escala, 'Resto de Europa', fmt(europa), 'start');
    }
    rotulos += `<circle cx="${ox}" cy="${oy}" r="${6 * u}" fill="${K.navy}" stroke="#fff" stroke-width="${2 * u}" pointer-events="none"/>` + rotulo(ox - 11 * u, oy - 12 * u, 'Galicia', '', 'end');
    caja.innerHTML = `<svg class="mapa-mundo" viewBox="${marco.join(' ')}" role="img" aria-label="Mapa de ventas por país">${formas}${rutas}${rotulos}</svg>`;
  }

  function pintarPaises() {
    const lista = orden(porClave(elegir({ conPais: false }), 'pais', paises.length)), maximo = lista[0] ? lista[0][1] : 1;
    $('#barras-pais').innerHTML = lista.map(([i, v]) => `<button type="button" data-pais="${i}" aria-pressed="${i === e.pais}"><span>${paises[i].nombre}</span><i style="width:${(v / maximo) * 100}%"></i><b>${fmt(v)}</b></button>`).join('');
  }

  function pasoBonito(maximo, cuantos = 4) {
    const bruto = maximo / cuantos, base = 10 ** Math.floor(Math.log10(bruto));
    return [1, 2, 2.5, 5, 10].map((k) => k * base).find((p) => p >= bruto);
  }

  function pintarMeses() {
    const caja = $('#meses'), w = Math.max(300, caja.clientWidth), h = 340, izq = 62, pie = 28;
    const [ahora, antes] = [1, 0].map((periodo) => porClave(elegir({ periodo }), 'mes', 12));
    const paso = pasoBonito(Math.max(...ahora, ...antes, 1)), tope = paso * Math.ceil(Math.max(...ahora, ...antes, 1) / paso);
    const x = (i) => izq + 14 + (i * (w - izq - 30)) / 11, y = (v) => 10 + (1 - v / tope) * (h - pie - 14);
    const linea = (s) => s.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v)}`).join('');
    const rejilla = Array.from({ length: Math.round(tope / paso) + 1 }, (_, i) => `<path d="M${izq} ${y(i * paso)}H${w}" stroke="#e8eef2"/><text x="${izq - 9}" y="${y(i * paso) + 5}" font-size="13.500" text-anchor="end" fill="#51667a">${corto(i * paso)}</text>`).join('');
    const mes = (i) => MESES[(i + 11) % 12], cw = (w - izq - 30) / 11;
    caja.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Evolución mensual">${rejilla}
      <path d="${linea(ahora)}L${x(11)} ${y(0)}L${x(0)} ${y(0)}Z" fill="${K.mar}" opacity=".12"/><path d="${linea(antes)}" fill="none" stroke="${K.gris}" stroke-width="2.500" stroke-dasharray="6 5"/>
      <path d="${linea(ahora)}" fill="none" stroke="${K.mar}" stroke-width="3.500" stroke-linejoin="round"/>
      ${ahora.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="4.500" fill="${K.mar}"/><text x="${x(i)}" y="${h - 7}" text-anchor="middle" font-size="13.500" fill="#51667a">${mes(i)}</text>
        <rect x="${x(i) - cw / 2}" y="0" width="${cw}" height="${h}" fill="transparent" data-globo="${mes(i)}: ${fmt(v)}\nAño anterior: ${fmt(antes[i])}"/>`).join('')}</svg>`;
  }

  function pintarDias() {
    const base = elegir({ conProducto: false }), total = porClave(base, 'semana', 5), suma = total.reduce((s, v) => s + v, 0) || 1;
    const celda = (v, extra = '') => `<td style="background:${azul(Math.min(1, v / 0.5))};color:${tinta(Math.min(1, v / 0.5))}${extra}">${pct(v)}</td>`;
    const filas = productos.map((p, i) => {
      const dias = porClave(base.filter((v) => v.producto === i), 'semana', 5), t = dias.reduce((s, v) => s + v, 0);
      return t ? `<tr><td${i === e.producto ? ' style="font-weight:700"' : ''}>${p.corto}</td>${dias.map((v) => celda(v / t)).join('')}</tr>` : '';
    });
    $('#dias-semana').innerHTML = `<table class="calor"><thead><tr><th></th>${DIAS.map((d) => `<th>${d}</th>`).join('')}</tr></thead><tbody><tr><td><b>Todo junto</b></td>${total.map((v) => celda(v / suma, ';font-weight:700')).join('')}</tr>${filas.join('')}</tbody></table>`;
  }

  function pintarCalendario() {
    const porDia = {};
    elegir().forEach((v) => { porDia[v.dia] = (porDia[v.dia] || 0) + v[e.medida]; });
    const valores = Object.values(porDia).sort((a, b) => a - b), alto = valores[Math.floor(valores.length * 0.96)] || 1;
    const lado = 22, izq = 76, primero = corte - ((fecha(corte).getUTCDay() + 6) % 7);
    let celdas = '', meses = '', columnas = 0, previo = -1;
    for (let d = corte; d <= fin; d++) {
      const f = fecha(d), s = f.getUTCDay() - 1;
      if (s < 0 || s > 4) continue;
      const c = Math.floor((d - primero) / 7), x = izq + c * lado, v = porDia[d] || 0;
      columnas = Math.max(columnas, c + 1);
      if (f.getUTCMonth() !== previo) { previo = f.getUTCMonth(); meses += `<text x="${x}" y="13" font-size="13.500" fill="#51667a">${MESES[previo]}</text>`; }
      celdas += `<rect x="${x}" y="${22 + s * lado}" width="${lado - 3}" height="${lado - 3}" rx="4" fill="${v ? azul(Math.min(1, v / alto)) : '#f0ede4'}" data-globo="${DIAS[s]} ${fechaCorta(f, true)}\n${v ? fmt(v) : 'Sin salidas'}"/>`;
    }
    const w = izq + columnas * lado;
    $('#calendario').innerHTML = `<svg viewBox="0 0 ${w} 134" style="min-width:900px" role="img" aria-label="Calendario de ventas por día">${meses}${DIAS.map((d, i) => `<text x="0" y="${37 + i * lado}" font-size="13.500" fill="#51667a">${d}</text>`).join('')}${celdas}</svg>`;
  }

  function pintarGustos() {
    const base = elegir({ conPais: false, conProducto: false }), lista = orden(porClave(base, 'pais', paises.length));
    $('#gustos').innerHTML = `<table class="calor"><thead><tr><th></th>${productos.map((p) => `<th>${p.corto}</th>`).join('')}</tr></thead><tbody>${lista.map(([i, total]) => {
      const reparto = porClave(base.filter((v) => v.pais === i), 'producto', productos.length).map((v) => Math.max(0, v) / total);
      const mejor = Math.max(...reparto);
      return `<tr><td${i === e.pais ? ' style="font-weight:700"' : ''}>${paises[i].nombre}</td>${reparto.map((v) => { const t = Math.min(1, v / 0.45); return `<td style="background:${azul(t)};color:${tinta(t)};${v === mejor ? 'font-weight:800' : ''}">${v ? pct(v) : ''}</td>`; }).join('')}</tr>`;
    }).join('')}</tbody></table>`;
  }

  function rentabilidad(periodo = 1) {
    const base = elegir({ periodo, conProducto: false });
    const [latas, importe, margen] = ['latas', 'importe', 'margen'].map((m) => porClave(base, 'producto', productos.length, m));
    return productos.map((p, i) => ({ i, corto: p.corto, latas: latas[i], margen: margen[i], porLata: latas[i] ? margen[i] / latas[i] : 0, parte: importe[i] ? margen[i] / importe[i] : 0 })).filter((r) => r.latas);
  }

  function pintarRentabilidad() {
    const filas = rentabilidad().sort((a, b) => b.margen - a.margen), antes = Object.fromEntries(rentabilidad(0).map((r) => [r.i, r]));
    const tope = Math.max(...filas.map((r) => r.margen));
    $('#rentable').innerHTML = `<table><thead><tr><th>Producto</th><th>Latas</th><th>Deja por lata</th><th>Margen</th><th>Cambio en un año</th><th>Deja en total</th></tr></thead><tbody>${filas.map((r) => {
      const cambio = antes[r.i] ? (r.parte - antes[r.i].parte) * 100 : null;
      return `<tr><td>${r.corto}</td><td>${corto(r.latas)}</td><td>${eur(r.porLata, 2)}</td><td><b>${pct(r.parte)}</b></td><td class="${cambio >= 0 ? 'mas' : 'menos'}">${cambio === null ? '' : `${signo(cambio, 1)} p.`}</td><td><div style="display:flex;gap:9px;align-items:center;justify-content:flex-end"><i style="height:13px;border-radius:0 3px 3px 0;background:${K.verde};width:${(r.margen / tope) * 86}px"></i><b style="min-width:72px">${corto(r.margen)} €</b></div></td></tr>`;
    }).join('')}</tbody></table>`;

    const caja = $('#burbujas'), w = Math.max(300, caja.clientWidth), h = 350, izq = 48, pie = 42;
    const mx = Math.max(...filas.map((r) => r.latas)) * 1.16, my = Math.max(...filas.map((r) => r.parte)) + 0.05, mn = Math.max(0, Math.min(...filas.map((r) => r.parte)) - 0.05);
    const x = (v) => izq + (v / mx) * (w - izq - 12), y = (v) => 10 + ((my - v) / (my - mn)) * (h - pie - 14);
    const lineas = [];
    for (let p = Math.ceil(mn * 20) / 20; p < my; p += 0.05) lineas.push(`<path d="M${izq} ${y(p)}H${w}" stroke="#e8eef2"/><text x="${izq - 8}" y="${y(p) + 5}" text-anchor="end" font-size="13.500" fill="#51667a">${pct(p)}</text>`);
    const pisado = (r) => filas.some((o) => o !== r && x(o.latas) > x(r.latas) && x(o.latas) - x(r.latas) < 90 && Math.abs(y(o.parte) - y(r.parte)) < 28);
    caja.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Latas vendidas y margen de cada producto">${lineas.join('')}
      ${filas.map((r) => {
        const cx = x(r.latas), cy = y(r.parte), radio = 7 + 17 * Math.sqrt(r.margen / tope);
        const [tx, ty, ancla] = pisado(r) ? [cx - radio - 5, cy + 5, 'end'] : cx > w - 110 ? [cx, cy + radio + 17, 'middle'] : [cx + radio + 5, cy + 5, 'start'];
        return `<circle cx="${cx}" cy="${cy}" r="${radio}" fill="${r.parte < 0.24 ? K.rojo : K.verde}" opacity=".8" data-globo="${r.corto}: ${corto(r.latas)} latas\nMargen del ${pct(r.parte)}\nDeja ${corto(r.margen)} €"/><text x="${tx}" y="${ty}" text-anchor="${ancla}" font-size="14.500" font-weight="600" fill="${K.navy}">${r.corto}</text>`;
      }).join('')}
      <text x="${(izq + w) / 2}" y="${h - 6}" text-anchor="middle" font-size="13.500" fill="#51667a">Latas vendidas →</text></svg>`;
  }

  function pintarSimulador() {
    const r = rentabilidad().find((f) => f.i === e.simular), c = e.centimos;
    $('#centimos-valor').textContent = `${signo(c)} cts`;
    if (!r) { $('#simular-resultado').innerHTML = '<p>Con este filtro no hay ventas de ese producto.</p>'; return; }
    const cambio = (r.latas * c) / 100, nuevo = r.porLata + c / 100;
    const aguante = nuevo > 0 ? r.porLata / nuevo : null;
    const nota = !c ? 'Mueve los céntimos para ver el efecto.' : aguante === null ? 'Con ese precio se vendería por debajo de coste.' : c > 0
      ? `Aunque se vendiera un ${pct(1 - aguante)} menos, quedaría el mismo dinero.` : `Habría que vender un ${pct(aguante - 1)} más para quedarse igual.`;
    $('#simular-resultado').innerHTML = `<div class="cifras"><div><b class="${cambio >= 0 ? 'mas' : 'menos'}">${signo(cambio)} €</b>al año, si se venden las mismas latas</div></div><p>${nota}</p>`;
  }

  function pintarFrios() {
    const base = ventas.filter((v) => (e.mercado === 'todo' || v.pais !== 0) && (e.pais < 0 || v.pais === e.pais));
    const lista = clientes.map(([nombre, pais], c) => {
      const suyas = base.filter((v) => v.cliente === c), dias = [...new Set(suyas.map((v) => v.dia))];
      if (dias.length < 4) return null;
      const cada = (dias[dias.length - 1] - dias[0]) / (dias.length - 1), sin = fin - dias[dias.length - 1];
      return { nombre, pais, cada, sin, anual: sumar(suyas, 'importe') / ((dias[dias.length - 1] - dias[0]) / 365) };
    }).filter((r) => r && r.sin > r.cada * 2.5 && r.sin > 30).sort((a, b) => b.anual - a.anual);
    $('#frios').innerHTML = lista.length ? `<table><thead><tr><th>Cliente</th><th>Suele pedir cada</th><th>Lleva sin pedir</th><th>Compraba al año</th></tr></thead><tbody>${lista.map((r) => `<tr><td>${r.nombre} <small style="color:#51667a">(${paises[r.pais].nombre})</small></td><td>${num(r.cada)} días</td><td class="menos"><b>${num(r.sin)} días</b></td><td>${corto(r.anual)} €</td></tr>`).join('')}</tbody></table>` : '<p>Con este filtro, todos los clientes piden a su ritmo normal.</p>';
  }

  function pintar() {
    if (!elegir().length) e.pais = -1;
    $$('.chips[data-grupo] button', raiz).forEach((b) => b.setAttribute('aria-pressed', e[b.parentElement.dataset.grupo] === b.dataset.valor));
    const quitar = $('#quitar-pais');
    quitar.hidden = e.pais < 0;
    if (e.pais >= 0) quitar.textContent = `Solo ${paises[e.pais].nombre}  ✕`;
    [pintarFrases, pintarKpis, pintarMapa, pintarPaises, pintarMeses, pintarDias, pintarCalendario, pintarGustos, pintarRentabilidad, pintarSimulador, pintarFrios].forEach((f) => f());
  }

  raiz.addEventListener('click', (ev) => {
    const grupo = ev.target.closest('.chips[data-grupo] button'), pais = ev.target.closest('[data-pais]');
    if (grupo) {
      e[grupo.parentElement.dataset.grupo] = grupo.dataset.valor;
    } else if (pais) {
      const i = Number(pais.dataset.pais);
      e.pais = e.pais === i ? -1 : i;
    } else if (ev.target.closest('#quitar-pais')) e.pais = -1;
    else return;
    const foco = pais && pais.tagName === 'BUTTON' ? pais.dataset.pais : null;
    pintar();
    if (foco !== null) $(`#barras-pais [data-pais="${foco}"]`).focus({ preventScroll: true });
  });
  $('#filtro-producto').addEventListener('change', (ev) => {
    e.producto = Number(ev.target.value);
    pintar();
  });
  $('#simular-producto').addEventListener('change', (ev) => { e.simular = Number(ev.target.value); pintarSimulador(); });
  $('#centimos').addEventListener('input', (ev) => { e.centimos = Number(ev.target.value); pintarSimulador(); });
  alRedimensionar.push(pintar);
  pintar();
  return { cambiar: (c) => { Object.assign(e, c); pintar(); }, sumar, elegir };
})();
