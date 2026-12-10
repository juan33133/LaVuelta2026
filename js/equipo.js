/* LaVuelta2026 - equipo.js
   Juan Carballal Fernández - UO290306
   Información del equipo del ciclista asignado: Tudor Pro Cycling Team */

"use strict";

/* Punto único de configuración del fichero JSON de equipos (lavuelta.json del Campus Virtual):
   ruta del fichero y nombres de las claves que se leen de él */
const RUTA_JSON = "js/lavuelta.json";
const CLAVES_JSON = {
    equipos: "equipos",
    codigoUCI: "codigo_uci",
    corredores: "corredores",
    nombre: "nombre",
    apellidos: "apellidos",
    dorsal: "dorsal",
    fechaNacimiento: "fecha_nacimiento",
    nacionalidad: "nacionalidad",
    nacionalidadCodigo: "nacionalidad_codigo"
};

class Ciclista {
    constructor(nombre, apellidos, dorsal, fechaNacimiento, nacionalidad, nacionalidadCodigo) {
        this.nombre = nombre;
        this.apellidos = apellidos;
        this.dorsal = dorsal;
        this.fechaNacimiento = fechaNacimiento;
        this.nacionalidad = nacionalidad;
        this.nacionalidadCodigo = nacionalidadCodigo;
    }

    getNombreCompleto() {
        return this.nombre + " – " + this.apellidos;
    }

    getDorsal() {
        return this.dorsal;
    }

    getInformacionAdicional() {
        return this.fechaNacimiento + ", " + this.nacionalidad;
    }
}

class Equipo {
    constructor(nombre, codigoUCI, pais) {
        this.nombre = nombre;
        this.codigoUCI = codigoUCI;
        this.pais = pais;
        this.director = "";
        this.categoria = "";
        this.paginaWeb = "";
        this.alineacion = [];
    }

    rellenarAtributos(director, categoria, paginaWeb) {
        this.director = director;
        this.categoria = categoria;
        this.paginaWeb = paginaWeb;
    }

    datosBasicos() {
        return this.nombre + " (" + this.codigoUCI + ")";
    }

    getPais() {
        return this.pais;
    }

    getInformacionSecundaria() {
        return "<ul>" +
            "<li>Director deportivo: " + this.director + "</li>" +
            "<li>Categoría: " + this.categoria + "</li>" +
            "</ul>";
    }

    getPaginaWeb() {
        const parrafo = document.createElement("p");
        const enlace = document.createElement("a");
        enlace.href = this.paginaWeb;
        enlace.textContent = "Ficha de " + this.nombre + " en la web oficial de La Vuelta";
        parrafo.appendChild(enlace);
        document.querySelector("main section").appendChild(parrafo);
    }

    async leerEquipo() {
        try {
            const respuesta = await fetch(RUTA_JSON);
            if (!respuesta.ok) {
                throw new Error("Respuesta HTTP " + respuesta.status + " al leer " + RUTA_JSON);
            }
            const datos = await respuesta.json();
            const equipos = Array.isArray(datos) ? datos : datos[CLAVES_JSON.equipos];
            const datosEquipo = equipos.find(e => e[CLAVES_JSON.codigoUCI] === this.codigoUCI);
            if (datosEquipo === undefined) {
                throw new Error("No se ha encontrado el equipo " + this.codigoUCI + " en " + RUTA_JSON);
            }
            this.alinearCiclistas(datosEquipo);
        } catch (error) {
            console.error("Error al leer la alineación del equipo:", error);
            document.querySelector("main > section:last-of-type").insertAdjacentHTML("beforeend",
                "<p>No se ha podido cargar la alineación del equipo.</p>");
        }
    }

    alinearCiclistas(datosEquipo) {
        datosEquipo[CLAVES_JSON.corredores].forEach(corredor => {
            this.alineacion.push(new Ciclista(
                corredor[CLAVES_JSON.nombre],
                corredor[CLAVES_JSON.apellidos],
                corredor[CLAVES_JSON.dorsal],
                corredor[CLAVES_JSON.fechaNacimiento],
                corredor[CLAVES_JSON.nacionalidad],
                corredor[CLAVES_JSON.nacionalidadCodigo]));
        });
    }

    mostrarAlineacion() {
        const seccion = document.querySelector("main > section:last-of-type");
        const ordenada = [...this.alineacion].sort((a, b) => Number(a.getDorsal()) - Number(b.getDorsal()));
        ordenada.forEach(ciclista => {
            const tarjeta = "<article>" +
                "<h4>" + ciclista.getNombreCompleto() + "</h4>" +
                "<img src=\"multimedia/ciclistaGenerico128.png\" width=\"128\" height=\"128\" alt=\"Icono genérico de un ciclista\" />" +
                "<p>Dorsal: " + ciclista.getDorsal() + "</p>" +
                "<p>" + ciclista.getInformacionAdicional() + "</p>" +
                "</article>";
            seccion.insertAdjacentHTML("beforeend", tarjeta);
        });
    }
}

const equipo = new Equipo("Tudor Pro Cycling Team", "TUD", "Suiza");
equipo.rellenarAtributos("Bart Leysen", "UCI ProTeam",
    "https://www.lavuelta.es/es/equipo/TUD/tudor-pro-cycling-team");

const seccionEquipo = document.createElement("section");
const encabezadoEquipo = document.createElement("h3");
encabezadoEquipo.textContent = equipo.datosBasicos() + " - " + equipo.getPais();
seccionEquipo.appendChild(encabezadoEquipo);
seccionEquipo.insertAdjacentHTML("beforeend", equipo.getInformacionSecundaria());

document.querySelector("main > h2").insertAdjacentElement("afterend", seccionEquipo);

equipo.getPaginaWeb();
equipo.leerEquipo().then(() => equipo.mostrarAlineacion());
