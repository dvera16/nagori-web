"use strict";
/* La página, convertida en códigos QR dentro del navegador. La app los lee en pcpage/PcPageCodes.kt:
   si cambia el formato, sube la versión en los dos sitios. Tras tocar este archivo, regenera las muestras
   de los tests de la app: node scripts/muestras-escribir-pc.mjs (en el repo de Nagori). */

// Códigos QR: solo versión 10 con corrección M (57×57, 213 bytes). Varios sencillos se leen mejor que uno denso.
const QR = (() => {
  const LADO = 57, DATOS = 216, EC = 26, BLOQUES = [43, 43, 43, 43, 44], CAPACIDAD = 213;
  const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  const mul = (a, b) => a && b ? EXP[LOG[a] + LOG[b]] : 0;
  let gen = [1];
  for (let i = 0; i < EC; i++) {
    const g = new Array(gen.length + 1).fill(0);
    gen.forEach((c, j) => { g[j] ^= c; g[j + 1] ^= mul(c, EXP[i]); });
    gen = g;
  }
  function correccion(bloque) {
    const r = [...bloque, ...new Array(EC).fill(0)];
    for (let i = 0; i < bloque.length; i++) { const f = r[i]; if (f) gen.forEach((c, j) => { r[i + j] ^= mul(c, f); }); }
    return r.slice(bloque.length);
  }
  function palabras(bytes) {
    if (bytes.length > CAPACIDAD) throw new Error("No cabe en un código");
    const bits = [];
    const poner = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push(v >> i & 1); };
    poner(4, 4); poner(bytes.length, 16); bytes.forEach(b => poner(b, 8)); poner(0, 4);
    const d = [];
    for (let i = 0; i < bits.length; i += 8) d.push(parseInt(bits.slice(i, i + 8).join(""), 2));
    for (let k = 0; d.length < DATOS; k++) d.push(k % 2 ? 0x11 : 0xec);
    let p = 0;
    const bloques = BLOQUES.map(n => d.slice(p, p += n)), ecs = bloques.map(correccion), sal = [];
    for (let i = 0; i < 44; i++) bloques.forEach(b => { if (i < b.length) sal.push(b[i]); });
    for (let i = 0; i < EC; i++) ecs.forEach(e => sal.push(e[i]));
    return sal;
  }
  const MASCARAS = [(f, c) => (f + c) % 2, f => f % 2, (f, c) => c % 3, (f, c) => (f + c) % 3,
    (f, c) => ((f >> 1) + Math.floor(c / 3)) % 2, (f, c) => f * c % 2 + f * c % 3,
    (f, c) => (f * c % 2 + f * c % 3) % 2, (f, c) => ((f + c) % 2 + f * c % 3) % 2];
  function castigo(m) {
    let t = 0, negros = 0;
    for (const lineas of [m, m[0].map((_, c) => m.map(f => f[c]))]) for (const l of lineas) {
      const s = l.join("");
      for (const r of s.match(/0+|1+/g)) if (r.length > 4) t += r.length - 2;
      for (const patron of ["10111010000", "00001011101"]) for (let i = s.indexOf(patron); i >= 0; i = s.indexOf(patron, i + 1)) t += 40;
    }
    for (let f = 0; f < LADO; f++) for (let c = 0; c < LADO; c++) {
      negros += m[f][c];
      if (f && c && m[f][c] === m[f - 1][c] && m[f][c] === m[f][c - 1] && m[f][c] === m[f - 1][c - 1]) t += 3;
    }
    return t + 10 * Math.floor(Math.abs(negros / LADO / LADO * 20 - 10));
  }
  // Devuelve [variantes] dibujos de los mismos datos, del patrón más legible al menos. Un lector puede
  // atascarse siempre con un dibujo concreto; cambiarlo en cada vuelta evita que falte ese trozo.
  function matrices(bytes, variantes) {
    const m = Array.from({ length: LADO }, () => new Array(LADO).fill(0)), fijo = m.map(f => f.map(() => false));
    const fijar = (f, c, v) => { if (f >= 0 && c >= 0 && f < LADO && c < LADO) { m[f][c] = v ? 1 : 0; fijo[f][c] = true; } };
    for (let i = 0; i < LADO; i++) { fijar(6, i, i % 2 === 0); fijar(i, 6, i % 2 === 0); }
    for (const [f, c] of [[3, 3], [3, LADO - 4], [LADO - 4, 3]])
      for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); fijar(f + y, c + x, d !== 2 && d !== 4); }
    for (const f of [6, 28, 50]) for (const c of [6, 28, 50]) {
      if ((f === 6 && c !== 28) || (c === 6 && f !== 28)) continue;
      for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) fijar(f + y, c + x, Math.max(Math.abs(x), Math.abs(y)) !== 1);
    }
    for (let i = 0; i < 18; i++) { const v = 0x0a4d3 >> i & 1, a = LADO - 11 + i % 3, b = Math.floor(i / 3); fijar(a, b, v); fijar(b, a, v); }
    const formato = (mascara) => {
      let r = mascara; // la corrección M es 00
      for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >> 9) * 0x537);
      const b = (mascara << 10 | r) ^ 0x5412, v = i => b >> i & 1;
      for (let i = 0; i <= 5; i++) fijar(i, 8, v(i));
      fijar(7, 8, v(6)); fijar(8, 8, v(7)); fijar(8, 7, v(8));
      for (let i = 9; i < 15; i++) fijar(8, 14 - i, v(i));
      for (let i = 0; i < 8; i++) fijar(8, LADO - 1 - i, v(i));
      for (let i = 8; i < 15; i++) fijar(LADO - 15 + i, 8, v(i));
      fijar(LADO - 8, 8, 1);
    };
    formato(0);
    const d = palabras(bytes);
    let n = 0;
    for (let der = LADO - 1; der >= 1; der -= 2) {
      if (der === 6) der = 5;
      for (let i = 0; i < LADO; i++) for (let j = 0; j < 2; j++) {
        const c = der - j, f = (der + 1) & 2 ? i : LADO - 1 - i;
        if (!fijo[f][c]) { m[f][c] = n < d.length * 8 ? d[n >> 3] >> (7 - (n & 7)) & 1 : 0; n++; }
      }
    }
    const notas = [];
    const enmascarar = k => { for (let f = 0; f < LADO; f++) for (let c = 0; c < LADO; c++) if (!fijo[f][c] && !MASCARAS[k](f, c)) m[f][c] ^= 1; };
    for (let k = 0; k < 8; k++) { enmascarar(k); formato(k); notas.push([castigo(m), k]); enmascarar(k); }
    return notas.sort((a, b) => a[0] - b[0]).slice(0, variantes).map(([, k]) => {
      enmascarar(k); formato(k);
      const copia = m.map(f => [...f]);
      enmascarar(k);
      return copia;
    });
  }
  return { matrices, CAPACIDAD };
})();

