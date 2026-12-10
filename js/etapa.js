/* LaVuelta2026 - etapa.js
   Juan Carballal Fernández - UO290306
   Etapa 3 (Gruissan - Font Romeu): lectura de etapaEsquema.xml con API File (clase Etapa)
   y mapa dinámico con el recorrido de etapa.kml leído con fetch() (clase CargadorKML, Leaflet) */

"use strict";

class Etapa {
    constructor() {
        this.xml = null;
        document.querySelector("main input[type='file']")
            .addEventListener("change", this.cargarArchivo.bind(this));
    }

    // Ejercicio 4, tarea 5: lectura del archivo con API File (FileReader).
    cargarArchivo(evento) {
        const archivo = evento.target.files[0];
        if (!archivo) {
            return;
        }
        const lector = new FileReader();
        lector.onload = function () {
            try {
                this.xml = $.parseXML(lector.result);
            } catch (error) {
                this.mostrarAviso("El archivo seleccionado no es un XML bien formado.");
                return;
            }
            this.procesarXML();
        }.bind(this);
        lector.onerror = function () {
            this.mostrarAviso("No se ha podido leer el archivo seleccionado.");
        }.bind(this);
        lector.readAsText(archivo);
    }

    procesarXML() {
        if ($("etapa", this.xml).length === 0) {
            this.mostrarAviso("El archivo seleccionado no es el XML de una etapa.");
            return;
        }
        this.actualizarTitulo();
        this.generarInformacionGeneral();
        this.generarClasificaciones();
        this.generarMultimedia();
        this.generarAltimetria();
        const cargadorKML = new CargadorKML();
        cargadorKML.leerArchivoKML();
        this.limpiarSelector();
    }

    // Tarea 6: "Etapa <num>: <salida> a <meta> (<fecha>)"
    actualizarTitulo() {
        const numero = $("etapa > numero", this.xml).text();
        const salida = this.formatearNombre($("lugarSalida > nombre", this.xml).text());
        const meta = this.formatearNombre($("lugarMeta > nombre", this.xml).text());
        const fecha = this.formatearFecha($("etapa > fechaEtapa", this.xml).text());
        $("main > h2").text("Etapa " + numero + ": " + salida + " a " + meta + " (" + fecha + ")");
    }

    // Tarea 7: sección "Datos" con la información general y las referencias.
    generarInformacionGeneral() {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Datos"));

        const lista = $("<ul></ul>");
        lista.append($("<li></li>").text("Longitud: " + $("etapa > distancia", this.xml).text() + " km"));
        lista.append($("<li></li>").text("Desnivel: " + $("etapa > desnivel", this.xml).text() + " m"));
        lista.append($("<li></li>").text("Coordenadas de la salida: " +
            this.formatearCoordenadas($("lugarSalida > coordenadas", this.xml))));
        lista.append($("<li></li>").text("Coordenadas de la meta: " +
            this.formatearCoordenadas($("lugarMeta > coordenadas", this.xml))));
        lista.append($("<li></li>").text("Tiempo del ganador: " +
            this.formatearDuracion($("etapa > tiempoGanador", this.xml).text())));
        seccion.append(lista);

        seccion.append($("<h4></h4>").text("Referencias"));
        const referencias = $("<ul></ul>");
        $("referencias > referencia", this.xml).each(function () {
            const url = $(this).text().trim();
            const enlace = $("<a></a>")
                .attr({ href: url, target: "_blank", rel: "noopener noreferrer" })
                .text(new URL(url).hostname);
            referencias.append($("<li></li>").append(enlace));
        });
        seccion.append(referencias);

        $("main").append(seccion);
    }

    // Tarea 8: sección "Clasificaciones" con una lista ordenada por clasificación.
    generarClasificaciones() {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Clasificaciones"));
        const clasificaciones = [
            ["clasificacionEtapa", "Clasificación de la etapa"],
            ["clasificacionGeneral", "Clasificación general"],
            ["clasificacionEquipos", "Clasificación general por equipos"]
        ];
        for (const [elemento, titulo] of clasificaciones) {
            seccion.append($("<h4></h4>").text(titulo));
            const lista = $("<ol></ol>");
            $(elemento + " > puesto", this.xml).each(function (indice, puesto) {
                const ciclista = $("ciclista", puesto).text();
                const equipo = $("equipo", puesto).text();
                const tiempo = this.formatearDuracion($("tiempo", puesto).text());
                const diferencia = this.formatearDuracion($("diferencia", puesto).text());
                const nombre = ciclista !== "" ? ciclista + " (" + equipo + ")" : equipo;
                lista.append($("<li></li>").text(nombre + ": " + tiempo + " (+" + diferencia + ")"));
            }.bind(this));
            seccion.append(lista);
        }
        $("main").append(seccion);
    }

    // Tarea 9: sección "Multimedia" con todas las fotos, vídeos y sonidos del XML.
    generarMultimedia() {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Multimedia"));
        $("galeriaFotografias > foto", this.xml).each(function (indice, foto) {
            const ruta = $(foto).text().trim();
            seccion.append($("<img />").attr({ src: ruta, alt: "Fotografía de la etapa: " + this.nombreArchivo(ruta) }));
        }.bind(this));
        $("galeriaVideos > video", this.xml).each(function (indice, video) {
            const ruta = $(video).text().trim();
            const elemento = $("<video></video>").attr({ controls: "controls", preload: "metadata" });
            elemento.append($("<source />").attr({ src: ruta, type: this.tipoMime(ruta) }));
            elemento.append(document.createTextNode("Tu navegador no puede reproducir este vídeo."));
            seccion.append(elemento);
        }.bind(this));
        $("galeriaSonidos > podcast", this.xml).each(function (indice, sonido) {
            const ruta = $(sonido).text().trim();
            const elemento = $("<audio></audio>").attr({ controls: "controls", preload: "metadata" });
            elemento.append($("<source />").attr({ src: ruta, type: this.tipoMime(ruta) }));
            elemento.append(document.createTextNode("Tu navegador no puede reproducir este audio."));
            seccion.append(elemento);
        }.bind(this));
        $("main").append(seccion);
    }

