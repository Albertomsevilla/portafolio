/* ==================================================================
   NAUFRAGIO · Versión IA — motor del juego
   Inventario, bloc de notas, finales, transiciones, teclado,
   sonido ambiente (Web Audio) y pruebas interactivas.
   ================================================================== */
(function () {
  "use strict";

  /* ---------------------------------------------------------- estado guardado */
  var CLAVE = "naufragio-ia";
  var memoria = {};
  function cargar() {
    try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { return memoria; }
  }
  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch (e) { memoria = estado; }
  }
  var estado = cargar();
  ["inv", "pistas", "visitadas", "finales", "recorrido", "camino", "logros", "wilsons"].forEach(function (k) { if (!Array.isArray(estado[k])) estado[k] = []; });
  function anade(lista, valor) {
    if (estado[lista].indexOf(valor) === -1) { estado[lista].push(valor); return true; }
    return false;
  }

  var body = document.body;
  var FACIL = true;                                 // dificultad accesible para todos: más tiempo en las pruebas contrarreloj
  var pagina = body.dataset.pagina;
  var $ = function (s, ctx) { return (ctx || document).querySelector(s); };
  var $$ = function (s, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(s)); };

  /* ---------------------------------------------------------- catálogo */
  var ICONOS = {
    cuerda: '<path d="M12 3a9 9 0 1 0 9 9"/><path d="M12 7a5 5 0 1 0 5 5"/><path d="M12 11a1 1 0 1 0 1 1"/><path d="M21 12v8"/>',
    cuchillo: '<path d="M3 21l8-8"/><path d="M11 13l9-9c1 4-1 8-5 11l-2 1z"/><path d="M5 17l2 2"/>',
    bengala: '<rect x="8" y="8" width="8" height="13" rx="1.5"/><path d="M8 12h8"/><path d="M12 8V5"/><path d="M10 3.5l2-1.5 2 1.5"/>',
    diario: '<path d="M5 4h11a3 3 0 0 1 3 3v14H8a3 3 0 0 1-3-3z"/><path d="M5 18a3 3 0 0 1 3-3h11"/><path d="M9 8h6"/>',
    mapa: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14"/><path d="M15 6v14"/>',
    cantimplora: '<rect x="5" y="8" width="14" height="13" rx="6.5"/><path d="M10 8V4h4v4"/><path d="M9 14h6"/>',
    botiquin: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3"/><path d="M12 10.5v6"/><path d="M9 13.5h6"/>',
    hoja: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 12h7M9 16h5"/>'
  };
  var OBJETOS = {
    cuerda: "Rollo de cuerda", cuchillo: "Cuchillo de pesca", bengala: "Bengala de emergencia",
    diario: "Diario de Elías Montero", mapa: "Mapa de la isla", cantimplora: "Cantimplora de E. M.",
    botiquin: "Botiquín de Elías", "hoja-faro": "Hoja del diario (faro)", "hoja-poblado": "Hoja del diario (poblado)",
    "hoja-taquilla": "Hoja del diario (búnker)"
  };
  var ORDEN = ["cuerda", "cuchillo", "bengala", "diario", "mapa", "cantimplora", "botiquin"];
  ICONOS["hoja-faro"] = ICONOS["hoja-poblado"] = ICONOS["hoja-taquilla"] = ICONOS.hoja;
  var HOJAS = {
    "hoja-faro": "<p><b>Día 160.</b> He arrancado esta hoja para que no la encuentren. La frecuencia de socorro empieza por <b>21</b>… el resto lo dejo en otro sitio.</p>" +
                 "<p><b>Día 175.</b> He guardado lo que más me importa en la taquilla del búnker. La combinación son <b>los días que viví en la cueva</b>: los fui marcando en la pared.</p>",
    "hoja-poblado": "<p><b>Día 161.</b> La segunda mitad de la frecuencia: termina en <b>82</b>. Nunca la digas en voz alta: <i>ellos</i> también escuchan.</p>",
    "hoja-taquilla": "<p><b>Día 190.</b> Por si me pasa algo: enterré lo que me salvó la vida cerca de la cueva. En mi mapa, cada cuadro son cien pasos. " +
                     "<b>Desde la X de la cueva: un cuadro al sur y dos al oeste.</b> Cava allí.</p>"
  };
  var DIARIO =
    "<p><b>Día 3.</b> Me llamo Elías Montero. Si alguien encuentra esto, es que yo ya no estoy en la isla, para bien o para mal. Mi barco, el <i>Gaviota</i>, se hundió al sur de aquí en septiembre de 1998.</p>" +
    "<p><b>Día 40.</b> Al norte hay un faro abandonado y, cerca, un búnker militar con una puerta de acero. Tiene un candado de cuatro números. <b>El mismo año que está grabado en la campana del faro</b> lo encontré escrito en las paredes del búnker.</p>" +
    "<p><b>Día 158.</b> ¡Dentro del búnker hay una radio! Hay una frecuencia en la que siempre contesta alguien muy deprisa. <b>No me fío.</b> La única segura es la de socorro marítimo; la grabé en la tapa de mi cantimplora.</p>" +
    "<p><i>[Aquí faltan varias hojas: alguien las arrancó con mucho cuidado.]</i></p>" +
    "<p><b>Día 211.</b> He perdido la cantimplora en la <b>laguna</b> del sur. He escondido las hojas importantes: una en lo alto del faro, otra en la cabaña del fondo del poblado y la última, con lo que más me importa, en el búnker. Te dejo mi mapa en la otra página.</p><p><i>— E. M.</i></p>";
  var FINALES = { deriva: "A la deriva", rescate: "El humo", herido: "La herida", balsa: "Tierra a la vista", trampa: "La señal equivocada", secreto: "La voz de la radio", ahogado: "Bajo el agua" };

  function icono(nombre) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONOS[nombre] || "") + "</svg>"; }

  /* ---------------------------------------------------------- avisos */
  function toast(titulo, texto, iconoNombre, clase) {
    var caja = $(".avisos");
    if (!caja) return;
    var t = document.createElement("div");
    t.className = "toast" + (clase ? " " + clase : "");
    t.innerHTML = (iconoNombre ? icono(iconoNombre) : "") + "<div><b>" + titulo + "</b>" + texto + "</div>";
    caja.appendChild(t);
    setTimeout(function () { t.remove(); }, 4800);
  }

  /* ---------------------------------------------------------- mochila */
  var puedeViajar = !body.dataset.final && pagina !== "index";
  var USOS = {
    cuerda: "Imprescindible para atar una balsa que aguante.",
    cuchillo: "Saca chispas, hace palanca… y te defiende.",
    bengala: "Para que un barco te vea de cerca. Solo tienes una.",
    diario: "El diario de Elías Montero. Puedes releerlo en el bloc (pestaña «Diario de Elías»).",
    mapa: "Pulsa aquí para viajar a los lugares que ya has descubierto.",
    cantimplora: "En la tapa, unos números grabados a cuchillo: 2182.",
    botiquin: "Te salvará una vez de una herida grave."
  };
  function pintarMochila(nuevos) {
    var m = $(".mochila");
    if (!m) return;
    var n = ORDEN.filter(function (o) { return estado.inv.indexOf(o) !== -1; }).length;
    m.innerHTML = ORDEN.map(function (o) {
      var tiene = estado.inv.indexOf(o) !== -1;
      var viaja = tiene && o === "mapa" && puedeViajar;
      return '<div class="objeto' + (tiene ? " tiene" : " vacio") + (viaja ? " viajar" : "") + (nuevos.indexOf(o) !== -1 ? " nuevo" : "") + '"' +
        (viaja ? ' tabindex="0" role="button"' : "") + ">" + icono(o) + '<div class="obj-texto"><b class="nombre">' + (tiene ? OBJETOS[o] : "???") + "</b>" +
        '<span class="uso">' + (tiene ? (viaja ? USOS.mapa : (USOS[o] || "")) : "Aún no lo has encontrado.") + "</span></div></div>";
    }).join("") + (n ? "" : '<p class="mochila-vacia">Tu mochila está vacía. Explora la isla.</p>');
    $$("[data-mochila-hud]").forEach(function (e) { e.textContent = n + "/" + ORDEN.length; });
    if (nuevos.length) {
      $$('[data-abrir="mochila"]').forEach(function (b) { b.classList.remove("destella-btn"); void b.offsetWidth; b.classList.add("destella-btn"); });
    }
  }

  var nuevos = [];
  (body.dataset.gana || "").split(",").filter(Boolean).forEach(function (o) {
    if (anade("inv", o)) nuevos.push(o);
  });
  pintarMochila(nuevos);
  nuevos.forEach(function (o, i) {
    setTimeout(function () { toast("¡Objeto conseguido!", OBJETOS[o], o); }, 900 + i * 700);
  });

  /* ---------------------------------------------------------- requisitos: objetos que abren (o cierran) caminos */
  function tiene(o) { return estado.inv.indexOf(o) !== -1; }
  function conseguir(o, conAviso) {
    if (!anade("inv", o)) return false;
    guardar(); pintarMochila([o]); aplicarRequisitos();
    if (conAviso !== false) toast("¡Objeto conseguido!", OBJETOS[o], o);
    sonar("bien");
    return true;
  }
  function gastar(o) {
    var i = estado.inv.indexOf(o);
    if (i === -1) return;
    estado.inv.splice(i, 1); guardar(); pintarMochila([]); aplicarRequisitos();
  }
  function aplicarRequisitos() {
    $$("[data-con]").forEach(function (e) { e.hidden = !tiene(e.dataset.con); });
    $$("[data-sin]").forEach(function (e) { e.hidden = tiene(e.dataset.sin); });
    if (typeof numerarOpciones === "function") numerarOpciones();
    $$("[data-requiere]").forEach(function (e) {
      var o = e.dataset.requiere, falta = !tiene(o), aviso = $(".requisito", e);
      e.classList.toggle("bloqueada", falta);
      var objetivo = e.matches("a, form") ? e : $("a, button", e);
      if (objetivo) objetivo.setAttribute("aria-disabled", falta ? "true" : "false");
      if (falta && !aviso) {
        aviso = document.createElement("span");
        aviso.className = "requisito";
        aviso.innerHTML = icono(o) + "Necesitas: " + OBJETOS[o];
        if (e.matches("li")) $(".decision", e).insertBefore(aviso, $(".flecha", e));
        else (e.matches("form") ? $("button", e) : e).appendChild(aviso);
      } else if (!falta && aviso) {
        aviso.remove();
      }
    });
    $$("[data-coger]").forEach(function (b) {
      if (tiene(b.dataset.coger)) { b.disabled = true; b.textContent = "Ya llevas: " + OBJETOS[b.dataset.coger]; }
    });
  }
  function avisarBloqueo(el) {
    var req = el.closest("[data-requiere]");
    el.classList.remove("rechazo"); void el.offsetWidth; el.classList.add("rechazo");
    toast("Te falta algo", "Necesitas: " + OBJETOS[req.dataset.requiere], req.dataset.requiere);
    sonar("mal");
  }
  aplicarRequisitos();

  $$("[data-coger]").forEach(function (b) {
    b.addEventListener("click", function () { conseguir(b.dataset.coger); });
  });

  // Objetos que se gastan al llegar a una escena (p. ej. la bengala en el rescate)
  (body.dataset.gasta || "").split(",").filter(Boolean).forEach(function (o) {
    if (tiene(o)) setTimeout(function () { gastar(o); toast("Objeto usado", OBJETOS[o] + " ya no está en tu mochila.", o); }, 2400);
  });

  /* ---------------------------------------------------------- fallos y pistas suaves */
  if (!estado.fallos || typeof estado.fallos !== "object") estado.fallos = {};
  function fallar(reto) { estado.fallos[reto] = (estado.fallos[reto] || 0) + 1; guardar(); pistasSuaves(); }
  function pistasSuaves() {
    $$(".pista-suave").forEach(function (e) {
      var ver = (estado.fallos[e.dataset.reto] || 0) >= 3;          // la pista suave aparece al tercer fallo
      if (ver && e.hidden) { e.hidden = false; e.classList.add("aparece"); }
    });
  }
  if (body.dataset.fallo) estado.fallos[body.dataset.fallo] = (estado.fallos[body.dataset.fallo] || 0) + 1;
  pistasSuaves();

  /* ---------------------------------------------------------- visitas y finales */
  var esMeta = !!body.dataset.meta;                 // árbol y álbum: no son escenas de la historia
  if (!esMeta) anade("visitadas", pagina);
  if (!esMeta) anade("recorrido", pagina);
  if (!esMeta && pagina !== "index" && estado.camino[estado.camino.length - 1] !== pagina) {
    estado.camino.push(pagina);
    if (estado.camino.length > 80) estado.camino = estado.camino.slice(-80);
  }          // lugares de ESTA partida (las visitas globales siguen en «visitadas»)
  if (!esMeta && pagina !== "index" && !body.dataset.final) estado.ultima = pagina + ".html";
  var fin = body.dataset.final;
  if (fin === "herido" && tiene("botiquin") && estado.ultima) {
    fin = null;                                       // el botiquín evita este final
    gastar("botiquin");
    estado.botiquinUsado = true;
    var lugarSeguro = estado.recorrido.indexOf("cueva") !== -1 ? "cueva.html" : "playa.html";
    var relato = $(".relato");
    $$(".relato > *").forEach(function (e) { e.hidden = true; });
    var salva = document.createElement("section");
    salva.className = "salvado";
    salva.innerHTML = '<div class="aviso"><b>¡Espera! El botiquín de Elías.</b> Cuando la herida empieza a ponerse fea, abres la caja blanca: ' +
      "yodo para limpiarla, vendas limpias y unas pastillas para la fiebre. Pasas dos días tumbado, pero el tercero te levantas. " +
      "<b>Elías te ha salvado la vida.</b> El botiquín se ha gastado: la próxima vez no habrá segunda oportunidad.</div>" +
      '<nav class="decisiones"><h2>Sigues vivo</h2><ol><li><a class="decision" href="' + lugarSeguro +
      '"><span class="tecla">1</span><span class="texto">' + (lugarSeguro === "cueva.html" ? "Recuperarte en la cueva de Elías" : "Recuperarte en la playa") + '</span><span class="flecha">&#10148;</span></a></li></ol></nav>';
    relato.insertBefore(salva, relato.firstChild);
    $(".hero h1").textContent = "Una segunda oportunidad";
    var et = $(".hero .etiqueta"); if (et) et.textContent = "El botiquín de Elías";
    document.title = "Naufragio · Una segunda oportunidad";
  }
  if (fin) estado.ultima = null;        // la partida ha terminado: ya no hay «Continuar»
  if (fin && anade("finales", fin)) {
    setTimeout(function () {
      toast("Final desbloqueado", FINALES[fin] + " · " + estado.finales.length + " de 7", null, "final");
    }, 1300);
  }
  if (fin && (fin === "secreto" || fin === "balsa" || fin === "rescate")) confeti(fin === "secreto");
  guardar();
  $$("[data-finales]").forEach(function (e) { e.textContent = estado.finales.length; });
  var TOTAL = +body.dataset.total || 39;
  $$("[data-visitadas]").forEach(function (e) { e.textContent = Math.min(estado.visitadas.length, TOTAL); });

  function confeti(secreto) {
    var colores = secreto ? ["#b48cff", "#ffd23f", "#ffffff"] : ["#ffd23f", "#6ccf7f", "#22b3b0", "#e4572e"];
    for (var i = 0; i < 70; i++) {
      var c = document.createElement("span");
      c.className = "chispa";
      c.style.left = Math.random() * 100 + "vw";
      c.style.background = colores[i % colores.length];
      c.style.animationDuration = 2.5 + Math.random() * 3 + "s";
      c.style.animationDelay = 0.6 + Math.random() * 1.5 + "s";
      body.appendChild(c);
      setTimeout(c.remove.bind(c), 8000);
    }
  }

  /* ---------------------------------------------------------- portada */
  if (pagina === "index") {
    $$(".final-carta").forEach(function (c) {
      if (estado.finales.indexOf(c.dataset.final) !== -1) {
        c.classList.add("conseguido");
        var a = $("a", c); if (a) a.removeAttribute("tabindex");
      }
    });
    var cont = $(".continuar");
    if (cont && estado.ultima) { cont.href = estado.ultima; cont.hidden = false; }
    var reini = $(".reiniciar");
    if (reini) reini.addEventListener("click", function () {
      if (reini.dataset.confirmar) {
        estado = { inv: [], pistas: [], visitadas: ["index"], recorrido: [], camino: [], finales: [], logros: [], wilsons: [], fallos: {}, bloc: "", sonido: estado.sonido };
        guardar();
        location.reload();
      } else {
        reini.dataset.confirmar = "1";
        reini.textContent = "¿Seguro? Pulsa otra vez";
        setTimeout(function () { delete reini.dataset.confirmar; reini.textContent = "Borrar progreso"; }, 3500);
      }
    });
  }

  /* ---------------------------------------------------------- aparición de párrafos */
  var parrafos = $$(".parrafo");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); }
      });
    }, { threshold: 0.15 });
    parrafos.forEach(function (p, i) { p.style.transitionDelay = Math.min(i, 4) * 0.12 + "s"; io.observe(p); });
  } else {
    parrafos.forEach(function (p) { p.classList.add("visible"); });
  }

  /* ---------------------------------------------------------- partida nueva */
  function nuevaPartida() {
    estado.inv = [];
    estado.recorrido = [];
    estado.fallos = {};
    estado.pistas = [];
    estado.bloc = "";
    estado.ultima = null;
    estado.tutorialBloc = false;
    estado.camino = [];
    estado.puntos = {};
    estado.botiquinUsado = false;
    guardar();
  }

  /* ---------------------------------------------------------- transiciones entre escenas */
  function ir(url, espera) {
    setTimeout(function () {
      body.classList.add("saliendo");
      setTimeout(function () { location.href = url; }, 330);
    }, espera || 0);
  }
  document.addEventListener("click", function (ev) {
    var bloq = ev.target.closest(".bloqueada");
    if (bloq) { ev.preventDefault(); ev.stopImmediatePropagation(); avisarBloqueo(bloq); return; }
    var a = ev.target.closest("a[href]");
    if (!a || ev.defaultPrevented || ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey || a.target) return;
    var href = a.getAttribute("href");
    // «Ver todos los finales»: abre la ventana «Mis finales» (la portada ya no tiene esa sección)
    if (/#finales$/.test(href)) { ev.preventDefault(); abrirFinales(); return; }
    if (!/\.html(#.*)?$/.test(href) || a.closest(".materiales")) return;
    ev.preventDefault();
    if (a.closest("[data-nueva]")) {
      if (pagina === "index" && estado.ultima && !a.dataset.confirmado) {
        a.dataset.confirmado = "1";
        var txtN = $(".texto", a), antes = txtN.textContent;
        txtN.innerHTML = "<b>¿Empezar de cero?</b> Perderás tu mochila y tus notas. Pulsa otra vez para confirmar (o usa «Continuar»).";
        sonar("mal");
        setTimeout(function () { delete a.dataset.confirmado; txtN.textContent = antes; }, 5000);
        return;
      }
      nuevaPartida();
    }
    ir(href);
  });
  document.addEventListener("submit", function (ev) {
    var f = ev.target;
    if (f.classList.contains("bloqueada")) { ev.preventDefault(); avisarBloqueo(f); return; }
    if (f.classList.contains("caja") || ev.defaultPrevented) return;
    ev.preventDefault();
    ir(f.getAttribute("action"));
  });

  /* ---------------------------------------------------------- teclado */
  document.addEventListener("keydown", function (ev) {
    var t = ev.target;
    if (t.matches && t.matches("input, textarea")) { if (ev.key === "Escape" && bloc && !bloc.classList.contains("plegado")) { alternarBloc(false); t.blur(); } return; }
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    var n = parseInt(ev.key, 10);
    if (n >= 1 && n <= 9) {
      var opciones = $$(".decisiones .decision, .decisiones .boton-accion").filter(function (o) { return !o.closest("[hidden]"); });
      var el = opciones[n - 1];
      if (el) { ev.preventDefault(); el.focus(); el.click(); }
    } else if (ev.key === "n" || ev.key === "N" || ev.key === "c" || ev.key === "C") {
      ev.preventDefault(); alternarBloc();
    } else if (ev.key === "Escape" && bloc && !bloc.classList.contains("plegado")) {
      alternarBloc(false);
    } else if (ev.key === "s" || ev.key === "S") {
      alternarSonido();
    }
  });

  /* ---------------------------------------------------------- bloc de notas (lo escribe el jugador) */
  var dlg = $("dialog.cuaderno");
  if (dlg) dlg.addEventListener("click", function (ev) { if (ev.target === dlg) dlg.close(); });
  if (typeof estado.bloc !== "string") estado.bloc = "";
  var bloc = $(".bloc"), areaBloc = bloc ? $("textarea", bloc) : null, btnApuntar = $(".apuntar");
  var titulo = ($(".hero h1") || {}).textContent || "";

  function pintarPestanas() {
    if (!bloc) return;
    var diario = $('.tab[data-tab="diario"]', bloc), mochila = $('.tab[data-tab="mochila"]', bloc);
    var hojas = ["hoja-faro", "hoja-poblado", "hoja-taquilla"].filter(tiene);
    diario.innerHTML = tiene("diario")
      ? '<div class="diario-copia">' + DIARIO + "</div>" +
        (hojas.length ? "<h3>Hojas sueltas que has recuperado</h3>" + hojas.map(function (h) { return '<div class="diario-copia suelta">' + HOJAS[h] + "</div>"; }).join("")
                      : '<p class="vacio">Todavía no has encontrado ninguna de las hojas arrancadas.</p>') +
        '<p class="vacio">Ojo: lo que veas por la isla (campanas, paredes, libros…) no se copia solo. Eso tienes que apuntarlo tú.</p>'
      : '<p class="vacio">Aún no tienes el diario de Elías.</p>' +
        (hojas.length ? hojas.map(function (h) { return '<div class="diario-copia suelta">' + HOJAS[h] + "</div>"; }).join("") : "");
    mochila.innerHTML = estado.inv.length
      ? "<ul>" + estado.inv.map(function (o) { return "<li>" + icono(o) + " " + OBJETOS[o] + "</li>"; }).join("") + "</ul>"
      : '<p class="vacio">Tu mochila está vacía.</p>';
    mochila.insertAdjacentHTML("beforeend", "<p class=\"progreso-bloc\">Finales: <b>" + estado.finales.length + " de 7</b> · Escenas visitadas: <b>" +
      Math.min(estado.visitadas.length, +body.dataset.total || 39) + " de " + (+body.dataset.total || 39) + "</b></p>");
  }
  // El bloc está SIEMPRE visible: desplegado o plegado (tira lateral en ordenador, barra inferior en el móvil).
  var movil = function () { return window.innerWidth < 1000; };
  function previa() {
    var el = bloc && $(".nota-previa", bloc);
    if (!el) return;
    var lineas = (estado.bloc || "").split("\n").filter(function (l) { return l.trim(); });
    el.textContent = lineas.length ? lineas[lineas.length - 1] : "Aún no has apuntado nada";
  }
  function alternarBloc(abrir, enfocar) {
    if (!bloc) return;
    if (abrir === undefined) abrir = bloc.classList.contains("plegado");
    bloc.classList.toggle("plegado", !abrir);
    body.classList.toggle("bloc-plegado", !abrir);
    $$('[data-abrir="bloc"]').forEach(function (b) { b.classList.toggle("activo", abrir); });
    var boton = $(".cerrar-bloc", bloc);
    boton.innerHTML = abrir ? "&#8211;" : "+";
    boton.setAttribute("aria-label", abrir ? "Plegar el bloc" : "Desplegar el bloc");
    if (abrir) {
      pintarPestanas();
      if (enfocar !== false) setTimeout(function () { areaBloc.focus(); areaBloc.setSelectionRange(areaBloc.value.length, areaBloc.value.length); areaBloc.scrollTop = areaBloc.scrollHeight; }, 50);
    }
    if (!movil()) { estado.blocPlegado = !abrir; guardar(); }
  }
  if (bloc) {
    areaBloc.value = estado.bloc;
    var guardarBloc;
    areaBloc.addEventListener("input", function () {
      estado.bloc = areaBloc.value;
      clearTimeout(guardarBloc); guardarBloc = setTimeout(guardar, 300);
    });
    $(".cerrar-bloc", bloc).addEventListener("click", function (ev) { ev.stopPropagation(); alternarBloc(); });
    $("header", bloc).addEventListener("click", function () { if (bloc.classList.contains("plegado")) alternarBloc(true); });
    $$(".pestanas button", bloc).forEach(function (b) {
      b.addEventListener("click", function () {
        $$(".pestanas button", bloc).forEach(function (x) { x.classList.toggle("activa", x === b); });
        $$(".tab", bloc).forEach(function (t) { t.hidden = t.dataset.tab !== b.dataset.tab; });
        pintarPestanas();
      });
    });
    $$('[data-abrir="bloc"]').forEach(function (b) { b.addEventListener("click", function () { alternarBloc(); }); });
    bloc.hidden = false;
    body.classList.add("con-bloc");
    // Empieza plegado (en ordenador, tira lateral; en el móvil, barra inferior). Si lo despliegas, se recuerda.
    alternarBloc(movil() ? false : estado.blocPlegado === false, false);   // por defecto, plegado
    previa();
    areaBloc.addEventListener("input", previa);
  }
  function apuntar(texto) {
    texto = texto.replace(/\s+/g, " ").trim();
    if (!texto) return;
    estado.bloc = (estado.bloc ? estado.bloc.replace(/\s+$/, "") + "\n" : "") + "• [" + new Date().toTimeString().slice(0, 5) + "] «" + texto + "» (" + titulo + ")";
    guardar();
    if (areaBloc) { areaBloc.value = estado.bloc; areaBloc.scrollTop = areaBloc.scrollHeight; }
    previa();
    if (bloc) { bloc.classList.toggle("destello", false); void bloc.offsetWidth; bloc.classList.toggle("destello", true); }
    toast("Apuntado en tu bloc", "«" + (texto.length > 60 ? texto.slice(0, 57) + "…" : texto) + "»", "diario");
    var b = $('[data-abrir="bloc"]'); if (b) { b.classList.remove("aviso-pista"); void b.offsetWidth; b.classList.add("aviso-pista"); }
  }
  // «Apuntar»: aparece al seleccionar texto de la historia
  if (btnApuntar) {
    var seleccion = "";
    var revisar = function () {
      var sel = window.getSelection(), txt = sel ? sel.toString().trim() : "";
      var dentro = sel && sel.rangeCount && sel.anchorNode && sel.anchorNode.parentElement &&
                   sel.anchorNode.parentElement.closest(".relato, .hero-texto") && !sel.anchorNode.parentElement.closest(".decisiones");
      if (txt.length >= 2 && txt.length <= 400 && dentro) {
        var r = sel.getRangeAt(0).getBoundingClientRect();
        seleccion = txt;
        btnApuntar.hidden = false;
        btnApuntar.style.left = Math.max(8, Math.min(window.innerWidth - 140, r.left + r.width / 2 - 60)) + "px";
        btnApuntar.style.top = Math.max(60, r.top - 48) + window.scrollY + "px";
      } else {
        btnApuntar.hidden = true;
      }
    };
    document.addEventListener("mouseup", function (ev) { if (ev.target !== btnApuntar) setTimeout(revisar, 10); });
    document.addEventListener("keyup", function (ev) { if (ev.shiftKey || ev.key === "Shift") revisar(); });
    document.addEventListener("selectionchange", function () { if (!window.getSelection().toString().trim()) btnApuntar.hidden = true; });
    document.addEventListener("touchend", function () { setTimeout(revisar, 300); });
    btnApuntar.addEventListener("mousedown", function (ev) { ev.preventDefault(); });
    btnApuntar.addEventListener("click", function () {
      apuntar(seleccion);
      btnApuntar.hidden = true;
      window.getSelection().removeAllRanges();
    });
  }
  // Tutorial: la primera vez que se juega (globos de cómic que señalan lo importante)
  if (!estado.tutorialVisto && pagina === "playa") {
    var PASOS = [
      ['[data-abrir="mochila"]', "Tu <b>mochila</b> (tecla M). Aquí se guarda lo que encuentres, con para qué sirve cada cosa. Algunos caminos solo se abren con el objeto adecuado."],
      ['[data-abrir="bloc"]', "Tu <b>bloc de notas</b> (tecla N). Nadie va a apuntar las pistas por ti: <b>selecciona cualquier frase</b> de la historia y pulsa «Apuntar»."],
      [".hero-marco", "&#128269; <b>Las viñetas se exploran.</b> Pasa el ratón por el dibujo y pulsa lo que brille: hay pistas y objetos que solo encontrarás ahí."],
      [".decisiones", "Para decidir, pulsa una opción o usa las teclas <b>1, 2, 3</b>."],
      ['[data-sonido]', "Activa el <b>sonido</b> (tecla S) para meterte de lleno en la isla. ¡Suerte, náufrago!"]
    ];
    var pasoT = 0, globoTuto = document.createElement("div");
    globoTuto.className = "tutorial";
    body.appendChild(globoTuto);
    var mostrarPaso = function () {
      var objetivo = $(PASOS[pasoT][0]);
      $$(".tuto-foco").forEach(function (e) { e.classList.remove("tuto-foco"); });
      if (objetivo) { objetivo.classList.add("tuto-foco"); objetivo.scrollIntoView({ block: "center", behavior: "smooth" }); }
      globoTuto.innerHTML = '<p>' + PASOS[pasoT][1] + '</p><div class="tuto-botones"><button type="button" class="tuto-saltar">Saltar</button>' +
        '<button type="button" class="tuto-sig">' + (pasoT < PASOS.length - 1 ? "Siguiente (" + (pasoT + 1) + "/" + PASOS.length + ")" : "¡A jugar!") + "</button></div>";
      setTimeout(function () {
        var r = objetivo ? objetivo.getBoundingClientRect() : { left: innerWidth / 2, bottom: 120, width: 0 };
        globoTuto.style.left = Math.max(12, Math.min(innerWidth - 340, r.left + r.width / 2 - 160)) + "px";
        globoTuto.style.top = Math.min(innerHeight - 190, r.bottom + 14) + "px";
      }, objetivo ? 450 : 0);
      $(".tuto-sig", globoTuto).onclick = function () { pasoT++; if (pasoT >= PASOS.length) cerrarT(); else mostrarPaso(); };
      $(".tuto-saltar", globoTuto).onclick = cerrarT;
    };
    var cerrarT = function () {
      $$(".tuto-foco").forEach(function (e) { e.classList.remove("tuto-foco"); });
      globoTuto.remove(); estado.tutorialVisto = true; guardar();
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    setTimeout(mostrarPaso, 1200);
  }

  /* ---------------------------------------------------------- sonido ambiente (generado con Web Audio) */
  var audio = null;
  var AMBIENTES = {
    mar:      { filtro: 600,  q: 0.7, vol: 0.22, ola: 0.11, ritmo: 0.12 },
    tormenta: { filtro: 1400, q: 0.5, vol: 0.30, ola: 0.10, ritmo: 0.25 },
    lluvia:   { filtro: 2600, q: 0.4, vol: 0.16, ola: 0.03, ritmo: 0.6 },
    selva:    { filtro: 3200, q: 1.2, vol: 0.06, ola: 0.02, ritmo: 0.3, pajaros: true },
    cueva:    { filtro: 260,  q: 2.0, vol: 0.20, ola: 0.04, ritmo: 0.05, gotas: true },
    fuego:    { filtro: 900,  q: 0.8, vol: 0.10, ola: 0.05, ritmo: 1.8 },
    radio:    { filtro: 3000, q: 0.3, vol: 0.06, ola: 0.03, ritmo: 2.5 }
  };
  function crearAudio() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    var ctx = new AC();
    var amb = AMBIENTES[body.dataset.amb] || AMBIENTES.mar;
    var len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0), ult = 0;
    for (var i = 0; i < len; i++) { var w = Math.random() * 2 - 1; ult = (ult + 0.02 * w) / 1.02; d[i] = ult * 3.5; }
    var ruido = ctx.createBufferSource(); ruido.buffer = buf; ruido.loop = true;
    var filtro = ctx.createBiquadFilter(); filtro.type = "lowpass"; filtro.frequency.value = amb.filtro; filtro.Q.value = amb.q;
    var gan = ctx.createGain(); gan.gain.value = amb.vol;
    var lfo = ctx.createOscillator(); lfo.frequency.value = amb.ritmo;
    var lfoGan = ctx.createGain(); lfoGan.gain.value = amb.ola;
    lfo.connect(lfoGan).connect(gan.gain);
    var maestro = ctx.createGain(); maestro.gain.value = 0;
    ruido.connect(filtro).connect(gan).connect(maestro).connect(ctx.destination);
    ruido.start(); lfo.start();
    maestro.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.5);
    var a = { ctx: ctx, maestro: maestro, extra: null, radio: null };
    function pio() {
      if (!a.ctx || ctx.state !== "running") return;
      var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime, f = 2200 + Math.random() * 1800;
      o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.4, t + 0.08);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.025, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(g).connect(maestro); o.start(t); o.stop(t + 0.2);
    }
    function gota() {
      if (!a.ctx || ctx.state !== "running") return;
      var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime, f = 900 + Math.random() * 700;
      o.type = "sine"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.5, t + 0.12);
      g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      o.connect(g).connect(maestro); o.start(t); o.stop(t + 0.3);
    }
    if (amb.pajaros) a.extra = setInterval(function () { if (Math.random() < 0.5) { pio(); setTimeout(pio, 140); } }, 1300);
    if (amb.gotas) a.extra = setInterval(function () { if (Math.random() < 0.6) gota(); }, 900);
    return a;
  }
  function pintarSonido() {
    $$("[data-sonido]").forEach(function (b) {
      b.classList.toggle("activo", !!estado.sonido);
      b.firstChild.textContent = estado.sonido ? "🔊" : "🔇";
    });
  }
  function alternarSonido() {
    estado.sonido = !estado.sonido; guardar(); pintarSonido();
    if (estado.sonido) {
      if (!audio) audio = crearAudio(); else audio.ctx.resume();
    } else if (audio) {
      audio.ctx.suspend();
    }
  }
  $$("[data-sonido]").forEach(function (b) { b.addEventListener("click", alternarSonido); });
  pintarSonido();
  if (estado.sonido) {
    // El navegador solo deja sonar el audio tras una interacción: arrancamos con la primera.
    var arrancar = function () {
      if (estado.sonido && !audio) audio = crearAudio();
      document.removeEventListener("pointerdown", arrancar); document.removeEventListener("keydown", arrancar);
    };
    document.addEventListener("pointerdown", arrancar); document.addEventListener("keydown", arrancar);
  }
  function sonar(tipo) {
    if (!estado.sonido || !audio) return;
    var ctx = audio.ctx, t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    var cfg = { clic: [1200, 0.04, 0.05, "square"], bien: [660, 0.5, 0.12, "triangle"], mal: [140, 0.5, 0.18, "sawtooth"] }[tipo];
    o.type = cfg[3]; o.frequency.setValueAtTime(cfg[0], t);
    if (tipo === "bien") o.frequency.linearRampToValueAtTime(990, t + 0.25);
    g.gain.setValueAtTime(cfg[2], t); g.gain.exponentialRampToValueAtTime(0.0001, t + cfg[1]);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + cfg[1] + 0.05);
  }

  /* ---------------------------------------------------------- cuenta atrás (jabalí) */
  var tiempo = parseInt(body.dataset.tiempo, 10);                 // segundos ya ajustados en gen_ia.py (jabalí 10, tormenta 8)
  var ca = $(".cuenta-atras");
  if (tiempo && ca) {
    ca.hidden = false;
    var barra = $(".barra", ca), seg = $(".segundos", ca), inicio = null, pausado = 0, ultimaPausa = null, terminado = false;
    var paso = function (ahora) {
      if (terminado) return;
      if (inicio === null) inicio = ahora;
      if (document.hidden) { ultimaPausa = ultimaPausa || ahora; requestAnimationFrame(paso); return; }
      if (ultimaPausa) { pausado += ahora - ultimaPausa; ultimaPausa = null; }
      var resto = Math.max(0, tiempo - (ahora - inicio - pausado) / 1000);
      barra.style.transform = "scaleX(" + resto / tiempo + ")";
      seg.textContent = resto > 0 ? (body.dataset.aviso || "¡Decide ya!") + " " + Math.ceil(resto) + " s" : "¡Demasiado tarde!";
      if (resto <= 0) { terminado = true; sonar("mal"); ir(body.dataset.destino, 600); return; }
      requestAnimationFrame(paso);
    };
    // La cuenta atrás no empieza hasta que el jugador pulsa «¡Comenzar!» (así puede leer y prepararse)
    seg.textContent = (body.dataset.aviso || "¡Decide ya!") + " " + tiempo + " s";
    var accionesCA = $(".acciones", ca.parentNode);
    if (accionesCA) accionesCA.hidden = true;
    var inicioCA = document.createElement("div");
    inicioCA.className = "comenzar";
    inicioCA.innerHTML = "<p>Tendrás <b>" + tiempo + " segundos</b> para decidir. Lee bien la escena y, cuando estés listo…</p>" +
      '<button type="button" class="boton-accion boton-comenzar">¡Comenzar!</button>';
    ca.parentNode.insertBefore(inicioCA, ca);
    $(".boton-comenzar", inicioCA).addEventListener("click", function () {
      inicioCA.remove();
      if (accionesCA) { accionesCA.hidden = false; accionesCA.classList.add("aparece"); }
      sonar("clic");
      requestAnimationFrame(paso);
    });
    document.addEventListener("click", function (e) { if (e.target.closest(".decisiones") && !e.target.closest(".comenzar")) terminado = true; });
    document.addEventListener("submit", function () { terminado = true; });
  }

  /* ---------------------------------------------------------- prueba del fuego (arrastrar y soltar) */
  var foso = $(".foso");
  if (foso) {
    var elegir = function (mat) {
      if (mat.classList.contains("bloqueada")) { avisarBloqueo(mat); return; }
      if (foso.dataset.usado) return;
      foso.dataset.usado = "1";
      var ef = mat.dataset.efecto;
      if (ef === "bengala") gastar("bengala");
      foso.classList.remove("encima");
      foso.classList.add(ef === "humo" ? "humo" : ef);
      $("em", foso).textContent = ef === "fuego" ? "¡Prende!" : ef === "humo" ? "Solo sale humo…" : "¡La bengala estalla en tu mano!";
      sonar(ef === "fuego" ? "bien" : "mal");
      ir(mat.getAttribute("href"), 1600);
    };
    $$(".material").forEach(function (m) {
      m.addEventListener("click", function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        if (!m.classList.contains("bloqueada")) foso.scrollIntoView({ behavior: "smooth", block: "center" });
        elegir(m);
      });
      m.addEventListener("dragstart", function (ev) {
        if (m.classList.contains("bloqueada")) { ev.preventDefault(); avisarBloqueo(m); return; }
        ev.dataTransfer.setData("text/plain", m.getAttribute("href"));
        ev.dataTransfer.effectAllowed = "move";
        m.classList.add("arrastrando");
      });
      m.addEventListener("dragend", function () { m.classList.remove("arrastrando"); });
    });
    foso.addEventListener("dragover", function (ev) { ev.preventDefault(); foso.classList.add("encima"); });
    foso.addEventListener("dragleave", function () { foso.classList.remove("encima"); });
    foso.addEventListener("drop", function (ev) {
      ev.preventDefault();
      var href = ev.dataTransfer.getData("text/plain");
      var mat = $$(".material").filter(function (m) { return m.getAttribute("href") === href; })[0];
      if (mat) elegir(mat);
    });
  }

  /* ---------------------------------------------------------- cajas de texto (candado y radio) */
  $$("form.caja").forEach(function (f) {
    var input = f.respuesta, msg = $(".mensaje", f), candado = $(".candado", f.parentNode), esCandado = !!candado;
    var nCifras = $$(".cifra", f.parentNode).length || 4;
    var cifras = $$(".cifra", f.parentNode);

    function valor() { return (input.value || "").replace(/[^0-9]/g, ""); }

    if (esCandado) {
      var pintar = function () {
        var v = (valor() + "0000").slice(0, nCifras);
        cifras.forEach(function (c, i) { if (c.textContent !== v[i]) { c.textContent = v[i]; c.classList.remove("gira"); void c.offsetWidth; c.classList.add("gira"); } });
      };
      $$(".rueda").forEach(function (r) {
        var i = +r.dataset.i;
        var mover = function (d) {
          var v = (valor() + "0000").slice(0, nCifras).split("");
          v[i] = String((+v[i] + d + 10) % 10);
          input.value = v.join(""); pintar(); sonar("clic");
        };
        $(".sube", r).addEventListener("click", function () { mover(1); });
        $(".baja", r).addEventListener("click", function () { mover(-1); });
        r.addEventListener("wheel", function (ev) { ev.preventDefault(); mover(ev.deltaY < 0 ? 1 : -1); }, { passive: false });
      });
      input.addEventListener("input", pintar);
    } else {
      var lcd = $(".lcd-num"), aguja = $(".aguja"), dial = $(".dial"), medidor = $(".medidor i");
      var MIN = 1600, MAX = 3200, ang = 0, frec = MIN;
      var pintarRadio = function (desdeTexto) {
        if (desdeTexto) {
          var v = parseInt(valor(), 10);
          if (v >= MIN && v <= MAX) { frec = v; ang = (frec - MIN) / (MAX - MIN) * 300; }
        }
        lcd.textContent = frec;
        aguja.style.left = "calc(" + ((frec - MIN) / (MAX - MIN) * 100) + "% - 1px)";
        dial.style.transform = "rotate(" + ang + "deg)";
        var cerca = Math.max(0, 1 - Math.abs(frec - 2182) / 60);
        var ruido = Math.random() * 18;
        medidor.style.width = Math.max(4, cerca * 100 - ruido * (1 - cerca)) + "%";
        if (audio && estado.sonido) {
          if (!audio.radio) {
            var o = audio.ctx.createOscillator(), g = audio.ctx.createGain();
            o.type = "sine"; o.frequency.value = 1000; g.gain.value = 0;
            o.connect(g).connect(audio.ctx.destination); o.start();
            audio.radio = { o: o, g: g };
          }
          audio.radio.o.frequency.setTargetAtTime(400 + (frec - MIN) / 2, audio.ctx.currentTime, 0.05);
          audio.radio.g.gain.setTargetAtTime(0.02 + cerca * 0.05, audio.ctx.currentTime, 0.05);
        }
      };
      var arrastrando = false, ultimoAng = 0;
      var anguloPuntero = function (ev) {
        var r = dial.getBoundingClientRect();
        return Math.atan2(ev.clientY - (r.top + r.height / 2), ev.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
      };
      dial.addEventListener("pointerdown", function (ev) { arrastrando = true; ultimoAng = anguloPuntero(ev); dial.setPointerCapture(ev.pointerId); });
      dial.addEventListener("pointermove", function (ev) {
        if (!arrastrando) return;
        var a = anguloPuntero(ev), d = a - ultimoAng;
        if (d > 180) d -= 360; if (d < -180) d += 360;
        ultimoAng = a;
        ang = Math.max(0, Math.min(300, ang + d));
        frec = Math.round(MIN + ang / 300 * (MAX - MIN));
        input.value = frec; pintarRadio(false);
      });
      dial.addEventListener("pointerup", function () { arrastrando = false; });
      dial.addEventListener("wheel", function (ev) {
        ev.preventDefault();
        frec = Math.max(MIN, Math.min(MAX, frec + (ev.deltaY < 0 ? 1 : -1) * (ev.shiftKey ? 10 : 1)));
        ang = (frec - MIN) / (MAX - MIN) * 300; input.value = frec; pintarRadio(false);
      }, { passive: false });
      input.addEventListener("input", function () { pintarRadio(true); });
      setInterval(function () { pintarRadio(false); }, 400);
      pintarRadio(false);
    }

    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = valor();
      if (!v) { msg.className = "mensaje error"; msg.textContent = esCandado ? "Gira las ruedas o escribe " + (nCifras === 2 ? "dos" : "cuatro") + " cifras." : "Escribe una frecuencia o gira el dial."; input.focus(); return; }
      var bien = v === f.dataset.ok;
      if (esCandado) {
        if (bien && f.name === "candado" && !(estado.fallos.candado > 0)) document.dispatchEvent(new CustomEvent("naufragio:logro", { detail: "memoria" }));
        if (bien) { candado.classList.add("abierto"); msg.className = "mensaje"; msg.textContent = "¡Clic! El candado se abre."; sonar("bien"); }
        else { candado.classList.remove("error"); void candado.offsetWidth; candado.classList.add("error"); msg.className = "mensaje error"; msg.textContent = "El candado no cede…"; sonar("mal"); }
      } else {
        msg.className = "mensaje"; msg.textContent = "Transmitiendo en " + v + " kHz…"; sonar("clic");
      }
      if (!bien && !f.dataset.no) { fallar(f.name); input.select(); return; }   // la taquilla: se reintenta sin cambiar de página
      ir(bien ? f.dataset.si : f.dataset.no, esCandado ? 1300 : 1600);
    });
  });

  /* ---------------------------------------------------------- mapa de imágenes */
  var mapaImg = $(".mapa-marco img");
  if (mapaImg) {
    var svg = $(".mapa-capa"), rotulo = $(".mapa-rotulo"), NS = "http://www.w3.org/2000/svg";
    var areas = $$("map[name=isla] area");
    var originales = areas.map(function (a) { return a.coords; });
    var formas = areas.map(function (a) {
      var c = a.coords.split(",").map(Number), el;
      if (a.shape === "rect") { el = document.createElementNS(NS, "rect"); el.setAttribute("x", c[0]); el.setAttribute("y", c[1]); el.setAttribute("width", c[2] - c[0]); el.setAttribute("height", c[3] - c[1]); el.setAttribute("rx", 6); }
      else if (a.shape === "circle") { el = document.createElementNS(NS, "circle"); el.setAttribute("cx", c[0]); el.setAttribute("cy", c[1]); el.setAttribute("r", c[2]); }
      else { el = document.createElementNS(NS, "polygon"); el.setAttribute("points", a.coords); }
      el.setAttribute("class", "zona");
      svg.appendChild(el);
      return el;
    });
    // Marcas de lugares visitados y «estás aquí»
    var centros = {};
    areas.forEach(function (a) {
      if (centros[a.dataset.zona]) return;
      var c = a.coords.split(",").map(Number), x, y;
      if (a.shape === "circle") { x = c[0]; y = c[1]; }
      else if (a.shape === "rect") { x = (c[0] + c[2]) / 2; y = (c[1] + c[3]) / 2; }
      else { var xs = c.filter(function (_, i) { return i % 2 === 0; }), ys = c.filter(function (_, i) { return i % 2; }); x = xs.reduce(function (s, v) { return s + v; }) / xs.length; y = ys.reduce(function (s, v) { return s + v; }) / ys.length; }
      centros[a.dataset.zona] = [x, y];
    });
    Object.keys(centros).forEach(function (z) {
      var xy = centros[z];
      if (z === "cueva") {
        var onda = document.createElementNS(NS, "circle"); onda.setAttribute("cx", xy[0]); onda.setAttribute("cy", xy[1]); onda.setAttribute("r", 10); onda.setAttribute("class", "aqui-onda"); svg.appendChild(onda);
        var pto = document.createElementNS(NS, "circle"); pto.setAttribute("cx", xy[0]); pto.setAttribute("cy", xy[1]); pto.setAttribute("r", 5); pto.setAttribute("class", "aqui"); svg.appendChild(pto);
      } else if (estado.recorrido.indexOf(z) !== -1) {
        var g = document.createElementNS(NS, "g");
        g.innerHTML = '<circle class="visto" cx="' + (xy[0] + 22) + '" cy="' + (xy[1] - 18) + '" r="11"/><text class="visto-txt" x="' + (xy[0] + 22) + '" y="' + (xy[1] - 17) + '">✓</text>';
        svg.appendChild(g);
      }
    });
    var escala = function () {
      var k = mapaImg.clientWidth / 640;
      areas.forEach(function (a, i) { a.coords = originales[i].split(",").map(function (n) { return Math.round(n * k); }).join(","); });
    };
    var activar = function (i, si) {
      var z = areas[i].dataset.zona;
      areas.forEach(function (a, j) { if (a.dataset.zona === z) formas[j].classList.toggle("activa", si); });
      if (si) {
        var xy = centros[z], k = mapaImg.clientWidth / 640;
        rotulo.innerHTML = areas[i].alt + "<small>" + (estado.recorrido.indexOf(z) !== -1 && z !== "cueva" ? "Ya has estado aquí" : areas[i].dataset.sub) + "</small>";
        rotulo.style.left = xy[0] * k + "px"; rotulo.style.top = xy[1] * k + "px";
        rotulo.classList.add("visible");
        sonar("clic");
      } else {
        rotulo.classList.remove("visible");
      }
    };
    areas.forEach(function (a, i) {
      a.addEventListener("mouseenter", function () { activar(i, true); });
      a.addEventListener("mouseleave", function () { activar(i, false); });
      a.addEventListener("focus", function () { activar(i, true); });
      a.addEventListener("blur", function () { activar(i, false); });
    });
    if (mapaImg.complete) escala(); else mapaImg.addEventListener("load", escala);
    window.addEventListener("resize", escala);
  }

  /* ---------------------------------------------------------- minijuego: explorar el Albatros contra la marea */
  var barco = $(".barco");
  var datosBarco = $("#datos-barco");
  if (barco && datosBarco) {
    var D = JSON.parse(datosBarco.textContent);
    var TIEMPO = 50, BUSCAR = 1.3;                                  // segundos de marea y segundos que se tarda en rebuscar un punto
    var plano = $(".barco-plano", barco), vistaZona = $(".barco-zona", barco), puntosEl = $(".puntos", barco);
    var quedanEl = $(".quedan", barco), nivel = $(".nivel i", barco), res = $(".resultado", barco), salir = $(".salir-restos", barco);
    var decisionesR = $(".decisiones");
    var zonasPorId = {};
    D.zonas.forEach(function (z) { zonasPorId[z.id] = z; });

    // Reparto de objetos: cada uno en uno de sus escondites posibles (distintos entre sí)
    var pendientes = ["cuerda", "cuchillo", "bengala"].filter(function (o) { return !tiene(o); });
    var escondido = {}, usados = {};
    pendientes.forEach(function (o) {
      var libres = D.escondites[o].filter(function (e) { return !usados[e]; });
      var e = libres[Math.floor(Math.random() * libres.length)];
      usados[e] = true; escondido[e] = o;
    });
    var revisados = {};
    var empezado = false, acabado = false, inicioR = 0, pausaR = null, latido = null, zonaActual = null, buscando = false;

    var restante = function () { return empezado ? Math.max(0, TIEMPO - (performance.now() - inicioR) / 1000) : TIEMPO; };
    // Superficie del agua en el plano (en % desde arriba): empieza bajo el casco y sube hasta la cubierta
    var superficie = function (f) { return 92 - f * 70; };
    var inundada = function (z, f) { return superficie(f) < z.caja[1] + z.caja[3] / 2; };

    var terminar = function (texto, salvado) {
      acabado = true;
      if (latido) clearInterval(latido);
      $$("button", barco).forEach(function (b) { if (!b.classList.contains("salir-restos")) b.disabled = true; });
      barco.classList.add("cubierto");
      res.innerHTML = texto;
      salir.hidden = true;
      body.classList.remove("peligro", "peligro-max");
      if (salvado && decisionesR) {
        decisionesR.hidden = false; decisionesR.classList.add("aparece");
        setTimeout(function () { decisionesR.scrollIntoView({ behavior: "smooth", block: "center" }); }, 400);
      }
    };
    var volverPlano = function (aviso) {
      zonaActual = null; buscando = false;
      vistaZona.hidden = true; plano.hidden = false;
      plano.classList.remove("saliendo-zona"); void plano.offsetWidth; plano.classList.add("saliendo-zona");
      if (aviso) res.innerHTML = aviso;
    };
    var entrar = function (z) {
      if (acabado || !empezado) return;
      var f = 1 - restante() / TIEMPO;
      if (inundada(z, f)) { res.innerHTML = "<b>" + z.nombre + "</b> ya está bajo el agua. Imposible entrar."; sonar("mal"); return; }
      zonaActual = z;
      $(".zona-img", vistaZona).src = z.img;
      $(".zona-img", vistaZona).alt = z.nombre;
      $(".zona-titulo", vistaZona).textContent = z.nombre;
      vistaZona.style.transformOrigin = (z.caja[0] + z.caja[2] / 2) + "% " + (z.caja[1] + z.caja[3] / 2) + "%";
      puntosEl.innerHTML = z.puntos.map(function (p) {
        var clave = z.id + "/" + p.id, hecho = revisados[clave];
        return '<button type="button" class="punto' + (hecho ? " revisado" + (hecho === true ? "" : " premio") : "") + '" data-clave="' + clave + '" ' +
          'style="left:' + p.x + "%;top:" + p.y + "%;width:" + p.w + "%;height:" + p.h + '%" aria-label="Rebuscar: ' + p.nombre + '">' +
          '<span class="punto-nombre">' + p.nombre + "</span>" + (hecho ? '<span class="punto-hallazgo">' + (hecho === true ? "✗" : icono(hecho)) + "</span>" : "") +
          '<span class="punto-progreso"></span></button>';
      }).join("");
      plano.hidden = true; vistaZona.hidden = false;
      vistaZona.classList.remove("entrando"); void vistaZona.offsetWidth; vistaZona.classList.add("entrando");
      res.innerHTML = "Estás en <b>" + z.nombre.toLowerCase() + "</b>. Pasa el ratón y pulsa donde quieras rebuscar.";
      sonar("clic");
    };
    var rebuscarPunto = function (btn) {
      if (acabado || buscando || btn.classList.contains("revisado")) return;
      buscando = true;
      btn.classList.add("buscando");
      var barra = $(".punto-progreso", btn);
      barra.style.transitionDuration = BUSCAR + "s";
      void barra.offsetWidth; barra.style.width = "100%";
      setTimeout(function () {
        buscando = false;
        if (acabado || !btn.isConnected) return;
        btn.classList.remove("buscando");
        var clave = btn.dataset.clave, o = escondido[clave];
        var p = zonaActual.puntos.filter(function (x) { return zonaActual.id + "/" + x.id === clave; })[0];
        btn.classList.add("revisado");
        if (o) {
          revisados[clave] = o;
          btn.classList.add("premio");
          btn.insertAdjacentHTML("beforeend", '<span class="punto-hallazgo">' + icono(o) + "</span>");
          res.innerHTML = "<b>¡" + OBJETOS[o] + "!</b> (" + p.nombre.toLowerCase() + ")";
          conseguir(o);
          var faltan = ["cuerda", "cuchillo", "bengala"].filter(function (x) { return !tiene(x); });
          if (!faltan.length) {
            if (pendientes.length === 3) document.dispatchEvent(new CustomEvent("naufragio:logro", { detail: "lince" }));
            res.innerHTML = "<b>¡Lo tienes todo!</b> Ahora sal de aquí antes de que el agua te cubra.";
          }
        } else {
          revisados[clave] = true;
          btn.insertAdjacentHTML("beforeend", '<span class="punto-hallazgo">✗</span>');
          res.innerHTML = p.nada;
          sonar("clic");
        }
      }, BUSCAR * 1000);
    };
    var bucleR = function () {
      if (acabado) return;
      var r = restante(), f = 1 - r / TIEMPO;
      nivel.style.width = f * 100 + "%";
      quedanEl.textContent = Math.ceil(r) + " s";
      $(".agua-sube", plano).style.height = (100 - superficie(f)) + "%";
      D.zonas.forEach(function (z) {
        var b = $('.zona-barco[data-zona="' + z.id + '"]', plano);
        if (b && inundada(z, f) && !b.classList.contains("inundada")) { b.classList.add("inundada"); $("span", b).textContent = z.nombre + " · inundada"; }
      });
      if (zonaActual) {
        // Dentro de una estancia, el agua sube según lo cerca que esté de inundarse
        var centro = zonaActual.caja[1] + zonaActual.caja[3] / 2;
        var dentro = Math.max(0, Math.min(1, (superficie(0) - superficie(f)) / (superficie(0) - centro)));
        $(".agua-sube", vistaZona).style.height = Math.max(0, (dentro - 0.35) / 0.65) * 100 + "%";
        if (inundada(zonaActual, f)) { sonar("mal"); volverPlano("<b>¡El agua inunda " + zonaActual.nombre.toLowerCase() + "!</b> Sales nadando como puedes."); }
      }
      body.classList.toggle("peligro", r <= 12 && r > 5);
      body.classList.toggle("peligro-max", r <= 5);
      if (r <= 5 && !latido) latido = setInterval(function () { sonar("mal"); }, 700);
      if (r <= 0) {
        terminar("<b>¡El agua te cubre!</b>", false);
        sonar("mal");
        ir("final-ahogado.html", 900);
        return;
      }
      requestAnimationFrame(bucleR);
    };
    var empezar = function () {
      if (empezado) return;
      empezado = true; inicioR = performance.now();
      requestAnimationFrame(bucleR);
    };
    // La marea se detiene si cambias de pestaña
    document.addEventListener("visibilitychange", function () {
      if (!empezado || acabado) return;
      if (document.hidden) pausaR = performance.now();
      else if (pausaR) { inicioR += performance.now() - pausaR; pausaR = null; }
    });

    if (!pendientes.length) {
      terminar("Ya has sacado del barco todo lo que era útil.", true);
    } else {
      if (decisionesR) decisionesR.hidden = true;     // las opciones aparecen al salir del barco
      quedanEl.textContent = TIEMPO + " s";
      var inicioB = document.createElement("div");
      inicioB.className = "comenzar comenzar-barco";
      inicioB.innerHTML = "<h3>¿Preparado?</h3><p>En cuanto pulses el botón, el agua empezará a entrar en el Albatros. Tendrás <b>" + TIEMPO +
        " segundos</b> para registrar el barco y salir. Las zonas bajas se inundan antes.</p>" +
        '<button type="button" class="boton-accion boton-comenzar">¡Comenzar!</button>';
      $(".barco-vista", barco).appendChild(inicioB);
      $(".boton-comenzar", inicioB).addEventListener("click", function () {
        inicioB.remove();
        empezar();
        res.innerHTML = "¡Rápido! El agua ya entra por la brecha del casco.";
        sonar("clic");
      });
      $$(".zona-barco", plano).forEach(function (b) {
        b.addEventListener("click", function () { entrar(zonasPorId[b.dataset.zona]); });
      });
      puntosEl.addEventListener("click", function (ev) { var b = ev.target.closest(".punto"); if (b) rebuscarPunto(b); });
      $(".volver-plano", vistaZona).addEventListener("click", function () { if (!buscando) volverPlano("De vuelta al plano. ¿Adónde vas ahora?"); });
      salir.addEventListener("click", function () {
        if (acabado) return;
        var llevas = ["cuerda", "cuchillo", "bengala"].filter(tiene).map(function (x) { return OBJETOS[x]; });
        terminar("Sales del casco chorreando agua justo a tiempo. " +
          (llevas.length ? "Te llevas: <b>" + llevas.join(", ") + "</b>." : "<b>No has sacado nada…</b> pero sigues vivo."), true);
        sonar("bien");
      });
    }
  }

  /* ---------------------------------------------------------- minijuego: bucear en la laguna */
  var buceo = $(".buceo");
  if (buceo) {
    var tras = $(".tras-buceo"), boton = $(".boton-bucear", buceo), buzo = $(".buzo", buceo), aireEl = $(".medidor-aire i", buceo), msgB = $(".buceo-msg", buceo);
    var ZONA = FACIL ? [72, 95] : [78, 92], intentos = 3, prof = 0, aire = 100, bajando = false, activo = false, ultimo = 0, terminadoB = false;
    var exito = function () {
      terminadoB = true; buceo.classList.add("logrado");
      tras.hidden = false;
      $$(".parrafo", tras).forEach(function (p) { p.classList.add("visible"); });
      conseguir("cantimplora");
      if (intentos === 3) document.dispatchEvent(new CustomEvent("naufragio:logro", { detail: "buzo" }));
    };
    if (tiene("cantimplora")) {
      buceo.hidden = true; tras.hidden = false;
    } else {
      var pintarB = function () {
        buzo.style.top = prof + "%";
        aireEl.style.width = aire + "%";
        aireEl.parentNode.classList.toggle("poco", aire < 30);
      };
      var hora = function () { var r = $('input[name="hora"]:checked', buceo); return r ? r.value : null; };
      $$('input[name="hora"]', buceo).forEach(function (r) {
        r.addEventListener("change", function () {
          var h = r.value;
          buceo.classList.toggle("turbia", h === "6" || h === "18");
          buceo.classList.toggle("oscura", h === "0");
          msgB.innerHTML = h === "12" ? "Mediodía: el sol cae a plomo sobre la laguna." :
                           h === "0" ? "Medianoche: la luna apenas ilumina el agua." :
                           "La marea está alta y el agua se ha vuelto turbia.";
        });
      });
      var fallo = function (texto) {
        fallar("buceo");
        activo = false; bajando = false; intentos--;
        sonar("mal");
        if (intentos <= 0) {
          terminadoB = true; boton.disabled = true; buceo.classList.add("agotado");
          msgB.innerHTML = texto + " <b>Estás agotado.</b> No puedes volver a sumergirte… por ahora. Sin la cantimplora tendrás que recordar la frecuencia de otra forma.";
        } else {
          msgB.innerHTML = texto + " Te quedan <b>" + intentos + (intentos === 1 ? " intento" : " intentos") + "</b>.";
        }
      };
      var avanzar = function (t) {
        var dt = Math.min(10, Math.max(0, (t - ultimo) / 1000)); ultimo = t;
        if (activo) {
          prof = Math.max(0, Math.min(100, prof + (bajando ? 30 : -45) * dt));
          aire = Math.max(0, aire - 24 * dt);
          if (aire <= 0) { fallo("¡Te quedas sin aire y subes a toda prisa!"); }
          else if (!bajando && prof <= 0) { activo = false; }
        } else {
          prof = Math.max(0, prof - 45 * dt);
          if (prof <= 0) aire = Math.min(100, aire + 60 * dt);
        }
        pintarB();
      };
      var bucle = function (t) {
        avanzar(performance.now());
        if (!terminadoB || prof > 0) requestAnimationFrame(bucle);
      };
      var empezar = function (ev) {
        if (ev) ev.preventDefault();
        if (terminadoB || intentos <= 0 || bajando) return;
        if (!hora()) { msgB.innerHTML = "<b>Elige primero a qué hora te sumerges.</b>"; return; }
        if (!activo && prof > 1) return;          // espera a salir a la superficie
        avanzar(performance.now());
        if (!activo) { aire = 100; activo = true; msgB.textContent = "Bajando… suelta junto al destello."; }
        bajando = true;
      };
      var soltar = function () {
        if (!bajando) return;
        avanzar(performance.now());
        if (!activo) return;                      // ya se había quedado sin aire
        bajando = false;
        if (prof >= ZONA[0] && prof <= ZONA[1] && hora() === "12") { activo = false; exito(); msgB.innerHTML = "¡Lo has cogido!"; }
        else if (prof >= ZONA[0] && prof <= ZONA[1]) fallo(hora() === "0" ? "Llegas al fondo, pero está tan oscuro que no encuentras nada." : "Llegas al fondo, pero el agua está tan turbia que no ves nada.");
        else fallo(prof < ZONA[0] ? "Has soltado demasiado pronto: el destello sigue más abajo." : "Te has pasado: has removido el fondo y ya no ves nada.");
      };
      boton.addEventListener("pointerdown", empezar);
      boton.addEventListener("pointerup", soltar);
      boton.addEventListener("pointerleave", soltar);
      document.addEventListener("keydown", function (ev) { if (ev.code === "Space" && !ev.repeat && !ev.target.matches("input")) empezar(ev); });
      document.addEventListener("keyup", function (ev) { if (ev.code === "Space") { ev.preventDefault(); soltar(); } });
      $(".objetivo", buceo).style.top = (ZONA[0] + ZONA[1]) / 2 + "%";
      $(".zona-fondo", buceo).style.top = ZONA[0] + "%";
      $(".zona-fondo", buceo).style.height = (ZONA[1] - ZONA[0]) + "%";
      ultimo = performance.now(); requestAnimationFrame(bucle);
    }
  }

  /* ---------------------------------------------------------- la pared de la cueva: marcar grupos al contar */
  $$(".pared .grupo").forEach(function (g) {
    g.addEventListener("click", function () { g.classList.toggle("contado"); sonar("clic"); });
  });

  /* ---------------------------------------------------------- el alijo: cavar en el mapa cuadriculado */
  var rejilla = $(".rejilla");
  if (rejilla) {
    var cols = +rejilla.dataset.cols, filas = +rejilla.dataset.filas, ox = +rejilla.dataset.x, oy = +rejilla.dataset.y;
    var palas = 3, palasEl = $(".palas b"), msgA = $(".alijo-msg"), hecho = false;
    rejilla.style.gridTemplateColumns = "repeat(" + cols + ", 1fr)";
    rejilla.style.gridTemplateRows = "repeat(" + filas + ", 1fr)";
    for (var fy = 0; fy < filas; fy++) for (var fx = 0; fx < cols; fx++) {
      var c = document.createElement("button");
      c.type = "button"; c.className = "celda"; c.dataset.x = fx; c.dataset.y = fy;
      c.setAttribute("aria-label", "Cavar en la columna " + (fx + 1) + ", fila " + (fy + 1));
      if (fx === +rejilla.dataset.ox && fy === +rejilla.dataset.oy) { c.classList.add("origen"); c.title = "La X de la cueva: empieza a contar desde aquí"; }
      rejilla.appendChild(c);
    }
    rejilla.addEventListener("click", function (ev) {
      var c = ev.target.closest(".celda");
      if (!c || hecho || palas <= 0 || c.classList.contains("cavada")) return;
      if (c.classList.contains("origen")) { msgA.innerHTML = "Ahí está la cueva. Elías decía que contaras <b>desde</b> la X."; return; }
      c.classList.add("cavada");
      if (+c.dataset.x === ox && +c.dataset.y === oy) {
        hecho = true; c.classList.add("tesoro");
        msgA.innerHTML = "<b>¡El palo choca con algo duro!</b>";
        sonar("bien");
        ir("alijo-encontrado.html", 1500);
        return;
      }
      palas--; palasEl.textContent = palas;
      fallar("alijo");
      sonar("mal");
      msgA.innerHTML = palas > 0 ? "Solo tierra y raíces. Te quedan <b>" + palas + "</b> " + (palas === 1 ? "hoyo" : "hoyos") + "."
                                 : "Estás agotado y empieza a anochecer. <b>Vuelve otro día</b> a intentarlo (desde el mapa).";
      if (palas <= 0) rejilla.classList.add("agotada");
    });
  }

  /* ---------------------------------------------------------- viajar con el mapa (desde la mochila) */
  var LUGARES = [["cueva", "La cueva"], ["faro", "El faro"], ["bunker", "El búnker"], ["acantilado", "El acantilado"], ["laguna", "La laguna"]];
  var mochilaEl = $(".mochila");
  if (mochilaEl && dlg && puedeViajar) {
    var abrirViaje = function () {
      var lista = LUGARES.filter(function (l) { return estado.recorrido.indexOf(l[0]) !== -1 && l[0] !== pagina; });
      dlg.innerHTML = '<header><h2>Viajar por la isla</h2><button type="button" class="cerrar" aria-label="Cerrar">✕</button></header>' +
        '<div class="contenido"><p>Con el mapa de Elías puedes volver a cualquier lugar que ya hayas descubierto.</p><ul class="viajes">' +
        lista.map(function (l) { return '<li><a class="decision" href="' + l[0] + '.html"><span class="texto">' + l[1] + '</span><span class="flecha">&#10148;</span></a></li>'; }).join("") +
        '<li><a class="decision" href="mapa-isla.html"><span class="texto">Abrir el mapa completo</span><span class="flecha">&#10148;</span></a></li></ul></div>';
      $(".cerrar", dlg).addEventListener("click", function () { dlg.close(); });
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    };
    mochilaEl.addEventListener("click", function (ev) { if (ev.target.closest(".viajar")) abrirViaje(); });
    mochilaEl.addEventListener("keydown", function (ev) { if (ev.key === "Enter" && ev.target.closest(".viajar")) abrirViaje(); });
  }


  /* ---------------------------------------------------------- MAPA CON NIEBLA (zonas ocultas hasta visitarlas) */
  // Zonas del mapa de Elías (coordenadas sobre la imagen de 640×360): x, y, radio, nombre
  var ZONAS = {
    // Sobre img/mapa-isla.jpg (1600x900) / 2,5 -> 640x360
    playa: [460, 262, 46, "La playa"], selva: [240, 124, 50, "La selva"], rio: [420, 136, 38, "El río"],
    cueva: [336, 168, 36, "La cueva"], poblado: [462, 192, 38, "El poblado"], faro: [508, 88, 44, "El faro"],
    bunker: [352, 94, 42, "El búnker"], acantilado: [164, 182, 60, "El acantilado"], laguna: [362, 262, 56, "La laguna"],
    alijo: [220, 220, 26, "El alijo"]
  };
  var ZONA_DE = {
    playa: "playa", restos: "playa", "balsa-rapida": "playa", hoguera: "playa", "acertijo-fuego": "playa", "fuego-fallido": "playa",
    tormenta: "playa", "balsa-buena": "playa", "acertijo-nudos": "playa",
    selva: "selva", huellas: "selva", jabali: "selva", rio: "rio",
    cueva: "cueva", pared: "cueva", diario: "cueva", "mapa-isla": "cueva",
    poblado: "poblado", "poblado-cabana": "poblado", faro: "faro", "faro-escalera": "faro",
    bunker: "bunker", "codigo-bunker": "bunker", "codigo-erroneo": "bunker", radio: "bunker", frecuencia: "bunker",
    taquilla: "bunker", "taquilla-abierta": "bunker", acantilado: "acantilado", laguna: "laguna",
    alijo: "alijo", "alijo-encontrado": "alijo"
  };
  function zonasDescubiertas() {
    var vistas = {};
    estado.recorrido.forEach(function (pg) { if (ZONA_DE[pg]) vistas[ZONA_DE[pg]] = true; });
    return vistas;
  }
  var nNiebla = 0;
  function rutaSvg() {
    var pts = [], ult = null;
    estado.camino.forEach(function (pg) {
      var z = ZONA_DE[pg];
      if (z && ZONAS[z] && z !== ult) { pts.push(ZONAS[z][0] + "," + ZONAS[z][1]); ult = z; }
    });
    return pts.length > 1 ? '<polyline class="ruta" points="' + pts.join(" ") + '"/>' : "";
  }
  function pintarNiebla(svg, conMarcas) {
    var NS = "http://www.w3.org/2000/svg", id = "niebla" + (++nNiebla), vistas = zonasDescubiertas(), aqui = ZONA_DE[pagina];
    var huecos = "", marcas = "";
    Object.keys(ZONAS).forEach(function (z) {
      var d = ZONAS[z];
      if (vistas[z]) huecos += '<circle cx="' + d[0] + '" cy="' + d[1] + '" r="' + (d[2] * 1.35) + '" fill="url(#g' + id + ')"/>';
      else if (conMarcas && z !== "alijo") marcas += '<text class="niebla-q" x="' + d[0] + '" y="' + d[1] + '">?</text>';
    });
    svg.innerHTML =
      '<defs><radialGradient id="g' + id + '"><stop offset="0.55" stop-color="#000"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>' +
      '<pattern id="p' + id + '" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#3a2d1c"/>' +
      '<path d="M0 12h24M12 0v24" stroke="#4a3a24" stroke-width="1"/></pattern>' +
      '<mask id="m' + id + '"><rect width="640" height="360" fill="#fff"/>' + huecos + "</mask></defs>" +
      '<rect class="niebla-capa" width="640" height="360" fill="url(#p' + id + ')" mask="url(#m' + id + ')"/>' + marcas + rutaSvg() +
      (aqui && ZONAS[aqui] && vistas[aqui] ? '<circle class="aqui-onda" cx="' + ZONAS[aqui][0] + '" cy="' + ZONAS[aqui][1] + '" r="12"/>' +
        '<circle class="aqui" cx="' + ZONAS[aqui][0] + '" cy="' + ZONAS[aqui][1] + '" r="7"/>' : "");
    return vistas;
  }
  // Minimapa del bloc: visible en todas las escenas desde que tienes el mapa
  var mini = $(".minimapa");
  function pintarMinimapa() {
    if (!mini) return;
    mini.hidden = !tiene("mapa") || pagina === "index" || !!body.dataset.meta || !!body.dataset.final;
    body.classList.toggle("con-mapa", !mini.hidden);
    if (mini.hidden) return;
    var vistas = pintarNiebla($(".niebla", mini), true);
    var n = Object.keys(vistas).filter(function (z) { return z !== "alijo"; }).length;
    var aqui = ZONA_DE[pagina];
    $(".mm-leyenda", mini).innerHTML = (aqui && ZONAS[aqui] ? "Estás en: <b>" + ZONAS[aqui][3] + "</b> · " : "") +
      "Zonas exploradas: <b>" + n + " de 9</b>";
  }
  if (mini) {
    $(".mm-marco", mini).addEventListener("click", function () {
      var v = $(".objeto.viajar");
      if (v) v.click(); else toast("Tu mapa", "Desde un final o la portada no se puede viajar.", "mapa");
    });
    pintarMinimapa();
    $$("[data-coger]").forEach(function (b) { b.addEventListener("click", function () { setTimeout(pintarMinimapa, 60); }); });
  }
  // Mapa grande: misma niebla; las zonas ocultas siguen siendo pulsables («Sin explorar»)
  var capaMapa = $(".mapa-marco");
  if (capaMapa) {
    var svgN = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svgN.setAttribute("class", "niebla mapa-niebla");
    svgN.setAttribute("viewBox", "0 0 640 360");
    svgN.setAttribute("aria-hidden", "true");
    capaMapa.insertBefore(svgN, $(".mapa-capa", capaMapa));
    var vistasM = pintarNiebla(svgN, true);
    $$("map[name=isla] area").forEach(function (a) {
      if (!vistasM[a.dataset.zona]) a.dataset.sub = "Sin explorar";
    });
  }

  /* ---------------------------------------------------------- LOGROS */
  var LOGROS = [
    ["wilson", "Amigo de Wilson", "Encuentra las 6 pelotas con cara escondidas en las viñetas."],
    ["superviviente", "Superviviente", "Descubre los 7 finales."],
    ["arqueologo", "Arqueólogo", "Recupera las 3 hojas arrancadas del diario de Elías."],
    ["cartografo", "Cartógrafo", "En una misma partida, visita la cueva, el faro, el búnker, el acantilado y la laguna."],
    ["lince", "Ojo de lince", "Saca los 3 objetos de los restos antes de que suba la marea."],
    ["buzo", "Pulmones de acero", "Coge la cantimplora de la laguna al primer intento."],
    ["memoria", "Memoria de elefante", "Abre el candado del búnker sin fallar ni una vez."],
    ["rasguno", "Sin un rasguño", "Llega a un final bueno sin haber necesitado el botiquín."]
  ];
  function logro(id) {
    if (estado.logros.indexOf(id) !== -1) return;
    estado.logros.push(id); guardar();
    var l = LOGROS.filter(function (x) { return x[0] === id; })[0];
    setTimeout(function () { toast("¡Logro! " + l[1], l[2], null, "logro"); sonar("bien"); }, 700);
    pintarLogros();
  }
  function comprobarLogros() {
    if (estado.wilsons.length >= 6) logro("wilson");
    if (estado.finales.length >= 7) logro("superviviente");
    if (["hoja-faro", "hoja-poblado", "hoja-taquilla"].every(tiene)) logro("arqueologo");
    if (["cueva", "faro", "bunker", "acantilado", "laguna"].every(function (z) { return estado.recorrido.indexOf(z) !== -1; })) logro("cartografo");
    if (fin && (fin === "rescate" || fin === "balsa" || fin === "secreto") && !estado.botiquinUsado) logro("rasguno");
  }
  // Progreso de cada logro: [valor, total] (null si es de los que se consiguen de una vez)
  function progresoLogro(id) {
    var hojas = ["hoja-faro", "hoja-poblado", "hoja-taquilla"].filter(tiene).length;
    var lugares = ["cueva", "faro", "bunker", "acantilado", "laguna"].filter(function (z) { return estado.recorrido.indexOf(z) !== -1; }).length;
    return { wilson: [estado.wilsons.length, 6], superviviente: [estado.finales.length, 7],
             arqueologo: [hojas, 3], cartografo: [lugares, 5] }[id] || null;
  }
  function listaLogrosHTML() {
    return '<ul class="lista-logros">' + LOGROS.map(function (l) {
      var si = estado.logros.indexOf(l[0]) !== -1, pr = progresoLogro(l[0]);
      var barra = pr && !si ? '<span class="pl-barra"><i style="width:' + Math.min(100, pr[0] / pr[1] * 100) + '%"></i></span><small>' + pr[0] + " / " + pr[1] +
        (l[0] === "arqueologo" || l[0] === "cartografo" ? " en esta partida" : "") + "</small>" : "";
      return '<li class="' + (si ? "hecho" : "") + '"><span class="pl-icono">' + (si ? "&#10003;" : l[0] === "wilson" ? '<img src="img/wilson.png" alt="">' : "&#9675;") +
        "</span><div><b>" + l[1] + "</b><span class=\"pl-desc\">" + l[2] + "</span>" + barra + "</div></li>";
    }).join("") + "</ul>";
  }
  function pintarPanelLogros() {
    $$("[data-logros-hud]").forEach(function (e) { e.textContent = estado.logros.length + "/" + LOGROS.length; });
    var panel = $(".panel-logros");
    if (panel) panel.innerHTML = "<h3>Logros · " + estado.logros.length + " de " + LOGROS.length + "</h3>" + listaLogrosHTML();
  }
  function abrirLogros() {
    if (!dlg) return;
    dlg.innerHTML = '<header><h2>Logros · ' + estado.logros.length + " de " + LOGROS.length + '</h2><button type="button" class="cerrar" aria-label="Cerrar">✕</button></header>' +
      '<div class="contenido panel-logros-dlg">' + listaLogrosHTML() + "</div>";
    $(".cerrar", dlg).addEventListener("click", function () { dlg.close(); });
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
  }
  var botonLogros = $('[data-abrir="logros"]');
  function alternarLogros(abrir) {
    var panel = $(".panel-logros");
    if (!panel) return;
    if (abrir === undefined) abrir = panel.hidden;
    if (abrir) pintarPanelLogros();
    panel.hidden = !abrir;
    botonLogros.setAttribute("aria-expanded", abrir ? "true" : "false");
    botonLogros.classList.toggle("activo", abrir);
  }
  document.addEventListener("keydown", function (ev) {
    if (botonLogros || (ev.target.matches && ev.target.matches("input, textarea"))) return;
    if (ev.key === "l" || ev.key === "L") { if (dlg && dlg.open) dlg.close(); else abrirLogros(); }
  });
  if (botonLogros) {
    botonLogros.addEventListener("click", function (ev) { ev.stopPropagation(); alternarLogros(); });
    document.addEventListener("click", function (ev) { if (!ev.target.closest(".desplegable-logros")) alternarLogros(false); });
    document.addEventListener("keydown", function (ev) {
      if (ev.target.matches && ev.target.matches("input, textarea")) return;
      if (ev.key === "l" || ev.key === "L") { if (dlg && dlg.open) dlg.close(); else abrirLogros(); }
      else if (ev.key === "Escape") alternarLogros(false);
    });
  }
  function pintarLogros() {
    pintarPanelLogros();
    $$("[data-logros]").forEach(function (e) { e.textContent = estado.logros.length + " de " + LOGROS.length; });
    $$("[data-wilsons]").forEach(function (e) { e.textContent = estado.wilsons.length; });
    var ul = $(".logros");
    if (!ul) return;
    ul.innerHTML = LOGROS.map(function (l) {
      var si = estado.logros.indexOf(l[0]) !== -1;
      var extra = l[0] === "wilson" && !si ? " <small>(" + estado.wilsons.length + "/6)</small>" : "";
      return '<li class="logro' + (si ? " conseguido" : "") + '"><span class="medalla" aria-hidden="true">' +
        (l[0] === "wilson" ? '<img src="img/wilson.png" alt="">' : si ? "&#9733;" : "?") + "</span><b>" + l[1] + extra + "</b><span>" + l[2] + "</span></li>";
    }).join("");
  }
  // Ganchos de los minijuegos
  document.addEventListener("naufragio:logro", function (ev) { logro(ev.detail); });
  $$("[data-coger]").forEach(function (b) { b.addEventListener("click", function () { setTimeout(comprobarLogros, 50); }); });
  comprobarLogros();
  pintarLogros();

  /* ---------------------------------------------------------- WILSON */
  $$(".wilson").forEach(function (w) {
    var id = w.dataset.wilson;
    if (estado.wilsons.indexOf(id) !== -1) w.classList.add("encontrado");
    w.addEventListener("click", function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      if (estado.wilsons.indexOf(id) !== -1) { toast("Hola otra vez, Wilson", "A este ya lo habías encontrado.", null, "wilson-toast"); return; }
      estado.wilsons.push(id); guardar();
      w.classList.add("encontrado", "hallado");
      sonar("bien");
      toast("¡WILSOOON!", "Has encontrado a Wilson: " + estado.wilsons.length + " de 6.", null, "wilson-toast");
      pintarLogros(); comprobarLogros();
    });
  });

  /* ---------------------------------------------------------- TU HISTORIA (tira de viñetas del final) */
  var tira = $(".tu-historia .tira");
  if (tira && window.ESCENAS) {
    var camino = estado.camino.slice();
    if (camino.length > 14) camino = camino.slice(0, 6).concat(["…"], camino.slice(-7));
    tira.innerHTML = camino.map(function (pg, i) {
      if (pg === "…") return '<li class="salto">…</li>';
      var d = window.ESCENAS[pg] || [pg, ""];
      return '<li style="animation-delay:' + (0.8 + i * 0.12) + 's"' + (i === camino.length - 1 ? ' class="ultima"' : "") + ">" +
        (d[1] ? '<img src="' + d[1] + '" alt="">' : '<span class="sin-img">?</span>') + "<span>" + d[0] + "</span></li>";
    }).join("");
    var tot = estado.camino.length;
    $(".tu-historia h2").textContent = "Tu historia · " + tot + (tot === 1 ? " escena" : " escenas");
  }

  /* ---------------------------------------------------------- PARTÍCULAS */
  $$(".particulas").forEach(function (cont) {
    var tipo = cont.dataset.tipo;
    var n = { lluvia: 70, chispas: 26, burbujas: 22, polvo: 30, estrellas: 40, luciernagas: 18 }[tipo] || 20;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) n = Math.round(n / 4);
    for (var i = 0; i < n; i++) {
      var e = document.createElement("i");
      e.style.left = Math.random() * 100 + "%";
      e.style.top = (tipo === "lluvia" ? -20 : Math.random() * 100) + "%";
      e.style.animationDelay = -Math.random() * 6 + "s";
      e.style.animationDuration = ({ lluvia: 0.5 + Math.random() * 0.4, chispas: 2 + Math.random() * 2, burbujas: 4 + Math.random() * 4,
                                     polvo: 8 + Math.random() * 8, estrellas: 2 + Math.random() * 3, luciernagas: 4 + Math.random() * 5 }[tipo] || 4) + "s";
      var t = tipo === "lluvia" ? 1 : 1 + Math.random() * 3;
      e.style.width = e.style.height = t + "px";
      cont.appendChild(e);
    }
  });

  /* ---------------------------------------------------------- BLOC: borrar notas */
  var borrarN = $(".borrar-notas");
  if (borrarN && areaBloc) borrarN.addEventListener("click", function () {
    if (!borrarN.dataset.confirmar) {
      borrarN.dataset.confirmar = "1"; borrarN.textContent = "¿Seguro? Pulsa otra vez";
      setTimeout(function () { delete borrarN.dataset.confirmar; borrarN.textContent = "Borrar notas"; }, 3000);
      return;
    }
    delete borrarN.dataset.confirmar; borrarN.textContent = "Borrar notas";
    estado.bloc = ""; areaBloc.value = ""; guardar(); previa();
  });

  /* ---------------------------------------------------------- RELÁMPAGOS con trueno sincronizado */
  var flashEl = $(".flash");
  function trueno(fuerza) {
    if (!estado.sonido || !audio) return;
    var ctx = audio.ctx, t = ctx.currentTime, dur = 2.6 + Math.random() * 1.4;
    var len = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0), u = 0;
    for (var i = 0; i < len; i++) { var w = Math.random() * 2 - 1; u = (u + 0.04 * w) / 1.04; d[i] = u * 4 + (i < ctx.sampleRate * 0.12 ? w * 0.6 : 0); }
    var src = ctx.createBufferSource(); src.buffer = buf;
    var lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.setValueAtTime(1800, t); lp.frequency.exponentialRampToValueAtTime(140, t + 0.6);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9 * fuerza, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.35 * fuerza, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(lp).connect(g).connect(ctx.destination); src.start(t); src.stop(t + dur);
  }
  if (flashEl && (pagina === "index" || body.dataset.efecto === "rayos")) {
    var relampago = function () {
      if (document.hidden) { setTimeout(relampago, 2000); return; }
      flashEl.classList.remove("destella"); void flashEl.offsetWidth; flashEl.classList.add("destella");
      var cerca = Math.random();                       // cuanto más cerca, antes y más fuerte suena el trueno
      setTimeout(function () { trueno(0.5 + cerca * 0.5); }, 120 + (1 - cerca) * 700);
      setTimeout(relampago, 6000 + Math.random() * 6000);
    };
    setTimeout(relampago, 2500);
  }

  /* ---------------------------------------------------------- TEXTOS SEGÚN DE DÓNDE VIENES */
  var previa_ = estado.camino[estado.camino.length - 2];
  $$("[data-desde]").forEach(function (e) { e.hidden = e.dataset.desde.split(",").indexOf(previa_) === -1; });
  $$("[data-no-desde]").forEach(function (e) { e.hidden = e.dataset.noDesde.split(",").indexOf(previa_) !== -1; });

  /* ---------------------------------------------------------- EPÍLOGOS: los finales recuerdan lo que hiciste */
  if (fin === "secreto" || fin === "rescate" || fin === "balsa") {
    var lineas = [];
    var hojasR = ["hoja-faro", "hoja-poblado", "hoja-taquilla"].filter(tiene).length;
    if (fin === "secreto") {
      // Elías está delante: el diario se le devuelve ahora (no «algún día»)
      if (tiene("diario") && hojasR === 3) lineas.push("Antes de nada, le devuelves a Elías su diario y las tres hojas que arrancó. Lo hojea un buen rato en silencio, encaja cada hoja en su sitio y lo guarda junto al corazón.");
      else if (tiene("diario")) lineas.push("Antes de nada, le devuelves a Elías su diario. Pasa las páginas despacio, se detiene donde faltan las hojas que arrancó y sonríe: «Veintisiete años esperando a que alguien lo leyera».");
      else if (hojasR === 3) lineas.push("Antes de nada, le devuelves a Elías las tres hojas que arrancó de su diario. Las mira un buen rato en silencio y las guarda junto al corazón.");
    }
    else if (tiene("diario")) lineas.push("En el bolsillo llevas el diario de Elías Montero. Algún día buscarás a su dueño para devolvérselo.");
    if (estado.botiquinUsado) lineas.push("La cicatriz del brazo te recordará siempre que un desconocido te salvó la vida con un botiquín enterrado.");
    if (estado.wilsons.length >= 6) lineas.push("Y, por supuesto, Wilson viene contigo. Nunca más volverás a dejarlo atrás.");
    if (lineas.length) {
      var ep = document.createElement("aside");
      ep.className = "epilogo";
      ep.innerHTML = "<h3>Epílogo</h3><p>" + lineas.join("</p><p>") + "</p>";
      var sello = $(".sello");
      if (sello) sello.parentNode.insertBefore(ep, sello);
    }
  }

  /* ---------------------------------------------------------- ÁRBOL DE DECISIONES */
  /* ---------------------------------------------------------- VISOR: ver en grande y ampliar (árbol y álbum)
     items = [{titulo, img}], i = el que se abre. Rueda o doble clic: ampliar donde señalas; arrastrar: moverse;
     ‹ › o flechas del teclado: anterior / siguiente; Esc: cerrar. */
  function abrirVisor(items, i) {
    if (!dlg || !items.length) return;
    var escala = 1, tx = 0, ty = 0, mov = null;
    dlg.innerHTML = '<header><h2></h2><span class="visor-cuenta"></span><button type="button" class="cerrar" aria-label="Cerrar">✕</button></header>' +
      '<div class="contenido visor"><div class="visor-marco"><img alt=""></div>' +
      '<button type="button" class="visor-ant" aria-label="Anterior">&#8249;</button><button type="button" class="visor-sig" aria-label="Siguiente">&#8250;</button></div>' +
      '<p class="visor-ayuda">Rueda del ratón o doble clic para ampliar · arrastra para moverte · ← → para pasar</p>';
    var marco = $(".visor-marco", dlg), img = $("img", marco);
    var pintar = function () {
      var w = marco.clientWidth, h = marco.clientHeight;          // no dejar huecos fuera de la imagen
      tx = Math.min(0, Math.max(w - w * escala, tx)); ty = Math.min(0, Math.max(h - h * escala, ty));
      img.style.transform = "translate(" + tx + "px," + ty + "px) scale(" + escala + ")";
      marco.classList.toggle("ampliado", escala > 1);
    };
    var zoom = function (nueva, cx, cy) {                      // amplía manteniendo quieto el punto (cx, cy)
      nueva = Math.max(1, Math.min(4, nueva));
      tx = cx - (cx - tx) * nueva / escala; ty = cy - (cy - ty) * nueva / escala; escala = nueva; pintar();
    };
    var mostrar = function (j) {
      i = (j + items.length) % items.length;
      escala = 1; tx = 0; ty = 0;
      img.src = items[i].img; img.alt = items[i].titulo;
      $("h2", dlg).textContent = items[i].titulo;
      $(".visor-cuenta", dlg).textContent = items.length > 1 ? (i + 1) + " / " + items.length : "";
      $(".visor-ant", dlg).hidden = $(".visor-sig", dlg).hidden = items.length < 2;
      pintar();
    };
    var punto = function (ev) { var r = marco.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    marco.addEventListener("wheel", function (ev) { ev.preventDefault(); var p = punto(ev); zoom(escala * (ev.deltaY < 0 ? 1.25 : 0.8), p[0], p[1]); }, { passive: false });
    marco.addEventListener("dblclick", function (ev) { var p = punto(ev); zoom(escala > 1 ? 1 : 2.5, p[0], p[1]); });
    marco.addEventListener("pointerdown", function (ev) {
      if (escala <= 1) return;
      mov = { x: ev.clientX, y: ev.clientY, tx: tx, ty: ty }; marco.setPointerCapture(ev.pointerId); marco.classList.add("moviendo");
    });
    marco.addEventListener("pointermove", function (ev) { if (!mov) return; tx = mov.tx + ev.clientX - mov.x; ty = mov.ty + ev.clientY - mov.y; pintar(); });
    var fin = function () { mov = null; marco.classList.remove("moviendo"); };
    marco.addEventListener("pointerup", fin); marco.addEventListener("pointercancel", fin);
    img.addEventListener("dragstart", function (ev) { ev.preventDefault(); });
    $(".visor-ant", dlg).addEventListener("click", function () { mostrar(i - 1); });
    $(".visor-sig", dlg).addEventListener("click", function () { mostrar(i + 1); });
    $(".cerrar", dlg).addEventListener("click", function () { dlg.close(); });
    var teclas = function (ev) {
      if (!dlg.open) { document.removeEventListener("keydown", teclas); return; }
      if (ev.key === "ArrowLeft") mostrar(i - 1); else if (ev.key === "ArrowRight") mostrar(i + 1);
    };
    document.addEventListener("keydown", teclas);
    dlg.classList.add("grande");
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    mostrar(i);
  }
  if (dlg) dlg.addEventListener("close", function () { dlg.classList.remove("grande"); });

  var svgArbol = $(".arbol-svg");
  if (svgArbol && window.GRAFO) {
    var NS2 = "http://www.w3.org/2000/svg", AN = 132, AL = 92, SX = 178, SY = 116, MARGEN = 20;
    var porId = {}, maxCol = 0, maxFila = 0;
    GRAFO.nodos.forEach(function (n) { porId[n.id] = n; maxCol = Math.max(maxCol, n.col); maxFila = Math.max(maxFila, n.fila); });
    var visto = function (id) { return estado.visitadas.indexOf(id) !== -1; };
    var rutaPares = {};
    for (var k = 1; k < estado.camino.length; k++) rutaPares[estado.camino[k - 1] + ">" + estado.camino[k]] = true;
    var W = MARGEN * 2 + (maxCol + 1) * SX, H = MARGEN * 2 + (maxFila + 1) * SY;
    svgArbol.setAttribute("viewBox", "0 0 " + W + " " + H);
    svgArbol.setAttribute("width", W); svgArbol.setAttribute("height", H);
    var px = function (n) { return MARGEN + n.col * SX; }, py = function (n) { return MARGEN + n.fila * SY; };
    var html = '<defs><clipPath id="recorte-nodo"><rect width="' + AN + '" height="' + (AL - 26) + '" rx="6"/></clipPath>' +
      '<marker id="punta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#5d7391"/></marker>' +
      '<marker id="punta-ruta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#e4572e"/></marker></defs>';
    GRAFO.aristas.forEach(function (ar) {
      var a = porId[ar[0]], b = porId[ar[1]];
      if (!a || !b) return;
      var x1 = px(a) + AN, y1 = py(a) + AL / 2, x2 = px(b), y2 = py(b) + AL / 2;
      if (b.col <= a.col) { x1 = px(a) + AN / 2; y1 = py(a) + AL; x2 = px(b) + AN / 2; y2 = py(b) + AL; }
      var d = b.col <= a.col
        ? "M" + x1 + " " + y1 + " C" + x1 + " " + (y1 + 60) + " " + x2 + " " + (y2 + 60) + " " + x2 + " " + y2
        : "M" + x1 + " " + y1 + " C" + (x1 + 40) + " " + y1 + " " + (x2 - 40) + " " + y2 + " " + x2 + " " + y2;
      var enRuta = rutaPares[ar[0] + ">" + ar[1]];
      var conocida = visto(ar[0]) && visto(ar[1]);
      html += '<path class="arista' + (conocida ? " conocida" : "") + (enRuta ? " ruta" : "") + '" d="' + d + '" marker-end="url(#' + (enRuta ? "punta-ruta" : "punta") + ')"/>';
    });
    GRAFO.nodos.forEach(function (n) {
      var v = visto(n.id), x = px(n), y = py(n);
      html += '<g class="nodo ' + (v ? "visto " : "oculto ") + (n.tipo || "") + '" data-id="' + n.id + '" transform="translate(' + x + "," + y + ')">' +
        "<title>" + (v ? n.titulo : "Escena sin descubrir") + "</title>" +
        '<rect class="marco" width="' + AN + '" height="' + AL + '" rx="8"/>' +
        (v && n.img ? '<image href="' + n.img + '" width="' + AN + '" height="' + (AL - 26) + '" preserveAspectRatio="xMidYMid slice" clip-path="url(#recorte-nodo)"/>'
                    : '<text class="interrogante" x="' + AN / 2 + '" y="' + (AL - 26) / 2 + '">' + (v ? "✎" : "?") + "</text>") +
        '<text class="nombre" x="' + AN / 2 + '" y="' + (AL - 9) + '">' + (v ? (n.titulo.length > 20 ? n.titulo.slice(0, 19) + "…" : n.titulo) : "· · ·") + "</text></g>";
    });
    svgArbol.innerHTML = html;
    // Arrastrar con el ratón para mover el diagrama (como un mapa)
    var lienzo = $(".arbol-scroll"), arrastre = null;
    lienzo.addEventListener("pointerdown", function (ev) {
      if (ev.button !== 0) return;
      var g = ev.target.closest && ev.target.closest("g.nodo.visto");
      arrastre = { x: ev.clientX, y: ev.clientY, l: lienzo.scrollLeft, t: lienzo.scrollTop, nodo: g ? g.dataset.id : null };
      lienzo.setPointerCapture(ev.pointerId);
      lienzo.classList.add("arrastrando");
    });
    lienzo.addEventListener("pointermove", function (ev) {
      if (!arrastre) return;
      lienzo.scrollLeft = arrastre.l - (ev.clientX - arrastre.x);
      lienzo.scrollTop = arrastre.t - (ev.clientY - arrastre.y);
    });
    var soltarArbol = function () { arrastre = null; lienzo.classList.remove("arrastrando"); };
    // Un clic sin arrastrar sobre una escena descubierta la abre en grande
    lienzo.addEventListener("pointerup", function (ev) {
      if (arrastre && arrastre.nodo && Math.abs(ev.clientX - arrastre.x) + Math.abs(ev.clientY - arrastre.y) < 6) {
        var lista = GRAFO.nodos.filter(function (n) { return visto(n.id) && n.img; })
          .sort(function (a, b) { return a.col - b.col || a.fila - b.fila; })
          .map(function (n) { return { id: n.id, titulo: n.titulo, img: n.img }; });
        var j = lista.map(function (x) { return x.id; }).indexOf(arrastre.nodo);
        if (j !== -1) { soltarArbol(); abrirVisor(lista, j); return; }
      }
      soltarArbol();
    });
    lienzo.addEventListener("pointercancel", soltarArbol);
    lienzo.addEventListener("dragstart", function (ev) { ev.preventDefault(); });
    var descubiertas = GRAFO.nodos.filter(function (n) { return visto(n.id); }).length;
    var leyenda = $(".arbol-leyenda");
    if (leyenda) leyenda.insertAdjacentHTML("afterbegin", "<b>" + descubiertas + " de " + GRAFO.nodos.length + " escenas descubiertas</b>");
  }

  /* ---------------------------------------------------------- ÁLBUM DE VIÑETAS */
  var rejillaAlbum = $(".album-rejilla");
  if (rejillaAlbum && window.ESCENAS) {
    var vistas2 = {}, cromos = [];
    Object.keys(ESCENAS).forEach(function (id) {
      var d = ESCENAS[id];
      if (!d[1] || id === "index" || id === "arbol" || id === "album" || vistas2[d[1]]) return;
      vistas2[d[1]] = true;
      cromos.push({ id: id, titulo: d[0], img: d[1], visto: estado.visitadas.indexOf(id) !== -1 });
    });
    // Bonus: el Albatros por dentro (al explorar los restos)
    if (estado.visitadas.indexOf("restos") !== -1 || true) {
      [["barco-plano", "El Albatros en corte"], ["barco-cubierta", "La cubierta"], ["barco-timon", "La cabina del timón"],
       ["barco-camarote", "El camarote"], ["barco-cocina", "La cocina"], ["barco-bodega", "La bodega"]].forEach(function (b) {
        cromos.push({ id: b[0], titulo: b[1], img: "img/" + b[0] + ".jpg", visto: estado.visitadas.indexOf("restos") !== -1 });
      });
    }
    var nVistos = cromos.filter(function (c) { return c.visto; }).length;
    $(".album-contador").innerHTML = "Has descubierto <b>" + nVistos + "</b> de <b>" + cromos.length + "</b> viñetas.";
    rejillaAlbum.innerHTML = cromos.map(function (c, i) {
      return '<li class="cromo' + (c.visto ? " visto" : "") + '"><button type="button" data-i="' + i + '"' + (c.visto ? "" : " disabled") + ">" +
        (c.visto ? '<img src="' + c.img + '" alt="' + c.titulo + '" loading="lazy">' : '<span class="tapado">?</span>') +
        '<span class="cromo-num">' + (i + 1) + "</span><b>" + (c.visto ? c.titulo : "· · ·") + "</b></button></li>";
    }).join("");
    rejillaAlbum.addEventListener("click", function (ev) {
      var b = ev.target.closest("button[data-i]");
      if (!b) return;
      var c = cromos[+b.dataset.i];
      var vistosA = cromos.filter(function (x) { return x.visto; });
      abrirVisor(vistosA, vistosA.indexOf(c));
    });
  }

  /* ---------------------------------------------------------- PARTIDAS GUARDADAS (5 ranuras) */
  // Se guarda la PARTIDA (dónde estás, mochila, notas, recorrido, fallos…). La colección (finales, logros, Wilson,
  // escenas descubiertas) es común a todas las ranuras.
  var CAMPOS_PARTIDA = ["inv", "recorrido", "camino", "fallos", "bloc", "botiquinUsado", "pistas", "puntos"];
  if (!Array.isArray(estado.ranuras)) estado.ranuras = [null, null, null, null, null];
  var jugando = pagina !== "index" && !body.dataset.meta && !body.dataset.final;
  function copia(x) { return x === undefined ? undefined : JSON.parse(JSON.stringify(x)); }
  function pintarRanuras() {
    var lista = estado.ranuras.map(function (r, i) {
      var cab = '<span class="ranura-num">' + (i + 1) + "</span>";
      if (!r) {
        return '<li class="ranura vacia">' + cab + '<div class="ranura-info"><b>Ranura vacía</b></div><div class="ranura-acciones">' +
          (jugando ? '<button type="button" data-guardar="' + i + '">Guardar aquí</button>' : "") + "</div></li>";
      }
      var d = (window.ESCENAS && ESCENAS[r.pagina]) || [r.pagina, ""];
      var objetos = (r.datos.inv || []).filter(function (o) { return ORDEN.indexOf(o) !== -1; }).length;
      return '<li class="ranura">' + cab + (d[1] ? '<img src="' + d[1] + '" alt="">' : '<span class="ranura-sin">?</span>') +
        '<div class="ranura-info"><b>' + d[0] + "</b><small>" + r.fecha + " · " + objetos + (objetos === 1 ? " objeto" : " objetos") +
        " · " + (r.datos.recorrido || []).length + " escenas</small></div>" +
        '<div class="ranura-acciones"><button type="button" data-cargar="' + i + '">Cargar</button>' +
        (jugando ? '<button type="button" data-guardar="' + i + '">Sobrescribir</button>' : "") +
        '<button type="button" class="borrar" data-borrar="' + i + '">Borrar</button></div></li>';
    }).join("");
    dlg.innerHTML = '<header><h2>Partidas guardadas</h2><button type="button" class="cerrar" aria-label="Cerrar">✕</button></header>' +
      '<div class="contenido"><p class="ranuras-ayuda">' + (jugando ? "Guarda tu partida en una de las 5 ranuras o carga otra." :
        "Elige una partida guardada para seguir jugando. (Para guardar, hazlo durante la partida.)") +
      ' Los finales, logros y Wilson que consigas son comunes a todas las partidas.</p><ul class="ranuras">' + lista + "</ul></div>";
    $(".cerrar", dlg).addEventListener("click", function () { dlg.close(); });
  }
  function confirmar(boton, texto, accion) {
    if (boton.dataset.seguro) { accion(); return; }
    boton.dataset.seguro = "1"; var antes = boton.textContent; boton.textContent = texto; boton.classList.add("aviso-confirmar");
    setTimeout(function () { if (boton.isConnected) { delete boton.dataset.seguro; boton.textContent = antes; boton.classList.remove("aviso-confirmar"); } }, 3000);
  }
  function abrirPartidas() {
    if (!dlg) return;
    pintarRanuras();
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
  }
  if (dlg) dlg.addEventListener("click", function (ev) {
    var g = ev.target.closest("[data-guardar]"), c = ev.target.closest("[data-cargar]"), b = ev.target.closest("[data-borrar]");
    if (g) {
      var i = +g.dataset.guardar;
      var guardar = function () {
        var datos = {};
        CAMPOS_PARTIDA.forEach(function (k) { datos[k] = copia(estado[k]); });
        var ahora = new Date();
        estado.ranuras[i] = { pagina: pagina, datos: datos,
          fecha: ahora.toLocaleDateString("es-ES") + " " + ahora.toTimeString().slice(0, 5) };
        guardar_();
        pintarRanuras();
        toast("Partida guardada", "Ranura " + (i + 1) + ": " + (((window.ESCENAS || {})[pagina] || [pagina])[0]), "diario");
        sonar("bien");
      };
      if (estado.ranuras[i]) confirmar(g, "¿Sobrescribir? Pulsa otra vez", guardar); else guardar();
    } else if (c) {
      var r = estado.ranuras[+c.dataset.cargar];
      if (!r) return;
      var cargar = function () {
        CAMPOS_PARTIDA.forEach(function (k) { estado[k] = copia(r.datos[k]); });
        estado.ultima = r.pagina + ".html";
        guardar_();
        dlg.close();
        ir(r.pagina + ".html");
      };
      if (jugando) confirmar(c, "¿Cargar? Perderás lo no guardado", cargar); else cargar();
    } else if (b) {
      var j2 = +b.dataset.borrar;
      confirmar(b, "¿Borrar? Pulsa otra vez", function () { estado.ranuras[j2] = null; guardar_(); pintarRanuras(); });
    }
  });
  function guardar_() { guardar(); }
  $$("[data-partidas]").forEach(function (b) { b.addEventListener("click", abrirPartidas); });
  document.addEventListener("keydown", function (ev) {
    if (ev.target.matches && ev.target.matches("input, textarea")) return;
    if (ev.key === "g" || ev.key === "G") abrirPartidas();
  });

  /* ---------------------------------------------------------- PUNTOS DE INTERÉS EN LA VIÑETA */
  if (!estado.puntos || typeof estado.puntos !== "object") estado.puntos = {};
  var globo = null;
  function cerrarGlobo() { if (globo) { globo.remove(); globo = null; } $$(".punto-interes.abierto").forEach(function (p) { p.classList.remove("abierto"); }); }
  $$(".punto-interes").forEach(function (p) {
    var clave = pagina + "/" + p.dataset.i;
    if (estado.puntos[clave]) p.classList.add("examinado");
    p.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var yaAbierto = p.classList.contains("abierto");
      cerrarGlobo();
      if (yaAbierto) return;
      p.classList.add("abierto", "examinado");
      if (!estado.puntos[clave]) { estado.puntos[clave] = true; guardar(); sonar("clic"); }
      var obj = p.dataset.objeto;
      globo = document.createElement("div");
      globo.className = "globo-vineta";
      globo.innerHTML = "<b>" + p.dataset.titulo + "</b><p>" + p.dataset.texto + "</p><div class=\"globo-botones\">" +
        '<button type="button" class="globo-apuntar">&#9998; Apuntar</button>' +
        (obj ? (tiene(obj) ? '<span class="globo-ya">Ya llevas: ' + OBJETOS[obj] + "</span>" : '<button type="button" class="globo-coger">Coger: ' + OBJETOS[obj] + "</button>") : "") +
        "</div>";
      var marco = p.closest(".hero-marco");
      marco.appendChild(globo);
      var x = p.offsetLeft + p.offsetWidth / 2, y = p.offsetTop;
      globo.style.left = Math.max(10, Math.min(marco.clientWidth - globo.offsetWidth - 10, x - globo.offsetWidth / 2)) + "px";
      var arriba = y - globo.offsetHeight - 14;
      globo.style.top = (arriba > 6 ? arriba : Math.min(marco.clientHeight - globo.offsetHeight - 6, p.offsetTop + p.offsetHeight + 12)) + "px";
      globo.classList.toggle("debajo", arriba <= 6);
      $(".globo-apuntar", globo).addEventListener("click", function (e) { e.stopPropagation(); apuntar(p.dataset.titulo + ": " + p.dataset.texto); this.disabled = true; this.textContent = "Apuntado ✓"; });
      var bc = $(".globo-coger", globo);
      if (bc) bc.addEventListener("click", function (e) { e.stopPropagation(); conseguir(obj); bc.outerHTML = '<span class="globo-ya">¡Conseguido!</span>'; });
    });
  });
  document.addEventListener("click", function (ev) { if (globo && !ev.target.closest(".globo-vineta")) cerrarGlobo(); });
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") cerrarGlobo(); });

  /* ---------------------------------------------------------- MOCHILA DESPLEGABLE */
  var botonMochila = $('[data-abrir="mochila"]'), panelMochila = $(".panel-mochila");
  function alternarMochila(abrir) {
    if (!panelMochila) return;
    if (abrir === undefined) abrir = panelMochila.hidden;
    panelMochila.hidden = !abrir;
    botonMochila.setAttribute("aria-expanded", abrir ? "true" : "false");
    botonMochila.classList.toggle("activo", abrir);
    if (abrir && typeof alternarLogros === "function") alternarLogros(false);
  }
  if (botonMochila) {
    botonMochila.addEventListener("click", function (ev) { ev.stopPropagation(); alternarMochila(); });
    document.addEventListener("click", function (ev) {
      if (!ev.target.closest(".desplegable-mochila") || ev.target.closest(".viajar")) alternarMochila(false);
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.target.matches && ev.target.matches("input, textarea")) return;
      if (ev.key === "m" || ev.key === "M") alternarMochila();
      else if (ev.key === "Escape") alternarMochila(false);
    });
  }

  /* ---------------------------------------------------------- MENÚ ☰ (todas las páginas) */
  var botonMenu = $('[data-abrir="menu"]'), panelMenu = $(".panel-menu");
  var TIPO_FIN = { rescate: "bueno", balsa: "bueno", secreto: "secreto", deriva: "malo", herido: "malo", trampa: "malo", ahogado: "malo" };
  function abrirFinales() {
    if (!dlg) return;
    var orden = ["rescate", "balsa", "secreto", "deriva", "herido", "trampa", "ahogado"];
    dlg.innerHTML = '<header><h2>Mis finales · ' + estado.finales.length + ' de 7</h2><button type="button" class="cerrar" aria-label="Cerrar">✕</button></header>' +
      '<div class="contenido"><ul class="finales">' + orden.map(function (f) {
        var si = estado.finales.indexOf(f) !== -1, d = (window.ESCENAS || {})["final-" + f] || [FINALES[f], ""];
        var tipo = TIPO_FIN[f];
        return '<li class="final-carta ' + tipo + (si ? " conseguido" : "") + '">' + (si ? '<a href="final-' + f + '.html">' : "<span>") +
          '<img src="' + d[1] + '" alt="">' + (si ? "</a>" : "</span>") + "<b>" + FINALES[f] + "</b><span>" +
          { bueno: "Final bueno", malo: "Final malo", secreto: "Final secreto" }[tipo] + "</span></li>";
      }).join("") + '</ul><p class="resumen">Escenas descubiertas: <b>' + Math.min(estado.visitadas.length, +body.dataset.total || 40) +
      " de " + (+body.dataset.total || 40) + "</b> · Wilson: <b>" + estado.wilsons.length + " de 6</b></p></div>";
    $(".cerrar", dlg).addEventListener("click", function () { dlg.close(); });
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
  }
  function pintarMenu() {
    var items = [];
    if (estado.ultima && estado.ultima !== pagina + ".html") items.push(['<a href="' + estado.ultima + '">', "&#9654;", "Continuar donde lo dejaste", "</a>"]);
    if (pagina !== "index") items.push(['<a href="index.html">', "&#8962;", "Volver a la portada", "</a>"]);
    items.push(['<button type="button" data-menu="partidas">', "&#128190;", "Partidas guardadas", "</button>"]);
    items.push(['<button type="button" data-menu="finales">', "&#9733;", "Mis finales (" + estado.finales.length + "/7)", "</button>"]);
    items.push(['<button type="button" data-menu="logros">', "&#127941;", "Logros (" + estado.logros.length + "/" + LOGROS.length + ")", "</button>"]);
    if (pagina !== "arbol") items.push(['<a href="arbol.html">', "&#127795;", "Árbol de decisiones", "</a>"]);
    if (pagina !== "album") items.push(['<a href="album.html">', "&#128444;", "Álbum de viñetas", "</a>"]);
    items.push(['<button type="button" data-menu="borrar" class="menu-peligro">', "&#128465;", "Borrar todo el progreso", "</button>"]);
    panelMenu.innerHTML = "<ul>" + items.map(function (i) { return "<li>" + i[0] + '<span class="menu-ico">' + i[1] + "</span>" + i[2] + i[3] + "</li>"; }).join("") + "</ul>";
  }
  function alternarMenu(abrir) {
    if (!panelMenu) return;
    if (abrir === undefined) abrir = panelMenu.hidden;
    if (abrir) { pintarMenu(); if (typeof alternarLogros === "function") alternarLogros(false); if (typeof alternarMochila === "function") alternarMochila(false); }
    panelMenu.hidden = !abrir;
    botonMenu.setAttribute("aria-expanded", abrir ? "true" : "false");
    botonMenu.classList.toggle("activo", abrir);
  }
  if (botonMenu) {
    botonMenu.addEventListener("click", function (ev) { ev.stopPropagation(); alternarMenu(); });
    panelMenu.addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-menu]");
      if (!b) return;
      ev.stopPropagation();
      if (b.dataset.menu === "partidas") { alternarMenu(false); abrirPartidas(); }
      else if (b.dataset.menu === "finales") { alternarMenu(false); abrirFinales(); }
      else if (b.dataset.menu === "logros") { alternarMenu(false); abrirLogros(); }
      else if (b.dataset.menu === "borrar") {
        if (!b.dataset.seguro) { b.dataset.seguro = "1"; b.lastChild.textContent = "¿Seguro? Se borra TODO. Pulsa otra vez"; return; }
        estado = { inv: [], pistas: [], visitadas: ["index"], recorrido: [], camino: [], finales: [], logros: [], wilsons: [], fallos: {}, bloc: "", sonido: estado.sonido };
        guardar();
        location.href = "index.html";
      }
    });
    document.addEventListener("click", function (ev) { if (!ev.target.closest(".desplegable-menu")) alternarMenu(false); });
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") alternarMenu(false); });
  }
  // Portada: «Continuar donde lo dejaste» como segunda opción si hay partida a medias
  if (pagina === "index" && estado.ultima) {
    var olP = $(".decisiones ol");
    if (olP) olP.insertAdjacentHTML("beforeend", '<li><a class="decision" href="' + estado.ultima + '"><span class="tecla">2</span>' +
      '<span class="texto">Continuar donde lo dejaste</span><span class="flecha" aria-hidden="true">&#10148;</span></a></li>');
  }

  /* ---------------------------------------------------------- LO QUE YA HICISTE SE NOTA AL VOLVER (en esta partida) */
  // Cueva: si ya abriste la lata, no se ofrece abrirla otra vez (el diario se relee en el bloc)
  if (pagina === "cueva" && tiene("diario")) {
    $$(".relato .parrafo").forEach(function (p) {
      if (/lata met[aá]lica/.test(p.textContent)) p.innerHTML = "En el fondo de la sala sigue el hueco de la roca donde estaba la lata, ahora vacía. El diario de Elías lo llevas tú (puedes releerlo en el bloc).";
    });
    var opLata = $('.decisiones a[href="diario.html"]');
    if (opLata) opLata.closest("li").hidden = true;
  }
  // Búnker: si ya lo abriste en esta partida, la puerta sigue abierta
  if (pagina === "bunker" && estado.camino.indexOf("radio") !== -1) {
    $$(".relato .parrafo").forEach(function (p) {
      if (/candado de combinaci/.test(p.textContent)) p.innerHTML = "La puerta de acero está entreabierta, tal como la dejaste: el candado cuelga abierto del pestillo.";
    });
    var opCand = $('.decisiones a[href="codigo-bunker.html"]');
    if (opCand) { opCand.setAttribute("href", "radio.html"); $(".texto", opCand).textContent = "Entrar en el búnker"; }
  }
  // Numeración de las opciones: sin huecos cuando alguna se oculta (así coincide con las teclas 1-2-3).
  // También se llama desde aplicarRequisitos(), que muestra u oculta opciones al coger o gastar objetos.
  function numerarOpciones() {
    $$(".decisiones").forEach(function (d) {
      var n = 0;
      $$("li", d).forEach(function (li) { if (li.hidden) return; var t = $(".tecla", li); if (t) t.textContent = ++n; });
    });
  }
  numerarOpciones();

  /* ---------------------------------------------------------- AVISOS EN LAS ZONAS CLICABLES
     Nada de parpadeo continuo (destriparía los puzles): unos pulsos suaves al entrar en la escena,
     al abrir una zona del barco y tras 15 s sin tocar nada. Solo sobre lo que queda por mirar. */
  var SEL_AVISO = ".punto-interes:not(.examinado), .zona-barco:not(.inundada), .punto:not(.revisado):not(.buscando)";
  function avisarZonas() {
    if (document.hidden) return;
    $$(SEL_AVISO).filter(function (el) { return el.offsetParent !== null && !el.closest("[hidden]"); }).forEach(function (el) {
      el.classList.remove("avisa");
      void el.offsetWidth;                         // reinicia la animación si ya estaba puesta
      el.classList.add("avisa");
    });
  }
  document.addEventListener("animationend", function (ev) {
    if (ev.animationName === "aviso-zona") ev.target.classList.remove("avisa");
  });
  if ($(SEL_AVISO)) {
    setTimeout(avisarZonas, 1400);                 // tras la entrada de la viñeta
    var esperaAviso = null;
    var rearmarAviso = function () { clearTimeout(esperaAviso); esperaAviso = setTimeout(avisarZonas, 15000); };
    ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (t) { document.addEventListener(t, rearmarAviso, { passive: true }); });
    rearmarAviso();
    // En el barco: al empezar la marea se ven las zonas, y al entrar en una, sus escondites
    document.addEventListener("click", function (ev) {
      if (ev.target.closest(".comenzar-barco .boton-comenzar, .zona-barco")) setTimeout(avisarZonas, 450);
    });
  }
})();
