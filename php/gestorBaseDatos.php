<?php
/*
 * Clase GestorBaseDatos - Capa de Modelo y Persistencia (LaVuelta2026)
 * 
 * Gestiona la conexión con el servidor MySQL, la creación y mantenimiento de la
 * base de datos en Tercera Forma Normal (3FN), la importación de datos desde
 * ficheros heterogéneos (SQL, CSV, JSON y XML), la extracción web mediante scraping
 * y las consultas SQL necesarias para generar las clasificaciones oficiales de LaVuelta 2026.
 *
 * v1 - Jaime Solís Martínez 
 * v2 - B. Cristina Pelayo García-Bustelo
 */

declare(strict_types=1);
require_once 'scraper.php';

class GestorBaseDatos
{
    /* URL base que contiene las clasificaciones para usar en el scraper */
    private string $urlBaseEtapa = "https://www.lavuelta.es/es/clasificaciones/etapa-";

    /* Datos de conexión: servidor, usuario, contraseña y nombre de la base de datos */
    private string $server;
    private string $username;
    private string $password;
    private string $database;

    public function __construct()
    {
        $this->server   = "localhost";
        $this->username = "DBUSERSEW";
        $this->password = "DBPSWDSEW";
        $this->database = "lavuelta2026";
    }
    
    /* Establece una conexión con el servidor de bases de datos MySQL */
    private function conectarServidor(): mysqli
    {
        try {
            return new mysqli($this->server, $this->username, $this->password);
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con el servidor de base de datos: " . $e->getMessage());
        }
    }   

    /* Establece una conexión con la base de datos */
    private function conectarBaseDatos(): mysqli
    {
        try {
            $conexion = new mysqli($this->server, $this->username, $this->password, $this->database);
            $conexion->set_charset("utf8mb4"); /* Codificación de caracteres para nombres con tildes */
            return $conexion;
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con la base de datos '{$this->database}': " . $e->getMessage());
        }
    }

    /* Lee y valida el contenido de un archivo .sql ubicado en la carpeta scripts-SQL */
    private function leerScriptSQL(string $nombreScript): string
    {
        $ruta = __DIR__ . "/scripts-SQL/" . $nombreScript; /* Corregido: faltaba la "/" */

        if (!file_exists($ruta)) {
            throw new Exception("No se encuentra el archivo '$ruta'.");
        }

        $contenido = file_get_contents($ruta);
        if ($contenido === false) {
            throw new Exception("No se pudo leer el contenido de '$ruta'.");
        }

        return $contenido;
    }

    /* Ejecuta un script con varias sentencias y consume todos sus resultados */
    /* (si no se consumen, la conexión queda "fuera de sincronía" para la siguiente consulta) */
    private function ejecutarMultiplesSentencias(mysqli $conexion, string $sql): void
    {
        $conexion->multi_query($sql);
        do {
            $resultado = $conexion->store_result();
            if ($resultado instanceof mysqli_result) {
                $resultado->free();
            }
        } while ($conexion->more_results() && $conexion->next_result());
    }

    /* Crea la base de datos y todas sus tablas ejecutando el script SQL inicial */
    public function crearBaseDatos(): string
    {
        $conexion = null;
        try {
            $sql = $this->leerScriptSQL("crearBD-Lavuelta2026.sql");
            /* Conexión al servidor (sin BD): es el propio script el que la crea */
            $conexion = $this->conectarServidor();
            $this->ejecutarMultiplesSentencias($conexion, $sql);
            return "Base de datos '{$this->database}' creada correctamente.";
        } catch (Exception $e) {
            return "Error al crear la base de datos: " . $e->getMessage();
        } finally {
            $conexion?->close();
        }
    }

