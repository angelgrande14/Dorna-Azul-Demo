"""Capturas por secciones y prueba de funcionamiento de la web, en ordenador y en móvil."""
import json
import sys
from pathlib import Path

from PIL import Image

from capturas import TEMPORAL, WEB, capturar, ejecutar_edge

SALIDA = TEMPORAL / "revision"
SALIDA.mkdir(parents=True, exist_ok=True)

PULSAR = "const pulsa = (s) => document.querySelector(s).dispatchEvent(new MouseEvent('click', {bubbles: true}));"
VISTAS = {
    "inicio": ("#inicio", 1400, 640, ""),
    "hoy": ("#hoy", 1400, 940, ""),
    "con-app": ("#con-app", 1400, 940, ""),
    "pantallas": ("#pantallas", 1400, 1080, ""),
    **{f"app-{p}": (".telefono", 376, 740, PULSAR + f"pulsa('#lista-pantallas [data-valor=\"{p}\"]');")
       for p in ("inicio", "pedido", "entrada", "ficha", "pesaje", "salida", "recuento", "descuadres")},
    "app-resumen": (".telefono", 376, 740, PULSAR + "pulsa('#lista-pantallas [data-valor=pedido]'); pulsa('[data-cargar=ultimo]'); pulsa('[data-hacer=verResumen]');"),
    **{f"caso-{c}": ("#casos", 1400, 860, PULSAR + f"pulsa('#lista-casos [data-valor=\"{c}\"]');")
       for c in ("retirada", "llenado", "recuento", "caducidad")},
    "datos-1": ("#datos", 1400, 1500, ""),
    "datos-2": ("#datos", 1400, 1900, "document.querySelectorAll('.filtros,.frases,.kpis,#cuadro-mapa,#cuadro-paises,#cuadro-meses,#cuadro-dias').forEach((n) => n.remove());"),
    "europa": ("#cuadro-mapa", 880, 780, PULSAR + "pulsa('[data-grupo=vista] [data-valor=europa]');"),
    "francia": ("#datos", 1400, 1500, PULSAR + "pulsa('#barras-pais [data-pais=\"2\"]');"),
    "modelo": ("#modelo", 1400, 800, ""),
    "siguiente": ("#siguiente", 1400, 620, ""),
}

