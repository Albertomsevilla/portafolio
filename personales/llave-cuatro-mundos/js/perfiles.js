// =============================================================
//  PERFILES: cada niño tiene su avatar y su partida
// =============================================================
const CLAVE_GUARDADO = "llaveCuatroMundos.portafolio.v1";

let perfiles = [];          // [{ id, nombre, avatar, nivel }]
let perfilActual = null;    // el que está jugando
let editando = null;        // copia del avatar mientras se edita
let perfilEditado = null;   // null = perfil nuevo
let pestanaActual = "piel";

// ---------- Guardar y leer del navegador ----------
function leerPerfiles() {
  try {
    perfiles = JSON.parse(localStorage.getItem(CLAVE_GUARDADO)) || [];
  } catch (e) {
    perfiles = [];
  }
}

function guardarPerfiles() {
  localStorage.setItem(CLAVE_GUARDADO, JSON.stringify(perfiles));
}

// ---------- Cambiar de pantalla ----------
function mostrarPantalla(id) {
  document.querySelectorAll(".pantalla").forEach(p => { p.hidden = (p.id !== id); });
}

// ---------- Sonidito al pulsar (sin archivos: Web Audio) ----------
let audio = null;
function sonido(tipo) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const notas = { pop: [660], si: [523, 659, 784], no: [392, 330] }[tipo] || [660];
    notas.forEach((frecuencia, i) => {
      const osc = audio.createOscillator();
      const vol = audio.createGain();
      const t = audio.currentTime + i * 0.09;
      osc.type = "triangle";
      osc.frequency.value = frecuencia;
      vol.gain.setValueAtTime(0.18, t);
      vol.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(vol).connect(audio.destination);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  } catch (e) { /* sin sonido, no pasa nada */ }
}

// ---------- Música de fondo (una por sitio, en bucle) ----------
// Suena bajita y baja aún más mientras habla un personaje.
// Cada niño puede quitarla con el botón 🎵 del mapa (perfil.sinMusica).
const VOLUMEN_MUSICA = 0.22;
const VOLUMEN_MUSICA_HABLANDO = 0.07;
const musica = new Audio();
musica.loop = true;
musica.volume = VOLUMEN_MUSICA;
let musicaActual = null;
let musicaFundido = null;

function ponerMusica(nombre) {
  musicaActual = nombre;
  if (perfilActual && perfilActual.sinMusica) { musica.pause(); return; }
  const ruta = "audio/musica/" + nombre + ".mp3";
  if (musica.src.endsWith(ruta) && !musica.paused) return;   // ya está sonando
  musica.src = ruta;
  musica.volume = VOLUMEN_MUSICA;
  musica.play().catch(() => { /* el navegador no deja hasta que se toca algo */ });
}

function pararMusica() {
  musicaActual = null;
  musica.pause();
}

// Sube o baja el volumen poco a poco
function fundirMusica(destino) {
  clearInterval(musicaFundido);
  musicaFundido = setInterval(() => {
    const paso = 0.02;
    const v = musica.volume;
    if (Math.abs(v - destino) <= paso) { musica.volume = destino; clearInterval(musicaFundido); return; }
    musica.volume = v + (destino > v ? paso : -paso);
  }, 40);
}
function bajarMusica() { fundirMusica(VOLUMEN_MUSICA_HABLANDO); }
function subirMusica() { fundirMusica(VOLUMEN_MUSICA); }

// ---------- Voz: el ordenador lee en voz alta (para los que no saben leer) ----------
let vozEspanol = null;
function buscarVoz() {
  const voces = speechSynthesis.getVoices();
  vozEspanol = voces.find(v => v.lang === "es-ES") || voces.find(v => v.lang.startsWith("es")) || null;
}
if ("speechSynthesis" in window) {
  buscarVoz();
  speechSynthesis.onvoiceschanged = buscarVoz;
}

