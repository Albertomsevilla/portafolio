// =============================================================
//  MUNDO 3: la Aldea de Papá Noel — el Taller de Juguetes (formas)
// =============================================================
// Paquito el Aburrido ha roto los juguetes de Papá Noel. En la mesa del
// taller está el juguete en gris con los huecos de sus piezas; las piezas
// sueltas están alrededor. Se arrastra cada pieza a su hueco (o se toca la
// pieza y luego el hueco). Si no encaja, vuelve y Papá Noel da una pista.
// Con todas puestas el juguete cobra vida: el tren se va, la casita enciende
// la luz y el cohete despega. Son 3 juguetes, de más fácil a más difícil.
//
// Cada pieza es un recorte del dibujo del juguete (herramientas/piezas_taller.py),
// así encaja al milímetro. x, y, w, h = su caja en % del juguete.

const FORMAS = {
  circulo:    { nombre: "un círculo",    palabra: "CÍRCULO",    hueco: "redondo" },
  cuadrado:   { nombre: "un cuadrado",   palabra: "CUADRADO",   hueco: "cuadrado" },
  rectangulo: { nombre: "un rectángulo", palabra: "RECTÁNGULO", hueco: "rectangular" },
  triangulo:  { nombre: "un triángulo",  palabra: "TRIÁNGULO",  hueco: "triangular" }
};

// Dibujo de cada forma para la ventana de explicación (SVG de 100 x 100)
const DIBUJO_FORMA = {
  circulo:    '<circle cx="50" cy="50" r="44" fill="#e53935"/>',
  cuadrado:   '<rect x="8" y="8" width="84" height="84" rx="6" fill="#fdd835"/>',
  rectangulo: '<rect x="2" y="24" width="96" height="52" rx="6" fill="#1e88e5"/>',
  triangulo:  '<polygon points="50,6 95,90 5,90" fill="#43a047" stroke-linejoin="round"/>'
};

// alto = alto del juguete en la mesa (cqh). centro = dónde está su centro (cqh).
// En cada pieza: grupo = las piezas iguales (las ruedas) valen para cualquiera
// de sus huecos; mesa = dónde está suelta al empezar (centro, en cqh).
const JUGUETES = [
  { id: "tren", ancho: 694, alto: 609, piezas: {
      rueda1: { forma: "circulo",    grupo: "rueda", x: 7.06,  y: 70.61, w: 25.36, h: 28.74, mesa: [46, 61] },
      rueda2: { forma: "circulo",    grupo: "rueda", x: 37.61, y: 70.61, w: 25.22, h: 28.74, mesa: [127, 62] },
      rueda3: { forma: "circulo",    grupo: "rueda", x: 68.01, y: 70.61, w: 25.36, h: 28.74, mesa: [60, 57] },
      vagon:  { forma: "rectangulo",                 x: 6.34,  y: 35.14, w: 87.46, h: 31.69, mesa: [150, 56] } } },
  { id: "casita", ancho: 500, alto: 700, piezas: {
      tejado:  { forma: "triangulo",  x: 0.8,  y: 0.57,  w: 98.2, h: 32.43, mesa: [124, 52] },
      pared:   { forma: "cuadrado",   x: 3.2,  y: 32.43, w: 93.6, h: 67.14, mesa: [150, 56] },
      ventana: { forma: "circulo",    x: 37.6, y: 39.71, w: 24.8, h: 17.57, mesa: [48, 61] },
      puerta:  { forma: "rectangulo", x: 33.4, y: 66.0,  w: 33.4, h: 33.57, mesa: [62, 58] } } },
  { id: "cohete", ancho: 477, alto: 700, piezas: {
      cuerpo:  { forma: "rectangulo", x: 25.37, y: 27.86, w: 49.48, h: 71.86, mesa: [128, 54] },
      punta:   { forma: "triangulo",  x: 25.37, y: 0.29,  w: 49.27, h: 28.43, mesa: [146, 59] },
      ventana: { forma: "circulo",    x: 35.64, y: 36.43, w: 28.93, h: 19.71, mesa: [47, 61] },
      aleta1:  { forma: "triangulo",  x: 0.42,  y: 63.29, w: 26.0,  h: 32.0,  mesa: [160, 58] },
      aleta2:  { forma: "triangulo",  x: 73.58, y: 63.29, w: 26.0,  h: 32.0,  mesa: [61, 58] } } }
];
const ALTO_JUGUETE = 42;                  // cqh
const CENTRO_JUGUETE = [92, 42];          // cqh (sobre la mesa)
const ESCALA_SUELTA = 0.75;               // las piezas sueltas, algo más pequeñas (al encajar crecen)
const TOTAL_PIEZAS = JUGUETES.reduce((n, j) => n + Object.keys(j.piezas).length, 0);