    /* Elimina por completo la base de datos (estructura y datos) ejecutando el script SQL de borrado */
    public function borrarBaseDatos(): string
    {
        $conexion = null;
        try {
            $sql = $this->leerScriptSQL("borrarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $this->ejecutarMultiplesSentencias($conexion, $sql);
            return "Base de datos '{$this->database}' borrada correctamente.";
        } catch (Exception $e) {
            return "Error al borrar la base de datos: " . $e->getMessage();
        } finally {
            $conexion?->close();
        }
    }
    
    /* Vacía el contenido de todas las tablas ejecutando el script SQL de reinicialización */
    /* Las claves foráneas se reactivan en el finally: si el script falla a mitad, no quedan desactivadas */
    public function inicializarBaseDatos(): string
    {
        $conexion = null;
        try {
            $sql = $this->leerScriptSQL("reinicializarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $this->ejecutarMultiplesSentencias($conexion, $sql);
            return "Base de datos '{$this->database}' reinicializada: todas las tablas están vacías.";
        } catch (Exception $e) {
            return "Error al reinicializar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                try {
                    $conexion->query("SET FOREIGN_KEY_CHECKS = 1");
                } catch (Exception $e) {
                    /* La conexión ya no es utilizable: no hay nada más que reactivar */
                }
                $conexion->close();
            }
        }
    }
    
    /* Carga la información de las 21 etapas de la carrera desde el archivo en formato CSV (etapas.csv) */
    /* Formato: num;fecha;salida;llegada;distancia;tipo  (la distancia llega como "9.4 km") */
    public function cargarCSV(): string
    {
        $conexion = null;
        $sentencia = null;
        $fichero = false;
        try {
            $conexion = $this->conectarBaseDatos();
            $sentencia = $conexion->prepare($this->leerScriptSQL("insertarEtapa.sql"));

            $fichero = fopen(__DIR__ . "/etapas.csv", "r");
            if ($fichero === false) {
                throw new Exception("No se pudo abrir el fichero etapas.csv.");
            }

            fgetcsv($fichero, null, ";"); /* Salta la línea de cabecera */
            $insertadas = 0;
            while (($fila = fgetcsv($fichero, null, ";")) !== false) {
                if (count($fila) < 5) {
                    continue; /* Líneas vacías al final del fichero */
                }
                $etapa      = (int) $fila[0];
                $fecha      = trim($fila[1]);
                $salida     = trim($fila[2]);
                $llegada    = trim($fila[3]);
                $kilometros = (float) $fila[4]; /* "9.4 km" -> 9.4 */

                $sentencia->bind_param("isssd", $etapa, $fecha, $salida, $llegada, $kilometros);
                $sentencia->execute();
                $insertadas++;
            }
            return "Etapas cargadas desde etapas.csv: $insertadas.";
        } catch (Exception $e) {
            return "Error al cargar etapas.csv: " . $e->getMessage();
        } finally {
            if ($fichero !== false) {
                fclose($fichero);
            }
            $sentencia?->close();
            $conexion?->close();
        }
    }

    /* Carga los equipos y sus corredores desde el archivo en formato JSON (lavuelta.json) */
    /* El JSON no trae id_equipo: se numeran los equipos en el orden del fichero (1..23) */
    public function cargarJSON(): string
    {
        $conexion = null;
        $sentenciaEquipo = null;
        $sentenciaCorredor = null;
        try {
            $contenido = file_get_contents(__DIR__ . "/../js/lavuelta.json");
            if ($contenido === false) {
                throw new Exception("No se pudo leer el fichero lavuelta.json.");
            }
            $datos = json_decode($contenido, true, 512, JSON_THROW_ON_ERROR);

            $conexion = $this->conectarBaseDatos();
            $sentenciaEquipo   = $conexion->prepare($this->leerScriptSQL("insertarEquipo.sql"));
            $sentenciaCorredor = $conexion->prepare($this->leerScriptSQL("insertarCorredor.sql"));

            $equipos = 0;
            $corredores = 0;
            foreach ($datos["equipos"] as $indice => $equipo) {
                $idEquipo  = $indice + 1;
                $codigoUci = $equipo["codigo_uci"];
                $nombre    = $equipo["nombre"];
                $sentenciaEquipo->bind_param("iss", $idEquipo, $codigoUci, $nombre);
                $sentenciaEquipo->execute();
                $equipos++;

                foreach ($equipo["corredores"] as $corredor) {
                    $dorsal       = (int) $corredor["dorsal"];
                    $nombreCompleto = $corredor["nombre"] . " " . $corredor["apellidos"];
                    $nacionalidad = $corredor["nacionalidad_codigo"];
                    $sentenciaCorredor->bind_param("issi", $dorsal, $nombreCompleto, $nacionalidad, $idEquipo);
                    $sentenciaCorredor->execute();
                    $corredores++;
                }
            }
            return "Cargados desde lavuelta.json: $equipos equipos y $corredores corredores.";
        } catch (Exception $e) {
            return "Error al cargar lavuelta.json: " . $e->getMessage();
        } finally {
            $sentenciaCorredor?->close();
            $sentenciaEquipo?->close();
            $conexion?->close();
        }
    }