// La voz buena son MP3 grabados (audio/...). Si se pasa "archivo" se
// reproduce ese MP3; si no existe o falla, lo dice la voz del navegador.
// "alAcabar" (opcional) se llama cuando termina la frase, para no pisarla.
let audioVoz = null;
let turnoVoz = 0;    // cada frase nueva (o callar) cambia el turno: así no se llama
                     // al alAcabar de una frase que se cortó

function hablar(texto, archivo, alAcabar) {
  callar();                                 // corta lo que estuviera diciendo
  bajarMusica();
  const turno = turnoVoz;
  let hecho = false;
  const acabar = () => {
    if (hecho || turno !== turnoVoz) return;
    hecho = true;
    subirMusica();
    if (alAcabar) alAcabar();
  };
  if (alAcabar) setTimeout(acabar, 15000);  // por si el aviso de "terminado" no llega nunca

  if (archivo) {
    const audio = new Audio("audio/" + archivo + ".mp3");
    audioVoz = audio;
    moverBoca(archivo, audio);              // boca.js: el personaje mueve la boca
    audio.addEventListener("ended", acabar);
    audio.addEventListener("error", () => {
      if (audioVoz === audio) { audioVoz = null; hablarNavegador(texto, acabar); }
    });
    audio.play().catch(() => {
      if (audioVoz === audio) { audioVoz = null; hablarNavegador(texto, acabar); }
    });
    return;
  }
  hablarNavegador(texto, acabar);
}

function hablarNavegador(texto, acabar) {
  if (!("speechSynthesis" in window)) { setTimeout(acabar, 1500); return; }
  const frase = new SpeechSynthesisUtterance(texto);
  frase.lang = "es-ES";
  if (vozEspanol) frase.voice = vozEspanol;
  frase.rate = 0.9;                         // un poco despacio, para peques
  frase.pitch = 1.15;
  frase.onend = acabar;
  speechSynthesis.speak(frase);
}

function callar() {
  turnoVoz++;
  pararBoca();
  subirMusica();
  if (audioVoz) { audioVoz.pause(); audioVoz = null; }
  if ("speechSynthesis" in window) speechSynthesis.cancel();
}

// =============================================================
//  PANTALLA 1: lista de perfiles
// =============================================================
function pintarPerfiles() {
  const lista = document.getElementById("lista-perfiles");
  lista.innerHTML = "";

  perfiles.forEach(perfil => {
    const tarjeta = document.createElement("button");
    tarjeta.className = "tarjeta-perfil";
    tarjeta.title = "Jugar con " + perfil.nombre;
    const lienzo = document.createElement("canvas");
    lienzo.width = 178;
    lienzo.height = 320;
    dibujarAvatar(lienzo, perfil.avatar);
    const nombre = document.createElement("span");
    nombre.textContent = perfil.nombre;
    tarjeta.append(lienzo, nombre);
    tarjeta.addEventListener("click", () => { sonido("si"); entrarConPerfil(perfil); });
    lista.appendChild(tarjeta);
  });

  // la tarjeta ➕ para crear otro niño
  const nuevo = document.createElement("button");
  nuevo.className = "tarjeta-perfil tarjeta-nueva";
  nuevo.title = "Crear un jugador nuevo";
  nuevo.innerHTML = '<span class="mas">+</span>';
  nuevo.addEventListener("click", () => { sonido("pop"); abrirCreador(null); });
  lista.appendChild(nuevo);
}

function entrarConPerfil(perfil) {
  perfilActual = perfil;
  // la primera vez de cada niño se cuenta la historia (historia.js)
  if (!perfil.vioHistoria) verHistoria(() => abrirMapa(perfil));
  else abrirMapa(perfil);   // está en mapa.js
}

