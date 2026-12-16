(function () {
  "use strict";
  var header = document.getElementById("header");

  /* ---------- Язык: запоминаем ручной выбор ----------
     Автоопределение языка — в <head> главной страницы (см. build.js). */
  document.querySelectorAll("[data-lang]").forEach(function (a) {
    a.addEventListener("click", function () {
      try { localStorage.setItem("lang", a.getAttribute("data-lang")); } catch (e) {}
    });
  });

  /* ---------- Шапка: становится белой после первого экрана ---------- */
  function onScroll() { header.classList.toggle("is-solid", window.scrollY > 240); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Мобильное меню ---------- */
  var burger = document.getElementById("burger"), nav = document.getElementById("nav");
  function closeMenu() { nav.classList.remove("is-open"); burger.setAttribute("aria-expanded", "false"); header.classList.remove("menu-open"); }
  burger.addEventListener("click", function () {
    var open = !nav.classList.contains("is-open");
    nav.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    header.classList.toggle("menu-open", open);
  });
  nav.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", closeMenu); });

  /* ---------- Подсветка активного пункта меню ---------- */
  if ("IntersectionObserver" in window) {
    var links = nav.querySelectorAll("a");
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.toggle("is-active", a.getAttribute("href") === "#" + e.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    ["exhibition", "taste", "visit"].forEach(function (id) { spy.observe(document.getElementById(id)); });

    /* Появление блоков при прокрутке */
    var rev = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); rev.unobserve(e.target); } });
    }, { threshold: 0.15 });
    document.querySelectorAll(".exhibition__text, .slider, .taste__media, .taste__text, .questions__final, .info, .visit__map")
      .forEach(function (el) { el.classList.add("reveal"); rev.observe(el); });
  }

  /* ---------- Слайдер экспозиции ---------- */
  var slider = document.getElementById("slider");
  var slides = slider.querySelectorAll(".slide");
  var dotsBox = slider.querySelector(".slider__dots");
  var cur = 0, timer = null, DELAY = 5000;
  slides.forEach(function (_, i) {
    var d = document.createElement("button");
    d.type = "button"; d.setAttribute("aria-label", String(i + 1));
    d.addEventListener("click", function () { go(i); restart(); });
    dotsBox.appendChild(d);
  });
  var dots = dotsBox.querySelectorAll("button");
  function go(i) {
    cur = (i + slides.length) % slides.length;
    slides.forEach(function (s, k) { s.classList.toggle("is-active", k === cur); });
    dots.forEach(function (d, k) { d.classList.toggle("is-active", k === cur); });
  }
  function restart() { clearInterval(timer); timer = setInterval(function () { go(cur + 1); }, DELAY); }
  slider.querySelectorAll(".slider__btn").forEach(function (b) {
    b.addEventListener("click", function () { go(cur + Number(b.getAttribute("data-dir"))); restart(); });
  });
  slider.addEventListener("mouseenter", function () { clearInterval(timer); });
  slider.addEventListener("mouseleave", restart);
  var x0 = null, track = slider.querySelector(".slider__track");
  track.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  track.addEventListener("touchend", function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) { go(cur + (dx < 0 ? 1 : -1)); restart(); }
  });
  go(0); restart();
})();
