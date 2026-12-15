// =============================================================
//  PARADA FINAL: el Gran Cofre
// =============================================================
// El cofre tiene 4 huecos con la silueta de los 4 tesoros.
// Se toca la mochila, salen los tesoros y cada uno se mete en su
// hueco (arrastrando, o tocando el tesoro y luego el hueco).
// Con los 4 dentro, el cofre se abre: confeti, salen todos los
// personajes a felicitar y aparece el diploma, que se puede imprimir.

const TESOROS = {
  herradura: { nombre: "la herradura dorada", palabra: "HERRADURA", img: "img/granja/herradura.png" },
  diente:    { nombre: "el diente brillante",  palabra: "DIENTE",    img: "img/raton/diente.png" },
  estrella:  { nombre: "la estrella dorada",   palabra: "ESTRELLA",  img: "img/noel/estrella.png" },
  calabaza:  { nombre: "la calabaza dorada",   palabra: "CALABAZA",  img: "img/halloween/calabaza_dorada.png" }
};

// Huecos en la placa del cofre (centro en % de la imagen del cofre).
// xa, ya = el mismo hueco en el cofre abierto, cuya placa está un poco
// más abajo y es algo más pequeña (escala ABIERTO_ESCALA).
const HUECOS_COFRE = [            // (5-dic) más juntos para que no se salgan de la placa
  { tesoro: "herradura", x: 35.3, y: 71, xa: 37.1, ya: 73.2 },
  { tesoro: "diente",    x: 45.1, y: 71, xa: 46.2, ya: 73.2 },
  { tesoro: "estrella",  x: 54.9, y: 71, xa: 55.3, ya: 73.2 },
  { tesoro: "calabaza",  x: 64.7, y: 71.4, xa: 64.4, ya: 73.6 }
];
const ABIERTO_ESCALA = 0.93;

// Quién sale a felicitar al abrirse (en orden), con su postura y su frase
const FELICITAN = [
  { id: "susana", img: "img/granja/susana_celebra.png",     lado: "izq", frase: "¡Enhorabuena! ¡Lo has hecho genial!" },
  { id: "raton",  img: "img/raton/raton_bien.png",          lado: "izq", frase: "¡Bravo! ¡Qué sonrisa tan brillante tienes!" },
  { id: "noel",   img: "img/noel/noel_bien.png",            lado: "der", frase: "¡Jo, jo, jo! ¡Enhorabuena! ¡Eres increíble!" },
  { id: "perico", img: "img/halloween/perico_contento.png", lado: "der", frase: "¡Bien! ¡Estoy muy contento por ti!" }
];

let cofre = null;    // estado de la partida en curso

// ---------- Empezar ----------
function iniciarCofre(alTerminar) {
  ponerMusica("cofre");
  cofre = { alTerminar, metidos: 0, elegido: null, bloqueado: true, mochilaAbierta: false, llaveLista: false, paquitoAtrapado: false };
  document.getElementById("cofre-img").src = "img/cofre/cofre_cerrado.png";
  document.getElementById("cofre-escena").classList.remove("abierto");
  document.getElementById("cofre-mochila").src = "img/cofre/mochila.png";
  document.getElementById("cofre-mochila").hidden = false;
  document.getElementById("cofre-mochila").classList.remove("abierta");
  document.getElementById("cofre-tesoros").innerHTML = "";
  document.getElementById("cofre-personajes").innerHTML = "";
  document.getElementById("cofre-confeti").innerHTML = "";
  document.getElementById("cofre-diploma").hidden = true;
  document.getElementById("cofre-final").hidden = true;
  terminarFiesta();                    // fiesta.js: por si venía de la fiesta del nivel 2
  pintarHuecosCofre();
  mostrarPantalla("pantalla-cofre");

  // Si ya lo abrió otra vez, se enseña directamente el cofre abierto y su diploma
  if (perfilActual.cofreAbierto) {
    document.getElementById("cofre-intro").hidden = true;
    document.getElementById("cofre-mochila").hidden = true;
    document.querySelectorAll("#cofre-huecos .hueco-cofre").forEach(ponerTesoroEnHueco);
    document.getElementById("cofre-img").src = "img/cofre/cofre_abierto.png";
    document.getElementById("cofre-escena").classList.add("abierto");
    colocarHuecosCofre(true);
    FELICITAN.forEach((p, i) => sacarPersonaje(p, i));
    mostrarDiploma();
    hablar("¡Aquí tienes tu diploma!", "cofre/diploma");
    return;
  }

  // primero se explica; se juega al pulsar ▶
  document.getElementById("cofre-intro-texto").hidden = modoDibujos();      // modoDibujos() está en granja.js
  document.getElementById("cofre-intro").hidden = false;
  hablar("¡Uhuu! ¡Has llegado al Gran Cofre! Para abrirlo, toca tu mochila, saca tus piezas mágicas y mete cada una en su hueco. ¡Pulsa el botón para empezar!",
         "cofre/hola");
}