// =============================================================
//  PANTALLA 2: creador de avatar
// =============================================================
// Cada pestaña: icono, qué propiedad cambia y cómo se dibuja la miniatura
const PESTANAS = [
  { id: "piel",      icono: "🧑", titulo: "Piel",            zona: ZONA_CABEZA },
  { id: "pelo",      icono: "💇", titulo: "Pelo",            zona: ZONA_CABEZA },
  { id: "colorPelo", icono: "🖍️", titulo: "Color del pelo",  color: true },
  { id: "ropa",      icono: "👕", titulo: "Ropa",            zona: ZONA_CUERPO },
  { id: "colorRopa", icono: "🎨", titulo: "Color de la ropa", color: true },
  { id: "comp",      icono: "🎩", titulo: "Complementos",    zona: ZONA_CABEZA }
];

function abrirCreador(perfil) {
  perfilEditado = perfil;
  editando = perfil ? { ...perfil.avatar } : avatarPorDefecto();
  document.getElementById("nombre").value = perfil ? perfil.nombre : "";
  heroeElegido = perfil ? perfil.heroe || null : null;
  pintarHeroe();
  document.getElementById("btn-cancelar").hidden = false;
  pestanaActual = "piel";
  pintarPestanas();
  pintarOpciones();
  pintarAvatarGrande();
  mostrarPantalla("pantalla-avatar");
}

function pintarAvatarGrande() {
  dibujarAvatar(document.getElementById("avatar-grande"), editando);
}

function pintarPestanas() {
  const caja = document.getElementById("pestanas");
  caja.innerHTML = "";
  PESTANAS.forEach(p => {
    const b = document.createElement("button");
    b.className = "pestana" + (p.id === pestanaActual ? " activa" : "");
    b.textContent = p.icono;
    b.title = p.titulo;
    b.addEventListener("click", () => {
      sonido("pop");
      pestanaActual = p.id;
      pintarPestanas();
      pintarOpciones();
    });
    caja.appendChild(b);
  });
}

// Las opciones de la pestaña: cada botón enseña TU avatar con esa opción puesta
function pintarOpciones() {
  const pestana = PESTANAS.find(p => p.id === pestanaActual);
  const caja = document.getElementById("opciones");
  caja.innerHTML = "";

  OPCIONES[pestana.id].forEach(valor => {
    const b = document.createElement("button");
    b.className = "opcion" + (editando[pestana.id] === valor ? " elegida" : "");
    const ganado = premioGanado(valor, perfilEditado);      // avatar.js

    if (pestana.color) {
      b.classList.add("opcion-color");
      b.style.background = valor;
    } else {
      const prueba = { ...editando, [pestana.id]: valor };
      // para ver bien el pelo, la miniatura de pelo se hace sin gorros
      if (pestana.id === "pelo") prueba.comp = "nada";
      const lienzo = document.createElement("canvas");
      const z = pestana.zona;
      lienzo.width = 150;
      lienzo.height = Math.round(150 * z.alto / z.ancho);
      dibujarAvatar(lienzo, prueba, z);
      b.appendChild(lienzo);
      if (valor === "nada") b.classList.add("opcion-nada");
      if (!ganado) {
        // premio aún sin ganar: candado y el dibujo del mundo donde se gana
        b.classList.add("opcion-bloqueada");
        const conMedalla = PREMIOS_AVATAR[valor].medalla !== undefined;   // los trajes: con la medalla
        b.title = (conMedalla ? "Se gana con la medalla del mundo " : "Se gana en el mundo ") + PREMIOS_AVATAR[valor].icono;
        b.insertAdjacentHTML("beforeend",
          '<span class="candado">🔒<span>' + (conMedalla ? "🏅" : "") + PREMIOS_AVATAR[valor].icono + '</span></span>');
      }
    }

    b.addEventListener("click", () => {
      if (!ganado) {
        sonido("no");
        animar(b, "no");                                     // noel.js
        return;
      }
      sonido("pop");
      editando[pestana.id] = valor;
      // si eliges un color de pelo estando calvo, le ponemos pelo para que se vea
      if (pestana.id === "colorPelo" && editando.pelo === "nada") editando.pelo = "pelo_corto";
      // (y los trajes van con sus colores: al elegir color se vuelve a la camiseta)
      if (pestana.id === "colorRopa" && (editando.ropa === "nada" || esTraje(editando.ropa))) editando.ropa = "ropa_camiseta";
      pintarOpciones();
      pintarAvatarGrande();
    });
    caja.appendChild(b);
  });
}

