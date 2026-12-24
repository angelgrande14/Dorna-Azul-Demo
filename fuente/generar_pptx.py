"""Genera demo_conservera.pptx con los mismos datos que la web. Textos, tablas y gráficos son editables."""
import json
import re
from datetime import date, timedelta
from decimal import ROUND_HALF_UP, Decimal
from pathlib import Path

from lxml import etree
from pptx import Presentation
from pptx.chart.data import CategoryChartData
from pptx.dml.color import RGBColor
from pptx.enum.chart import XL_CHART_TYPE, XL_LABEL_POSITION, XL_LEGEND_POSITION, XL_MARKER_STYLE
from pptx.enum.dml import MSO_LINE
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.opc.constants import RELATIONSHIP_TYPE as RT
from pptx.oxml.ns import qn
from pptx.util import Inches, Pt

from capturas import TEMPORAL, capturar

AQUI = Path(__file__).parent
SALIDA = AQUI.parent / "demo_conservera.pptx"
DATOS = json.loads((AQUI / "datos.json").read_text(encoding="utf8"))
IMAGENES = TEMPORAL / "pptx"

NAVY, MAR, ROJO, VERDE, AMARILLO, GRIS, TEXTO, SUAVE, CREMA = (
    RGBColor.from_string(c) for c in ("0B2A4A", "2A7FB8", "C63D31", "1F7D53", "F2B233", "8FA3B3", "17293A", "51667A", "FBF6EC"))
BLANCO = RGBColor(255, 255, 255)
AVISO = "Cifras inventadas para la demo"


def es(n, dec=0):
    # redondea la mitad hacia arriba, igual que la web; round() de Python no lo hace
    n = Decimal(repr(round(n, 6))).quantize(Decimal(1).scaleb(-dec), ROUND_HALF_UP)
    return f"{n:,.{dec}f}".replace(",", "_").replace(".", ",").replace("_", ".")


# ---------- cifras ----------
def leer_ventas():
    inicio = date.fromisoformat(DATOS["inicio"])
    filas = []
    for i in range(0, len(DATOS["lineas"]), 5):
        dia, cliente, producto, cajas, precio = DATOS["lineas"][i:i + 5]
        periodo = int(dia >= DATOS["corte"])
        latas = cajas * DATOS["latasPorCaja"]
        importe = latas * precio / 100
        cuando = inicio + timedelta(days=dia)
        filas.append(dict(periodo=periodo, pais=DATOS["clientes"][cliente][1], producto=producto, latas=latas, importe=importe,
                          margen=importe - latas * DATOS["productos"][producto]["coste"][periodo],
                          mes=cuando.month % 12, semana=cuando.weekday()))
    return filas


VENTAS = leer_ventas()
ACTUAL = [v for v in VENTAS if v["periodo"]]
PRODUCTOS = [p["corto"] for p in DATOS["productos"]]
PAISES = [p["nombre"] for p in DATOS["paises"]]


def sumar(filas, clave, medida, cuantos):
    r = [0] * cuantos
    for v in filas:
        r[v[clave]] += v[medida]
    return r


# ---------- piezas ----------
def preparar_plantilla():
    prs = Presentation()
    ancho_previo = prs.slide_width
    prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)
    maestro = prs.slide_master
    for diseno in list(prs.slide_layouts):
        if diseno.name not in ("Title Only", "Blank"):
            prs.slide_layouts.remove(diseno)
    for hoja in [maestro, *prs.slide_layouts]:
        for forma in hoja.placeholders:
            izq, ancho = forma.left, forma.width
            forma.left, forma.width = int(izq * prs.slide_width / ancho_previo), int(ancho * prs.slide_width / ancho_previo)
            if forma.placeholder_format.type == 1:
                forma.left, forma.top, forma.width, forma.height = Inches(0.6), Inches(0.38), Inches(12.13), Inches(0.85)

    tema = maestro.part.part_related_by(RT.THEME)
    xml = tema.blob.decode("utf8")
    fuentes = iter(("Georgia", "Segoe UI"))
    xml = re.sub(r'(<a:(?:major|minor)Font>\s*<a:latin typeface=")[^"]*', lambda m: m.group(1) + next(fuentes), xml)
    for nombre, color in dict(dk2=NAVY, accent1=MAR, accent2=ROJO, accent3=VERDE, accent4=AMARILLO, accent5=NAVY, accent6=GRIS).items():
        xml = re.sub(rf"<a:{nombre}>.*?</a:{nombre}>", f'<a:{nombre}><a:srgbClr val="{color}"/></a:{nombre}>', xml, flags=re.S)
    tema._blob = xml.encode("utf8")

    nivel = maestro.element.find(".//" + qn("p:titleStyle") + "/" + qn("a:lvl1pPr"))
    nivel.set("algn", "l")
    letra = nivel.find(qn("a:defRPr"))
    letra.set("sz", "3000")
    letra.set("b", "1")
    for relleno in letra.findall(qn("a:solidFill")):
        letra.remove(relleno)
    letra.insert(0, etree.fromstring(f'<a:solidFill xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:srgbClr val="{NAVY}"/></a:solidFill>'))
    maestro.background.fill.solid()
    maestro.background.fill.fore_color.rgb = CREMA
    for forma in maestro.placeholders:
        if forma.placeholder_format.type == 1:
            forma.text_frame.margin_left = 0
    return prs