let noel = null;     // estado de la partida en curso

// ---------- Empezar ----------
function iniciarNoel(alTerminar) {
  // la explicación empieza con el dibujo del juego: juguete (nivel 1) o árbol (nivel 2)
  document.querySelector("#noel-intro .intro-dibujo").firstChild.textContent = esNivel2() ? "🎄 ➜ " : "🧸 ➜ ";
  if (esNivel2()) { iniciarArbol(alTerminar); return; }    // arbol.js
  // nivel 1: el taller (por si antes se jugó al árbol)
  document.querySelector("#pantalla-noel .escena-fondo").src = "img/noel/taller.jpg";
  document.getElementById("noel-arbol").hidden = true;
  document.getElementById("arbol-opciones").hidden = true;
  const texto = document.getElementById("noel-intro-texto");
  if (!texto.dataset.normal) texto.dataset.normal = texto.textContent;
  texto.textContent = texto.dataset.normal;
  ponerMusica("noel");
  noel = { alTerminar, juguete: 0, puestas: 0, total: 0, elegida: null, bloqueado: true };
  ponerNoel("hola");
  document.getElementById("noel-premio").hidden = true;
  montarJuguete(0);
  mostrarPantalla("pantalla-noel");
  prepararMundo("pantalla-noel");                           // mundo.js: gris + avatar
  // primero se explica; se juega al pulsar ▶
  document.getElementById("noel-intro-formas").innerHTML = Object.keys(DIBUJO_FORMA)
    .map(f => '<svg viewBox="0 0 100 100">' + DIBUJO_FORMA[f] + "</svg>").join("");
  document.getElementById("noel-intro-texto").hidden = modoDibujos();   // modoDibujos() está en granja.js
  document.getElementById("noel-intro").hidden = false;
  hablar("¡Jo, jo, jo! ¡Ay, ay, ay! Paquito el Aburrido ha roto mis juguetes. ¿Me ayudas a arreglarlos? " +
         "Pon cada pieza en el hueco de su forma. ¡Pulsa el botón para empezar!", "noel/taller_hola");
}

document.getElementById("noel-empezar").addEventListener("click", () => {
  sonido("pop");
  callar();
  document.getElementById("noel-intro").hidden = true;
  noel.bloqueado = false;
});