// ---------- Chico o chica (para el diploma: «Héroe» o «Heroína») ----------
let heroeElegido = null;

function pintarHeroe() {
  document.querySelectorAll("#elegir-heroe .boton-heroe").forEach(b =>
    b.classList.toggle("elegido", b.dataset.heroe === heroeElegido));
}

document.querySelectorAll("#elegir-heroe .boton-heroe").forEach(b =>
  b.addEventListener("click", () => {
    sonido("pop");
    heroeElegido = b.dataset.heroe;
    document.getElementById("elegir-heroe").classList.remove("falta");
    pintarHeroe();
  }));

function guardarAvatar() {
  // hay que elegir chico o chica: si no, los botones tiemblan
  if (!heroeElegido) {
    sonido("no");
    const caja = document.getElementById("elegir-heroe");
    caja.classList.remove("falta");
    void caja.offsetWidth;            // reinicia la animación
    caja.classList.add("falta");
    return;
  }
  const nombre = document.getElementById("nombre").value.trim() || "Peque";
  if (perfilEditado) {
    perfilEditado.nombre = nombre;
    perfilEditado.avatar = { ...editando };
    perfilEditado.heroe = heroeElegido;
  } else {
    perfilEditado = { id: Date.now(), nombre, avatar: { ...editando }, nivel: 0, modo: "dibujos", heroe: heroeElegido };
    perfiles.push(perfilEditado);
  }
  guardarPerfiles();
  sonido("si");
  entrarConPerfil(perfilEditado);
}

// =============================================================
//  Arranque
// =============================================================
document.getElementById("btn-azar").addEventListener("click", () => {
  sonido("pop");
  editando = avatarAlAzar(perfilEditado);
  pintarOpciones();
  pintarAvatarGrande();
});
document.getElementById("btn-guardar").addEventListener("click", guardarAvatar);
document.getElementById("btn-cancelar").addEventListener("click", () => {
  sonido("no");
  if (perfilEditado) {              // estaba cambiando su avatar desde el mapa: vuelve al mapa
    abrirMapa(perfilEditado);
  } else {
    pintarPerfiles();
    mostrarPantalla("pantalla-perfiles");
  }
});
document.getElementById("btn-editar").addEventListener("click", () => {
  sonido("pop");
  abrirCreador(perfilActual);
});
document.getElementById("btn-salir").addEventListener("click", () => {
  sonido("no");
  pararMusica();
  pintarPerfiles();
  mostrarPantalla("pantalla-perfiles");
});

// Se empieza en la portada; al pulsar ▶ (que además deja sonar la voz):
// la primera vez, a crear el muñeco; si ya hay jugadores, a elegir quién juega
document.getElementById("btn-jugar").addEventListener("click", () => {
  sonido("si");
  capasListas.then(() => {
    leerPerfiles();
    if (perfiles.length === 0) {
      abrirCreador(null);
      document.getElementById("btn-cancelar").hidden = true;
      hablar("¡Hola, hola! Soy Elsa Bio. Antes de empezar la aventura, vamos a crear tu muñeco. Elige cómo es, si eres chico o chica, y pulsa el botón verde.",
             "general/bienvenida_crear");
    } else {
      pintarPerfiles();
      mostrarPantalla("pantalla-perfiles");
      hablar("¡Hola de nuevo! ¿Quién va a jugar hoy? Toca tu muñeco.", "general/quien_juega");
    }
  });
});
const capasListas = cargarCapas();
