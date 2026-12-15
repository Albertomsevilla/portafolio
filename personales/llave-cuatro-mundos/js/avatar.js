// =============================================================
//  AVATAR: las piezas que se pueden elegir y cómo se dibujan
// =============================================================
// Todas las capas (img/avatar/*.png) tienen el mismo tamaño y ya
// están colocadas en su sitio: solo hay que dibujarlas una encima
// de otra, como recortables.
// El pelo y la ropa están en gris claro: el color se lo damos aquí.

const AVATAR_ANCHO = 340;   // 5-dic: más sitio arriba para el sombrero de bruja
const AVATAR_ALTO = 640;

const OPCIONES = {
  piel: ["piel1", "piel2", "piel3", "piel4"],
  pelo: ["nada", "pelo_corto", "pelo_melena", "pelo_rizado", "pelo_coletas"],
  colorPelo: ["#8a5a3b", "#3b3030", "#f3cf6a", "#e2723b", "#f59cc4"],
  ropa: ["nada", "ropa_camiseta", "ropa_vestido", "ropa_peto",
         "traje_granja", "traje_raton", "traje_noel", "traje_bruja"],   // trajes: premios del nivel 2
  colorRopa: ["#ef5350", "#42a5f5", "#66bb6a", "#ffca28", "#ab47bc", "#ff8ac0"],
  comp: ["nada", "comp_gorra", "comp_gafas", "comp_lazo", "comp_corona", "comp_sombrero",
         "comp_paja", "comp_orejas", "comp_noel", "comp_bruja"]
};

// Premios: complementos que se ganan al superar cada mundo.
// El número es cuántos mundos hay que haber superado (perfil.nivel).
const PREMIOS_AVATAR = {
  comp_paja:   { nivel: 1, icono: "🐄", nombre: "un sombrero de paja" },
  comp_orejas: { nivel: 2, icono: "🦷", nombre: "unas orejas de ratón" },
  comp_noel:   { nivel: 3, icono: "🎅", nombre: "un gorro de Papá Noel" },
  comp_bruja:  { nivel: 4, icono: "🎃", nombre: "un sombrero de bruja" },
  // nivel 2: la medalla de cada mundo (perfil.medallas) regala su traje completo
  // (el traje, con sus colores, más el sombrero de ese mundo)
  traje_granja: { medalla: 0, icono: "🐄", nombre: "el traje de granjero",       sombrero: "comp_paja" },
  traje_raton:  { medalla: 1, icono: "🦷", nombre: "el traje del Ratoncito Pérez", sombrero: "comp_orejas" },
  traje_noel:   { medalla: 2, icono: "🎅", nombre: "el traje de Papá Noel",      sombrero: "comp_noel" },
  traje_bruja:  { medalla: 3, icono: "🎃", nombre: "el traje de bruja",          sombrero: "comp_bruja" }
};

// ¿Es un traje (va con sus colores, sin teñir)?
const esTraje = valor => valor.startsWith("traje_");

// El traje que regala la medalla del mundo i
function trajeDeMedalla(i) {
  return Object.keys(PREMIOS_AVATAR).find(c => PREMIOS_AVATAR[c].medalla === i);
}

// ¿Puede ponérselo este niño? (lo que no es premio, siempre)
function premioGanado(valor, perfil) {
  const premio = PREMIOS_AVATAR[valor];
  if (!premio) return true;
  if (!perfil) return false;
  if (premio.medalla !== undefined) return (perfil.medallas || []).includes(premio.medalla);
  return (perfil.nivel || 0) >= premio.nivel;
}

// El premio que da el mundo número «nivel» (1 = la Granja...)
function premioDelNivel(nivel) {
  return Object.keys(PREMIOS_AVATAR).find(c => PREMIOS_AVATAR[c].nivel === nivel);
}

// Avatar con el que empieza un perfil nuevo
function avatarPorDefecto() {
  return { piel: "piel1", pelo: "pelo_corto", colorPelo: "#8a5a3b",
           ropa: "ropa_camiseta", colorRopa: "#42a5f5", comp: "nada" };
}

function elegirAlAzar(lista) {
  return lista[Math.floor(Math.random() * lista.length)];
}

