// =============================================================
//  LA FIESTA DE LOS GUARDIANES (final del nivel 2)
// =============================================================
// Al ganar las 4 medallas, Elsa lleva al niño al Gran Cofre. Allí:
//   1) el avatar sale en el centro, con su traje, y da saltitos;
//   2) cada guardián sale, le dice algo y su medalla aparece encima del avatar;
//   3) Paquito, desde su burbuja, reconoce que la fiesta no es nada aburrida;
//   4) todos bailan con confeti y Elsa le nombra Gran Héroe / Gran Heroína;
//   5) sale el DIPLOMA DE ORO (el mismo diploma de cofre.js con la clase "oro").
// Se puede volver a ver tocando el Gran Cofre en el mapa.
// Usa la pantalla del Gran Cofre (cofre.js) y su capa de confeti y diploma.

const INVITADOS_FIESTA = [
  { id: "susana", img: "img/granja/susana_celebra.png",     lado: "izq",       medalla: 0,
    frase: "¡Qué bien lo has hecho en mi granja! ¡Esta medalla es tuya!" },
  { id: "raton",  img: "img/raton/raton_bien.png",          lado: "izq atras", medalla: 1,
    frase: "¡Qué memoria tan buena tienes! ¡Y qué dientes tan limpios!" },
  { id: "noel",   img: "img/noel/noel_bien.png",            lado: "der atras", medalla: 2,
    frase: "¡Jo, jo, jo! ¡Mi árbol nunca había brillado tanto!" },
  { id: "perico", img: "img/halloween/perico_contento.png", lado: "der",       medalla: 3,
    frase: "¡Sabes muy bien cómo nos sentimos! ¡Estoy contentísimo!" }
];
const FRASES_FIESTA = {
  paquito: "¡Vaaale, lo admito! ¡Esta fiesta no es nada aburrida!",
  elsa_chico: "¡Cuatro medallas! ¡Eres el Gran Héroe de los Cuatro Mundos! ¡Aquí tienes tu diploma de oro!",
  elsa_chica: "¡Cuatro medallas! ¡Eres la Gran Heroína de los Cuatro Mundos! ¡Aquí tienes tu diploma de oro!",
  diploma: "¡Aquí tienes tu diploma de oro!"
};

let fiesta = null;

function iniciarFiesta(alTerminar) {
  ponerMusica("cofre");
  // la pantalla del cofre, ya abierto y con las piezas puestas
  cofre = { alTerminar, bloqueado: true, oro: true };
  if (!perfilActual.fiesta) { perfilActual.fiesta = new Date().toISOString(); guardarPerfiles(); }
  fiesta = { turno: (fiesta ? fiesta.turno : 0) + 1 };
  document.getElementById("cofre-intro").hidden = true;
  document.getElementById("cofre-mochila").hidden = true;
  document.getElementById("cofre-tesoros").innerHTML = "";
  document.getElementById("cofre-personajes").innerHTML = "";
  document.getElementById("cofre-confeti").innerHTML = "";
  document.getElementById("cofre-diploma").hidden = true;
  document.getElementById("cofre-final").hidden = true;
  pintarHuecosCofre();
  document.querySelectorAll("#cofre-huecos .hueco-cofre").forEach(ponerTesoroEnHueco);
  document.getElementById("cofre-img").src = "img/cofre/cofre_abierto.png";
  document.getElementById("cofre-escena").classList.add("abierto");
  colocarHuecosCofre(true);

  // la fiesta: avatar en el centro, medallero vacío, Paquito en su burbuja (aún escondido)
  const capa = document.getElementById("cofre-fiesta");
  capa.className = "cofre-fiesta";
  capa.hidden = false;
  document.getElementById("fiesta-invitados").innerHTML = "";
  document.getElementById("fiesta-medallas").innerHTML = MEDALLAS
    .map(m => '<img class="fiesta-medalla" data-medalla="' + m + '" src="img/medallas/' + m + '.png" alt="" draggable="false">').join("");
  document.getElementById("fiesta-paquito").hidden = true;
  document.getElementById("fiesta-elsa").hidden = true;
  dibujarAvatar(document.getElementById("fiesta-avatar"), perfilActual.avatar);     // avatar.js
  mostrarPantalla("pantalla-cofre");

  const t = fiesta.turno;
  sonido("si");
  lanzarConfeti();
  setTimeout(() => invitado(0, t), 1200);
}

function sigueFiesta(t) {
  return fiesta && fiesta.turno === t && !document.getElementById("pantalla-cofre").hidden;
}

// Cada guardián sale, habla, y su medalla salta encima del avatar
function invitado(i, t) {
  if (!sigueFiesta(t)) return;
  if (i >= INVITADOS_FIESTA.length) { setTimeout(() => paquitoFiesta(t), 400); return; }
  const p = INVITADOS_FIESTA[i];
  const img = document.createElement("img");
  img.className = "cofre-personaje fiesta-invitado " + p.lado;
  img.src = p.img;
  img.dataset.habla = p.id;            // boca.js: carpeta "fiesta"
  img.alt = "";
  img.draggable = false;
  document.getElementById("fiesta-invitados").appendChild(img);
  setTimeout(() => {
    if (!sigueFiesta(t)) return;
    const medalla = document.querySelectorAll("#fiesta-medallas .fiesta-medalla")[p.medalla];
    medalla.classList.add("puesta");
    sonido("pop");
    saltaAvatar();
  }, 500);
  hablar(p.frase, "fiesta/" + p.id, () => setTimeout(() => invitado(i + 1, t), 300));
}

function paquitoFiesta(t) {
  if (!sigueFiesta(t)) return;
  const p = document.getElementById("fiesta-paquito");
  p.hidden = false;
  hablar(FRASES_FIESTA.paquito, "fiesta/paquito", () => setTimeout(() => elsaFiesta(t), 300));
}

function elsaFiesta(t) {
  if (!sigueFiesta(t)) return;
  const elsa = document.getElementById("fiesta-elsa");
  elsa.hidden = false;
  document.getElementById("cofre-fiesta").classList.add("bailan");      // ¡todos a bailar!
  lanzarConfeti();
  sonido("si");
  setTimeout(() => sonido("si"), 300);
  const clave = perfilActual.heroe === "chica" ? "elsa_chica" : "elsa_chico";
  hablar(FRASES_FIESTA[clave], "fiesta/" + clave, () => setTimeout(() => {
    if (!sigueFiesta(t)) return;
    lanzarConfeti();
    mostrarDiploma(true);                                                 // cofre.js, en oro
  }, 600));
}

function saltaAvatar() {
  const a = document.getElementById("fiesta-avatar");
  a.classList.remove("salta");
  void a.offsetWidth;
  a.classList.add("salta");
}

function terminarFiesta() {
  if (fiesta) fiesta.turno++;
  document.getElementById("cofre-fiesta").hidden = true;
  if (cofre) cofre.oro = false;
}
