/* LaVuelta2026 - formulario.js
   Juan Carballal Fernández - UO290306
   Análisis y calificación de las respuestas del formulario de juegos.html (etapa 3) */

"use strict";

/* Respuestas correctas, comprobadas con xml/etapa.xml */
const RESPUESTAS = {
    numeroEtapa: 3,
    fechaEtapa: "2026-08-24",
    salida: "Gruissan",
    llegada: "Font Romeu",
    tipoEtapa: "media-montana",
    hitos: "puerto-montana,sprint-intermedio",
    longitudEtapa: 174,
    desnivelEtapa: 2660
};

class Formulario {
    constructor() {
        this.puntuación = 0;
        this.dureza = "";
        this.descripción = "";
        this.usuario = "";
        this.formulario = null;
        this.calificacion = null;
        document.querySelector("form button[type=\"submit\"]")
            .addEventListener("click", this.analizar.bind(this));
    }

    analizar(event) {
        event.preventDefault();
        const form = event.target.closest("form");
        if (!form.reportValidity()) {
            return;
        }
        this.formulario = form;
        this.puntuación = 0;

        this.dureza = form.querySelector('input[name="dureza"]').value;
        this.descripción = form.querySelector('textarea[name="descripcion"]').value.trim();
        this.usuario = form.querySelector('input[name="usuario"]').value.trim();

        if (Number(form.querySelector('input[name="numero-etapa"]').value) === RESPUESTAS.numeroEtapa) {
            this.puntuación++;
        }
        if (form.querySelector('input[name="fecha-etapa"]').value === RESPUESTAS.fechaEtapa) {
            this.puntuación++;
        }
        if (form.querySelector('select[name="salida"]').value === RESPUESTAS.salida) {
            this.puntuación++;
        }
        if (form.querySelector('select[name="llegada"]').value === RESPUESTAS.llegada) {
            this.puntuación++;
        }
        const tipo = form.querySelector('input[name="tipo-etapa"]:checked');
        if (tipo !== null && tipo.value === RESPUESTAS.tipoEtapa) {
            this.puntuación++;
        }
        const hitos = Array.from(form.querySelectorAll('input[name="hitos"]:checked'))
            .map(hito => hito.value)
            .sort()
            .join(",");
        if (hitos === RESPUESTAS.hitos) {
            this.puntuación++;
        }
        if (Number(form.querySelector('input[name="longitud-etapa"]').value) === RESPUESTAS.longitudEtapa) {
            this.puntuación++;
        }
        if (Number(form.querySelector('input[name="desnivel-etapa"]').value) === RESPUESTAS.desnivelEtapa) {
            this.puntuación++;
        }

        this.calificar();
    }

    calificar() {
        if (this.calificacion !== null) {
            this.calificacion.remove();
        }
        const parrafo = document.createElement("p");
        parrafo.textContent = this.usuario + " has obtenido " + this.puntuación +
            " puntos, la dureza que has asignado a la etapa es " + this.dureza +
            " y tu descripción " + this.descripción;
        this.formulario.insertAdjacentElement("afterend", parrafo);
        this.calificacion = parrafo;
    }
}

const formulario = new Formulario();
