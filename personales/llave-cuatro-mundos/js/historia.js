// =============================================================
//  LA HISTORIA: el vídeo de la intro, contado por Elsa Bio
// =============================================================
// La historia es una lista de escenas. Cada escena dice:
//   videos -> trozos de vídeo (video/intro/<nombre>.mp4), uno detrás de otro
//   vineta -> dibujo fijo (img/historia/vinetas/<nombre>.jpg) que se enseña
//             si el vídeo todavía no existe (con un zoom lento)
//   voces  -> frases grabadas (audio/<voz>.mp3) que suenan en orden
//   efecto -> "gris": la viñeta se vuelve gris poco a poco
//   avatar -> true: el avatar del niño aparece en medio de la escena
//   videoEntero -> true: el vídeo se ve hasta el final aunque la voz acabe antes
//   vozEnVideo -> true: la voz ya está mezclada en el vídeo (se oye a todo volumen)
// Para añadir un vídeo nuevo basta con guardarlo en video/intro/ con su nombre.

const ESCENAS = [
  { videos: ["elsa_hola"],            vineta: "elsa_hola",  voces: ["historia/elsa_hola"] },
  { videos: ["escena1"],              vineta: "escena1",    voces: ["historia/escena1"] },
  { videos: ["escena2"],              vineta: "escena2",    voces: ["historia/escena2"] },
  // escena2b: las voces (Elsa «Un día dijo:» y Paquito) van DENTRO del vídeo, con la boca
  // sincronizada fotograma a fotograma (herramientas/boca_video2.py). vocesDeReserva solo
  // suenan si se usa la viñeta porque falta el vídeo.
  { videos: ["escena2b"],             vineta: "escena2",    voces: [], vocesDeReserva: ["historia/escena3a", "historia/paquito_gris"], vozEnVideo: true, videoEntero: true },
  { videos: ["escena3b"],             vineta: "escena1",    voces: ["historia/escena3b"], efecto: "gris" },
  { videos: ["escena4"],              vineta: "escena4",    voces: ["historia/escena4"] },
  { videos: ["escena5a"],             vineta: "escena5",    voces: ["historia/escena5"] },
  { videos: ["escena6"],              vineta: "escena6",    voces: ["historia/escena6"], avatar: true },
  { videos: ["elsa_adios"],           vineta: "elsa_adios", voces: ["historia/elsa_adios"], videoEntero: true }
];

const VERSION_VIDEOS = "20261209a";   // cambiarla al sustituir un vídeo
const VOLUMEN_VIDEO = 0.35;     // el sonido del vídeo, por debajo de la voz
const ESPERA_VIDEO = 2500;      // ms que se espera al vídeo cuando la voz ya acabó

let turnoHistoria = 0;          // cambia al saltar: así se paran las esperas pendientes
let alAcabarHistoria = null;
let vozHistoria = null;

// ---------- Empezar y terminar ----------
function verHistoria(alAcabar) {
  alAcabarHistoria = alAcabar;
  turnoHistoria++;
  pararTodoHistoria();              // por si ya sonaba otra (nunca dos historias a la vez)
  callar();
  pararMusica();
  dibujarAvatar(document.getElementById("historia-avatar"), perfilActual.avatar);
  document.getElementById("historia-video").muted = false;
  mostrarPantalla("pantalla-historia");
  reproducirEscena(0, turnoHistoria);
}

function terminarHistoria() {
  turnoHistoria++;
  pararTodoHistoria();
  perfilActual.vioHistoria = true;
  guardarPerfiles();
  const seguir = alAcabarHistoria;
  alAcabarHistoria = null;
  if (seguir) seguir();
}

function pararTodoHistoria() {
  const video = document.getElementById("historia-video");
  video.pause();
  video.removeAttribute("src");
  video.load();
  if (vozHistoria) { vozHistoria.pause(); vozHistoria = null; }
}

