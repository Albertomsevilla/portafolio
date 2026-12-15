// =============================================================
//  MUNDO 1 · LA GRANJA: adivinanzas de animales
// =============================================================
// Se adivina el animal (por los dibujos o por el verso) y se toca
// en el prado. Con 3 aciertos se gana la herradura dorada.
// Nunca se pierde: si te equivocas, el animal te dice quién es y
// recibes una pista más.

const ANIMALES = [
  { id: "vaca",    nombre: "la vaca",    sonido: "¡Muuuu!",
    pistas: ["leche", "hierba", "cencerro"],
    verso: ["Doy leche blanquita,", "como hierba en el prado", "y llevo un cencerro", "al cuello colgado.", "¿Quién soy?"] },
  { id: "cerdo",   nombre: "el cerdito", sonido: "¡Oinc, oinc!",
    pistas: ["barro", "colita", "bellotas"],
    verso: ["Me encanta el barro,", "soy rosa y regordete,", "y tengo la colita", "rizada como un rulete.", "¿Quién soy?"] },
  { id: "oveja",   nombre: "la oveja",   sonido: "¡Beeee!",
    pistas: ["ovillo", "jersey", "cayado"],
    verso: ["Mi abrigo es de lana,", "blandito y rizado;", "con él te hacen jerséis", "y me cuida el pastor con su cayado.", "¿Quién soy?"] },
  { id: "gallina", nombre: "la gallina", sonido: "¡Cocorocó!",
    pistas: ["huevo", "nido", "maiz"],
    verso: ["Pongo huevos en mi nido,", "picoteo el maíz del suelo", "y tengo plumas y cresta", "aunque no subo al cielo.", "¿Quién soy?"] },
  { id: "caballo", nombre: "el caballo", sonido: "¡Hiiiiii!",
    pistas: ["silla", "heno", "manzana"],
    verso: ["Tengo crin y cola larga,", "me encantan las manzanas;", "si me pones la silla,", "¡a galopar por las mañanas!", "¿Quién soy?"] },
  { id: "pato",    nombre: "el pato",    sonido: "¡Cua, cua!",
    pistas: ["estanque", "pan", "pluma"],
    verso: ["Nado en el estanque", "y como migas de pan;", "soy amarillo y camino", "moviendo las patas al compás.", "¿Quién soy?"] },
  { id: "perro",   nombre: "el perro",   sonido: "¡Guau, guau!",
    pistas: ["hueso", "pelota", "caseta"],
    verso: ["Guardo la casa", "desde mi caseta;", "me encanta roer huesos", "y correr tras la pelota.", "¿Quién soy?"] },
  { id: "conejo",  nombre: "el conejo",  sonido: "¡Ñam, ñam!",
    pistas: ["zanahoria", "madriguera", "lechuga"],
    verso: ["Tengo orejas muy largas", "y vivo en una madriguera;", "como zanahorias y lechuga", "y salto de primera.", "¿Quién soy?"] }
];

// Cómo se dice cada pista en voz alta (modo dibujos)
const NOMBRE_PISTA = {
  leche: "un vaso de leche", hierba: "hierba", cencerro: "un cencerro",
  barro: "barro", colita: "una colita rizada", bellotas: "bellotas",
  ovillo: "un ovillo de lana", jersey: "un jersey de lana", cayado: "el bastón del pastor",
  huevo: "un huevo", nido: "un nido", maiz: "maíz",
  silla: "una silla de montar", heno: "heno", manzana: "una manzana",
  estanque: "un estanque", pan: "pan", pluma: "una pluma",
  hueso: "un hueso", pelota: "una pelota", caseta: "una caseta",
  zanahoria: "una zanahoria", madriguera: "una madriguera", lechuga: "lechuga"
};

// Sitios del prado donde se colocan los animales (pies del animal, en % de la escena)
const SITIOS = [
  { x: 14, y: 66 }, { x: 29, y: 73 }, { x: 46, y: 82 }, { x: 62, y: 72 },
  { x: 75, y: 80 }, { x: 91, y: 99 }, { x: 22, y: 97 }, { x: 64, y: 97 }
];

const ACIERTOS_PARA_GANAR = 3;
const ACIERTOS_NIVEL2 = 4;   // nivel 2: el animal se adivina solo por el ruido que hace

let granja = null;   // estado de la partida en curso

