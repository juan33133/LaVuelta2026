"""Procesado del archivo XML de una etapa (etapaEsquema.xml) y generación de la
altimetría de la etapa en formato SVG.

El perfil se construye con una polilínea cerrada (efecto suelo) cuyos vértices son los
puntos del trazado, con escalas horizontal (km) y vertical (m) y textos verticales con
los hitos de la etapa, marcados con un punto (verde los puertos y azul los sprints).

Uso: python xml2altimetria.py [archivoXML] [archivoSVG]
     por defecto lee etapaEsquema.xml y genera altimetria.svg

Basado en el ejemplo 02030-SVG.py de Juan Manuel Cueva Lovelle. Universidad de Oviedo
"""

import sys
import xml.etree.ElementTree as ET
from xml.sax.saxutils import escape


class Svg:
    """Genera un documento SVG con polilíneas, líneas, círculos y textos"""

    def __init__(self, ancho, alto):
        self.ancho = ancho
        self.alto = alto
        self.elementos = []

    def addPolyline(self, puntos, relleno, trazo, grosor):
        listaPuntos = " ".join(f"{x:.1f},{y:.1f}" for x, y in puntos)
        self.elementos.append(
            f'<polyline points="{listaPuntos}" fill="{relleno}" '
            f'stroke="{trazo}" stroke-width="{grosor}"/>\n')

    def addLine(self, x1, y1, x2, y2, trazo, grosor, discontinua=False):
        guiones = ' stroke-dasharray="4,4"' if discontinua else ""
        self.elementos.append(
            f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" '
            f'stroke="{trazo}" stroke-width="{grosor}"{guiones}/>\n')

    def addCircle(self, cx, cy, radio, relleno, trazo):
        self.elementos.append(
            f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{radio}" fill="{relleno}" '
            f'stroke="{trazo}" stroke-width="1"/>\n')

    def addText(self, x, y, texto, tamaño=12, rotacion=0, anclaje="start"):
        transformacion = f' transform="rotate({rotacion} {x:.1f} {y:.1f})"' if rotacion else ""
        self.elementos.append(
            f'<text x="{x:.1f}" y="{y:.1f}" font-family="Arial, Helvetica, sans-serif" '
            f'font-size="{tamaño}" text-anchor="{anclaje}"{transformacion}>'
            f"{escape(texto)}</text>\n")

    def escribir(self, nombreArchivo):
        with open(nombreArchivo, "w", encoding="utf-8") as archivo:
            archivo.write('<?xml version="1.0" encoding="UTF-8"?>\n')
            # Se dibuja en coordenadas de 1000 de ancho (viewBox) y se muestra a 640 px,
            # el ancho con el que se presenta en etapa.html
            anchoVisible = 640
            altoVisible = round(self.alto * anchoVisible / self.ancho, 1)
            archivo.write(f'<svg xmlns="http://www.w3.org/2000/svg" version="1.1" '
                          f'viewBox="0 0 {self.ancho} {self.alto}" '
                          f'width="{anchoVisible}" height="{altoVisible:g}">\n')
            archivo.writelines(self.elementos)
            archivo.write("</svg>\n")


class Etapa:
    """Lee los datos de altimetría de la etapa mediante expresiones XPath"""

    NAMESPACES = {"ns": "http://www.uniovi.es"}

    def __init__(self, nombreArchivo):
        try:
            self.raiz = ET.parse(nombreArchivo).getroot()
        except IOError:
            sys.exit(f"No se encuentra el archivo {nombreArchivo}")
        except ET.ParseError:
            sys.exit(f"Error procesando el archivo XML {nombreArchivo}")

    def texto(self, expresionXPath, elemento):
        encontrado = elemento.find(expresionXPath, self.NAMESPACES)
        return encontrado.text.strip() if encontrado is not None and encontrado.text else ""

    def numero(self, expresionXPath, elemento):
        return float(self.texto(expresionXPath, elemento))

    def nombre(self):
        return self.texto("./ns:nombre", self.raiz)

    def desnivel(self):
        """Devuelve el desnivel positivo de la etapa en metros"""
        return self.numero("./ns:desnivel", self.raiz)

    def distancia(self):
        """Devuelve la longitud de la etapa en kilómetros"""
        return self.numero("./ns:distancia", self.raiz)

    def perfil(self):
        """Devuelve la lista de pares (distancia en km, altitud en m) del trazado"""
        puntos = self.raiz.findall("./ns:recorridoEtapa/ns:trazado/ns:punto", self.NAMESPACES)
        return [(self.numero("./ns:distanciaInicio", punto), self.numero("./ns:altitud", punto))
                for punto in puntos]

    def hitos(self):
        """Devuelve la lista de (distancia, altitud, nombre, esPuerto) de los hitos"""
        hitos = self.raiz.findall("./ns:recorridoEtapa/ns:hitos/*", self.NAMESPACES)
        puertos = self.raiz.findall("./ns:recorridoEtapa/ns:hitos/ns:puertoMontaña", self.NAMESPACES)
        return [(self.numero("./ns:distanciaInicio", hito), self.numero("./ns:altitud", hito),
                 self.texto("./ns:nombre", hito), hito in puertos) for hito in hitos]


