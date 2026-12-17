<?php
declare(strict_types=1);
/* La vista está en la raíz y el controlador en php/ */
require_once 'php/controladorClasificaciones.php';
$controlador = new ControladorClasificaciones();
$contenidoMain = $controlador->obtenerContenidoMain();
?>
<!DOCTYPE HTML>

<html lang="es">
<head>
    <!-- Datos que describen el documento -->
    <meta charset="UTF-8" />
    <title>LaVuelta2026: Clasificaciones</title>

    <meta name="author" content="Juan Carballal Fernández" />
    <meta name="description" content="Documento clasificaciones.php del proyecto LaVuelta2026" />

    <meta name ="viewport" content ="width=device-width, initial-scale=1.0" />

    <link rel="icon" href="multimedia/favicon.svg" type="image/svg+xml" />
    <!--Enlace a las hojas de estilo-->
    <link rel="stylesheet" type="text/css" href="estilo/estilo.css" />
    <link rel="stylesheet" type="text/css" href="estilo/layout.css" />
    <!--Scripts del menú y del buscador-->
    <script src="js/menu.js" defer></script>
    <script src="js/buscador.js" defer></script>
</head>

<body>
    <header>
        <h1><a href="index.html" title="Página de inicio de LaVuelta2026">LaVuelta2026</a></h1>
        <button type="button" aria-label="Abrir menú de navegación" aria-expanded="false">☰</button>
        <nav>
            <a href="index.html" title="Página de inicio de LaVuelta">Inicio</a>
            <a href="ciclista.html" title="Información sobre los ciclistas">Ciclista</a>
            <a href="equipo.html" title="Información sobre los equipos">Equipo</a>
            <a href="etapa.html" title="Información sobre las etapas">Etapa</a>
            <a href="meteorologia.html" title="Información meteorológica de las etapas">Meteorología</a>
            <a href="clasificaciones.php" title="Clasificaciones de la competición" aria-current="page">Clasificaciones</a>
            <a href="juegos.html" title="Juegos relacionados con LaVuelta">Juegos</a>
            <a href="ayuda.html" title="Ayuda sobre el sitio web">Ayuda</a>
        </nav>
    </header>
    <!-- Herramientas -->
    <div>
        <search aria-label="Buscador">
            <label for="busqueda"><img src="multimedia/buscador.png" width="16" height="16" alt="icono lupa" /></label>
            <input type="search" id="busqueda" aria-label="Buscar" placeholder="Buscar…" />
        </search>
        <a href="php/admin.php" title="Zona de administración de LaVuelta2026"><img src="multimedia/admin.png" alt="icono admin" width="16" height="16" /> Admin</a>
    </div>
    <nav aria-label="migas">
        <ol>
            <li><a href="index.html">Inicio</a></li>
            <li aria-current="page">Clasificaciones</li>
        </ol>
    </nav>
    <main>
        <?= $contenidoMain ?>
    </main>
    <footer>
        <p>Juan Carballal Fernández</p>
        <address>
            <a href="mailto:UO290306@uniovi.es">UO290306@uniovi.es</a>
        </address>
    </footer>
</body>
</html>