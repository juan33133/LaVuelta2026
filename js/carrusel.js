/* LaVuelta2026 - carrusel.js
   Juan Carballal Fernández - UO290306
   Carrusel de fotografías de La Vuelta 2026 obtenidas del servicio web de Flickr (jQuery + JSON) */

"use strict";

class Carrusel {
    constructor(busqueda) {
        this.busqueda = busqueda;
        this.actual = 0;
        this.maximo = 4;
        this.fotografias = [];
    }

    // Tarea 4: llamada AJAX con jQuery al feed público de Flickr (no necesita API key).
    // Flickr no envía cabeceras CORS, por eso la respuesta JSON se pide como JSONP (jsoncallback=?).
    getFotografias() {
        $.ajax({
            url: "https://www.flickr.com/services/feeds/photos_public.gne",
            dataType: "jsonp",
            jsonp: "jsoncallback",
            data: {
                tags: this.busqueda,
                tagmode: "any",
                format: "json"
            },
            success: this.procesarJSONFotografias.bind(this),
            error: this.mostrarError.bind(this)
        });
    }

    // Tarea 5: extrae del objeto JSON 5 fotografías diferentes.
    // El sufijo _z de Flickr devuelve la imagen con 640 px en el borde más grande.
    procesarJSONFotografias(datos) {
        const urls = new Set();
        for (const foto of datos.items) {
            const url = foto.media.m.replace("_m.", "_z.");
            if (!urls.has(url)) {
                urls.add(url);
                this.fotografias.push({ url: url, titulo: foto.title });
            }
            if (this.fotografias.length === this.maximo + 1) {
                break;
            }
        }
        if (this.fotografias.length === 0) {
            this.mostrarError();
            return;
        }
        this.maximo = this.fotografias.length - 1;
        this.mostrarFotografias();
    }

    // Tarea 6: muestra la primera imagen dentro de un artículo con <h2>.
    // Tarea 7: programa el cambio de fotografía cada 3 segundos.
    mostrarFotografias() {
        const foto = this.fotografias[this.actual];
        const articulo = $("<article></article>");
        articulo.append($("<h2></h2>").text("Instantáneas de LaVuelta"));
        articulo.append($("<img />").attr({ src: foto.url, alt: this.textoAlternativo(foto) }));
        $("main > h2").first().after(articulo);

        setInterval(this.cambiarFotografia.bind(this), 3000);
    }

    cambiarFotografia() {
        this.actual = this.actual < this.maximo ? this.actual + 1 : 0;
        const foto = this.fotografias[this.actual];
        $("article h2 + img").attr({ src: foto.url, alt: this.textoAlternativo(foto) });
    }

    textoAlternativo(foto) {
        return foto.titulo.trim() !== "" ? foto.titulo : "Fotografía de La Vuelta 2026";
    }

    mostrarError() {
        const articulo = $("<article></article>");
        articulo.append($("<h2></h2>").text("Instantáneas de LaVuelta"));
        articulo.append($("<p></p>").text("No se han podido cargar las fotografías de Flickr."));
        $("main > h2").first().after(articulo);
    }
}

const carrusel = new Carrusel("lavuelta2026");
carrusel.getFotografias();
