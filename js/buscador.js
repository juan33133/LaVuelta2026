/* LaVuelta2026 - buscador.js
   Juan Carballal Fernández - UO290306
   Buscador de texto en el documento actual: resalta las coincidencias con <mark> */

"use strict";

class Buscador {
    constructor() {
        this.lupa = document.querySelector("search > label > img");
        this.entrada = document.querySelector("search > input");
        this.lupa.addEventListener("click", this.buscar.bind(this));
        this.entrada.addEventListener("keypress", this.pulsarTecla.bind(this));
    }

    pulsarTecla(evento) {
        if (evento.key === "Enter") {
            this.buscar();
        }
    }

    buscar() {
        this.limpiar_busqueda();
        const resultados = [];
        const texto = this.entrada.value.trim();
        if (texto !== "") {
            /* Se escapan los metacaracteres para buscar el texto literal (p. ej. "(" o ".") */
            const texto_buscar = texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            const expresion = new RegExp(texto_buscar, "gi");
            const recorrido = document.createTreeWalker(document.querySelector("body"), NodeFilter.SHOW_TEXT);
            let nodo = recorrido.nextNode();
            while (nodo !== null) {
                /* Con el modificador g, test() avanza lastIndex: se reinicia en cada nodo */
                expresion.lastIndex = 0;
                if (expresion.test(nodo.textContent) &&
                    nodo.parentElement.closest("option, textarea, script, style") === null) {
                    resultados.push(nodo);
                }
                nodo = recorrido.nextNode();
            }
            resultados.forEach(node => {
                const partes = node.textContent.split(new RegExp(`(${texto_buscar})`, 'gi'));
                node.replaceWith(...partes.map((parte, indice) => {
                    if (indice % 2 === 0) return document.createTextNode(parte);
                    const marca = document.createElement('mark');
                    marca.textContent = parte;
                    return marca;
                }));
            });
            /* Usabilidad (tanda 3): se lleva al usuario al primer resultado o se le avisa si no hay ninguno */
            const primera = document.querySelector("mark");
            if (primera !== null) {
                primera.scrollIntoView({ block: "center" });
            } else {
                this.entrada.setCustomValidity("No se ha encontrado «" + texto + "» en esta página");
                this.entrada.reportValidity();
            }
        }
    }

    limpiar_busqueda() {
        this.entrada.setCustomValidity("");
        document.querySelectorAll("mark").forEach(marca => {
            marca.replaceWith(document.createTextNode(marca.textContent));
        });
        document.body.normalize();
    }
}

const buscador = new Buscador();
