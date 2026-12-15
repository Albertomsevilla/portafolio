// =============================================================
//  MUNDO 4: el Bosque de Halloween (las emociones)
// =============================================================
// Perico el fantasmico cuenta lo que le ha pasado y pone su cara.
// Abajo hay 5 calabazas, una por emoción: hay que tocar la que se
// siente igual que Perico. Si se acierta, la calabaza se enciende y
// Perico da un consejo; si no, la calabaza dice cómo está y la buena
// da un saltito. 4 rondas. Nunca se pierde.

const EMOCIONES = {
  contento: {
    palabra: "CONTENTO", calabaza: "contenta",
    situacion: "¡Hoy es mi cumpleaños y me han hecho una tarta! Estoy contento.",
    consejo: "¡Sí! Estoy contento. Cuando estamos contentos, sonreímos y lo compartimos con los demás."
  },
  triste: {
    palabra: "TRISTE", calabaza: "triste",
    situacion: "Se me ha escapado mi globo y se ha ido volando… Estoy triste.",
    consejo: "¡Sí! Estoy triste. Cuando estamos tristes, un abrazo nos ayuda mucho."
  },
  enfadado: {
    palabra: "ENFADADO", calabaza: "enfadada",
    situacion: "¡Me han quitado mi juguete sin pedírmelo! Estoy enfadado.",
    consejo: "¡Sí! Estoy enfadado. Cuando estamos enfadados, respiramos hondo y contamos: uno, dos y tres."
  },
  asustado: {
    palabra: "ASUSTADO", calabaza: "asustada",
    situacion: "¡Uy! He oído un trueno muy fuerte… Estoy asustado.",
    consejo: "¡Sí! Estoy asustado. Cuando tenemos miedo, buscamos a alguien que nos quiera."
  },
  sorprendido: {
    palabra: "SORPRENDIDO", calabaza: "sorprendida",
    situacion: "¡Anda! ¡Una caja con un lazo enorme! Estoy sorprendido.",
    consejo: "¡Sí! Estoy sorprendido. ¡Qué emoción descubrir cosas nuevas!"
  }
};

const RONDAS_HALLOWEEN = 4;

// Nivel 2: Perico NO pone la cara ni dice cómo se siente; hay que
// adivinarlo solo por lo que le ha pasado. Son las 5 emociones.
const SITUACIONES_NIVEL2 = {
  contento:    "¡Mi abuela ha venido a verme y vamos a jugar juntos toda la tarde!",
  triste:      "Mi mejor amigo se ha ido a vivir muy lejos y ya no podemos jugar juntos…",
  enfadado:    "¡Alguien ha pisado mi castillo de arena y lo ha roto todo!",
  asustado:    "Se ha ido la luz, está todo muy oscuro… ¡y he oído un ruido muy raro!",
  sorprendido: "¡Hala! He abierto la puerta… ¡y estaban todos mis amigos gritando «sorpresa»!"
};
const RONDAS_NIVEL2 = 5;

let hall = null;     // estado de la partida en curso

// ---------- Empezar ----------
function iniciarHalloween(alTerminar) {
  ponerMusica("halloween");
  hall = {
    alTerminar,
    rondas: esNivel2() ? RONDAS_NIVEL2 : RONDAS_HALLOWEEN,                       // mundo.js
    pendientes: barajar(Object.keys(EMOCIONES)),                                // barajar() está en granja.js
    aciertos: 0,
    actual: null,
    bloqueado: true
  };
  ponerPerico("hola");
  document.getElementById("hall-bocadillo").hidden = true;
  pintarCalabazas();
  pintarEstrellasHalloween();
  document.getElementById("hall-premio").hidden = true;
  mostrarPantalla("pantalla-halloween");
  prepararMundo("pantalla-halloween");                      // mundo.js: gris + avatar
  // primero se explica; se juega al pulsar ▶
  const intro = document.getElementById("hall-intro-texto");
  if (!intro.dataset.normal) intro.dataset.normal = intro.textContent;      // el texto del nivel 1 (index.html)
  intro.textContent = esNivel2() ? "Nivel 2: Perico no pone cara. Escucha lo que le pasa y toca la calabaza que se siente igual."
                                 : intro.dataset.normal;
  intro.hidden = modoDibujos();       // modoDibujos() está en granja.js
  document.getElementById("hall-intro").hidden = false;
  if (esNivel2()) {
    hablar("¡Hola otra vez! Ahora es más difícil: no te voy a enseñar mi cara. Escucha lo que me pasa y toca la calabaza que se siente igual que yo. ¡Pulsa el botón para empezar!",
           "halloween/hola2");
    return;
  }
  hablar("¡Hola! Soy Perico el fantasmico. Hoy me pasan muchas cosas. Mira mi cara, escucha lo que te cuento y toca la calabaza que se siente igual que yo. ¡Pulsa el botón para empezar!",
         "halloween/hola");
}

document.getElementById("hall-empezar").addEventListener("click", () => {
  sonido("pop");
  document.getElementById("hall-intro").hidden = true;
  siguienteEmocion();
});

