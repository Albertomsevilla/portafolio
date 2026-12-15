// =============================================================
//  BOCAS: el personaje mueve la boca mientras suena su voz
// =============================================================
// Cada postura tiene dos dibujos: el normal (susana_hola.png) y el de la
// "otra boca" (susana_hola_habla.png: abierta si la normal está cerrada,
// cerrada si la normal ya está abierta). Mientras suena la frase se cambia
// de uno a otro siguiendo BOCAS (js/bocas.js, hecho con herramientas/bocas.py).
// Si una postura no tiene dibujo _habla, simplemente no mueve la boca.

// Quién habla según la carpeta de la frase
const QUIEN_HABLA = {
  granja: "#granja-susana",
  raton: "#raton-personaje",
  noel: "#noel-personaje",
  halloween: "#hall-perico"
};

const dibujosHabla = {};     // ruta normal -> { listo, existe }
let bocaAnimacion = null;
let bocaImagen = null;

function imagenQueHabla(archivo) {
  const [carpeta, frase] = archivo.split("/");
  // si está la bienvenida a la vista, habla el presentador grande de delante
  const presentador = [...document.querySelectorAll('.capa-intro img.presentador[data-carpeta="' + carpeta + '"]')]
    .find(img => img.offsetParent !== null);
  if (presentador) return presentador;
  // Elsa dando ánimos en el mapa (mapa/...)
  if (carpeta === "mapa") {
    if (!document.getElementById("capa-premio-avatar").hidden) return document.getElementById("premio-elsa");
    const e = document.getElementById("mapa-elsa");
    return e && !e.hidden ? e : null;
  }
  // Paquito rabiando en el mapa (historia/paquito_pieza1-4)
  if (carpeta === "historia" && frase.startsWith("paquito")) {
    const p = document.getElementById("mapa-paquito");
    if (p && !p.hidden) return p;
  }
  // el final del Gran Cofre: Elsa (cofre/final_*) y Paquito en su burbuja
  const fin = document.getElementById("cofre-final");
  if (fin && !fin.hidden) {
    if (carpeta === "historia" && frase.startsWith("paquito")) return document.getElementById("final-paquito-img");
    if (carpeta === "cofre" && frase.startsWith("final_")) return document.getElementById("final-elsa");
  }
  // la fiesta de los guardianes (fiesta.js)
  if (carpeta === "fiesta") {
    if (frase === "paquito") return document.querySelector("#fiesta-paquito img");
    if (frase.startsWith("elsa")) return document.getElementById("fiesta-elsa");
    return document.querySelector('#fiesta-invitados img[data-habla="' + frase + '"]');
  }
  // en el Gran Cofre felicita cada personaje con su frase (cofre/susana, ...)
  if (carpeta === "cofre") return document.querySelector('#cofre-personajes img[data-habla="' + frase + '"]');
  const selector = QUIEN_HABLA[carpeta];
  return selector ? document.querySelector(selector) : null;
}

// Devuelve la ruta del dibujo _habla si existe y ya está cargado (si no, null)
function dibujoHabla(normal) {
  if (!dibujosHabla[normal]) {
    const ruta = normal.replace(/\.png$/, "_habla.png");
    const info = { ruta, listo: false };
    const img = new Image();
    img.onload = () => { info.listo = true; };
    img.src = ruta;
    dibujosHabla[normal] = info;
  }
  const info = dibujosHabla[normal];
  return info.listo ? info.ruta : null;
}

// Carga por adelantado los _habla de todas las posturas (así no tarda la 1.ª vez)
const POSTURAS = [
  "granja/susana_hola", "granja/susana_escucha", "granja/susana_contenta", "granja/susana_celebra",
  "raton/raton_hola", "raton/raton_bien", "raton/raton_consejo",
  "noel/noel_hola", "noel/noel_bien",
  "halloween/perico_hola", "halloween/perico_contento", "halloween/perico_triste",
  "halloween/perico_enfadado", "halloween/perico_asustado", "halloween/perico_sorprendido",
  "historia/elsa_hola", "historia/paquito_rabia", "historia/paquito_susto", "historia/paquito_bosteza",
  "historia/elsa_anima"
];
POSTURAS.forEach(p => dibujoHabla(new URL("img/" + p + ".png", location.href).href));

function normalDe(src) {
  return src.replace(/_habla\.png$/, ".png");
}

function moverBoca(archivo, audio) {
  pararBoca();
  const img = imagenQueHabla(archivo);
  const pauta = typeof BOCAS !== "undefined" ? BOCAS[archivo] : null;
  if (!img || !pauta) return;
  bocaImagen = img;

  const paso = () => {
    // el mundo puede cambiar la postura mientras habla: siempre se parte del src actual
    const normal = normalDe(img.src);
    const i = Math.floor(audio.currentTime / BOCAS_PASO);
    const otra = !audio.paused && pauta[i] === "1" ? dibujoHabla(normal) : null;
    const quiero = otra || normal;
    if (img.src !== quiero && !img.src.endsWith(quiero)) img.src = quiero;
    if (audio.ended) { pararBoca(); return; }
    bocaAnimacion = requestAnimationFrame(paso);
  };
  bocaAnimacion = requestAnimationFrame(paso);
}

function pararBoca() {
  cancelAnimationFrame(bocaAnimacion);
  bocaAnimacion = null;
  if (bocaImagen && /_habla\.png$/.test(bocaImagen.src)) bocaImagen.src = normalDe(bocaImagen.src);
  bocaImagen = null;
}
