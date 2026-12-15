// =============================================================
//  MAPA: el avatar camina de plataforma en plataforma
// =============================================================
// Las posiciones están en % del mapa (img/mapa.jpg), así valen
// para cualquier tamaño de pantalla.

const MUNDOS = [
  { nombre: "La Granja",          icono: "🐄", x: 20.4, y: 77.0 },
  { nombre: "El Ratoncito Pérez", icono: "🦷", x: 41.6, y: 91.8 },
  { nombre: "La Aldea de Papá Noel", icono: "🎅", x: 56.6, y: 35.9 },
  { nombre: "El Bosque de Halloween", icono: "🎃", x: 79.1, y: 82.1 },
  { nombre: "El Gran Cofre",      icono: "🧰", x: 83.8, y: 44.6, ax: 80.6, ay: 47.6 }
];
// x, y = la plataforma (donde brilla y se pulsa). ax, ay (opcional) = dónde se
// queda de pie el avatar si no es encima: en la isla del cofre, a la entrada,
// junto al cofre, para no taparlo (5-dic, antes estaba en un lado de la isla).
const pieAvatar = m => [m.ax ?? m.x, m.ay ?? m.y];

// Caminos entre una plataforma y la siguiente (puntos por la tierra del dibujo)
const TRAMOS = [
  [[20.4, 77.0], [27.0, 82.1], [33.4, 89.0], [41.6, 91.8]],
  [[41.6, 91.8], [50.0, 87.8], [55.0, 78.9], [56.1, 66.0], [57.5, 52.0], [59.3, 43.1], [56.6, 35.9]],
  [[56.6, 35.9], [59.3, 43.1], [57.5, 52.0], [56.1, 66.0], [57.1, 76.1], [64.3, 81.2], [71.4, 82.7], [79.1, 82.1]],
  [[79.1, 82.1], [83.4, 72.0], [78.9, 61.9], [76.1, 54.8], [78.0, 49.0], [80.6, 47.6]]
];

const PROPORCION_MAPA = 2720 / 1530;   // ancho / alto de la imagen

// ---------- El hechizo gris en el mapa ----------
// Igual que en los mundos, pero por zonas: el mapa empieza gris, con un poco
// de color resistiendo en el mundo que toca. Cada mundo superado libera su
// zona (el color se extiende con borde difuminado). Al abrir el cofre, todo.
const ZONA_LIBRE = 21;      // radio (% del ancho) del color de una zona liberada
const ZONA_RESISTE = 6;     // radio del poquito de color del mundo que toca

function montarHechizoMapa() {
  montarVidaMapa();
  const capa = document.getElementById("mapa-hechizo");
  if (capa.dataset.montado) return;
  capa.dataset.montado = "1";
  // una capa de máscara por zona; donde se cruzan los agujeros no hay gris
  capa.style.maskImage = capa.style.webkitMaskImage = MUNDOS.map((m, i) => {
    // el borde respira (--pulso-mapa), pero una zona con radio 0 se queda en 0
    const z = "var(--z" + i + ")";
    const r = "max(0%, min(" + z + " * 100, " + z + " + var(--pulso-mapa)))";
    return "radial-gradient(ellipse " + r + " calc(" + r + " * " + PROPORCION_MAPA.toFixed(3) + ") at " +
           m.x + "% " + m.y + "%, transparent 45%, rgba(0,0,0,.75) 78%, #000 100%)";
  }).join(", ");
}