document.getElementById("cofre-empezar").addEventListener("click", () => {
  sonido("pop");
  callar();
  document.getElementById("cofre-intro").hidden = true;
  cofre.bloqueado = false;
  animar(document.getElementById("cofre-mochila"), "llama");                // animar() está en noel.js
});

// ---------- Los huecos del cofre ----------
function pintarHuecosCofre() {
  const caja = document.getElementById("cofre-huecos");
  caja.innerHTML = "";
  HUECOS_COFRE.forEach(h => {
    const div = document.createElement("div");
    div.className = "hueco-cofre";
    div.dataset.tesoro = h.tesoro;
    div.innerHTML = '<img class="silueta" src="img/cofre/silueta_' + h.tesoro + '.png" alt="" draggable="false">';
    div.addEventListener("click", () => tocarHuecoCofre(div));
    caja.appendChild(div);
  });
  colocarHuecosCofre(false);
}

// Pone cada hueco en su sitio de la placa, con el cofre cerrado o abierto
function colocarHuecosCofre(abierto) {
  document.querySelectorAll("#cofre-huecos .hueco-cofre").forEach(div => {
    const h = HUECOS_COFRE.find(x => x.tesoro === div.dataset.tesoro);
    div.style.left = (abierto ? h.xa : h.x) + "%";
    div.style.top = (abierto ? h.ya : h.y) + "%";
    div.style.scale = abierto ? ABIERTO_ESCALA : "";
  });
}

// El tesoro pasa a ser parte del cofre: así salta, tiembla y se abre con él
function ponerTesoroEnHueco(hueco) {
  if (hueco.querySelector(".puesto")) return;
  const img = document.createElement("img");
  img.className = "puesto";
  img.src = TESOROS[hueco.dataset.tesoro].img;
  img.alt = "";
  img.draggable = false;
  hueco.appendChild(img);
  hueco.classList.add("lleno");
}

// ---------- La mochila: al tocarla salen los tesoros ----------
document.getElementById("cofre-mochila").addEventListener("click", () => {
  if (cofre.bloqueado || cofre.mochilaAbierta) return;
  cofre.mochilaAbierta = true;
  const mochila = document.getElementById("cofre-mochila");
  mochila.src = "img/cofre/mochila_abierta.png";
  mochila.classList.remove("llama");
  mochila.classList.add("abierta");
  sonido("si");
  sacarTesoros();
  hablar("¡Mira cuántas piezas mágicas has conseguido!", "cofre/mochila");
});

function sacarTesoros() {
  const caja = document.getElementById("cofre-tesoros");
  caja.classList.toggle("con-palabras", !modoDibujos());     // en modo letras, cada tesoro lleva su nombre
  barajar(Object.keys(TESOROS)).forEach((id, i) => {                        // barajar() está en granja.js
    const t = document.createElement("div");
    t.className = "tesoro sale";
    t.dataset.tesoro = id;
    t.style.left = (58 + i * 19) + "cqh";
    t.style.animationDelay = (i * 0.15) + "s";
    t.innerHTML = '<img src="' + TESOROS[id].img + '" alt="" draggable="false">' +
                  '<span class="tesoro-palabra">' + TESOROS[id].palabra + '</span>';
    prepararArrastreTesoro(t);
    caja.appendChild(t);
  });
}

