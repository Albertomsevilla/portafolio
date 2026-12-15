// =============================================================
//  MUNDO 3 · NIVEL 2: el Árbol de Navidad (series de bolas)
// =============================================================
// En la plaza de la aldea hay un árbol sin terminar. En cada guirnalda
// hay una serie de bolas de colores (rojo, azul, rojo, azul...) y un
// hueco con «?». Abajo a la derecha hay 3 bolas: se toca la que va
// después. Papá Noel dice la serie en voz alta (y cada bola da un
// saltito al nombrarla). Son 4 guirnaldas, de más fácil a más difícil.
// Con todas, el árbol se enciende y se gana la medalla.
// Nunca se pierde: si te equivocas, Papá Noel repite la serie.

const COLORES_BOLA = {
  rojo:     { color: "#e53935", borde: "#8e1c1a", palabra: "ROJO" },
  azul:     { color: "#1e88e5", borde: "#0d3c78", palabra: "AZUL" },
  amarillo: { color: "#fdd835", borde: "#a68a00", palabra: "AMARILLO" },
  morado:   { color: "#8e24aa", borde: "#4a0f5c", palabra: "MORADO" }
};

// Cada guirnalda: el patrón (cada letra, un color) y cuántas bolas se ven antes del «?».
// y = altura en el dibujo del árbol; ancho = medio ancho de la guirnalda; r = radio de las bolas
const SERIES = [
  { patron: "AB",  vistas: 4, y: 150, ancho: 70,  r: 14 },   // A B A B ?
  { patron: "AAB", vistas: 5, y: 262, ancho: 88,  r: 15 },   // A A B A A ?
  { patron: "ABC", vistas: 5, y: 352, ancho: 92,  r: 16 },   // A B C A B ?
  { patron: "ABB", vistas: 6, y: 418, ancho: 138, r: 16 }    // A B B A B B ?
];

const FRASES_ACIERTO_ARBOL = [
  "¡Muy bien! ¡Esa es!",
  "¡Jo, jo, jo! ¡Perfecto!",
  "¡Genial! ¡Qué bien lo has pensado!"
];

// ---------- Empezar (lo llama iniciarNoel en el nivel 2) ----------
function iniciarArbol(alTerminar) {
  ponerMusica("noel");
  noel = { alTerminar, arbol: true, ronda: 0, bloqueado: true, series: SERIES.map(prepararSerie) };
  // fuera el taller; el árbol en la plaza de la aldea
  document.getElementById("noel-juguete").innerHTML = "";
  document.getElementById("noel-piezas").innerHTML = "";
  document.querySelector("#pantalla-noel .escena-fondo").src = "img/noel/fondo.jpg";
  document.getElementById("noel-arbol").hidden = false;
  document.getElementById("arbol-opciones").hidden = false;
  document.getElementById("arbol-opciones").innerHTML = "";
  pintarArbol();
  ponerNoel("hola");                                        // noel.js
  document.getElementById("noel-premio").hidden = true;
  mostrarPantalla("pantalla-noel");
  prepararMundo("pantalla-noel");                           // mundo.js: gris + avatar
  // la explicación, con 3 bolas de muestra
  document.getElementById("noel-intro-formas").innerHTML =
    ["rojo", "azul", "rojo"].map(c => dibujoBola(c)).join("") + '<span class="intro-signo">?</span>';
  const texto = document.getElementById("noel-intro-texto");
  texto.textContent = "Nivel 2: mira la serie de bolas y elige la que va después.";
  texto.hidden = modoDibujos();                             // granja.js
  document.getElementById("noel-intro").hidden = false;
  hablar("¡Jo, jo, jo! ¡Hola otra vez! Ayúdame a decorar el árbol de Navidad. Mira las bolas de cada guirnalda: " +
         "van en orden, como una serie. Elige la bola que va después. ¡Pulsa el botón para empezar!", "noel/arbol_hola");
}

// Elige los colores de una serie y calcula la bola que falta
function prepararSerie(s) {
  const colores = barajar(Object.keys(COLORES_BOLA));     // granja.js
  const letras = [...new Set(s.patron)];
  const color = {};
  letras.forEach((l, i) => { color[l] = colores[i]; });
  const bolas = [];
  for (let i = 0; i <= s.vistas; i++) bolas.push(color[s.patron[i % s.patron.length]]);
  const buena = bolas.pop();                               // la última es la del «?»
  const otras = barajar(Object.keys(COLORES_BOLA).filter(c => c !== buena)).slice(0, 2);
  return { ...s, bolas, buena, opciones: barajar([buena, ...otras]) };
}