// ---------- Poner un juguete roto en la mesa ----------
function montarJuguete(n) {
  const j = JUGUETES[n];
  const anchoCqh = ALTO_JUGUETE * j.ancho / j.alto;
  const caja = document.getElementById("noel-juguete");
  caja.className = "taller-juguete";
  caja.style.width = anchoCqh + "cqh";
  caja.style.height = ALTO_JUGUETE + "cqh";
  caja.style.left = (CENTRO_JUGUETE[0] - anchoCqh / 2) + "cqh";
  caja.style.top = (CENTRO_JUGUETE[1] - ALTO_JUGUETE / 2) + "cqh";
  // el juguete en gris, los huecos (de grande a pequeño, para que los pequeños queden encima)
  caja.innerHTML = '<img class="fantasma" src="img/noel/juguetes/' + j.id + '.png" alt="" draggable="false">' +
                   '<img class="completo" src="img/noel/juguetes/' + j.id + '.png" alt="" draggable="false">';
  Object.entries(j.piezas)
    .sort((a, b) => b[1].w * b[1].h - a[1].w * a[1].h)
    .forEach(([nombre, p]) => {
      const hueco = document.createElement("div");
      hueco.className = "hueco-taller";
      hueco.dataset.pieza = nombre;
      colocarEnJuguete(hueco, p);
      hueco.innerHTML = '<img class="silueta" src="' + imagenPieza(j, nombre) + '" alt="" draggable="false">';
      caja.appendChild(hueco);
    });
  // las piezas sueltas por la mesa
  const mesa = document.getElementById("noel-piezas");
  mesa.innerHTML = "";
  mesa.classList.toggle("con-palabras", !modoDibujos());
  Object.entries(j.piezas).forEach(([nombre, p]) => {
    const pieza = document.createElement("div");
    pieza.className = "pieza-taller";
    pieza.dataset.pieza = nombre;
    const w = p.w / 100 * anchoCqh * ESCALA_SUELTA, h = p.h / 100 * ALTO_JUGUETE * ESCALA_SUELTA;
    pieza.style.width = w + "cqh";
    pieza.style.height = h + "cqh";
    pieza.style.left = (p.mesa[0] - w / 2) + "cqh";
    pieza.style.top = (p.mesa[1] - h / 2) + "cqh";
    pieza.style.rotate = (Math.random() * 16 - 8).toFixed(1) + "deg";    // un poco tiradas
    pieza.innerHTML = '<img src="' + imagenPieza(j, nombre) + '" alt="" draggable="false">' +
                      '<span class="pieza-palabra">' + FORMAS[p.forma].palabra + "</span>";
    prepararArrastre(pieza);
    mesa.appendChild(pieza);
  });
  noel.puestas = 0;
}

function imagenPieza(j, nombre) {
  return "img/noel/taller/" + j.id + "_" + nombre + ".png";
}

function colocarEnJuguete(el, p) {
  el.style.left = p.x + "%";
  el.style.top = p.y + "%";
  el.style.width = p.w + "%";
  el.style.height = p.h + "%";
}

function datosPieza(nombre) {
  return JUGUETES[noel.juguete].piezas[nombre];
}

// ---------- Arrastrar con el dedo o el ratón (sirve igual en tablet) ----------
// Si casi no se mueve, cuenta como "tocar": la pieza queda elegida y luego se toca el hueco.
function prepararArrastre(pieza) {
  let inicio = null;

  pieza.addEventListener("pointerdown", e => {
    if (noel.bloqueado || pieza.classList.contains("puesta")) return;
    e.preventDefault();
    pieza.setPointerCapture(e.pointerId);
    inicio = { x: e.clientX, y: e.clientY };
    pieza.classList.add("cogida");
    sonido("pop");
    const forma = datosPieza(pieza.dataset.pieza).forma;
    hablar(FORMAS[forma].nombre, "noel/forma_" + forma);
  });

  pieza.addEventListener("pointermove", e => {
    if (!inicio) return;
    pieza.style.transform = "translate(" + (e.clientX - inicio.x) + "px, " + (e.clientY - inicio.y) + "px) scale(1.08)";
  });

  const soltar = e => {
    if (!inicio) return;
    const movido = Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y);
    inicio = null;
    pieza.classList.remove("cogida");
    if (movido < 12) {                    // ha sido un toque: elegir la pieza
      pieza.style.transform = "";
      elegirPieza(pieza);
      return;
    }
    const hueco = huecoEn(e.clientX, e.clientY, pieza);
    if (hueco) intentar(pieza, hueco);
    else pieza.style.transform = "";
  };
  pieza.addEventListener("pointerup", soltar);
  pieza.addEventListener("pointercancel", soltar);
}

