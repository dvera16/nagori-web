/* Contador de visitas sin cookies (GoatCounter). Solo cuenta visitas de la web, nunca nada de la app.
   Para activarlo: escribe en CODIGO el código de la cuenta (el «xxx» de xxx.goatcounter.com).
   Mientras esté vacío no se carga nada. */
(function () {
  var CODIGO = "nagori";
  if (!CODIGO) return;
  var s = document.createElement("script");
  s.async = true;
  s.src = "https://gc.zgo.at/count.js";
  s.setAttribute("data-goatcounter", "https://" + CODIGO + ".goatcounter.com/count");
  document.body.appendChild(s);
})();
