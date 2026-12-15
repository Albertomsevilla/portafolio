/* =========================================================
   EL GOLPE · Operación Cámara Acorazada
   Versión IA del ejercicio «Abre la caja fuerte»
   Base: la de la versión propia (3 cifras, 5 intentos, pistas,
   historial, repetidas, valoración, reinicio y comprobación).
   Extras: tiempo, ruido, herramientas, guardia, bypass…
   ========================================================= */

// ---------------------------------------------------------
// CONFIGURACIÓN POR DIFICULTAD
// ---------------------------------------------------------
var DIFICULTADES = {
    facil:   { nombre: "Fácil",   tiempo: 420, polvo: 0.5,  guardia: 80, ronda: 5, luzVel: 0.28, luzAncho: 0.10, sospechaLlena: 1.1, apunta: 0.1, puzle: 5, puzleTiempo: 60, pasoRuleta: 0.5, falsos: 1, parecido: 0.45 },
    normal:  { nombre: "Normal",  tiempo: 300, polvo: 0.33, guardia: 55, ronda: 6, luzVel: 0.36, luzAncho: 0.11, sospechaLlena: 0.8, apunta: 0.3, puzle: 6, puzleTiempo: 45, pasoRuleta: 1, falsos: 2, parecido: 0.7 },
    dificil: { nombre: "Difícil", tiempo: 210, polvo: 0.25, guardia: 38, ronda: 7, luzVel: 0.45, luzAncho: 0.12, sospechaLlena: 0.6, apunta: 0.5, puzle: 7, puzleTiempo: 40, pasoRuleta: 1.5, falsos: 3, parecido: 0.85 }
};

// Coste de cada herramienta: segundos que quita y ruido que hace
var COSTES = {
    polvo:  { tiempo: 20, ruido: 10 },
    camara: { tiempo: 45, ruido: 8 },
    esteto: { tiempo: 30, ruido: 3 },
    hacker: { tiempo: 15, ruido: 25 }
};

// ---------------------------------------------------------
// VARIABLES GLOBALES DEL JUEGO
// ---------------------------------------------------------

// La combinación secreta: tres variables independientes (0-9)
var secreto1 = 0;
var secreto2 = 0;
var secreto3 = 0;

var MAXIMO_INTENTOS = 5;
var intentos = 0;

var valores = [null, null, null];        // lo que marca cada casilla (null = vacía)
var bloqueadas = [false, false, false];  // casillas ya acertadas
var cursor = 0;                          // casilla donde se escribe

var combinacionesProbadas = [];          // para detectar repeticiones
var historial = [];                      // registro de accesos
var juegoTerminado = true;               // hasta pulsar «Empezar»
var aliasLadron = "";
var dificultad = "normal";
var conf = DIFICULTADES.normal;

// Tiempo
var inicioPartida = 0;
var penalizacionTotal = 0;   // segundos perdidos por herramientas
var tiempoFinal = 0;         // ms jugados al acabar
var restanteFinal = 0;       // segundos que quedaban al acabar
var idReloj = null;

// Ruido y guardia
var ruido = 0;
var proximoGuardia = 0;      // segundo de partida en el que llega el guardia
var guardiaActivo = false;
var tocadoLuz = false;        // la linterna te ha rozado alguna vez (estrella «Invisible»)
var guardiasEsquivados = 0;
var ruidoFatal = false;
var motivoFinal = "";        // cómo acabó la partida (para el periódico)      // la barra de ruido se ha llenado
var avisoRuido = false;

// Herramientas
var POLVO_PX_BASE = 4500;    // recorrido de brocha con un bote entero
var polvo = 100;
var modoPolvo = false;
var herramientasUsadas = { polvo: false, camara: false, esteto: false, hacker: false };
var polvoTecla = {};
var modalAbierto = false;
var notas = {};              // pistas del cuaderno

// Ruleta tradicional (la otra forma de marcar el mismo código)
var DIRECCION_RULETA = [1, -1, 1];   // 1 = derecha (horario), -1 = izquierda
var vistaRuleta = false;
var numeroRuleta = 0;        // número que queda bajo la marca de arriba
var anguloRuleta = 0;        // giro acumulado del disco, en grados
var pasoRuleta = 0;          // cifra que se está buscando (0, 1, 2) o -1 si ya están las tres
var marcadas = [null, null, null];
var falsosRuleta = [[], [], []];   // números que dan un «clac» engañoso
var oidos = [[], [], []];          // números en los que se ha oído algo
var tirando = false;
var ayudaRuletaDada = false;

// Botín
var botinDentro = 0;

var sonidoActivo = true;
var temporizadores = [];
var CLAVE_RECORDS = "elGolpe.camaraAcorazada.v2";

var NOMBRES = ["primer", "segundo", "tercer"];
var FILAS = ["fila de arriba (1 2 3)", "segunda fila (4 5 6)", "tercera fila (7 8 9)", "fila de abajo (0)"];


// ---------------------------------------------------------
// ATAJOS
// ---------------------------------------------------------
function $(id) { return document.getElementById(id); }
function aleatorio() { return Math.floor(Math.random() * 10); }
function secretos() { return [secreto1, secreto2, secreto3]; }
function despues(ms, funcion) { temporizadores.push(setTimeout(funcion, ms)); }
function filaDe(cifra) { return cifra === 0 ? 3 : Math.floor((cifra - 1) / 3); }
function euros(n) { return n.toLocaleString("es-ES") + " €"; }

// ¿Se puede tocar el panel ahora mismo?
function bloqueado() {
    return juegoTerminado || modalAbierto || guardiaActivo || tirando;
}


// =========================================================
// SONIDO (Web Audio, sin archivos)
// =========================================================
var ctxAudio = null;

function audio() {
    if (!ctxAudio) {
        var Contexto = window.AudioContext || window.webkitAudioContext;
        if (Contexto) { ctxAudio = new Contexto(); }
    }
    if (ctxAudio && ctxAudio.state === "suspended") { ctxAudio.resume(); }
    return ctxAudio;
}

function tono(frecuencia, duracion, tipo, volumen, retraso) {
    if (!sonidoActivo) { return; }
    var ctx = audio();
    if (!ctx) { return; }
    var t = ctx.currentTime + (retraso || 0);
    var osc = ctx.createOscillator();
    var gan = ctx.createGain();
    osc.type = tipo || "square";
    osc.frequency.setValueAtTime(frecuencia, t);
    gan.gain.setValueAtTime(volumen || 0.06, t);
    gan.gain.exponentialRampToValueAtTime(0.0001, t + duracion);
    osc.connect(gan).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duracion + 0.02);
}

function ruidoBlanco(duracion, volumen, filtroHz, retraso) {
    if (!sonidoActivo) { return; }
    var ctx = audio();
    if (!ctx) { return; }
    var muestras = Math.floor(ctx.sampleRate * duracion);
    var buffer = ctx.createBuffer(1, muestras, ctx.sampleRate);
    var datos = buffer.getChannelData(0);
    for (var i = 0; i < muestras; i++) { datos[i] = (Math.random() * 2 - 1) * (1 - i / muestras); }
    var fuente = ctx.createBufferSource();
    fuente.buffer = buffer;
    var filtro = ctx.createBiquadFilter();
    filtro.type = "bandpass";
    filtro.frequency.value = filtroHz || 3000;
    var gan = ctx.createGain();
    gan.gain.value = volumen || 0.05;
    fuente.connect(filtro).connect(gan).connect(ctx.destination);
    fuente.start(ctx.currentTime + (retraso || 0));
}

var sonidos = {
    tecla: function () { tono(1250, 0.07, "square", 0.035); },
    flecha: function () { tono(900, 0.05, "triangle", 0.05); },
    error: function () { tono(140, 0.25, "sawtooth", 0.07); tono(110, 0.3, "sawtooth", 0.06, 0.12); },
    pista: function () { tono(660, 0.09, "square", 0.04); tono(520, 0.12, "square", 0.04, 0.1); },
    abrir: function () {
        [0, 0.18, 0.36].forEach(function (r) { ruidoBlanco(0.12, 0.25, 600, r); tono(70, 0.25, "sine", 0.2, r); });
        [523, 659, 784, 1047].forEach(function (f, i) { tono(f, 0.35, "triangle", 0.07, 0.7 + i * 0.13); });
    },
    sirena: function () {
        if (!sonidoActivo) { return; }
        var ctx = audio();
        if (!ctx) { return; }
        var t = ctx.currentTime;
        var osc = ctx.createOscillator();
        var gan = ctx.createGain();
        osc.type = "sawtooth";
        for (var i = 0; i < 8; i++) {
            osc.frequency.setValueAtTime(620, t + i * 0.5);
            osc.frequency.linearRampToValueAtTime(980, t + i * 0.5 + 0.25);
            osc.frequency.linearRampToValueAtTime(620, t + i * 0.5 + 0.5);
        }
        gan.gain.setValueAtTime(0.045, t);
        gan.gain.setValueAtTime(0.045, t + 3.6);
        gan.gain.exponentialRampToValueAtTime(0.0001, t + 4);
        osc.connect(gan).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 4.05);
    },
    brocha: function () { ruidoBlanco(0.08, 0.03, 5000); },
    clic: function (agudo) { ruidoBlanco(0.03, 0.25, agudo ? 4200 : 1800); tono(agudo ? 2400 : 900, 0.03, "square", 0.03); },
    pasos: function (n) { for (var i = 0; i < n; i++) { ruidoBlanco(0.09, 0.22, 300, i * 0.55); tono(55, 0.12, "sine", 0.12, i * 0.55); } },
    cctv: function () { ruidoBlanco(0.6, 0.04, 2500); },
    giro: function () { tono(1600, 0.03, "square", 0.025); },
    tick: function () { tono(1000, 0.04, "square", 0.03); }
};


// =========================================================
// MÚSICA DE TENSIÓN
// «Hitman», de Kevin MacLeod (incompetech.com), licencia CC BY 4.0.
// Cuanto más ruido y menos tiempo queda, más alta y algo más rápida suena.
// Cuando llega el guardia, la música casi desaparece y se oye un latido.
// =========================================================
var musicaActiva = true;      // se puede apagar aparte con el botón 🎵 (tecla N)
var musica = null;            // el elemento <audio>
var idMusica = null;
var ultimoLatido = 0;

function latido() {
    tono(52, 0.18, "sine", 0.35);
    tono(46, 0.2, "sine", 0.28, 0.22);
}

// Lo tensa que está la cosa, de 0 a 1 (ruido y tiempo que queda)
function tensionMusica() {
    var porTiempo = 1 - Math.min(1, segundosRestantes() / conf.tiempo);
    return Math.min(1, Math.max(ruido / 100, porTiempo * 0.9));
}

// Se llama varias veces por segundo: ajusta volumen y velocidad
function ajustarMusica() {
    if (!musica) { return; }
    var callada = !sonidoActivo || !musicaActiva || tutorialActivo || juegoTerminado;
    var tension = tensionMusica();
    var objetivo = callada ? 0 : guardiaActivo ? 0.06 : 0.22 + tension * 0.23;
    musica.volume += (objetivo - musica.volume) * 0.25;   // cambio suave
    musica.playbackRate = 1 + tension * 0.12;
    if (callada && musica.volume < 0.01 && !musica.paused) { musica.pause(); }
    if (!callada && musica.paused) {
        var promesa = musica.play();               // el navegador puede negarse hasta el primer clic
        if (promesa && promesa.catch) { promesa.catch(function () {}); }
    }
    if (!callada && guardiaActivo && Date.now() - ultimoLatido > 900) {
        ultimoLatido = Date.now();
        latido();
    }
}

function empezarMusica() {
    if (!musica) {
        musica = new Audio("audio/hitman.mp3");
        musica.loop = true;
        musica.volume = 0;
    }
    musica.currentTime = 0;
    if (idMusica === null) { idMusica = setInterval(ajustarMusica, 150); }
}

function pararMusica() {
    if (idMusica !== null) { clearInterval(idMusica); idMusica = null; }
    if (!musica) { return; }
    // se apaga poco a poco
    var id = setInterval(function () {
        musica.volume = Math.max(0, musica.volume - 0.03);
        if (musica.volume <= 0) { musica.pause(); clearInterval(id); }
    }, 60);
}


// =========================================================
// TECLADO DEL PANEL
// =========================================================
var ORDEN_TECLAS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "BORRAR", "0", "OK"];

function construirTeclado() {
    var html = "";
    ORDEN_TECLAS.forEach(function (t) {
        var clase = "tecla";
        if (t === "BORRAR") { clase += " tecla-borrar"; }
        if (t === "OK") { clase += " tecla-ok"; }
        html += '<button class="' + clase + '" data-tecla="' + t + '">' +
                '<span class="huellas"></span><span class="etiqueta">' + t + "</span></button>";
    });
    $("teclado").innerHTML = html;
}

function tecla(valor) {
    return document.querySelector('.tecla[data-tecla="' + valor + '"]');
}


// =========================================================
// INICIO Y REINICIO
// =========================================================
function generarCombinacion() {
    secreto1 = aleatorio();
    secreto2 = aleatorio();
    secreto3 = aleatorio();
}

function leerDificultad() {
    var marcada = document.querySelector('input[name="dificultad"]:checked');
    dificultad = marcada ? marcada.value : "normal";
    conf = DIFICULTADES[dificultad];
}

function empezarGolpe() {
    aliasLadron = $("entradaAlias").value.trim() || "El Profesor";
    $("alias").textContent = aliasLadron;
    leerDificultad();
    audio();   // el navegador solo deja sonar audio tras un clic
    var capa = $("pantallaInicio");
    capa.classList.add("saliendo");
    setTimeout(function () { capa.hidden = true; }, 600);
    reiniciarJuego();
    if ($("checkTutorial").checked) { abrirTutorial(); }
    empezarMusica();
    ajustarPantalla();     // el alias cambia el ancho de la barra superior: se vuelve a medir
}