// ---------- Las calabazas ----------
function pintarCalabazas() {
  const caja = document.getElementById("hall-calabazas");
  caja.innerHTML = "";
  barajar(Object.keys(EMOCIONES)).forEach((emo, i) => {
    const b = document.createElement("button");
    b.className = "calabaza";
    b.dataset.emocion = emo;
    b.style.left = (30 + i * 29.7) + "cqh";
    b.title = "Calabaza " + EMOCIONES[emo].calabaza;
    b.innerHTML = '<img src="img/halloween/calabaza_' + emo + '.png" alt="" draggable="false">';
    b.addEventListener("click", () => tocarCalabaza(b));
    caja.appendChild(b);
  });
}

// ---------- Una ronda ----------
function siguienteEmocion() {
  const emo = hall.pendientes[hall.aciertos];
  hall.actual = emo;
  hall.bloqueado = false;
  ponerPerico(esNivel2() ? "hola" : emo);              // en el nivel 2, sin pista en la cara
  pintarBocadillo(emo);
  contarSituacion();
}

function contarSituacion() {
  if (esNivel2()) hablar(SITUACIONES_NIVEL2[hall.actual], "halloween/situacion2_" + hall.actual);
  else hablar(EMOCIONES[hall.actual].situacion, "halloween/situacion_" + hall.actual);
}

// En modo letras, lo que dice Perico va en un bocadillo con la emoción resaltada
function pintarBocadillo(emo) {
  const b = document.getElementById("hall-bocadillo");
  b.hidden = modoDibujos();
  const e = EMOCIONES[emo];
  if (esNivel2()) { b.textContent = SITUACIONES_NIVEL2[emo]; return; }
  b.innerHTML = e.situacion.replace(/Estoy \w+\.$/, "Estoy <strong>" + e.palabra + "</strong>.");
}

function tocarCalabaza(boton) {
  if (hall.bloqueado || !hall.actual) return;
  const emo = boton.dataset.emocion;

  if (emo === hall.actual) {
    // ¡acierto! la calabaza se enciende y Perico da un consejo
    hall.bloqueado = true;
    hall.aciertos++;
    sonido("si");
    boton.classList.add("encendida");
    if (esNivel2()) ponerPerico(emo);                  // ahora sí, Perico pone su cara
    animar(boton, "salto");                       // animar() está en noel.js
    pintarEstrellasHalloween(true);
    colorMundo("pantalla-halloween", hall.aciertos / hall.rondas);
    hablar(EMOCIONES[emo].consejo, "halloween/consejo_" + emo, () => {
      setTimeout(() => {
        if (hall.aciertos >= hall.rondas) ganarHalloween();
        else siguienteEmocion();
      }, 600);
    });
  } else {
    // fallo: la calabaza dice cómo está y la buena da un saltito
    sonido("no");
    dudaAvatar("pantalla-halloween");
    animar(boton, "no");
    const buena = document.querySelector('#hall-calabazas .calabaza[data-emocion="' + hall.actual + '"]');
    hablar("Esa calabaza está " + EMOCIONES[emo].calabaza + ".", "halloween/calabaza_" + emo, () => {
      animar(buena, "salto");
      hablar("¡Busca la calabaza " + EMOCIONES[hall.actual].calabaza + "!", "halloween/busca_" + hall.actual);
    });
  }
}

// Perico cambia de cara: "hola" o una emoción
function ponerPerico(cara) {
  const img = document.getElementById("hall-perico");
  img.src = "img/halloween/perico_" + cara + ".png";
  animar(img, "aparece");
}

// ---------- Estrellas (rondas acertadas) ----------
function pintarEstrellasHalloween(animarUltima) {
  const caja = document.getElementById("hall-estrellas");
  caja.innerHTML = "";
  for (let i = 0; i < hall.rondas; i++) {
    const e = document.createElement("span");
    e.className = "estrella" + (i < hall.aciertos ? " llena" : "");
    if (animarUltima && i === hall.aciertos - 1) e.classList.add("salto");
    e.textContent = "★";
    caja.appendChild(e);
  }
}

// ---------- Premio ----------
function ganarHalloween() {
  ponerPerico("contento");
  document.getElementById("hall-bocadillo").hidden = true;
  imagenPremio("hall-premio");                              // mundo.js: pieza o medalla
  document.getElementById("hall-premio").hidden = false;
  sonido("si");
  setTimeout(() => sonido("si"), 350);
  if (esNivel2()) hablar("¡Bravo! ¡Has conseguido la medalla del bosque de Halloween!", "halloween/medalla");
  else hablar("¡Bravo! ¡Has conseguido la calabaza dorada!", "halloween/premio");
}

document.getElementById("hall-volver-premio").addEventListener("click", () => {
  sonido("pop");
  hall.alTerminar(true);
});
document.getElementById("hall-salir").addEventListener("click", () => {
  sonido("no");
  callar();
  hall.alTerminar(false);
});
document.getElementById("hall-leer").addEventListener("click", () => {
  if (hall.bloqueado || !hall.actual) return;
  sonido("pop");
  contarSituacion();
});
