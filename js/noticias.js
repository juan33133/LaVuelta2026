/* LaVuelta2026 - noticias.js
   Juan Carballal Fernández - UO290306
   Noticias de La Vuelta 2026 y del equipo TUDOR PRO CYCLING TEAM obtenidas de TheNewsApi con fetch() */

"use strict";


const NEWS_API_TOKEN = "xyBRoQuuiaG41I2Dar5Ee40hw7d7iAsXJcgYt42Y";

class Noticias {
    constructor(busqueda) {
        this.busqueda = busqueda;
        this.url = "https://api.thenewsapi.com/v1/news/all";
        this.noticias = [];
    }

    // Tarea 4: llamada con fetch(). Devuelve una promesa que se resuelve con el objeto JSON.
    buscar() {
        const parametros = new URLSearchParams({
            api_token: NEWS_API_TOKEN,
            search: this.busqueda,
            language: "es,en",
            sort: "published_at",
            limit: "3"
        });
        return fetch(this.url + "?" + parametros.toString())
            .then(function (respuesta) {
                if (!respuesta.ok) {
                    throw new Error("TheNewsApi respondió con el estado " + respuesta.status);
                }
                return respuesta.json();
            });
    }

    // Tarea 5: extrae del JSON las noticias (titular, entradilla, enlace y fuente).
    procesarInformacion(json) {
        this.noticias = json.data.map(function (noticia) {
            return {
                titular: noticia.title,
                entradilla: noticia.description || noticia.snippet || "",
                enlace: noticia.url,
                fuente: noticia.source
            };
        });
    }

    // Tarea 6: sección "Noticias" en index.html, debajo del carrusel.
    mostrarNoticias() {
        const seccion = $("<section></section>");
        seccion.append($("<h2></h2>").text("Noticias"));
        if (this.noticias.length === 0) {
            seccion.append($("<p></p>").text("No se han encontrado noticias."));
        }
        for (const noticia of this.noticias) {
            const articulo = $("<article></article>");
            articulo.append($("<h3></h3>").text(noticia.titular));
            articulo.append($("<p></p>").text(noticia.entradilla));
            const enlace = $("<a></a>")
                .attr({ href: noticia.enlace, target: "_blank", rel: "noopener noreferrer" })
                .text("Leer la noticia completa en " + noticia.fuente);
            articulo.append($("<p></p>").append(enlace));
            seccion.append(articulo);
        }
        $("main").append(seccion);
    }

    mostrarError(error) {
        console.error(error);
        const seccion = $("<section></section>");
        seccion.append($("<h2></h2>").text("Noticias"));
        seccion.append($("<p></p>").text("No se han podido cargar las noticias."));
        $("main").append(seccion);
    }
}

// Frase exacta "la vuelta" Y "tudor" (sin comillas, "vuelta" y "tudor" traían noticias de relojes)
const noticias = new Noticias("\"la vuelta\" + tudor");
noticias.buscar()
    .then(function (json) {
        noticias.procesarInformacion(json);
        noticias.mostrarNoticias();
    })
    .catch(noticias.mostrarError.bind(noticias));
