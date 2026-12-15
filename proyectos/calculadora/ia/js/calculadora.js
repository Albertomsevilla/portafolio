/* =====================================================================
   SKILL ARCADE · Calculadora de habilidad en videojuegos (versión IA)

   Sigue la misma idea que pide el enunciado:
     - variables globales: sumaTotal, numeroPuntuaciones y variableFilas
     - las filas de la tabla se guardan como TEXTO HTML concatenado
     - la imagen de cada juego se elige con un switch
     - la tabla se pinta sobrescribiendo el contenedor con innerHTML
     - "Eliminar última" busca el último <tr> en variableFilas y lo corta
   y añade encima: pantalla de inicio, medidor animado, rangos, «¿cuánto
   necesito?», géneros con gráfico de radar, logros, tarjeta descargable,
   autocompletar, gráfico de barras, ordenar, deshacer, sonidos, música,
   confeti y guardado automático.
   ===================================================================== */

// ---------------------------------------------------------------------
// 1. VARIABLES GLOBALES (las que pide el enunciado + las del peso)
// ---------------------------------------------------------------------
var sumaTotal = 0;           // suma de todas las puntuaciones
var numeroPuntuaciones = 0;  // cuántas puntuaciones hay
var variableFilas = "";      // HTML de todas las filas de la tabla
var sumaPonderada = 0;       // suma de (puntuación × peso)
var sumaPesos = 0;           // suma de todos los pesos

// Estado de la interfaz (extras de esta versión)
var jugador = "";
var ultimaClaveAnadida = null;   // para animar la fila recién añadida
var nivelAnterior = null;        // para detectar subidas de nivel
var rangoAnterior = null;        // para detectar subidas de rango
var valorMedidorActual = 0;      // para que el número del medidor "cuente"
var orden = { columna: null, sentido: 1 }; // ordenación visual de la tabla
var copiaDeshacer = null;        // copia del estado para "Deshacer"
var sonidoActivo = true;
var musicaActiva = false;
var cargando = true;             // evita confeti, sonidos y avisos al cargar
var logros = { conseguidos: {}, marcas: {} }; // logros y "cosas que has hecho"
var faseInicio = "pulsa";        // pantalla de inicio: "pulsa" -> "nombre" -> "jugando"

var CLAVE_GUARDADO = "skillArcade.v1";
var UMBRAL_MEDIO = 50;
var UMBRAL_ALTO = 75;

// Juegos con imagen propia: sugerencias del autocompletar y su género.
// (La imagen la sigue decidiendo el switch de imagenDelJuego.)
var JUEGOS_CONOCIDOS = [
    { nombre: "Minecraft",    genero: "aventura" },
    { nombre: "Fortnite",     genero: "accion" },
    { nombre: "FIFA",         genero: "deportes" },
    { nombre: "Mario Kart",   genero: "carreras" },
    { nombre: "Zelda",        genero: "aventura" },
    { nombre: "Tetris",       genero: "puzle" },
    { nombre: "Among Us",     genero: "estrategia" },
    { nombre: "GTA",          genero: "accion" },
    { nombre: "Pokémon",      genero: "estrategia" },
    { nombre: "Clash Royale", genero: "estrategia" }
];

var GENEROS = {
    accion:     { nombre: "Acción",     emoji: "💥" },
    deportes:   { nombre: "Deportes",   emoji: "⚽" },
    carreras:   { nombre: "Carreras",   emoji: "🏁" },
    puzle:      { nombre: "Puzle",      emoji: "🧩" },
    estrategia: { nombre: "Estrategia", emoji: "♟️" },
    aventura:   { nombre: "Aventura",   emoji: "🗺️" }
};
var ORDEN_GENEROS = ["accion", "deportes", "carreras", "puzle", "estrategia", "aventura"];

// Rangos "competitivos" (además de los niveles bajo / medio / alto)
var RANGOS = [
    { minimo: 0,  id: "hierro",   nombre: "HIERRO",   emoji: "🔩", color: "#9aa0b8" },
    { minimo: 25, id: "bronce",   nombre: "BRONCE",   emoji: "🥉", color: "#d98b4a" },
    { minimo: 50, id: "plata",    nombre: "PLATA",    emoji: "🥈", color: "#cfd6e6" },
    { minimo: 63, id: "oro",      nombre: "ORO",      emoji: "🥇", color: "#ffd23a" },
    { minimo: 75, id: "platino",  nombre: "PLATINO",  emoji: "💠", color: "#5fe3d0" },
    { minimo: 85, id: "diamante", nombre: "DIAMANTE", emoji: "💎", color: "#7ab8ff" },
    { minimo: 95, id: "leyenda",  nombre: "LEYENDA",  emoji: "👑", color: "#ff2bd6" }
];

// Lista de logros. Cada uno tiene una función que dice si ya se ha conseguido.
var LOGROS = [
    { id: "primera",       emoji: "🎮", nombre: "Primera partida",      desc: "Añade tu primer juego",
      cumple: function (d) { return d.filas.length >= 1; } },
    { id: "calentando",    emoji: "🕹️", nombre: "Calentando motores",   desc: "Ten 3 juegos en el marcador",
      cumple: function (d) { return d.filas.length >= 3; } },
    { id: "coleccionista", emoji: "📚", nombre: "Coleccionista",        desc: "Ten 10 juegos en el marcador",
      cumple: function (d) { return d.filas.length >= 10; } },
    { id: "perfecto",      emoji: "💯", nombre: "Perfeccionista",       desc: "Saca un 100 en algún juego",
      cumple: function (d) { return d.filas.some(function (f) { return f.puntos === 100; }); } },
    { id: "gameover",      emoji: "💀", nombre: "Game Over",            desc: "Apunta un 0 (¡con honestidad!)",
      cumple: function (d) { return d.filas.some(function (f) { return f.puntos === 0; }); } },
    { id: "alto",          emoji: "🏆", nombre: "Nivel alto",           desc: "Llega a nivel ALTO",
      cumple: function (d) { return d.nivel === "alto"; } },
    { id: "leyenda",       emoji: "👑", nombre: "Leyenda viva",         desc: "Alcanza el rango LEYENDA",
      cumple: function (d) { return d.rango === "leyenda"; } },
    { id: "fenix",         emoji: "🔥", nombre: "Fénix",                desc: "Remonta de nivel BAJO a ALTO",
      cumple: function (d) { return d.nivel === "alto" && logros.marcas.estuvoBajo === true; } },
    { id: "todoterreno",   emoji: "🌈", nombre: "Todoterreno",          desc: "Juega a los 6 géneros",
      cumple: function (d) { return contarGeneros(d.filas) === 6; } },
    { id: "especialista",  emoji: "🎯", nombre: "Especialista",         desc: "3 juegos del mismo género con 80 o más",
      cumple: function (d) { return hayEspecialista(d.filas); } },
    { id: "explorador",    emoji: "🧭", nombre: "Explorador",           desc: "Añade un juego sin imagen propia",
      cumple: function (d) { return d.filas.some(function (f) { return imagenDelJuego(f.juego) === "generica.png"; }); } },
    { id: "equilibrista",  emoji: "⚖️", nombre: "Equilibrista",         desc: "Equilibra los pesos",
      cumple: function () { return logros.marcas.equilibrar === true; } },
    { id: "viajero",       emoji: "⏪", nombre: "Viajero en el tiempo", desc: "Deshaz un cambio",
      cumple: function () { return logros.marcas.deshacer === true; } },
    { id: "fotografo",     emoji: "📸", nombre: "Fotógrafo",            desc: "Descarga tu tarjeta de jugador",
      cumple: function () { return logros.marcas.tarjeta === true; } },
    { id: "dj",            emoji: "🎵", nombre: "DJ",                   desc: "Activa la música",
      cumple: function () { return logros.marcas.musica === true; } }
];

// Atajo para no escribir document.getElementById todo el rato
function $(id) { return document.getElementById(id); }


// ---------------------------------------------------------------------
// 2. UTILIDADES DE TEXTO Y NÚMEROS
// ---------------------------------------------------------------------

// "  Pokémon  " -> "pokemon"  (minúsculas, sin tildes y sin espacios de más)
function normalizar(texto) {
    return String(texto).trim().toLowerCase()
        .normalize("NFD").replace(/[̀-ͯ]/g, "")
        .replace(/\s+/g, " ");
}