// ---------- La vida del mapa ----------
// Copos, hojas, humo, luces, destellos, mariposas y pájaros (las aspas y el
// fantasma ya están en index.html). Van debajo del hechizo gris: en las zonas
// grises no se ve nada moverse, y al liberar una zona «despierta».
function montarVidaMapa() {
  const capa = document.getElementById("mapa-vida");
  if (capa.dataset.montada) return;
  capa.dataset.montada = "1";
  const azar = (a, b) => a + Math.random() * (b - a);
  function poner(clase, x, y, estilo, contenido) {
    const e = document.createElement("div");
    e.className = clase;
    e.style.left = x + "%";
    e.style.top = y + "%";
    Object.assign(e.style, estilo || {});
    if (contenido) e.innerHTML = contenido;
    capa.appendChild(e);
  }
  // nieve en la Aldea de Papá Noel
  for (let i = 0; i < 38; i++) {
    const d = azar(6, 11);
    poner("vida-copo", azar(31, 82), azar(-2, 10), { animationDuration: d + "s", animationDelay: -azar(0, d) + "s", scale: azar(.6, 1.2) });
  }
  // hojas en el bosque de Halloween
  for (let i = 0; i < 9; i++) {
    const d = azar(7, 12);
    poner("vida-hoja", azar(58, 98), azar(50, 66), { animationDuration: d + "s", animationDelay: -azar(0, d) + "s" }, i % 3 ? "🍂" : "🍁");
  }
  // humo: casita del árbol y cabañas de la nieve
  [[46.4, 69.2], [45, 19], [51.4, 16.8], [69.3, 17.6]].forEach(([x, y]) => {
    for (let i = 0; i < 3; i++) poner("vida-humo", x, y, { animationDelay: -(i * 1.33) + "s" });
  });
  // luces: estrella del árbol, farolas, calabazas
  poner("vida-luz estrella", 59, 12.4);
  [[51.9, 27.6], [63.3, 25.6], [39.3, 73.8], [74.4, 69.6], [93.8, 85.2]].forEach(([x, y], i) =>
    poner("vida-luz", x, y, { animationDelay: -i * .7 + "s" }));
  [[70.5, 76.7], [88.6, 91.7]].forEach(([x, y], i) => poner("vida-luz calabaza", x, y, { animationDelay: -i * .4 + "s" }));
  // destellos en el agua (río y lago de la torre)
  [[20.6, 44.4], [27.5, 49], [17.5, 37.5], [78, 33], [93.8, 33], [92.5, 49], [84, 58], [76, 42]].forEach(([x, y], i) =>
    poner("vida-destello", x, y, { animationDelay: -(i * .77) + "s", animationDuration: azar(2.6, 3.8) + "s" }));
  // mariposas por la granja y el árbol
  [[18, 66, 9], [27, 60, 11], [33, 82, 10]].forEach(([x, y, d], i) =>
    poner("vida-mariposa", x, y, { animationDuration: d + "s", animationDelay: -i * 3 + "s" }, "<span>🦋</span>"));
  // la nube de Paquito llueve sobre su torre (capa aparte, encima del gris)
  const lluvia = document.getElementById("mapa-lluvia");
  for (let i = 0; i < 16; i++) {
    const g = document.createElement("div");
    g.className = "vida-gota";
    g.style.left = azar(84.6, 89.4) + "%";
    g.style.top = azar(6.2, 7.4) + "%";
    g.style.animationDuration = azar(.7, 1.1) + "s";
    g.style.animationDelay = -azar(0, 1.1) + "s";
    lluvia.appendChild(g);
  }
  // los animalitos saltan si los tocas (y sueltan un corazón)
  capa.querySelectorAll(".vida-animal").forEach(a => a.addEventListener("pointerdown", e => {
    e.stopPropagation();
    if (a.classList.contains("salta")) return;
    a.classList.add("salta");
    sonido("pop");
    a.addEventListener("animationend", () => a.classList.remove("salta"), { once: true });
    const c = document.createElement("div");
    c.className = "vida-corazon";
    c.textContent = "❤️";
    c.style.left = (parseFloat(a.style.left) + parseFloat(a.style.width) / 2) + "%";
    c.style.top = a.style.top;
    capa.appendChild(c);
    setTimeout(() => c.remove(), 1300);
  }));
  // pájaros cruzando el cielo
  [[9, 26], [12, 31], [7, 38]].forEach(([y, d], i) =>
    poner("vida-pajaro", 0, y, { animationDuration: d + "s", animationDelay: -i * 9 + "s" }, '<span><svg viewBox="0 0 20 8" width="1.6em"><path d="M1 6 Q5 0 10 5 Q15 0 19 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></span>'));
}