// ---------- Empezar ----------
function iniciarGranja(alTerminar) {
  ponerMusica("granja");
  granja = {
    alTerminar,
    meta: esNivel2() ? ACIERTOS_NIVEL2 : ACIERTOS_PARA_GANAR,      // mundo.js
    pendientes: barajar([...ANIMALES]),                            // se usan las primeras «meta»
    aciertos: 0,
    actual: null,
    pistasVistas: 0,
    bloqueado: false
  };
  pintarEstrellasGranja();
  document.getElementById("granja-premio").hidden = true;
  document.getElementById("granja-adivinanza").innerHTML = "";
  colocarAnimales();
  ponerSusana("hola");
  mostrarPantalla("pantalla-granja");
  prepararMundo("pantalla-granja");                         // mundo.js: gris + avatar
  // primero se explica el juego; la adivinanza empieza al pulsar ▶
  const intro = document.getElementById("granja-intro-texto");
  intro.textContent = esNivel2() ? "Nivel 2: escucha el ruido y toca el animal que lo hace."
                                 : "Escucha la adivinanza y toca el animal que es.";
  intro.hidden = modoDibujos();
  document.getElementById("granja-intro").hidden = false;
  if (esNivel2()) {
    hablar("¡Hola otra vez! Ahora es más difícil: escucha el ruido que hace un animal y toca el animal que lo hace. ¡Pulsa el botón para escucharlo!",
           "granja/explicacion2");
  } else {
    hablar("¡Hola! Soy Susana Horia, la granjera. ¡Bienvenidos a mi granja! Yo te diré una adivinanza y tú tienes que tocar el animal que es. ¡Pulsa el botón para escucharla!",
           "granja/explicacion");
  }
}

document.getElementById("granja-empezar").addEventListener("click", () => {
  sonido("pop");
  document.getElementById("granja-intro").hidden = true;
  siguienteAdivinanza();
});

function barajar(lista) {
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista;
}

// ---------- Una adivinanza ----------
function siguienteAdivinanza() {
  granja.actual = granja.pendientes[granja.aciertos];
  granja.pistasVistas = 1;           // en modo letras, al fallar se van enseñando dibujos
  granja.bloqueado = false;
  colocarAnimales();
  ponerSusana("escucha");
  pintarAdivinanza();
  leerAdivinanza();
}

function modoDibujos() {
  return (perfilActual.modo || "dibujos") === "dibujos";
}

function pintarAdivinanza() {
  const caja = document.getElementById("granja-adivinanza");
  caja.innerHTML = "";
  caja.className = "adivinanza " + (modoDibujos() ? "modo-dibujos" : "modo-letras");

  if (esNivel2()) {
    // nivel 2: un altavoz (se toca para oírlo otra vez) y, ocultos, los dibujos de ayuda
    caja.classList.add("nivel2");
    const altavoz = document.createElement("button");
    altavoz.className = "pista pista-sonido";
    altavoz.title = "Escuchar el ruido otra vez";
    altavoz.innerHTML = "🔊" + (modoDibujos() ? "" : "<span>¿Quién hace «" + granja.actual.sonido.toUpperCase() + "»?</span>");
    altavoz.addEventListener("click", () => { if (!granja.bloqueado) leerAdivinanza(); });
    caja.appendChild(altavoz);
    const ayudas = document.createElement("div");
    ayudas.className = "ayudas";
    granja.actual.pistas.forEach(pista => {
      const t = tarjetaPista(pista);
      t.hidden = true;
      ayudas.appendChild(t);
    });
    caja.appendChild(ayudas);
    return;
  }

  if (modoDibujos()) {
    // 3 tarjetas con los dibujos de pista y un signo de interrogación
    granja.actual.pistas.forEach(pista => caja.appendChild(tarjetaPista(pista)));
    const signo = document.createElement("div");
    signo.className = "pista-signo";
    signo.textContent = "?";
    caja.appendChild(signo);
  } else {
    const texto = document.createElement("div");
    texto.className = "verso";
    texto.innerHTML = granja.actual.verso.map(linea => "<span>" + linea + "</span>").join("");
    caja.appendChild(texto);
    // las pistas en dibujo, ocultas hasta que haga falta ayuda
    const ayudas = document.createElement("div");
    ayudas.className = "ayudas";
    granja.actual.pistas.forEach((pista, i) => {
      const t = tarjetaPista(pista);
      t.hidden = true;
      t.dataset.i = i;
      ayudas.appendChild(t);
    });
    caja.appendChild(ayudas);
  }
}

function tarjetaPista(pista) {
  const t = document.createElement("div");
  t.className = "pista";
  const img = document.createElement("img");
  img.src = "img/granja/pistas/" + pista + ".png";
  img.alt = "";
  img.draggable = false;
  t.appendChild(img);
  return t;
}

function leerAdivinanza() {
  const a = granja.actual;
  if (esNivel2()) {
    hablar("Escucha. ¿Quién hace este ruido?", "granja/escucha", () =>
      setTimeout(() => { if (granja.actual === a && !granja.bloqueado) hablar(a.sonido, "granja/sonido_" + a.id); }, 250));
    return;
  }
  if (modoDibujos()) {
    const p = a.pistas.map(id => NOMBRE_PISTA[id]);
    hablar("Adivina, adivinanza: " + p[0] + ", " + p[1] + " y " + p[2] + ". ¿Quién soy?", "granja/dibujos_" + a.id);
  } else {
    hablar(a.verso.join(" "), "granja/verso_" + a.id);
  }
}