// ¿Qué hueco hay debajo del dedo? Con margen para peques. Si hay varios
// (la ventana está dentro de la pared), primero uno libre donde encaje la pieza,
// si no, el más pequeño.
function huecoEn(x, y, pieza) {
  const debajo = [...document.querySelectorAll("#noel-juguete .hueco-taller:not(.lleno)")].filter(h => {
    const r = h.getBoundingClientRect();
    const m = Math.min(r.width, r.height) * 0.25;
    return x > r.left - m && x < r.right + m && y > r.top - m && y < r.bottom + m;
  });
  if (!debajo.length) return null;
  return (pieza && debajo.find(h => encaja(pieza, h))) ||
         debajo.sort((a, b) => area(a) - area(b))[0];
}
const area = el => { const r = el.getBoundingClientRect(); return r.width * r.height; };

function encaja(pieza, hueco) {
  const a = datosPieza(pieza.dataset.pieza), b = datosPieza(hueco.dataset.pieza);
  return pieza.dataset.pieza === hueco.dataset.pieza || (!!a.grupo && a.grupo === b.grupo);
}

function elegirPieza(pieza) {
  document.querySelectorAll(".pieza-taller.elegida").forEach(p => p.classList.remove("elegida"));
  noel.elegida = pieza;
  pieza.classList.add("elegida");
}

// tocar el juguete: con una pieza elegida, se intenta en el hueco tocado
document.getElementById("noel-juguete").addEventListener("click", e => {
  if (noel.bloqueado) return;
  if (!noel.elegida) {
    // sin pieza elegida: el hueco dice su forma (también enseña)
    const hueco = huecoEn(e.clientX, e.clientY, null);
    if (!hueco) return;
    sonido("pop");
    animar(hueco, "brilla");
    const forma = datosPieza(hueco.dataset.pieza).forma;
    hablar(FORMAS[forma].nombre, "noel/forma_" + forma);
    return;
  }
  const hueco = huecoEn(e.clientX, e.clientY, noel.elegida);
  if (hueco) intentar(noel.elegida, hueco);
});

// ---------- Poner una pieza en un hueco ----------
function intentar(pieza, hueco) {
  pieza.classList.remove("elegida");
  noel.elegida = null;
  const p = datosPieza(pieza.dataset.pieza);

  if (!encaja(pieza, hueco)) {
    // no encaja: vuelve a su sitio y su hueco bueno brilla
    sonido("no");
    dudaAvatar("pantalla-noel");
    animar(pieza, "no");
    pieza.style.transform = "";
    const bueno = [...document.querySelectorAll("#noel-juguete .hueco-taller:not(.lleno)")].find(h => encaja(pieza, h));
    if (bueno) animar(bueno, "brilla");
    if (datosPieza(hueco.dataset.pieza).forma === p.forma) {
      hablar("¡Casi! Es esa forma, pero va en el otro lado.", "noel/taller_casi");
    } else {
      hablar("¡Uy! Ahí no encaja. Esa pieza es " + FORMAS[p.forma].nombre +
             ": busca un hueco " + FORMAS[p.forma].hueco + ".", "noel/taller_pista_" + p.forma);
    }
    return;
  }

  // ¡encaja! La pieza va volando a su hueco y se queda en el juguete
  const r = pieza.getBoundingClientRect();
  const a = hueco.getBoundingClientRect();
  const actual = new DOMMatrix(getComputedStyle(pieza).transform);
  const dx = actual.m41 + (a.left + a.width / 2) - (r.left + r.width / 2);
  const dy = actual.m42 + (a.top + a.height / 2) - (r.top + r.height / 2);
  pieza.classList.add("puesta");
  pieza.style.rotate = "0deg";
  pieza.style.transform = "translate(" + dx + "px, " + dy + "px) scale(" + (1 / ESCALA_SUELTA) + ")";
  hueco.classList.add("lleno");
  setTimeout(() => {
    // en el hueco se ve la pieza de ESE hueco (las ruedas son todas iguales)
    const img = document.createElement("img");
    img.className = "puesto";
    img.src = imagenPieza(JUGUETES[noel.juguete], hueco.dataset.pieza);
    img.alt = "";
    hueco.appendChild(img);
    pieza.remove();
  }, 380);
  sonido("si");
  ponerNoel("bien");
  noel.puestas++;
  noel.total++;
  colorMundo("pantalla-noel", noel.total / TOTAL_PIEZAS);

  const quedan = Object.keys(JUGUETES[noel.juguete].piezas).length - noel.puestas;
  if (quedan === 0) {
    noel.bloqueado = true;
    setTimeout(jugueteVivo, 700);
  } else {
    hablar("¡Muy bien! ¡" + primeraMayuscula(FORMAS[p.forma].nombre.replace(/^un /, "el ")) + " encaja!",
           "noel/taller_bien_" + p.forma);                // primeraMayuscula() está en cofre.js
    setTimeout(() => { if (!noel.bloqueado) ponerNoel("hola"); }, 2500);
  }
}