// sinZona: un mundo que aún se pinta gris (para luego liberarlo con animación)
function ponerHechizoMapa(perfil, animado, sinZona) {
  montarHechizoMapa();
  const capa = document.getElementById("mapa-hechizo");
  capa.classList.toggle("sin-transicion", !animado);
  MUNDOS.forEach((m, i) => {
    let radio = 0;
    if (i < perfil.nivel && i !== sinZona) radio = ZONA_LIBRE;
    else if (i === perfil.nivel || i === sinZona) radio = ZONA_RESISTE;
    capa.style.setProperty("--z" + i, radio + "%");
  });
  capa.classList.toggle("roto", !!perfil.cofreAbierto && sinZona !== 4);
  // con Paquito atrapado (cofre abierto) su nube ya no llueve
  document.getElementById("mapa-lluvia").classList.toggle("parada-lluvia", !!perfil.cofreAbierto && sinZona !== 4);
  if (!animado) { void capa.offsetWidth; capa.classList.remove("sin-transicion"); }
}
const VELOCIDAD = 14;                  // % del ancho del mapa por segundo

let andando = false;

// ---------- Abrir el mapa con un perfil ----------
function abrirMapa(perfil, recienSuperado) {
  if (perfil.posicion === undefined) perfil.posicion = Math.min(perfil.nivel, 4);
  dibujarAvatar(document.getElementById("avatar-mapa"), perfil.avatar);
  dibujarAvatar(document.getElementById("avatar-hud"), perfil.avatar, ZONA_CABEZA);
  document.getElementById("nombre-hud").textContent = perfil.nombre;
  colocarAvatar(...pieAvatar(MUNDOS[perfil.posicion]));
  // si vuelve de superar un mundo, su zona aún está gris: se libera luego, animada
  const liberaAhora = recienSuperado && mundoAbierto === perfil.nivel;   // la 1.ª vez que lo supera
  ponerHechizoMapa(perfil, false, liberaAhora ? mundoAbierto : undefined);
  pintarParadas();
  pintarBotonModo();
  pintarBotonMusica();
  mostrarPantalla("pantalla-mapa");
  ponerMusica("mapa");
  // Elsa dice adónde ir (si acaba de ganar un mundo, primero rabia Paquito y
  // Elsa habla al llegar al siguiente: ver apuntarMundoSuperado)
  ocultarElsaMapa(true);
  recordatorios = 0;
  // (al volver de abrir el Gran Cofre no hay más mundos: Elsa felicita tras el color)
  const medallaNueva = recienSuperado && perfil.cofreAbierto && mundoAbierto < 4 &&
                       !(perfil.medallas || []).includes(mundoAbierto);   // de eso habla apuntarMedalla
  if ((!liberaAhora || perfil.nivel >= 4) && !medallaNueva) setTimeout(() => elsaMapa(fraseDireccion()), liberaAhora ? 2800 : 900);
}

// ---------- Modo dibujos / letras (cada niño el suyo) ----------
function pintarBotonModo() {
  const letras = perfilActual.modo === "letras";
  const b = document.getElementById("btn-modo");
  b.textContent = letras ? "🔤" : "🖼️";
  b.title = letras ? "Modo letras (pulsa para dibujos)" : "Modo dibujos (pulsa para letras)";
}

document.getElementById("btn-modo").addEventListener("click", () => {
  perfilActual.modo = perfilActual.modo === "letras" ? "dibujos" : "letras";
  guardarPerfiles();
  sonido("pop");
  pintarBotonModo();
  const letras = perfilActual.modo === "letras";
  hablar(letras ? "Modo letras" : "Modo dibujos", letras ? "general/modo_letras" : "general/modo_dibujos");
});

// ---------- Música sí / no (cada niño la suya) ----------
function pintarBotonMusica() {
  const b = document.getElementById("btn-musica");
  b.textContent = perfilActual.sinMusica ? "🔇" : "🎵";
  b.title = perfilActual.sinMusica ? "Música apagada (pulsa para ponerla)" : "Música puesta (pulsa para quitarla)";
}

document.getElementById("btn-musica").addEventListener("click", () => {
  perfilActual.sinMusica = !perfilActual.sinMusica;
  guardarPerfiles();
  sonido("pop");
  pintarBotonMusica();
  if (perfilActual.sinMusica) musica.pause();
  else ponerMusica("mapa");
});

function colocarAvatar(x, y) {
  const a = document.getElementById("avatar-mapa");
  a.style.left = x + "%";
  a.style.top = y + "%";
}

