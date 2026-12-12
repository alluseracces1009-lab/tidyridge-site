/* Tidyridge site behaviour. Plain JS, no dependencies.
   Everything here is progressive: pages work without JavaScript. */
(function () {
  "use strict";
  var C = window.TIDYRIDGE_CONFIG || {};
  var WA = (C.contact && C.contact.whatsapp) || "919035699022";
  var doc = document;
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); };
  var waUrl = function (text) { return "https://wa.me/" + WA + "?text=" + encodeURIComponent(text); };
  var SLUG = /^[a-z0-9][a-z0-9-]{0,63}$/;
  var PACKAGES = { starter: "Starter website", premium: "Premium website", bundle: "Bundle" };

  /* ---------- Mobile navigation ---------- */
  var toggle = doc.querySelector(".menu-toggle");
  var nav = doc.getElementById("primary-nav");
  if (toggle && nav) {
    var setOpen = function (open, returnFocus) {
      toggle.setAttribute("aria-expanded", String(open));
      nav.classList.toggle("open", open);
      if (open) { var first = nav.querySelector("a"); if (first) first.focus(); }
      else if (returnFocus) toggle.focus();
    };
    toggle.addEventListener("click", function () { setOpen(toggle.getAttribute("aria-expanded") !== "true"); });
    doc.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) setOpen(false, true);
    });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) setOpen(false); });
    window.addEventListener("resize", function () { if (window.innerWidth > 960 && nav.classList.contains("open")) setOpen(false); });
  }

  /* ---------- Enquiry context (?template=...&package=...) ---------- */
  var params = new URLSearchParams(location.search);
  var ctx = {};
  var t = (params.get("template") || "").toLowerCase();
  var p = (params.get("package") || "").toLowerCase();
  if (SLUG.test(t)) ctx.template = t;
  if (Object.prototype.hasOwnProperty.call(PACKAGES, p)) ctx.package = p;

  var withContext = function (msg) {
    var extra = [];
    if (ctx.package) extra.push("Package: " + PACKAGES[ctx.package]);
    if (ctx.template) extra.push("Template ID: " + ctx.template);
    return extra.length ? msg + "\n" + extra.join("\n") : msg;
  };
  $$("[data-wa][data-wa-context]").forEach(function (a) { a.href = waUrl(withContext(a.getAttribute("data-wa"))); });
  var sel = doc.querySelector("[data-selection]");
  if (sel && (ctx.template || ctx.package)) {
    var out = sel.querySelector("[data-selection-text]");
    var bits = [];
    if (ctx.package) bits.push(PACKAGES[ctx.package]);
    if (ctx.template) bits.push("template " + ctx.template);
    out.textContent = bits.join(" · ");
    sel.hidden = false;
  }

  /* ---------- Payment buttons (off unless verified) ---------- */
  var PAY_OK = /^https:\/\/(rzp\.io|razorpay\.me|pages\.razorpay\.com)\/[A-Za-z0-9/_\-.]+$/;
  var ready = C.readiness || {};
  $$("[data-pay]").forEach(function (a) {
    var key = a.getAttribute("data-pay");
    var svc = a.getAttribute("data-service");
    var link = C.payments && C.payments.enabled && C.payments.links ? C.payments.links[key] : null;
    var ok = typeof link === "string" && PAY_OK.test(link) && ready[svc] === "available";
    var box = a.closest("[data-pay-box]");
    if (ok) { a.href = link; a.hidden = false; a.rel = "noopener"; a.target = "_blank"; if (box) box.hidden = false; }
    else { a.hidden = true; a.removeAttribute("href"); }
  });

  /* ---------- Google Forms (off until corrected) ---------- */
  var FORM_OK = /^https:\/\/docs\.google\.com\/forms\/d\/e\/[A-Za-z0-9_-]+\/viewform$/;
  $$("[data-form]").forEach(function (a) {
    var f = C.forms && C.forms[a.getAttribute("data-form")];
    if (!f || !f.enabled || !FORM_OK.test(f.url || "")) { a.hidden = true; return; }
    var u = new URL(f.url);
    var map = f.prefill || {};
    ["template", "package"].forEach(function (k) {
      if (ctx[k] && map[k] && /^entry\.\d+$/.test(map[k])) u.searchParams.set(map[k], k === "package" ? PACKAGES[ctx[k]] : ctx[k]);
    });
    if ([].slice.call(u.searchParams.keys()).length) u.searchParams.set("usp", "pp_url");
    a.href = u.toString(); a.target = "_blank"; a.rel = "noopener"; a.hidden = false;
  });

  /* ---------- Free Google profile audit (opens WhatsApp) ---------- */
  var audit = doc.getElementById("audit-form");
  if (audit) {
    audit.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!audit.reportValidity()) return;
      var v = function (id) { return (doc.getElementById(id).value || "").trim().slice(0, 120); };
      var msg = "Hi Tidyridge! I'd like a free Google profile audit.\nBusiness: " + v("a-name") + "\nArea: " + v("a-city") + "\nType: " + v("a-type");
      window.open(waUrl(msg), "_blank", "noopener");
    });
  }

  /* ---------- Template catalogue (website factory feed) ---------- */
  var cat = doc.querySelector("[data-catalogue]");
  var safePath = function (s, prefix) { return typeof s === "string" && s.indexOf(prefix) === 0 && /^\/[A-Za-z0-9/_\-.]+$/.test(s) && s.indexOf("..") < 0; };
  var el = function (tag, cls, text) { var n = doc.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  if (cat && C.catalogue && C.catalogue.enabled && C.catalogue.url) {
    fetch(C.catalogue.url, { credentials: "omit" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (data) {
      if (!data || data.schemaVersion !== 1 || !Array.isArray(data.templates)) throw new Error("schema");
      var items = data.templates.filter(function (x) {
        return x && x.status === "approved" && SLUG.test(x.id || "") && typeof x.name === "string" &&
          safePath(x.demoUrl, "/templates/demos/") && x.screenshots && safePath(x.screenshots.desktop, "/templates/previews/") && safePath(x.screenshots.mobile, "/templates/previews/");
      });
      if (!items.length) return;
      renderCatalogue(cat, items);
      if (items.length === 1) cat.querySelector("[data-cat-grid]").classList.add("single");
      cat.hidden = false;
      if (fabWatch) $$(".tpl", cat).forEach(fabWatch);
      $$("[data-cat-fallback]").forEach(function (n) { n.hidden = true; });
      var pdf = C.catalogue.lookbookPdf;
      var pdfLink = doc.querySelector("[data-lookbook-pdf]");
      if (pdfLink && C.catalogue.pdfApproved === true && safePath(pdf, "/templates/") && /\.pdf$/.test(pdf)) {
        fetch(pdf, { method: "HEAD" }).then(function (r) { if (r.ok) { pdfLink.href = pdf; pdfLink.hidden = false; } }).catch(function () {});
      }
    }).catch(function () { /* stay hidden: never show an empty or broken catalogue */ });
  }

  function renderCatalogue(root, items) {
    var grid = root.querySelector("[data-cat-grid]");
    var filters = root.querySelector("[data-cat-filters]");
    var industries = {}, pkgs = {};
    items.forEach(function (x) { industries[x.industry] = x.industryLabel || x.industry; (x.packages || []).forEach(function (k) { if (PACKAGES[k]) pkgs[k] = PACKAGES[k]; }); });
    var qs = new URLSearchParams(location.search);
    var state = { industry: industries[qs.get("industry")] ? qs.get("industry") : "all", pkg: pkgs[qs.get("tier")] ? qs.get("tier") : "all" };
    var syncUrl = function () {
      var u = new URL(location.href);
      state.industry === "all" ? u.searchParams.delete("industry") : u.searchParams.set("industry", state.industry);
      state.pkg === "all" ? u.searchParams.delete("tier") : u.searchParams.set("tier", state.pkg);
      history.replaceState(null, "", u);
    };
    var cards = items.map(function (x) {
      var li = el("li", "tpl");
      li.dataset.industry = x.industry; li.dataset.packages = (x.packages || []).join(" ");
      var shots = el("div", "shots");
      var dw = el("div", "d"), mw = el("div", "m");
      var d = el("img"); d.src = x.screenshots.desktop; d.alt = (x.screenshots.alt || x.name) + " (desktop preview)"; d.loading = "lazy"; d.width = 1366; d.height = 854;
      var m = el("img"); m.src = x.screenshots.mobile; m.alt = (x.screenshots.alt || x.name) + " (mobile preview)"; m.loading = "lazy"; m.width = 390; m.height = 844;
      dw.appendChild(d); mw.appendChild(m); shots.appendChild(dw); shots.appendChild(mw);
      var body = el("div", "body");
      body.appendChild(el("span", "id", "Template " + (x.code || x.id)));
      body.appendChild(el("h3", null, x.name));
      if (x.summary) body.appendChild(el("p", null, x.summary));
      var tags = el("ul", "tags");
      tags.appendChild(el("li", null, x.industryLabel || x.industry));
      (x.packages || []).forEach(function (k) { if (PACKAGES[k]) tags.appendChild(el("li", null, PACKAGES[k])); });
      body.appendChild(tags);
      var pk = (x.packages || [])[0] || "starter";
      var priceKey = pk === "premium" ? "website-premium" : "website-starter";
      var pr = C.pricing && C.pricing[priceKey];
      if (pr) body.appendChild(el("p", "pkg-price", (PACKAGES[pk] || pk) + " · \u20b9" + Number(pr).toLocaleString("en-IN") + " one-time"));
      var acts = el("div", "acts");
      var selling = (C.readiness || {})["website-" + pk] === "available";
      var pick = el("a", "btn btn-primary btn-sm", selling ? "Select This Template" : "Ask About This Design");
      pick.href = waUrl("Hi Tidyridge! I'm interested in the " + (PACKAGES[pk] || pk) + " with the " + x.name + " design (" + (x.code || x.id) + "). My business: ");
      pick.target = "_blank"; pick.rel = "noopener";
      var demo = el("a", "btn btn-secondary btn-sm", "View Live Demo"); demo.href = x.demoUrl; demo.target = "_blank"; demo.rel = "noopener";
      acts.appendChild(pick); acts.appendChild(demo);
      body.appendChild(acts);
      body.appendChild(el("p", "demo-note", "Demo uses a fictional business. Your site uses your own content."));
      li.appendChild(shots); li.appendChild(body);
      grid.appendChild(li);
      return li;
    });
    var apply = function () {
      var shown = 0;
      cards.forEach(function (c) {
        var ok = (state.industry === "all" || c.dataset.industry === state.industry) && (state.pkg === "all" || (" " + c.dataset.packages + " ").indexOf(" " + state.pkg + " ") >= 0);
        c.hidden = !ok; if (ok) shown++;
      });
      var live = root.querySelector("[data-cat-count]");
      if (live) live.textContent = shown + (shown === 1 ? " design shown" : " designs shown");
    };
    var group = function (label, key, map) {
      var g = el("div", "cat-filters"); g.setAttribute("role", "group"); g.setAttribute("aria-label", label.replace("Filter by ", ""));
      var opts = [["all", "All"]].concat(Object.keys(map).map(function (k) { return [k, map[k]]; }));
      opts.forEach(function (o) {
        var b = el("button", "chip", o[1]); b.type = "button"; b.setAttribute("aria-pressed", String(o[0] === state[key]));
        b.addEventListener("click", function () { state[key] = o[0]; $$("button", g).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); apply(); syncUrl(); });
        g.appendChild(b);
      });
      filters.appendChild(g);
    };
    if (Object.keys(industries).length > 1) group("Filter by industry", "industry", industries);
    if (Object.keys(pkgs).length > 1) group("Filter by package", "pkg", pkgs);
    apply();
  }

  /* ---------- Floating WhatsApp button: step aside near CTAs, footer and open menu ---------- */
  var fab = doc.querySelector(".fab"), fabWatch = null;
  if (fab && "IntersectionObserver" in window) {
    var covering = new Set();
    var setFab = function () { fab.classList.toggle("away", covering.size > 0 || (nav && nav.classList.contains("open"))); fab.setAttribute("aria-hidden", String(fab.classList.contains("away"))); fab.tabIndex = fab.classList.contains("away") ? -1 : 0; };
    var fio = new IntersectionObserver(function (es) { es.forEach(function (e) { e.isIntersecting ? covering.add(e.target) : covering.delete(e.target); }); setFab(); }, { rootMargin: "0px 0px -40px 0px" });
    $$(".site-footer, .final-cta, .cta-band, .audit-card, #audit-form, #quote-form").forEach(function (n) { fio.observe(n); });
    var cio = new IntersectionObserver(function (es) { es.forEach(function (e) { e.isIntersecting ? covering.add(e.target) : covering.delete(e.target); }); setFab(); });
    fabWatch = function (n) { cio.observe(n); }; // template cards (no bottom inset: the button sits there), added once the catalogue renders
    if (toggle) toggle.addEventListener("click", function () { setTimeout(setFab, 0); });
  }

  /* ---------- Guided quote request (/quote/) ----------
     Steps through the fieldsets, then builds a WhatsApp message the visitor sends
     themselves. Nothing is stored or sent by this page. */
  var qf = doc.getElementById("quote-form");
  if (qf && qf.hasAttribute("data-stepper")) {
    var steps = $$("fieldset[data-step]", qf);
    var cur = 0;
    var label = qf.querySelector("[data-step-label]");
    var fill = qf.querySelector("[data-step-fill]");
    var err = qf.querySelector("[data-step-error]");
    var back = qf.querySelector("[data-back]");
    var next = qf.querySelector("[data-next]");
    var send = qf.querySelector("[data-send]");
    var mail = qf.querySelector("[data-email]");
    var summary = qf.querySelector("[data-summary]");
    var val = function (name) {
      var els = qf.elements[name];
      if (!els) return "";
      if (els.length !== undefined && els.tagName !== "SELECT") {
        for (var i = 0; i < els.length; i++) if (els[i].checked) return els[i].value;
        return "";
      }
      return (els.value || "").trim();
    };
    var buildMsg = function () {
      var ind = val("industry");
      if (ind === "Other" && val("other")) ind = "Other: " + val("other");
      var lines = [
        "Hi Tidyridge! I'd like a website quote.",
        "Business: " + val("business"),
        "City or area: " + val("city"),
        "Industry: " + ind,
        "Need: " + val("need") + (val("link") ? " (" + val("link") + ")" : ""),
        "Package: " + val("package")
      ];
      if (ctx.template) lines.push("Design: " + ctx.template);
      lines.push("Logo: " + val("logo"), "Photos: " + val("photos"), "Prices: " + val("prices"), "Timing: " + val("when"));
      return lines.join("\n");
    };
    var valid = function (fs) {
      var ok = true;
      $$("input[required]", fs).forEach(function (inp) {
        if (inp.type === "radio") { if (!val(inp.name)) ok = false; }
        else if (!inp.value.trim()) ok = false;
      });
      return ok;
    };
    var show = function (i, focus) {
      cur = i;
      steps.forEach(function (fs, j) { fs.classList.toggle("on", j === i); });
      var last = i === steps.length - 1;
      if (label) label.textContent = "Step " + (i + 1) + " of " + steps.length;
      if (fill) fill.style.width = ((i + 1) / steps.length * 100) + "%";
      back.hidden = i === 0; next.hidden = last; send.hidden = !last; if (mail) mail.hidden = !last;
      err.hidden = true;
      if (last) {
        var msg = buildMsg();
        summary.textContent = msg;
        if (mail) mail.href = "mailto:tidyridge.briefs@tidyridge.in?subject=" + encodeURIComponent("Website quote request") + "&body=" + encodeURIComponent(msg);
      }
      if (focus) { var lg = steps[i].querySelector("legend"); if (lg) { lg.tabIndex = -1; lg.focus(); } }
    };
    next.addEventListener("click", function () {
      if (!valid(steps[cur])) { err.hidden = false; var f = steps[cur].querySelector("input[required]"); if (f) f.focus(); return; }
      show(cur + 1, true);
    });
    back.addEventListener("click", function () { show(cur - 1, true); });
    qf.addEventListener("submit", function (e) {
      e.preventDefault();
      window.open(waUrl(buildMsg()), "_blank", "noopener");
    });
    /* Prefill from links such as /quote/?industry=sarees&package=premium&template=tr-sal-01-luxe-salon */
    var ind = (params.get("industry") || "").toLowerCase();
    if (SLUG.test(ind)) $$("input[name=industry][data-key]", qf).forEach(function (r) { if (r.getAttribute("data-key") === ind) r.checked = true; });
    if (ctx.package) $$("input[name=package][data-key]", qf).forEach(function (r) { if (r.getAttribute("data-key") === ctx.package) r.checked = true; });
    if (ctx.template) {
      var tn = qf.querySelector("[data-template-note]"), tb = qf.querySelector("[data-template-name]");
      if (tn && tb) { tb.textContent = ctx.template; tn.hidden = false; }
    }
    show(0, false);
  }

  /* ---------- Gentle reveal ---------- */
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -8% 0px" });
    $$(".reveal").forEach(function (n) { io.observe(n); });
  } else { $$(".reveal").forEach(function (n) { n.classList.add("in"); }); }
})();