// ---------- Una escena ----------
function reproducirEscena(i, turno) {
  if (turno !== turnoHistoria) return;
  if (i >= ESCENAS.length) { terminarHistoria(); return; }
  const escena = ESCENAS[i];

  fundido(true);
  setTimeout(async () => {
    if (turno !== turnoHistoria) return;
    // primero, ¿hay vídeo? si no, la viñeta
    const hayVideo = await cargarVideo(escena.videos[0]);
    if (turno !== turnoHistoria) return;
    prepararImagen(escena, hayVideo);
    fundido(false);

    let vocesAcabadas = false;
    let videoAcabado = !hayVideo;     // la viñeta no "acaba": manda la voz
    let esperando = null;
    let seguido = false;              // cada escena pasa a la siguiente UNA sola vez
    const intentarSeguir = () => {
      if (turno !== turnoHistoria || seguido) return;
      if (vocesAcabadas && videoAcabado) {
        seguido = true;               // (si no, el vídeo al acabar la lanzaba otra vez y las voces sonaban dobles)
        clearTimeout(esperando);
        setTimeout(() => reproducirEscena(i + 1, turno), hayVideo ? 200 : 900);
      }
    };

    if (hayVideo) {
      reproducirVideos(escena.videos, turno, () => { videoAcabado = true; intentarSeguir(); },
                       escena.vozEnVideo ? 1 : VOLUMEN_VIDEO);
    }
    // la voz empieza un pelín después de la imagen
    setTimeout(() => {
      const voces = (!hayVideo && escena.vocesDeReserva) ? escena.vocesDeReserva : escena.voces;
      reproducirVoces(voces, turno, () => {
        vocesAcabadas = true;
        // si el vídeo dura mucho más que la voz, no se le espera eternamente
        if (!escena.videoEntero) esperando = setTimeout(() => { videoAcabado = true; intentarSeguir(); }, ESPERA_VIDEO);
        intentarSeguir();
      });
    }, 500);

    if (escena.avatar) {
      setTimeout(() => { if (turno === turnoHistoria) aparecerAvatar(); }, 1800);
    }
  }, 350);
}

// Deja la pantalla lista: vídeo o viñeta, sin avatar, sin efectos
function prepararImagen(escena, hayVideo) {
  const video = document.getElementById("historia-video");
  const vineta = document.getElementById("historia-vineta");
  const avatar = document.getElementById("historia-avatar");
  avatar.classList.remove("aparece");
  avatar.hidden = true;

  video.hidden = !hayVideo;
  vineta.hidden = hayVideo;
  vineta.className = "historia-vineta";
  if (!hayVideo) {
    vineta.src = "img/historia/vinetas/" + escena.vineta + ".jpg";
    void vineta.offsetWidth;          // reinicia la animación
    vineta.classList.add("zoom");
    if (escena.efecto === "gris") vineta.classList.add("gris");
  }
}

function aparecerAvatar() {
  const avatar = document.getElementById("historia-avatar");
  avatar.hidden = false;
  void avatar.offsetWidth;
  avatar.classList.add("aparece");
  sonido("si");
}

// ---------- El vídeo ----------
// Carga un trozo y avisa si existe (true) o no (false)
function cargarVideo(nombre) {
  const video = document.getElementById("historia-video");
  return new Promise(resolver => {
    let hecho = false;
    const acabar = ok => {
      if (hecho) return;
      hecho = true;
      video.removeEventListener("loadeddata", si);
      video.removeEventListener("error", no);
      resolver(ok);
    };
    const si = () => acabar(true);
    const no = () => acabar(false);
    video.addEventListener("loadeddata", si);
    video.addEventListener("error", no);
    video.src = "video/intro/" + nombre + ".mp4?v=" + VERSION_VIDEOS;   // ?v=: que no use vídeos viejos guardados
    video.load();
    setTimeout(no, 4000);             // si tarda demasiado, mejor la viñeta
  });
}

// Pone los trozos uno detrás de otro (el primero ya está cargado).
// Si falta un trozo, se queda quieto en el último fotograma.
function reproducirVideos(nombres, turno, alAcabar, volumen = VOLUMEN_VIDEO) {
  const video = document.getElementById("historia-video");
  let n = 0;
  const siguiente = async () => {
    if (turno !== turnoHistoria) return;
    n++;
    if (n >= nombres.length || !(await cargarVideo(nombres[n]))) { alAcabar(); return; }
    if (turno !== turnoHistoria) return;
    play();
  };
  const play = () => {
    video.volume = volumen;
    video.onended = siguiente;
    video.play().catch(() => {       // si el navegador no deja con sonido, sin sonido
      video.muted = true;
      video.play().catch(() => alAcabar());
    });
  };
  play();
}

// ---------- Las voces ----------
function reproducirVoces(voces, turno, alAcabar) {
  let n = 0;
  const siguiente = () => {
    if (turno !== turnoHistoria) return;
    if (n >= voces.length) { vozHistoria = null; alAcabar(); return; }
    const audio = new Audio("audio/" + voces[n] + ".mp3?v=" + VERSION_VIDEOS);
    n++;
    vozHistoria = audio;
    audio.onended = () => setTimeout(siguiente, 350);
    audio.onerror = siguiente;        // si falta una frase, se sigue
    audio.play().catch(siguiente);
  };
  siguiente();
}

// ---------- Fundido a negro entre escenas ----------
function fundido(negro) {
  document.getElementById("historia-fundido").classList.toggle("negro", negro);
}

// ---------- Botones ----------
document.getElementById("historia-saltar").addEventListener("click", () => {
  sonido("pop");
  terminarHistoria();
});

// 📖 en el mapa: verla otra vez
document.getElementById("btn-historia").addEventListener("click", () => {
  if (andando) return;                // mapa.js: mientras camina, no
  sonido("pop");
  verHistoria(() => abrirMapa(perfilActual));
});
