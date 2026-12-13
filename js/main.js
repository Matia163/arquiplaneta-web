/* Arquiplaneta — interacciones de UI (sin dependencias). Funciona con o sin GSAP. */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var t = function (key) { return window.ARQ_I18N ? window.ARQ_I18N.t(key) : ""; };

  /* ─── Header: sólido al bajar, se oculta al scrollear hacia abajo y vuelve al subir ─── */
  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".menu-toggle");
  if (header) {
    var lastY = window.scrollY;
    /* Al saltar a una sección (link #ancla) el header no se oculta: la sección queda justo debajo de él
       (scroll-margin-top en CSS). Si se ocultara, se vería una franja de la sección anterior arriba. */
    /* Se mantiene hasta que el scroll suave se detiene (150 ms sin eventos; tope de 4 s). */
    var holding = false, holdTimer = null, holdMax = null;
    var release = function () { holding = false; clearTimeout(holdTimer); clearTimeout(holdMax); };
    var hold = function () {
      holding = true; header.classList.remove("is-hidden");
      clearTimeout(holdTimer); holdTimer = setTimeout(release, 400); /* por si el destino ya está en pantalla y no hay scroll */
      clearTimeout(holdMax); holdMax = setTimeout(release, 4000);
    };
    document.addEventListener("click", function (e) { if (e.target.closest('a[href^="#"]')) hold(); });
    window.addEventListener("hashchange", hold);
    var onScroll = function () {
      var y = window.scrollY;
      header.classList.toggle("is-solid", y > 40);
      var menuOpen = toggle && toggle.getAttribute("aria-expanded") === "true";
      if (holding) { lastY = y; clearTimeout(holdTimer); holdTimer = setTimeout(release, 150); return; }
      header.classList.toggle("is-hidden", !menuOpen && y > 500 && y > lastY + 4);
      if (y < lastY - 4) header.classList.remove("is-hidden");
      lastY = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    header.addEventListener("focusin", function () { header.classList.remove("is-hidden"); });
  }

  /* ─── Menú móvil accesible ─── */
  var overlay = document.getElementById("menu");
  if (toggle && overlay) {
    var lastFocus = null;
    var focusables = function () { return overlay.querySelectorAll("a, button"); };
    var open = function () {
      lastFocus = document.activeElement;
      overlay.classList.add("is-open");
      overlay.removeAttribute("inert");
      toggle.setAttribute("aria-expanded", "true");
      header.classList.add("is-solid");
      document.body.style.overflow = "hidden";
      setTimeout(function () { var f = focusables(); if (f.length) f[0].focus(); }, 80);
      document.dispatchEvent(new CustomEvent("menuopen"));
    };
    var close = function (restore) {
      overlay.classList.remove("is-open");
      overlay.setAttribute("inert", "");
      toggle.setAttribute("aria-expanded", "false");
      document.body.style.overflow = "";
      /* devolver el foco al botón (Safari no enfoca botones al hacer clic) */
      if (restore !== false) (lastFocus && lastFocus !== document.body && lastFocus.offsetParent ? lastFocus : toggle).focus();
    };
    overlay.setAttribute("inert", "");
    toggle.addEventListener("click", function () { toggle.getAttribute("aria-expanded") === "true" ? close() : open(); });
    overlay.addEventListener("click", function (e) { if (e.target.closest("a")) close(false); });
    document.addEventListener("keydown", function (e) {
      if (toggle.getAttribute("aria-expanded") !== "true") return;
      if (e.key === "Escape") { close(); return; }
      if (e.key === "Tab") {
        var f = focusables(); if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        var inMenu = overlay.contains(document.activeElement) || document.activeElement === toggle;
        if (!inMenu) { e.preventDefault(); first.focus(); }
        else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); toggle.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); toggle.focus(); }
      }
    });
    window.matchMedia("(min-width: 1280px)").addEventListener("change", function (m) { if (m.matches) close(false); });
  }

  /* ─── Navegación: marca la sección visible ─── */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav a[href^='#']"));
  if ("IntersectionObserver" in window && navLinks.length) {
    var byId = {};
    navLinks.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        navLinks.forEach(function (a) { a.classList.remove("is-current"); a.removeAttribute("aria-current"); });
        var a = byId[en.target.id];
        if (a) { a.classList.add("is-current"); a.setAttribute("aria-current", "true"); }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(byId).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* ─── Tabs accesibles (ciclo del proyecto y casos del banco de horas) ─── */
  function tabs(root, opts) {
    var tabEls = Array.prototype.slice.call(root.querySelectorAll('[role="tab"]'));
    var panels = tabEls.map(function (tb) { return document.getElementById(tb.getAttribute("aria-controls")); });
    if (!tabEls.length) return null;
    var current = 0;
    function select(i, focus) {
      i = (i + tabEls.length) % tabEls.length;
      tabEls.forEach(function (tb, k) {
        var on = k === i;
        tb.setAttribute("aria-selected", String(on));
        tb.tabIndex = on ? 0 : -1;
        if (panels[k]) panels[k].hidden = !on;
      });
      if (focus) tabEls[i].focus();
      var changed = i !== current;
      current = i;
      if (opts && opts.onChange) opts.onChange(i, panels[i], changed);
    }
    tabEls.forEach(function (tb, k) {
      tb.addEventListener("click", function () { select(k); });
      tb.addEventListener("keydown", function (e) {
        var map = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
        if (e.key in map) { e.preventDefault(); select(current + map[e.key], true); }
        else if (e.key === "Home") { e.preventDefault(); select(0, true); }
        else if (e.key === "End") { e.preventDefault(); select(tabEls.length - 1, true); }
      });
    });
    root.classList.add("is-ready");
    select(0);
    return { select: select, get index() { return current; }, count: tabEls.length };
  }

  var cycleEl = document.querySelector("[data-cycle]");
  if (cycleEl) {
    var nodes = cycleEl.querySelectorAll(".cycle__node");
    var cycle = tabs(cycleEl, {
      onChange: function (i, panel, changed) {
        cycleEl.style.setProperty("--p", (i / (nodes.length - 1)).toFixed(3));
        Array.prototype.forEach.call(nodes, function (n, k) { n.classList.toggle("is-done", k < i); });
        /* mantener visible el nodo activo en el carril con scroll horizontal (móvil) */
        var tabsBox = cycleEl.querySelector(".cycle__tabs");
        if (tabsBox && tabsBox.scrollWidth > tabsBox.clientWidth) {
          tabsBox.scrollTo({ left: nodes[i].offsetLeft - 16, behavior: reduce ? "auto" : "smooth" });
        }
        if (changed && panel && !reduce) {
          panel.classList.remove("is-entering"); void panel.offsetWidth; panel.classList.add("is-entering");
        }
      }
    });
    cycleEl.addEventListener("click", function (e) {
      var go = e.target.closest("[data-cycle-go]");
      if (!go || !cycle) return;
      cycle.select(parseInt(go.getAttribute("data-cycle-go"), 10) - 1, true);
    });
  }

  var casesEl = document.querySelector("[data-cases]");
  if (casesEl) {
    tabs(casesEl, {
      onChange: function (i, panel, changed) {
        if (!changed || !panel || reduce) return;
        /* con GSAP activo la animación (barras + horas que corren) la hace animations.js */
        if (document.documentElement.classList.contains("js-anim")) {
          document.dispatchEvent(new CustomEvent("casechange", { detail: { panel: panel } }));
          return;
        }
        panel.classList.add("is-animating"); void panel.offsetWidth;
        requestAnimationFrame(function () { panel.classList.remove("is-animating"); });
      }
    });
  }

  /* ─── Servicios: acordeón ─── */
  var list = document.querySelector(".services__list");
  if (list) {
    /* cerrar sin transición al cargar (si no, se ve el colapso inicial) */
    list.classList.add("no-anim", "is-ready");
    requestAnimationFrame(function () { requestAnimationFrame(function () { list.classList.remove("no-anim"); }); });
    var setOpen = function (svc, on) {
      svc.classList.toggle("is-open", on);
      svc.querySelector(".svc__toggle").setAttribute("aria-expanded", String(on));
    };
    list.addEventListener("click", function (e) {
      var head = e.target.closest(".svc__toggle");
      if (!head) return;
      var svc = head.closest(".svc");
      setOpen(svc, !svc.classList.contains("is-open"));
    });
    /* Abrir el servicio cuando se llega por ancla (#sv-3) desde el ciclo o los desafíos */
    var openFromHash = function () {
      var id = location.hash.slice(1);
      var svc = id && document.getElementById(id);
      if (svc && svc.classList.contains("svc")) setOpen(svc, true);
    };
    document.addEventListener("click", function (e) {
      var a = e.target.closest('a[href^="#sv-"]');
      if (!a) return;
      var svc = document.getElementById(a.getAttribute("href").slice(1));
      if (svc) setOpen(svc, true);
    });
    window.addEventListener("hashchange", openFromHash);
    openFromHash();
  }

  /* ─── CTAs con intención: preseleccionan la modalidad en el formulario ─── */
  var form = document.querySelector("form#consulta");
  document.addEventListener("click", function (e) {
    var a = e.target.closest("[data-intent]");
    if (!a || !form) return;
    var intent = a.getAttribute("data-intent");
    var val = intent === "hours" ? "banco-de-horas" : intent === "fixed" ? "proyecto-cerrado" : null;
    if (val) {
      var r = form.querySelector('input[name="modalidad"][value="' + val + '"]');
      if (r) r.checked = true;
    }
    /* data-need preselecciona el tipo de necesidad (p. ej. desde la sección de coordinación BIM) */
    var need = a.getAttribute("data-need");
    var sel = form.querySelector('select[name="necesidad"]');
    if (need && sel && sel.querySelector('option[value="' + need + '"]')) sel.value = need;
  });

  /* Lo mismo al llegar desde las páginas de servicio: /?modalidad=banco-de-horas&necesidad=bim-coordinacion#consulta */
  if (form) {
    var qs = new URLSearchParams(location.search);
    var qMode = qs.get("modalidad"), qNeed = qs.get("necesidad");
    var qRadio = qMode && Array.prototype.filter.call(form.querySelectorAll('input[name="modalidad"]'), function (r) { return r.value === qMode; })[0];
    if (qRadio) qRadio.checked = true;
    var qSel = form.querySelector('select[name="necesidad"]');
    if (qNeed && qSel && Array.prototype.some.call(qSel.options, function (o) { return o.value === qNeed; })) qSel.value = qNeed;
  }

  /* ─── Visor de imágenes de proyectos (documentos técnicos completos) ─── */
  var viewer = document.getElementById("viewer");
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-zoom]");
    if (!b) return;
    var src = b.getAttribute("data-zoom");
    var alt = (b.closest("figure").querySelector("img") || {}).alt || "";
    if (!viewer || typeof viewer.showModal !== "function") { window.open(src, "_blank", "noopener"); return; }
    var img = viewer.querySelector(".viewer__img");
    img.src = src; img.alt = alt;
    viewer.querySelector("#viewer-cap").textContent = alt;
    viewer.showModal();
  });
  if (viewer) {
    /* clic fuera de la imagen (en el fondo) cierra */
    viewer.addEventListener("click", function (e) { if (e.target === viewer) viewer.close(); });
    viewer.addEventListener("close", function () { viewer.querySelector(".viewer__img").removeAttribute("src"); });
  }

  /* ─── Formulario: validación con mensajes traducidos + envío a Netlify Forms ─── */
  if (form) {
    var status = form.querySelector("[data-form-status]");
    var submitBtn = form.querySelector('button[type="submit"]');
    var modeSet = form.querySelector(".field--radios");
    var modeErr = document.getElementById("f-mode-err");

    var showError = function (input) {
      var err = document.getElementById(input.getAttribute("aria-describedby"));
      if (!err) return true;
      var text = "";
      if (input.validity.valueMissing) text = t("form.err.required");
      else if (input.validity.typeMismatch) text = t("form.err.email");
      err.textContent = text;
      input.setAttribute("aria-invalid", text ? "true" : "false");
      return !text;
    };
    var checkMode = function () {
      var ok = !!form.querySelector('input[name="modalidad"]:checked');
      if (modeErr) modeErr.textContent = ok ? "" : t("form.err.required");
      return ok;
    };
    form.querySelectorAll("input[aria-describedby], select[aria-describedby], textarea[aria-describedby]").forEach(function (i) {
      i.addEventListener("blur", function () { if (i.value || i.getAttribute("aria-invalid")) showError(i); });
      i.addEventListener("input", function () { if (i.getAttribute("aria-invalid") === "true") showError(i); });
    });
    if (modeSet) modeSet.addEventListener("change", checkMode);
    document.addEventListener("langchange", function () {
      form.querySelectorAll('[aria-invalid="true"]').forEach(showError);
      if (modeErr && modeErr.textContent) checkMode();
    });

    /* Envío: un solo flujo de confirmación para todos los casos → /gracias.html (con o sin JS).
       - sending: bloquea dobles envíos (doble clic, Enter repetido) hasta que haya respuesta.
       - Netlify Forms acepta el POST urlencoded a "/" con el campo form-name; responde 200 si el formulario
         está registrado (detectado en el deploy). Cualquier otra respuesta se informa como error. */
    var sending = false;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (sending) return;
      var fields = form.querySelectorAll("input[aria-describedby], select[aria-describedby]");
      var firstBad = null;
      fields.forEach(function (i) { if (!showError(i) && !firstBad) firstBad = i; });
      if (!checkMode() && !firstBad) firstBad = form.querySelector('input[name="modalidad"]');
      if (firstBad) { firstBad.focus(); return; }
      sending = true;
      form.setAttribute("aria-busy", "true");
      status.className = "form__status";
      status.textContent = t("form.sending");
      submitBtn.disabled = true;
      var lang = document.documentElement.lang || "es";
      var data = new URLSearchParams(new FormData(form)).toString();
      fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: data })
        .then(function (r) {
          if (!r.ok) throw new Error(r.status);
          window.location.assign("/gracias.html?lang=" + encodeURIComponent(lang));
        })
        .catch(function () {
          sending = false;
          form.removeAttribute("aria-busy");
          submitBtn.disabled = false;
          status.className = "form__status is-err";
          status.textContent = t("form.fail");
          status.focus();
        });
    });
  }

  /* ─── Atribución de leads: UTM + página de origen (se guardan durante la visita) ─── */
  (function () {
    var f = document.querySelector("form#consulta"); if (!f) return;
    var p = new URLSearchParams(location.search), keys = ["utm_source", "utm_medium", "utm_campaign"], saved = {};
    try { saved = JSON.parse(sessionStorage.getItem("arq-utm") || "{}"); } catch (e) { saved = {}; }
    keys.forEach(function (k) { if (p.get(k)) saved[k] = p.get(k).slice(0, 100); });
    if (!saved.pagina_origen) { saved.pagina_origen = (document.referrer || "directo").slice(0, 200); }
    try { sessionStorage.setItem("arq-utm", JSON.stringify(saved)); } catch (e) { /* sin persistencia */ }
    keys.concat(["pagina_origen"]).forEach(function (k) { var i = f.querySelector('[name="' + k + '"]'); if (i) i.value = saved[k] || ""; });
  })();

  /* ─── Año en footer ─── */
  var y = document.querySelector("[data-year]");
  if (y) y.textContent = new Date().getFullYear();
})();
