"""Procesado del archivo XML de una etapa (etapaEsquema.xml) y generación de un archivo KML.

KML (Keyhole Markup Language) es un formato basado en XML que se utiliza para mostrar
datos geográficos en Google Earth y Google Maps.

El archivo generado contiene:
  - La línea del recorrido formada por los puntos del trazado
  - Marcadores rojos para la salida y la meta
  - Marcadores verdes para los puertos de montaña
  - Marcadores azules para los sprints
  - Marcadores amarillos para los puntos anónimos del trazado

Uso: python xml2kml.py [archivoXML] [archivoKML]
     por defecto lee etapaEsquema.xml y genera etapa.kml

Basado en el ejemplo 02020-KML.py de Juan Manuel Cueva Lovelle. Universidad de Oviedo
"""

import sys
import xml.etree.ElementTree as ET
from xml.sax.saxutils import escape


class Kml:
    """Genera un documento KML con estilos, marcadores y líneas"""

    # Los colores de KML siguen el formato aabbggrr
    ESTILOS = {
        "rojo": "ff0000ff",
        "verde": "ff00ff00",
        "azul": "ffff0000",
        "amarillo": "ff00ffff",
    }

    def __init__(self, nombre):
        self.nombre = nombre
        self.elementos = []

    def addPlacemark(self, nombre, coordenadas, estilo):
        """Añade un marcador puntual con el estilo indicado"""
        self.elementos.append(
            "<Placemark>\n"
            f"<name>{escape(nombre)}</name>\n"
            f"<styleUrl>#{estilo}</styleUrl>\n"
            "<Point>\n"
            "<altitudeMode>clampToGround</altitudeMode>\n"
            f"<coordinates>{coordenadas}</coordinates>\n"
            "</Point>\n"
            "</Placemark>\n")

    def addLineString(self, nombre, listaCoordenadas, estilo):
        """Añade la línea del recorrido formada por la lista de coordenadas"""
        self.elementos.append(
            "<Placemark>\n"
            f"<name>{escape(nombre)}</name>\n"
            f"<styleUrl>#{estilo}</styleUrl>\n"
            "<LineString>\n"
            "<tessellate>1</tessellate>\n"
            "<altitudeMode>clampToGround</altitudeMode>\n"
            "<coordinates>\n" + "\n".join(listaCoordenadas) + "\n</coordinates>\n"
            "</LineString>\n"
            "</Placemark>\n")

    def prologo(self):
        """Devuelve la cabecera del documento con la definición de estilos"""
        texto = ('<?xml version="1.0" encoding="UTF-8"?>\n'
                 '<kml xmlns="http://www.opengis.net/kml/2.2">\n'
                 "<Document>\n"
                 f"<name>{escape(self.nombre)}</name>\n")
        for estilo, color in self.ESTILOS.items():
            texto += (f'<Style id="{estilo}">\n'
                      f"<IconStyle><color>{color}</color></IconStyle>\n"
                      f"<LineStyle><color>{color}</color><width>4</width></LineStyle>\n"
                      "</Style>\n")
        return texto

    def epilogo(self):
        """Devuelve el cierre del documento"""
        return "</Document>\n</kml>\n"

    def escribir(self, nombreArchivo):
        """Escribe el documento KML completo en el archivo indicado"""
        with open(nombreArchivo, "w", encoding="utf-8") as archivo:
            archivo.write(self.prologo())
            archivo.writelines(self.elementos)
            archivo.write(self.epilogo())


class Etapa:
    """Lee la información de una etapa del archivo XML mediante expresiones XPath"""

    NAMESPACES = {"ns": "http://www.uniovi.es"}

    def __init__(self, nombreArchivo):
        try:
            self.raiz = ET.parse(nombreArchivo).getroot()
        except IOError:
            sys.exit(f"No se encuentra el archivo {nombreArchivo}")
        except ET.ParseError:
            sys.exit(f"Error procesando el archivo XML {nombreArchivo}")

    def buscar(self, expresionXPath, elemento=None):
        """Devuelve los elementos que cumplen la expresión XPath"""
        return (elemento if elemento is not None else self.raiz).findall(
            expresionXPath, self.NAMESPACES)

    def texto(self, expresionXPath, elemento=None):
        """Devuelve el texto del primer elemento que cumple la expresión XPath"""
        encontrados = self.buscar(expresionXPath, elemento)
        return encontrados[0].text.strip() if encontrados else ""

    def coordenadas(self, elemento):
        """Devuelve las coordenadas en formato KML: longitud,latitud,altitud"""
        return ",".join(self.texto(f".//ns:{eje}", elemento)
                        for eje in ("longitud", "latitud", "altitud"))

    def nombre(self):
        return self.texto("./ns:nombre")

    def lugares(self):
        """Devuelve el lugar de salida y el lugar de meta"""
        return self.buscar("./ns:lugarSalida") + self.buscar("./ns:lugarMeta")

    def puertos(self):
        return self.buscar("./ns:recorridoEtapa/ns:hitos/ns:puertoMontaña")

    def sprints(self):
        return self.buscar("./ns:recorridoEtapa/ns:hitos/ns:sprint")

    def puntos(self):
        return self.buscar("./ns:recorridoEtapa/ns:trazado/ns:punto")

    def generarKml(self):
        """Construye el documento KML de la etapa"""
        kml = Kml(self.nombre())

        listaCoordenadas = [self.coordenadas(punto) for punto in self.puntos()]
        kml.addLineString(self.nombre(), listaCoordenadas, "rojo")

        for lugar in self.lugares():
            kml.addPlacemark(self.texto("./ns:nombre", lugar), self.coordenadas(lugar), "rojo")
        for puerto in self.puertos():
            nombre = f"{self.texto('./ns:nombre', puerto)} ({puerto.get('categoria')})"
            kml.addPlacemark(nombre, self.coordenadas(puerto), "verde")
        for sprint in self.sprints():
            nombre = f"{self.texto('./ns:nombre', sprint)} ({sprint.get('tipo')})"
            kml.addPlacemark(nombre, self.coordenadas(sprint), "azul")
        for punto in self.puntos():
            nombre = self.texto("./ns:nombre", punto) or \
                f"Km {self.texto('./ns:distanciaInicio', punto)}"
            kml.addPlacemark(nombre, self.coordenadas(punto), "amarillo")

        return kml


class Aplicacion:
    """Programa principal: lee la etapa y genera el archivo KML"""

    def __init__(self, argumentos):
        self.archivoXML = argumentos[1] if len(argumentos) > 1 else "etapaEsquema.xml"
        self.archivoKML = argumentos[2] if len(argumentos) > 2 else "etapa.kml"

    def ejecutar(self):
        Etapa(self.archivoXML).generarKml().escribir(self.archivoKML)
        print("Archivo generado:", self.archivoKML)


if __name__ == "__main__":
    Aplicacion(sys.argv).ejecutar()