class Lamina:
    def __init__(self, prs, titulo, notas, aviso=AVISO):
        self.s = prs.slides.add_slide(prs.slide_layouts.get_by_name("Title Only"))
        self.s.shapes.title.text = titulo
        self.s.shapes.title.text_frame.vertical_anchor = MSO_ANCHOR.MIDDLE
        self.s.notes_slide.notes_text_frame.text = notas
        if aviso:
            self.texto(aviso, 0.6, 7.02, 8, 0.32, 12, SUAVE)

    def texto(self, parrafos, x, y, w, h, tam=18, color=TEXTO, negrita=False, alinear=None, fuente=None, espacio=0, ancla=MSO_ANCHOR.TOP):
        marco = self.s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h)).text_frame
        marco.word_wrap, marco.vertical_anchor = True, ancla
        marco.margin_left = marco.margin_right = marco.margin_top = marco.margin_bottom = 0
        for i, parrafo in enumerate([parrafos] if isinstance(parrafos, str) else parrafos):
            p = marco.paragraphs[0] if i == 0 else marco.add_paragraph()
            p.space_after = Pt(espacio)
            if alinear:
                p.alignment = alinear
            for j, trozo in enumerate(parrafo.split("**")):
                if trozo:
                    r = p.add_run()
                    r.text, r.font.size, r.font.bold, r.font.color.rgb = trozo, Pt(tam), negrita or j % 2 == 1, color
                    if fuente:
                        r.font.name = fuente
        return marco

    def imagen(self, ruta, x, y, w=None, h=None, alt=""):
        pic = self.s.shapes.add_picture(str(ruta), Inches(x), Inches(y), Inches(w) if w else None, Inches(h) if h else None)
        pic._element.nvPicPr.cNvPr.set("descr", alt)
        return pic

    def bloque(self, x, y, w, h, color, forma=MSO_SHAPE.RECTANGLE):
        b = self.s.shapes.add_shape(forma, Inches(x), Inches(y), Inches(w), Inches(h))
        b.fill.solid()
        b.fill.fore_color.rgb = color
        b.line.fill.background()
        b.shadow.inherit = False
        return b

    def contraste(self, hoy, con_app, x, y, w, tam=17, alto=1.2):
        for i, (titulo, texto, color) in enumerate((("Hoy, creemos", hoy, ROJO), ("Con la app", con_app, VERDE))):
            arriba = y + i * (alto + 0.2)
            self.bloque(x, arriba, 0.07, alto, color)
            self.texto([f"**{titulo}**", texto], x + 0.24, arriba, w - 0.24, alto, tam, ancla=MSO_ANCHOR.MIDDLE)

    def cifra(self, numero, texto, x, y, w, color=NAVY):
        self.texto(numero, x, y, w, 0.62, 34, color, True)
        self.texto(texto, x, y + 0.6, w, 0.6, 15, SUAVE)

    def grafico(self, tipo, categorias, series, x, y, w, h, colores, formato="#,##0", etiquetas=True, leyenda=False, hueco=45, tam=14, titulo=None):
        datos = CategoryChartData()
        datos.categories = categorias
        for nombre, valores in series:
            datos.add_series(nombre, valores)
        g = self.s.shapes.add_chart(tipo, Inches(x), Inches(y), Inches(w), Inches(h), datos).chart
        g.font.size, g.font.color.rgb = Pt(tam), TEXTO
        g.has_title = bool(titulo)
        if titulo:
            g.chart_title.text_frame.text = titulo
            letra = g.chart_title.text_frame.paragraphs[0].runs[0].font
            letra.size, letra.bold, letra.color.rgb, letra.name = Pt(16), True, NAVY, "Segoe UI"
        g.has_legend = leyenda
        if leyenda:
            g.legend.position, g.legend.include_in_layout, g.legend.font.size = XL_LEGEND_POSITION.TOP, False, Pt(tam)
        barras = tipo in (XL_CHART_TYPE.BAR_CLUSTERED, XL_CHART_TYPE.COLUMN_CLUSTERED)
        eje = g.value_axis
        eje.has_major_gridlines = not (barras and etiquetas)
        if eje.has_major_gridlines:
            eje.major_gridlines.format.line.color.rgb = RGBColor.from_string("DDE5EB")
        eje.visible = not (barras and etiquetas)
        eje.tick_labels.number_format, eje.tick_labels.number_format_is_linked = formato, False
        eje.format.line.fill.background()
        g.category_axis.format.line.color.rgb = GRIS
        g.category_axis.has_major_gridlines = False
        if tipo == XL_CHART_TYPE.BAR_CLUSTERED:
            g.category_axis.reverse_order = True
        trama = g.plots[0]
        if barras:
            trama.gap_width = hueco
            eje.minimum_scale = 0
            if tipo == XL_CHART_TYPE.BAR_CLUSTERED:
                eje.maximum_scale = max(v for _, valores in series for v in valores) * 1.18
            if etiquetas:
                trama.has_data_labels = True
                e = trama.data_labels
                e.number_format, e.number_format_is_linked, e.position, e.font.size, e.font.bold = formato, False, XL_LABEL_POSITION.OUTSIDE_END, Pt(tam), True
        for serie, color in zip(trama.series, colores):
            if barras:
                serie.format.fill.solid()
                serie.format.fill.fore_color.rgb = color
            else:
                serie.format.line.color.rgb, serie.format.line.width, serie.smooth = color, Pt(2.75), False
                serie.marker.style = XL_MARKER_STYLE.NONE
        return g

    def tabla(self, filas, x, y, w, anchos, alto_fila=0.42, tam=14, izquierda=1):
        t = self.s.shapes.add_table(len(filas), len(filas[0]), Inches(x), Inches(y), Inches(w), Inches(alto_fila * len(filas))).table
        t._tbl.tblPr.set("bandRow", "0")
        for c, parte in enumerate(anchos):
            t.columns[c].width = Inches(w * parte / sum(anchos))
        for f, fila in enumerate(filas):
            t.rows[f].height = Inches(alto_fila)
            for c, valor in enumerate(fila):
                celda = t.cell(f, c)
                texto, fondo, tinta = valor if isinstance(valor, tuple) else (valor, None, None)
                celda.vertical_anchor = MSO_ANCHOR.MIDDLE
                celda.margin_top = celda.margin_bottom = Inches(0.02)
                celda.margin_left, celda.margin_right = Inches(0.09), Inches(0.04)
                celda.fill.solid()
                celda.fill.fore_color.rgb = NAVY if f == 0 else (fondo or BLANCO)
                p = celda.text_frame.paragraphs[0]
                p.alignment = PP_ALIGN.LEFT if c < izquierda else PP_ALIGN.CENTER
                r = p.add_run()
                r.text, r.font.size, r.font.bold = texto, Pt(tam), f == 0 or c == 0
                r.font.color.rgb = BLANCO if f == 0 else (tinta or TEXTO)
        return t