// ---------- Las 5 plataformas ----------
function pintarParadas() {
  const caja = document.getElementById("paradas");
  caja.innerHTML = "";
  MUNDOS.forEach((mundo, i) => {
    const b = document.createElement("button");
    b.className = "parada";
    b.style.left = mundo.x + "%";
    b.style.top = mundo.y + "%";
    b.title = mundo.nombre;

    const medallas = perfilActual.medallas || [];
    if (perfilActual.cofreAbierto && i < 4) {
      // nivel 2: los mundos sin medalla brillan; los que ya la tienen, con su medalla
      if (medallas.includes(i)) {
        b.classList.add("superada", "con-medalla");
        b.insertAdjacentHTML("beforeend", '<img class="medalla-parada" src="img/medallas/' + MEDALLAS[i] + '.png" alt="" draggable="false">');
      }
      else b.classList.add("actual");
    } else if (i === 4 && medallas.length >= 4) {
      b.classList.add("superada", "fiesta");       // con las 4 medallas: la fiesta (se puede repetir)
      b.dataset.marca = "🏆";
    } else if (i < perfilActual.nivel || (i === 4 && perfilActual.cofreAbierto)) {
      b.classList.add("superada");                 // ya conseguiste su objeto
      b.dataset.marca = "✔";
    } else if (i === perfilActual.nivel) {
      b.classList.add("actual");                   // la que toca ahora
    } else {
      b.classList.add("bloqueada");
      b.dataset.marca = "🔒";
    }
    b.addEventListener("click", () => pulsarParada(i));
    caja.appendChild(b);
  });
}

function pulsarParada(i) {
  if (andando) return;
  if (i > perfilActual.nivel) {
    sonido("no");
    elsaMapa("todavia");
    const b = document.querySelectorAll(".parada")[i];
    b.classList.remove("temblor");
    void b.offsetWidth;            // truco para reiniciar la animación
    b.classList.add("temblor");
    return;
  }
  sonido("pop");
  callar();
  ocultarElsaMapa();
  clearTimeout(temporizadorRecuerda);
  caminarHasta(i, () => entrarEnMundo(i));
}

// ---------- Caminar por los tramos ----------
// Junta los puntos de todos los tramos entre la posición actual y el destino
function rutaHasta(destino) {
  const desde = perfilActual.posicion;
  let puntos = [];
  if (destino > desde) {
    for (let t = desde; t < destino; t++) puntos = puntos.concat(TRAMOS[t]);
  } else {
    for (let t = desde - 1; t >= destino; t--) puntos = puntos.concat([...TRAMOS[t]].reverse());
  }
  return puntos;
}

function caminarHasta(destino, alLlegar) {
  const puntos = rutaHasta(destino);
  if (puntos.length === 0) { alLlegar(); return; }

  andando = true;
  const avatar = document.getElementById("avatar-mapa");
  avatar.classList.add("andando");

  // distancia de cada tramo (el alto cuenta menos porque el mapa es apaisado)
  const largo = (a, b) => Math.hypot(b[0] - a[0], (b[1] - a[1]) / PROPORCION_MAPA);
  let tramo = 0;
  let recorrido = 0;
  let antes = performance.now();

  function paso(ahora) {
    let avance = VELOCIDAD * (ahora - antes) / 1000;
    antes = ahora;
    while (tramo < puntos.length - 1) {
      const a = puntos[tramo], b = puntos[tramo + 1];
      const l = largo(a, b);
      if (recorrido + avance < l) {
        recorrido += avance;
        const t = recorrido / l;
        colocarAvatar(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t);
        // mira hacia donde camina
        avatar.style.setProperty("--giro", b[0] < a[0] ? -1 : 1);
        requestAnimationFrame(paso);
        return;
      }
      avance -= (l - recorrido);
      recorrido = 0;
      tramo++;
    }
    // ha llegado
    colocarAvatar(...pieAvatar(MUNDOS[destino]));
    avatar.classList.remove("andando");
    avatar.style.setProperty("--giro", 1);
    perfilActual.posicion = destino;
    guardarPerfiles();
    andando = false;
    alLlegar();
  }
  requestAnimationFrame(paso);
}

// ---------- Entrar en un mundo ----------
let mundoAbierto = 0;