// ---------- El dibujo del árbol (SVG) ----------
function dibujoBola(c, extra) {
  const b = COLORES_BOLA[c];
  return '<svg class="bola-svg ' + (extra || "") + '" viewBox="-20 -26 40 46">' +
    '<rect x="-5" y="-25" width="10" height="7" rx="2" fill="#ffca28" stroke="#8d6e00" stroke-width="2"/>' +
    '<circle r="17" fill="' + b.color + '" stroke="' + b.borde + '" stroke-width="3"/>' +
    '<circle cx="-6" cy="-6" r="5" fill="#fff" opacity=".55"/></svg>';
}

// Dónde va la bola i de una guirnalda (las guirnaldas cuelgan un poco por el centro)
function sitioBola(s, i) {
  const n = s.vistas + 1;
  const t = i / (n - 1);
  const x = 200 - s.ancho + t * 2 * s.ancho;
  const y = s.y + 12 * (1 - Math.pow(2 * t - 1, 2));
  return [x, y];
}

function pintarArbol() {
  let svg = '<svg viewBox="0 0 400 520" class="arbol-svg">' +
    // tronco y pisos del árbol (de abajo arriba)
    '<rect x="172" y="436" width="56" height="62" rx="6" fill="#795548" stroke="#4e342e" stroke-width="6"/>' +
    '<polygon points="200,220 372,448 28,448" fill="#2e7d32" stroke="#1b5e20" stroke-width="7" stroke-linejoin="round"/>' +
    '<polygon points="200,110 332,300 68,300" fill="#388e3c" stroke="#1b5e20" stroke-width="7" stroke-linejoin="round"/>' +
    '<polygon points="200,34 300,178 100,178" fill="#43a047" stroke="#1b5e20" stroke-width="7" stroke-linejoin="round"/>' +
    // la estrella de arriba (gris hasta que el árbol se enciende)
    '<path class="arbol-estrella" d="M200 4 L209 25 L232 26 L214 40 L220 62 L200 50 L180 62 L186 40 L168 26 L191 25 Z" ' +
    'stroke-width="4" stroke-linejoin="round"/>';
  noel.series.forEach((s, r) => {
    // la guirnalda dorada
    const puntos = [];
    for (let i = 0; i <= s.vistas; i++) puntos.push(sitioBola(s, i).join(","));
    svg += '<polyline class="guirnalda" points="' + puntos.join(" ") + '"/>';
    svg += '<g class="fila" data-fila="' + r + '">';
    s.bolas.forEach((c, i) => {
      const [x, y] = sitioBola(s, i);
      const b = COLORES_BOLA[c];
      svg += '<g class="bola" data-i="' + i + '" transform="translate(' + x + ' ' + y + ')"><g>' +
        '<rect x="-4" y="' + (-s.r - 6) + '" width="8" height="6" rx="2" fill="#ffca28" stroke="#8d6e00" stroke-width="1.5"/>' +
        '<circle r="' + s.r + '" fill="' + b.color + '" stroke="' + b.borde + '" stroke-width="2.5"/>' +
        '<circle cx="' + (-s.r * .35) + '" cy="' + (-s.r * .35) + '" r="' + (s.r * .3) + '" fill="#fff" opacity=".55"/></g></g>';
    });
    const [x, y] = sitioBola(s, s.vistas);
    svg += '<g class="hueco-bola" transform="translate(' + x + ' ' + y + ')">' +
      '<circle r="' + s.r + '" fill="rgba(255,255,255,.35)" stroke="#fff" stroke-width="2.5" stroke-dasharray="5 4"/>' +
      '<text y="' + (s.r * .38) + '" text-anchor="middle" font-size="' + (s.r * 1.2) + '" font-weight="800" fill="#fff">?</text></g>';
    svg += "</g>";
  });
  svg += "</svg>";
  const caja = document.getElementById("noel-arbol");
  caja.className = "arbol";
  caja.innerHTML = svg;
}