// ---------- Los animales en el prado ----------
function colocarAnimales() {
  const prado = document.getElementById("granja-animales");
  prado.innerHTML = "";
  const sitios = barajar([...SITIOS]);
  ANIMALES.forEach((animal, i) => {
    const s = sitios[i];
    const b = document.createElement("button");
    b.className = "animal";
    b.style.left = s.x + "%";
    b.style.top = s.y + "%";
    // perspectiva: lo que está más abajo (más cerca) se ve más grande
    b.style.setProperty("--tam", (0.75 + (s.y - 70) / 27 * 0.35).toFixed(2));
    b.style.zIndex = Math.round(s.y);
    if (s.x > 50) b.classList.add("mira-izquierda");
    b.title = animal.nombre;
    const img = document.createElement("img");
    img.src = "img/granja/" + animal.id + ".png";
    img.alt = animal.nombre;
    img.draggable = false;
    b.appendChild(img);
    b.addEventListener("click", () => tocarAnimal(animal, b));
    prado.appendChild(b);
  });
}

function tocarAnimal(animal, boton) {
  if (granja.bloqueado) return;
  animarBoton(boton, "");

  if (animal === granja.actual) {
    // ¡acierto!
    granja.bloqueado = true;
    granja.aciertos++;
    animarBoton(boton, "salto");
    sonido("si");
    pintarEstrellasGranja(true);
    colorMundo("pantalla-granja", granja.aciertos / granja.meta);
    ponerSusana("contenta");
    // lo siguiente sale cuando acaba la frase, para no pisarla
    hablar(animal.sonido + " ¡Muy bien! ¡Es " + animal.nombre + "!", "granja/acierto_" + animal.id, () => {
      setTimeout(() => {
        if (granja.aciertos >= granja.meta) ganarGranja();
        else siguienteAdivinanza();
      }, 600);
    });
  } else {
    // fallo: el animal se presenta y damos una pista más
    animarBoton(boton, "no");
    sonido("no");
    dudaAvatar("pantalla-granja");
    if (esNivel2()) {
      // nivel 2: el animal se presenta, se vuelve a oír el ruido bueno y sale un dibujo de ayuda
      const buena = granja.actual;
      hablar(animal.sonido + " Soy " + animal.nombre + ". ¡Prueba otra vez!", "granja/fallo_" + animal.id, () =>
        setTimeout(() => { if (granja.actual === buena && !granja.bloqueado) hablar(buena.sonido, "granja/sonido_" + buena.id); }, 300));
    } else {
      hablar(animal.sonido + " Soy " + animal.nombre + ". ¡Prueba otra vez!", "granja/fallo_" + animal.id);
    }
    darPista();
  }
}

// Susana Horia, la granjera, cambia de postura: hola, escucha, contenta o celebra
function ponerSusana(postura) {
  const img = document.getElementById("granja-susana");
  img.src = "img/granja/susana_" + postura + ".png";
  img.classList.remove("aparece");
  void img.offsetWidth;
  img.classList.add("aparece");
}

function animarBoton(boton, clase) {
  boton.classList.remove("salto", "no");
  if (!clase) return;
  void boton.offsetWidth;  // reinicia la animación
  boton.classList.add(clase);
}

// En modo dibujos: la siguiente pista da un saltito para llamar la atención.
// En modo letras: aparece un dibujo de pista más.
function darPista() {
  const caja = document.getElementById("granja-adivinanza");
  if (modoDibujos() && !esNivel2()) {
    const tarjetas = caja.querySelectorAll(".pista");
    const t = tarjetas[(granja.pistasVistas - 1) % tarjetas.length];
    animarBoton(t, "salto");
    granja.pistasVistas++;
  } else {
    const oculta = caja.querySelector(".ayudas .pista[hidden]");
    if (oculta) {
      oculta.hidden = false;
      animarBoton(oculta, "salto");
    }
  }
}

// ---------- Estrellas (aciertos) ----------
function pintarEstrellasGranja(animarUltima) {
  const caja = document.getElementById("granja-estrellas");
  caja.innerHTML = "";
  for (let i = 0; i < granja.meta; i++) {
    const e = document.createElement("span");
    e.className = "estrella" + (i < granja.aciertos ? " llena" : "");
    if (animarUltima && i === granja.aciertos - 1) e.classList.add("salto");
    e.textContent = "★";
    caja.appendChild(e);
  }
}

// ---------- Premio ----------
function ganarGranja() {
  ponerSusana("celebra");
  imagenPremio("granja-premio");                            // mundo.js: pieza o medalla
  document.getElementById("granja-premio").hidden = false;
  sonido("si");
  setTimeout(() => sonido("si"), 350);
  if (esNivel2()) hablar("¡Bravo! ¡Has conseguido la medalla de la granja!", "granja/medalla");
  else hablar("¡Bravo! ¡Has conseguido la herradura dorada!", "granja/premio");
}

document.getElementById("granja-volver-premio").addEventListener("click", () => {
  sonido("pop");
  granja.alTerminar(true);
});
document.getElementById("granja-salir").addEventListener("click", () => {
  sonido("no");
  callar();
  granja.alTerminar(false);
});
document.getElementById("granja-leer").addEventListener("click", () => {
  if (granja.bloqueado || !granja.actual) return;   // tras un acierto (o antes de empezar): nada
  sonido("pop");
  leerAdivinanza();
});
