/* Genera /en/index.html (home en inglés, página propia e indexable) a partir de index.html.
 *
 * Por qué: la home cambia de idioma con JavaScript, pero Google y los robots de IA leen el HTML tal cual.
 * Sin una página en inglés con su propia URL, la versión en inglés no existe para ellos.
 *
 * Uso (cada vez que cambie index.html o js/i18n-strings.js):
 *   cd tools && npm install   (solo la primera vez)
 *   npm run build-en
 *
 * Aplica las traducciones EN igual que js/i18n.js, ajusta el <head> (canonical, Open Graph, JSON-LD)
 * y convierte las rutas relativas en absolutas (la página vive en /en/). */
const fs = require("fs"), path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.resolve(__dirname, "..");
const SITE = "https://arquiplaneta.com";
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const sandbox = { window: {} };
new Function("window", fs.readFileSync(path.join(ROOT, "js/i18n-strings.js"), "utf8"))(sandbox.window);
const EN = sandbox.window.I18N_STRINGS.en;
const missing = new Set();
const t = k => { if (!(k in EN)) missing.add(k); return EN[k] ?? ""; };

const dom = new JSDOM(html);
const d = dom.window.document;
const $$ = s => [...d.querySelectorAll(s)];

/* ── 1. Textos (misma lógica que js/i18n.js → apply) ── */
d.documentElement.lang = "en";
d.documentElement.setAttribute("data-page-lang", "en");
$$("[data-i18n]").forEach(el => { el.textContent = t(el.getAttribute("data-i18n")); });
$$("[data-i18n-html]").forEach(el => { el.innerHTML = t(el.getAttribute("data-i18n-html")); });
$$("[data-i18n-list]").forEach(el => {
  el.textContent = "";
  t(el.getAttribute("data-i18n-list")).split("·").map(s => s.trim()).filter(Boolean)
    .forEach(item => { const li = d.createElement("li"); li.textContent = item; el.appendChild(li); });
});
$$("[data-form-lang]").forEach(el => el.setAttribute("value", "en"));
$$("[data-i18n-attr]").forEach(el => el.getAttribute("data-i18n-attr").split(";").forEach(pair => {
  const p = pair.split(":"); if (p.length === 2) el.setAttribute(p[0].trim(), t(p[1].trim()));
}));
$$("[data-lang-btn]").forEach(b => {
  if (b.getAttribute("data-lang-btn") === "en") b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
});
$$("[data-privacy-link]").forEach(a => a.setAttribute("href", "/en/privacy.html"));

/* ── 2. <head>: URL propia, Open Graph y redes en inglés ── */
const meta = (sel, attr, val) => { const el = d.querySelector(sel); if (!el) throw new Error("falta " + sel); el.setAttribute(attr, val); };
meta('link[rel="canonical"]', "href", `${SITE}/en/`);
meta('meta[property="og:url"]', "content", `${SITE}/en/`);
meta('meta[property="og:title"]', "content", "Arquiplaneta | External technical team for every project stage");
meta('meta[property="og:description"]', "content", t("meta.description"));
meta('meta[property="og:image:alt"]', "content", "Arquiplaneta logo and a BIM model with coordinated MEP systems");
meta('meta[property="og:locale"]', "content", "en_US");
meta('meta[property="og:locale:alternate"]', "content", "es_AR");
meta('meta[name="twitter:title"]', "content", "Arquiplaneta | External technical team");
meta('meta[name="twitter:description"]', "content", "Construction documents, BIM and MEP coordination from schematic design to as-built.");
[...d.head.childNodes].forEach(n => { if (n.nodeType === 8) n.remove(); }); // comentarios internos del head

/* ── 3. Datos estructurados en inglés ── */
const ld = d.querySelector('script[type="application/ld+json"]');
const graph = JSON.parse(ld.textContent)["@graph"];
const org = graph.find(n => n["@id"] === `${SITE}/#organization`);
org.description = "External technical team providing construction documents, BIM modeling and coordination of architecture, structures and MEP for developers, contractors, architecture and engineering firms.";
org.areaServed = ["Argentina", "Uruguay", "Chile", "Spain", "United States", "Canada", "United Kingdom"].map(name => ({ "@type": "Country", name }));
org.knowsAbout = ["BIM", "Revit", "BIM coordination", "Construction documents", "MEP", "Quantity take-offs"];
org.hasOfferCatalog = { "@type": "OfferCatalog", name: "Services",
  itemListElement: [1, 2, 3, 4, 5, 6, 7].map(i => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: t(`sv${i}.t`) } })) };
const enGraph = [
  org,
  { "@type": "WebPage", "@id": `${SITE}/en/#webpage`, url: `${SITE}/en/`, name: t("meta.title"), description: t("meta.description"),
    inLanguage: "en", isPartOf: { "@id": `${SITE}/#website` }, about: { "@id": `${SITE}/#organization` } },
  { "@type": "FAQPage", "@id": `${SITE}/en/#faq`, inLanguage: "en",
    mainEntity: [1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => ({ "@type": "Question", name: t(`faq.${i}.q`),
      acceptedAnswer: { "@type": "Answer", text: t(`faq.${i}.a`) } })) },
];
ld.textContent = "\n" + JSON.stringify({ "@context": "https://schema.org", "@graph": enGraph }, null, 2) + "\n  ";

/* ── 4. Rutas relativas → absolutas (la página vive en /en/) ── */
const rel = u => u && !/^(\/|#|[a-z]+:)/i.test(u);
for (const attr of ["src", "href", "data-zoom"]) $$(`[${attr}]`).forEach(el => {
  const u = el.getAttribute(attr); if (rel(u)) el.setAttribute(attr, "/" + u);
});
$$("[srcset]").forEach(el => el.setAttribute("srcset", el.getAttribute("srcset").split(",").map(s => {
  const [u, ...rest] = s.trim().split(/\s+/); return [rel(u) ? "/" + u : u, ...rest].join(" ");
}).join(", ")));

if (missing.size) { console.error("Faltan traducciones EN:", [...missing].join(", ")); process.exit(1); }

const out = "<!doctype html>\n<!-- Generado por tools/build-en-home.js a partir de index.html. No editar a mano: editar index.html o js/i18n-strings.js y volver a generar. -->\n"
  + d.documentElement.outerHTML + "\n";
fs.mkdirSync(path.join(ROOT, "en"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "en", "index.html"), out);
console.log("en/index.html generado (" + Math.round(out.length / 1024) + " KB)");