// Arrastrar con el dedo o el ratón; si casi no se mueve, cuenta como tocar
function prepararArrastreTesoro(tesoro) {
  let inicio = null;
  tesoro.addEventListener("pointerdown", e => {
    if (cofre.bloqueado || tesoro.classList.contains("dentro")) return;
    e.preventDefault();
    tesoro.setPointerCapture(e.pointerId);
    inicio = { x: e.clientX, y: e.clientY };
    tesoro.classList.remove("sale");
    tesoro.classList.add("cogido");
    sonido("pop");
    hablar(primeraMayuscula(TESOROS[tesoro.dataset.tesoro].nombre) + ".", "cofre/nombre_" + tesoro.dataset.tesoro);
  });
  tesoro.addEventListener("pointermove", e => {
    if (!inicio) return;
    tesoro.style.transform = "translate(" + (e.clientX - inicio.x) + "px, " + (e.clientY - inicio.y) + "px) scale(1.15)";
  });
  const soltar = e => {
    if (!inicio) return;
    const movido = Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y);
    inicio = null;
    tesoro.classList.remove("cogido");
    if (movido < 12) {                    // ha sido un toque: elegir el tesoro
      tesoro.style.transform = "";
      elegirTesoro(tesoro);
      return;
    }
    const hueco = huecoCofreEn(e.clientX, e.clientY);
    if (hueco) intentarTesoro(tesoro, hueco);
    else tesoro.style.transform = "";
  };
  tesoro.addEventListener("pointerup", soltar);
  tesoro.addEventListener("pointercancel", soltar);
}

function primeraMayuscula(texto) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// ¿Hay un hueco debajo del dedo? (con margen, para peques)
function huecoCofreEn(x, y) {
  return [...document.querySelectorAll("#cofre-huecos .hueco-cofre:not(.lleno)")].find(h => {
    const r = h.getBoundingClientRect();
    const m = r.width * 0.3;
    return x > r.left - m && x < r.right + m && y > r.top - m && y < r.bottom + m;
  });
}

function elegirTesoro(tesoro) {
  document.querySelectorAll(".tesoro.elegido").forEach(t => t.classList.remove("elegido"));
  cofre.elegido = tesoro;
  tesoro.classList.add("elegido");
}

function tocarHuecoCofre(hueco) {
  if (cofre.bloqueado || hueco.classList.contains("lleno")) return;
  if (cofre.elegido) {
    intentarTesoro(cofre.elegido, hueco);
  } else {
    // sin tesoro elegido: el hueco dice de quién es
    sonido("pop");
    animar(hueco, "brilla");
    hablar(primeraMayuscula(TESOROS[hueco.dataset.tesoro].nombre) + ".", "cofre/nombre_" + hueco.dataset.tesoro);
  }
}

// ---------- Meter un tesoro en un hueco ----------
function intentarTesoro(tesoro, hueco) {
  tesoro.classList.remove("elegido");
  cofre.elegido = null;
  const id = tesoro.dataset.tesoro;
  if (hueco.dataset.tesoro !== id) {
    // no es su hueco: vuelve y el bueno brilla
    sonido("no");
    tesoro.style.transform = "";
    animar(tesoro, "no");
    animar(document.querySelector('#cofre-huecos .hueco-cofre[data-tesoro="' + id + '"]'), "brilla");
    hablar(("¡Uy! Ese hueco no es. Busca el hueco de " + TESOROS[id].nombre + ".").replace("de el ", "del "), "cofre/pista_" + id);
    return;
  }
  // ¡encaja! vuela hasta el hueco y se queda puesto
  const r = tesoro.getBoundingClientRect();
  const h = hueco.getBoundingClientRect();
  const actual = new DOMMatrix(getComputedStyle(tesoro).transform);
  const dx = actual.m41 + (h.left + h.width / 2) - (r.left + r.width / 2);
  const dy = actual.m42 + (h.top + h.height / 2) - (r.top + r.height / 2);
  const escala = (h.width / r.width) * actual.a;
  tesoro.classList.add("dentro");
  tesoro.style.transform = "translate(" + dx + "px, " + dy + "px) scale(" + escala + ")";
  hueco.classList.add("lleno");
  sonido("si");
  // al llegar, el tesoro que vuela se cambia por uno dentro del hueco
  setTimeout(() => {
    ponerTesoroEnHueco(hueco);
    tesoro.remove();
    animar(document.getElementById("cofre-escena"), "salto");
  }, 500);
  cofre.metidos++;
  const frase = "¡Muy bien! ¡" + primeraMayuscula(TESOROS[id].nombre) + " encaja!";
  if (cofre.metidos === HUECOS_COFRE.length) {
    cofre.bloqueado = true;
    hablar(frase, "cofre/bien_" + id, () => setTimeout(abrirCofre, 400));
  } else {
    hablar(frase, "cofre/bien_" + id);
  }
}

