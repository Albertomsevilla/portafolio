// =============================================================
//  COSAS COMUNES DE LOS 4 MUNDOS
// =============================================================
// 1. El color: el hechizo gris de Paquito el Aburrido se está comiendo
//    cada mundo. Al entrar, los bordes ya están grises y solo queda
//    color en el centro; el borde del gris «respira» (avanza y
//    retrocede). Con cada acierto la zona de color crece (con un
//    destello) hasta que, al ganar, el gris desaparece.
//    Lo que se toca para jugar (animales, cartas...) sigue a color.
// 2. El avatar del niño está dentro del mundo: saluda al entrar,
//    da saltitos con cada acierto y se queda pensando si falla.

// La escena (16:9) de una pantalla
function escenaDe(pantallaId) {
  return document.querySelector("#" + pantallaId + " .escena");
}

// ---------- Al entrar en un mundo ----------
function prepararMundo(pantallaId) {
  const escena = escenaDe(pantallaId);
  // la capa del hechizo: el mismo fondo en gris, encima del de color,
  // con un agujero en el centro por donde se ve el color (ver el CSS)
  if (!escena.querySelector(".hechizo")) {
    const fondo = escena.querySelector(".escena-fondo");
    const gris = fondo.cloneNode();
    gris.className = "hechizo";
    gris.alt = "";
    fondo.after(gris);
  }
  // por si el fondo ha cambiado (Papá Noel: taller en el nivel 1, aldea en el 2)
  const gris = escena.querySelector(".hechizo");
  const fondoActual = escena.querySelector(".escena-fondo");
  if (gris.getAttribute("src") !== fondoActual.getAttribute("src")) gris.src = fondoActual.getAttribute("src");
  // al entrar, el hechizo está fuerte (sin animación: el color vuelve al acertar)
  escena.classList.add("sin-transicion");
  ponerHechizo(escena, 0);
  void escena.offsetWidth;
  escena.classList.remove("sin-transicion");

  // el avatar del niño: se crea la primera vez y luego se repinta
  let lienzo = escena.querySelector(".avatar-mundo");
  if (!lienzo) {
    lienzo = document.createElement("canvas");
    lienzo.className = "avatar-mundo";
    lienzo.width = AVATAR_ANCHO;             // avatar.js
    lienzo.height = AVATAR_ALTO;
    escena.appendChild(lienzo);
  }
  dibujarAvatar(lienzo, perfilActual.avatar);
  moverAvatar(pantallaId, "saluda");
}

// ---------- Cada acierto devuelve un trozo de color ----------
// hecho = qué parte de la prueba está hecha (de 0 a 1)
function colorMundo(pantallaId, hecho) {
  const escena = escenaDe(pantallaId);
  ponerHechizo(escena, hecho);
  const destello = document.createElement("div");
  destello.className = "destello-color";
  escena.appendChild(destello);
  setTimeout(() => destello.remove(), 1300);
  moverAvatar(pantallaId, "celebra");
}

// hecho 0 = hechizo fuerte (solo hay color en el centro); hecho 1 = sin hechizo
function ponerHechizo(escena, hecho) {
  // la zona de color crece con cada acierto, pero el gris resiste en los bordes
  // hasta el último: entonces el hechizo se rompe y se va del todo
  escena.style.setProperty("--claro", (hecho >= 1 ? 110 : 15 + hecho * 45) + "%");
  escena.style.setProperty("--gris", 0.65 * (1 - hecho));           // lo fuerte que está el hechizo (el guardián resiste con un brillo)
}

// ---------- Si se equivoca, el avatar se queda pensando ----------
function dudaAvatar(pantallaId) {
  moverAvatar(pantallaId, "duda");
}

function moverAvatar(pantallaId, movimiento) {
  const lienzo = escenaDe(pantallaId).querySelector(".avatar-mundo");
  if (!lienzo) return;
  lienzo.classList.remove("saluda", "celebra", "duda");
  void lienzo.offsetWidth;                    // reinicia la animación
  lienzo.classList.add(movimiento);
}

// =============================================================
//  NIVEL 2: cuando ya se ha abierto el Gran Cofre
// =============================================================
// Paquito, desde dentro del cofre, deja a los guardianes retos más
// difíciles. Cada mundo es el mismo juego, pero más difícil, y en vez
// de la pieza mágica se gana una medalla (perfil.medallas = [mundos]).
function esNivel2() {
  return !!(perfilActual && perfilActual.cofreAbierto);
}

// El dibujo del premio: la pieza mágica (nivel 1) o la medalla (nivel 2)
const MEDALLAS = ["granja", "raton", "noel", "halloween"];   // img/medallas/<mundo>.png, por orden de mundo

function imagenPremio(capaId) {
  const img = document.querySelector("#" + capaId + " .premio img");
  if (!img.dataset.normal) img.dataset.normal = img.getAttribute("src");
  img.src = esNivel2() ? "img/medallas/" + MEDALLAS[mundoAbierto] + ".png" : img.dataset.normal;   // mapa.js
  img.classList.toggle("medalla", esNivel2());
}