function reiniciarJuego() {
    if (musica) { if (idMusica !== null) { clearInterval(idMusica); idMusica = null; } empezarMusica(); }
    temporizadores.forEach(clearTimeout);
    temporizadores = [];
    cerrarModales();

    generarCombinacion();
    intentos = 0;
    valores = [null, null, null];
    bloqueadas = [false, false, false];
    cursor = 0;
    combinacionesProbadas = [];
    historial = [];
    juegoTerminado = false;

    // Flechas visibles y sin resaltar
    for (var i = 1; i <= 3; i++) {
        $("arriba" + i).className = "flecha";
        $("abajo" + i).className = "flecha";
        $("celda" + i).className = "celda";
    }

    // Mensajes y zonas a cero
    $("mensajes").innerHTML = "";
    $("zonaCombinacion").innerHTML = "";
    lcd("INTRODUZCA CÓDIGO");
    $("estado").innerHTML = "La cámara está cerrada. Sistema de seguridad <strong>armado</strong>.";
    pintarHistorial();
    pintarLedsIntentos();
    $("botonReiniciar").hidden = true;
    $("pantallaFinal").hidden = true;
    $("ledEstado").className = "led led-rojo";
    $("puerto").className = "puerto";

    // Escena original
    var escena = $("escena");
    escena.classList.remove("abierta", "alarma");
    escena.removeAttribute("data-tension");
    pararParticulas();

    // Herramientas nuevas
    salirModoPolvo();
    polvo = 100;
    herramientasUsadas = { polvo: false, camara: false, esteto: false, hacker: false };
    tirando = false;
    reiniciarRuleta();
    ["toolPolvo", "toolCamara", "toolEsteto", "toolHacker"].forEach(function (id) { $(id).classList.remove("usada", "activa"); });
    $("estadoCamara").textContent = "1 uso · Tecla C";
    $("estadoEsteto").textContent = "1 uso · Tecla E";
    $("estadoHacker").textContent = "Alarma si fallas · X";
    prepararHuellas();
    limpiarPolvo();
    notas = {};
    pintarCuaderno();

    // Tiempo, ruido y guardia
    inicioPartida = Date.now();
    penalizacionTotal = 0;
    tiempoFinal = 0;
    restanteFinal = 0;
    ruido = 0;
    tocadoLuz = false;
    pararEscondite();
    guardiasEsquivados = 0;
    ruidoFatal = false;
    avisoRuido = false;
    guardiaActivo = false;
    $("capaGuardia").hidden = true;
    programarGuardia(true);
    botinDentro = (40 + Math.floor(Math.random() * 21)) * 100000;   // entre 4 y 6 millones

    clearInterval(idReloj);
    idReloj = setInterval(tic, 200);

    activarControles(true);
    actualizarIndicador();
    pintarRuido();
    tic();
    pintarCasillas();

    radio("Estás dentro, " + aliasLadron + ". Tienes <strong>" + formatoTiempo(conf.tiempo * 1000) +
          "</strong> hasta el cambio de turno y <strong>5 intentos</strong>. Cuanto antes abras, más oro sacamos.");
}


// =========================================================
// RELOJ: CUENTA ATRÁS, RUIDO Y GUARDIA
// =========================================================
function segundosJugados() {
    return (Date.now() - inicioPartida) / 1000;
}

function segundosRestantes() {
    return Math.max(0, conf.tiempo - segundosJugados() - penalizacionTotal);
}

function tic() {
    if (juegoTerminado) { pintarReloj(); return; }
    if (tutorialActivo) { return; }        // reloj y guardia en pausa
    var restante = segundosRestantes();
    pintarReloj();

    if (restante <= 0) {
        perder("tiempo");
        return;
    }

    // El ruido baja poco a poco (1 punto cada 3 s)
    if (ruido > 0) {
        ruido = Math.max(0, ruido - 0.2 / 3);
        pintarRuido();
    }

    // El guardia espera mientras hay una ventana abierta
    if (modalAbierto || guardiaActivo) {
        proximoGuardia += 0.2;
    } else if (segundosJugados() >= proximoGuardia) {
        llegaGuardia();
    }
}

function pintarReloj() {
    var restante = juegoTerminado ? restanteFinal : segundosRestantes();
    $("cuentaAtras").textContent = formatoTiempo(Math.ceil(restante) * 1000);
    $("datoReloj").classList.toggle("urgente", !juegoTerminado && restante <= 60);
}

function formatoTiempo(ms) {
    var s = Math.floor(ms / 1000);
    var m = Math.floor(s / 60);
    s = s % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
}

// Las herramientas cuestan tiempo y hacen ruido
function pagar(coste) {
    penalizacionTotal += coste.tiempo;
    hacerRuido(coste.ruido);
    var p = $("penalizacion");
    p.textContent = "−" + coste.tiempo + " s";
    p.classList.remove("ver");
    void p.offsetWidth;
    p.classList.add("ver");
    tic();
}

function hacerRuido(cantidad) {
    ruido = Math.min(100, ruido + cantidad);
    pintarRuido();
    // Más ruido = el guardia llega antes
    proximoGuardia = Math.max(segundosJugados() + 6, proximoGuardia - cantidad * 0.25);

    // Aviso al acercarse al tope
    if (ruido >= 75 && !avisoRuido && !juegoTerminado) {
        avisoRuido = true;
        radio("<strong>¡Cuidado, estás haciendo mucho ruido!</strong> Si la barra se llena, el guardia te descubre y se acabó. Espera un poco a que baje.");
    }
    // Barra llena: el guardia te descubre (se espera a que termine lo que estaba pasando)
    if (ruido >= 100 && !ruidoFatal && !juegoTerminado) {
        ruidoFatal = true;
        despues(0, guardiaPorRuido);
    }
}

function pintarRuido() {
    var barra = $("barraRuido");
    barra.style.width = ruido.toFixed(0) + "%";
    barra.className = "medidor-relleno " + (ruido >= 75 ? "alto" : ruido >= 45 ? "medio" : "bajo");
    if (ruido < 60) { avisoRuido = false; }   // al bajar, puede volver a avisar
}

// Demasiado ruido: el guardia viene directo y te pilla. Partida perdida.
function guardiaPorRuido() {
    if (juegoTerminado) { return; }
    salirModoPolvo();
    cerrarModales();
    pararInercia();
    guardiaActivo = true;
    var capa = $("capaGuardia");
    capa.className = "capa capa-guardia pillado";
    capa.hidden = false;
    pararEscondite();
    $("escondite").hidden = true;
    $("guardiaTitulo").textContent = "¡Demasiado ruido! Te ha pillado";
    $("guardiaAyuda").textContent = "Te ha oído desde el pasillo. No hay escapatoria.";
    sonidos.pasos(3);
    sonidos.error();
    despues(1900, function () { perder("ruido"); });
}

function programarGuardia(primera) {
    var espera;
    if (primera) {
        espera = conf.guardia * (0.85 + Math.random() * 0.3);
    } else {
        espera = Math.max(14, conf.guardia * (1 - ruido / 150) * (0.8 + Math.random() * 0.4));
    }
    proximoGuardia = segundosJugados() + espera;
}

// ---------------------------------------------------------
// MINIJUEGO DEL GUARDIA: esquiva la luz de su linterna.
// Las posiciones van de 0 (izquierda) a 1 (derecha) del pasillo.
// Si te pilla, te detiene: partida perdida.
// ---------------------------------------------------------
var esc = null;               // estado del minijuego
var idEscondite = null;
var teclasEscondite = { izq: false, der: false };
var PREPARACION = 1.4;        // segundos de aviso antes de que encienda la linterna

function llegaGuardia() {
    guardiaActivo = true;
    salirModoPolvo();
    pararInercia();
    var capa = $("capaGuardia");
    capa.className = "capa capa-guardia";
    capa.hidden = false;
    $("escondite").hidden = false;
    $("guardiaTitulo").textContent = "¡Se acerca el guardia!";
    $("guardiaAyuda").innerHTML = "Quédate <strong>fuera de la luz</strong> de su linterna: muévete con el ratón (o ← →). " +
                                  "Si te ilumina demasiado rato, te detiene.";
    sonidos.pasos(3);
    esc = {
        jugador: 0.15 + Math.random() * 0.15,    // tú empiezas a la izquierda
        raton: null,                             // adónde apunta el ratón (null = no se usa)
        luz: 0.85,                               // la linterna empieza a la derecha
        destino: 0.5,
        sospecha: 0,
        tiempo: 0,
        terminado: false
    };
    teclasEscondite = { izq: false, der: false };
    pintarEscondite(false);
    var ultimo = performance.now();
    function bucle(t) {
        if (!esc || esc.terminado) { return; }
        var dt = Math.min(0.05, (t - ultimo) / 1000);
        ultimo = t;
        pasoEscondite(dt);
        if (esc && !esc.terminado) { idEscondite = requestAnimationFrame(bucle); }
    }
    idEscondite = requestAnimationFrame(bucle);
}

// Avanza el minijuego dt segundos
function pasoEscondite(dt) {
    if (!esc || esc.terminado) { return; }
    esc.tiempo += dt;

    // Tú: con las flechas o siguiendo al ratón (sin teletransportarte)
    if (teclasEscondite.izq) { esc.jugador -= 0.55 * dt; }
    if (teclasEscondite.der) { esc.jugador += 0.55 * dt; }
    if (esc.raton !== null) {
        var d = esc.raton - esc.jugador;
        esc.jugador += Math.max(-0.9 * dt, Math.min(0.9 * dt, d));
    }
    esc.jugador = Math.max(0.04, Math.min(0.96, esc.jugador));

    if (esc.tiempo < PREPARACION) { pintarEscondite(false); return; }   // aún no ha encendido la linterna

    // La linterna va de un punto a otro; a veces apunta adonde estás
    var velocidad = conf.luzVel * (1 + ruido / 200);
    var falta = esc.destino - esc.luz;
    if (Math.abs(falta) < 0.02) {
        esc.destino = Math.random() < conf.apunta ? esc.jugador : 0.08 + Math.random() * 0.84;
    } else {
        esc.luz += (falta > 0 ? 1 : -1) * Math.min(Math.abs(falta), velocidad * dt);
    }

    // Sospecha: sube mientras la luz te toca y baja poco a poco fuera de ella
    var iluminado = Math.abs(esc.jugador - esc.luz) < conf.luzAncho;
    if (iluminado) {
        tocadoLuz = true;
        esc.sospecha += dt / conf.sospechaLlena;
    } else {
        esc.sospecha = Math.max(0, esc.sospecha - dt * 0.5);
    }
    pintarEscondite(iluminado);

    if (esc.sospecha >= 1) { finEscondite(false); return; }
    if (esc.tiempo >= PREPARACION + conf.ronda) { finEscondite(true); }
}

function pintarEscondite(iluminado) {
    if (!esc) { return; }
    var encendida = esc.tiempo >= PREPARACION;
    var luz = $("linterna");
    luz.style.left = (esc.luz * 100) + "%";
    luz.style.width = (conf.luzAncho * 2 * 100) + "%";
    luz.classList.toggle("encendida", encendida);
    var ladron = $("ladron");
    ladron.style.left = (esc.jugador * 100) + "%";
    ladron.classList.toggle("iluminado", iluminado);
    $("barraSospecha").style.width = Math.min(100, esc.sospecha * 100) + "%";
    var ronda = encendida ? (esc.tiempo - PREPARACION) / conf.ronda : 0;
    $("barraRonda").style.width = Math.min(100, ronda * 100) + "%";
    if (encendida) {
        $("guardiaTitulo").textContent = iluminado ? "¡Te está iluminando!" : "Que no te dé la luz…";
    }
}

function pararEscondite() {
    if (idEscondite !== null) { cancelAnimationFrame(idEscondite); idEscondite = null; }
    if (esc) { esc.terminado = true; }
    esc = null;
}

function finEscondite(exito) {
    esc.terminado = true;
    if (idEscondite !== null) { cancelAnimationFrame(idEscondite); idEscondite = null; }
    var capa = $("capaGuardia");
    if (exito) {
        capa.classList.add("escondido");
        $("guardiaTitulo").textContent = "Se aleja… ni respires";
        $("guardiaAyuda").textContent = "Has aguantado en la sombra. El guardia sigue su ronda.";
        sonidos.pasos(4);
        guardiasEsquivados++;
        despues(1800, function () {
            cerrarGuardia();
            radio("Se ha ido. Buen trabajo en la sombra. Sigue, pero haz menos ruido.");
        });
    } else {
        guardiaTeVe();
    }
}

// La linterna te ha pillado: te detienen y se acaba el golpe
function guardiaTeVe() {
    pararEscondite();
    var capa = $("capaGuardia");
    capa.classList.add("pillado");
    $("guardiaTitulo").textContent = "¡Alto! ¡Quieto ahí!";
    $("guardiaAyuda").textContent = "El guardia te ha visto con la linterna.";
    sonidos.error();
    despues(1900, function () { perder("pillado"); });
}

function cerrarGuardia() {
    if (ruidoFatal) { return; }
    pararEscondite();
    guardiaActivo = false;
    $("capaGuardia").hidden = true;
    programarGuardia(false);
}


// =========================================================
// CASILLAS, FLECHAS Y TECLADO NUMÉRICO
// =========================================================
function pintarCasillas() {
    for (var i = 0; i < 3; i++) {
        var celda = $("celda" + (i + 1));
        celda.textContent = valores[i] === null ? "_" : valores[i];
        celda.classList.toggle("vacia", valores[i] === null);
        celda.classList.toggle("bloqueada", bloqueadas[i]);
        celda.classList.toggle("seleccionada", !juegoTerminado && i === cursor && !bloqueadas[i]);
    }
}

function animarCasilla(i) {
    var celda = $("celda" + (i + 1));
    celda.classList.remove("cambio");
    void celda.offsetWidth;
    celda.classList.add("cambio");
}

function siguienteLibre(desde, paso) {
    for (var n = 0; n < 3; n++) {
        var i = (desde + paso * n + 3) % 3;
        if (!bloqueadas[i]) { return i; }
    }
    return -1;
}

function escribirCifra(cifra) {
    if (bloqueado() || modoPolvo) { return; }
    var i = siguienteLibre(cursor, 1);
    if (i === -1) { return; }
    valores[i] = cifra;
    animarCasilla(i);
    pulsarTecla(String(cifra));
    sonidos.tecla();
    cursor = siguienteLibre((i + 1) % 3, 1);
    if (cursor === -1) { cursor = i; }
    pintarCasillas();
}