// ---------- ¡Se abre! ----------
function abrirCofre() {
  perfilActual.cofreAbierto = new Date().toISOString();
  guardarPerfiles();
  const escena = document.getElementById("cofre-escena");
  animar(escena, "tiembla");
  sonido("pop");
  setTimeout(() => {
    document.getElementById("cofre-img").src = "img/cofre/cofre_abierto.png";
    escena.classList.add("abierto");
    colocarHuecosCofre(true);                    // los tesoros siguen en la placa del cofre abierto
    document.getElementById("cofre-tesoros").innerHTML = "";
    document.getElementById("cofre-mochila").hidden = true;
    sonido("si");
    setTimeout(() => sonido("si"), 300);
    lanzarConfeti();
    hablar("¡Ya están todas! ¡El Gran Cofre se abre!", "cofre/abre", () => felicitar(0));
  }, 900);
}

// Cada personaje sale y dice su frase; cuando acaba el último, el diploma
function felicitar(i) {
  if (i >= FELICITAN.length) {
    setTimeout(finalLlave, 600);       // y ahora... ¡la llave mágica!
    return;
  }
  const p = FELICITAN[i];
  sacarPersonaje(p, i);
  hablar(p.frase, "cofre/" + p.id, () => setTimeout(() => felicitar(i + 1), 300));
}

function sacarPersonaje(p, i) {
  const img = document.createElement("img");
  img.className = "cofre-personaje " + p.lado + (i % 2 ? " atras" : "");
  img.src = p.img;
  img.dataset.habla = p.id;            // boca.js: mueve la boca con su frase
  img.alt = "";
  img.draggable = false;
  document.getElementById("cofre-personajes").appendChild(img);
}

// ---------- El final: la llave mágica atrapa a Paquito en una burbuja ----------
// 1) los personajes se van y la llave sale del cofre; 2) Paquito llega corriendo
// («¡Esa llave no!»); 3) Elsa: «¡Arrastra la llave hasta Paquito!»; 4) al soltarla
// encima (o tocarla) vuela hasta él y la burbuja le atrapa; 5) Paquito se rinde,
// Elsa cierra la historia y llega el diploma.
const FRASES_FINAL = {
  llave: "¡Cuidado, es Paquito! ¡Rápido, arrastra la llave mágica hasta él!",
  burbuja: "¡Lo has conseguido! La burbuja mágica ha atrapado a Paquito, y los cuatro mundos tienen otra vez todos sus colores."
};

function finalLlave() {
  document.querySelectorAll(".cofre-personaje").forEach(p => p.classList.add("se-va"));
  const fin = document.getElementById("cofre-final");
  const paquito = document.getElementById("final-paquito");
  const elsa = document.getElementById("final-elsa");
  const llave = document.getElementById("final-llave");
  // todo escondido menos la llave, que sale del cofre
  paquito.hidden = true;
  elsa.hidden = true;
  paquito.className = "final-paquito";
  document.getElementById("final-paquito-img").src = "img/historia/paquito_susto.png";
  llave.className = "final-llave";
  llave.style.transform = "";
  llave.hidden = false;
  cofre.llaveLista = false;
  fin.hidden = false;
  sonido("si");
  setTimeout(() => {
    paquito.hidden = false;
    paquito.classList.add("tiembla");
    sonido("no");
    hablar("¡Eh, eh, eh! ¡Esa llave no!", "historia/paquito_llave", () => setTimeout(() => {
      elsa.hidden = false;
      hablar(FRASES_FINAL.llave, "cofre/final_llave", () => {
        cofre.llaveLista = true;
        enseñarManoLlave();
      });
      setTimeout(() => { cofre.llaveLista = true; }, 1200);   // se puede hacer ya mientras habla
    }, 300));
  }, 1600);
}