def pintar_punto(serie, indice, color):
    punto = serie.points[indice].format.fill
    punto.solid()
    punto.fore_color.rgb = color


def azul(t):
    a, b, c = (232, 243, 249), (104, 167, 206), (16, 66, 105)
    desde, hasta, u = (a, b, t * 2) if t < 0.5 else (b, c, (t - 0.5) * 2)
    return RGBColor(*(round(p + (q - p) * u) for p, q in zip(desde, hasta)))


def sacar_imagenes():
    IMAGENES.mkdir(parents=True, exist_ok=True)
    pulsa = "const pulsa = (s) => document.querySelector(s).dispatchEvent(new MouseEvent('click', {bubbles: true}));"
    r = {
        "lata": capturar(IMAGENES / "lata.png", "#lata-portada", 560, 400, escala=3),
        "hoy": capturar(IMAGENES / "hoy.png", "#mapa-hoy", 1600, 745, escala=2),
        "app": capturar(IMAGENES / "app.png", "#mapa-app", 1600, 745, escala=2),
        "retirada": capturar(IMAGENES / "retirada.png", "#retirada-dibujo", 784, 540, escala=3),
        "mundo": capturar(IMAGENES / "mundo.png", "#mapa", 860, 450, pulsa + "document.querySelector('#mapa').style.width='860px'; pulsa('[data-grupo=vista] [data-valor=mundo]');", escala=3),
        "modelo": capturar(IMAGENES / "modelo.png", "#modelo-svg", 816, 510, escala=3),
    }
    for p in ("inicio", "entrada", "ficha", "salida", "pesaje", "recuento", "descuadres"):
        r[p] = capturar(IMAGENES / f"{p}.png", ".telefono", 376, 740, pulsa + f"pulsa('#lista-pantallas [data-valor=\"{p}\"]');", escala=2)
    marcar = pulsa + "pulsa('#lista-pantallas [data-valor=pedido]'); pulsa('[data-cargar=falta]');"
    resumir = marcar + "pulsa('[data-hacer=verResumen]');"
    recibir = resumir + "pulsa('[data-hacer=confirmarPedido]'); pulsa('#lista-pantallas [data-valor=entrada]');"
    for nombre, pasos in (("marcar", marcar), ("resumir", resumir), ("recibir", recibir)):
        r[nombre] = capturar(IMAGENES / f"{nombre}.png", ".telefono", 376, 740, pasos, escala=2)
    return r


