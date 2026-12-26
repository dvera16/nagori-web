"use strict";
const ORIENTAR = 3500; // hasta aquí basta la cifra orientativa; más allá manda la medida real
const TEXTOS = {
  es: {
    documento: "Escribir en Nagori desde el PC", inicio: "Nagori, ir al inicio", idioma: "English",
    listo: "Listo", otroDia: "cambiar el día", animo: "¿Cómo estás?", pagina: "Tu página", hueco: "¿Qué pasó hoy?",
    borrador: "Guardar borrador", borradorSi: "Borrador guardado", borradorNota: "Quien use este ordenador podrá leer el borrador. Se borra cuando la página llega a tu móvil o al volver a pulsar el botón.",
    borradorFallo: "Este navegador no deja guardar borradores. No cierres la página hasta pasarla al móvil.",
    privado: "Con «Listo» pasas la página a tu móvil: la app la lee con la cámara (con Nagori Pro). Lo que escribes no sale de este navegador por internet.",
    apunta: "Apunta con tu móvil", apuntaNota: "En Nagori: Ajustes → Escribir desde el PC → Traer una página.",
    codigos: "Códigos con tu página, que van cambiando. Léelos con la cámara desde Nagori.",
    llego: "Ya está en mi móvil", volver: "Seguir escribiendo", cuesta: "¿Le cuesta leer?",
    cuestaNota: "Sube el brillo de la pantalla, evita los reflejos y acerca o aleja un poco el móvil.",
    ritmo: "Velocidad", tamano: "Tamaño",
    hecho: "Página guardada en tu móvil", hechoNota: "Al cerrar esta pestaña o escribir otra página, aquí no quedará nada de lo que has escrito.", otra: "Escribir otra página", recuperar: "No ha llegado: recuperar el texto",
    vacia: "Escribe algo antes de pasarlo.", sinFecha: "Elige una fecha.", futura: "Esa fecha aún no ha llegado.",
    larga: "Es demasiado larga para pasarla de una vez. Divídela en dos páginas.", fallo: "No se han podido crear los códigos. Prueba con otro navegador actualizado; tu texto sigue aquí.",
    palabras: n => (n === 1 ? "1 palabra" : `${n} palabras`) + (n < ORIENTAR && !cerca ? " · caben unas 4500" : ""),
    quedan: n => n ? `Te acercas al límite de una página: te quedan unas ${n} palabras.` : "Estás en el límite: apenas cabe nada más en esta página.",
    sobran: n => `Te has pasado del límite: sobran unas ${n} palabras. Corta el final, pasa esta página y sigue en otra; las dos quedarán en el mismo día.`,
    TRANQUILO: "Tranquilo", FELIZ: "Feliz", AGRADECIDO: "Agradecido", CANSADO: "Cansado", TRISTE: "Triste", ANSIOSO: "Ansioso",
  },
  en: {
    documento: "Write in Nagori from your computer", inicio: "Nagori, go to the home page", idioma: "Español",
    listo: "Done", otroDia: "change the day", animo: "How are you?", pagina: "Your page", hueco: "What happened today?",
    borrador: "Keep a draft", borradorSi: "Draft kept", borradorNota: "Anyone who uses this computer can read the draft. It’s deleted when the page reaches your phone or when you press the button again.",
    borradorFallo: "This browser won’t let us keep drafts. Don’t close the page until it’s on your phone.",
    privado: "“Done” takes the page to your phone: the app reads it with the camera (with Nagori Pro). What you write never leaves this browser over the internet.",
    apunta: "Point your phone here", apuntaNota: "In Nagori: Settings → Write from your computer → Bring a page.",
    codigos: "Codes with your page, which keep changing. Read them with the camera from Nagori.",
    llego: "It’s on my phone", volver: "Keep writing", cuesta: "Hard to read?",
    cuestaNota: "Turn up the screen brightness, avoid reflections and move your phone a little closer or farther.",
    ritmo: "Speed", tamano: "Size",
    hecho: "Page saved on your phone", hechoNota: "Once you close this tab or write another page, nothing you wrote will be left here.", otra: "Write another page", recuperar: "It didn’t arrive: get the text back",
    vacia: "Write something first.", sinFecha: "Pick a date.", futura: "That date hasn’t come yet.",
    larga: "It’s too long to send in one go. Split it into two pages.", fallo: "The codes couldn’t be created. Try another up-to-date browser; your text is still here.",
    palabras: n => (n === 1 ? "1 word" : `${n} words`) + (n < ORIENTAR && !cerca ? " · room for about 4500" : ""),
    quedan: n => n ? `You’re close to the limit for one page: room for about ${n} more words.` : "You’re at the limit: there’s hardly any room left on this page.",
    sobran: n => `You’re over the limit by about ${n} words. Cut the end, send this page and carry on in another; both will stay on the same day.`,
    TRANQUILO: "Calm", FELIZ: "Happy", AGRADECIDO: "Grateful", CANSADO: "Tired", TRISTE: "Sad", ANSIOSO: "Anxious",
  },
};
const ANIMOS = ["TRANQUILO", "FELIZ", "AGRADECIDO", "CANSADO", "TRISTE", "ANSIOSO"];
const BORRADOR = "nagori-borrador";
const CERCA = .8; // a partir de aquí se avisa de que se acaba el sitio
const VARIANTES = 3; // dibujos distintos de cada código: uno por vuelta, por si alguno se resiste
const $ = id => document.getElementById(id);
let idioma = (navigator.language || "es").toLowerCase().startsWith("es") ? "es" : "en";
let espera = 0, medida = 0, cerca = false;
let codigos = [], actual = 0, vuelta = 0, reloj = 0, aviso = "";
let ultima = null; // la página recién pasada, solo en memoria, por si se pulsó «Ya está en mi móvil» sin que llegara
const t = clave => TEXTOS[idioma][clave];