// La mano hace el gesto de arrastrar la llave hasta Paquito
function enseñarManoLlave() {
  const mano = document.getElementById("final-mano");
  if (!cofre.llaveLista || cofre.paquitoAtrapado) return;
  const caja = document.getElementById("cofre-final").getBoundingClientRect();
  const centro = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2 - caja.left, r.top + r.height / 2 - caja.top]; };
  const [x0, y0] = centro(document.getElementById("final-llave"));
  const [x1, y1] = centro(document.getElementById("final-paquito"));
  mano.style.setProperty("--x0", x0 + "px");
  mano.style.setProperty("--y0", y0 + "px");
  mano.style.setProperty("--x1", x1 + "px");
  mano.style.setProperty("--y1", y1 + "px");
  mano.hidden = false;
}

// Arrastrar la llave (o tocarla: entonces vuela sola)
(function () {
  const llave = document.getElementById("final-llave");
  let inicio = null, movida = false;
  llave.addEventListener("pointerdown", e => {
    if (!cofre || !cofre.llaveLista || cofre.paquitoAtrapado) return;
    e.preventDefault();
    llave.setPointerCapture(e.pointerId);
    inicio = { x: e.clientX, y: e.clientY };
    movida = false;
    llave.className = "final-llave cogida";
    document.getElementById("final-mano").hidden = true;
  });
  llave.addEventListener("pointermove", e => {
    if (!inicio) return;
    const dx = e.clientX - inicio.x, dy = e.clientY - inicio.y;
    if (Math.abs(dx) + Math.abs(dy) > 8) movida = true;
    llave.style.transform = "translate(" + dx + "px, " + dy + "px) scale(1.1)";
  });
  const soltar = e => {
    if (!inicio) return;
    inicio = null;
    const p = document.getElementById("final-paquito").getBoundingClientRect();
    const m = p.width * 0.25;
    const encima = e.clientX > p.left - m && e.clientX < p.right + m && e.clientY > p.top - m && e.clientY < p.bottom + m;
    if (!movida || encima) {
      atraparPaquito();
    } else {
      // no ha llegado: vuelve a su sitio y la mano lo enseña otra vez
      sonido("pop");
      llave.className = "final-llave vuelve";
      llave.style.transform = "";
      setTimeout(() => { llave.className = "final-llave"; enseñarManoLlave(); }, 400);
    }
  };
  llave.addEventListener("pointerup", soltar);
  llave.addEventListener("pointercancel", soltar);
})();

function atraparPaquito() {
  cofre.paquitoAtrapado = true;
  callar();
  document.getElementById("final-mano").hidden = true;
  const llave = document.getElementById("final-llave");
  const paquito = document.getElementById("final-paquito");
  // la llave vuela hasta Paquito y desaparece en un destello
  const r = llave.getBoundingClientRect();
  const p = paquito.getBoundingClientRect();
  const actual = new DOMMatrix(getComputedStyle(llave).transform);
  const dx = actual.m41 + (p.left + p.width / 2) - (r.left + r.width / 2);
  const dy = actual.m42 + (p.top + p.height / 2) - (r.top + r.height / 2);
  llave.className = "final-llave vuela";
  llave.style.transform = "translate(" + dx + "px, " + dy + "px) scale(.3) rotate(360deg)";
  sonido("si");
  setTimeout(() => {
    llave.hidden = true;
    paquito.classList.remove("tiembla");
    paquito.classList.add("atrapado");
    document.getElementById("final-paquito-img").src = "img/historia/" + PAQUITO_RENDIDO + ".png";
    sonido("pop");
    lanzarConfeti();
    setTimeout(() => {
      hablar("Vaaale... a lo mejor jugar no es tan aburrido...", "historia/paquito_fin", () => setTimeout(() => {
        hablar(FRASES_FINAL.burbuja, "cofre/final_burbuja", () => setTimeout(() => {
          lanzarConfeti();
          mostrarDiploma();
          hablar("¡Aquí tienes tu diploma!", "cofre/diploma");
        }, 500));
      }, 300));
    }, 1000);
  }, 650);
}
// cómo se queda Paquito dentro de la burbuja (ya sin ganas de pelea)
const PAQUITO_RENDIDO = "paquito_bosteza";

// Confeti de colores cayendo (son divs con una animación)
function lanzarConfeti() {
  const caja = document.getElementById("cofre-confeti");
  const colores = ["#ff5252", "#ffd740", "#69f0ae", "#40c4ff", "#e040fb", "#ff9100"];
  for (let i = 0; i < 90; i++) {
    const c = document.createElement("span");
    c.className = "confeti";
    c.style.left = Math.random() * 100 + "%";
    c.style.background = colores[i % colores.length];
    c.style.animationDelay = (Math.random() * 1.5) + "s";
    c.style.animationDuration = (2.5 + Math.random() * 2) + "s";
    c.style.setProperty("--giro", (Math.random() * 720 - 360) + "deg");
    caja.appendChild(c);
    setTimeout(() => c.remove(), 5000);
  }
}