function borrar() {
    if (bloqueado() || modoPolvo) { return; }
    pulsarTecla("BORRAR");
    sonidos.tecla();
    var i = cursor;
    if (valores[i] === null || bloqueadas[i]) {
        i = siguienteLibre((cursor + 2) % 3, -1);
    }
    if (i === -1) { return; }
    valores[i] = null;
    cursor = i;
    pintarCasillas();
}

function moverCursor(paso) {
    if (bloqueado()) { return; }
    var i = siguienteLibre((cursor + paso + 3) % 3, paso);
    if (i !== -1) { cursor = i; sonidos.flecha(); pintarCasillas(); }
}

// Flechas: si pasa de 9 vuelve a 0 y si baja de 0 vuelve a 9
function cambiarValor(i, direccion) {
    if (bloqueado() || bloqueadas[i] || modoPolvo) { return; }
    if (valores[i] === null) {
        valores[i] = direccion > 0 ? 0 : 9;
    } else {
        valores[i] = (valores[i] + direccion + 10) % 10;
    }
    cursor = i;
    animarCasilla(i);
    sonidos.flecha();
    pintarCasillas();
}

function pulsarTecla(valor) {
    var t = tecla(valor);
    if (!t) { return; }
    t.classList.add("pulsada");
    setTimeout(function () { t.classList.remove("pulsada"); }, 110);
}

function lcd(texto, clase) {
    var caja = $("lcdTexto");
    caja.textContent = texto;
    caja.className = "lcd-texto" + (clase ? " " + clase : "");
}

function activarControles(activos) {
    $("botonProbar").disabled = !activos;
    document.querySelectorAll(".tecla, .celda, .ruleta-controles .boton").forEach(function (b) { b.disabled = !activos; });
    actualizarHerramientas();
    pintarRuleta();
}

function sacudirPanel() {
    var d = $("dispositivo");
    d.classList.remove("sacudir");
    void d.offsetWidth;
    d.classList.add("sacudir");
}


// =========================================================
// PROBAR COMBINACIÓN
// =========================================================
function probarCombinacion() {
    if (bloqueado()) { return; }
    if (modoPolvo) { salirModoPolvo(); }
    pulsarTecla("OK");

    if (valores.indexOf(null) !== -1) {
        lcd("FALTAN CIFRAS", "aviso");
        $("mensajes").innerHTML = '<div class="aviso">Introduce los tres números</div>';
        sonidos.error();
        sacudirPanel();
        return;
    }

    // ¿Combinación repetida? No cuenta ni va al historial
    var clave = valores.join("");
    if (combinacionesProbadas.indexOf(clave) !== -1) {
        lcd("CÓDIGO YA USADO", "aviso");
        $("mensajes").innerHTML = '<div class="aviso">Ya has probado esta combinación</div>';
        radio("¡Ojo! Ese código ya lo has metido. No lo cuento, pero el pitido hace ruido.");
        hacerRuido(4);
        sonidos.error();
        sacudirPanel();
        return;
    }
    combinacionesProbadas.push(clave);

    intentos++;

    var sec = secretos();
    var resultados = [];
    var aciertos = 0;
    var html = "";
    for (var i = 0; i < 3; i++) {
        var r = comprobarNumero(i, valores[i], sec[i]);
        resultados.push(r);
        if (r.tipo === "correcto") { aciertos++; }
        html += '<div class="pista ' + r.tipo + '"><span>' + r.texto + "</span><span>" + r.icono + "</span></div>";
    }
    $("mensajes").innerHTML = html;

    historial.push({ tipo: "normal", numero: intentos, valores: valores.slice(), resultados: resultados });
    pintarHistorial();
    prepararMarcas();      // la ruleta empieza de nuevo (con las cifras acertadas ya puestas)
    pintarRuleta();
    pintarLedsIntentos();
    actualizarIndicador();

    if (aciertos === 3) {
        ganar(false);
    } else if (intentos === MAXIMO_INTENTOS) {
        perder("intentos");
    } else {
        lcd("ACCESO DENEGADO", "peligro");
        $("escena").setAttribute("data-tension", String(intentos));
        hacerRuido(6);
        sonidos.pista();
        sacudirPanel();
        comentarIntento(aciertos);
        cursor = siguienteLibre(0, 1);
        pintarCasillas();
    }
}

// Devuelve el texto de la pista y marca las flechas
function comprobarNumero(i, valor, secreto) {
    var arriba = $("arriba" + (i + 1));
    var abajo = $("abajo" + (i + 1));
    arriba.classList.remove("resaltada");
    abajo.classList.remove("resaltada");

    var nombre = NOMBRES[i];
    if (valor > secreto) {
        abajo.classList.add("resaltada");
        return { tipo: "mayor", icono: "▼", texto: "El " + nombre + " número es mayor" };
    }
    if (valor < secreto) {
        arriba.classList.add("resaltada");
        return { tipo: "menor", icono: "▲", texto: "El " + nombre + " número es menor" };
    }
    arriba.classList.add("oculta");
    abajo.classList.add("oculta");
    bloqueadas[i] = true;
    return { tipo: "correcto", icono: "✓", texto: "El " + nombre + " número es correcto" };
}

function comentarIntento(aciertos) {
    var quedan = MAXIMO_INTENTOS - intentos;
    var frase;
    if (aciertos === 2) {
        frase = "¡Casi lo tienes! Dos cifras dentro. Te quedan " + quedan + (quedan === 1 ? " intento." : " intentos.");
    } else if (aciertos === 1) {
        frase = "Una cifra encaja. Las flechas en ámbar te dicen hacia dónde girar. Quedan " + quedan + ".";
    } else {
        frase = "Nada encaja todavía. Las flechas en ámbar te dicen si subir o bajar. Quedan " + quedan + ".";
    }
    if (quedan === 1) { frase = "<strong>¡Último intento!</strong> Si fallas, salta la alarma. Repasa el cuaderno antes de pulsar."; }
    radio(frase);
    $("estado").innerHTML = "Acceso denegado. Te " + (quedan === 1 ? "queda <strong>1 intento</strong>" : "quedan <strong>" + quedan + " intentos</strong>") + " antes de la alarma.";
}

function actualizarIndicador() {
    var mostrado = intentos;
    if (!juegoTerminado && intentos < MAXIMO_INTENTOS) { mostrado = intentos + 1; }
    if (mostrado < 1) { mostrado = 1; }
    if (mostrado > MAXIMO_INTENTOS) { mostrado = MAXIMO_INTENTOS; }
    $("indicadorIntento").textContent = "Intento " + mostrado + " de " + MAXIMO_INTENTOS;
}

function pintarLedsIntentos(gana) {
    var leds = $("ledsIntentos").children;
    for (var i = 0; i < leds.length; i++) {
        leds[i].className = "";
        if (i < intentos) { leds[i].className = (gana && i === intentos - 1) ? "exito" : "usado"; }
    }
}


// =========================================================
// HISTORIAL (registro de accesos)
// =========================================================
function pintarHistorial() {
    if (historial.length === 0) {
        $("historial").innerHTML = '<p class="vacio">Todavía no hay intentos.</p>';
        return;
    }
    var html = "";
    for (var n = historial.length - 1; n >= 0; n--) {
        var h = historial[n];
        if (h.tipo === "guardia" || h.tipo === "hackeo") {
            html += '<div class="entrada ' + (h.tipo === "guardia" ? "especial" : "hackeo") + '">' +
                    '<div class="entrada-cabecera"><span>Intento ' + h.numero + "</span>" +
                    '<span class="combi">' + (h.valores ? h.valores.join(" ") : "— — —") + "</span></div>" +
                    '<p class="detalle">' + h.texto + "</p></div>";
            continue;
        }
        var gana = h.resultados.every(function (r) { return r.tipo === "correcto"; });
        html += '<div class="entrada' + (gana ? " ganadora" : "") + '">' +
                '<div class="entrada-cabecera"><span>Intento ' + h.numero + "</span>" +
                '<span class="combi">' + h.valores.join(" ") + "</span></div><ul>";
        h.resultados.forEach(function (r) {
            html += '<li class="' + r.tipo + '">' + r.icono + " " + r.texto + "</li>";
        });
        html += "</ul></div>";
    }
    $("historial").innerHTML = html;
}


// =========================================================
// CUADERNO DEL GOLPE (pistas reunidas)
// =========================================================
function nota(clave, html) {
    notas[clave] = html;
    pintarCuaderno();
}

function pintarCuaderno() {
    var html = "";
    ["huellas", "ruleta", "camara", "esteto"].forEach(function (c) { if (notas[c]) { html += "<li>" + notas[c] + "</li>"; } });
    $("cuaderno").innerHTML = html || '<li class="vacio">Aquí se apuntan las pistas que consigas con las herramientas.</li>';
}


// =========================================================
// HERRAMIENTAS: estado de los botones
// =========================================================
function actualizarHerramientas() {
    var fuera = juegoTerminado;
    $("barraPolvo").style.width = Math.max(0, polvo) + "%";
    if (polvo <= 0) {
        $("estadoPolvo").textContent = "Bote vacío";
        $("toolPolvo").disabled = true;
    } else {
        $("estadoPolvo").textContent = modoPolvo ? "Frotando… (K para guardar)" : (herramientasUsadas.polvo ? "Queda polvo · Tecla K" : "Tecla K");
        $("toolPolvo").disabled = fuera;
    }
    $("toolPolvo").classList.toggle("activa", modoPolvo);
    $("toolCamara").disabled = fuera || herramientasUsadas.camara;
    $("toolEsteto").disabled = fuera || herramientasUsadas.esteto;
    $("toolHacker").disabled = fuera || herramientasUsadas.hacker;
}


// =========================================================
// KIT FORENSE: POLVO REVELADOR DE HUELLAS
// =========================================================
function prepararHuellas() {
    polvoTecla = {};
    document.querySelectorAll(".tecla .huellas").forEach(function (h) { h.innerHTML = ""; });
    document.querySelectorAll(".tecla").forEach(function (t) {
        t.classList.remove("revelada");
        t.dataset.fuerza = "0";
    });

    var cuenta = {};
    secretos().forEach(function (c) { cuenta[c] = (cuenta[c] || 0) + 1; });
    cuenta.OK = 1;

    Object.keys(cuenta).forEach(function (clave) {
        var t = tecla(String(clave));
        var html = "";
        for (var n = 0; n < cuenta[clave]; n++) {
            var giro = Math.round(Math.random() * 70 - 35);
            var dx = Math.round(Math.random() * 14 - 7) + n * 6;
            var dy = Math.round(Math.random() * 10 - 5) - n * 4;
            html += '<img class="huella" src="img/huella.png" alt="" style="transform: translate(-50%, -50%) translate(' +
                    dx + "px," + dy + "px) rotate(" + giro + 'deg)">';
        }
        t.querySelector(".huellas").innerHTML = html;
        t.dataset.fuerza = String(Math.min(0.9, 0.5 + 0.2 * cuenta[clave]));
    });
}

function alternarModoPolvo() {
    if (modoPolvo) { salirModoPolvo(); } else { entrarModoPolvo(); }
}

function entrarModoPolvo() {
    if (bloqueado() || polvo <= 0) { return; }
    if (vistaRuleta) { mostrarVista(false); }
    if (!herramientasUsadas.polvo) {
        herramientasUsadas.polvo = true;
        $("toolPolvo").classList.add("usada");
        pagar(COSTES.polvo);
    }
    modoPolvo = true;
    ajustarLienzo();
    $("tecladoZona").classList.add("polvo-activo");
    lcd("MODO FORENSE", "aviso");
    radio("Mantén pulsado y <strong>frota el teclado</strong>. El bote da para poco: frota solo donde creas que hay huellas.");
    actualizarHerramientas();
}

function salirModoPolvo() {
    if (!modoPolvo) { return; }
    modoPolvo = false;
    brochaActiva = false;
    $("tecladoZona").classList.remove("polvo-activo");
    if (!juegoTerminado) { lcd("INTRODUZCA CÓDIGO"); }
    actualizarHerramientas();
}

var lienzo, ctxPolvo;
var brochaActiva = false;
var ultimoPunto = null;
var ultimoRuido = 0;

// Cuando la pantalla está reducida para que quepa todo (zoom), lo que se ve
// mide menos que el tamaño «real» del elemento. Esta es la proporción.
function escalaZona() {
    var zona = $("tecladoZona");
    return zona.offsetWidth ? zona.getBoundingClientRect().width / zona.offsetWidth : 1;
}

function ajustarLienzo() {
    var zona = $("tecladoZona");
    var dpr = window.devicePixelRatio || 1;
    if (lienzo.width !== Math.round(zona.offsetWidth * dpr)) {
        lienzo.width = Math.round(zona.offsetWidth * dpr);
        lienzo.height = Math.round(zona.offsetHeight * dpr);
        ctxPolvo.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
}

function limpiarPolvo() {
    if (ctxPolvo) { ctxPolvo.clearRect(0, 0, lienzo.width, lienzo.height); }
}

function puntoEnZona(e) {
    var r = $("tecladoZona").getBoundingClientRect();
    var k = escalaZona();
    return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k };
}

function moverBrocha(p) {
    var b = $("brocha");
    b.style.left = p.x + "px";
    b.style.top = p.y + "px";
}

function echarPolvo(p) {
    for (var n = 0; n < 14; n++) {
        var ang = Math.random() * Math.PI * 2;
        var rad = Math.random() * 20;
        ctxPolvo.fillStyle = "rgba(" + (200 + Math.floor(Math.random() * 40)) + "," +
                             (205 + Math.floor(Math.random() * 40)) + ",235," + (0.05 + Math.random() * 0.1) + ")";
        ctxPolvo.beginPath();
        ctxPolvo.arc(p.x + Math.cos(ang) * rad, p.y + Math.sin(ang) * rad, 0.6 + Math.random() * 1.4, 0, Math.PI * 2);
        ctxPolvo.fill();
    }
}