// --- La página, comprimida y repartida. Cada código: «NG», versión, id (4), número, total, CRC-32 del conjunto (4) y datos. ---
const CABECERA = 13, TROZO = QR.CAPACIDAD - CABECERA;
// Lo que admite la app (MAX_CHUNKS y MAX_BYTES en PcPageCodes.kt).
const MAX_CODIGOS = 60, MAX_BYTES = 200000;
function crc32(b) {
  let c = -1;
  for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0); }
  return ~c >>> 0;
}
// Comprime la página y dice cuánto ocupa del máximo: por encima de 1 no cabe.
async function comprimir(pagina) {
  const json = new TextEncoder().encode(JSON.stringify(pagina));
  const flujo = new Blob([json]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  const datos = new Uint8Array(await new Response(flujo).arrayBuffer());
  return { datos, ocupa: Math.max(datos.length / (MAX_CODIGOS * TROZO), json.length / (MAX_BYTES - 1)) };
}
async function repartir(pagina) {
  const { datos, ocupa } = await comprimir(pagina);
  if (ocupa > 1) throw new RangeError("larga");
  const total = Math.ceil(datos.length / TROZO), crc = crc32(datos);
  const id = crypto.getRandomValues(new Uint8Array(4));
  return Array.from({ length: total }, (_, i) => Uint8Array.from([
    78, 71, 1, ...id, i, total, crc >>> 24, crc >>> 16 & 255, crc >>> 8 & 255, crc & 255,
    ...datos.subarray(i * TROZO, (i + 1) * TROZO)]));
}