// Evita que un nombre como "<b>hola" rompa el HTML de la tabla
function escaparHTML(texto) {
    return String(texto)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

// Convierte "7,5" o "7.5" en el número 7.5 (NaN si no es un número)
function leerNumero(texto) {
    texto = texto.trim().replace(",", ".");
    if (texto === "") return NaN;
    return Number(texto);
}

// 7.5 -> "7,5"   |   formatoDecimales(7.5, 2) -> "7,50"
function formato(numero) {
    return numero.toLocaleString("es-ES", { maximumFractionDigits: 2 });
}
function formatoDecimales(numero, decimales) {
    return numero.toLocaleString("es-ES", { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
}

// Redondeo a 2 decimales (evita cosas como 2.9999999998)
function redondear(numero) {
    return Math.round(numero * 100) / 100;
}

function claseNivel(puntuacion) {
    if (puntuacion < UMBRAL_MEDIO) return "baja";
    if (puntuacion < UMBRAL_ALTO) return "media";
    return "alta";
}


// ---------------------------------------------------------------------
// 3. IMAGEN DE CADA JUEGO CON SWITCH (lo que pide el enunciado)
// ---------------------------------------------------------------------
function imagenDelJuego(nombre) {
    var imagen;
    switch (normalizar(nombre)) {
        case "minecraft":
            imagen = "minecraft.png";
            break;
        case "fortnite":
            imagen = "fortnite.png";
            break;
        case "fifa":
        case "ea sports fc":
        case "ea fc":
        case "fc 25":
        case "fc 26":
            imagen = "fifa.png";
            break;
        case "mario kart":
        case "mario kart 8":
        case "mario kart world":
            imagen = "mario-kart.png";
            break;
        case "zelda":
        case "the legend of zelda":
        case "zelda breath of the wild":
        case "zelda tears of the kingdom":
            imagen = "zelda.png";
            break;
        case "tetris":
            imagen = "tetris.png";
            break;
        case "among us":
            imagen = "among-us.png";
            break;
        case "gta":
        case "gta v":
        case "gta 5":
        case "gta vi":
        case "gta 6":
        case "grand theft auto":
            imagen = "gta.png";
            break;
        case "pokemon":
            imagen = "pokemon.png";
            break;
        case "clash royale":
            imagen = "clash-royale.png";
            break;
        default:
            imagen = "generica.png";   // juego sin imagen propia
    }
    return imagen;
}

// Si el juego es conocido, propone su género
function generoSugerido(nombre) {
    var clave = normalizar(nombre);
    for (var i = 0; i < JUEGOS_CONOCIDOS.length; i++) {
        if (normalizar(JUEGOS_CONOCIDOS[i].nombre) === clave) return JUEGOS_CONOCIDOS[i].genero;
    }
    return null;
}


// ---------------------------------------------------------------------
// 4. FILAS DE LA TABLA (texto HTML concatenado en variableFilas)
//    Cada <tr> lleva sus datos en atributos data-* para poder leerlos
//    después (eliminar, equilibrar pesos, estadísticas, guardar...).
// ---------------------------------------------------------------------
function crearFila(juego, puntuacion, peso, genero) {
    var clave = normalizar(juego);
    if (!GENEROS[genero]) genero = "accion";
    return '<tr data-clave="' + escaparHTML(clave) + '" data-juego="' + escaparHTML(juego) +
               '" data-puntos="' + puntuacion + '" data-peso="' + peso + '" data-genero="' + genero + '">' +
               '<td class="c-img"><img src="img/' + imagenDelJuego(juego) + '" alt="" ' +
                   'onerror="this.onerror=null;this.src=\'img/generica.png\'"></td>' +
               '<td class="c-juego">' + escaparHTML(juego) + '</td>' +
               '<td class="c-puntos"><span class="chip ' + claseNivel(puntuacion) + '">' + formato(puntuacion) + '</span></td>' +
               '<td class="c-peso">×' + formato(peso) + '</td>' +
           '</tr>';
}

// Convierte el texto de variableFilas en una lista de objetos
function leerFilas() {
    var plantilla = document.createElement("template");
    plantilla.innerHTML = "<table><tbody>" + variableFilas + "</tbody></table>";
    var filas = plantilla.content.querySelectorAll("tr");
    var lista = [];
    for (var i = 0; i < filas.length; i++) {
        lista.push({
            clave: filas[i].dataset.clave,
            juego: filas[i].dataset.juego,
            puntos: Number(filas[i].dataset.puntos),
            peso: Number(filas[i].dataset.peso),
            genero: GENEROS[filas[i].dataset.genero] ? filas[i].dataset.genero : "accion"
        });
    }
    return lista;
}

// Recalcula las variables globales a partir de las filas
// (se usa al cargar, al equilibrar y al deshacer, para evitar errores de decimales)
function recalcularTotales() {
    var filas = leerFilas();
    sumaTotal = 0; numeroPuntuaciones = 0; sumaPonderada = 0; sumaPesos = 0;
    for (var i = 0; i < filas.length; i++) {
        sumaTotal += filas[i].puntos;
        numeroPuntuaciones += 1;
        sumaPonderada += filas[i].puntos * filas[i].peso;
        sumaPesos += filas[i].peso;
    }
}

// ¿Ya está ese juego en la tabla? (buscamos su clave dentro del texto)
function juegoRepetido(juego) {
    return variableFilas.indexOf('data-clave="' + escaparHTML(normalizar(juego)) + '"') !== -1;
}


// ---------------------------------------------------------------------
// 5. AGREGAR PUNTUACIÓN
// ---------------------------------------------------------------------
function agregarPuntuacion() {
    var cajaJuego = $("cajaJuego");
    var cajaPuntuacion = $("cajaPuntuacion");
    var cajaPeso = $("cajaPeso");

    cerrarSugerencias();
    var juego = cajaJuego.value.trim().replace(/\s+/g, " ");
    var puntuacion = leerNumero(cajaPuntuacion.value);
    var textoPeso = cajaPeso.value.trim();
    var peso = textoPeso === "" ? 1 : leerNumero(textoPeso);
    var genero = $("cajaGenero").value;

    // --- Validaciones ---
    if (juego === "") {
        return error("Escribe el nombre del juego.", cajaJuego);
    }
    if (juego.length > 40) {
        return error("El nombre es demasiado largo (máximo 40 caracteres).", cajaJuego);
    }
    if (isNaN(puntuacion) || puntuacion < 0 || puntuacion > 100) {
        return error("La puntuación tiene que ser un número entre 0 y 100.", cajaPuntuacion);
    }
    if (isNaN(peso) || peso <= 0) {
        return error("El peso tiene que ser un número mayor que 0 (por ejemplo 0,7 o 1,3).", cajaPeso);
    }
    if (peso > 10) {
        return error("Ese peso es demasiado grande: usa un valor entre 0,1 y 10.", cajaPeso);
    }
    if (juegoRepetido(juego)) {
        return error("«" + juego + "» ya está en el marcador. No se puede añadir dos veces.", cajaJuego);
    }

    puntuacion = redondear(puntuacion);
    peso = redondear(peso);

    // --- Actualizar las variables globales ---
    sumaTotal += puntuacion;
    numeroPuntuaciones += 1;
    sumaPonderada += puntuacion * peso;
    sumaPesos += peso;

    // --- Concatenar la fila nueva ---
    variableFilas += crearFila(juego, puntuacion, peso, genero);
    ultimaClaveAnadida = normalizar(juego);

    // --- Dejar todo listo para el siguiente juego ---
    cajaJuego.value = "";
    cajaPuntuacion.value = "";
    cajaPeso.value = "";
    $("deslizador").value = 50;
    $("avisoPuntuacion").textContent = "";
    mostrarMensaje("");
    quitarErrores();
    cajaJuego.focus();

    sonar("agregar");
    actualizarTodo();
}


// ---------------------------------------------------------------------
// 6. MOSTRAR LA TABLA (media, fila de resumen e innerHTML)
// ---------------------------------------------------------------------
function mostrarTabla() {
    var contenedor = $("contenedor");

    if (numeroPuntuaciones === 0) {
        contenedor.innerHTML =
            '<div class="vacio"><span class="moneda">INSERT COIN</span>' +
            'Añade tu primera puntuación para empezar la partida.</div>';
        return;
    }

    var media = sumaTotal / numeroPuntuaciones;
    var mediaPonderada = sumaPonderada / sumaPesos;
    var nivel = datosNivel(mediaPonderada);

    // Fila de resumen: imagen del nivel, texto y medias con 2 decimales
    var variableResumen =
        '<tr>' +
            '<td class="c-img"><img src="img/' + nivel.imagen + '" alt="' + nivel.nombre + '"></td>' +
            '<td><span class="resumen-nivel">' + nivel.texto + '</span></td>' +
            '<td><span class="resumen-dato">Media</span><span class="resumen-num">' + formatoDecimales(media, 2) + '</span></td>' +
            '<td><span class="resumen-dato">Ponderada</span><span class="resumen-num">' + formatoDecimales(mediaPonderada, 2) + '</span></td>' +
        '</tr>';

    var cabecera =
        '<tr>' +
            '<th class="c-img">Imagen</th>' +
            '<th><button type="button" data-orden="juego">Juego</button></th>' +
            '<th><button type="button" data-orden="puntos">Puntuación</button></th>' +
            '<th><button type="button" data-orden="peso">Peso</button></th>' +
        '</tr>';

    // La tabla completa, como en la pista del enunciado
    var variableTabla = '<table class="marcador">' +
        '<thead>' + cabecera + '</thead>' +
        '<tbody>' + variableFilas + '</tbody>' +
        '<tfoot>' + variableResumen + '</tfoot>' +
    '</table>';

    contenedor.innerHTML = variableTabla;

    decorarTabla();
}

// Retoques después de pintar: género, insignia "ÚLTIMA", animación y orden
function decorarTabla() {
    var cuerpo = document.querySelector(".marcador tbody");
    if (!cuerpo) return;
    var filas = cuerpo.querySelectorAll("tr");

    // La última fila del texto es la que borrará "Eliminar última"
    filas[filas.length - 1].classList.add("ultima");

    for (var g = 0; g < filas.length; g++) {
        var celda = filas[g].querySelector(".c-juego");
        if (filas[g].classList.contains("ultima")) {
            celda.insertAdjacentHTML("beforeend", '<span class="insignia-ultima">ÚLTIMA</span>');
        }
        var datosGenero = GENEROS[filas[g].dataset.genero];
        if (datosGenero) {
            celda.insertAdjacentHTML("beforeend",
                '<span class="genero-tag">' + datosGenero.emoji + " " + datosGenero.nombre + "</span>");
        }
        if (filas[g].dataset.clave === ultimaClaveAnadida) filas[g].classList.add("entra");
    }
    ultimaClaveAnadida = null;

    // Ordenación visual: solo cambia el orden en pantalla, no variableFilas
    var botones = document.querySelectorAll(".marcador th button");
    for (var j = 0; j < botones.length; j++) {
        if (botones[j].dataset.orden === orden.columna) {
            botones[j].setAttribute("aria-sort", orden.sentido === 1 ? "ascending" : "descending");
        }
    }
    if (orden.columna) {
        var lista = Array.prototype.slice.call(filas);
        lista.sort(function (a, b) {
            if (orden.columna === "juego") {
                return a.dataset.clave.localeCompare(b.dataset.clave, "es") * orden.sentido;
            }
            return (Number(a.dataset[orden.columna]) - Number(b.dataset[orden.columna])) * orden.sentido;
        });
        for (var k = 0; k < lista.length; k++) cuerpo.appendChild(lista[k]);
    }
}

function cambiarOrden(columna) {
    if (orden.columna !== columna) {
        orden.columna = columna;
        orden.sentido = columna === "juego" ? 1 : -1;  // puntos y peso: de mayor a menor
    } else if ((orden.sentido === 1) === (columna === "juego")) {
        orden.sentido = -orden.sentido;               // segundo clic: invertir
    } else {
        orden.columna = null;                         // tercer clic: orden original
    }
    sonar("clic");
    mostrarTabla();
    guardar();
}


// ---------------------------------------------------------------------
// 7. NIVEL DE HABILIDAD Y RANGO
// ---------------------------------------------------------------------
function datosNivel(media) {
    if (media < UMBRAL_MEDIO) {
        return { nombre: "bajo", minimo: 0, imagen: "nivel-bajo.png", color: "#ff3b5c",
                 texto: "NIVEL BAJO · ¡A entrenar!" };
    }
    if (media < UMBRAL_ALTO) {
        return { nombre: "medio", minimo: UMBRAL_MEDIO, imagen: "nivel-medio.png", color: "#ffa53a",
                 texto: "NIVEL MEDIO · ¡Vas bien!" };
    }
    return { nombre: "alto", minimo: UMBRAL_ALTO, imagen: "nivel-alto.png", color: "#3dff8b",
             texto: "NIVEL ALTO · ¡Leyenda!" };
}

function datosRango(media) {
    var rango = RANGOS[0];
    for (var i = 0; i < RANGOS.length; i++) {
        if (media >= RANGOS[i].minimo) rango = RANGOS[i];
    }
    return rango;
}

function indiceRango(id) {
    for (var i = 0; i < RANGOS.length; i++) if (RANGOS[i].id === id) return i;
    return -1;
}


// ---------------------------------------------------------------------
// 8. ELIMINAR LA ÚLTIMA PUNTUACIÓN (cortando el texto de variableFilas)
// ---------------------------------------------------------------------
function eliminarUltima() {
    if (numeroPuntuaciones === 0) {
        sonar("error");
        mostrarMensaje("No hay ninguna puntuación que eliminar.", "info");
        return;
    }

    // Animación de salida de la fila y, después, el borrado de verdad
    var filaPantalla = document.querySelector(".marcador tr.ultima");
    if (filaPantalla) filaPantalla.classList.add("sale");
    $("botonEliminar").disabled = true;
    setTimeout(function () {
        $("botonEliminar").disabled = false;
        hacerEliminacion();
    }, filaPantalla && !movimientoReducido() ? 360 : 0);
}

function hacerEliminacion() {
    guardarCopiaDeshacer();

    // Buscar dónde empieza la última fila (el último "<tr") y dónde acaba
    var inicio = variableFilas.lastIndexOf("<tr");
    var fin = variableFilas.lastIndexOf("</tr>") + "</tr>".length;
    var ultimaFila = variableFilas.substring(inicio, fin);

    // Sacar de ese texto la puntuación, el peso y el nombre
    var puntuacion = Number(textoEntre(ultimaFila, 'data-puntos="', '"'));
    var peso = Number(textoEntre(ultimaFila, 'data-peso="', '"'));
    var juego = textoEntre(ultimaFila, '<td class="c-juego">', "</td>");

    // Restar de las variables globales
    sumaTotal -= puntuacion;
    numeroPuntuaciones -= 1;
    sumaPonderada -= puntuacion * peso;
    sumaPesos -= peso;

    // Quitar la fila: nos quedamos con el texto de ANTES del último <tr>
    variableFilas = variableFilas.substring(0, inicio);

    if (numeroPuntuaciones === 0) recalcularTotales(); // deja todo exactamente a 0

    mostrarMensaje("");
    sonar("eliminar");
    actualizarTodo();
    tostada("Eliminada «" + decodificar(juego) + "»", true);
}

// Devuelve el texto que hay entre "desde" y "hasta"
function textoEntre(texto, desde, hasta) {
    var a = texto.indexOf(desde) + desde.length;
    var b = texto.indexOf(hasta, a);
    return texto.substring(a, b);
}

// "&lt;b&gt;" -> "<b>" (para mostrar el nombre en la tostada)
function decodificar(html) {
    var area = document.createElement("textarea");
    area.innerHTML = html;
    return area.value;
}


// ---------------------------------------------------------------------
// 9. REINICIAR LA TABLA
// ---------------------------------------------------------------------
function reiniciarTabla() {
    $("cajaJuego").value = "";
    $("cajaPuntuacion").value = "";
    $("cajaPeso").value = "";
    $("deslizador").value = 50;
    $("avisoPuntuacion").textContent = "";
    quitarErrores();

    if (numeroPuntuaciones === 0) {
        mostrarMensaje("La tabla ya está vacía.", "info");
        return;
    }
    guardarCopiaDeshacer();

    sumaTotal = 0;
    numeroPuntuaciones = 0;
    variableFilas = "";
    sumaPonderada = 0;
    sumaPesos = 0;

    mostrarMensaje("");
    sonar("reiniciar");
    actualizarTodo();
    tostada("Marcador reiniciado", true);
}


// ---------------------------------------------------------------------
// 10. EQUILIBRAR PESOS (que sumen lo mismo que el número de juegos)
// ---------------------------------------------------------------------
function equilibrarPesos() {
    if (numeroPuntuaciones === 0 || pesosEquilibrados()) return;
    guardarCopiaDeshacer();

    var filas = leerFilas();
    var factor = numeroPuntuaciones / sumaPesos;
    var acumulado = 0;
    variableFilas = "";
    for (var i = 0; i < filas.length; i++) {
        var nuevoPeso;
        if (i < filas.length - 1) {
            nuevoPeso = Math.max(0.01, redondear(filas[i].peso * factor));
            acumulado += nuevoPeso;
        } else {
            // El último absorbe el redondeo para que la suma sea exacta
            nuevoPeso = Math.max(0.01, redondear(numeroPuntuaciones - acumulado));
        }
        variableFilas += crearFila(filas[i].juego, filas[i].puntos, nuevoPeso, filas[i].genero);
    }
    recalcularTotales();
    logros.marcas.equilibrar = true;

    sonar("nivel");
    actualizarTodo();
    tostada("Pesos equilibrados: ahora suman " + formato(redondear(sumaPesos)), true);
}

function pesosEquilibrados() {
    return Math.abs(sumaPesos - numeroPuntuaciones) < 0.005;
}


// ---------------------------------------------------------------------
// 11. ACTUALIZAR TODA LA PANTALLA
// ---------------------------------------------------------------------
function actualizarTodo() {
    mostrarTabla();
    actualizarMedidor();
    actualizarNecesito();
    actualizarEstadisticas();
    actualizarRadar();
    actualizarAvisoPesos();
    comprobarLogros();
    guardar();
}

function actualizarMedidor() {
    var arco = $("medidorArco");
    var circunferencia = 2 * Math.PI * 84;
    arco.style.strokeDasharray = circunferencia;

    var imagen = $("imagenNivel");
    var raiz = document.documentElement;

    if (numeroPuntuaciones === 0) {
        arco.style.strokeDashoffset = circunferencia;
        raiz.style.setProperty("--nivel-color", "#22f2ff");
        imagen.src = "img/generica.png";
        $("textoNivel").textContent = "INSERT COIN";
        $("rango").hidden = true;
        animarNumero($("valorMedidor"), valorMedidorActual, 0, true);
        animarNumero($("valorMedia"), leerValor("valorMedia"), 0);
        animarNumero($("valorPonderada"), leerValor("valorPonderada"), 0);
        valorMedidorActual = 0;
        nivelAnterior = null;
        rangoAnterior = null;
        return;
    }

    var media = sumaTotal / numeroPuntuaciones;
    var ponderada = sumaPonderada / sumaPesos;
    var nivel = datosNivel(ponderada);
    var rango = datosRango(ponderada);

    arco.style.strokeDashoffset = circunferencia * (1 - ponderada / 100);
    raiz.style.setProperty("--nivel-color", nivel.color);
    $("textoNivel").textContent = nivel.texto;
    if (nivel.nombre === "bajo") logros.marcas.estuvoBajo = true;

    if (nivelAnterior !== nivel.nombre) {
        imagen.src = "img/" + nivel.imagen;
        imagen.alt = "Nivel " + nivel.nombre;
        reiniciarAnimacion(imagen, "salta");
        if (!cargando && subeDeNivel(nivelAnterior, nivel.nombre)) {
            sonar("nivel");
            if (nivel.nombre === "alto") lanzarConfeti();
        }
    }
    nivelAnterior = nivel.nombre;

    // Rango
    var caja = $("rango");
    caja.hidden = false;
    caja.style.setProperty("--rango-color", rango.color);
    $("rangoEmoji").textContent = rango.emoji;
    $("rangoNombre").textContent = rango.nombre;
    if (rangoAnterior !== rango.id) {
        reiniciarAnimacion(caja, "sube");
        if (!cargando && rangoAnterior && indiceRango(rango.id) > indiceRango(rangoAnterior)) {
            tostada(rango.emoji + " ¡Has subido a rango " + rango.nombre + "!", false);
        }
    }
    rangoAnterior = rango.id;

    animarNumero($("valorMedidor"), valorMedidorActual, ponderada, true);
    animarNumero($("valorMedia"), leerValor("valorMedia"), media);
    animarNumero($("valorPonderada"), leerValor("valorPonderada"), ponderada);
    valorMedidorActual = ponderada;
}

function subeDeNivel(antes, ahora) {
    var escala = { bajo: 1, medio: 2, alto: 3 };
    return antes !== null && escala[ahora] > escala[antes];
}

function reiniciarAnimacion(elemento, clase) {
    elemento.classList.remove(clase);
    void elemento.offsetWidth;      // fuerza al navegador a "olvidar" la animación
    elemento.classList.add(clase);
}

function leerValor(id) {
    return Number($(id).dataset.valor || 0);
}

// Hace que el número "cuente" desde el valor viejo hasta el nuevo
function animarNumero(elemento, desde, hasta, entero) {
    elemento.dataset.valor = hasta;
    var duracion = movimientoReducido() ? 0 : 700;
    var inicio = performance.now();
    function paso(ahora) {
        var t = duracion === 0 ? 1 : Math.min(1, (ahora - inicio) / duracion);
        var suave = 1 - Math.pow(1 - t, 3);
        var valor = desde + (hasta - desde) * suave;
        if (entero) {
            elemento.textContent = numeroPuntuaciones === 0 && t === 1 ? "--" : Math.round(valor);
        } else {
            elemento.textContent = formatoDecimales(valor, 2);
        }
        if (t < 1) requestAnimationFrame(paso);
    }
    requestAnimationFrame(paso);
}


// ---------------------------------------------------------------------
// 12. ¿CUÁNTO NECESITO? (puntuación necesaria en el próximo juego)
//     Si el próximo juego tiene peso 1 y saca x puntos:
//       (sumaPonderada + x) / (sumaPesos + 1) >= objetivo
//       x >= objetivo × (sumaPesos + 1) − sumaPonderada
// ---------------------------------------------------------------------
function puntosParaLlegar(objetivo) {
    return objetivo * (sumaPesos + 1) - sumaPonderada;
}

// Si ni con un 100 basta, ¿cuántos juegos con 100 hacen falta?
function juegosConCien(objetivo) {
    return Math.ceil((objetivo * sumaPesos - sumaPonderada) / (100 - objetivo) - 1e-9);
}

function frasePara(objetivo, nombreMeta) {
    var x = Math.max(0, Math.ceil(puntosParaLlegar(objetivo) - 1e-9));
    if (x <= 100) {
        return "Saca un <b>" + x + "</b> en tu próximo juego para llegar a " + nombreMeta + ".";
    }
    return "Ni con un 100 llegas a " + nombreMeta + " en un solo juego: necesitas <b>" +
        juegosConCien(objetivo) + " juegos con 100</b>.";
}

function actualizarNecesito() {
    var lista = $("necesito");
    if (numeroPuntuaciones === 0) {
        lista.innerHTML = "<li>Añade tu primer juego y te diré cuánto necesitas para subir.</li>";
        return;
    }
    var ponderada = sumaPonderada / sumaPesos;
    var nivel = datosNivel(ponderada);
    var rango = datosRango(ponderada);
    var html = "";

    // Siguiente nivel (bajo -> medio -> alto)
    if (nivel.nombre === "bajo") html += "<li>" + frasePara(UMBRAL_MEDIO, "nivel <b>MEDIO</b>") + "</li>";
    if (nivel.nombre !== "alto") html += "<li>" + frasePara(UMBRAL_ALTO, "nivel <b>ALTO</b>") + "</li>";

    // Siguiente rango, si no coincide con el siguiente nivel
    var siguiente = RANGOS[indiceRango(rango.id) + 1];
    if (siguiente && siguiente.minimo !== UMBRAL_MEDIO && siguiente.minimo !== UMBRAL_ALTO) {
        html += "<li>" + frasePara(siguiente.minimo, "rango " + siguiente.emoji + " <b>" + siguiente.nombre + "</b>") + "</li>";
    }
    if (!siguiente) html += "<li>👑 Estás en lo más alto. ¡No se puede subir más!</li>";

    // Margen para no bajar de nivel
    if (nivel.minimo > 0) {
        var minimo = Math.ceil(puntosParaLlegar(nivel.minimo) - 1e-9);
        if (minimo <= 0) {
            html += "<li>🛡️ Aunque saques un <b>0</b>, sigues en nivel " + nivel.nombre.toUpperCase() + ".</li>";
        } else {
            html += "<li>🛡️ Para no bajar de nivel, saca al menos un <b>" + minimo + "</b>.</li>";
        }
    }
    lista.innerHTML = html;
}


// ---------------------------------------------------------------------
// 13. ESTADÍSTICAS, BARRAS Y RADAR
// ---------------------------------------------------------------------
function actualizarEstadisticas() {
    var filas = leerFilas();
    var grafico = $("grafico");
    $("statJuegos").textContent = numeroPuntuaciones;
    $("statPesos").textContent = formato(redondear(sumaPesos));
    $("botonEquilibrar").disabled = numeroPuntuaciones === 0 || pesosEquilibrados();

    if (filas.length === 0) {
        $("statMejor").textContent = "—";
        $("statPeor").textContent = "—";
        grafico.innerHTML = '<p class="grafico-vacio">El gráfico aparecerá cuando añadas juegos.</p>';
        return;
    }

    var mejor = filas[0], peor = filas[0];
    for (var i = 1; i < filas.length; i++) {
        if (filas[i].puntos > mejor.puntos) mejor = filas[i];
        if (filas[i].puntos < peor.puntos) peor = filas[i];
    }
    $("statMejor").textContent = mejor.juego + " (" + formato(mejor.puntos) + ")";
    $("statPeor").textContent = filas.length > 1 ? peor.juego + " (" + formato(peor.puntos) + ")" : "—";
    $("statMejor").title = $("statMejor").textContent;
    $("statPeor").title = $("statPeor").textContent;

    // Barras: se crean a 0 y en el siguiente fotograma crecen hasta su valor
    var html = "";
    for (var j = 0; j < filas.length; j++) {
        html += '<div class="barra-fila">' +
                    '<span class="barra-nombre" title="' + escaparHTML(filas[j].juego) + '">' + escaparHTML(filas[j].juego) + '</span>' +
                    '<div class="barra-pista"><div class="barra-relleno ' + claseNivel(filas[j].puntos) +
                        '" data-ancho="' + filas[j].puntos + '"></div></div>' +
                    '<span class="barra-valor">' + formato(filas[j].puntos) + '</span>' +
                '</div>';
    }
    grafico.innerHTML = html;
    requestAnimationFrame(function () {
        requestAnimationFrame(function () {
            var rellenos = grafico.querySelectorAll(".barra-relleno");
            for (var k = 0; k < rellenos.length; k++) {
                rellenos[k].style.width = rellenos[k].dataset.ancho + "%";
            }
        });
    });
}

// Media de cada género (null si no hay juegos de ese género)
function mediasPorGenero(filas) {
    var resultado = {};
    for (var i = 0; i < ORDEN_GENEROS.length; i++) {
        var id = ORDEN_GENEROS[i], suma = 0, cuantos = 0;
        for (var j = 0; j < filas.length; j++) {
            if (filas[j].genero === id) { suma += filas[j].puntos; cuantos++; }
        }
        resultado[id] = cuantos ? suma / cuantos : null;
    }
    return resultado;
}

function contarGeneros(filas) {
    var medias = mediasPorGenero(filas), n = 0;
    for (var id in medias) if (medias[id] !== null) n++;
    return n;
}

function hayEspecialista(filas) {
    var cuenta = {};
    for (var i = 0; i < filas.length; i++) {
        if (filas[i].puntos >= 80) {
            cuenta[filas[i].genero] = (cuenta[filas[i].genero] || 0) + 1;
            if (cuenta[filas[i].genero] >= 3) return true;
        }
    }
    return false;
}

function actualizarRadar() {
    var filas = leerFilas();
    var medias = mediasPorGenero(filas);
    var c = 150, r = 100, n = ORDEN_GENEROS.length;

    function punto(indice, radio) {
        var angulo = -Math.PI / 2 + indice * 2 * Math.PI / n;
        return [c + radio * Math.cos(angulo), c + radio * Math.sin(angulo)];
    }

    var svg = '<svg viewBox="0 0 300 300" role="img" aria-label="Media por género">';
    // Red de fondo (25, 50, 75 y 100)
    for (var nivel = 1; nivel <= 4; nivel++) {
        var puntosRed = [];
        for (var i = 0; i < n; i++) puntosRed.push(punto(i, r * nivel / 4).join(","));
        svg += '<polygon class="radar-red" points="' + puntosRed.join(" ") + '"></polygon>';
    }
    // Ejes y etiquetas
    for (var e = 0; e < n; e++) {
        var extremo = punto(e, r);
        svg += '<line class="radar-eje" x1="' + c + '" y1="' + c + '" x2="' + extremo[0] + '" y2="' + extremo[1] + '"></line>';
        var etiqueta = punto(e, r + 28);
        var g = GENEROS[ORDEN_GENEROS[e]];
        var valor = medias[ORDEN_GENEROS[e]];
        svg += '<text class="radar-etiqueta' + (valor === null ? " apagada" : "") + '" x="' + etiqueta[0] +
               '" y="' + etiqueta[1] + '" text-anchor="middle" dominant-baseline="middle">' + g.emoji + " " + g.nombre + "</text>";
        if (valor !== null) {
            svg += '<text class="radar-valor" x="' + etiqueta[0] + '" y="' + (etiqueta[1] + 17) +
                   '" text-anchor="middle">' + Math.round(valor) + "</text>";
        }
    }
    // Área con las medias
    if (filas.length > 0) {
        var area = [], puntos = "";
        for (var k = 0; k < n; k++) {
            var v = medias[ORDEN_GENEROS[k]] || 0;
            var p = punto(k, r * v / 100);
            area.push(p.join(","));
            if (medias[ORDEN_GENEROS[k]] !== null) {
                puntos += '<circle class="radar-punto" cx="' + p[0] + '" cy="' + p[1] + '" r="4"></circle>';
            }
        }
        svg += '<polygon class="radar-area" points="' + area.join(" ") + '"></polygon>' + puntos;
    }
    svg += "</svg>";
    $("radar").innerHTML = svg;
}

function actualizarAvisoPesos() {
    var aviso = $("avisoPesos");
    if (numeroPuntuaciones === 0 || pesosEquilibrados()) {
        aviso.hidden = true;
        return;
    }
    aviso.hidden = false;
    aviso.innerHTML = "⚖ Los pesos suman <b>" + formato(redondear(sumaPesos)) +
        "</b> y deberían sumar <b>" + numeroPuntuaciones +
        "</b> (uno por juego). Pulsa <b>Equilibrar pesos</b> para compensarlos.";
}


// ---------------------------------------------------------------------
// 14. LOGROS
// ---------------------------------------------------------------------
function comprobarLogros() {
    var filas = leerFilas();
    var datos = { filas: filas, nivel: null, rango: null };
    if (numeroPuntuaciones > 0) {
        var ponderada = sumaPonderada / sumaPesos;
        datos.nivel = datosNivel(ponderada).nombre;
        datos.rango = datosRango(ponderada).id;
    }

    var nuevos = [];
    for (var i = 0; i < LOGROS.length; i++) {
        var logro = LOGROS[i];
        if (!logros.conseguidos[logro.id] && logro.cumple(datos)) {
            logros.conseguidos[logro.id] = true;
            nuevos.push(logro);
        }
    }
    pintarVitrina(nuevos);

    if (!cargando) {
        for (var j = 0; j < nuevos.length; j++) avisarLogro(nuevos[j], j * 700);
    }
}

function pintarVitrina(nuevos) {
    var ids = {};
    for (var n = 0; n < nuevos.length; n++) ids[nuevos[n].id] = true;

    var html = "", total = 0;
    for (var i = 0; i < LOGROS.length; i++) {
        var logro = LOGROS[i];
        var hecho = logros.conseguidos[logro.id] === true;
        if (hecho) total++;
        html += '<li class="logro ' + (hecho ? "conseguido" : "bloqueado") + (ids[logro.id] && !cargando ? " nuevo" : "") + '">' +
                    '<span class="logro-emoji">' + (hecho ? logro.emoji : "🔒") + '</span>' +
                    '<span><span class="logro-nombre">' + logro.nombre + '</span>' +
                    '<span class="logro-desc">' + logro.desc + '</span></span>' +
                '</li>';
    }
    $("vitrina").innerHTML = html;
    $("contadorLogros").textContent = total + " / " + LOGROS.length;
    $("logrosRelleno").style.width = (total / LOGROS.length * 100) + "%";
}

function avisarLogro(logro, retraso) {
    setTimeout(function () {
        var zona = $("avisosLogro");
        var aviso = document.createElement("div");
        aviso.className = "aviso-logro";
        aviso.innerHTML = '<span class="logro-emoji">' + logro.emoji + '</span>' +
            '<span><small>LOGRO DESBLOQUEADO</small><strong>' + logro.nombre + '</strong></span>';
        zona.appendChild(aviso);
        sonar("logro");
        setTimeout(function () {
            aviso.classList.add("fuera");
            setTimeout(function () { if (aviso.parentNode) aviso.parentNode.removeChild(aviso); }, 350);
        }, 3800);
    }, retraso);
}

// Para logros que dependen de una acción (música, tarjeta...)
function marcar(accion) {
    logros.marcas[accion] = true;
    comprobarLogros();
    guardar();
}


// ---------------------------------------------------------------------
// 15. MENSAJES Y TOSTADAS
// ---------------------------------------------------------------------
function quitarErrores() {
    var cajas = document.querySelectorAll("input.invalido");
    for (var i = 0; i < cajas.length; i++) cajas[i].classList.remove("invalido");
}

function mostrarMensaje(texto, tipo) {
    var caja = $("mensaje");
    caja.className = "mensaje" + (tipo ? " " + tipo : "");
    caja.textContent = texto;
}

function error(texto, caja) {
    quitarErrores();
    mostrarMensaje(texto);
    sonar("error");
    if (caja) {
        reiniciarAnimacion(caja, "invalido");
        caja.focus();
    }
    return false;
}

function tostada(texto, conDeshacer) {
    var zona = $("tostadas");
    while (zona.children.length > 1) zona.removeChild(zona.firstChild);

    var caja = document.createElement("div");
    caja.className = "tostada";
    var span = document.createElement("span");
    span.textContent = texto;
    caja.appendChild(span);

    if (conDeshacer && copiaDeshacer) {
        var boton = document.createElement("button");
        boton.type = "button";
        boton.textContent = "Deshacer";
        boton.addEventListener("click", function () {
            deshacer();
            cerrarTostada(caja);
        });
        caja.appendChild(boton);
    }
    zona.appendChild(caja);
    setTimeout(function () { cerrarTostada(caja); }, 6000);
}

function cerrarTostada(caja) {
    if (!caja.parentNode || caja.classList.contains("fuera")) return;
    caja.classList.add("fuera");
    setTimeout(function () { if (caja.parentNode) caja.parentNode.removeChild(caja); }, 300);
}


// ---------------------------------------------------------------------
// 16. DESHACER (guarda una copia antes de eliminar, reiniciar o equilibrar)
// ---------------------------------------------------------------------
function guardarCopiaDeshacer() {
    copiaDeshacer = { filas: variableFilas };
}

function deshacer() {
    if (!copiaDeshacer) {
        mostrarMensaje("No hay nada que deshacer.", "info");
        return;
    }
    variableFilas = copiaDeshacer.filas;
    copiaDeshacer = null;
    recalcularTotales();
    mostrarMensaje("");
    sonar("agregar");
    logros.marcas.deshacer = true;
    actualizarTodo();
    tostada("Cambio deshecho", false);
}


// ---------------------------------------------------------------------
// 17. GUARDADO AUTOMÁTICO EN EL NAVEGADOR (localStorage)
// ---------------------------------------------------------------------
function guardar() {
    try {
        localStorage.setItem(CLAVE_GUARDADO, JSON.stringify({
            filas: variableFilas,
            orden: orden,
            sonido: sonidoActivo,
            musica: musicaActiva,
            jugador: jugador,
            logros: logros
        }));
    } catch (e) { /* modo privado o almacenamiento bloqueado: no pasa nada */ }
}

function cargar() {
    try {
        var datos = JSON.parse(localStorage.getItem(CLAVE_GUARDADO));
        if (!datos) return;
        if (typeof datos.filas === "string") variableFilas = datos.filas;
        if (datos.orden && (datos.orden.columna === null || ["juego", "puntos", "peso"].indexOf(datos.orden.columna) !== -1)) {
            orden = { columna: datos.orden.columna, sentido: datos.orden.sentido === -1 ? -1 : 1 };
        }
        if (datos.sonido === false) sonidoActivo = false;
        if (datos.musica === true) musicaActiva = true;
        if (typeof datos.jugador === "string") jugador = datos.jugador.slice(0, 14);
        if (datos.logros && typeof datos.logros === "object") {
            logros.conseguidos = datos.logros.conseguidos || {};
            logros.marcas = datos.logros.marcas || {};
        }
        recalcularTotales();
    } catch (e) {
        variableFilas = "";
        recalcularTotales();
    }
}


// ---------------------------------------------------------------------
// 18. AUTOCOMPLETAR CON MINIATURAS
// ---------------------------------------------------------------------
var indiceSugerencia = -1;

function mostrarSugerencias() {
    var caja = $("cajaJuego");
    var lista = $("sugerencias");
    var buscado = normalizar(caja.value);

    var coincidencias = JUEGOS_CONOCIDOS.filter(function (juego) {
        return buscado === "" || normalizar(juego.nombre).indexOf(buscado) !== -1;
    });
    if (coincidencias.length === 0 || (coincidencias.length === 1 && normalizar(coincidencias[0].nombre) === buscado)) {
        cerrarSugerencias();
        return;
    }

    var html = "";
    for (var i = 0; i < coincidencias.length; i++) {
        var juego = coincidencias[i].nombre;
        var usado = juegoRepetido(juego);
        var nombre = escaparHTML(juego);
        if (buscado !== "") {
            var pos = normalizar(juego).indexOf(buscado);
            nombre = escaparHTML(juego.substring(0, pos)) + "<mark>" +
                     escaparHTML(juego.substring(pos, pos + buscado.length)) + "</mark>" +
                     escaparHTML(juego.substring(pos + buscado.length));
        }
        html += '<li role="option" id="sug-' + i + '" data-juego="' + escaparHTML(juego) + '"' +
                (usado ? ' class="usado"' : "") + '>' +
                '<img src="img/' + imagenDelJuego(juego) + '" alt="">' +
                '<span>' + nombre + '</span>' +
                (usado ? '<span class="etiqueta-usado">ya añadido</span>' : "") +
                '</li>';
    }
    lista.innerHTML = html;
    lista.hidden = false;
    caja.setAttribute("aria-expanded", "true");
    indiceSugerencia = -1;
}

function cerrarSugerencias() {
    $("sugerencias").hidden = true;
    $("cajaJuego").setAttribute("aria-expanded", "false");
    $("cajaJuego").removeAttribute("aria-activedescendant");
    indiceSugerencia = -1;
}

function moverSugerencia(direccion) {
    var opciones = $("sugerencias").querySelectorAll("li");
    if ($("sugerencias").hidden || opciones.length === 0) return false;
    if (indiceSugerencia >= 0) opciones[indiceSugerencia].classList.remove("activa");
    indiceSugerencia = (indiceSugerencia + direccion + opciones.length) % opciones.length;
    opciones[indiceSugerencia].classList.add("activa");
    opciones[indiceSugerencia].scrollIntoView({ block: "nearest" });
    $("cajaJuego").setAttribute("aria-activedescendant", opciones[indiceSugerencia].id);
    return true;
}

function elegirSugerencia(juego) {
    $("cajaJuego").value = juego;
    ponerGeneroSugerido();
    cerrarSugerencias();
    sonar("clic");
    $("cajaPuntuacion").focus();
}

function ponerGeneroSugerido() {
    var genero = generoSugerido($("cajaJuego").value);
    if (genero) $("cajaGenero").value = genero;
}


// ---------------------------------------------------------------------
// 19. DESLIZADOR Y VALIDACIÓN EN DIRECTO DE LA PUNTUACIÓN
// ---------------------------------------------------------------------
function validarPuntuacionEnDirecto() {
    var caja = $("cajaPuntuacion");
    var aviso = $("avisoPuntuacion");
    var valor = leerNumero(caja.value);
    caja.classList.remove("invalido");

    if (caja.value.trim() === "") {
        aviso.textContent = "";
        return;
    }
    if (isNaN(valor)) {
        aviso.textContent = "Eso no es un número.";
        caja.classList.add("invalido");
    } else if (valor < 0 || valor > 100) {
        aviso.textContent = "Fuera de rango: tiene que estar entre 0 y 100.";
        caja.classList.add("invalido");
    } else {
        aviso.textContent = "";
        $("deslizador").value = valor;
    }
}


// ---------------------------------------------------------------------
// 20. SONIDOS ARCADE Y MÚSICA CHIPTUNE (Web Audio, sin archivos)
// ---------------------------------------------------------------------
var audio = null;

function prepararAudio() {
    try {
        if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
        if (audio.state === "suspended") audio.resume();
        return true;
    } catch (e) { return false; }
}

function nota(frecuencia, inicio, duracion, tipo, volumen) {
    var osc = audio.createOscillator();
    var vol = audio.createGain();
    osc.type = tipo;
    osc.frequency.value = frecuencia;
    vol.gain.setValueAtTime(volumen, inicio);
    vol.gain.exponentialRampToValueAtTime(0.0001, inicio + duracion);
    osc.connect(vol);
    vol.connect(audio.destination);
    osc.start(inicio);
    osc.stop(inicio + duracion + 0.02);
}

function sonar(tipo) {
    if (!sonidoActivo || cargando || !prepararAudio()) return;
    var notas = {
        agregar:   [[660, 0.06], [880, 0.06], [1320, 0.1]],
        eliminar:  [[520, 0.07], [390, 0.07], [260, 0.12]],
        reiniciar: [[700, 0.05], [500, 0.05], [350, 0.05], [200, 0.16]],
        error:     [[160, 0.12], [120, 0.18]],
        clic:      [[1200, 0.03]],
        nivel:     [[523, 0.08], [659, 0.08], [784, 0.08], [1047, 0.22]],
        logro:     [[988, 0.07], [1319, 0.18]],
        moneda:    [[988, 0.08], [1319, 0.3]]
    }[tipo];
    if (!notas) return;
    var t = audio.currentTime;
    for (var i = 0; i < notas.length; i++) {
        nota(notas[i][0], t, notas[i][1], tipo === "error" ? "sawtooth" : "square", 0.06);
        t += notas[i][1] * 0.9;
    }
}

// Música: progresión La menor – Fa – Do – Sol con bajo, arpegio y percusión
var musica = { temporizador: null, paso: 0, siguiente: 0 };
var ACORDES = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
var SEMICORCHEA = 60 / 128 / 4;   // 128 pulsaciones por minuto

function midiAHz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

function programarMusica() {
    while (musica.siguiente < audio.currentTime + 0.12) {
        var paso = musica.paso;
        var acorde = ACORDES[Math.floor(paso / 16) % ACORDES.length];
        var t = musica.siguiente;
        nota(midiAHz(acorde[paso % 3] + 12), t, SEMICORCHEA * 0.9, "square", 0.018);      // arpegio
        if (paso % 4 === 0) nota(midiAHz(acorde[0] - 12), t, SEMICORCHEA * 3.5, "triangle", 0.08); // bajo
        if (paso % 8 === 0) nota(70, t, 0.12, "sine", 0.12);                                // bombo
        if (paso % 4 === 2) nota(7000, t, 0.02, "square", 0.006);                           // charles
        musica.siguiente += SEMICORCHEA;
        musica.paso = (paso + 1) % (16 * ACORDES.length);
    }
}

function arrancarMusica() {
    if (musica.temporizador || !prepararAudio()) return;
    musica.siguiente = audio.currentTime + 0.05;
    musica.temporizador = setInterval(programarMusica, 25);
}

function pararMusica() {
    clearInterval(musica.temporizador);
    musica.temporizador = null;
}

function cambiarMusica() {
    musicaActiva = !musicaActiva;
    if (musicaActiva) {
        arrancarMusica();
        marcar("musica");
    } else {
        pararMusica();
    }
    pintarBotonesAudio();
    guardar();
}

function cambiarSonido() {
    sonidoActivo = !sonidoActivo;
    pintarBotonesAudio();
    guardar();
    sonar("clic");
}

function pintarBotonesAudio() {
    var boton = $("botonSonido");
    boton.textContent = sonidoActivo ? "🔊" : "🔇";
    boton.setAttribute("aria-pressed", sonidoActivo ? "true" : "false");
    $("botonMusica").setAttribute("aria-pressed", musicaActiva ? "true" : "false");
}


// ---------------------------------------------------------------------
// 21. CONFETI PIXELADO (al llegar al nivel alto)
// ---------------------------------------------------------------------
function lanzarConfeti() {
    if (movimientoReducido()) return;
    var lienzo = $("confeti");
    var ctx = lienzo.getContext("2d");
    lienzo.width = window.innerWidth;
    lienzo.height = window.innerHeight;

    var colores = ["#22f2ff", "#ff2bd6", "#ffe03a", "#3dff8b", "#ffa53a"];
    var piezas = [];
    for (var i = 0; i < 160; i++) {
        piezas.push({
            x: lienzo.width / 2 + (Math.random() - 0.5) * 200,
            y: lienzo.height * 0.35,
            vx: (Math.random() - 0.5) * 16,
            vy: -Math.random() * 14 - 4,
            tam: 5 + Math.floor(Math.random() * 3) * 3,
            color: colores[i % colores.length]
        });
    }
    var inicio = performance.now();
    function paso(ahora) {
        var t = ahora - inicio;
        ctx.clearRect(0, 0, lienzo.width, lienzo.height);
        for (var j = 0; j < piezas.length; j++) {
            var p = piezas[j];
            p.vy += 0.42;
            p.vx *= 0.99;
            p.x += p.vx;
            p.y += p.vy;
            ctx.globalAlpha = Math.max(0, 1 - t / 2600);
            ctx.fillStyle = p.color;
            ctx.fillRect(Math.round(p.x), Math.round(p.y), p.tam, p.tam);
        }
        if (t < 2600) {
            requestAnimationFrame(paso);
        } else {
            ctx.clearRect(0, 0, lienzo.width, lienzo.height);
        }
    }
    requestAnimationFrame(paso);
}

function movimientoReducido() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}


// ---------------------------------------------------------------------
// 22. TARJETA DE JUGADOR DESCARGABLE (dibujada con canvas)
// ---------------------------------------------------------------------
function descargarTarjeta() {
    if (numeroPuntuaciones === 0) {
        mostrarMensaje("Añade al menos un juego para crear tu tarjeta.", "info");
        sonar("error");
        return;
    }
    var esperar = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    esperar.then(function () {
        var lienzo = dibujarTarjeta();
        var url = lienzo.toDataURL("image/png");
        $("imagenTarjeta").src = url;
        var enlace = $("enlaceTarjeta");
        enlace.href = url;
        enlace.download = "tarjeta-" + (normalizar(jugador || "jugador").replace(/[^a-z0-9]+/g, "-") || "jugador") + ".png";
        $("modalTarjeta").hidden = false;
        sonar("moneda");
        enlace.focus();
    });
}

function cerrarTarjeta() {
    $("modalTarjeta").hidden = true;
    $("botonTarjeta").focus();
}

function dibujarTarjeta() {
    var W = 900, H = 1260;
    var lienzo = document.createElement("canvas");
    lienzo.width = W;
    lienzo.height = H;
    var ctx = lienzo.getContext("2d");

    var filas = leerFilas();
    var media = sumaTotal / numeroPuntuaciones;
    var ponderada = sumaPonderada / sumaPesos;
    var nivel = datosNivel(ponderada);
    var rango = datosRango(ponderada);
    var mejor = filas[0];
    for (var i = 1; i < filas.length; i++) if (filas[i].puntos > mejor.puntos) mejor = filas[i];

    // Fondo
    var fondo = ctx.createLinearGradient(0, 0, 0, H);
    fondo.addColorStop(0, "#0b0420");
    fondo.addColorStop(0.6, "#2a0d55");
    fondo.addColorStop(1, "#0b0420");
    ctx.fillStyle = fondo;
    ctx.fillRect(0, 0, W, H);

    // Sol a rayas
    var sol = ctx.createLinearGradient(0, 170, 0, 630);
    sol.addColorStop(0, "#ffe03a");
    sol.addColorStop(1, "#ff2bd6");
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = sol;
    ctx.beginPath();
    ctx.arc(W / 2, 400, 230, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#1f0b46";
    for (var y = 430; y < 640; y += 26) ctx.fillRect(W / 2 - 240, y, 480, 7);

    // Rejilla inferior
    ctx.strokeStyle = "rgba(255, 43, 214, 0.35)";
    ctx.lineWidth = 2;
    for (var gy = 1040; gy < H; gy += 36) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }
    for (var gx = -W; gx < W * 2; gx += 90) {
        ctx.beginPath(); ctx.moveTo(W / 2, 1000); ctx.lineTo(gx, H); ctx.stroke();
    }

    // Marco de neón
    ctx.strokeStyle = "#22f2ff";
    ctx.lineWidth = 6;
    ctx.shadowColor = "#22f2ff";
    ctx.shadowBlur = 24;
    rectanguloRedondeado(ctx, 24, 24, W - 48, H - 48, 34);
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    // Título
    ctx.font = '52px "Press Start 2P", monospace';
    neon(ctx, "SKILL", W / 2 - 165, 130, "#22f2ff");
    neon(ctx, "ARCADE", W / 2 + 140, 130, "#ff2bd6");
    ctx.font = '700 28px "Pixelify Sans", monospace';
    ctx.fillStyle = "#ffe03a";
    ctx.fillText("TARJETA DE JUGADOR", W / 2, 190);

    // Nombre del jugador
    ctx.font = '700 76px "Pixelify Sans", monospace';
    neon(ctx, recortar(ctx, (jugador || "JUGADOR 1").toUpperCase(), W - 140), W / 2, 300, "#ffffff");

    // Rango
    ctx.font = "150px serif";
    ctx.fillText(rango.emoji, W / 2, 490);
    ctx.font = '700 54px "Pixelify Sans", monospace';
    neon(ctx, "RANGO " + rango.nombre, W / 2, 580, rango.color);
    ctx.font = '700 30px "Pixelify Sans", monospace';
    ctx.fillStyle = nivel.color;
    ctx.fillText(nivel.texto, W / 2, 630);

    // Datos
    var datos = [
        ["MEDIA", formatoDecimales(media, 2)],
        ["PONDERADA", formatoDecimales(ponderada, 2)],
        ["JUEGOS", String(numeroPuntuaciones)],
        ["MEJOR JUEGO", mejor.juego + " · " + formato(mejor.puntos)]
    ];
    for (var d = 0; d < datos.length; d++) {
        var cy = 690 + d * 72;
        ctx.fillStyle = "rgba(11, 4, 32, 0.8)";
        rectanguloRedondeado(ctx, 110, cy, W - 220, 58, 14);
        ctx.fill();
        ctx.strokeStyle = "#3b2a7a";
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.textAlign = "left";
        ctx.font = '500 28px "Pixelify Sans", monospace';
        ctx.fillStyle = "#9d93c9";
        ctx.fillText(datos[d][0], 140, cy + 39);
        ctx.textAlign = "right";
        ctx.font = '40px "VT323", monospace';
        ctx.fillStyle = "#ffe03a";
        ctx.fillText(recortar(ctx, datos[d][1], 420), W - 140, cy + 41);
    }

    // Logros
    ctx.textAlign = "center";
    var conseguidos = LOGROS.filter(function (l) { return logros.conseguidos[l.id] === true; });
    ctx.font = '700 30px "Pixelify Sans", monospace';
    ctx.fillStyle = "#22f2ff";
    ctx.fillText("LOGROS " + conseguidos.length + " / " + LOGROS.length, W / 2, 1000);
    ctx.font = "40px serif";
    var fila = conseguidos.map(function (l) { return l.emoji; }).join(" ") || "—";
    ctx.fillText(recortar(ctx, fila, W - 160), W / 2, 1060);

    // Pie
    ctx.font = '28px "VT323", monospace';
    ctx.fillStyle = "#cfc8f5";
    ctx.fillText(new Date().toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" }) +
                 " · Calculadora de habilidad en videojuegos", W / 2, H - 62);
    return lienzo;
}

function neon(ctx, texto, x, y, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 22;
    ctx.fillText(texto, x, y);
    ctx.shadowBlur = 0;
    ctx.fillText(texto, x, y);
    ctx.restore();
}

function rectanguloRedondeado(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

// Corta un texto con "…" si no cabe en el ancho dado
function recortar(ctx, texto, ancho) {
    if (ctx.measureText(texto).width <= ancho) return texto;
    while (texto.length > 1 && ctx.measureText(texto + "…").width > ancho) texto = texto.slice(0, -1);
    return texto + "…";
}


// ---------------------------------------------------------------------
// 23. PANTALLA DE INICIO «PRESS START» Y NOMBRE DEL JUGADOR
// ---------------------------------------------------------------------
function pulsarInicio() {
    if (faseInicio !== "pulsa") return;
    prepararAudio();
    sonar("moneda");
    if (jugador) {
        empezarPartida(true);
    } else {
        pedirNombre();
    }
}

function pedirNombre() {
    faseInicio = "nombre";
    var pantalla = $("inicio");
    pantalla.hidden = false;
    pantalla.classList.remove("fuera");
    $("inicioPulsa").hidden = true;
    $("inicioNombre").hidden = false;
    $("cajaJugador").value = jugador;
    setTimeout(function () { $("cajaJugador").focus(); }, 50);
}

function guardarNombre(evento) {
    evento.preventDefault();
    var nombre = $("cajaJugador").value.trim().replace(/\s+/g, " ").slice(0, 14);
    jugador = nombre || "JUGADOR 1";
    sonar("agregar");
    empezarPartida(false);
}

function empezarPartida(volviendo) {
    faseInicio = "jugando";
    if (!jugador) jugador = "JUGADOR 1";
    $("nombreJugador").textContent = jugador.toUpperCase();
    guardar();
    var pantalla = $("inicio");
    pantalla.classList.add("fuera");
    setTimeout(function () { pantalla.hidden = true; }, 600);
    if (musicaActiva) arrancarMusica();
    if (volviendo) tostada("👾 ¡Bienvenido de nuevo, " + jugador + "!", false);
    setTimeout(function () { $("cajaJuego").focus(); }, 650);
}


// ---------------------------------------------------------------------
// 24. ARRANQUE: conectar botones y teclas
// ---------------------------------------------------------------------
function iniciar() {
    cargar();
    pintarBotonesAudio();
    $("nombreJugador").textContent = (jugador || "JUGADOR 1").toUpperCase();

    // Pantalla de inicio: cualquier clic o tecla "mete la moneda"
    $("inicio").addEventListener("click", function () {
        if (faseInicio === "pulsa") pulsarInicio();
    });
    $("inicioNombre").addEventListener("submit", guardarNombre);
    $("botonJugador").addEventListener("click", pedirNombre);

    $("botonAgregar").addEventListener("click", agregarPuntuacion);
    $("botonEliminar").addEventListener("click", eliminarUltima);
    $("botonReiniciar").addEventListener("click", reiniciarTabla);
    $("botonEquilibrar").addEventListener("click", equilibrarPesos);
    $("botonSonido").addEventListener("click", cambiarSonido);
    $("botonMusica").addEventListener("click", cambiarMusica);
    $("botonTarjeta").addEventListener("click", descargarTarjeta);
    $("cerrarTarjeta").addEventListener("click", cerrarTarjeta);
    $("modalTarjeta").addEventListener("click", function (evento) {
        if (evento.target === this) cerrarTarjeta();
    });
    $("enlaceTarjeta").addEventListener("click", function () {
        marcar("tarjeta");
        tostada("📸 Tarjeta descargada", false);
    });

    $("botonAyudaPeso").addEventListener("click", function () {
        var ayuda = $("ayudaPeso");
        ayuda.hidden = !ayuda.hidden;
        this.setAttribute("aria-expanded", ayuda.hidden ? "false" : "true");
    });

    // Ordenar al pulsar una cabecera de la tabla
    $("contenedor").addEventListener("click", function (evento) {
        var boton = evento.target.closest("button[data-orden]");
        if (boton) cambiarOrden(boton.dataset.orden);
    });

    // Autocompletar
    var cajaJuego = $("cajaJuego");
    cajaJuego.addEventListener("input", function () {
        cajaJuego.classList.remove("invalido");
        mostrarSugerencias();
        ponerGeneroSugerido();
    });
    cajaJuego.addEventListener("focus", mostrarSugerencias);
    cajaJuego.addEventListener("keydown", function (evento) {
        if (evento.key === "ArrowDown") { if (moverSugerencia(1)) evento.preventDefault(); }
        else if (evento.key === "ArrowUp") { if (moverSugerencia(-1)) evento.preventDefault(); }
        else if (evento.key === "Escape") { cerrarSugerencias(); }
        else if (evento.key === "Enter") {
            evento.preventDefault();
            var opciones = $("sugerencias").querySelectorAll("li");
            if (!$("sugerencias").hidden && indiceSugerencia >= 0) {
                elegirSugerencia(opciones[indiceSugerencia].dataset.juego);
            } else {
                agregarPuntuacion();
            }
        }
    });
    $("sugerencias").addEventListener("mousedown", function (evento) {
        var opcion = evento.target.closest("li");
        if (opcion) {
            evento.preventDefault();
            elegirSugerencia(opcion.dataset.juego);
        }
    });
    cajaJuego.addEventListener("blur", function () { setTimeout(cerrarSugerencias, 120); });

    // Puntuación: caja de texto <-> deslizador
    $("cajaPuntuacion").addEventListener("input", validarPuntuacionEnDirecto);
    $("deslizador").addEventListener("input", function () {
        $("cajaPuntuacion").value = this.value;
        validarPuntuacionEnDirecto();
    });
    $("cajaPeso").addEventListener("input", function () { this.classList.remove("invalido"); });

    // Intro en puntuación o peso = agregar
    ["cajaPuntuacion", "cajaPeso"].forEach(function (id) {
        $(id).addEventListener("keydown", function (evento) {
            if (evento.key === "Enter") { evento.preventDefault(); agregarPuntuacion(); }
        });
    });

    // Teclado general
    document.addEventListener("keydown", function (evento) {
        if (faseInicio === "pulsa") {
            if (!evento.ctrlKey && !evento.altKey && !evento.metaKey && evento.key !== "Tab") {
                evento.preventDefault();
                pulsarInicio();
            }
            return;
        }
        if (!$("modalTarjeta").hidden && evento.key === "Escape") {
            cerrarTarjeta();
            return;
        }
        if (faseInicio === "nombre") {
            if (evento.key === "Escape") empezarPartida(false);
            return;
        }
        // Ctrl + Z = deshacer (si no estás escribiendo en una caja)
        var escribiendo = evento.target.tagName === "INPUT" && evento.target.type === "text";
        if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === "z" && !escribiendo) {
            evento.preventDefault();
            deshacer();
        }
    });

    actualizarTodo();
    cargando = false;
    $("inicioPulsa").focus();
}

document.addEventListener("DOMContentLoaded", iniciar);
