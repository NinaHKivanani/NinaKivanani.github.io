/* Motion, kept small: sections cross-fade when you change page, the map draws in
   once when it is first seen, and pins respond to hover and focus.
   Everything is skipped when the visitor prefers reduced motion. */
(function () {
  if (!window.gsap) return;
  var mm = gsap.matchMedia();

  mm.add("(prefers-reduced-motion: no-preference)", function () {
    /* 1. Page change: opacity only */
    var sections = document.querySelectorAll(".section");
    var seen = new Set(["home"]);
    var obs = new MutationObserver(function (list) {
      list.forEach(function (m) {
        var el = m.target;
        if (el.classList.contains("active") && !(m.oldValue || "").split(" ").includes("active")) {
          gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "power1.out", clearProps: "opacity" });
        }
      });
    });
    sections.forEach(function (s) { obs.observe(s, { attributes: true, attributeFilter: ["class"], attributeOldValue: true }); });

    /* 2. Map: routes draw from Luxembourg, then pins pop in, once */
    var map = document.getElementById("places");
    if (map) {
      var routes = map.querySelectorAll(".route");
      var pins = map.querySelectorAll(".pin");
      var rows = map.querySelectorAll(".place-chip");
      routes.forEach(function (r) {
        var len = 0; try { len = r.getTotalLength(); } catch (e) {}
        r.style.strokeDasharray = len;
        r.style.strokeDashoffset = len;
      });
      gsap.set(pins, { opacity: 0 });
      gsap.set(map.querySelectorAll(".pin .dot"), { scale: 0 });
      gsap.set(rows, { opacity: 0.25 });

      var played = false;
      var play = function () {
        if (played) return; played = true;
        var tl = gsap.timeline({ defaults: { ease: "power2.out" } });
        tl.to(map.querySelector('.pin[data-pin="1"]'), { opacity: 1, duration: 0.01 })
          .to(map.querySelector('.pin[data-pin="1"] .dot'), { scale: 1, duration: 0.4, ease: "back.out(2)" })
          .to(routes, { strokeDashoffset: 0, duration: 0.9, stagger: 0.07 }, "-=0.1")
          .to(map.querySelectorAll(".pin:not(.pin-base)"), { opacity: 1, duration: 0.01, stagger: 0.07 }, "<0.25")
          .to(map.querySelectorAll(".pin:not(.pin-base) .dot"), { scale: 1, duration: 0.35, ease: "back.out(2.4)", stagger: 0.07 }, "<")
          .to(rows, { opacity: 1, duration: 0.4, stagger: 0.04 }, "<0.2");
      };
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { play(); io.disconnect(); } });
      }, { threshold: 0.35 });
      io.observe(map.querySelector(".map-stage") || map.querySelector(".map-figure"));

      /* 3. Pins answer hover and focus (same trigger as the list highlight) */
      map.querySelectorAll("[data-pin]").forEach(function (el) {
        var n = el.getAttribute("data-pin");
        var circles = map.querySelectorAll('.pin[data-pin="' + n + '"] .dot');
        var up = function () { gsap.to(circles, { scale: 1.35, duration: 0.18, overwrite: "auto" }); };
        var down = function () { gsap.to(circles, { scale: 1, duration: 0.2, overwrite: "auto" }); };
        el.addEventListener("mouseenter", up); el.addEventListener("focus", up);
        el.addEventListener("mouseleave", down); el.addEventListener("blur", down);
      });
    }

    return function () {
      obs.disconnect();
      if (map) {
        map.querySelectorAll(".route").forEach(function (r) { r.style.strokeDasharray = r.style.strokeDashoffset = ""; });
        gsap.set(map.querySelectorAll(".pin, .pin .dot, .place-chip"), { clearProps: "all" });
      }
    };
  });
})();
