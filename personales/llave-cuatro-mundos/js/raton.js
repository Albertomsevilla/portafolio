// =============================================================
//  MUNDO 2: el Ratoncito Pérez (juego de las parejas)
// =============================================================
// 12 cartas boca abajo (6 parejas de cosas buenas para los dientes).
// Se levantan de dos en dos: si son iguales se quedan y el Ratoncito
// da un consejo; si no, se vuelven a tapar. Nunca se pierde.
// Al encontrar todas las parejas se gana el diente brillante.

const CARTAS = [
  { id: "cepillo",   palabra: "CEPILLO",   nombre: "el cepillo de dientes",
    consejo: "¡El cepillo de dientes! Nos cepillamos los dientes por la mañana y por la noche." },
  { id: "pasta",     palabra: "PASTA",     nombre: "la pasta de dientes",
    consejo: "¡La pasta de dientes! Con un poquito, como un guisante, es suficiente." },
  { id: "agua",      palabra: "AGUA",      nombre: "el vaso de agua",
    consejo: "¡El vaso de agua! Beber agua es mucho mejor que los refrescos." },
  { id: "reloj",     palabra: "RELOJ",     nombre: "el reloj de arena",
    consejo: "¡El reloj de arena! Nos cepillamos los dientes durante dos minutos." },
  { id: "manzana",   palabra: "MANZANA",   nombre: "la manzana",
    consejo: "¡La manzana! Es sana y ayuda a limpiar los dientes." },
  { id: "zanahoria", palabra: "ZANAHORIA", nombre: "la zanahoria",
    consejo: "¡La zanahoria! Masticarla pone los dientes fuertes." },
  { id: "queso",     palabra: "QUESO",     nombre: "el queso",
    consejo: "¡El queso! Ayuda a tener los dientes fuertes." },
  { id: "leche",     palabra: "LECHE",     nombre: "la leche",
    consejo: "¡La leche! Tiene calcio, que hace los dientes fuertes." }
];

const PAREJAS = 6;          // 12 cartas en una rejilla de 4 x 3
const PAREJAS_NIVEL2 = 8;   // nivel 2: las 16 cartas, en una rejilla de 4 x 4

let raton = null;    // estado de la partida en curso

// ---------- Empezar ----------
function iniciarRaton(alTerminar) {
  ponerMusica("raton");
  const parejas = esNivel2() ? PAREJAS_NIVEL2 : PAREJAS;       // mundo.js
  const elegidas = barajar([...CARTAS]).slice(0, parejas);    // barajar() está en granja.js
  raton = {
    alTerminar,
    parejas,
    elegidas,
    levantadas: [],      // las cartas boca arriba que aún no son pareja (0, 1 o 2)
    encontradas: 0,
    bloqueado: false
  };
  pintarTablero(barajar([...elegidas, ...elegidas]));
  pintarHuecos();
  ponerRaton("hola");
  document.getElementById("raton-premio").hidden = true;
  mostrarPantalla("pantalla-raton");
  prepararMundo("pantalla-raton");                          // mundo.js: gris + avatar
  // el Ratoncito sale grande y explica el juego; se empieza con ▶
  const intro = document.getElementById("raton-intro-texto");
  intro.textContent = esNivel2() ? "Nivel 2: ¡ahora hay muchas más cartas! Busca las parejas iguales."
                                 : "Da la vuelta a las cartas y busca las parejas iguales.";
  intro.hidden = modoDibujos();   // modoDibujos() está en granja.js
  document.getElementById("raton-intro").hidden = false;
  if (esNivel2()) hablar("¡Hola otra vez! Ahora es más difícil: ¡hay muchas más cartas! Busca todas las parejas iguales.", "raton/hola2");
  else hablar("¡Hola! Soy el Ratoncito Pérez. Busca las parejas de cartas iguales.", "raton/hola");
}

document.getElementById("raton-empezar").addEventListener("click", () => {
  sonido("si");
  callar();
  document.getElementById("raton-intro").hidden = true;
});