    // Tarea 10: sección "Altimetría" con el SVG de la carpeta xml.
    generarAltimetria() {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Altimetría"));
        seccion.append($("<img />").attr({
            src: "xml/altimetria.svg",
            alt: "Gráfico de altimetría de la etapa " + $("etapa > numero", this.xml).text()
        }));
        $("main").append(seccion);
    }

    // Tarea 11: elimina los controles de selección del archivo.
    limpiarSelector() {
        $("main > label[for='archivoXML']").remove();
        $("main > input[type='file']").remove();
        $("main > p[role='alert']").remove();
    }

    mostrarAviso(texto) {
        $("main > p[role='alert']").remove();
        $("main > input[type='file']").after($("<p></p>").attr("role", "alert").text(texto));
    }

    // ---------- Utilidades de formato ----------

    formatearNombre(nombre) {
        return nombre.toLowerCase().replace(/(^|[\s-])\p{L}/gu, function (letra) {
            return letra.toUpperCase();
        });
    }

    formatearFecha(fechaISO) {
        const [anio, mes, dia] = fechaISO.split("-");
        return dia + "/" + mes + "/" + anio;
    }

    // xs:duration (PT4H47M47S) -> "4 h 47 min 47 s"
    formatearDuracion(duracion) {
        const partes = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(duracion.trim());
        if (!partes) {
            return duracion;
        }
        const texto = [];
        if (partes[1]) texto.push(partes[1] + " h");
        if (partes[2]) texto.push(partes[2] + " min");
        if (partes[3]) texto.push(partes[3] + " s");
        return texto.length > 0 ? texto.join(" ") : "0 s";
    }

    formatearCoordenadas(coordenadas) {
        return "latitud " + $("latitud", coordenadas).text() + "°, longitud " +
            $("longitud", coordenadas).text() + "°, altitud " + $("altitud", coordenadas).text() + " m";
    }

    nombreArchivo(ruta) {
        return ruta.split("/").pop().replace(/\.[^.]+$/, "").replace(/-/g, " ");
    }

    tipoMime(ruta) {
        const tipos = {
            webp: "image/webp", webm: "video/webm", mp4: "video/mp4",
            aac: "audio/aac", mp3: "audio/mpeg", ogg: "audio/ogg"
        };
        return tipos[ruta.split(".").pop().toLowerCase()] || "";
    }
}

class CargadorKML {
    constructor() {
        this.ruta_kml = "xml/etapa.kml";
        this.xml = null;
        this.puntos_kml = [];
        this.salida = null;
    }

    // Ejercicio 5, tarea 4: lectura de etapa.kml con fetch().
    leerArchivoKML() {
        return fetch(this.ruta_kml)
            .then(function (respuesta) {
                if (!respuesta.ok) {
                    throw new Error("No se ha podido leer " + this.ruta_kml + " (" + respuesta.status + ")");
                }
                return respuesta.text();
            }.bind(this))
            .then(function (texto) {
                this.xml = texto;
                this.procesarArchivoKML();
                this.insertarCapaKML();
            }.bind(this))
            .catch(function (error) {
                console.error(error);
                const seccion = $("<section></section>");
                seccion.append($("<h3></h3>").text("Mapa dinámico"));
                seccion.append($("<p></p>").text("No se ha podido cargar el recorrido de la etapa."));
                $("main").append(seccion);
            });
    }

    // Tarea 5: puntos del recorrido (LineString) y punto de salida, con DOMParser.
    procesarArchivoKML() {
        const documento = new DOMParser().parseFromString(this.xml, "application/xml");
        this.puntos_kml = [];
        for (const linea of documento.getElementsByTagName("LineString")) {
            const coordenadas = linea.getElementsByTagName("coordinates")[0].textContent.trim();
            for (const tupla of coordenadas.split(/\s+/)) {
                const [longitud, latitud] = tupla.split(",").map(Number);
                this.puntos_kml.push([latitud, longitud]); // Leaflet usa [latitud, longitud]
            }
        }
        this.salida = this.puntos_kml[0];
    }

    // Tarea 6: mapa dinámico de Leaflet con la línea del recorrido y un marcador en la salida.
    insertarCapaKML() {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Mapa dinámico"));
        const contenedor = $("<div></div>");
        seccion.append(contenedor);
        $("main").append(seccion);

        const mapa = L.map(contenedor[0]);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: "&copy; <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap</a>"
        }).addTo(mapa);

        L.polyline(this.puntos_kml, { color: "#684B41", weight: 4 }).addTo(mapa);
        L.marker(this.salida, { alt: "Salida de la etapa" })
            .addTo(mapa)
            .bindPopup("Salida de la etapa");

        // Centrado en la salida con el zoom que permite ver todo el recorrido:
        // se reflejan los puntos respecto a la salida para que el encuadre sea simétrico.
        const [latSalida, lonSalida] = this.salida;
        const encuadre = L.latLngBounds(this.puntos_kml);
        for (const [lat, lon] of this.puntos_kml) {
            encuadre.extend([2 * latSalida - lat, 2 * lonSalida - lon]);
        }
        mapa.setView(this.salida, mapa.getBoundsZoom(encuadre));
    }
}

const etapa = new Etapa();