    /* Carga los abandonos de la carrera desde el archivo en formato XML (abandonos.xml) */
    /* Formato: <abandonos><etapa numero="N"><abandono dorsal="D">motivo</abandono>...</etapa>...</abandonos> */
    public function cargarXML(): string
    {
        $conexion = null;
        $sentencia = null;
        try {
            $contenido = file_get_contents(__DIR__ . "/abandonos.xml");
            if ($contenido === false) {
                throw new Exception("No se pudo leer el fichero abandonos.xml.");
            }
            $xml = new SimpleXMLElement($contenido);

            $conexion = $this->conectarBaseDatos();
            $sentencia = $conexion->prepare($this->leerScriptSQL("insertarAbandono.sql"));

            $insertados = 0;
            foreach ($xml->etapa as $etapa) {
                $numEtapa = (int) $etapa["numero"];
                foreach ($etapa->abandono as $abandono) {
                    $dorsal = (int) $abandono["dorsal"];
                    $motivo = trim((string) $abandono);
                    $sentencia->bind_param("iis", $dorsal, $numEtapa, $motivo);
                    $sentencia->execute();
                    $insertados++;
                }
            }
            return "Abandonos cargados desde abandonos.xml: $insertados.";
        } catch (Exception $e) {
            return "Error al cargar abandonos.xml: " . $e->getMessage();
        } finally {
            $sentencia?->close();
            $conexion?->close();
        }
    }

    /* Llama al scraper para obtener los corredores clasificados en una etapa concreta */
    /* Para la etapa 21 los datos se leen de etapa21.csv */
    private function descargarDatosEtapa(int $numEtapa): array
    {
        if ($numEtapa === 21) {
            /* Lee la información de la etapa 21 desde el fichero etapa21.csv y la devuelve */
            /* Formato: Puesto;Corredor;Dorsal;Equipo;Tiempo;Diferencia;Bonificacion;Penalizacion */
            $fichero = false;
            try {
                $fichero = fopen(__DIR__ . "/etapa21.csv", "r");
                if ($fichero === false) {
                    throw new Exception("No se pudo abrir el fichero etapa21.csv.");
                }
                fgetcsv($fichero, null, ";"); /* Salta la línea de cabecera */
                $corredores = [];
                while (($fila = fgetcsv($fichero, null, ";")) !== false) {
                    if (count($fila) < 8) {
                        continue;
                    }
                    $corredores[] = new Corredor(
                        trim($fila[0]), trim($fila[1]), trim($fila[2]), trim($fila[3]),
                        trim($fila[4]), trim($fila[5]), trim($fila[6]), trim($fila[7])
                    );
                }
                return $corredores;
            } catch (Exception $e) {
                throw new Exception("Etapa 21: " . $e->getMessage());
            } finally {
                if ($fichero !== false) {
                    fclose($fichero);
                }
            }
        }

        /* Procesa la información de la etapa desde ScraperVuelta y la devuelve */
        $scraper = new ScraperVuelta($this->urlBaseEtapa . $numEtapa);
        return $scraper->procesar();
    }
    