PRUEBAS = """<script>(() => {
  const pasos = [], ok = (t, c) => pasos.push((c ? 'OK   ' : 'FALLO') + ' ' + t);
  const q = (s) => document.querySelector(s), pulsa = (s) => q(s).dispatchEvent(new MouseEvent('click', {bubbles: true}));
  const ir = (p) => pulsa(`#lista-pantallas [data-valor="${p}"]`), texto = () => q('#pantalla').textContent;
  try {
    let n = 0;
    for (const s of ['#lista-pantallas button', '#lista-casos button', '#panel .chips button', '#barras-pais button', '#modelo-svg .caja']) {
      for (let i = 0; i < document.querySelectorAll(s).length; i++) { document.querySelectorAll(s)[i].dispatchEvent(new MouseEvent('click', {bubbles: true})); n++; }
    }
    ok(n + ' botones pulsados', n > 40);
    pulsa('#reiniciar');

    ir('entrada'); q('[name=recibido]').value = 580; q('[name=lote]').value = '<img src=x onerror=fallos.push(1)>'; pulsa('[data-hacer=guardarEntrada]');
    ok('la entrada crea DA-1043 con lo recibido', texto().includes('DA-1043') && texto().includes('580 kg'));
    ok('avisa de lo que falta respecto al albarán', texto().includes('Faltan 20 kg'));
    ok('el texto escrito no se ejecuta como HTML', !q('#pantalla img'));
    ok('la etiqueta nueva dice sitio y tipo: C1-06, MP-SAR', q('.etiqueta .qr-codigo').textContent === 'C1-06MP-SAR' && texto().includes('llévalo a C1-06'));
    ir('entrada'); q('[name=temperatura]').value = -8; pulsa('[data-hacer=guardarEntrada]');
    ok('frena una temperatura alta', texto().includes('Temperatura demasiado alta'));
    q('[name=temperatura]').value = ''; q('[name=lote]').value = ''; pulsa('[data-hacer=guardarEntrada]');
    ok('no deja guardar sin lote', texto().includes('Falta la cantidad o el lote'));

    pulsa('#reiniciar'); ir('salida'); q('[name=cuanto]').value = 5000; pulsa('[data-hacer=guardarSalida]');
    ok('no deja sacar más de lo que hay', texto().includes('entre 1 y 2.400'));
    q('[name=cuanto]').value = 600; pulsa('[data-hacer=guardarSalida]');
    ok('la salida descuenta: 2.400 - 600 = 1.800', texto().includes('1.800 latas'));

    ir('recuento'); pulsa('[data-hacer=terminarRecuento]');
    ok('no termina el recuento a medias', texto().includes('Falta alguna cantidad'));
    pulsa('[data-hacer=rellenar]'); pulsa('[data-hacer=terminarRecuento]');
    ok('2 de 3 cuadran', texto().includes('2 de 3 cuadran'));
    ir('descuadres'); ok('el descuadre nuevo aparece junto al anterior', document.querySelectorAll('[data-abrir]').length === 2);
    pulsa('[data-abrir="DA-1022"]'); pulsa('[data-ajustar="DA-1022"]');
    ok('tras ajustar sigue en Descuadres, con 1 pendiente', texto().includes('corregido a 6.400 ud') && document.querySelectorAll('[data-abrir]').length === 1);
    pulsa('#pantalla .app-cuerpo [data-ir=ficha]');
    ok('el historial del palet recoge el ajuste', texto().includes('6.400 ud') && texto().includes('Ajuste'));
    ok('la etiqueta no cambia con el ajuste: A-02, ENV-LAT', q('.etiqueta .qr-codigo').textContent === 'A-02ENV-LAT');
    ir('recuento'); pulsa('[data-hacer=repetir]'); pulsa('[data-hacer=rellenar]'); pulsa('[data-hacer=terminarRecuento]');
    ok('al repetir el recuento ya cuadra todo', texto().includes('3 de 3 cuadran'));
    ir('pesaje'); ok('retiene el lote con una lata de 109 g', texto().includes('Lote retenido'));
    pulsa('[data-hacer=otroPesaje]'); ok('acepta el lote bueno', texto().includes('Lote correcto'));

    const marcados = () => document.querySelectorAll('#pantalla [data-pedir]:checked').length;
    const pide = (p) => Number(q(`[data-cuanto="${p}"]`).value);
    pulsa('#reiniciar'); ir('pedido');
    ok('pedir: salen los 5 materiales, sin marcar', document.querySelectorAll('[data-pedir]').length === 5 && marcados() === 0);
    pulsa('[data-hacer=verResumen]'); ok('no hay resumen sin marcar nada', texto().includes('Marca al menos un producto'));
    pulsa('[data-cargar=falta]'); ok('lo que falta: 3 materiales y 12.000 latas', marcados() === 3 && pide('Latas vacías OL-120') === 12000);
    pulsa('[data-cargar=ultimo]'); ok('el último: 1.500 cajas y 1.000 l de aceite', marcados() === 3 && pide('Cajas de cartón') === 1500 && pide('Aceite de oliva') === 1000);
    pulsa('[data-sumar="Cajas de cartón"][data-paso="500"]'); pulsa('[data-pedir="Aceite de oliva"]');
    ok('al quitar uno, el botón lo refleja', q('[data-hacer=verResumen]').textContent === 'Ver el resumen (2)');
    pulsa('[data-hacer=verResumen]');
    const enlaces = [...document.querySelectorAll('#pantalla a[href^="mailto:"]')], cuerpo = decodeURIComponent(enlaces[0].href);
    ok('el resumen junta por proveedor y respeta los cambios', enlaces.length === 1 && cuerpo.includes('Latas vacías OL-120: 12.000 ud') && cuerpo.includes('Cajas de cartón: 2.000 ud') && !texto().includes('Aceite'));
    pulsa('[data-hacer=guardarHabitual]'); pulsa('[data-hacer=confirmarPedido]');
    ok('lo pedido queda en camino', texto().includes('vienen 12.000'));
    pulsa('[data-cargar=falta]'); ok('no propone pedir dos veces lo mismo', marcados() === 2 && !q('[data-pedir="Latas vacías OL-120"]').checked);
    pulsa('[data-cargar=habitual]'); ok('el pedido habitual se puede cambiar', marcados() === 2 && pide('Cajas de cartón') === 2000);
    ir('inicio'); ok('el inicio dice que ya viene', texto().includes('Vienen 12.000'));
    ir('entrada'); ok('la entrada sale rellena con lo pedido', q('[name=producto]').value === 'Latas vacías OL-120' && q('[name=recibido]').value === '12000');
    pulsa('[data-hacer=guardarEntrada]'); ir('pedido');
    ok('al recibirlo sube el stock: 6.600 + 12.000 = 18.600', texto().includes('Quedan 18.600 ud') && !texto().includes('vienen 12.000'));

    panel.cambiar({ medida: 'importe', mercado: 'todo', producto: -1, pais: -1, vista: 'mundo' });
    const total = panel.sumar(panel.elegir());
    ok('ventas del año: ' + Math.round(total), Math.round(total) === __TOTAL__);
    let huecos = 0;
    for (let p = -1; p < 8; p++) for (let c = -1; c < 14; c++) for (const m of ['importe', 'latas', 'margen']) {
      panel.cambiar({ producto: p, pais: c, medida: m });
      if (/NaN|undefined|Infinity/.test(q('#panel').innerHTML)) huecos++;
    }
    ok('405 combinaciones de filtros sin valores rotos (' + huecos + ')', huecos === 0);
    ok('sin desbordes a lo ancho', document.documentElement.scrollWidth <= innerWidth);
  } catch (e) { pasos.push('FALLO ' + e.stack); }
  const p = document.createElement('pre'); p.id = 'informe'; p.textContent = [...pasos, 'Errores: ' + JSON.stringify(fallos)].join('\\n'); document.body.replaceChildren(p);
})()</script>"""


