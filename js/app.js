/* Campona Kalandpark Jatszohaz - atmeneti oldal
   Ket dolgot csinal: mobil-menu, es kiszamolja hogy eppen nyitva vagyunk-e. */

(function () {
  "use strict";

  /* --- Mobil menu ------------------------------------------------------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("fonav");

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      nav.setAttribute("data-open", String(!open));
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        toggle.setAttribute("aria-expanded", "false");
        nav.setAttribute("data-open", "false");
        toggle.focus();
      }
    });
  }

  /* --- Nyitva vagyunk-e most? -------------------------------------------
     Nyitvatartas: Hetfo-Szombat 10:00-20:00, Vasarnap 09:00-19:00.
     FORRAS: a regi oldal elerhetoseg.html oldala (2026-09-16-i allapot).
     FIGYELEM: a regi oldal fooldali meta-leirasa "minden nap 10-20"-at ir,
     ami ellentmond ennek. Ugyfel-igazolasig ez a valtozat el, mert a
     jatekido.html vasarnapi 16-19 oras jegysavja ezt tamasztja ala.        */

  var HOURS = [
    { open: 9,  close: 19 }, // vasarnap
    { open: 10, close: 20 }, // hetfo
    { open: 10, close: 20 },
    { open: 10, close: 20 },
    { open: 10, close: 20 },
    { open: 10, close: 20 },
    { open: 10, close: 20 }  // szombat
  ];

  /* Datumhoz kotott eltero nyitvatartas (ev-ho-nap -> nyitas/zaras ORABAN, tort ora is lehet: 15.5 = 15:30;
     zart nap: open = close = 0).
     FORRAS: Papp Ildiko, 2026-11-12 (unnepi nyitvatartas); Farkas-Toth Nikoletta, 2026-12-08 (dec. 17. 18-ig).
     Lejart sorok torolhetok. */
  var KIVETEL = {
    "2026-12-17": { open: 10, close: 18 },
    "2026-12-24": { open: 0, close: 0 },
    "2026-12-25": { open: 0, close: 0 },
    "2026-12-26": { open: 0, close: 0 },
    "2026-12-27": { open: 9, close: 19 },
    "2026-12-31": { open: 10, close: 19 },
    "2027-01-01": { open: 0, close: 0 }
  };

  /* Kepernyon megjeleno szoveg: az ekezet \u-escape-pel (a kodban ekezet tilos). */
  var DAYS = ["vas\u00e1rnap", "h\u00e9tf\u0151n", "kedden", "szerd\u00e1n", "cs\u00fct\u00f6rt\u00f6k\u00f6n", "p\u00e9nteken", "szombaton"];

  function pad(n) { return n < 10 ? "0" + n : String(n); }

  function datumKulcs(d) {
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function hoursFor(d) {
    return KIVETEL[datumKulcs(d)] || HOURS[d.getDay()];
  }

  /* Ora (tort is) -> "HH:MM" */
  function ido(h) {
    var m = Math.round(h * 60);
    return pad(Math.floor(m / 60)) + ":" + pad(m % 60);
  }

  function render(el) {
    var now = new Date();
    var day = now.getDay();
    var today = hoursFor(now);
    var minsNow = now.getHours() * 60 + now.getMinutes();
    var isOpen = minsNow >= today.open * 60 && minsNow < today.close * 60;

    var label = el.querySelector(".status__label");
    var hours = el.querySelector(".status__hours");
    if (!label || !hours) return;

    el.setAttribute("data-state", isOpen ? "open" : "closed");

    if (isOpen) {
      label.textContent = "Most nyitva";
      hours.textContent = ido(today.close) + "-ig";
    } else {
      label.textContent = "Most z\u00e1rva";
      var maMeg = today.close > today.open && minsNow < today.open * 60;
      if (maMeg) {
        hours.textContent = "ma " + ido(today.open) + "-t\u00f3l";
        return;
      }
      /* A kovetkezo nyitott nap (zart unnepnapokat atugorva, legfeljebb 7 nap). */
      for (var k = 1; k <= 7; k++) {
        var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k);
        var h = hoursFor(d);
        if (h.close > h.open) {
          hours.textContent = DAYS[d.getDay()] + " " + ido(h.open) + "-t\u00f3l";
          return;
        }
      }
      hours.textContent = "";
    }
  }

  /* Datumhoz kotott kozlemeny: data-until utani napon eltunik.
     Biztonsagi halo - a lejart dobozt a HTML-bol is torolni kell. */
  var maKulcs = datumKulcs(new Date());
  Array.prototype.forEach.call(document.querySelectorAll("[data-until]"), function (el) {
    if (maKulcs > el.getAttribute("data-until")) el.hidden = true;
  });

  var status = document.querySelector(".status[data-live]");
  if (status) {
    render(status);
    setInterval(function () { render(status); }, 60000);
  }

  /* --- Terkep csak kattintasra --------------------------------------------
     Az OSM-iframe 1,8 MB scriptet es 0,6 MB adatot hoz, es a latogato IP-jet
     kereses nelkul kikuldi. Ezert facade: a beagyazas csak kattintasra jon.   */
  var mapBtn = document.querySelector("[data-map-load]");
  if (mapBtn) {
    mapBtn.addEventListener("click", function () {
      var host = document.getElementById("terkep");
      if (!host) return;
      var f = document.createElement("iframe");
      f.className = "map";
      f.title = "A Campona bev\u00e1s\u00e1rl\u00f3k\u00f6zpont t\u00e9rk\u00e9pen";
      f.loading = "lazy";
      /* Semmi ne menjen ki az OSM-nek arrol, MELYIK oldalrol jott a keres.
         A "no-referrer-when-downgrade" HTTPS->HTTPS eseten a TELJES URL-t
         elkuldi; itt nincs ra szukseg. */
      f.referrerPolicy = "no-referrer";
      f.src = "https://www.openstreetmap.org/export/embed.html" +
              "?bbox=19.0106%2C47.4032%2C19.0266%2C47.4112&layer=mapnik&marker=47.40725%2C19.01865";
      host.replaceWith(f);
      f.focus();
    });
  }

  /* --- Kepgaleria -----------------------------------------------------------
     A gorgetest, a swipe-ot es a nyilbillentyuket a bongeszo intezi
     (scroll-snap). A JS a gombokat, a szamlalot es az automata leptetest koti be.

     Az automata leptetes WCAG 2.2.2 ala esik (5 masodpercnel hosszabb mozgo
     tartalomhoz KELL szuneteltetes), ezert:
       - van lathato szunet/inditas gomb,
       - egerrel fole erve es billentyuzet-fokuszkor megall,
       - ha a latogato maga lep (nyil vagy swipe), veglegesen leall,
       - prefers-reduced-motion eseten EL SEM INDUL.                          */
  document.querySelectorAll(".galeria").forEach(function (galeria) {
    var sav = galeria.querySelector(".galeria__sav");
    var elemek = Array.prototype.slice.call(galeria.querySelectorAll(".galeria__elem"));
    var hanyadik = galeria.querySelector("[data-hanyadik]");
    var lepteto = Array.prototype.slice.call(galeria.querySelectorAll("[data-lep]"));
    var jatszikGomb = galeria.querySelector("[data-jatszik]");
    if (!sav || elemek.length < 2) return;

    var LEPTETES_MS = 5000;
    var keveseMozgas = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var jatszik = !keveseMozgas;
    var vegleg_all = false;
    var ora = null;

    function index() {
      var bal = sav.scrollLeft, legkozelebb = 0, min = Infinity;
      elemek.forEach(function (el, i) {
        var t = Math.abs(el.offsetLeft - sav.offsetLeft - bal);
        if (t < min) { min = t; legkozelebb = i; }
      });
      return legkozelebb;
    }

    function ugras(cel) {
      cel = (cel + elemek.length) % elemek.length;
      sav.scrollTo({ left: elemek[cel].offsetLeft - sav.offsetLeft });
    }

    function frissit() {
      if (hanyadik) hanyadik.textContent = String(index() + 1);
      // A nyilak nem tiltodnak: korbe-korbe megy, mint egy carousel.
    }

    function ikonok() {
      if (!jatszikGomb) return;
      var szunet = jatszikGomb.querySelector('[data-ikon="szunet"]');
      var indit  = jatszikGomb.querySelector('[data-ikon="indit"]');
      // FIGYELEM: SVG-elemen az `.hidden = true` NEM ir attributumot.
      // Az SVGElement nem tukrozi a hidden IDL-attributumot ugy, mint a
      // HTMLElement - expando property lesz belole, es semmi nem tortenik.
      // Attributummal kell allitani.
      if (szunet) szunet.toggleAttribute("hidden", !jatszik);
      if (indit)  indit.toggleAttribute("hidden", jatszik);
      jatszikGomb.setAttribute("aria-label",
        jatszik ? "Léptetés szüneteltetése" : "Automatikus léptetés indítása");
    }

    function indit()  { if (!jatszik || vegleg_all || ora) return;
                        ora = setInterval(function () { ugras(index() + 1); }, LEPTETES_MS); }
    function megall() { if (ora) { clearInterval(ora); ora = null; } }

    if (jatszikGomb) {
      jatszikGomb.hidden = false;
      jatszikGomb.addEventListener("click", function () {
        jatszik = !jatszik; vegleg_all = !jatszik;
        if (jatszik) indit(); else megall();
        ikonok();
      });
    }

    lepteto.forEach(function (g) {
      g.addEventListener("click", function () {
        vegleg_all = true; jatszik = false; megall(); ikonok();
        ugras(index() + Number(g.getAttribute("data-lep")));
      });
    });

    // Egerrel fole erve / fokuszban: szunet. Utana ujraindul, ha nem allt le veglegesen.
    ["mouseenter", "focusin"].forEach(function (e) { galeria.addEventListener(e, megall); });
    ["mouseleave", "focusout"].forEach(function (e) {
      galeria.addEventListener(e, function () { if (jatszik && !vegleg_all) indit(); });
    });

    // Sajat swipe/gorgetes -> a latogato atvette az iranyitast
    var user_gorgetes = false;
    sav.addEventListener("pointerdown", function () { user_gorgetes = true; });
    sav.addEventListener("scroll", function () {
      if (user_gorgetes) { vegleg_all = true; jatszik = false; megall(); ikonok(); user_gorgetes = false; }
      if (varakozik) return;
      varakozik = requestAnimationFrame(function () { varakozik = null; frissit(); });
    }, { passive: true });
    var varakozik = null;

    // Ha a lap nem lathato, ne jarjon feleslegesen
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) megall(); else if (jatszik && !vegleg_all) indit();
    });

    window.addEventListener("resize", frissit);
    ikonok(); frissit(); indit();
  });

  /* --- "Vissza a tetejere" ------------------------------------------------
     IntersectionObserver, nem scroll-figyelo: a bongeszo szol, amikor a lap
     teteje kicsuszik a kepbol. Nincs minden pixelre lefuto callback.        */
  var fel = document.querySelector(".fel");
  var teteje = document.getElementById("teteje");

  if (fel && teteje && "IntersectionObserver" in window) {
    fel.hidden = false;                    // csak akkor mutatjuk, ha a JS el
    new IntersectionObserver(function (bejegyzesek) {
      var latszikATeteje = bejegyzesek[0].isIntersecting;
      fel.setAttribute("data-latszik", String(!latszikATeteje));
    }, { rootMargin: "300px 0px 0px 0px" }).observe(teteje);

    fel.addEventListener("click", function () {
      window.scrollTo({ top: 0 });         // a simitast a CSS scroll-behavior adja,
                                           // es az tiszteli a prefers-reduced-motion-t
      // A billentyuzetes hasznalo ne vesszen el: a fokusz is menjen a tetejere.
      var elso = document.querySelector(".brand");
      if (elso) { elso.setAttribute("tabindex", "-1"); elso.focus({ preventScroll: true }); }
    });
  }

  /* --- Labdameder: a korok eleset lepcsozzuk ---------------------------- */
  var balls = document.querySelectorAll(".pit span");
  if (balls.length && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    Array.prototype.forEach.call(balls, function (b, i) {
      b.style.animationDelay = (i * 35) + "ms";
    });
  }
})();