// ---------- El diploma ----------
// oro = true: el diploma de oro del nivel 2 (4 medallas), con las medallas en vez de las piezas
function mostrarDiploma(oro) {
  oro = !!oro;
  if (cofre) cofre.oro = oro;
  const fecha = new Date((oro ? perfilActual.fiesta : perfilActual.cofreAbierto) || Date.now());
  document.getElementById("diploma").classList.toggle("oro", oro);
  document.getElementById("diploma-titulo").textContent = oro ? "¡ENHORABUENA, CAMPEÓN!" : "¡ENHORABUENA!";
  if (oro && perfilActual.heroe === "chica") document.getElementById("diploma-titulo").textContent = "¡ENHORABUENA, CAMPEONA!";
  document.getElementById("diploma-frase").textContent = oro
    ? "por ganar las cuatro medallas de los guardianes"
    : "por abrir el Gran Cofre y devolver el color a los cuatro mundos";
  document.getElementById("diploma-nombre").textContent = perfilActual.nombre;
  document.getElementById("diploma-fecha").textContent =
    fecha.toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
  dibujarAvatar(document.getElementById("diploma-avatar"), perfilActual.avatar);   // avatar.js
  document.getElementById("diploma-tesoros").innerHTML = oro
    ? MEDALLAS.map(m => '<img src="img/medallas/' + m + '.png" alt="">').join("")      // mundo.js
    : Object.values(TESOROS).map(t => '<img src="' + t.img + '" alt="">').join("");
  document.getElementById("cofre-diploma").hidden = false;
  // «Héroe» o «Heroína»: si es un perfil antiguo sin elegir, se pregunta aquí una vez
  pintarTituloHeroe();
  const elegir = document.getElementById("diploma-elegir");
  elegir.hidden = !!perfilActual.heroe;
  document.getElementById("diploma-botones").hidden = !perfilActual.heroe;
}

function pintarTituloHeroe() {
  const chica = perfilActual.heroe === "chica";
  const oro = cofre && cofre.oro;
  document.getElementById("diploma-heroe").textContent =
    (oro ? (chica ? "GRAN HEROÍNA" : "GRAN HÉROE") : (chica ? "HEROÍNA" : "HÉROE")) + " DE LOS CUATRO MUNDOS";
  if (oro) document.getElementById("diploma-titulo").textContent = chica ? "¡ENHORABUENA, CAMPEONA!" : "¡ENHORABUENA, CAMPEÓN!";
}

document.querySelectorAll("#diploma-elegir .boton-heroe").forEach(b =>
  b.addEventListener("click", () => {
    sonido("si");
    perfilActual.heroe = b.dataset.heroe;
    guardarPerfiles();
    pintarTituloHeroe();
    lanzarConfeti();
    document.getElementById("diploma-elegir").hidden = true;
    document.getElementById("diploma-botones").hidden = false;
  }));

// Para imprimir se copia el diploma fuera de la escena (así ocupa la hoja entera)
document.getElementById("diploma-imprimir").addEventListener("click", () => {
  sonido("pop");
  const zona = document.getElementById("zona-impresion");
  zona.innerHTML = document.getElementById("diploma").outerHTML.replace(/ id="[^"]*"/g, "");
  // el dibujo de un canvas no se copia con el HTML: se vuelve a pintar
  zona.querySelector("canvas").getContext("2d").drawImage(document.getElementById("diploma-avatar"), 0, 0);
  window.print();
});
window.addEventListener("afterprint", () => {
  document.getElementById("zona-impresion").innerHTML = "";
});

document.getElementById("diploma-volver").addEventListener("click", () => {
  sonido("pop");
  callar();
  terminarFiesta();                    // fiesta.js
  cofre.alTerminar(true);
});
document.getElementById("cofre-salir").addEventListener("click", () => {
  sonido("no");
  callar();
  terminarFiesta();                    // fiesta.js
  cofre.alTerminar(false);
});