// ---------- Una guirnalda ----------
function empezarRonda() {
  const s = noel.series[noel.ronda];
  document.querySelectorAll("#noel-arbol .fila").forEach(f => {
    const r = +f.dataset.fila;
    f.classList.toggle("activa", r === noel.ronda);
    f.classList.toggle("pendiente", r > noel.ronda);
  });
  // las 3 bolas para elegir
  const caja = document.getElementById("arbol-opciones");
  caja.innerHTML = "";
  caja.classList.toggle("con-palabras", !modoDibujos());
  s.opciones.forEach(c => {
    const b = document.createElement("button");
    b.className = "opcion-bola";
    b.title = "Bola " + c;
    b.innerHTML = dibujoBola(c) + '<span class="bola-palabra">' + COLORES_BOLA[c].palabra + "</span>";
    b.addEventListener("click", () => elegirBola(c, b));
    caja.appendChild(b);
  });
  animar(caja, "entra");                                    // noel.js
  noel.bloqueado = false;
  decirSerie();
}

// Papá Noel dice los colores (cada bola da un saltito) y pregunta
function decirSerie() {
  const s = noel.series[noel.ronda];
  const ronda = noel.ronda;
  const bolas = document.querySelectorAll('#noel-arbol .fila[data-fila="' + ronda + '"] .bola');
  let i = 0;
  const siguiente = () => {
    if (!noel || noel.ronda !== ronda || !noel.arbol) return;
    if (i < s.bolas.length) {
      animar(bolas[i], "salta");
      const c = s.bolas[i++];
      hablar(c, "noel/color_" + c, () => setTimeout(siguiente, 80));
      return;
    }
    const hueco = document.querySelector('#noel-arbol .fila[data-fila="' + ronda + '"] .hueco-bola');
    animar(hueco, "salta");
    hablar("¿Qué bola va ahora?", "noel/arbol_pregunta");
  };
  siguiente();
}

function elegirBola(c, boton) {
  if (noel.bloqueado) return;
  const s = noel.series[noel.ronda];
  if (c === s.buena) {
    noel.bloqueado = true;
    sonido("si");
    // la bola sube a su sitio en el árbol
    const fila = document.querySelector('#noel-arbol .fila[data-fila="' + noel.ronda + '"]');
    const hueco = fila.querySelector(".hueco-bola");
    const b = COLORES_BOLA[c];
    hueco.innerHTML = '<g class="bola-puesta"><rect x="-4" y="' + (-s.r - 6) + '" width="8" height="6" rx="2" fill="#ffca28" stroke="#8d6e00" stroke-width="1.5"/>' +
      '<circle r="' + s.r + '" fill="' + b.color + '" stroke="' + b.borde + '" stroke-width="2.5"/>' +
      '<circle cx="' + (-s.r * .35) + '" cy="' + (-s.r * .35) + '" r="' + (s.r * .3) + '" fill="#fff" opacity=".55"/></g>';
    hueco.classList.add("lleno");
    fila.classList.add("hecha");
    boton.classList.add("usada");
    colorMundo("pantalla-noel", (noel.ronda + 1) / noel.series.length);   // mundo.js
    ponerNoel("bien");
    const n = noel.ronda % FRASES_ACIERTO_ARBOL.length;
    hablar(FRASES_ACIERTO_ARBOL[n], "noel/arbol_bien" + (n + 1), () => setTimeout(() => {
      noel.ronda++;
      if (noel.ronda >= noel.series.length) arbolEncendido();
      else { ponerNoel("hola"); empezarRonda(); }
    }, 500));
  } else {
    sonido("no");
    dudaAvatar("pantalla-noel");                            // mundo.js
    animar(boton, "no");
    noel.bloqueado = true;
    hablar("¡Uy, esa no! Escucha otra vez la serie.", "noel/arbol_fallo", () => {
      noel.bloqueado = false;
      decirSerie();
    });
  }
}

// ---------- ¡El árbol se enciende! ----------
function arbolEncendido() {
  document.getElementById("arbol-opciones").innerHTML = "";
  document.getElementById("noel-arbol").classList.add("encendido");
  sonido("si");
  setTimeout(() => sonido("si"), 300);
  ponerNoel("bien");
  hablar("¡Jo, jo, jo! ¡Qué árbol tan bonito! ¡Mira cómo brilla!", "noel/arbol_encendido",
         () => setTimeout(ganarNoel, 700));                // noel.js
}

// Al pulsar ▶ en la explicación (noel.js ya oculta la ventana)
document.getElementById("noel-empezar").addEventListener("click", () => {
  if (noel && noel.arbol) empezarRonda();
});
// Tocar el árbol: Papá Noel repite la serie
document.getElementById("noel-arbol").addEventListener("click", () => {
  if (noel && noel.arbol && !noel.bloqueado) decirSerie();
});