function entrarEnMundo(i) {
  mundoAbierto = i;
  clearTimeout(temporizadorRecuerda);
  ocultarElsaMapa(true);
  if (i === 0) {
    iniciarGranja(volverDeMundo);   // granja.js
    return;
  }
  if (i === 1) {
    iniciarRaton(volverDeMundo);    // raton.js
    return;
  }
  if (i === 2) {
    iniciarNoel(volverDeMundo);     // noel.js
    return;
  }
  if (i === 3) {
    iniciarHalloween(volverDeMundo); // halloween.js
    return;
  }
  // con las 4 medallas, el Gran Cofre es la fiesta de los guardianes (fiesta.js)
  if ((perfilActual.medallas || []).length >= 4) { iniciarFiesta(volverDeMundo); return; }
  iniciarCofre(volverDeMundo);      // cofre.js (la parada final)
}

// Al acabar (o salir de) un mundo se vuelve al mapa
function volverDeMundo(superado) {
  callar();
  abrirMapa(perfilActual, superado);
  if (superado && esNivel2() && mundoAbierto < 4) {
    apuntarMedalla();
  } else if (superado) {
    apuntarMundoSuperado();
    setTimeout(() => ponerHechizoMapa(perfilActual, true), 300);   // ¡la zona recupera el color!
  }
}

function apuntarMundoSuperado() {
  if (mundoAbierto === perfilActual.nivel && perfilActual.nivel < 4) {
    perfilActual.nivel++;
    guardarPerfiles();
    sonido("si");
    pintarParadas();
    const premio = premioDelNivel(perfilActual.nivel);             // avatar.js
    // camina solo hasta el siguiente mundo (después de ver el premio, si lo hay)
    const seguir = () => setTimeout(() => caminarHasta(perfilActual.nivel,
      () => elsaMapa("llega" + perfilActual.nivel, "elsa_anima")), 500);
    const despues = () => premio ? setTimeout(() => mostrarPremioAvatar(premio, seguir), 300) : seguir();
    // primero, mientras la zona recupera el color, Paquito sale a rabiar
    setTimeout(() => rabietaPaquito(perfilActual.nivel, despues), 1400);
  }
}

// Nivel 2: la medalla del mundo se queda en su plataforma y Elsa lo celebra
function apuntarMedalla() {
  const medallas = perfilActual.medallas || (perfilActual.medallas = []);
  if (medallas.includes(mundoAbierto)) return;            // ya la tenía: nada nuevo
  medallas.push(mundoAbierto);
  guardarPerfiles();
  setTimeout(() => {
    sonido("si");
    pintarParadas();
    const b = document.querySelectorAll(".parada")[mundoAbierto];
    if (b) animar(b, "salto");                               // noel.js
    // primero el premio (el traje de ese mundo) y luego Elsa celebra la medalla
    // con la 4.ª: Elsa le felicita, le invita a la fiesta y van solos al Gran Cofre
    const aLaFiesta = () => elsaMapa("fiesta", "elsa_anima", () => {
      if (!mapaALaVista()) return;
      ocultarElsaMapa();
      caminarHasta(4, () => entrarEnMundo(4));
    });
    const celebrar = () => setTimeout(() => medallas.length >= 4
      ? elsaMapa("campeon_" + (perfilActual.heroe === "chica" ? "chica" : "chico"), "elsa_anima", aLaFiesta)
      : elsaMapa("medalla" + medallas.length, "elsa_anima"), 300);
    const traje = trajeDeMedalla(mundoAbierto);              // avatar.js
    setTimeout(() => traje ? mostrarPremioAvatar(traje, celebrar) : celebrar(), 900);
  }, 700);
}

