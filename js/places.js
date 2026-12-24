/* Map of places: pins and name buttons select a place; its details show in the card. */
(function () {
  var root = document.getElementById("places");
  if (!root) return;
  var card = root.querySelector("#place-card");
  var items = {};
  root.querySelectorAll("[data-place]").forEach(function (li) { items[li.getAttribute("data-place")] = li; });

  function select(n, focusCard) {
    var li = items[n]; if (!li) return;
    root.querySelectorAll("[data-pin]").forEach(function (el) {
      var on = el.getAttribute("data-pin") === String(n);
      el.classList.toggle("is-selected", on);
      if (el.classList.contains("place-chip")) el.setAttribute("aria-pressed", on ? "true" : "false");
    });
    var pin = root.querySelector(".pin[data-pin=\""+n+"\"]");
    card.className = "place-card " + (pin ? (pin.classList.contains("pin-base") ? "t-base" : pin.classList.contains("pin-work") ? "t-work" : "t-visit") : "");
    var title = li.getAttribute("data-title");
    var bullets = li.querySelector("ul").innerHTML;
    root.dispatchEvent(new CustomEvent("placeselect", { detail: { n: n } }));
    card.innerHTML = '<h3><span class="num">' + n + "</span>" + title + "</h3><ul>" + bullets + "</ul>";
  }

  root.querySelectorAll("[data-pin]").forEach(function (el) {
    var n = el.getAttribute("data-pin");
    el.addEventListener("click", function () { select(n); });
    el.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(n); }
    });
  });
  select("1");
})();