// ---------- El juguete arreglado cobra vida ----------
const VIDA_JUGUETE = {
  tren:   { frase: "¡Jo, jo, jo! ¡El tren ya funciona! ¡Chu, chu!",            dura: 3200 },
  casita: { frase: "¡Qué casita tan bonita! ¡Mira, se enciende la luz!",       dura: 3200 },
  cohete: { frase: "¡El cohete está listo! Tres, dos, uno... ¡despega!",       dura: 3600 }
};

function jugueteVivo() {
  const j = JUGUETES[noel.juguete];
  const caja = document.getElementById("noel-juguete");
  caja.classList.add("arreglado");                 // el dibujo entero, a color, con destello
  sonido("si");
  setTimeout(() => sonido("si"), 300);
  ponerNoel("bien");
  hablar(VIDA_JUGUETE[j.id].frase, "noel/juguete_" + j.id);
  setTimeout(() => {
    caja.classList.add("vive-" + j.id);           // se va, se ilumina o despega (ver el CSS)
    setTimeout(siguienteJuguete, VIDA_JUGUETE[j.id].dura);
  }, 900);
}

function siguienteJuguete() {
  noel.juguete++;
  if (noel.juguete === JUGUETES.length) {
    ganarNoel();
    return;
  }
  montarJuguete(noel.juguete);
  animar(document.getElementById("noel-juguete"), "entra");
  ponerNoel("hola");
  noel.bloqueado = false;
  hablar("¡Ahora este! ¿Me ayudas?", "noel/taller_otro");
}

function animar(el, clase) {
  el.classList.remove(clase);
  void el.offsetWidth;   // reinicia la animación
  el.classList.add(clase);
}

// Papá Noel cambia de postura: "hola" o "bien"
function ponerNoel(postura) {
  const img = document.getElementById("noel-personaje");
  img.src = "img/noel/noel_" + postura + ".png";
  animar(img, "salto");
}

// ---------- Premio ----------
function ganarNoel() {
  document.getElementById("noel-juguete").innerHTML = "";    // que el último juguete no tape la estrella
  ponerNoel("bien");
  imagenPremio("noel-premio");                              // mundo.js: pieza o medalla
  document.getElementById("noel-premio").hidden = false;
  sonido("si");
  setTimeout(() => sonido("si"), 350);
  if (esNivel2()) {
    hablar("¡Jo, jo, jo! ¡Bravo! ¡Has decorado el árbol de Navidad! Toma: ¡la medalla de la aldea de Papá Noel!", "noel/medalla");
    return;
  }
  hablar("¡Jo, jo, jo! ¡Bravo! ¡Has arreglado todos mis juguetes! Toma, tu pieza mágica: ¡la estrella dorada!", "noel/taller_premio");
}

document.getElementById("noel-volver-premio").addEventListener("click", () => {
  sonido("pop");
  noel.alTerminar(true);
});
document.getElementById("noel-salir").addEventListener("click", () => {
  sonido("no");
  callar();
  noel.alTerminar(false);
});