for (const valor of ANIMOS) {
  const boton = document.createElement("button"), nombre = document.createElement("span");
  boton.type = "button"; boton.className = "animo"; boton.value = valor;
  nombre.dataset.t = valor;
  boton.append(dibujarAnimo(valor), nombre);
  boton.addEventListener("click", () => { marcarAnimo(animo() === valor ? "" : valor); guardarBorrador(); }); // tocar el elegido lo quita, como en la app
  $("animos").append(boton);
}
const animo = () => document.querySelector(".animo[aria-pressed=true]")?.value ?? "";
function marcarAnimo(valor) { document.querySelectorAll(".animo").forEach(b => b.setAttribute("aria-pressed", b.value === valor)); }
marcarAnimo("");

const guardando = () => $("guardar").getAttribute("aria-pressed") === "true";
function marcarGuardar(si) {
  $("guardar").setAttribute("aria-pressed", si);
  ponerIcono($("guardar").querySelector("svg"), si ? "listo" : "guardar");
  $("guardar").querySelector("span").textContent = t(si ? "borradorSi" : "borrador");
  $("notaBorrador").hidden = !si;
}
// Fecha y hora, escritas como las escribe la app (DateProvider.kt).
function fechar() {
  const region = idioma === "es" ? "es-ES" : "en-US", dia = new Date(`${$("dia").value || hoy()}T12:00`);
  const semana = dia.toLocaleDateString(region, { weekday: "long" });
  const hora = new Date().toLocaleTimeString(region, { hour: idioma === "es" ? "2-digit" : "numeric", minute: "2-digit" });
  $("momento").textContent = `${semana[0].toUpperCase()}${semana.slice(1)} · ${hora}`;
  $("fechaTexto").textContent = dia.toLocaleDateString(region, { day: "numeric", month: "long" });
  $("fecha").setAttribute("aria-label", `${$("fechaTexto").textContent}, ${t("otroDia")}`);
}
function ponerDia(dia) { $("dia").value = dia; fechar(); }
function ponerTexto(texto) { $("texto").value = texto; estirar(); }
// El espejo lleva el mismo texto y estira la hoja con él: así se desplaza la página, no el cuadro de texto.
function estirar() { $("espejo").textContent = `${$("texto").value}\n`; }
// Al escribir, el cursor se queda a la vista con un renglón de margen por debajo, como en la app.
function seguirCursor() {
  const rollo = $("hoja").querySelector(".rollo"), letra = document.createRange(), hasta = $("texto").selectionEnd;
  letra.setStart($("espejo").firstChild, hasta); letra.setEnd($("espejo").firstChild, hasta + 1);
  const cajas = letra.getClientRects(), caja = cajas[cajas.length - 1], marco = rollo.getBoundingClientRect();
  $("texto").scrollTop = 0;
  if (!caja) return;
  const sobra = caja.bottom + caja.height * 1.5 - marco.bottom, falta = caja.top - marco.top;
  if (sobra > 0) rollo.scrollTop += sobra; else if (falta < 0) rollo.scrollTop += falta;
}

