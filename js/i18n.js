/* Arquiplaneta — i18n ES/EN sin dependencias.
 * Marcado:
 *   data-i18n="clave"            → textContent
 *   data-i18n-html="clave"       → innerHTML (solo textos propios con <em>, <span class="accent">, <br>)
 *   data-i18n-list="clave"       → <li> por cada ítem separado con " · "
 *   data-i18n-attr="placeholder:clave;aria-label:clave2"
 *   <title data-i18n="meta.title">, <meta name="description" data-i18n-attr="content:meta.description">
 * Diccionario: js/i18n-strings.js (JSON estricto dentro de window.I18N_STRINGS, lo valida scripts/qa_check.py).
 * Emite el evento "langchange" en document para que las animaciones se reconstruyan.
 */
(function () {
  var STRINGS = window.I18N_STRINGS || {};
  var SUPPORTED = Object.keys(STRINGS);
  var DEFAULT = "es";
  var KEY = "arq-lang";

  function store(lang) { try { localStorage.setItem(KEY, lang); } catch (e) { /* bloqueado: sin persistencia */ } }
  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }

  /* Cada home tiene su idioma fijo: / es español y /en/ es inglés (<html data-page-lang>).
     El script del <head> redirige a la otra versión si llega ?lang=… o hay una elección guardada. */
  /* Abierta como archivo local (file:///) no hay URLs /en/: se traduce en la misma página, sin idioma fijo. */
  var PAGE_LANG = location.protocol === "file:" ? null : document.documentElement.getAttribute("data-page-lang");

  function initialLang() {
    if (PAGE_LANG && SUPPORTED.indexOf(PAGE_LANG) > -1) return PAGE_LANG;
    var q = new URLSearchParams(location.search).get("lang");
    if (q && SUPPORTED.indexOf(q) > -1) return q;
    var s = stored();
    if (s && SUPPORTED.indexOf(s) > -1) return s;
    /* Sin elección explícita: español. No se usa navigator.language porque el robot de Google
       renderiza con el navegador en inglés y la home (canonical, og:locale, JSON-LD en español)
       quedaría indexada en inglés. */
    return DEFAULT;
  }

  function t(lang, key) {
    var dict = STRINGS[lang] || {};
    if (key in dict) return dict[key];
    if (window.console) console.warn("[i18n] falta clave", lang, key);
    return (STRINGS[DEFAULT] || {})[key] || "";
  }

  function apply(lang) {
    /* Aviso previo: las animaciones revierten SplitText antes de reemplazar textos */
    document.dispatchEvent(new CustomEvent("langwillchange", { detail: { lang: lang } }));
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach(function (el) { el.textContent = t(lang, el.getAttribute("data-i18n")); });
    document.querySelectorAll("[data-i18n-html]").forEach(function (el) { el.innerHTML = t(lang, el.getAttribute("data-i18n-html")); });
    /* data-i18n-list: el texto usa " · " como separador y se renderiza como <li> */
    document.querySelectorAll("[data-i18n-list]").forEach(function (el) {
      var frag = document.createDocumentFragment();
      t(lang, el.getAttribute("data-i18n-list")).split("·").forEach(function (item) {
        item = item.trim(); if (!item) return;
        var li = document.createElement("li"); li.textContent = item; frag.appendChild(li);
      });
      el.textContent = ""; el.appendChild(frag);
    });
    document.querySelectorAll("[data-form-lang]").forEach(function (el) { el.value = lang; });
    document.querySelectorAll("[data-i18n-attr]").forEach(function (el) {
      el.getAttribute("data-i18n-attr").split(";").forEach(function (pair) {
        var p = pair.split(":"); if (p.length === 2) el.setAttribute(p[0].trim(), t(lang, p[1].trim()));
      });
    });
    document.querySelectorAll("[data-lang-btn]").forEach(function (b) {
      if (b.getAttribute("data-lang-btn") === lang) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    document.querySelectorAll("[data-privacy-link]").forEach(function (a) { a.setAttribute("href", lang === "en" ? "/en/privacy.html" : "/privacidad.html"); });
    window.ARQ_LANG = lang;
    document.dispatchEvent(new CustomEvent("langchange", { detail: { lang: lang } }));
  }

  function setLang(lang) {
    if (SUPPORTED.indexOf(lang) === -1) return;
    store(lang);
    /* Si existe la versión de esta página en el otro idioma (<link rel="alternate" hreflang>), se navega a ella. */
    var alt = PAGE_LANG && lang !== PAGE_LANG && document.querySelector('link[rel="alternate"][hreflang="' + lang + '"]');
    if (alt) {
      var u = new URL(alt.href, location.href), q = new URLSearchParams(location.search);
      q.delete("lang"); u.search = q.toString(); u.hash = location.hash;
      location.assign(u.pathname + u.search + u.hash); return;
    }
    apply(lang);
  }

  document.addEventListener("click", function (e) {
    /* El selector son enlaces reales (/ y /en/) para que los buscadores los sigan; con clic normal
       se intercepta para conservar la sección (#hash) y los parámetros, o traducir en el lugar en file:///. */
    var b = e.target.closest("[data-lang-btn]");
    if (!b || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setLang(b.getAttribute("data-lang-btn"));
  });

  window.ARQ_I18N = { set: setLang, t: function (k) { return t(window.ARQ_LANG || DEFAULT, k); } };
  apply(initialLang());
})();
