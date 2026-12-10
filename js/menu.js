/* LaVuelta2026 - menu.js
   Juan Carballal Fernández - UO290306
   Apertura y cierre del menú de navegación en tabletas y móviles */

"use strict";

class Menu {
    constructor() {
        this.botón = document.querySelector("header > button");
        this.menu = document.querySelector("header > nav");
        this.botón.addEventListener("click", this.desplegar.bind(this));
    }

    desplegar() {
        const nav = document.querySelector("nav");
        nav.classList.toggle("abierto");
        const abierto = nav.classList.contains("abierto");
        this.botón.textContent = abierto ? "x" : "☰";
        this.botón.setAttribute("aria-expanded", String(abierto));
    }
}

const menu = new Menu();