function hoy() {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n, i) => String(n).padStart(i ? 2 : 4, "0")).join("-");
}
function avisar(clave) { aviso = clave; $("aviso").textContent = clave ? t(clave) : ""; }
const pagina = () => ({ format: 1, day: $("dia").value, mood: animo() || null, text: $("texto").value.trim() });
function contar() {
  const texto = $("texto").value.trim(), n = texto ? texto.split(/\s+/).length : 0;
  $("cuenta").textContent = t("palabras")(n);
  clearTimeout(espera);
  espera = setTimeout(() => medir(n), 250);
}
// El límite depende de lo que ocupa la página ya comprimida, no de las palabras: se mide de verdad y se
// traduce a palabras de este texto. Va de 50 en 50 para que el lector de pantalla no lo repita a cada tecla.
async function medir(palabras) {
  const turno = ++medida;
  let ocupa = 0;
  try { ocupa = (await comprimir(pagina())).ocupa; } catch { /* navegador sin compresión: lo dirá al pasar la página */ }
  if (turno !== medida) return; // ya se ha escrito algo más
  cerca = ocupa >= CERCA;
  $("cuenta").textContent = t("palabras")(palabras);
  const caben = palabras / ocupa;
  const frase = ocupa > 1 ? t("sobran")(Math.max(50, Math.ceil((palabras - caben) / 50) * 50))
    : cerca ? t("quedan")(Math.floor((caben - palabras) / 50) * 50) : "";
  const nota = $("limite");
  if (nota.textContent !== frase) nota.textContent = frase;
  nota.classList.toggle("pasado", ocupa > 1);
  $("medidor").hidden = !cerca;
  $("medidor").value = Math.min(1, ocupa);
  $("medidor").classList.toggle("pasado", ocupa > 1);
}
function traducir() {
  document.documentElement.lang = idioma;
  document.title = t("documento");
  document.querySelectorAll("[data-t]").forEach(e => { e.textContent = t(e.dataset.t); });
  document.querySelectorAll("[data-aria]").forEach(e => e.setAttribute("aria-label", t(e.dataset.aria)));
  $("texto").placeholder = t("hueco");
  const otro = document.querySelector(".idioma");
  otro.textContent = idioma === "es" ? "EN" : "ES";
  otro.lang = idioma === "es" ? "en" : "es";
  otro.setAttribute("aria-label", t("idioma"));
  otro.title = t("idioma");
  marcarGuardar(guardando());
  fechar();
  avisar(aviso);
  contar();
}
function mostrar(seccion) {
  for (const id of ["hoja", "paso", "hecho"]) $(id).hidden = id !== seccion;
  $(seccion).scrollTop = 0;
  if (seccion === "hoja") estirar();
}

// --- Borrador: solo si se marca la casilla. ---
function guardarBorrador() {
  if (!guardando()) return;
  try {
    localStorage.setItem(BORRADOR, JSON.stringify({ day: $("dia").value, mood: animo(), text: $("texto").value }));
  } catch { marcarGuardar(false); avisar("borradorFallo"); }
}
function borrarBorrador() { try { localStorage.removeItem(BORRADOR); } catch { /* sin permiso tampoco había borrador */ } }
function abrirBorrador() {
  try {
    const b = JSON.parse(localStorage.getItem(BORRADOR));
    if (!b) return;
    ponerDia(b.day); marcarAnimo(b.mood); ponerTexto(b.text);
    marcarGuardar(true);
  } catch { /* borrador ilegible o sin permiso: se empieza en blanco */ }
}