function frotar(desde, hasta) {
    var dx = hasta.x - desde.x;
    var dy = hasta.y - desde.y;
    var distancia = Math.sqrt(dx * dx + dy * dy);
    if (distancia < 1) { return; }
    var pasos = Math.ceil(distancia / 6);
    for (var s = 1; s <= pasos; s++) {
        echarPolvo({ x: desde.x + dx * s / pasos, y: desde.y + dy * s / pasos });
    }

    var zona = $("tecladoZona").getBoundingClientRect();
    var k = escalaZona();
    document.querySelectorAll(".tecla").forEach(function (t) {
        var r = t.getBoundingClientRect();
        var x = hasta.x * k + zona.left;
        var y = hasta.y * k + zona.top;
        if (x >= r.left - 8 && x <= r.right + 8 && y >= r.top - 8 && y <= r.bottom + 8) {
            var clave = t.dataset.tecla;
            polvoTecla[clave] = Math.min(1, (polvoTecla[clave] || 0) + distancia / 220);
            revelarTecla(t, polvoTecla[clave]);
        }
    });

    // El bote se gasta según el recorrido (menos polvo en difícil)
    polvo -= distancia / (POLVO_PX_BASE * conf.polvo) * 100;
    var ahora = Date.now();
    if (ahora - ultimoRuido > 90) { sonidos.brocha(); ultimoRuido = ahora; }
    if (polvo <= 0) {
        polvo = 0;
        salirModoPolvo();
        radio("Se acabó el polvo. Lo que ves en el teclado es todo lo que vas a sacar.");
    }
    actualizarHerramientas();
}

function revelarTecla(t, cantidad) {
    var fuerza = parseFloat(t.dataset.fuerza);
    if (fuerza <= 0) { return; }
    t.querySelectorAll(".huella").forEach(function (h) { h.style.opacity = (cantidad * fuerza).toFixed(2); });
    if (cantidad > 0.55 && !t.classList.contains("revelada")) {
        t.classList.add("revelada");
        comprobarHuellasReveladas();
    }
}

function comprobarHuellasReveladas() {
    var cifras = [];
    secretos().forEach(function (c) { if (cifras.indexOf(c) === -1) { cifras.push(c); } });
    var vistas = cifras.filter(function (c) { return tecla(String(c)).classList.contains("revelada"); });
    if (vistas.length === 0) { return; }

    var dobles = vistas.filter(function (c) { return secretos().filter(function (s) { return s === c; }).length > 1; });
    var texto = "🖐️ Huellas en las teclas <strong>" + vistas.slice().sort().join(" · ") + "</strong>";
    if (dobles.length) { texto += " (la " + dobles[0] + " está muy marcada: se repite)"; }
    if (vistas.length === cifras.length) {
        texto += ". Ya están todas.";
        radio("Ya tienes todas las teclas marcadas. Ahora falta el <strong>orden</strong>: la cámara de seguridad podría ayudarte.");
    } else if (vistas.length === 1) {
        radio("¡Ahí! Huellas en la tecla " + vistas[0] + ". Sigue frotando, pero ojo con el bote.");
    }
    nota("huellas", texto);
}

