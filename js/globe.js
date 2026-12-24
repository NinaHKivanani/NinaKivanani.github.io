/* Globe view for the map of places (d3-geo orthographic projection, drawn on canvas).
   The flat SVG map stays in the page as the fallback; this script only takes over
   when the world data and d3 are available. */
(function () {
  var root = document.getElementById("places");
  if (!root || !window.d3 || !d3.geoOrthographic) return;
  var wrap = root.querySelector("#globe-wrap"), canvas = root.querySelector("#globe-canvas");
  var pinsBox = root.querySelector("#globe-pins"), stage = root.querySelector("#map-stage");
  var sw = root.querySelector("#map-switch");
  if (!wrap || !canvas || !sw) return;

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ctx = canvas.getContext("2d");
  var places = [].map.call(root.querySelectorAll(".place-chip"), function (c) {
    return { n: c.getAttribute("data-pin"), lat: +c.getAttribute("data-lat"), lon: +c.getAttribute("data-lon"),
             type: c.getAttribute("data-type"), city: c.getAttribute("data-city"), chip: c };
  });
  var home = places[0];
  var state = { lon: 8, lat: 38, k: 1 };
  var VIEW0 = { lon: 8, lat: 36, k: 1 };
  var proj = d3.geoOrthographic().clipAngle(90).precision(0.6);
  var path = d3.geoPath(proj, ctx);
  var land = null, size = 600, R = 280, dpr = 1, selected = null, dragging = false;

  function css(name) { return getComputedStyle(document.body).getPropertyValue(name).trim(); }

  /* pins are real buttons laid over the canvas */
  places.forEach(function (p) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "gpin gpin-" + p.type; b.setAttribute("data-gpin", p.n);
    b.setAttribute("aria-label", p.n + ". " + p.city); b.textContent = p.n;
    b.addEventListener("click", function () { p.chip.click(); });
    pinsBox.appendChild(b); p.pin = b;
  });

  function resize() {
    var w = wrap.clientWidth || 600; size = w; dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr); canvas.height = Math.round(size * dpr);
    canvas.style.width = size + "px"; canvas.style.height = size + "px";
    R = size / 2 - 6; draw();
  }

  function draw() {
    if (!land) return;
    proj.scale(R * state.k).translate([size / 2, size / 2]).rotate([-state.lon, -state.lat, 0]);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, size, size);
    var sphere = { type: "Sphere" };
    ctx.beginPath(); path(sphere); ctx.fillStyle = css("--surface"); ctx.fill();
    ctx.beginPath(); path(d3.geoGraticule10()); ctx.strokeStyle = css("--line"); ctx.lineWidth = 0.6; ctx.stroke();
    ctx.lineWidth = 0.7; ctx.strokeStyle = css("--paper");
    land.features.forEach(function (f) {
      if (f.properties.v) return;
      ctx.beginPath(); path(f); ctx.fillStyle = css("--globe-land"); ctx.fill(); ctx.stroke();
    });
    land.features.forEach(function (f) {
      if (!f.properties.v) return;
      ctx.beginPath(); path(f); ctx.fillStyle = css("--globe-land-hi"); ctx.fill(); ctx.stroke();
    });
    /* routes from the home base */
    ctx.lineWidth = 1.2; ctx.strokeStyle = css("--blue"); ctx.globalAlpha = 0.5;
    places.forEach(function (p) {
      if (p === home) return;
      ctx.beginPath(); path({ type: "LineString", coordinates: [[home.lon, home.lat], [p.lon, p.lat]] }); ctx.stroke();
    });
    ctx.globalAlpha = 1;
    ctx.beginPath(); path(sphere); ctx.strokeStyle = css("--line"); ctx.lineWidth = 1.2; ctx.stroke();

    var c = [state.lon, state.lat];
    places.forEach(function (p) {
      var xy = proj([p.lon, p.lat]), front = d3.geoDistance(c, [p.lon, p.lat]) < Math.PI / 2 - 0.05;
      if (!xy || !front) { p.pin.style.visibility = "hidden"; return; }
      p.pin.style.visibility = "visible";
      p.pin.style.transform = "translate(" + (xy[0] - 11) + "px," + (xy[1] - 11) + "px)";
    });
  }

  function fly(target, quick) {
    var to = { lon: target.lon, lat: Math.max(-80, Math.min(80, target.lat)), k: target.k };
    var d = ((to.lon - state.lon + 540) % 360) - 180; to.lon = state.lon + d; /* shortest way round */
    if (reduce || quick || !window.gsap) { state.lon = to.lon; state.lat = to.lat; state.k = to.k; draw(); return; }
    gsap.to(state, { lon: to.lon, lat: to.lat, k: to.k, duration: 1.1, ease: "power2.inOut", overwrite: true, onUpdate: draw });
  }

  function mark(n) {
    selected = n;
    places.forEach(function (p) { p.pin.classList.toggle("is-selected", p.n === String(n)); });
  }
  root.addEventListener("placeselect", function (e) {
    var n = String(e.detail.n); mark(n);
    var p = places.filter(function (x) { return x.n === n; })[0];
    if (p && !wrap.hidden) fly({ lon: p.lon, lat: p.lat - 3, k: p === home ? 2.4 : 2.6 });
  });

  /* drag to turn (vertical swipes still scroll the page on touch screens) */
  var last = null;
  canvas.addEventListener("pointerdown", function (e) { dragging = true; last = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); if (window.gsap) gsap.killTweensOf(state); });
  canvas.addEventListener("pointermove", function (e) {
    if (!dragging) return;
    var f = 57.3 / (R * state.k);
    state.lon -= (e.clientX - last[0]) * f; state.lat = Math.max(-80, Math.min(80, state.lat + (e.clientY - last[1]) * f));
    last = [e.clientX, e.clientY]; draw();
  });
  ["pointerup", "pointercancel"].forEach(function (t) { canvas.addEventListener(t, function () { dragging = false; }); });
  canvas.addEventListener("keydown", function (e) {
    var m = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[e.key];
    if (e.key === "+" || e.key === "=") { fly({ lon: state.lon, lat: state.lat, k: Math.min(4, state.k * 1.4) }, true); e.preventDefault(); return; }
    if (e.key === "-") { fly({ lon: state.lon, lat: state.lat, k: Math.max(1, state.k / 1.4) }, true); e.preventDefault(); return; }
    if (!m) return; e.preventDefault();
    state.lon += m[0]; state.lat = Math.max(-80, Math.min(80, state.lat + m[1])); draw();
  });
  wrap.querySelectorAll("[data-globe]").forEach(function (b) {
    b.addEventListener("click", function () {
      var a = b.getAttribute("data-globe");
      if (a === "reset") { mark(null); fly(VIEW0); }
      else fly({ lon: state.lon, lat: state.lat, k: a === "in" ? Math.min(4, state.k * 1.5) : Math.max(1, state.k / 1.5) });
    });
  });

  /* switch between globe and flat map */
  function show(view) {
    var globe = view === "globe";
    wrap.hidden = !globe; stage.classList.toggle("is-globe", globe);
    sw.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-view") === view ? "true" : "false"); });
    try { localStorage.setItem("mapview", view); } catch (e) {}
    if (globe) { resize(); }
  }
  sw.querySelectorAll("button").forEach(function (b) { b.addEventListener("click", function () { show(b.getAttribute("data-view")); }); });

  new MutationObserver(draw).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("resize", function () { if (!wrap.hidden) resize(); });

  fetch("data/world.json").then(function (r) { return r.json(); }).then(function (j) {
    land = j; sw.hidden = false;
    var pref = null; try { pref = localStorage.getItem("mapview"); } catch (e) {}
    show(pref === "flat" ? "flat" : "globe");
    /* first time it is seen: turn in from the side to the home base */
    if (!wrap.hidden && !reduce && window.gsap) {
      state.lon = VIEW0.lon - 70; draw();
      var io = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { io.disconnect(); fly(VIEW0); }
      }, { threshold: 0.4 });
      io.observe(wrap);
    } else { fly(VIEW0, true); }
  }).catch(function () { /* keep the flat map */ });
})();