// --- Códigos ---
function pintar() {
  const m = codigos[actual][vuelta % VARIANTES], borde = 4, lado = m.length + borde * 2, dpr = devicePixelRatio || 1;
  // Lo más grande que quepa entero bajo el título (cuanto mayor, antes se lee), en píxeles enteros por cuadro.
  const hueco = Math.max(260, Math.min($("paso").clientWidth - 32, innerHeight - 250)) * $("tamano").value / 100;
  const p = Math.max(2, Math.floor(hueco * dpr / lado)), lienzo = $("qr"), g = lienzo.getContext("2d");
  lienzo.width = lienzo.height = lado * p;
  lienzo.style.width = lienzo.style.height = `${lado * p / dpr}px`;
  g.fillStyle = "#fff"; g.fillRect(0, 0, lienzo.width, lienzo.height);
  g.fillStyle = "#000";
  m.forEach((fila, y) => fila.forEach((v, x) => { if (v) g.fillRect((x + borde) * p, (y + borde) * p, p, p); }));
}
function rodar() {
  clearInterval(reloj);
  pintar();
  reloj = setInterval(() => { actual = (actual + 1) % codigos.length; if (!actual) vuelta++; pintar(); }, 1000 / $("ritmo").value);
}
function parar() { clearInterval(reloj); codigos = []; }

$("hoja").addEventListener("submit", async e => {
  e.preventDefault();
  const texto = $("texto").value.trim(), dia = $("dia").value;
  if (!texto) { avisar("vacia"); $("texto").focus(); return; }
  if (!dia) { avisar("sinFecha"); $("fecha").focus(); return; }
  if (dia > hoy()) { avisar("futura"); $("fecha").focus(); return; }
  avisar("");
  $("listo").disabled = true;
  try {
    codigos = (await repartir(pagina())).map(b => QR.matrices(b, VARIANTES));
  } catch (error) { avisar(error instanceof RangeError ? "larga" : "fallo"); $("texto").focus(); return; } finally { $("listo").disabled = false; }
  actual = vuelta = 0;
  await estampar();
  mostrar("paso");
  rodar();
  $("pasoTitulo").focus();
});
// El sello de la app al dar la página por terminada; los códigos esperan a que se asiente.
async function estampar() {
  $("hoja").inert = true;
  $("sello").hidden = false;
  await new Promise(listo => setTimeout(listo, matchMedia("(prefers-reduced-motion: reduce)").matches ? 450 : 780));
  $("sello").hidden = true;
  $("hoja").inert = false;
}
$("volver").addEventListener("click", () => { parar(); mostrar("hoja"); $("texto").focus(); });
$("llego").addEventListener("click", () => {
  parar();
  borrarBorrador();
  ultima = { day: $("dia").value, mood: animo(), text: $("texto").value };
  ponerTexto(""); marcarAnimo(""); ponerDia(hoy()); marcarGuardar(false); contar();
  mostrar("hecho");
  $("hechoTitulo").focus();
});
$("recuperar").addEventListener("click", () => {
  ponerDia(ultima.day); marcarAnimo(ultima.mood); ponerTexto(ultima.text);
  ultima = null;
  contar(); guardarBorrador(); mostrar("hoja"); $("texto").focus();
});
$("otra").addEventListener("click", () => { ultima = null; mostrar("hoja"); $("texto").focus(); });
$("ritmo").addEventListener("input", rodar);
$("tamano").addEventListener("input", pintar);
addEventListener("resize", () => { if (codigos.length) pintar(); });
$("texto").addEventListener("input", () => { estirar(); seguirCursor(); contar(); if (aviso) avisar(""); });
$("hoja").addEventListener("input", guardarBorrador);
$("guardar").addEventListener("click", () => {
  marcarGuardar(!guardando());
  if (guardando()) guardarBorrador(); else borrarBorrador();
});
$("fecha").addEventListener("click", () => { try { $("dia").showPicker(); } catch { $("dia").focus(); $("dia").click(); } });
$("dia").addEventListener("input", () => { if (!$("dia").value) $("dia").value = hoy(); fechar(); avisar(""); });
document.querySelector(".idioma").addEventListener("click", () => { idioma = idioma === "es" ? "en" : "es"; traducir(); });
setInterval(fechar, 20000);
addEventListener("beforeunload", e => { if ($("texto").value.trim() && !guardando()) e.preventDefault(); });

$("dia").max = hoy();
ponerDia(hoy());
marcarGuardar(false);
abrirBorrador();
estirar();
traducir();