// ---------- El tablero ----------
function pintarTablero(mazo) {
  const tablero = document.getElementById("raton-tablero");
  tablero.innerHTML = "";
  tablero.classList.toggle("con-palabras", !modoDibujos());   // modoDibujos() está en granja.js
  tablero.classList.toggle("nivel2", raton.parejas > PAREJAS);

  mazo.forEach(carta => {
    const b = document.createElement("button");
    b.className = "carta";
    b.title = "Dar la vuelta";
    b.innerHTML =
      '<div class="carta-giro">' +
        '<div class="carta-cara carta-dorso"><img src="img/raton/cartas/dorso.png" alt="" draggable="false"></div>' +
        '<div class="carta-cara carta-frente">' +
          '<img src="img/raton/cartas/' + carta.id + '.png" alt="' + carta.nombre + '" draggable="false">' +
          '<span class="carta-palabra">' + carta.palabra + '</span>' +
        '</div>' +
      '</div>';
    b.addEventListener("click", () => tocarCarta(carta, b));
    tablero.appendChild(b);
  });
}

// Los huecos de la derecha, uno por pareja: se van llenando
function pintarHuecos() {
  const caja = document.getElementById("raton-huecos");
  caja.innerHTML = "";
  caja.classList.toggle("nivel2", raton.parejas > PAREJAS);
  for (let i = 0; i < raton.parejas; i++) {
    const h = document.createElement("div");
    h.className = "hueco";
    caja.appendChild(h);
  }
}

// ---------- Levantar una carta ----------
function tocarCarta(carta, boton) {
  if (raton.bloqueado) return;
  if (boton.classList.contains("boca-arriba")) return;   // ya está levantada

  sonido("pop");
  boton.classList.add("boca-arriba");
  raton.levantadas.push({ carta, boton });

  if (raton.levantadas.length === 1) {
    hablar(carta.nombre, "raton/nombre_" + carta.id);
    return;
  }

  // ya hay dos levantadas
  const [a, b] = raton.levantadas;
  raton.levantadas = [];
  raton.bloqueado = true;

  if (a.carta === b.carta) {
    // ¡pareja!
    setTimeout(() => {
      sonido("si");
      a.boton.classList.add("pareja");
      b.boton.classList.add("pareja");
      raton.encontradas++;
      colorMundo("pantalla-raton", raton.encontradas / raton.parejas);
      llenarHueco(carta);
      ponerRaton("consejo");
      if (raton.encontradas === raton.parejas) {
        // la última pareja: el premio sale cuando acaba el consejo, no antes
        hablar(carta.consejo, "raton/consejo_" + carta.id, () => setTimeout(ganarRaton, 600));
      } else {
        hablar(carta.consejo, "raton/consejo_" + carta.id);
        raton.bloqueado = false;
      }
    }, 450);
  } else {
    // no son iguales: se ven un momento y se vuelven a tapar
    dudaAvatar("pantalla-raton");
    hablar(carta.nombre, "raton/nombre_" + carta.id);
    setTimeout(() => {
      a.boton.classList.remove("boca-arriba");
      b.boton.classList.remove("boca-arriba");
      raton.bloqueado = false;
    }, 1600);
  }
}

function llenarHueco(carta) {
  const hueco = document.querySelectorAll("#raton-huecos .hueco")[raton.encontradas - 1];
  hueco.innerHTML = '<img src="img/raton/cartas/' + carta.id + '.png" alt="" draggable="false">';
  hueco.classList.add("lleno");
}

// El Ratoncito cambia de postura: "hola", "consejo" o "bien"
function ponerRaton(postura) {
  const img = document.getElementById("raton-personaje");
  img.src = "img/raton/raton_" + postura + ".png";
  img.classList.remove("salto");
  void img.offsetWidth;   // reinicia la animación
  img.classList.add("salto");
}

// ---------- Premio ----------
function ganarRaton() {
  ponerRaton("bien");
  imagenPremio("raton-premio");                             // mundo.js: pieza o medalla
  document.getElementById("raton-premio").hidden = false;
  sonido("si");
  setTimeout(() => sonido("si"), 350);
  if (esNivel2()) hablar("¡Bravo! ¡Has conseguido la medalla del Ratoncito Pérez!", "raton/medalla");
  else hablar("¡Bravo! ¡Has conseguido el diente brillante!", "raton/premio");
}

document.getElementById("raton-volver-premio").addEventListener("click", () => {
  sonido("pop");
  raton.alTerminar(true);
});
document.getElementById("raton-salir").addEventListener("click", () => {
  sonido("no");
  callar();
  raton.alTerminar(false);
});