function iniciarEventosPolvo() {
    lienzo = $("lienzoPolvo");
    ctxPolvo = lienzo.getContext("2d");

    lienzo.addEventListener("pointerdown", function (e) {
        if (!modoPolvo) { return; }
        brochaActiva = true;
        ultimoPunto = puntoEnZona(e);
        lienzo.setPointerCapture(e.pointerId);
        echarPolvo(ultimoPunto);
        e.preventDefault();
    });
    lienzo.addEventListener("pointermove", function (e) {
        if (!modoPolvo) { return; }
        var p = puntoEnZona(e);
        moverBrocha(p);
        if (brochaActiva && ultimoPunto) { frotar(ultimoPunto, p); }
        ultimoPunto = p;
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (ev) {
        lienzo.addEventListener(ev, function () { brochaActiva = false; });
    });
    window.addEventListener("resize", function () { if (modoPolvo) { ajustarLienzo(); } });
}


// =========================================================
// RULETA TRADICIONAL: escuchar el mecanismo, como toda la vida
// Es la misma cerradura: el código es el mismo que el del panel.
// =========================================================

// Cambia entre el panel digital y la ruleta
function mostrarVista(ruleta) {
    if (ruleta && modoPolvo) { salirModoPolvo(); }
    vistaRuleta = ruleta;
    $("dispositivo").hidden = ruleta;
    $("ruletaVista").hidden = !ruleta;
    $("tabPanel").classList.toggle("activa", !ruleta);
    $("tabRuleta").classList.toggle("activa", ruleta);
    $("tabPanel").setAttribute("aria-selected", String(!ruleta));
    $("tabRuleta").setAttribute("aria-selected", String(ruleta));
    if (ruleta && !ayudaRuletaDada && !juegoTerminado) {
        ayudaRuletaDada = true;
        radio("Gira la ruleta <strong>despacio</strong> hacia donde diga la placa y <strong>escucha</strong>: en la cifra buena " +
              "suena el clac <strong>más fuerte</strong> y la ruleta tiembla; hay clacs falsos un poco más flojos. " +
              "Márcala y ve a por la siguiente. Cada giro gasta tiempo y hace algo de ruido.");
    }
}

function reiniciarRuleta() {
    pararInercia();
    numeroRuleta = 0;
    anguloRuleta = 0;
    oidos = [[], [], []];
    // Clacs engañosos: en normal 1 por cifra y en difícil 2
    var sec = secretos();
    falsosRuleta = [[], [], []];
    for (var i = 0; i < 3; i++) {
        while (falsosRuleta[i].length < conf.falsos) {
            var n = aleatorio();
            if (n !== sec[i] && falsosRuleta[i].indexOf(n) === -1) { falsosRuleta[i].push(n); }
        }
    }
    prepararMarcas();
    $("ruletaPistas").innerHTML = "";
    $("manivela").className = "manivela";
    pintarRuleta();
}

// Las cifras ya acertadas (en el panel o en la ruleta) vienen marcadas solas
function prepararMarcas() {
    var sec = secretos();
    for (var i = 0; i < 3; i++) { marcadas[i] = bloqueadas[i] ? sec[i] : null; }
    pasoRuleta = marcadas.indexOf(null);
}

// La ruleta gira libre: el ángulo es continuo y cada vez que un número
// pasa por la marca de arriba se oye su clic (y se comprueba si hace ¡CLAC!).
function indiceRuleta(angulo) { return Math.round(angulo / 36); }

function moverRuleta(delta) {
    var antes = indiceRuleta(anguloRuleta);
    anguloRuleta += delta;
    var despues = indiceRuleta(anguloRuleta);
    var sentido = despues > antes ? 1 : -1;
    for (var i = antes; i !== despues; i += sentido) {
        pasarNumero(i + sentido, sentido);
    }
    $("ruletaDisco").style.transform = "rotate(" + anguloRuleta + "deg)";
}

// Un número acaba de quedar bajo la marca
function pasarNumero(indice, sentido) {
    // Girar a la derecha deja bajo la marca el número anterior
    numeroRuleta = ((-indice % 10) + 10) % 10;
    var ahora = Date.now();
    if (ahora - ultimoClic > 35) { sonidos.clic(false); ultimoClic = ahora; }   // a mucha velocidad, no todos suenan
    penalizacionTotal += conf.pasoRuleta;   // girar lleva tiempo
    hacerRuido(0.8);

    // Solo se oye el mecanismo girando DESPACIO: a lo loco, los clacs se pierden
    var despacio = ahora - ultimoCruce >= RULETA_LENTO_MS;
    ultimoCruce = ahora;

    // Solo se oye el mecanismo de la cifra que toca y girando hacia su lado
    if (pasoRuleta !== -1 && sentido === DIRECCION_RULETA[pasoRuleta] && !despacio) {
        if (ahora - ultimoAvisoRapido > 8000) {
            ultimoAvisoRapido = ahora;
            radio("¡Muy deprisa! Así no se oye el mecanismo. Gira <strong>despacio</strong>, número a número, y escucha.");
        }
    } else if (pasoRuleta !== -1 && sentido === DIRECCION_RULETA[pasoRuleta]) {
        if (numeroRuleta === secretos()[pasoRuleta]) {
            clac(true);
        } else if (falsosRuleta[pasoRuleta].indexOf(numeroRuleta) !== -1) {
            clac(false);
        }
    }
    pintarRuleta();
}

// Deja la ruleta encajada justo en el número más cercano (con un giro suave)
function acomodarRuleta() {
    $("ruleta").classList.remove("agarrada");
    anguloRuleta = indiceRuleta(anguloRuleta) * 36;
    $("ruletaDisco").style.transform = "rotate(" + anguloRuleta + "deg)";
}

// Botones, flechas y rueda del ratón: un número cada vez
function girarRuleta(sentido) {
    if (bloqueado() || modoPolvo) { return; }
    pararInercia();
    acomodarRuleta();
    moverRuleta(36 * sentido);
}

// Si la sueltas girando rápido, sigue rodando y frena poco a poco
var idInercia = null;
var ultimoClic = 0;
var ultimoCruce = 0;          // cuándo pasó el último número por la marca
var ultimoAvisoRapido = 0;
var RULETA_LENTO_MS = 220;    // si los números pasan más rápido que esto, el mecanismo no se oye

function lanzarInercia(velocidad) {
    var ultimo = performance.now();
    function paso(t) {
        var dt = Math.min(40, t - ultimo);
        ultimo = t;
        if (bloqueado()) { acomodarRuleta(); idInercia = null; return; }
        moverRuleta(velocidad * dt);
        velocidad *= Math.pow(0.93, dt / 16);   // rozamiento
        if (Math.abs(velocidad) < 0.03) { idInercia = null; acomodarRuleta(); return; }
        idInercia = requestAnimationFrame(paso);
    }
    $("ruleta").classList.add("agarrada");   // sin transición mientras rueda
    idInercia = requestAnimationFrame(paso);
}

function pararInercia() {
    if (idInercia !== null) {
        cancelAnimationFrame(idInercia);
        idInercia = null;
    }
}

// Un clac de verdad es el más fuerte; los engañosos, algo más flojos
function clac(deVerdad) {
    // Se ven igual: solo cambia la fuerza (1 = el bueno). Cuanto más difícil,
    // más se parecen los falsos al de verdad.
    var fuerza = deVerdad ? 1 : conf.parecido;
    var ruleta = $("ruleta");
    ruleta.style.setProperty("--fuerza", fuerza);
    ruleta.classList.remove("clac");
    void ruleta.offsetWidth;
    ruleta.classList.add("clac");
    var texto = $("ruletaClac");
    texto.textContent = "clac";
    texto.style.setProperty("--fuerza", fuerza);
    texto.className = "ruleta-clac";
    void texto.offsetWidth;
    texto.className = "ruleta-clac visible";
    ruidoBlanco(0.04 + 0.03 * fuerza, 0.2 + 0.5 * fuerza, 900 + 700 * (1 - fuerza));
    tono(150 + 120 * (1 - fuerza), 0.06 + 0.1 * fuerza, "square", 0.03 + 0.06 * fuerza);
    if (oidos[pasoRuleta].indexOf(numeroRuleta) === -1) { oidos[pasoRuleta].push(numeroRuleta); }
    notaRuleta();
}

function notaRuleta() {
    var partes = [];
    for (var i = 0; i < 3; i++) {
        if (oidos[i].length) { partes.push((i + 1) + ".ª cifra: clac en <strong>" + oidos[i].join(", ") + "</strong>"); }
    }
    if (partes.length) { nota("ruleta", "🩺 Ruleta: " + partes.join(" · ")); }
}

function marcarCifra() {
    if (bloqueado() || pasoRuleta === -1) { return; }
    pararInercia();
    acomodarRuleta();
    marcadas[pasoRuleta] = numeroRuleta;
    tono(700, 0.06, "square", 0.05);
    pasoRuleta = marcadas.indexOf(null);
    if (pasoRuleta === -1) {
        radio("Código marcado en la ruleta. <strong>Tira de la manivela</strong> para probarlo.");
    }
    pintarRuleta();
}

function deshacerMarca() {
    if (bloqueado()) { return; }
    // Se quita la última cifra marcada que no esté ya acertada
    for (var i = 2; i >= 0; i--) {
        if (marcadas[i] !== null && !bloqueadas[i]) {
            marcadas[i] = null;
            pasoRuleta = marcadas.indexOf(null);
            sonidos.flecha();
            pintarRuleta();
            return;
        }
    }
}

// Tirar de la manivela = probar la combinación (cuenta como un intento)
function tirarManivela() {
    if (bloqueado()) { return; }
    pararInercia();
    acomodarRuleta();
    if (pasoRuleta !== -1) {
        radio("Primero marca las tres cifras en la ruleta. Te falta la " + (pasoRuleta + 1) + ".ª.");
        sonidos.error();
        return;
    }
    tirando = true;
    activarControles(false);
    $("manivela").className = "manivela tirando";
    ruidoBlanco(0.25, 0.2, 400);

    despues(750, function () {
        tirando = false;
        activarControles(true);
        valores = marcadas.slice();
        probarCombinacion();
        $("ruletaPistas").innerHTML = $("mensajes").innerHTML;
        if (juegoTerminado && $("ledEstado").classList.contains("led-verde")) {
            $("manivela").className = "manivela abierta";
            return;
        }
        $("manivela").className = "manivela";
        pintarRuleta();
    });
}

function pintarRuleta() {
    $("ruletaDisco").style.transform = "rotate(" + anguloRuleta + "deg)";
    $("ruletaNumero").textContent = numeroRuleta;
    for (var i = 0; i < 3; i++) {
        var casilla = $("rCasilla" + i);
        casilla.querySelector("span").textContent = marcadas[i] === null ? "–" : marcadas[i];
        casilla.classList.toggle("actual", i === pasoRuleta && !juegoTerminado);
        casilla.classList.toggle("acertada", bloqueadas[i]);
    }
    var texto;
    if (juegoTerminado) {
        texto = "La ruleta está bloqueada.";
    } else if (pasoRuleta === -1) {
        texto = "Código marcado: ¡tira de la manivela!";
    } else {
        texto = (pasoRuleta + 1) + ".ª cifra: gira a la " +
                (DIRECCION_RULETA[pasoRuleta] === 1 ? "<strong>DERECHA ⟳</strong>" : "<strong>IZQUIERDA ⟲</strong>") +
                " y escucha";
    }
    $("ruletaInstruccion").innerHTML = texto;
    $("botonMarcar").disabled = bloqueado() || pasoRuleta === -1;
    $("botonTirar").disabled = bloqueado();
    $("botonTirar").classList.toggle("lista", pasoRuleta === -1 && !juegoTerminado);
}

// Girar la ruleta arrastrando con el ratón o el dedo
function iniciarArrastreRuleta() {
    var zona = $("ruleta");
    var anterior = null;      // ángulo del puntero en el último movimiento
    var velocidad = 0;        // grados por milisegundo
    var tiempo = 0;
    var ultimaRueda = 0;

    function anguloDe(e) {
        var r = zona.getBoundingClientRect();
        var dx = e.clientX - (r.left + r.width / 2);
        var dy = e.clientY - (r.top + r.height / 2);
        return Math.atan2(dx, -dy) * 180 / Math.PI;   // 0 arriba, sentido horario
    }

    zona.addEventListener("pointerdown", function (e) {
        if (bloqueado() || modoPolvo) { return; }
        pararInercia();
        anterior = anguloDe(e);
        velocidad = 0;
        tiempo = performance.now();
        zona.setPointerCapture(e.pointerId);
        zona.classList.add("agarrada");
        e.preventDefault();
    });
    zona.addEventListener("pointermove", function (e) {
        if (anterior === null) { return; }
        if (bloqueado()) { anterior = null; acomodarRuleta(); return; }
        var actual = anguloDe(e);
        var delta = actual - anterior;
        if (delta > 180) { delta -= 360; }
        if (delta < -180) { delta += 360; }
        anterior = actual;
        var ahora = performance.now();
        var dt = Math.max(1, ahora - tiempo);
        tiempo = ahora;
        // velocidad suavizada para que el lanzamiento sea natural
        velocidad = velocidad * 0.6 + (delta / dt) * 0.4;
        moverRuleta(delta);
    });
    ["pointerup", "pointercancel"].forEach(function (ev) {
        zona.addEventListener(ev, function () {
            if (anterior === null) { return; }
            anterior = null;
            var quieta = performance.now() - tiempo > 80;   // si paró antes de soltar, no hay inercia
            var v = Math.max(-1.6, Math.min(1.6, velocidad));
            if (!quieta && Math.abs(v) > 0.12 && !bloqueado()) {
                lanzarInercia(v);
            } else {
                acomodarRuleta();
            }
        });
    });
    // Rueda del ratón: un número por cada «muesca»
    zona.addEventListener("wheel", function (e) {
        e.preventDefault();
        var ahora = Date.now();
        if (ahora - ultimaRueda < 45) { return; }
        ultimaRueda = ahora;
        girarRuleta(e.deltaY > 0 ? 1 : -1);
    }, { passive: false });
}

// =========================================================
// CÁMARA DE SEGURIDAD: en qué fila pulsa el director
// =========================================================
var idCctv = null;
// ---------------------------------------------------------
// ESTETOSCOPIO (1 uso): eliges una cifra y te dice si es
// alta (5 a 9) o baja (0 a 4). Si cierras sin elegir, no se gasta.
// ---------------------------------------------------------
function usarEstetoscopio() {
    if (bloqueado() || herramientasUsadas.esteto) { return; }
    salirModoPolvo();
    modalAbierto = true;
    $("estetoElegir").hidden = false;
    $("estetoResultado").hidden = true;
    $("modalEsteto").hidden = false;
}

function escucharCifra(posicion) {           // posicion: 0, 1 o 2
    if (herramientasUsadas.esteto) { return; }
    herramientasUsadas.esteto = true;
    $("toolEsteto").classList.add("usada");
    $("estadoEsteto").textContent = "Usado";
    pagar(COSTES.esteto);
    actualizarHerramientas();
    var cifra = secretos()[posicion];
    var alta = cifra >= 5;
    var texto = "La <strong>" + (posicion + 1) + ".ª cifra</strong> es <strong>" +
                (alta ? "ALTA (de 5 a 9)" : "BAJA (de 0 a 4)") + "</strong>";
    // Sonido: un «tac» grave si es baja, agudo si es alta
    tono(alta ? 880 : 220, 0.25, "sine", 0.12);
    tono(alta ? 1320 : 165, 0.3, "sine", 0.08, 0.2);
    $("estetoElegir").hidden = true;
    $("estetoResultado").hidden = false;
    $("textoEsteto").innerHTML = "🩺 " + texto + ".";
    nota("esteto", "🩺 " + texto);
    $("botonCerrarEsteto").focus();
}

function cerrarEstetoscopio() {
    $("modalEsteto").hidden = true;
    modalAbierto = false;
}

var cctvInicio = 0;

function notaCamara() {
    return "📹 Orden por filas: " + secretos().map(function (s, i) {
        return "<strong>" + (i + 1) + ".ª</strong> " + FILAS[filaDe(s)];
    }).join(", ");
}

function usarCamara() {
    if (bloqueado() || herramientasUsadas.camara) { return; }
    salirModoPolvo();
    herramientasUsadas.camara = true;
    $("toolCamara").classList.add("usada");
    $("estadoCamara").textContent = "Usada";
    pagar(COSTES.camara);
    modalAbierto = true;
    actualizarHerramientas();
    $("modalCamara").hidden = false;
    reproducirCctv();
}

function reproducirCctv() {
    cancelAnimationFrame(idCctv);
    cctvInicio = performance.now();
    $("textoCctv").textContent = "Rebobinando la grabación de las 18:47…";
    sonidos.cctv();
    idCctv = requestAnimationFrame(dibujarCctv);
}

// Cada pulsación dura 1,2 s: las tres cifras y luego OK
function dibujarCctv(ahora) {
    var c = $("lienzoCctv");
    var ctx = c.getContext("2d");
    var W = c.width, H = c.height;
    var t = (ahora - cctvInicio) / 1000;

    // Fondo verdoso con ruido
    ctx.filter = "none";
    ctx.fillStyle = "#1c241f";
    ctx.fillRect(0, 0, W, H);
    for (var n = 0; n < 1800; n++) {
        var g = Math.floor(Math.random() * 90);
        ctx.fillStyle = "rgba(" + g + "," + (g + 20) + "," + g + ",0.5)";
        ctx.fillRect(Math.random() * W, Math.random() * H, 2, 2);
    }

    // Teclado visto desde arriba (borroso): 4 filas
    var kx = W / 2 - 110, ky = 70, kw = 220, fh = 52;
    ctx.fillStyle = "rgba(160,180,165,0.12)";
    ctx.fillRect(kx - 14, ky - 14, kw + 28, fh * 4 + 28);
    for (var f = 0; f < 4; f++) {
        ctx.fillStyle = "rgba(170,190,175,0.18)";
        ctx.fillRect(kx, ky + f * fh + 4, kw, fh - 8);
    }

    // Pulsaciones del director
    var pasos = secretos().map(filaDe).concat([3]);
    var paso = Math.floor((t - 0.8) / 1.2);
    var dentro = ((t - 0.8) % 1.2) / 1.2;
    var texto = "";
    if (t > 0.8 && paso < pasos.length) {
        var fila = pasos[paso];
        var yMano = ky + fila * fh + fh / 2;
        if (dentro < 0.75) {
            // Solo se distingue la fila, no la tecla
            ctx.filter = "blur(6px)";
            ctx.fillStyle = "rgba(235,245,235," + (0.35 + Math.sin(dentro * Math.PI) * 0.35) + ")";
            ctx.fillRect(kx - 6, ky + fila * fh, kw + 12, fh);
            ctx.fillStyle = "rgba(205,170,140,0.75)";
            ctx.beginPath();
            ctx.ellipse(kx + 110 + Math.sin(t * 7) * 60, yMano + 6, 46, 30, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.filter = "none";
        }
        texto = "Pulsación " + (paso + 1) + ": " + (paso === 3 ? "tecla OK (abajo a la derecha)" : FILAS[fila]);
    }

    // Marcas de cámara
    ctx.filter = "none";
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    for (var y = 0; y < H; y += 3) { ctx.fillRect(0, y, W, 1); }
    ctx.font = "16px 'Share Tech Mono', monospace";
    ctx.fillStyle = "#e8f0e8";
    ctx.fillText("CAM 03 · SÓTANO · PANEL KX-3", 16, 26);
    var seg = 47 * 60 + Math.floor(t);
    ctx.fillText("18:" + String(Math.floor(seg / 60) % 60).padStart(2, "0") + ":" + String(seg % 60).padStart(2, "0"), W - 100, 26);
    if (Math.floor(t * 2) % 2 === 0) {
        ctx.fillStyle = "#ff3b3b";
        ctx.beginPath(); ctx.arc(W - 120, 20, 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#e8f0e8";
    ctx.fillText("REC", 16, H - 16);

    if (paso >= pasos.length) {
        $("textoCctv").innerHTML = "Fin de la grabación. " + secretos().map(function (s, i) {
            return (i + 1) + ".ª → " + FILAS[filaDe(s)];
        }).join(" · ");
        nota("camara", notaCamara());
        return;
    }
    if (texto) { $("textoCctv").textContent = texto; }
    idCctv = requestAnimationFrame(dibujarCctv);
}

function cerrarCamara() {
    cancelAnimationFrame(idCctv);
    $("modalCamara").hidden = true;
    modalAbierto = false;
    if (!notas.camara) { nota("camara", notaCamara()); }
    radio("Con las filas y las huellas ya puedes deducir mucho. Piensa antes de teclear.");
}


// =========================================================
// APARATO DE BYPASS: puzle de circuito (todo o nada)
// =========================================================
// Conexiones de cada pieza: N=1, E=2, S=4, O=8
var DIRS = [
    { bit: 1, df: -1, dc: 0, opuesto: 4 },
    { bit: 2, df: 0, dc: 1, opuesto: 8 },
    { bit: 4, df: 1, dc: 0, opuesto: 1 },
    { bit: 8, df: 0, dc: -1, opuesto: 2 }
];
var puzle = null;
var idPuzle = null;

function usarHacker() {
    if (bloqueado() || herramientasUsadas.hacker) { return; }
    salirModoPolvo();
    modalAbierto = true;
    $("hackerAviso").hidden = false;
    $("hackerPuzle").hidden = true;
    $("modalHacker").hidden = false;
    $("botonNoEnchufar").focus();
}

function noEnchufar() {
    $("modalHacker").hidden = true;
    modalAbierto = false;
}

function girarBits(b, veces) {
    for (var v = 0; v < ((veces % 4) + 4) % 4; v++) { b = ((b << 1) | (b >> 3)) & 15; }
    return b;
}

// Laberinto aleatorio: un árbol que pasa por todas las casillas
function generarPuzle(N) {
    var con = [];
    var visto = [];
    var f, c;
    for (f = 0; f < N; f++) { con.push(new Array(N).fill(0)); visto.push(new Array(N).fill(false)); }
    var pila = [[Math.floor(Math.random() * N), Math.floor(Math.random() * N)]];
    visto[pila[0][0]][pila[0][1]] = true;
    while (pila.length) {
        var actual = pila[pila.length - 1];
        var opciones = DIRS.filter(function (d) {
            var nf = actual[0] + d.df, nc = actual[1] + d.dc;
            return nf >= 0 && nf < N && nc >= 0 && nc < N && !visto[nf][nc];
        });
        if (!opciones.length) { pila.pop(); continue; }
        var d = opciones[Math.floor(Math.random() * opciones.length)];
        var nf = actual[0] + d.df, nc = actual[1] + d.dc;
        con[actual[0]][actual[1]] |= d.bit;
        con[nf][nc] |= d.opuesto;
        visto[nf][nc] = true;
        pila.push([nf, nc]);
    }
    var filaEntrada = Math.floor(Math.random() * N);
    var filaSalida = Math.floor(Math.random() * N);
    con[filaEntrada][0] |= 8;          // la corriente entra por la izquierda
    con[filaSalida][N - 1] |= 2;       // y sale por la derecha hacia el candado

    // Se desordena girando cada pieza
    var giro = [];
    for (f = 0; f < N; f++) {
        giro.push([]);
        for (c = 0; c < N; c++) { giro[f].push(Math.floor(Math.random() * 4)); }
    }
    return { N: N, con: con, giro: giro, entrada: filaEntrada, salida: filaSalida };
}

function bitsActuales(f, c) {
    return girarBits(puzle.con[f][c], puzle.giro[f][c]);
}

// ¿Hasta dónde llega la corriente?
function calcularCorriente() {
    var N = puzle.N;
    var activa = [];
    for (var f = 0; f < N; f++) { activa.push(new Array(N).fill(false)); }
    if (!(bitsActuales(puzle.entrada, 0) & 8)) { return { activa: activa, llega: false }; }
    var cola = [[puzle.entrada, 0]];
    activa[puzle.entrada][0] = true;
    while (cola.length) {
        var a = cola.shift();
        var b = bitsActuales(a[0], a[1]);
        DIRS.forEach(function (d) {
            if (!(b & d.bit)) { return; }
            var nf = a[0] + d.df, nc = a[1] + d.dc;
            if (nf < 0 || nf >= N || nc < 0 || nc >= N || activa[nf][nc]) { return; }
            if (bitsActuales(nf, nc) & d.opuesto) {
                activa[nf][nc] = true;
                cola.push([nf, nc]);
            }
        });
    }
    var llega = activa[puzle.salida][N - 1] && (bitsActuales(puzle.salida, N - 1) & 2) !== 0;
    return { activa: activa, llega: llega };
}

function svgPieza(bits) {
    var lineas = "";
    if (bits & 1) { lineas += '<line x1="50" y1="50" x2="50" y2="0"/>'; }
    if (bits & 2) { lineas += '<line x1="50" y1="50" x2="100" y2="50"/>'; }
    if (bits & 4) { lineas += '<line x1="50" y1="50" x2="50" y2="100"/>'; }
    if (bits & 8) { lineas += '<line x1="50" y1="50" x2="0" y2="50"/>'; }
    return '<svg viewBox="0 0 100 100" stroke-width="16" stroke-linecap="round">' + lineas +
           '<circle cx="50" cy="50" r="10"/></svg>';
}

function pintarPuzle(primeraVez) {
    var N = puzle.N;
    var caja = $("circuito");
    if (primeraVez) {
        var lado = Math.max(32, Math.min(58, Math.floor((Math.min(window.innerWidth, 620) - 110) / (N + 2))));
        caja.style.setProperty("--lado", lado + "px");
        caja.style.gridTemplateColumns = "repeat(" + (N + 2) + ", var(--lado))";
        var html = "";
        for (var f = 0; f < N; f++) {
            html += '<div class="extremo" id="extEntrada' + f + '">' + (f === puzle.entrada ? "⚡" : "") + "</div>";
            for (var c = 0; c < N; c++) {
                html += '<button class="pieza" data-f="' + f + '" data-c="' + c + '">' + svgPieza(puzle.con[f][c]) + "</button>";
            }
            html += '<div class="extremo" id="extSalida' + f + '">' + (f === puzle.salida ? "🔒" : "") + "</div>";
        }
        caja.innerHTML = html;
    }
    var res = calcularCorriente();
    caja.querySelectorAll(".pieza").forEach(function (p) {
        var f = Number(p.dataset.f), c = Number(p.dataset.c);
        p.querySelector("svg").style.transform = "rotate(" + (puzle.giro[f][c] * 90) + "deg)";
        p.classList.toggle("activa", res.activa[f][c]);
    });
    $("extSalida" + puzle.salida).classList.toggle("encendido", res.llega);
    return res.llega;
}

function enchufar() {
    herramientasUsadas.hacker = true;
    $("toolHacker").classList.add("usada");
    $("estadoHacker").textContent = "Enchufado";
    $("puerto").className = "puerto conectado";
    pagar(COSTES.hacker);
    actualizarHerramientas();

    puzle = generarPuzle(conf.puzle);
    // Que no empiece ya resuelto
    while (calcularCorriente().llega) {
        puzle.giro[puzle.salida][puzle.N - 1] = (puzle.giro[puzle.salida][puzle.N - 1] + 1) % 4;
    }
    puzle.fin = Date.now() + conf.puzleTiempo * 1000;
    puzle.terminado = false;

    $("hackerAviso").hidden = true;
    $("hackerPuzle").hidden = false;
    $("hackerMensaje").textContent = "";
    $("hackerMensaje").className = "hacker-mensaje";
    pintarPuzle(true);
    radio("Aparato enchufado. <strong>No hay vuelta atrás.</strong> Lleva la corriente hasta el candado.");

    clearInterval(idPuzle);
    idPuzle = setInterval(ticPuzle, 100);
    temporizadores.push(idPuzle);
    ticPuzle();
}

function ticPuzle() {
    if (!puzle || puzle.terminado) { clearInterval(idPuzle); return; }
    var quedan = Math.max(0, (puzle.fin - Date.now()) / 1000);
    $("hackerTiempo").textContent = Math.ceil(quedan);
    $("hackerTiempo").classList.toggle("urgente", quedan <= 10);
    $("hackerBarra").style.width = (quedan / conf.puzleTiempo * 100) + "%";
    if (quedan <= 0) { finPuzle(false); }
}

function girarPieza(f, c, sentido) {
    if (!puzle || puzle.terminado) { return; }
    puzle.giro[f][c] = (puzle.giro[f][c] + sentido + 4) % 4;
    sonidos.giro();
    if (pintarPuzle(false)) { finPuzle(true); }
}

function finPuzle(exito) {
    puzle.terminado = true;
    clearInterval(idPuzle);
    $("circuito").querySelectorAll(".pieza").forEach(function (p) { p.disabled = true; });
    if (exito) {
        $("hackerMensaje").textContent = "BYPASS COMPLETADO";
        $("hackerMensaje").className = "hacker-mensaje bien";
        tono(880, 0.1, "square", 0.05);
        tono(1320, 0.2, "square", 0.05, 0.1);
        despues(1300, function () {
            $("modalHacker").hidden = true;
            modalAbierto = false;
            ganar(true);
        });
    } else {
        $("hackerMensaje").textContent = "INTRUSIÓN DETECTADA";
        $("hackerMensaje").className = "hacker-mensaje mal";
        sonidos.error();
        despues(1300, function () {
            $("modalHacker").hidden = true;
            modalAbierto = false;
            perder("hackeo");
        });
    }
}


// =========================================================
// FINAL DE PARTIDA
// =========================================================
function valoracion() {
    if (intentos === 1) { return "Habilidad excelente"; }
    if (intentos <= 3) { return "Buena intuición"; }
    return "Has necesitado esforzarte";
}

function usadas() {
    return Object.keys(herramientasUsadas).filter(function (k) { return herramientasUsadas[k]; }).length;
}

function rango(estrellas) {
    return ["", "Aprendiz con suerte", "Ladrón de guante blanco", "Profesional", "Fantasma", "Leyenda del crimen"][estrellas];
}

function terminarJuego() {
    juegoTerminado = true;
    restanteFinal = segundosRestantes();
    tiempoFinal = Date.now() - inicioPartida;
    clearInterval(idReloj);
    pintarReloj();
    pararMusica();
    salirModoPolvo();
    cerrarModales();          // por si se acaba el tiempo con una ventana abierta
    guardiaActivo = false;
    pararEscondite();
    $("capaGuardia").hidden = true;
    // Se ocultan todas las flechas y se deshabilita «Probar combinación»
    for (var i = 1; i <= 3; i++) {
        $("arriba" + i).classList.add("oculta");
        $("abajo" + i).classList.add("oculta");
    }
    activarControles(false);
    $("botonReiniciar").hidden = false;
    pintarCasillas();
    pintarRuleta();
    actualizarIndicador();
}

function ganar(porBypass) {
    motivoFinal = porBypass ? "bypass" : "abierta";
    if (porBypass) {
        // El bypass cuenta como un intento: el que abre la cámara
        intentos++;
        valores = secretos();
        bloqueadas = [true, true, true];
        historial.push({ tipo: "hackeo", numero: intentos, valores: valores.slice(), texto: "Código forzado con el aparato de bypass." });
        pintarHistorial();
        $("mensajes").innerHTML = NOMBRES.map(function (n) {
            return '<div class="pista correcto"><span>El ' + n + ' número es correcto</span><span>✓</span></div>';
        }).join("");
    }
    terminarJuego();
    pintarLedsIntentos(true);
    lcd("ACCESO CONCEDIDO");
    $("ledEstado").className = "led led-verde";
    var palabra = intentos === 1 ? "intento" : "intentos";
    var texto = "¡Enhorabuena! Has abierto la caja fuerte en " + intentos + " " + palabra + ".";
    $("estado").innerHTML = texto + " <strong>" + valoracion() + "</strong>";
    radio("¡Lo tenemos! Carga todo el oro que puedas antes del cambio de turno… ¡Vamos, vamos!");
    sonidos.abrir();

    // Botín: lo que da tiempo a sacar con el tiempo que sobra
    var parte = Math.min(1, restanteFinal / (conf.tiempo * 0.5));
    var llevado = Math.round(botinDentro * parte / 10000) * 10000;

    var estrellas = [
        { nombre: "Cámara abierta", ok: true },
        { nombre: "Golpe limpio (sin herramientas)", ok: usadas() === 0 },
        { nombre: "Invisible (la linterna nunca te tocó)", ok: !tocadoLuz },
        { nombre: "Precisión (3 intentos o menos)", ok: intentos <= 3 },
        { nombre: "Todo el botín", ok: llevado >= botinDentro }
    ];
    var numEstrellas = estrellas.filter(function (e) { return e.ok; }).length;
    var esRecord = guardarRecord(true, llevado, numEstrellas);

    despues(650, function () {
        $("escena").classList.add("abierta");
        lanzarParticulas();
    });
    despues(2300, function () {
        mostrarFinal(true, texto, {
            dentro: botinDentro, llevado: llevado, estrellas: estrellas, record: esRecord,
            datos: [
                ["Tiempo", formatoTiempo(tiempoFinal)],
                ["Te sobraba", formatoTiempo(restanteFinal * 1000)],
                ["Herramientas", usadas() + " de 4"],
                ["Dificultad", conf.nombre],
                ["Rango", rango(numEstrellas)]
            ]
        });
    });
}

function perder(motivo) {
    if (juegoTerminado) { return; }
    motivoFinal = motivo || "intentos";
    terminarJuego();
    lcd("SISTEMA BLOQUEADO", "peligro");
    $("ledEstado").className = "led led-alarma";
    var texto;
    if (motivo === "hackeo") {
        texto = "El bypass ha fallado y ha saltado la alarma. La caja fuerte sigue cerrada.";
        radio("¡¡El aparato ha disparado la alarma!! ¡Desenchufa y corre!");
    } else if (motivo === "pillado") {
        texto = "El guardia te ha pillado y estás detenido. La caja fuerte sigue cerrada.";
        radio("¡¡Te han cogido!! … Se acabó, " + aliasLadron + ". Nos vemos en el juicio.");
    } else if (motivo === "ruido") {
        texto = "Has hecho demasiado ruido y el guardia te ha descubierto. La caja fuerte sigue cerrada.";
        radio("¡¡Te han descubierto!! Demasiado ruido… ¡Suelta todo y corre hacia el túnel!");
    } else if (motivo === "tiempo") {
        texto = "Ha llegado el cambio de turno de seguridad. La caja fuerte sigue cerrada.";
        radio("¡Se acabó el tiempo! Entra el nuevo turno… ¡Sal por el túnel ya!");
    } else {
        texto = "Has gastado los " + MAXIMO_INTENTOS + " intentos. La caja fuerte sigue cerrada.";
        radio("¡¡ALARMA!! Ha saltado el sistema. ¡Suelta todo y corre hacia la salida!");
    }
    $("estado").innerHTML = texto;
    $("escena").classList.add("alarma");
    sonidos.sirena();
    guardarRecord(false, 0, 0);

    despues(1600, function () {
        mostrarFinal(false, texto, {
            datos: [
                ["Combinación", secreto1 + " - " + secreto2 + " - " + secreto3],
                ["Tiempo", formatoTiempo(tiempoFinal)],
                ["Herramientas", usadas() + " de 4"],
                ["Dificultad", conf.nombre]
            ]
        });
    });
}

function mostrarFinal(gana, texto, info) {
    var tarjeta = $("tarjetaFinal");
    tarjeta.className = "tarjeta tarjeta-final " + (gana ? "gana" : "pierde");
    $("imagenFinal").src = gana ? "img/boveda_abierta.jpg" : "img/alarma.jpg";
    $("imagenFinal").alt = gana ? "La cámara acorazada abierta, llena de lingotes de oro" : "La cámara bloqueada con la alarma activada";
    $("tituloFinal").textContent = gana ? "¡CÁMARA ABIERTA!" : "¡ALARMA ACTIVADA!";
    $("textoFinal").textContent = texto;
    $("valoracionFinal").textContent = gana ? valoracion() : "";

    if (gana) {
        $("botinFinal").innerHTML =
            '<div class="botin-cifras"><span>Dentro había<strong>' + euros(info.dentro) + "</strong></span>" +
            '<span class="llevado">Te llevas<strong>' + euros(info.llevado) + "</strong></span></div>" +
            '<div class="barra"><span class="barra-relleno" id="barraBotin" style="width:0"></span></div>';
        despues(80, function () { var b = $("barraBotin"); if (b) { b.style.width = (info.llevado / info.dentro * 100) + "%"; } });
        $("estrellasFinal").innerHTML = info.estrellas.map(function (e) {
            return '<div class="estrella' + (e.ok ? " conseguida" : "") + '"><b>★</b>' + e.nombre + "</div>";
        }).join("");
    } else {
        $("botinFinal").innerHTML = "";
        $("estrellasFinal").innerHTML = "";
    }

    var html = "";
    info.datos.forEach(function (d) {
        html += '<div><span class="etq">' + d[0] + '</span><span class="val">' + d[1] + "</span></div>";
    });
    if (info.record) { html += '<div class="record">🏆 ¡Nuevo récord en ' + conf.nombre + "!</div>"; }
    $("estadisticas").innerHTML = html;

    // Primero sale el periódico; al pulsarlo, la tarjeta con los resultados
    pintarPeriodico(gana, info);
    $("periodico").hidden = false;
    $("periodico").classList.remove("llega");
    void $("periodico").offsetWidth;          // para que la animación se repita
    $("periodico").classList.add("llega");
    tarjeta.hidden = true;
    $("pantallaFinal").hidden = false;
    $("botonVerResultados").focus();
}

function verResultados() {
    $("periodico").hidden = true;
    $("tarjetaFinal").hidden = false;
    $("botonReiniciarFinal").focus();
}

// El titular cambia según cómo hayas jugado
function pintarPeriodico(gana, info) {
    var titular, subtitulo, foto;
    var quien = "«" + aliasLadron + "»";
    if (gana) {
        var todas = info.estrellas.every(function (e) { return e.ok; });
        foto = "img/boveda_abierta.jpg";
        if (todas) {
            titular = "Golpe perfecto en el Securibank";
            subtitulo = "Nadie vio ni oyó nada: la policía no tiene ni una pista de " + quien + ". Se llevó " + euros(info.llevado) + ".";
        } else if (motivoFinal === "bypass") {
            titular = "Un aparato electrónico revienta la cámara del Securibank";
            subtitulo = "Los expertos hablan de un genio de la informática. Botín: " + euros(info.llevado) + ".";
        } else if (info.llevado >= info.dentro) {
            titular = "Vacían la cámara acorazada del Securibank";
            subtitulo = quien + " no dejó ni un lingote: " + euros(info.llevado) + " desaparecidos en una noche.";
        } else if (tocadoLuz) {
            titular = "El guardia vio una sombra… y la dejó escapar";
            subtitulo = "Roban " + euros(info.llevado) + " en el Securibank delante de la linterna del vigilante.";
        } else {
            titular = "Roban " + euros(info.llevado) + " en el Securibank";
            subtitulo = "El ladrón conocido como " + quien + " abrió la cámara en " + intentos + (intentos === 1 ? " intento." : " intentos.");
        }
    } else {
        foto = "img/alarma.jpg";
        if (motivoFinal === "pillado") {
            titular = "Detenido con las manos en la caja";
            subtitulo = "El guardia de noche sorprendió a " + quien + " con su linterna en el pasillo del sótano.";
            foto = "img/guardia.jpg";
        } else if (motivoFinal === "ruido") {
            titular = "Un ladrón demasiado ruidoso";
            subtitulo = "El vigilante oyó a " + quien + " desde el pasillo y lo detuvo junto a la cámara.";
            foto = "img/guardia.jpg";
        } else if (motivoFinal === "hackeo") {
            titular = "El aparato del ladrón hace saltar la alarma";
            subtitulo = "El intento de forzar el panel de la cámara del Securibank acaba en fiasco.";
        } else if (motivoFinal === "tiempo") {
            titular = "El cambio de turno frustra un robo en el Securibank";
            subtitulo = "Los nuevos vigilantes encontraron herramientas junto a la cámara, aún cerrada.";
        } else {
            titular = "La cámara del Securibank resiste";
            subtitulo = MAXIMO_INTENTOS + " intentos fallidos activaron la alarma y " + quien + " tuvo que huir con las manos vacías.";
        }
    }
    $("periTitular").textContent = titular;
    $("periSubtitulo").textContent = subtitulo;
    $("periFoto").src = foto;
    $("periFoto").alt = titular;
    var fecha = new Date(Date.now() + 86400000).toLocaleDateString("es-ES",
        { weekday: "long", day: "numeric", month: "long", year: "numeric" });   // el periódico es del día siguiente
    $("periFecha").textContent = fecha.charAt(0).toUpperCase() + fecha.slice(1) + " · Edición especial";
}


// =========================================================
// RÉCORDS POR DIFICULTAD (localStorage)
// =========================================================
function leerRecords() {
    var vacio = { facil: null, normal: null, dificil: null };
    try {
        return JSON.parse(localStorage.getItem(CLAVE_RECORDS)) || vacio;
    } catch (e) {
        return vacio;
    }
}

function guardarRecord(gana, botin, estrellas) {
    var todos = leerRecords();
    var r = todos[dificultad] || { jugadas: 0, ganadas: 0, mejorBotin: 0, mejorEstrellas: 0 };
    var esRecord = false;
    r.jugadas++;
    if (gana) {
        r.ganadas++;
        if (botin > r.mejorBotin) { esRecord = r.mejorBotin > 0; r.mejorBotin = botin; }
        if (estrellas > r.mejorEstrellas) { r.mejorEstrellas = estrellas; }
    }
    todos[dificultad] = r;
    try { localStorage.setItem(CLAVE_RECORDS, JSON.stringify(todos)); } catch (e) { /* sin almacenamiento */ }
    pintarRecords();
    return esRecord;
}

function pintarRecords() {
    var marcada = document.querySelector('input[name="dificultad"]:checked');
    var dif = marcada ? marcada.value : "normal";
    var r = leerRecords()[dif];
    if (!r || !r.jugadas) {
        $("records").textContent = "Sin golpes en " + DIFICULTADES[dif].nombre + ". Nadie te conoce todavía.";
        return;
    }
    var texto = DIFICULTADES[dif].nombre + " · Golpes: " + r.jugadas + " · Cámaras abiertas: " + r.ganadas;
    if (r.mejorBotin) { texto += " · Mejor botín: " + euros(r.mejorBotin) + " · " + "★".repeat(r.mejorEstrellas); }
    $("records").textContent = texto;
}


// =========================================================
// RADIO, COMPROBACIÓN Y VENTANAS
// =========================================================
function radio(html) {
    var p = $("mensajeRadio");
    p.classList.remove("nuevo");
    void p.offsetWidth;
    p.innerHTML = html;
    p.classList.add("nuevo");
}

function mostrarCombinacion() {
    $("zonaCombinacion").textContent = "Combinación actual: " + secreto1 + " - " + secreto2 + " - " + secreto3;
}

function cerrarModales() {
    cancelAnimationFrame(idCctv);
    clearInterval(idPuzle);
    puzle = null;
    $("modalCamara").hidden = true;
    $("modalEsteto").hidden = true;
    $("modalHacker").hidden = true;
    modalAbierto = false;
}


// =========================================================
// PARTÍCULAS DORADAS AL GANAR
// =========================================================
var particulas = [];
var idAnimacion = null;

function lanzarParticulas() {
    var c = $("particulas");
    c.width = window.innerWidth;
    c.height = window.innerHeight;
    particulas = [];
    for (var i = 0; i < 160; i++) {
        particulas.push({ x: Math.random() * c.width, y: Math.random() * -c.height, v: 0.6 + Math.random() * 2.2, r: 1 + Math.random() * 3, b: Math.random() * Math.PI * 2 });
    }
    cancelAnimationFrame(idAnimacion);
    animarParticulas();
}

function animarParticulas() {
    var c = $("particulas");
    var ctx = c.getContext("2d");
    ctx.clearRect(0, 0, c.width, c.height);
    particulas.forEach(function (p) {
        p.y += p.v;
        p.b += 0.05;
        p.x += Math.sin(p.b) * 0.6;
        if (p.y > c.height + 10) { p.y = -10; p.x = Math.random() * c.width; }
        var brillo = 0.5 + Math.sin(p.b * 3) * 0.5;
        ctx.fillStyle = "rgba(255," + (190 + Math.floor(brillo * 50)) + ",90," + (0.45 + brillo * 0.5) + ")";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
    });
    idAnimacion = requestAnimationFrame(animarParticulas);
}

function pararParticulas() {
    cancelAnimationFrame(idAnimacion);
    var c = $("particulas");
    c.getContext("2d").clearRect(0, 0, c.width, c.height);
}


// =========================================================
// TUTORIAL GUIADO: ilumina cada parte y la explica.
// Mientras está abierto, el reloj y el guardia se paran.
// =========================================================
var CLAVE_TUTORIAL = "elGolpe.tutorialVisto";
var tutorialActivo = false;
var pasoTutorial = 0;
var pausaDesde = 0;

// objetivo: lo que se ilumina (null = mensaje en el centro)
// antes: lo que hay que preparar para enseñarlo
var PASOS_TUTORIAL = [
    { objetivo: null, titulo: "Bienvenido al golpe",
      texto: "Tienes que abrir la cámara acorazada adivinando un <strong>código de 3 cifras</strong> (cada una del 0 al 9). " +
             "Tienes <strong>5 intentos</strong>. Te enseño todo en un minuto: mientras tanto el reloj está parado." },
    { objetivo: "#datoReloj", titulo: "La cuenta atrás",
      texto: "Es el tiempo que queda hasta el cambio de turno de seguridad. Si llega a cero, pierdes. " +
             "El tiempo que te sobre al abrir es el que tienes para cargar oro: <strong>cuanto antes abras, más botín</strong>." },
    { objetivo: ".pantalla", titulo: "Panel digital: el código", antes: function () { mostrarVista(false); },
      texto: "Escribe las 3 cifras con el teclado del panel (o el de tu ordenador), o súbelas y bájalas con las flechas ▲▼. " +
             "Después pulsa <strong>«Probar combinación»</strong>." },
    { objetivo: "#dispositivo", titulo: "Las pistas",
      texto: "Tras cada intento, el panel te dice si cada cifra es <strong>mayor, menor o correcta</strong>, y se ilumina la flecha " +
             "hacia la que tienes que ir. Las cifras acertadas se quedan fijas. Las luces rojas cuentan los intentos gastados." },
    { objetivo: ".registro", titulo: "Registro de accesos",
      texto: "Aquí se guardan todas tus combinaciones con sus pistas. Si repites una que ya has probado, no cuenta como intento… pero el pitido hace ruido." },
    { objetivo: ".pestanas", titulo: "Dos formas de abrir",
      texto: "La cámara se puede abrir con el <strong>panel digital</strong> o con la <strong>ruleta tradicional</strong>. " +
             "Es el mismo código y los mismos 5 intentos: puedes combinarlas." },
    { objetivo: "#ruletaVista", titulo: "La ruleta tradicional", antes: function () { mostrarVista(true); },
      texto: "Gira la ruleta hacia donde diga la placa (arrastrando, con los botones o con ← →) y <strong>escucha</strong>: " +
             "girando <strong>despacio</strong>, en la cifra buena suena un <strong>clac</strong> y la ruleta tiembla. Ojo: hay clacs falsos " +
             "algo más flojos (cuanto más difícil, más se parecen). Si giras deprisa, no se oye nada. " +
             "Pulsa «Marcar cifra» y, con las tres, <strong>tira de la manivela</strong>: eso gasta un intento. Cada giro cuesta un poco de tiempo." },
    { objetivo: ".herramientas", titulo: "Herramientas", antes: function () { mostrarVista(false); },
      texto: "🖐️ <strong>Polvo</strong>: frota el teclado y verás qué teclas usa el director. " +
             "📹 <strong>Cámara</strong>: muestra en qué fila del teclado pulsa cada cifra. " +
             "🩺 <strong>Estetoscopio</strong>: eliges una cifra y te dice si es alta (5-9) o baja (0-4). " +
             "🔌 <strong>Bypass</strong>: un puzle de cables; si lo resuelves se abre al instante, <strong>si fallas salta la alarma</strong>. " +
             "Todas cuestan tiempo y hacen ruido." },
    { objetivo: ".cuaderno", titulo: "Cuaderno del golpe",
      texto: "Las pistas que consigas con las herramientas y con la ruleta se apuntan aquí solas, para que no tengas que recordarlas." },
    { objetivo: ".dato-ruido", titulo: "Ruido y guardia",
      texto: "Herramientas, fallos y giros de ruleta meten ruido, y el ruido atrae antes al <strong>guardia de ronda</strong>. Cuando aparezca, " +
             "<strong>esquiva la luz de su linterna</strong> moviéndote con el ratón (o ← →): <strong>si te pilla, te detiene y pierdes</strong>. " +
             "<strong>Si la barra se llena, te descubre y pierdes la partida.</strong> El ruido baja solo con el tiempo." },
    { objetivo: null, titulo: "¡A por ello!",
      texto: "Eso es todo. Puedes volver a ver este tutorial cuando quieras con el botón <strong>?</strong> de arriba (o la tecla H). ¡Suerte!" }
];

function abrirTutorial() {
    if (tutorialActivo || guardiaActivo || modalAbierto || tirando) { return; }
    salirModoPolvo();
    tutorialActivo = true;
    pausaDesde = Date.now();
    pasoTutorial = 0;
    $("tutorial").hidden = false;
    mostrarPasoTutorial();
}

function cerrarTutorial() {
    if (!tutorialActivo) { return; }
    tutorialActivo = false;
    $("tutorial").hidden = true;
    // El tiempo que ha estado abierto no cuenta: se corre el inicio de la partida
    if (!juegoTerminado) { inicioPartida += Date.now() - pausaDesde; }
    try { localStorage.setItem(CLAVE_TUTORIAL, "1"); } catch (e) { /* sin almacenamiento */ }
    $("checkTutorial").checked = false;
    mostrarVista(false);
}

function cambiarPasoTutorial(direccion) {
    var nuevo = pasoTutorial + direccion;
    if (nuevo < 0) { return; }
    if (nuevo >= PASOS_TUTORIAL.length) { cerrarTutorial(); return; }
    pasoTutorial = nuevo;
    mostrarPasoTutorial();
}

function mostrarPasoTutorial() {
    var paso = PASOS_TUTORIAL[pasoTutorial];
    if (paso.antes) { paso.antes(); }
    $("tutoPaso").textContent = "Paso " + (pasoTutorial + 1) + " de " + PASOS_TUTORIAL.length;
    $("tutoTitulo").textContent = paso.titulo;
    $("tutoTexto").innerHTML = paso.texto;
    $("tutoAtras").disabled = pasoTutorial === 0;
    $("tutoSiguiente").textContent = pasoTutorial === PASOS_TUTORIAL.length - 1 ? "¡Empezar!" : "Siguiente";
    var objetivo = paso.objetivo ? document.querySelector(paso.objetivo) : null;
    if (objetivo && objetivo.getBoundingClientRect().width > 0) {
        objetivo.scrollIntoView({ block: "center" });
    }
    colocarTutorial();
    $("tutoSiguiente").focus();
}

// Pone el hueco iluminado encima del objetivo y la explicación al lado
function colocarTutorial() {
    if (!tutorialActivo) { return; }
    var paso = PASOS_TUTORIAL[pasoTutorial];
    var objetivo = paso.objetivo ? document.querySelector(paso.objetivo) : null;
    var r = objetivo ? objetivo.getBoundingClientRect() : null;
    var hueco = $("tutoHueco");
    var caja = $("tutoCaja");
    var ancho = window.innerWidth;
    var alto = window.innerHeight;

    // Sin objetivo visible (o en móvil, si está oculto): todo oscuro y la explicación en el centro
    if (!r || r.width === 0) {
        hueco.style.left = ancho / 2 + "px";
        hueco.style.top = alto / 2 + "px";
        hueco.style.width = "0px";
        hueco.style.height = "0px";
        hueco.classList.add("sin-objetivo");
        caja.style.left = Math.max(12, (ancho - caja.offsetWidth) / 2) + "px";
        caja.style.top = Math.max(12, (alto - caja.offsetHeight) / 2) + "px";
        return;
    }
    hueco.classList.remove("sin-objetivo");
    var margen = 8;
    hueco.style.left = (r.left - margen) + "px";
    hueco.style.top = (r.top - margen) + "px";
    hueco.style.width = (r.width + margen * 2) + "px";
    hueco.style.height = (r.height + margen * 2) + "px";

    var cw = caja.offsetWidth, ch = caja.offsetHeight;
    var x, y;
    if (alto - r.bottom > ch + 28) {                 // debajo
        x = r.left + r.width / 2 - cw / 2; y = r.bottom + 18;
    } else if (r.top > ch + 28) {                    // encima
        x = r.left + r.width / 2 - cw / 2; y = r.top - ch - 18;
    } else if (ancho - r.right > cw + 28) {          // a la derecha
        x = r.right + 18; y = r.top + r.height / 2 - ch / 2;
    } else if (r.left > cw + 28) {                   // a la izquierda
        x = r.left - cw - 18; y = r.top + r.height / 2 - ch / 2;
    } else {                                         // abajo del todo
        x = (ancho - cw) / 2; y = alto - ch - 12;
    }
    caja.style.left = Math.min(Math.max(12, x), ancho - cw - 12) + "px";
    caja.style.top = Math.min(Math.max(12, y), alto - ch - 12) + "px";
}

function teclaTutorial(e) {
    if (e.key === "ArrowRight" || e.key === "Enter") { cambiarPasoTutorial(1); e.preventDefault(); }
    else if (e.key === "ArrowLeft") { cambiarPasoTutorial(-1); e.preventDefault(); }
    else if (e.key === "Escape") { cerrarTutorial(); }
}

function iniciarTutorial() {
    var visto = false;
    try { visto = localStorage.getItem(CLAVE_TUTORIAL) === "1"; } catch (e) { /* sin almacenamiento */ }
    $("checkTutorial").checked = !visto;
    $("botonAyuda").addEventListener("click", abrirTutorial);
    $("tutoSiguiente").addEventListener("click", function () { cambiarPasoTutorial(1); });
    $("tutoAtras").addEventListener("click", function () { cambiarPasoTutorial(-1); });
    $("tutoSaltar").addEventListener("click", cerrarTutorial);
    window.addEventListener("resize", colocarTutorial);
    window.addEventListener("scroll", colocarTutorial, true);
}

// =========================================================
// TODO EN PANTALLA: en ordenador, el juego se reduce lo justo
// para que quepa en el alto de la ventana sin hacer scroll.
// =========================================================
// Todas las ventanas (portada, cámara, bypass, periódico, resultados…)
// se reducen lo justo para caber en la pantalla: nunca hace falta scroll.
function ajustarCapas() {
    document.querySelectorAll(".capa").forEach(function (capa) {
        if (capa.hidden) { return; }
        Array.prototype.forEach.call(capa.children, function (hijo) {
            if (hijo.hidden) { return; }
            hijo.style.zoom = "";
            var alto = hijo.offsetHeight + (hijo.id === "periodico" ? 60 : 0);   // el botón del periódico va debajo
            var escala = Math.min(1, (window.innerHeight - 40) / alto, (window.innerWidth - 40) / hijo.offsetWidth);
            if (escala < 1) { hijo.style.zoom = escala; }
        });
        // Segunda comprobación: si por redondeos aún sobra algo, se reduce un poco más
        for (var vuelta = 0; vuelta < 3 && capa.scrollHeight > capa.clientHeight; vuelta++) {
            var factor = capa.clientHeight / capa.scrollHeight * 0.98;
            Array.prototype.forEach.call(capa.children, function (hijo) {
                if (!hijo.hidden) { hijo.style.zoom = (Number(hijo.style.zoom) || 1) * factor; }
            });
        }
    });
}

// Cada vez que se abre o se cierra algo, se vuelve a ajustar
var ajustePendiente = false;
function pedirAjusteCapas() {
    if (ajustePendiente) { return; }
    ajustePendiente = true;
    setTimeout(function () { ajustePendiente = false; ajustarCapas(); }, 0);
}

var ANCHO_MINIMO = 1240;  // ancho (en px de diseño) que necesitan las 3 columnas del juego

function ajustarPantalla() {
    ajustarCapas();
    var juego = document.querySelector(".juego");
    juego.style.zoom = "";
    juego.style.height = "";
    juego.style.width = "";
    document.body.classList.add("ajustada");

    // 1) Si la ventana es estrecha, primero se reduce para que quepa a lo ancho
    var escalaAncho = Math.min(1, window.innerWidth / ANCHO_MINIMO);
    if (escalaAncho < 1) {
        juego.style.zoom = escalaAncho;
        juego.style.width = Math.floor(window.innerWidth / escalaAncho) + "px";
    }

    // 2) Alto que necesita la columna central con la vista más alta (panel o ruleta)
    var centro = document.querySelector(".centro");
    var panelOculto = $("dispositivo").hidden;
    var ruletaOculta = $("ruletaVista").hidden;
    $("dispositivo").hidden = false; $("ruletaVista").hidden = true;
    var altoPanel = centro.offsetHeight;
    $("dispositivo").hidden = true; $("ruletaVista").hidden = false;
    var altoRuleta = centro.offsetHeight;
    $("dispositivo").hidden = panelOculto; $("ruletaVista").hidden = ruletaOculta;

    var estilo = getComputedStyle(juego);
    var necesario = Math.max(altoPanel, altoRuleta) + parseFloat(estilo.paddingTop) + parseFloat(estilo.paddingBottom);
    var disponible = window.innerHeight - document.querySelector(".hud").offsetHeight - 2;   // 2 px de margen por redondeos

    // 3) Escala final: la menor de las dos (ancho y alto)
    var escala = Math.min(escalaAncho, disponible / necesario);
    juego.style.zoom = escala < 1 ? escala : "";
    juego.style.width = escala < 1 ? Math.floor(window.innerWidth / escala) + "px" : "";
    juego.style.height = Math.floor(disponible / escala) + "px";
    if (modoPolvo) { ajustarLienzo(); }
}

// =========================================================
// EVENTOS
// =========================================================
function iniciarEventos() {
    $("teclado").addEventListener("click", function (e) {
        var t = e.target.closest(".tecla");
        if (!t || t.disabled) { return; }
        var v = t.dataset.tecla;
        if (v === "BORRAR") { borrar(); }
        else if (v === "OK") { probarCombinacion(); }
        else { escribirCifra(Number(v)); }
    });

    document.querySelectorAll(".flecha").forEach(function (f) {
        f.addEventListener("click", function () { cambiarValor(Number(f.dataset.pos), Number(f.dataset.dir)); });
    });
    document.querySelectorAll(".celda").forEach(function (c) {
        c.addEventListener("click", function () {
            var i = Number(c.dataset.pos);
            if (!bloqueado() && !bloqueadas[i]) { cursor = i; sonidos.flecha(); pintarCasillas(); }
        });
    });

    $("botonProbar").addEventListener("click", probarCombinacion);
    $("toolPolvo").addEventListener("click", alternarModoPolvo);
    $("tabPanel").addEventListener("click", function () { mostrarVista(false); });
    $("tabRuleta").addEventListener("click", function () { mostrarVista(true); });
    $("botonIzquierda").addEventListener("click", function () { girarRuleta(-1); });
    $("botonDerecha").addEventListener("click", function () { girarRuleta(1); });
    $("botonMarcar").addEventListener("click", marcarCifra);
    $("botonDeshacer").addEventListener("click", deshacerMarca);
    $("botonTirar").addEventListener("click", tirarManivela);
    $("manivela").addEventListener("click", tirarManivela);
    iniciarArrastreRuleta();
    $("toolCamara").addEventListener("click", usarCamara);
    $("toolHacker").addEventListener("click", usarHacker);
    $("botonRepetirCctv").addEventListener("click", reproducirCctv);
    $("botonCerrarCctv").addEventListener("click", cerrarCamara);
    $("toolEsteto").addEventListener("click", usarEstetoscopio);
    $("botonCerrarEsteto").addEventListener("click", cerrarEstetoscopio);
    $("botonCancelarEsteto").addEventListener("click", cerrarEstetoscopio);
    document.querySelectorAll(".boton-escuchar").forEach(function (b) {
        b.addEventListener("click", function () { escucharCifra(Number(b.dataset.cifra)); });
    });
    $("botonEnchufar").addEventListener("click", enchufar);
    $("botonNoEnchufar").addEventListener("click", noEnchufar);
    // Minijuego del guardia: el ladrón sigue al ratón o al dedo
    ["pointermove", "pointerdown"].forEach(function (ev) {
        $("escondite").addEventListener(ev, function (e) {
            if (!esc) { return; }
            var r = $("escondite").getBoundingClientRect();
            esc.raton = (e.clientX - r.left) / r.width;
        });
    });
    document.addEventListener("keyup", function (e) {
        if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") { teclasEscondite.izq = false; }
        if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") { teclasEscondite.der = false; }
    });

    $("circuito").addEventListener("click", function (e) {
        var p = e.target.closest(".pieza");
        if (p) { girarPieza(Number(p.dataset.f), Number(p.dataset.c), 1); }
    });
    $("circuito").addEventListener("contextmenu", function (e) {
        var p = e.target.closest(".pieza");
        if (p) { e.preventDefault(); girarPieza(Number(p.dataset.f), Number(p.dataset.c), -1); }
    });

    $("botonReiniciar").addEventListener("click", reiniciarJuego);
    $("botonReiniciarFinal").addEventListener("click", reiniciarJuego);
    $("botonVerEscena").addEventListener("click", function () { $("pantallaFinal").hidden = true; });
    $("botonMostrar").addEventListener("click", mostrarCombinacion);
    $("botonEmpezar").addEventListener("click", empezarGolpe);
    $("entradaAlias").addEventListener("keydown", function (e) { if (e.key === "Enter") { empezarGolpe(); } });
    document.querySelectorAll('input[name="dificultad"]').forEach(function (r) { r.addEventListener("change", pintarRecords); });
    $("botonVerResultados").addEventListener("click", function (e) { e.stopPropagation(); verResultados(); });
    $("periodico").addEventListener("click", verResultados);
    $("botonMusica").addEventListener("click", function () {
        musicaActiva = !musicaActiva;
        this.classList.toggle("apagado", !musicaActiva);
        this.title = musicaActiva ? "Apagar la música (N)" : "Encender la música (N)";
    });
    $("botonSonido").addEventListener("click", function () {
        sonidoActivo = !sonidoActivo;
        this.textContent = sonidoActivo ? "🔊" : "🔇";
    });

    // Teclado del ordenador
    document.addEventListener("keydown", function (e) {
        if (tutorialActivo) { teclaTutorial(e); return; }
        if (!$("pantallaInicio").hidden || e.target.tagName === "INPUT") { return; }
        if (e.ctrlKey || e.altKey || e.metaKey) { return; }
        var k = e.key;
        if (k === "m" || k === "M") { $("botonSonido").click(); return; }
        if (k === "n" || k === "N") { $("botonMusica").click(); return; }
        if ((k === "h" || k === "H" || k === "?") && $("pantallaFinal").hidden) { abrirTutorial(); return; }
        if (guardiaActivo) {
            if (esc && (k === "ArrowLeft" || k === "a" || k === "A")) { teclasEscondite.izq = true; esc.raton = null; e.preventDefault(); }
            if (esc && (k === "ArrowRight" || k === "d" || k === "D")) { teclasEscondite.der = true; esc.raton = null; e.preventDefault(); }
            return;
        }
        if (!$("pantallaFinal").hidden) {
            if (!$("periodico").hidden && (k === "Enter" || k === " " || k === "Escape")) { verResultados(); e.preventDefault(); return; }
            if (k === "Escape") { $("pantallaFinal").hidden = true; }
            return;
        }
        if (!$("modalCamara").hidden) {
            if (k === "Escape" || k === "Enter") { cerrarCamara(); e.preventDefault(); }
            return;
        }
        if (!$("modalEsteto").hidden) {
            if (k >= "1" && k <= "3" && !herramientasUsadas.esteto) { escucharCifra(Number(k) - 1); }
            else if (k === "Escape" || k === "Enter") { cerrarEstetoscopio(); e.preventDefault(); }
            return;
        }
        if (!$("modalHacker").hidden) {
            if (k === "Escape" && !$("hackerAviso").hidden) { noEnchufar(); }
            return;
        }
        if (k === "r" || k === "R") { mostrarVista(!vistaRuleta); return; }
        if (vistaRuleta) {
            if (k === "ArrowRight") { girarRuleta(1); e.preventDefault(); }
            else if (k === "ArrowLeft") { girarRuleta(-1); e.preventDefault(); }
            else if (k === "Enter") { if (pasoRuleta === -1) { tirarManivela(); } else { marcarCifra(); } e.preventDefault(); }
            else if (k === "Backspace" || k === "Delete") { deshacerMarca(); e.preventDefault(); }
            else if (k === "c" || k === "C") { usarCamara(); }
            else if (k === "e" || k === "E") { usarEstetoscopio(); }
            else if (k === "x" || k === "X") { usarHacker(); }
            else if (k === "k" || k === "K") { alternarModoPolvo(); }
            return;
        }
        if (k >= "0" && k <= "9") { escribirCifra(Number(k)); }
        else if (k === "Backspace" || k === "Delete") { borrar(); e.preventDefault(); }
        else if (k === "Enter") { probarCombinacion(); e.preventDefault(); }
        else if (k === "ArrowLeft") { moverCursor(-1); e.preventDefault(); }
        else if (k === "ArrowRight") { moverCursor(1); e.preventDefault(); }
        else if (k === "ArrowUp") { cambiarValor(cursor, 1); e.preventDefault(); }
        else if (k === "ArrowDown") { cambiarValor(cursor, -1); e.preventDefault(); }
        else if (k === "k" || k === "K") { alternarModoPolvo(); }
        else if (k === "c" || k === "C") { usarCamara(); }
        else if (k === "e" || k === "E") { usarEstetoscopio(); }
        else if (k === "x" || k === "X") { usarHacker(); }
        else if (k === "Escape") { salirModoPolvo(); }
    });
}


// =========================================================
// ARRANQUE
// =========================================================
construirTeclado();
iniciarEventosPolvo();
iniciarEventos();
iniciarTutorial();
ajustarPantalla();
window.addEventListener("resize", ajustarPantalla);
// Las fuentes de letra llegan un poco después y cambian los tamaños: se vuelve a ajustar
if (document.fonts && document.fonts.ready) { document.fonts.ready.then(ajustarPantalla); }
window.addEventListener("load", ajustarPantalla);
new MutationObserver(pedirAjusteCapas).observe(document.body, { attributes: true, attributeFilter: ["hidden"], subtree: true });
generarCombinacion();     // la combinación existe desde que carga la página
prepararHuellas();
pintarCasillas();
activarControles(false);
pintarCuaderno();
pintarRecords();
radio("Esperando la señal para entrar…");
$("entradaAlias").focus();
