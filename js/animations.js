/* Arquiplaneta — sistema de animación (GSAP 3.13 + ScrollTrigger + SplitText).
 * Progressive enhancement: sin GSAP o con reduced-motion, todo el contenido queda visible.
 * Una animación protagonista por sección:
 *   hero → titular por líneas + plano real cuyas cañerías se trazan en dorado
 *   propuesta → título por líneas + aparición breve del texto (sin efecto de pintado)
 *   coordinación BIM → el modelo emerge del fondo con un barrido de máscara
 *   ciclo → carril que se dibuja y nodos en secuencia
 *   banco de horas → contadores 80/40, barra de asignación y pasos conectados
 *   proyectos → reveal de imágenes
 *   metodología → líneas que se completan
 */
(function () {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  var hasSplit = !!window.SplitText;
  if (hasSplit) gsap.registerPlugin(SplitText);

  var root = document.documentElement;
  var mm = gsap.matchMedia();
  var splits = [];
  var textCtx = null;
  /* Los títulos se dividen en líneas cuando cargan las fuentes (con otra fuente los cortes de línea
     quedarían mal). Si tardan más de 1,2 s, fontsReady resuelve false: los títulos se muestran sin la
     animación por líneas, en vez de quedar ocultos (en CSS están en opacity 0 hasta dividirse). */
  var fontsLoaded = document.fonts && document.fonts.ready ? document.fonts.ready.then(function () { return true; }) : Promise.resolve(true);
  var fontsReady = Promise.race([fontsLoaded, new Promise(function (r) { setTimeout(function () { r(false); }, 1200); })]);

  function $$(sel, ctx) { return gsap.utils.toArray(sel, ctx); }

  function killSplits() {
    if (textCtx) { textCtx.revert(); textCtx = null; }
    splits.forEach(function (s) { s.revert(); }); splits = [];
    $$('[data-anim="lines"]').forEach(function (el) { el.classList.remove("is-split"); });
  }

  /* Animaciones que dependen del texto (se rehacen al cambiar idioma).
   * rebuild=true: tras un cambio de idioma no se repiten las entradas ya vistas. */
  function buildText(rebuild) {
    killSplits();
    if (!hasSplit) return;
    textCtx = gsap.context(function () {
      $$('[data-anim="lines"]').forEach(function (el) {
        var inHero = !!el.closest(".hero");
        var s = SplitText.create(el, { type: "lines", mask: "lines", linesClass: "line" });
        splits.push(s);
        el.classList.add("is-split");
        if (rebuild && (inHero || el.dataset.seen)) return;
        gsap.from(s.lines, {
          yPercent: 110, duration: 1.05, ease: "power4.out", stagger: 0.09, delay: inHero ? 0.15 : 0,
          scrollTrigger: inHero ? null : { trigger: el, start: "top 86%", once: true, onEnter: function () { el.dataset.seen = "1"; } }
        });
      });
    });
  }

  mm.add("(prefers-reduced-motion: no-preference)", function () {
    root.classList.add("js-anim");
    if (hasSplit) root.classList.add("split-ok");

    /* ── Entradas genéricas ── */
    $$('[data-anim="fade-up"]').forEach(function (el) {
      var inHero = !!el.closest(".hero");
      gsap.fromTo(el, { y: 28, opacity: 0 }, {
        y: 0, opacity: 1, duration: 0.9, ease: "power3.out", delay: inHero ? 0.55 : 0,
        scrollTrigger: inHero ? null : { trigger: el, start: "top 88%", once: true }
      });
    });
    $$('[data-anim="stagger"]').forEach(function (group) {
      var inHero = !!group.closest(".hero");
      gsap.fromTo(group.children, { y: 24, opacity: 0 }, {
        y: 0, opacity: 1, duration: 0.8, ease: "power3.out", stagger: 0.07, delay: inHero ? 0.8 : 0,
        scrollTrigger: inHero ? null : { trigger: group, start: "top 86%", once: true }
      });
    });

    /* ── Portada: plano real; las cañerías (vectorizadas) se trazan desde el pozo de bombeo hacia afuera,
     *    luego se asienta la imagen fiel del plano y aparecen las notas técnicas. Una sola vez (~4 s). ── */
    var hp = document.querySelector("[data-hplan]");
    if (hp) {
      var base = hp.querySelector(".hplan__base"), tub = hp.querySelector(".hplan__tub"), svg = hp.querySelector(".hplan__svg");
      var pipes = svg ? $$("path", svg) : [];
      var htl = gsap.timeline({ delay: 0.2 });
      /* arranca visible (opacity .45, no 0): una imagen en opacity 0 no cuenta como pintada y retrasa el LCP */
      htl.fromTo(base, { opacity: 0.45, scale: 1.06 }, { opacity: 0.95, scale: 1, transformOrigin: "70% 45%", duration: 2.6, ease: "power2.out" }, 0);
      if (svg && pipes.length) {
        gsap.set(svg, { opacity: 1 });
        gsap.set(tub, { opacity: 0 });
        pipes.forEach(function (p) {
          var len = Math.ceil(p.getTotalLength()) + 2;
          gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
          htl.to(p, { strokeDashoffset: 0, duration: Math.min(1.6, 0.6 + len / 1400), ease: "power1.inOut" },
            0.5 + (parseFloat(p.getAttribute("data-d")) || 0) / 800);
        });
        htl.to(tub, { opacity: 1, duration: 0.9, ease: "power1.out" }, ">-0.3")
           .to(svg, { opacity: 0, duration: 0.9, ease: "power1.out" }, "<");
      }
      htl.from(hp.querySelectorAll(".hplan__chip"), { opacity: 0, duration: 0.6, ease: "power2.out", stagger: 0.25 }, "-=0.5")
         .from(".hplan__plate", { opacity: 0, duration: 0.6 }, "<");
    }

    /* ── Reveal de imágenes de proyectos ── */
    $$('[data-anim="reveal"]').forEach(function (el) {
      var img = el.querySelector("img");
      var tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 82%", once: true } });
      tl.to(el, { clipPath: "inset(0 0 0% 0)", duration: 1.25, ease: "expo.out" });
      if (img) tl.from(img, { scale: 1.18, duration: 1.5, ease: "expo.out" }, 0);
    });

    /* ── Coordinación BIM: el modelo emerge del fondo técnico ──
     * Una sola pasada (once): leve ascenso + barrido diagonal de la máscara (--sweep) que revela el modelo
     * por sectores, acompañado por una línea dorada de escaneo que se apaga al terminar. Sin movimiento
     * permanente. Con reduced-motion no se ejecuta y la imagen queda completa (--sweep: 160% en CSS). */
    $$("[data-bim]").forEach(function (fig) {
      var img = fig.querySelector("img");
      var scan = fig.querySelector(".bim__scan");
      var tl = gsap.timeline({ scrollTrigger: { trigger: fig, start: "top 78%", once: true } });
      tl.fromTo(fig, { y: 36, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: "power3.out" }, 0);
      if (img) tl.fromTo(img, { "--sweep": "-10%", scale: 1.04 }, { "--sweep": "160%", scale: 1, duration: 2.2, ease: "power2.inOut" }, 0.1);
      if (scan) tl.fromTo(scan, { xPercent: -120, opacity: 0 }, { xPercent: 620, opacity: 1, duration: 2.2, ease: "power2.inOut" }, 0.1)
                  .to(scan, { opacity: 0, duration: 0.4, ease: "power1.out" }, 1.9);
    });

    /* ── Fundadora: el sello se traza (anillos y ejes) y luego aparece el nombre ── */
    $$("[data-founder]").forEach(function (f) {
      var draws = $$("[data-founder-draw]", f);
      draws.forEach(function (p) {
        var len = Math.ceil(p.getTotalLength ? p.getTotalLength() : 1200) + 2;
        gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
      });
      var tl = gsap.timeline({ scrollTrigger: { trigger: f, start: "top 80%", once: true } });
      tl.from(f.querySelector(".fo-glow"), { opacity: 0, scale: 0.85, transformOrigin: "200px 200px", duration: 1.2, ease: "power2.out" }, 0)
        .to(draws, { strokeDashoffset: 0, duration: 1.6, ease: "power2.inOut", stagger: 0.12 }, 0.1)
        .from(f.querySelectorAll(".fo-dash, .fo-dot, .fo-tick"), { opacity: 0, duration: 0.8, ease: "power1.out" }, 0.9)
        .from(f.querySelectorAll(".founder__body > *"), { y: 18, opacity: 0, duration: 0.8, ease: "power3.out", stagger: 0.1 }, 0.7)
        .from(f.querySelector(".founder__link"), { y: 12, opacity: 0, duration: 0.6, ease: "power3.out" }, 1.2);
    });

    /* ── Ciclo: el carril se dibuja y los nodos aparecen en secuencia ── */
    var cycle = document.querySelector("[data-cycle]");
    if (cycle) {
      var tl = gsap.timeline({ scrollTrigger: { trigger: cycle, start: "top 80%", once: true } });
      tl.from(".cycle__track", { scaleX: 0, duration: 1.2, ease: "power3.inOut" })
        .from(".cycle__node", { y: 18, opacity: 0, duration: 0.6, ease: "power3.out", stagger: 0.08 }, 0.25)
        .from(".cycle__panels", { y: 30, opacity: 0, duration: 0.9, ease: "power3.out" }, 0.5);
    }

    /* ── Banco de horas ── */
    /* Contadores 80 h / 40 h: arrancan con el número bien visible y "corren" ~2 s */
    $$("[data-count]").forEach(function (el) {
      var target = parseFloat(el.getAttribute("data-count"));
      var obj = { v: 0 };
      el.textContent = "0";
      gsap.to(obj, {
        v: target, duration: 2.2, ease: "power1.inOut",
        onUpdate: function () { el.textContent = Math.round(obj.v); },
        scrollTrigger: { trigger: el, start: "top 78%", once: true }
      });
    });

    /* Barra de asignación: cada tramo se llena mientras sus horas cuentan, y el total consumido
     * ("0 h → 80 h") corre en paralelo. Se repite al cambiar de caso (evento casechange de main.js). */
    function playCase(c) {
      var segs = $$(".seg", c), nums = $$(".alloc__legend b", c), cap = c.querySelector(".alloc__cap b");
      var total = 0, tl = gsap.timeline({ onComplete: function () { gsap.set(segs, { clearProps: "transform" }); } });
      segs.forEach(function (seg, i) {
        var n = nums[i]; if (!n) return;
        var h = parseInt(n.getAttribute("data-h") || n.textContent, 10); n.setAttribute("data-h", h); total += h;
        n.textContent = "0 h"; /* todos los tramos arrancan en cero */
        var o = { v: 0 };
        tl.fromTo(seg, { scaleX: 0 }, { scaleX: 1, transformOrigin: "left center", duration: 0.9, ease: "power2.inOut" }, i * 0.7)
          .to(o, { v: h, duration: 0.9, ease: "power2.inOut", onUpdate: function () { n.textContent = Math.round(o.v) + " h"; } }, i * 0.7);
      });
      if (cap) {
        var t = { v: 0 }, capH = parseInt(cap.getAttribute("data-h") || cap.textContent, 10); cap.setAttribute("data-h", capH);
        cap.textContent = "0 h";
        tl.fromTo(t, { v: 0 }, { v: total, duration: tl.duration(), ease: "none", onUpdate: function () { cap.textContent = Math.round(t.v) + " h"; } }, 0);
        tl.eventCallback("onComplete", function () { gsap.set(segs, { clearProps: "transform" }); cap.textContent = capH + " h"; });
      }
      return tl;
    }
    var casesBox = document.querySelector("[data-cases]");
    if (casesBox) {
      ScrollTrigger.create({ trigger: casesBox, start: "top 72%", once: true, onEnter: function () {
        var vis = $$(".case", casesBox).filter(function (c) { return !c.hidden; })[0];
        if (vis) playCase(vis);
      } });
      /* antes de entrar en pantalla las barras esperan vacías */
      gsap.set($$(".case .seg", casesBox), { scaleX: 0, transformOrigin: "left center" });
      $$(".alloc__legend b, .alloc__cap b", casesBox).forEach(function (b) {
        b.setAttribute("data-h", parseInt(b.textContent, 10)); b.textContent = "0 h";
      });
      document.addEventListener("casechange", function (e) { if (e.detail && e.detail.panel) playCase(e.detail.panel); });
    }

    var steps = document.querySelector("[data-steps]");
    if (steps) {
      var items = $$(".step", steps);
      gsap.set(items, { "--fill": 0 });
      var st = gsap.timeline({ scrollTrigger: { trigger: steps, start: "top 80%", once: true } });
      items.forEach(function (it, i) {
        st.from(it.querySelector(".step__n"), { scale: 0.4, opacity: 0, duration: 0.45, ease: "back.out(2)" }, i * 0.22)
          .from(it.querySelectorAll("h4, p"), { y: 14, opacity: 0, duration: 0.5, ease: "power3.out", stagger: 0.05 }, i * 0.22 + 0.1)
          .to(it, { "--fill": 1, duration: 0.4, ease: "none" }, i * 0.22 + 0.2);
      });
    }

    /* ── Metodología: líneas que se completan en secuencia ── */
    var method = document.querySelector("[data-method]");
    if (method) {
      var ms = $$("li", method);
      gsap.set(ms, { "--fill": 0 });
      gsap.timeline({ scrollTrigger: { trigger: method, start: "top 82%", once: true } })
        .to(ms, { "--fill": 1, duration: 0.7, ease: "power2.inOut", stagger: 0.18 })
        .from(ms, { y: 20, opacity: 0, duration: 0.7, ease: "power3.out", stagger: 0.18 }, 0);
    }

    /* ── Profundidad sutil: parallax del dibujo del hero (solo desktop) ── */
    mm.add("(min-width: 1024px)", function () {
      $$("[data-parallax]").forEach(function (el) {
        var amt = Math.min(parseFloat(el.getAttribute("data-parallax")) || 0.06, 0.1) * 100;
        gsap.fromTo(el, { yPercent: 0 }, {
          yPercent: amt * 1.6, ease: "none",
          scrollTrigger: { trigger: el.closest("section"), start: "top top", end: "bottom top", scrub: true }
        });
      });
    });

    /* ── Menú móvil: stagger de links ── */
    var onMenu = function () {
      gsap.fromTo("#menu li", { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: "power3.out", stagger: 0.05, delay: 0.15 });
    };
    document.addEventListener("menuopen", onMenu);

    fontsReady.then(function (ok) {
      if (!root.classList.contains("js-anim")) return;
      if (ok) buildText(); else root.classList.remove("split-ok"); /* fuentes lentas: títulos visibles sin dividir */
    });

    return function () { root.classList.remove("js-anim", "split-ok"); document.removeEventListener("menuopen", onMenu); killSplits(); };
  });

  /* Cambio de idioma: revertir splits ANTES de que i18n reemplace los textos, luego rehacer. */
  document.addEventListener("langwillchange", killSplits);
  document.addEventListener("langchange", function () {
    if (!root.classList.contains("js-anim")) return;
    if (root.classList.contains("split-ok")) buildText(true); /* sin split-ok (fuentes lentas) los títulos no se dividen */
    ScrollTrigger.refresh();
  });

  /* Recalcular posiciones cuando cambia la altura de la página (fuentes, imágenes, acordeones). */
  fontsLoaded.then(function () { ScrollTrigger.refresh(); });
  window.addEventListener("load", function () { ScrollTrigger.refresh(); });
  var list = document.querySelector(".services__list");
  if (list) list.addEventListener("transitionend", function (e) {
    if (e.propertyName === "grid-template-rows") ScrollTrigger.refresh();
  });
})();