    /* Vacía las clasificaciones previas y carga desde la etapa 1 hasta la etapa indicada utilizando el método descargarDatosEtapa */
    public function obtenerClasificacionEtapas(int $etapa): string
    {
        set_time_limit(300); /* Descargar 21 páginas puede superar los 30 s por defecto de PHP */

        $conexion = null;
        $sentencia = null;
        try {
            $conexion = $this->conectarBaseDatos();
            $conexion->query($this->leerScriptSQL("vaciarClasificacionEtapa.sql"));
            $sentencia = $conexion->prepare($this->leerScriptSQL("insertarClasificacionEtapa.sql"));

            $insertadas = 0;
            $omitidas = 0;
            $sinDatos = [];
            for ($numEtapa = 1; $numEtapa <= $etapa; $numEtapa++) {
                $insertadasEtapa = 0;
                foreach ($this->descargarDatosEtapa($numEtapa) as $corredor) {
                    $dorsal = (int) $corredor->dorsal;
                    if ($dorsal === 0) {
                        continue; /* Registro "Sin datos" del scraper (etapa sin clasificación publicada) */
                    }
                    $posicion     = (int) $corredor->puesto;
                    $tiempo       = $this->tiempoEnSegundos($corredor->tiempo);
                    $bonificacion = $this->tiempoEnSegundos($corredor->bonificacion);
                    $penalizacion = $this->tiempoEnSegundos($corredor->penalizacion);

                    $sentencia->bind_param("iiiiii", $numEtapa, $dorsal, $posicion, $tiempo, $bonificacion, $penalizacion);
                    try {
                        $sentencia->execute();
                        $insertadas++;
                        $insertadasEtapa++;
                    } catch (mysqli_sql_exception $e) {
                        $omitidas++; /* Dorsal que no está en la tabla corredores (clave foránea) */
                    }
                }
                if ($insertadasEtapa === 0) {
                    $sinDatos[] = $numEtapa;
                }
            }

            $mensaje = "Clasificaciones cargadas hasta la etapa $etapa: $insertadas registros.";
            if ($omitidas > 0) {
                $mensaje .= " Omitidos $omitidas registros con dorsales que no están en la tabla de corredores.";
            }
            if (!empty($sinDatos)) {
                $mensaje .= " Etapas sin clasificación publicada: " . implode(", ", $sinDatos) . ".";
            }
            return $mensaje;
        } catch (Exception $e) {
            return "Error al obtener las clasificaciones de las etapas: " . $e->getMessage();
        } finally {
            $sentencia?->close();
            $conexion?->close();
        }
    }
    
    /* Método que abre una única conexión, detecta cual es la última etapa y devuelve todos los datos de las clasificaciones */
    /* Requiere control de excepciones y finally */
    public function obtenerDatosClasificaciones(): array
    {
        $conexion = null;
        $resultado = null;
        try {
            $conexion = $this->conectarBaseDatos();
            $resultado = $conexion->query($this->leerScriptSQL("consultarUltimaEtapa.sql"));
            $ultima = (int) ($resultado->fetch_assoc()["ultima"] ?? 0);

            if ($ultima === 0) {
                return [
                    'etapaActual' => 0,
                    'infoEtapa'   => '',
                    'etapa'       => [],
                    'general'     => [],
                    'equipos'     => []
                ];
            }

            /* La misma conexión se reutiliza en todas las consultas */
            return [
                'etapaActual' => $ultima,
                'infoEtapa'   => $this->obtenerInfoEtapa($conexion, $ultima),
                'etapa'       => $this->obtenerClasificacionEtapaIndividual($conexion, $ultima),
                'general'     => $this->obtenerClasificacionGeneral($conexion, $ultima),
                'equipos'     => $this->obtenerClasificacionEquipos($conexion, $ultima)
            ];
        } catch (Exception $e) {
            /* La captura el controlador y muestra el aviso en la vista */
            throw new Exception("Error al consultar las clasificaciones: " . $e->getMessage());
        } finally {
            if ($resultado instanceof mysqli_result) {
                $resultado->free();
            }
            $conexion?->close();
        }
    }

    /* Devuelve el texto ("Salida > Llegada - dd/mm/aaaa") de una etapa concreta */
    private function obtenerInfoEtapa(mysqli $conexion, int $etapa): string
    {
        $sentencia = null;
        try {
            $sentencia = $conexion->prepare($this->leerScriptSQL("consultarInfoEtapa.sql"));
            $sentencia->bind_param("i", $etapa);
            $sentencia->execute();
            $fila = $sentencia->get_result()->fetch_assoc();

            if ($fila === null) {
                return "";
            }

            $fecha = date("d/m/Y", strtotime($fila["fecha"]));
            return "{$fila['salida']} > {$fila['llegada']} - $fecha";
        } finally {
            $sentencia?->close();
        }
    }

    /* Clasificación individual de una etapa concreta */
    private function obtenerClasificacionEtapaIndividual(mysqli $conexion, int $etapa): array
    {
        $sentencia = null;
        try {
            /* El guion lo llama consultarClasificacionEtapaIndividual.sql, pero el fichero es este */
            $sentencia = $conexion->prepare($this->leerScriptSQL("consultarClasificacionEtapa.sql"));
            $sentencia->bind_param("i", $etapa);
            $sentencia->execute();
            return $sentencia->get_result()->fetch_all(MYSQLI_ASSOC);
        } finally {
            $sentencia?->close();
        }
    }

