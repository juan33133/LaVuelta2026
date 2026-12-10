/* LaVuelta2026 - ciudad.js
   Juan Carballal Fernández - UO290306
   Información de la ciudad de salida de la etapa 3: Gruissan */

"use strict";


const OPENWEATHERMAP_API_KEY = "d21798d66d72ab1509b043cf1a45f7b5";

class Ciudad {
    constructor(nombre, pais, gentilicio) {
        this.nombre = nombre;
        this.pais = pais;
        this.gentilicio = gentilicio;
        this.poblacion = 0;
        this.latitud = 0;
        this.longitud = 0;
    }

    rellenarAtributos(poblacion, latitud, longitud) {
        this.poblacion = poblacion;
        this.latitud = latitud;
        this.longitud = longitud;
    }

    getCiudad() {
        return this.nombre;
    }

    getPais() {
        return this.pais;
    }

    getInformacionSecundaria() {
        return "<ul>" +
            "<li>Gentilicio: " + this.gentilicio + "</li>" +
            "<li>Población: " + this.poblacion.toLocaleString("es-ES") + " habitantes</li>" +
            "</ul>";
    }

    escribeCoordenadas() {
        const parrafo = document.createElement("p");
        parrafo.textContent = "Coordenadas del centro de " + this.nombre +
            ": latitud " + this.latitud + "°, longitud " + this.longitud + "°";
        document.querySelector("main section").appendChild(parrafo);
    }

    // P10 - 2, 3: llamada AJAX con jQuery a OpenWeatherMap (respuesta en XML)
    // para la zona de salida de la etapa (coordenadas del centro de la ciudad).
    getMeteorologia() {
        $.ajax({
            url: "https://api.openweathermap.org/data/2.5/weather",
            dataType: "xml",
            method: "GET",
            data: {
                lat: this.latitud,
                lon: this.longitud,
                mode: "xml",
                units: "metric",
                lang: "es",
                appid: OPENWEATHERMAP_API_KEY
            },
            success: this.procesarXML.bind(this),
            error: this.mostrarErrorMeteorologia.bind(this)
        });
    }

    // 4: extrae del XML la información que se va a mostrar.
    procesarXML(datos) {
        const hora = function (instanteUTC) {
            // OpenWeatherMap da las horas en UTC sin la "Z" final
            return new Date(instanteUTC + "Z").toLocaleTimeString("es-ES",
                { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" });
        };
        this.meteorologia = {
            temperatura: $("temperature", datos).attr("value"),
            sensacionTermica: $("feels_like", datos).attr("value"),
            humedad: $("humidity", datos).attr("value"),
            presion: $("pressure", datos).attr("value"),
            velocidadViento: $("wind > speed", datos).attr("value"),
            direccionViento: $("wind > direction", datos).attr("value"),
            codigoDireccionViento: $("wind > direction", datos).attr("code"),
            amanecer: hora($("sun", datos).attr("rise")),
            atardecer: hora($("sun", datos).attr("set")),
            icono: $("weather", datos).attr("icon"),
            descripcion: $("weather", datos).attr("value")
        };
        this.mostrarMeteorologia();
    }

    // 5: sección con el icono y la lista de datos meteorológicos.
    mostrarMeteorologia() {
        const m = this.meteorologia;
        const hoy = new Date().toLocaleDateString("es-ES",
            { day: "2-digit", month: "2-digit", year: "numeric" });
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("El tiempo meteorológico hoy (" + hoy + ")"));
        seccion.append($("<img />").attr({
            src: "https://openweathermap.org/img/wn/" + m.icono + "@2x.png",
            alt: "Icono del tiempo: " + m.descripcion,
            width: "100",
            height: "100"
        }));
        const lista = $("<ul></ul>");
        lista.append($("<li></li>").text("Temperatura actual: " + m.temperatura + " °C"));
        lista.append($("<li></li>").text("Sensación térmica: " + m.sensacionTermica + " °C"));
        lista.append($("<li></li>").text("Humedad: " + m.humedad + " %"));
        lista.append($("<li></li>").text("Presión atmosférica: " + m.presion + " hPa"));
        lista.append($("<li></li>").text("Viento: " + m.velocidadViento + " m/s, dirección " +
            m.direccionViento + "° (" + (m.codigoDireccionViento || "sin dato") + ")"));
        lista.append($("<li></li>").text("Salida del sol: " + m.amanecer));
        lista.append($("<li></li>").text("Puesta del sol: " + m.atardecer));
        seccion.append(lista);
        $("main").append(seccion);
    }

    mostrarErrorMeteorologia() {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("El tiempo meteorológico hoy"));
        seccion.append($("<p></p>").text("No se ha podido obtener la información meteorológica de OpenWeatherMap."));
        $("main").append(seccion);
    }
}

const ciudad = new Ciudad("Gruissan", "Francia", "gruissanais / gruissanaise");
ciudad.rellenarAtributos(5032, 43.1078, 3.0889);

const seccionCiudad = document.createElement("section");
const encabezadoCiudad = document.createElement("h3");
encabezadoCiudad.textContent = ciudad.getCiudad() + " (" + ciudad.getPais() + ")";
seccionCiudad.appendChild(encabezadoCiudad);
seccionCiudad.insertAdjacentHTML("beforeend", ciudad.getInformacionSecundaria());

document.querySelector("main > h2").insertAdjacentElement("afterend", seccionCiudad);

ciudad.escribeCoordenadas();
ciudad.getMeteorologia();