// ---------- Elsa da ánimos en el mapa ----------
// Asoma por la izquierda, dice su frase moviendo el pico (boca.js) y se va.
// Si luego el niño no toca nada en un rato, se lo recuerda (2 veces como mucho).
const FRASES_ELSA_MAPA = {
  ir0: "¡Empezamos la aventura en la granja! Toca la plataforma que brilla.",
  ir1: "¡Ahora vamos al árbol del Ratoncito Pérez! Toca la plataforma que brilla.",
  ir2: "¡Ahora vamos al pueblo de Papá Noel! Toca la plataforma que brilla.",
  ir3: "¡Ahora vamos al bosque de Halloween! Toca la plataforma que brilla.",
  ir4: "¡Ya tienes las cuatro piezas mágicas! ¡Corre al Gran Cofre!",
  fin: "¡Has salvado los cuatro mundos! Puedes volver a jugar donde tú quieras.",
  // nivel 2 (después de abrir el cofre)
  nivel2: "¡Has salvado los cuatro mundos! Pero Paquito, desde dentro del cofre, ha dejado retos más difíciles a los guardianes. ¡Toca un mundo que brille y gana su medalla!",
  medallas: "Toca un mundo que brille para ganar su medalla.",
  medalla1: "¡Toma ya! ¡Tu primera medalla! Elige otro mundo que brille.",
  medalla2: "¡Dos medallas! ¡Sigue así!",
  medalla3: "¡Tres medallas! ¡Solo te falta una!",
  campeon_chico: "¡Tienes las cuatro medallas! ¡Eres el campeón de los Cuatro Mundos!",
  campeon_chica: "¡Tienes las cuatro medallas! ¡Eres la campeona de los Cuatro Mundos!",
  fiesta: "¡Los guardianes te han preparado una fiesta en el Gran Cofre! ¡Vamos!",
  llega1: "¡Muy bien! ¡Ya tienes una pieza mágica! Ahora, al árbol del Ratoncito Pérez.",
  llega2: "¡Genial! ¡Ya tienes dos piezas mágicas! Ahora, al pueblo de Papá Noel.",
  llega3: "¡Fantástico! ¡Ya tienes tres piezas mágicas! Ahora, al bosque de Halloween.",
  llega4: "¡Increíble! ¡Ya tienes las cuatro piezas mágicas! ¡Vamos a abrir el Gran Cofre!",
  recuerda: "Toca la plataforma que brilla para entrar.",
  todavia: "¡Ese todavía no! Primero, la plataforma que brilla."
};
const ESPERA_RECUERDA = 25000;     // ms sin tocar nada antes de recordarlo
let temporizadorRecuerda = null;
let temporizadorElsa = null;
let recordatorios = 0;

function fraseDireccion() {
  if (perfilActual.cofreAbierto) {
    const n = (perfilActual.medallas || []).length;
    return n >= 4 ? "fin" : n === 0 ? "nivel2" : "medallas";
  }
  return "ir" + Math.min(perfilActual.nivel, 4);
}

function mapaALaVista() {
  return !document.getElementById("pantalla-mapa").hidden &&
         document.getElementById("capa-premio-avatar").hidden && !andando;
}

function elsaMapa(clave, postura, alAcabar) {
  if (!mapaALaVista()) return;
  const elsa = document.getElementById("mapa-elsa");
  elsa.src = "img/historia/" + (postura || "elsa_hola") + ".png";
  elsa.className = "mapa-elsa";
  elsa.hidden = false;
  clearTimeout(temporizadorRecuerda);
  clearTimeout(temporizadorElsa);
  // por si otra voz la corta (botón de modo...), se va igual al rato
  temporizadorElsa = setTimeout(() => ocultarElsaMapa(), 9000);
  hablar(FRASES_ELSA_MAPA[clave], "mapa/" + clave, () => {
    clearTimeout(temporizadorElsa);
    if (alAcabar) { alAcabar(); return; }
    temporizadorElsa = setTimeout(() => ocultarElsaMapa(), 900);
    programarRecuerda();
  });
}

function ocultarElsaMapa(ya) {
  const elsa = document.getElementById("mapa-elsa");
  clearTimeout(temporizadorElsa);
  if (elsa.hidden) return;
  if (ya) { elsa.hidden = true; return; }
  elsa.classList.add("sale");
  temporizadorElsa = setTimeout(() => { elsa.hidden = true; }, 500);
}

function programarRecuerda() {
  clearTimeout(temporizadorRecuerda);
  if (recordatorios >= 2 || perfilActual.cofreAbierto) return;
  temporizadorRecuerda = setTimeout(() => {
    if (!mapaALaVista()) return;
    recordatorios++;
    elsaMapa("recuerda");
  }, ESPERA_RECUERDA);
}