# ---------- láminas ----------
def portada(prs, img):
    l = Lamina(prs, "Que el almacén deje de vivir en papeles", "Es una idea de partida, no una app terminada. Lo que buscamos hoy es que nos digas qué encaja y qué no.", aviso=None)
    l.s.background.fill.solid()
    l.s.background.fill.fore_color.rgb = NAVY
    t = l.s.shapes.title
    t.left, t.top, t.width, t.height = Inches(0.8), Inches(1.35), Inches(6.2), Inches(2.4)
    letra = t.text_frame.paragraphs[0].runs[0].font
    letra.size, letra.color.rgb = Pt(46), BLANCO
    l.texto("Una idea para apuntar cada entrada y cada salida una sola vez, contar por zonas sin parar la planta y sacarle partido a los datos.", 0.8, 3.95, 5.7, 1.4, 20, RGBColor.from_string("D3E3EE"))
    l.texto("Demo: Dorna Azul no existe y todas las cifras son inventadas.", 0.8, 5.55, 5.9, 0.4, 14, RGBColor.from_string("B6CDDC"))
    l.imagen(img["lata"], 7.0, 1.2, w=5.75, alt="Lata de conservas Dorna Azul con una etiqueta QR")
    for i in range(4):
        l.bloque(0, 6.62 + i * 0.2, 13.333, 0.1, BLANCO)


def mapas(prs, img):
    l = Lamina(prs, "Así nos imaginamos el trabajo hoy", "Lo del signo de interrogación es suposición nuestra. Pregunta: ¿qué paso no es así? ¿Falta alguno?", aviso="«?» = suposición nuestra. Las horas también lo son.")
    l.imagen(img["hoy"], 0.6, 1.25, w=12.13, alt="Mapa del proceso actual en nueve pasos, con papel y Excel")
    l = Lamina(prs, "El mismo recorrido con la app", "Los pasos son los mismos. Lo que cambia es que se apunta en el momento, con el móvil, y nadie lo vuelve a copiar.", aviso="Las horas son una suposición nuestra")
    l.imagen(img["app"], 0.6, 1.25, w=12.13, alt="Mapa del proceso con la app en nueve pasos")


def horas(prs):
    hoy, con_app = 15 * 8 * 12, round(0.5 * 220 + 15 * 8)
    l = Lamina(prs, f"Recontar puede costar {es(hoy)} horas al año", "Pregunta: ¿cuántos sois contando y cada cuánto? En la web se pueden mover estos números en el momento.", aviso="Cálculo con supuestos nuestros, no con datos de la empresa")
    g = l.grafico(XL_CHART_TYPE.BAR_CLUSTERED, ["Hoy", "Con la app"], [("Horas al año", [hoy, con_app])], 0.6, 1.5, 7.6, 3.6, [ROJO], tam=20)
    pintar_punto(g.plots[0].series[0], 1, VERDE)
    l.cifra(f"{es(hoy - con_app)} h", "al año para dedicar a otra cosa", 0.6, 5.35, 3.6, VERDE)
    l.cifra("12 → 1", "días al año con todos contando", 4.7, 5.35, 3.6, VERDE)
    l.texto(["**De dónde sale**", "Hoy: 15 personas, 8 horas, una vez al mes.", "Con la app: una persona cuenta una zona, 30 minutos al día, 220 días al año.",
             "Se mantiene un recuento general al año."], 8.8, 1.75, 3.9, 3.8, 18, espacio=11)