class Altimetria:
    """Convierte el perfil de la etapa en un dibujo SVG con escalas"""

    ANCHO, ALTO = 1000, 560
    MARGEN_IZQ, MARGEN_DER, MARGEN_SUP, MARGEN_INF = 70, 30, 210, 60

    def __init__(self, etapa):
        self.etapa = etapa
        self.perfil = etapa.perfil()
        self.distanciaMax = max(d for d, _ in self.perfil)
        self.altitudMax = (max(a for _, a in self.perfil) // 500 + 1) * 500

    def x(self, distancia):
        anchoUtil = self.ANCHO - self.MARGEN_IZQ - self.MARGEN_DER
        return self.MARGEN_IZQ + distancia / self.distanciaMax * anchoUtil

    def y(self, altitud):
        altoUtil = self.ALTO - self.MARGEN_SUP - self.MARGEN_INF
        return self.ALTO - self.MARGEN_INF - altitud / self.altitudMax * altoUtil

    def dibujarEscalas(self, svg):
        suelo = self.y(0)
        svg.addLine(self.x(0), suelo, self.x(self.distanciaMax), suelo, "black", 1)
        svg.addLine(self.x(0), suelo, self.x(0), self.y(self.altitudMax), "black", 1)
        for altitud in range(0, int(self.altitudMax) + 1, 500):
            svg.addLine(self.x(0) - 5, self.y(altitud), self.x(self.distanciaMax), self.y(altitud),
                        "grey", 0.5, discontinua=altitud > 0)
            svg.addText(self.x(0) - 10, self.y(altitud) + 4, f"{altitud} m", 11, anclaje="end")
        for distancia in range(0, int(self.distanciaMax) + 1, 20):
            svg.addLine(self.x(distancia), suelo, self.x(distancia), suelo + 5, "black", 1)
            svg.addText(self.x(distancia), suelo + 20, f"{distancia}", 11, anclaje="middle")
        svg.addText(self.x(self.distanciaMax), suelo + 45, "Distancia (km)", 12, anclaje="end")

    def dibujarPerfil(self, svg):
        # Polilínea cerrada sobre el eje horizontal para hacer el efecto suelo
        vertices = [(self.x(d), self.y(a)) for d, a in self.perfil]
        cerrada = [(self.x(0), self.y(0))] + vertices + \
                  [(self.x(self.distanciaMax), self.y(0)), (self.x(0), self.y(0))]
        svg.addPolyline(cerrada, "#F2B8B0", "#C0392B", 2)

    def dibujarHitos(self, svg):
        # Igual que en etapa.kml: puertos de montaña en verde y sprints en azul
        for distancia, altitud, nombre, esPuerto in self.etapa.hitos():
            color = "#1E8449" if esPuerto else "#1F4E9C"
            svg.addLine(self.x(distancia), self.y(0), self.x(distancia),
                        self.y(altitud) - 15, color, 1, discontinua=True)
            svg.addCircle(self.x(distancia), self.y(altitud), 5, color, "white")
            svg.addText(self.x(distancia) + 4, self.y(altitud) - 18,
                        f"{nombre} ({altitud:.0f} m)", 11, rotacion=-90)

    def generarSvg(self):
        svg = Svg(self.ANCHO, self.ALTO)
        svg.addText(self.ANCHO / 2, 25, f"Altimetría: {self.etapa.nombre()}", 16, anclaje="middle")
        svg.addText(self.ANCHO / 2, 47, f"Distancia: {self.etapa.distancia():g} km · "
                    f"Desnivel positivo: {self.etapa.desnivel():.0f} m", 13, anclaje="middle")
        self.dibujarEscalas(svg)
        self.dibujarPerfil(svg)
        self.dibujarHitos(svg)
        return svg


class Aplicacion:
    """Programa principal: lee la etapa y genera el archivo SVG"""

    def __init__(self, argumentos):
        self.archivoXML = argumentos[1] if len(argumentos) > 1 else "etapaEsquema.xml"
        self.archivoSVG = argumentos[2] if len(argumentos) > 2 else "altimetria.svg"

    def ejecutar(self):
        Altimetria(Etapa(self.archivoXML)).generarSvg().escribir(self.archivoSVG)
        print("Archivo generado:", self.archivoSVG)


if __name__ == "__main__":
    Aplicacion(sys.argv).ejecutar()