// ---------- Paquito rabia al perder una pieza ----------
// Sale de un salto junto a su torre, dice su frase (con la boca, boca.js) y se va.
// Piezas 1 y 2: rabioso; 3 y 4: asustado (ya casi no le quedan).
const FRASES_PAQUITO = {
  1: "¡Grrr! ¡Me has quitado una pieza! ¡Bah, solo es una!",
  2: "¿¡Otra!? ¡Qué aburrimiento... digo, qué rabia!",
  3: "¡Nooo! ¡Ya solo me queda una!",
  4: "¡No puede ser! ¡Las tiene todas! ¡Que no abra el cofre, que no abra el cofre!"
};

function rabietaPaquito(pieza, alAcabar) {
  const img = document.getElementById("mapa-paquito");
  const asustado = pieza >= 3;
  img.src = "img/historia/" + (asustado ? "paquito_susto" : "paquito_rabia") + ".png";
  img.className = "mapa-paquito" + (asustado ? " susto" : "");
  img.hidden = false;
  sonido("no");
  setTimeout(() => {
    hablar(FRASES_PAQUITO[pieza], "historia/paquito_pieza" + pieza, () => {
      img.classList.add("sale");
      setTimeout(() => { img.hidden = true; alAcabar(); }, 450);
    });
  }, 500);
}

// ---------- Premio nuevo para el avatar ----------
// Se ve el avatar del niño con el premio puesto; ✔ se lo pone, ✖ lo guarda para luego
function mostrarPremioAvatar(premio, alCerrar) {
  const capa = document.getElementById("capa-premio-avatar");
  // un sombrero se enseña en la cabeza; un traje, el muñeco entero con el traje y su sombrero
  const datos = PREMIOS_AVATAR[premio];
  const traje = datos.sombrero !== undefined;
  const ponerPremio = av => traje ? { ...av, ropa: premio, comp: datos.sombrero } : { ...av, comp: premio };
  const lienzoPremio = document.getElementById("premio-avatar");
  const zonaPremio = traje ? { x: 0, y: 0, ancho: AVATAR_ANCHO, alto: AVATAR_ALTO } : ZONA_CABEZA;
  lienzoPremio.classList.toggle("entero", traje);
  lienzoPremio.height = Math.round(lienzoPremio.width * zonaPremio.alto / zonaPremio.ancho);
  dibujarAvatar(lienzoPremio, ponerPremio(perfilActual.avatar), zonaPremio);
  const nombre = PREMIOS_AVATAR[premio].nombre;
  document.getElementById("premio-avatar-texto").textContent = "¡Premio para tu muñeco: " + nombre + "!";
  document.getElementById("premio-avatar-texto").hidden = modoDibujos();      // granja.js
  capa.hidden = false;
  sonido("si");
  // Elsa lo anuncia: «¡Mira! ¡Un premio para tu muñeco: ...! ¿Te lo pones?»
  const pronombre = premio === "comp_orejas" ? "las" : "lo";
  setTimeout(() => {
    if (!capa.hidden) hablar("¡Mira! ¡Un premio para tu muñeco: " + nombre + "! ¿Te " + pronombre + " pones?",
                             "mapa/premio_" + premio.replace("comp_", ""));     // (traje_x -> mapa/premio_traje_x)
  }, 500);
  let cerrado = false;
  const cerrar = ponerselo => {
    if (cerrado) return;
    cerrado = true;
    sonido(ponerselo ? "si" : "pop");
    if (ponerselo) {
      perfilActual.avatar = ponerPremio(perfilActual.avatar);
      guardarPerfiles();
      dibujarAvatar(lienzoPremio, perfilActual.avatar, zonaPremio);
      dibujarAvatar(document.getElementById("avatar-mapa"), perfilActual.avatar);
      dibujarAvatar(document.getElementById("avatar-hud"), perfilActual.avatar, ZONA_CABEZA);
    }
    // Elsa contesta y, cuando acaba, se cierra la ventana y sigue el paseo
    const frase = ponerselo ? "¡Hala, qué chulo!" : "¡Vale! Lo dejamos guardado para cuando quieras.";
    hablar(frase, "mapa/premio_" + (ponerselo ? "si" : "no"), () => setTimeout(() => {
      capa.hidden = true;
      alCerrar();
    }, 300));
  };
  document.getElementById("premio-avatar-si").onclick = () => cerrar(true);
  document.getElementById("premio-avatar-no").onclick = () => cerrar(false);
}
