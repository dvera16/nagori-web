"use strict";
/* Los dibujos de la hoja, como los pinta la app: iconos, esferas de los ánimos (MoodGlyph.kt) y la rama de acuarela que
   se pinta sola al entrar (WatercolorReveal.kt). Los trazos vienen de dibujos.js. */
const SVG = "http://www.w3.org/2000/svg";
function svg(tipo, atributos, padre) {
  const e = document.createElementNS(SVG, tipo);
  for (const [k, v] of Object.entries(atributos)) e.setAttribute(k, v);
  padre?.append(e);
  return e;
}
function ponerIcono(lienzo, nombre) {
  const { d, trazo } = ICONOS[nombre];
  lienzo.setAttribute("viewBox", "0 0 24 24");
  lienzo.setAttribute("aria-hidden", "true");
  lienzo.replaceChildren();
  svg("path", trazo ? { d, fill: "none", stroke: "currentColor", "stroke-width": 1.75, "stroke-linecap": "round", "stroke-linejoin": "round" } : { d, fill: "currentColor" }, lienzo);
}
document.querySelectorAll("[data-icono]").forEach(e => ponerIcono(e.tagName === "svg" ? e : e.appendChild(document.createElementNS(SVG, "svg")), e.dataset.icono));

/** Esfera de papel con el ánimo dentro (MoodSphere): sombra, papel, canto con el pigmento, brillo y dibujo. */
function dibujarAnimo(nombre) {
  const a = DIBUJOS[nombre], r = 22, lienzo = svg("svg", { viewBox: "0 0 48 48", "aria-hidden": "true" });
  for (let i = 6; i; i--) svg("path", { d: a.esfera, transform: `translate(0 ${i * .6})`, fill: "#5a4028", "fill-opacity": .028 * (1 - i / 7) }, lienzo);
  for (const elegida of [false, true]) {
    const capa = svg("g", { class: elegida ? "elegida" : "suelta" }, lienzo), canto = elegida ? a.cantoElegido : a.canto, id = `papel-${nombre}-${elegida}`;
    const luz = svg("radialGradient", { id, gradientUnits: "userSpaceOnUse", cx: 24 - r * .25, cy: 24 - r * .3, r: r * 1.25 }, capa);
    for (const [offset, color, opacidad] of [[0, "#fff4e0", .62], [.7, "#fff4e0", .3], [1, canto, .16]]) svg("stop", { offset, "stop-color": color, "stop-opacity": opacidad }, luz);
    svg("path", { d: a.esfera, fill: `url(#${id})` }, capa);
    if (elegida) svg("path", { d: a.esfera, fill: a.color, "fill-opacity": .2 }, capa);
    svg("path", { d: a.esfera, fill: "none", stroke: canto, "stroke-opacity": .1, "stroke-width": 3.5 }, capa);
    svg("path", { d: a.esfera, fill: "none", stroke: canto, "stroke-opacity": elegida ? .85 : .5, "stroke-width": elegida ? 1.5 : 1 }, capa);
  }
  const punto = grados => { const t = grados * Math.PI / 180; return `${24 + Math.cos(t) * r * .78} ${24 + Math.sin(t) * r * .78}`; };
  svg("path", { d: `M${punto(200)}A${r * .78} ${r * .78} 0 0 1 ${punto(255)}`, fill: "none", stroke: "#fff", "stroke-opacity": .5, "stroke-width": 1.6, "stroke-linecap": "round" }, lienzo);
  const dibujo = svg("g", { transform: "translate(9.12 9.12) scale(1.24)" }, lienzo), [relleno, claro, tinta] = a.trazos;
  if (relleno) svg("path", { d: relleno, fill: a.relleno, "fill-opacity": .86 }, dibujo);
  if (claro) svg("path", { d: claro, fill: a.color, "fill-opacity": .22 }, dibujo);
  svg("path", { d: tinta, fill: a.tinta }, dibujo);
  return lienzo;
}

/** La rama: el mapa dice cuándo llega el agua a cada punto; por delante va un velo y detrás una franja aún húmeda. */
(async function pintarRama() {
  const hueco = document.getElementById("rama"), DURA = 1.6;
  const cargar = ruta => new Promise((si, no) => { const i = new Image(); i.onload = () => si(i); i.onerror = no; i.src = ruta; });
  const imagen = await cargar("recursos/rama.webp").catch(() => null);
  if (!imagen) return;
  imagen.alt = "";
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { hueco.append(imagen); return; }
  const lienzo = document.createElement("canvas");
  try {
    const mapa = await cargar("recursos/rama-mapa.webp");
    lienzo.width = imagen.naturalWidth; lienzo.height = imagen.naturalHeight;
    const gl = lienzo.getContext("webgl", { antialias: false }), programa = gl.createProgram();
    for (const [tipo, codigo] of [[gl.VERTEX_SHADER, "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}"],
      [gl.FRAGMENT_SHADER, `precision mediump float;uniform sampler2D imagen,mapa;uniform float reloj;varying vec2 v;void main(){
        vec4 c=texture2D(imagen,v);float edad=reloj-texture2D(mapa,v).r*${DURA};
        float frente=clamp(edad/.12,0.,1.),agua=clamp((edad+.35)/.35,0.,1.)*.22*step(reloj,${DURA}),humedo=frente*(1.-clamp((edad-.1)/.9,0.,1.))*.45;
        vec3 g=vec3(dot(c.rgb,vec3(.2126,.7152,.0722))),t=mix(c.rgb,(g+(c.rgb-g)*1.35)*.78,humedo);
        float a=c.a*max(frente,agua);gl_FragColor=vec4(t*a,a);}`]]) {
      const s = gl.createShader(tipo); gl.shaderSource(s, codigo); gl.compileShader(s); gl.attachShader(programa, s);
    }
    gl.linkProgram(programa);
    if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) throw new Error("sin sombreado");
    gl.useProgram(programa);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(programa, "p");
    gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    [imagen, mapa].forEach((textura, n) => {
      gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const [k, v] of [["WRAP_S", "CLAMP_TO_EDGE"], ["WRAP_T", "CLAMP_TO_EDGE"], ["MIN_FILTER", "LINEAR"], ["MAG_FILTER", "LINEAR"]]) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}`], gl[v]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, textura);
      gl.uniform1i(gl.getUniformLocation(programa, n ? "mapa" : "imagen"), n);
    });
    const reloj = gl.getUniformLocation(programa, "reloj");
    hueco.append(lienzo);
    let inicio = 0;
    requestAnimationFrame(function paso(ahora) {
      inicio ||= ahora;
      const t = (ahora - inicio) / 1000 - .35;
      gl.uniform1f(reloj, t); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (t < DURA + 1.12) requestAnimationFrame(paso);
      else { hueco.replaceChildren(imagen); gl.getExtension("WEBGL_lose_context")?.loseContext(); }
    });
  } catch { hueco.replaceChildren(imagen); }
})();