def pantallas(prs, img):
    grupos = [
        ("Pedir lo que falta, sin hacer cuentas", "Se puede empezar por lo que falta, por el último pedido o por el habitual, y cambiar lo que haga falta. Lo que ya viene en camino no se vuelve a proponer. Pregunta: ¿quién hace los pedidos y cómo decide cuánto?",
         [("marcar", "**1. Marcar.** Lo que falta ya sale propuesto"), ("resumir", "**2. Pedir.** Un resumen para cada proveedor"), ("recibir", "**3. Recibir.** La entrada ya viene rellena")]),
        ("Apuntar es escanear y confirmar", "Entrada: se elige proveedor y propone lo de la última vez. Debajo del QR se lee a qué sitio va el palet y qué tipo de producto es; lo demás está en la app. Mejor enseñarlo tocando la web.",
         [("inicio", "**Inicio.** Lo urgente, arriba"), ("entrada", "**Entrada.** Propone lo de la última vez"), ("ficha", "**Palet.** Qué lleva y qué ha pasado"), ("salida", "**Salida.** Cuánto y a dónde")]),
        ("Comprobar sin hojas ni calculadora", "En el recuento no se enseña la cifra esperada a propósito, para que se cuente de verdad.",
         [("pesaje", "**Pesaje.** Avisa si una lata se sale"), ("recuento", "**Recuento.** Sin ver lo esperado"), ("descuadres", "**Descuadres.** Solo lo que no coincide")]),
    ]
    for titulo, notas, lista in grupos:
        l = Lamina(prs, titulo, notas, aviso="Datos de ejemplo")
        w, hueco = 2.52, 3.03
        x0 = (13.333 - hueco * (len(lista) - 1) - w) / 2
        for i, (clave, pie) in enumerate(lista):
            l.imagen(img[clave], x0 + i * hueco, 1.3, w=w, alt=f"Pantalla de la app: {clave}")
            l.texto(pie, x0 + i * hueco - 0.2, 6.36, w + 0.4, 0.62, 15, alinear=PP_ALIGN.CENTER)