    /* Clasificación general individual acumulada hasta $hastaEtapa */
    private function obtenerClasificacionGeneral(mysqli $conexion, int $hastaEtapa): array
    {
        $sentencia = null;
        try {
            $sentencia = $conexion->prepare($this->leerScriptSQL("consultarClasificacionGeneral.sql"));
            /* Dos parámetros: etapas <= ? y abandonos <= ? */
            $sentencia->bind_param("ii", $hastaEtapa, $hastaEtapa);
            $sentencia->execute();
            $filas = $sentencia->get_result()->fetch_all(MYSQLI_ASSOC);

            /* El SQL no devuelve la posición: viene ordenado por tiempo, así que es el índice + 1 */
            $general = [];
            foreach ($filas as $i => $fila) {
                $general[] = [
                    'posicion'     => $i + 1,
                    'dorsal'       => $fila['dorsal'],
                    'ciclista'     => $fila['ciclista'],
                    'nacionalidad' => $fila['nacionalidad'],
                    'equipo'       => $fila['equipo'],
                    'tiempo'       => (string) $fila['tiempo_total']
                ];
            }
            return $general;
        } finally {
            $sentencia?->close();
        }
    }

    /* Clasificación general por equipos hasta $hastaEtapa (suma de los 3 mejores tiempos por etapa) */
    private function obtenerClasificacionEquipos(mysqli $conexion, int $hastaEtapa): array
    {
        $sentencia = null;
        try {
            $sentencia = $conexion->prepare($this->leerScriptSQL("consultarClasificacionEquipos.sql"));
            $sentencia->bind_param("i", $hastaEtapa);
            $sentencia->execute();
            $filas = $sentencia->get_result()->fetch_all(MYSQLI_ASSOC);
        } finally {
            $sentencia?->close();
        }

        /* Agrupa los tiempos por etapa y equipo */
        $tiempos = [];
        $infoEquipos = [];
        foreach ($filas as $fila) {
            $tiempos[$fila['etapa']][$fila['id_equipo']][] = (int) $fila['tiempo_segundos'];
            $infoEquipos[$fila['id_equipo']] = [
                'codigo_uci' => $fila['codigo_uci'],
                'equipo'     => $fila['equipo']
            ];
        }

        /* Suma los 3 mejores tiempos de cada equipo en cada etapa */
        $totales = [];
        foreach ($tiempos as $equiposEtapa) {
            foreach ($equiposEtapa as $idEquipo => $lista) {
                sort($lista);
                $totales[$idEquipo] = ($totales[$idEquipo] ?? 0) + array_sum(array_slice($lista, 0, 3));
            }
        }
        asort($totales);

        /* sprintf y no gmdate: el total pasa de 24 h y gmdate volvería a 0 */
        $resultado = [];
        $posicion = 1;
        foreach ($totales as $idEquipo => $segundos) {
            $resultado[] = [
                'posicion'   => $posicion++,
                'codigo_uci' => $infoEquipos[$idEquipo]['codigo_uci'],
                'equipo'     => $infoEquipos[$idEquipo]['equipo'],
                'tiempo'     => sprintf("%d:%02d:%02d", intdiv($segundos, 3600), intdiv($segundos % 3600, 60), $segundos % 60)
            ];
        }
        return $resultado;
    }


    /* Convierte cadenas de tiempo ("04h 58' 01''", "B : 10''") a segundos enteros */
    private function tiempoEnSegundos(string $tiempo): int
    {
        $limpio = trim(str_replace(['B :', 'P :', '+', 'h', "''", "'"], ' ', $tiempo));

        if ($limpio === '' || $limpio === '-') {
            return 0;
        }

        $partes = array_map('intval', preg_split('/\s+/', $limpio));

        if (count($partes) === 3) {
            return ($partes[0] * 3600) + ($partes[1] * 60) + $partes[2];
        }
        if (count($partes) === 2) {
            return ($partes[0] * 60) + $partes[1];
        }

        return $partes[0] ?? 0;
    }

} // Fin de la clase GestorBaseDatos