// El botón 🎲 «Sorpréndeme» (solo con los complementos que ya tiene)
function avatarAlAzar(perfil) {
  const comps = OPCIONES.comp.slice(1).filter(c => premioGanado(c, perfil));
  return {
    piel: elegirAlAzar(OPCIONES.piel),
    pelo: elegirAlAzar(OPCIONES.pelo.slice(1)),            // siempre con pelo
    colorPelo: elegirAlAzar(OPCIONES.colorPelo),
    ropa: elegirAlAzar(OPCIONES.ropa.slice(1).filter(r => premioGanado(r, perfil))),   // siempre vestido
    colorRopa: elegirAlAzar(OPCIONES.colorRopa),
    comp: Math.random() < 0.5 ? "nada" : elegirAlAzar(comps)
  };
}

// ---------- Carga de imágenes (una sola vez) ----------
const imagenes = {};

function cargarCapas() {
  const nombres = [...OPCIONES.piel, ...OPCIONES.pelo, ...OPCIONES.ropa, ...OPCIONES.comp,
                   ...OPCIONES.pelo.slice(1).flatMap(p => Object.values(TAPAS).map(t => p + "__" + t))]
    .filter(n => n !== "nada");
  const promesas = nombres.map(nombre => new Promise(resolver => {
    const img = new Image();
    img.onload = () => { imagenes[nombre] = img; resolver(); };
    img.onerror = () => { console.warn("No se pudo cargar", nombre); resolver(); };
    img.src = "img/avatar/" + nombre + ".png";
  }));
  return Promise.all(promesas);
}

// ---------- Teñir una capa gris de un color ----------
// «multiply» = como pintar con rotulador encima de un dibujo gris:
// lo blanco toma el color, las sombras se oscurecen y la raya negra sigue negra.
const tintes = {};  // caché: "pelo_corto|#8a5a3b" -> canvas ya teñido

function capaTenida(nombre, color) {
  const clave = nombre + "|" + color;
  if (tintes[clave]) return tintes[clave];
  const img = imagenes[nombre];
  const lienzo = document.createElement("canvas");
  lienzo.width = AVATAR_ANCHO;
  lienzo.height = AVATAR_ALTO;
  const ctx = lienzo.getContext("2d");
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, AVATAR_ANCHO, AVATAR_ALTO);
  ctx.globalCompositeOperation = "destination-in";  // recortar con la forma de la pieza
  ctx.drawImage(img, 0, 0);
  tintes[clave] = lienzo;
  return lienzo;
}

// ---------- Pelo bajo los sombreros ----------
// Con gorra o sombrero no puede asomar pelo por encima del ala. Para cada
// peinado y cada sombrero hay una capa ya recortada (preparar_avatar.py):
// p. ej. «pelo_rizado__tapa_bruja.png», con el borde cortado bien dibujado.
const TAPAS = { comp_gorra: "tapa_gorra", comp_sombrero: "tapa_sombrero", comp_paja: "tapa_paja",
                comp_noel: "tapa_noel", comp_bruja: "tapa_bruja" };

function peloConTapa(avatar) {
  const recortado = avatar.pelo + "__" + TAPAS[avatar.comp];
  return capaTenida(imagenes[recortado] ? recortado : avatar.pelo, avatar.colorPelo);
}

// ---------- Dibujar un avatar completo en un canvas ----------
// recorte (opcional): {x, y, ancho, alto} para dibujar solo una parte (p. ej. la cabeza)
function dibujarAvatar(canvas, avatar, recorte) {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const r = recorte || { x: 0, y: 0, ancho: AVATAR_ANCHO, alto: AVATAR_ALTO };

  const capas = [imagenes[avatar.piel]];
  if (avatar.ropa !== "nada") capas.push(esTraje(avatar.ropa) ? imagenes[avatar.ropa] : capaTenida(avatar.ropa, avatar.colorRopa));
  if (avatar.pelo !== "nada") capas.push(peloConTapa(avatar));
  if (avatar.comp !== "nada") capas.push(imagenes[avatar.comp]);

  for (const capa of capas) {
    if (capa) ctx.drawImage(capa, r.x, r.y, r.ancho, r.alto, 0, 0, canvas.width, canvas.height);
  }
}

// Zonas para las miniaturas de los botones
const ZONA_CABEZA = { x: 0, y: 0, ancho: 340, alto: 340 };
const ZONA_CUERPO = { x: 0, y: 186, ancho: 340, alto: 454 };