def probar(ancho, total):
    vigilar = "<script>window.fallos=[];addEventListener('error',(e)=>fallos.push(e.message+' '+e.lineno));</script>"
    html = WEB.read_text(encoding="utf8").replace("<body>", "<body>" + vigilar)
    dom = ejecutar_edge(html.replace("</body>", PRUEBAS.replace("__TOTAL__", str(total)) + "</body>"), f"--window-size={ancho},900", "--dump-dom")
    inicio = dom.find('<pre id="informe">')
    print(f"--- {ancho} px\n" + (dom[inicio + 18:dom.find("</pre>", inicio)] if inicio >= 0 else "SIN RESPUESTA " + dom[-300:]))


def ventas_ultimo_anio():
    d = json.loads((Path(__file__).parent / "datos.json").read_text(encoding="utf8"))
    lineas = [d["lineas"][i:i + 5] for i in range(0, len(d["lineas"]), 5)]
    return round(sum(n * d["latasPorCaja"] * precio / 100 for dia, _, _, n, precio in lineas if dia >= d["corte"]))


def capturar_movil():
    """La web dentro de un marco de 390 px, el ancho de un móvil normal."""
    for seccion in ("inicio", "hoy", "pantallas", "casos", "datos", "modelo"):
        marco = f'<body style="margin:0"><iframe src="{WEB.as_uri()}#{seccion}" style="border:0;width:390px;height:1700px"></iframe>'
        ejecutar_edge(marco, "--force-prefers-reduced-motion", "--window-size=500,1900", f"--screenshot={SALIDA / f'movil-{seccion}.png'}")
    tiras = [Image.open(SALIDA / f"movil-{s}.png").convert("RGB").crop((0, 0, 390, 1700)) for s in ("inicio", "hoy", "pantallas", "casos", "datos", "modelo")]
    junta = Image.new("RGB", (400 * len(tiras), 1700), "#888888")
    for i, tira in enumerate(tiras):
        junta.paste(tira, (400 * i, 0))
    junta.save(SALIDA / "movil.png")


if __name__ == "__main__":
    for ancho in (1400, 500):
        probar(ancho, ventas_ultimo_anio())
    if not sys.argv[1:]:
        capturar_movil()
    for nombre in sys.argv[1:] or VISTAS:
        selector, ancho, alto, preparar = VISTAS[nombre]
        capturar(SALIDA / f"{nombre}.png", selector, ancho, alto, preparar, escala=1, fondo="#fbf6ec")
    print(SALIDA)