def casos(prs, img):
    r = DATOS["retirada"]
    clientes = {e["cliente"] for f in r["fabricados"] for e in f["envios"]}
    l = Lamina(prs, "Un lote sale mal: a quién hay que llamar", "Un cliente avisa de un problema. Se busca el lote de mejillón y se ve qué se fabricó con él, a quién se vendió y qué queda en casa.")
    l.contraste("Se reconstruye a mano, albarán por albarán.", "Se busca el lote y sale la lista de clientes.", 0.6, 1.5, 4.0)
    l.cifra(str(len(clientes)), "clientes que avisar", 0.6, 4.4, 1.9)
    l.cifra(str(len({DATOS["clientes"][c][1] for c in clientes})), "países", 2.75, 4.4, 1.6)
    l.cifra(es(sum(f["almacen"] for f in r["fabricados"])), "latas que siguen aquí, por bloquear", 0.6, 5.65, 3.9)
    l.imagen(img["retirada"], 5.0, 1.45, w=7.75, alt="Del lote de mejillón a los clientes que lo han recibido")

    pesos = [115.4, 115.1, 116, 115.6, 114.9, 115.8, 109.2, 115.3, 115.7, 116.2, 115, 115.5, 114.8, 121.3, 115.9, 115.2, 114.7, 115.6, 115.4, 115.1]
    objetivo, margen = 115, 0.03
    fuera = [i for i, p in enumerate(pesos) if abs(p - objetivo) > objetivo * margen]
    l = Lamina(prs, f"La media sale bien y hay {len(fuera)} latas mal", "Pregunta: ¿se pesa la lata llena, el neto o el escurrido? ¿Cuántas por lote? El margen lo tiene que poner calidad.")
    g = l.grafico(XL_CHART_TYPE.LINE_MARKERS, [str(i + 1) for i in range(len(pesos))],
                  [("Peso de cada lata (g)", pesos), ("Mínimo", [objetivo * (1 - margen)] * 20), ("Máximo", [objetivo * (1 + margen)] * 20)],
                  0.6, 1.4, 7.9, 5.35, [MAR, VERDE, VERDE], formato="0", leyenda=True)
    g.value_axis.minimum_scale, g.value_axis.maximum_scale, g.value_axis.major_unit = 107, 123, 4
    puntos, *limites = g.plots[0].series
    puntos.format.line.fill.background()
    puntos.marker.style, puntos.marker.size = XL_MARKER_STYLE.CIRCLE, 10
    puntos.marker.format.fill.solid()
    puntos.marker.format.fill.fore_color.rgb = MAR
    for limite in limites:
        limite.format.line.dash_style = MSO_LINE.DASH
    for i in fuera:
        marca = puntos.points[i].marker
        marca.style, marca.size = XL_MARKER_STYLE.CIRCLE, 14
        marca.format.fill.solid()
        marca.format.fill.fore_color.rgb = ROJO
        etiqueta = puntos.points[i].data_label
        etiqueta.position = XL_LABEL_POSITION.ABOVE if pesos[i] > objetivo else XL_LABEL_POSITION.BELOW
        texto = etiqueta.text_frame
        texto.text = f"{es(pesos[i], 1)} g"
        letra = texto.paragraphs[0].runs[0].font
        letra.size, letra.bold, letra.color.rgb = Pt(15), True, ROJO
    l.contraste("Se anota la media, y con la media las latas malas no se ven.", "Avisa si se sale la media o una sola lata, y retiene el lote.", 9.0, 1.6, 3.75, alto=1.45)
    l.cifra(f"{es(sum(pesos) / len(pesos), 1)} g", f"de media. El objetivo son {objetivo} g, ±3 %", 9.0, 5.2, 3.75)

    hoy = date(2026, 12, 24)
    dia = lambda n: (lambda f: f"{f.day} {'ene feb mar abr may jun jul ago sep oct nov dic'.split()[f.month - 1]}")(hoy + timedelta(days=n))
    materiales = [("Aceite de oliva", "l", 1850, 62, 900), ("Cajas de cartón", "ud", 4200, 120, 1500), ("Vinagre", "l", 900, 18, 300), ("Latas vacías RR-125", "ud", 96000, 1600, 30000)]
    caducan = [("Pimentón", 19, 340), ("Sardina congelada", 35, 1050), ("Mejillón cocido", 58, 3100), ("Pulpo congelado", 96, 4200)]
    l = Lamina(prs, "Que nada caduque ni falte", "La app avisa con tiempo de qué pedir y qué usar primero. En la web se pueden adelantar los días para ver qué pasaría.", aviso=f"{AVISO}. Fecha de ejemplo: 24 de diciembre de 2026")
    alerta = RGBColor.from_string("FBE3AD")
    l.texto("**Lo que se acaba**", 0.6, 1.4, 6, 0.4, 19, NAVY)
    l.tabla([["Material", "Queda", "Gasto diario", "Pedir antes del"]] + [
        [n, f"{es(hay)} {u}", f"{es(uso)} {u}", (dia((hay - minimo) // uso), alerta if (hay - minimo) / uso < 25 else None, TEXTO)] for n, u, hay, uso, minimo in materiales],
        0.6, 1.88, 7.0, [2.3, 1.4, 1.5, 1.9], 0.5, 15)
    l.texto("**Lo que caduca**", 8.0, 1.4, 4.7, 0.4, 19, NAVY)
    l.tabla([["Producto", "Vale", "Caduca el"]] + [[n, f"{es(v)} €", (dia(d), alerta if d < 40 else None, TEXTO)] for n, d, v in caducan], 8.0, 1.88, 4.73, [2.2, 1, 1.2], 0.5, 15)
    l.contraste("Se descubre cuando ya ha caducado, o cuando falta en plena producción.", "Avisa con tiempo de qué usar primero y qué pedir.", 0.6, 4.75, 12, alto=0.9)


def paises(prs, img):
    ventas = sumar(ACTUAL, "pais", "importe", len(PAISES))
    total, fuera = sum(ventas), sum(ventas[1:])
    orden = sorted(range(1, len(PAISES)), key=lambda i: -ventas[i])
    l = Lamina(prs, f"El {es(fuera / total * 100)} % de las ventas sale fuera de España", f"{PAISES[orden[0]]} es quien más compra. En la web se puede tocar un país y ver solo lo suyo.")
    l.imagen(img["mundo"], 0.6, 1.45, w=7.75, alt="Mapa mundial de ventas por país")
    l.cifra(f"{es(total / 1e6, 2)} M €", "vendidos en 12 meses", 0.6, 5.7, 2.6)
    l.cifra(f"{es(sum(v['latas'] for v in ACTUAL) / 1e6, 2)} M", "de latas", 3.4, 5.7, 2)
    l.cifra(f"{es(ventas[orden[0]] / fuera * 100)} %", f"de la exportación va a {PAISES[orden[0]]}", 5.6, 5.7, 2.9)
    l.grafico(XL_CHART_TYPE.BAR_CLUSTERED, [PAISES[i] for i in orden], [("Miles de euros", [round(ventas[i] / 1000) for i in orden])], 8.6, 1.35, 4.3, 5.6, [MAR], titulo="Exportación (miles de €)", tam=13)

    l = Lamina(prs, "Cada país compra cosas distintas", "Sirve para saber qué ofrecer a cada uno y qué fabricar antes de cada pedido grande.", aviso=f"{AVISO}. Reparto de las ventas de cada país, en %; cada fila suma 100")
    filas = [["", *PRODUCTOS]]
    for i in [0, *orden[:9]]:
        reparto = [v / ventas[i] for v in sumar([v for v in ACTUAL if v["pais"] == i], "producto", "importe", len(PRODUCTOS))]
        filas.append([PAISES[i], *((f"{es(v * 100)} %" if v else "", azul(min(1, v / 0.45)), BLANCO if v / 0.45 > 0.52 else NAVY) for v in reparto)])
    l.tabla(filas, 0.6, 1.45, 12.13, [1.75] + [1.25] * 8, 0.49, 14)


def cuando(prs):
    dias = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"]
    ventas = sumar(ACTUAL, "semana", "importe", 5)
    total = sum(ventas)
    a, b = sorted(sorted(range(5), key=lambda i: -ventas[i])[:2])
    l = Lamina(prs, f"{dias[a]} y {dias[b].lower()} concentran el {es((ventas[a] + ventas[b]) / total * 100)} % de lo que sale", "Con esto se puede preparar la carga el día antes y repartir mejor a la gente. También se ve la campaña de Navidad.")
    g = l.grafico(XL_CHART_TYPE.COLUMN_CLUSTERED, dias, [("% de las ventas", [v / total * 100 for v in ventas])], 0.6, 1.4, 5.3, 5.4, [GRIS], formato='0" %"', titulo="Ventas por día de la semana")
    for i in (a, b):
        pintar_punto(g.plots[0].series[0], i, MAR)
    meses = ["dic", "ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov"]
    series = [(nombre, [round(v / 1000) for v in sumar([v for v in VENTAS if v["periodo"] == p], "mes", "importe", 12)]) for nombre, p in (("Últimos 12 meses", 1), ("Año anterior", 0))]
    g = l.grafico(XL_CHART_TYPE.LINE, meses, series, 6.3, 1.4, 6.45, 5.4, [MAR, GRIS], leyenda=True, titulo="Ventas por mes (miles de €)")
    g.value_axis.minimum_scale = 0
    g.plots[0].series[1].format.line.dash_style = MSO_LINE.DASH


def rentabilidad(prs):
    n = len(PRODUCTOS)
    latas, importe, margen = (sumar(ACTUAL, "producto", m, n) for m in ("latas", "importe", "margen"))
    antes = [v for v in VENTAS if not v["periodo"]]
    importe0, margen0 = (sumar(antes, "producto", m, n) for m in ("importe", "margen"))
    por_latas, por_dinero = sorted(range(n), key=lambda i: -latas[i]), sorted(range(n), key=lambda i: -margen[i])
    top = por_latas[0]
    puesto = por_dinero.index(top) + 1
    if puesto == 1:
        raise SystemExit("El producto más vendido es también el que más deja: hay que reescribir esta lámina")
    cae = min(range(n), key=lambda i: margen[i] / importe[i] - margen0[i] / importe0[i])
    caro = max(range(n), key=lambda i: margen[i] / latas[i])
    l = Lamina(prs, "Lo que más se vende no es lo que más deja", "Para esto hace falta saber el coste de cada producto. Pregunta: ¿lo tenéis calculado?")
    for i, (titulo, orden, valores, color) in enumerate((("Latas vendidas (miles)", por_latas, latas, MAR), ("Dinero que deja (miles de €)", por_dinero, margen, VERDE))):
        g = l.grafico(XL_CHART_TYPE.BAR_CLUSTERED, [PRODUCTOS[j] for j in orden], [(titulo, [round(valores[j] / 1000) for j in orden])], 0.6 + i * 4.35, 1.4, 4.2, 5.45, [color], titulo=titulo)
        pintar_punto(g.plots[0].series[0], orden.index(top), ROJO)
    l.texto([f"**{PRODUCTOS[top]}:** el n.º 1 en latas y el n.º {puesto} en dinero. Deja {es(margen[top] / latas[top], 2)} € por lata.",
             f"**{PRODUCTOS[caro]}:** se vende poco, pero deja {es(margen[caro] / latas[caro], 2)} € por lata.",
             f"**{PRODUCTOS[cae]}:** su margen ha bajado {es((margen0[cae] / importe0[cae] - margen[cae] / importe[cae]) * 100, 1)} puntos en un año porque ha subido el coste.",
             f"**5 céntimos más** en cada lata de {PRODUCTOS[top].lower()} serían {es(latas[top] * 0.05)} € al año, si se vendiera lo mismo."], 9.45, 1.65, 3.35, 5, 17, espacio=14)


def modelo(prs, img):
    l = Lamina(prs, "Qué guarda la app por dentro", "No hace falta entrar en detalle. La idea: nadie escribe el stock a mano. Cada movimiento queda con quién, cuándo y cuánto.", aviso=None)
    l.imagen(img["modelo"], 0.6, 1.45, w=8.6, alt="Esquema de los datos que guarda la app")
    l.texto(["**El stock no lo escribe nadie.** Sale de sumar lo que entra y restar lo que sale.", "**Nada se borra.** Si hay un error, se añade un ajuste con su motivo.",
             "**La etiqueta se lee sin móvil.** Debajo del QR pone a qué sitio va y qué tipo de producto es.", "**El lote une todo.** Del mejillón que entra a la lata que se vende."], 9.6, 1.6, 3.15, 5, 17, espacio=16)


def cierre(prs):
    l = Lamina(prs, "Qué nos falta saber y cómo lo probaríamos", "Apunta las respuestas: son la base de la siguiente versión.", aviso=None)
    l.texto("**Preguntas para ti**", 0.6, 1.5, 6, 0.45, 21, NAVY)
    preguntas = ["¿Qué pasos del primer mapa no son así?", "¿Quién hace los pedidos y cómo decide cuánto?", "¿Se apuntan los consumos y las mermas?", "¿Se pesa la lata llena, el neto o el escurrido?", "¿Se recuenta todo o solo el producto terminado?", "¿Cuántos contáis y cada cuánto?", "¿Qué dato te gustaría tener y hoy no tienes?"]
    for i, p in enumerate(preguntas):
        c = l.bloque(0.6, 2.13 + i * 0.7, 0.46, 0.46, NAVY, MSO_SHAPE.OVAL)
        c.text_frame.margin_left = c.text_frame.margin_right = 0
        c.text_frame.text = str(i + 1)
        parrafo = c.text_frame.paragraphs[0]
        parrafo.alignment = PP_ALIGN.CENTER
        parrafo.runs[0].font.size, parrafo.runs[0].font.bold, parrafo.runs[0].font.color.rgb = Pt(15), True, BLANCO
        l.texto(p, 1.25, 2.13 + i * 0.7, 5.5, 0.46, 18, ancla=MSO_ANCHOR.MIDDLE)
    l.texto("**Una prueba pequeña**", 7.4, 1.5, 5.3, 0.45, 21, NAVY)
    pasos = ["**Una sola zona.** El resto sigue como siempre.", "**En paralelo con Excel.** Si falla, no se pierde nada.", "**Solo entradas, salidas y recuento.** Lo demás, después.", "**Se mide.** Tiempo de recuento y descuadres, antes y después."]
    for i, p in enumerate(pasos):
        l.bloque(7.4, 2.13 + i * 1.12, 0.07, 0.86, VERDE)
        l.texto(p, 7.65, 2.13 + i * 1.12, 5.05, 0.86, 18, ancla=MSO_ANCHOR.MIDDLE)


def main():
    img = sacar_imagenes()
    prs = preparar_plantilla()
    portada(prs, img)
    mapas(prs, img)
    horas(prs)
    pantallas(prs, img)
    casos(prs, img)
    paises(prs, img)
    cuando(prs)
    rentabilidad(prs)
    modelo(prs, img)
    cierre(prs)
    prs.core_properties.title = "Una idea para el almacén de la conservera"
    prs.core_properties.author = ""
    prs.save(SALIDA)
    print(f"{SALIDA.name}: {len(prs.slides)} láminas, {SALIDA.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
