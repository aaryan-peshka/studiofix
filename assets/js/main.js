/* =========================================================
   Studio Fix — interactions
   Scroll reveals, split headlines, parallax, pinned gallery,
   mobile menu, open/closed status.
   ========================================================= */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var desktop = window.matchMedia("(min-width: 900px)");

  /* ---------------- Header + scroll progress ---------------- */
  var header = document.getElementById("header");
  var progressBar = document.getElementById("progressBar");
  var scrollY = window.pageYOffset;

  function updateHeader() {
    if (header) header.classList.toggle("is-scrolled", scrollY > 40);
    if (progressBar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(Math.max(scrollY / max, 0), 1) : 0;
      progressBar.style.transform = "scaleX(" + p + ")";
    }
  }

  /* ---------------- Mobile menu ---------------- */
  var toggle = document.getElementById("navToggle");
  var menu = document.getElementById("mobileMenu");

  function isMenuOpen() {
    return menu && menu.classList.contains("is-open");
  }

  function openMenu() {
    if (!menu || !toggle || isMenuOpen()) return;
    menu.classList.add("is-open");
    menu.setAttribute("aria-hidden", "false");
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Close menu");
    document.body.classList.add("menu-open");
  }

  function closeMenu(returnFocus) {
    if (!menu || !toggle || !isMenuOpen()) return;
    menu.classList.remove("is-open");
    menu.setAttribute("aria-hidden", "true");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open menu");
    document.body.classList.remove("menu-open");
    if (returnFocus) toggle.focus();
  }

  if (toggle && menu) {
    var menuLinks = menu.querySelectorAll("a");
    for (var i = 0; i < menuLinks.length; i++) {
      menuLinks[i].style.setProperty("--i", i);
    }

    toggle.addEventListener("click", function () {
      if (isMenuOpen()) closeMenu(false);
      else openMenu();
    });

    menu.addEventListener("click", function (event) {
      var link = event.target.closest("a");
      if (link) closeMenu(false);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && isMenuOpen()) {
        closeMenu(true);
      }
    });

    var onBreakpoint = function (event) {
      if (event.matches) closeMenu(false);
    };
    if (desktop.addEventListener) desktop.addEventListener("change", onBreakpoint);
    else if (desktop.addListener) desktop.addListener(onBreakpoint);

    window.addEventListener("resize", function () {
      if (window.innerWidth >= 900 && isMenuOpen()) closeMenu(false);
    });

    // If the page is restored from the bfcache with the menu open, reset it.
    window.addEventListener("pageshow", function () {
      if (isMenuOpen()) closeMenu(false);
    });
  }

  /* ---------------- Split headings into words ---------------- */
  function splitElement(el) {
    var counter = 0;

    function walk(node) {
      var children = Array.prototype.slice.call(node.childNodes);
      children.forEach(function (child) {
        if (child.nodeType === 3) {
          var words = child.textContent.split(/(\s+)/);
          var frag = document.createDocumentFragment();
          words.forEach(function (word) {
            if (word === "") return;
            if (/^\s+$/.test(word)) {
              frag.appendChild(document.createTextNode(word));
              return;
            }
            var outer = document.createElement("span");
            outer.className = "split-word";
            var inner = document.createElement("span");
            inner.textContent = word;
            inner.style.setProperty("--wd", (counter * 0.055).toFixed(3) + "s");
            counter++;
            outer.appendChild(inner);
            frag.appendChild(outer);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== "BR") {
          walk(child);
        }
      });
    }

    if (!reduceMotion.matches) walk(el);
  }

  document.querySelectorAll("[data-split]").forEach(splitElement);

  /* ---------------- Reveal on scroll ---------------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));
  var observerFired = false;

  function show(el) {
    el.classList.add("is-visible");
  }

  function showAll() {
    revealEls.forEach(show);
  }

  /* Anything already on screen is shown straight away, with no dependency
     on IntersectionObserver — so the hero is never left invisible. */
  function showInView() {
    var vh = window.innerHeight || document.documentElement.clientHeight;
    revealEls.forEach(function (el) {
      if (el.getBoundingClientRect().top < vh * 0.94) show(el);
    });
  }

  if ("IntersectionObserver" in window && !reduceMotion.matches) {
    var revealObserver = new IntersectionObserver(
      function (entries) {
        observerFired = true;
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            show(entry.target);
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.08 }
    );
    revealEls.forEach(function (el) {
      revealObserver.observe(el);
    });
    showInView();

    /* Safety net: if the observer never reports (some embedded webviews),
       reveal everything instead of leaving the page blank. */
    window.setTimeout(function () {
      if (!observerFired) {
        revealObserver.disconnect();
        showAll();
      }
    }, 1400);
  } else {
    showAll();
  }

  /* ---------------- Counters ---------------- */
  var counters = document.querySelectorAll("[data-count]");

  function runCounter(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);
    if (isNaN(target)) return;
    var duration = 1500;
    var start = null;

    function step(now) {
      if (start === null) start = now;
      var progress = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = (target * eased).toFixed(decimals);
      if (progress < 1) window.requestAnimationFrame(step);
      else el.textContent = target.toFixed(decimals);
    }

    window.requestAnimationFrame(step);
  }

  if ("IntersectionObserver" in window && !reduceMotion.matches) {
    var counterObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            runCounter(entry.target);
            counterObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.6 }
    );
    counters.forEach(function (el) {
      counterObserver.observe(el);
    });
  }

  /* ---------------- Scroll-driven motion ---------------- */
  var parallaxEls = Array.prototype.slice.call(document.querySelectorAll("[data-parallax]"));
  var ghostWord = document.querySelector("[data-scroll-x]");
  var sigSection = document.querySelector(".sig");
  var sigTrack = sigSection ? sigSection.querySelector(".sig-track") : null;
  var sigPin = sigSection ? sigSection.querySelector(".sig-pin") : null;
  var sigProgress = sigSection ? sigSection.querySelector(".sig-progress span") : null;

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function updateParallax() {
    var vh = window.innerHeight;
    for (var i = 0; i < parallaxEls.length; i++) {
      var el = parallaxEls[i];
      var rect = el.getBoundingClientRect();
      if (rect.bottom < -200 || rect.top > vh + 200) continue;
      var speed = parseFloat(el.getAttribute("data-parallax")) || 0;
      var offset = (rect.top + rect.height / 2 - vh / 2) * speed;
      el.style.transform = "translate3d(0," + offset.toFixed(2) + "px,0)";
    }

    if (ghostWord) {
      var gRect = ghostWord.getBoundingClientRect();
      if (gRect.bottom > 0 && gRect.top < vh) {
        var factor = parseFloat(ghostWord.getAttribute("data-scroll-x")) || 0;
        var shift = (gRect.top + gRect.height / 2 - vh / 2) * factor;
        ghostWord.style.transform = "translate3d(" + shift.toFixed(2) + "px,0,0)";
      }
    }
  }

  function updatePinned() {
    if (!sigSection || !sigTrack || !sigPin) return;

    if (!desktop.matches || reduceMotion.matches) {
      sigTrack.style.transform = "";
      if (sigProgress) sigProgress.style.setProperty("--p", "0");
      return;
    }

    var rect = sigSection.getBoundingClientRect();
    var scrollable = sigSection.offsetHeight - window.innerHeight;
    var progress = scrollable > 0 ? clamp(-rect.top / scrollable, 0, 1) : 0;
    var maxShift = Math.max(sigTrack.scrollWidth - sigPin.clientWidth + 8, 0);
    sigTrack.style.transform = "translate3d(" + (-progress * maxShift).toFixed(2) + "px,0,0)";
    if (sigProgress) sigProgress.style.setProperty("--p", progress.toFixed(4));
  }

  var ticking = false;

  function onFrame() {
    ticking = false;
    scrollY = window.pageYOffset;
    updateHeader();
    updateParallax();
    updatePinned();
  }

  function requestFrame() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(onFrame);
    }
  }

  window.addEventListener("scroll", requestFrame, { passive: true });
  window.addEventListener("resize", requestFrame);

  if (window.ResizeObserver && sigTrack) {
    new ResizeObserver(requestFrame).observe(sigTrack);
  }

  window.addEventListener("load", requestFrame);
  onFrame();

  /* ---------------- Scroll spy ---------------- */
  var sections = document.querySelectorAll("main section[id]");
  var navLinks = document.querySelectorAll(".nav-desktop a");

  if ("IntersectionObserver" in window && sections.length && navLinks.length) {
    var spy = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var id = entry.target.getAttribute("id");
          navLinks.forEach(function (link) {
            var active = link.getAttribute("href") === "#" + id;
            link.classList.toggle("is-active", active);
            if (active) link.setAttribute("aria-current", "true");
            else link.removeAttribute("aria-current");
          });
        });
      },
      { rootMargin: "-42% 0px -52% 0px", threshold: 0 }
    );
    sections.forEach(function (section) {
      spy.observe(section);
    });
  }

  /* ---------------- Opening status (IST) ---------------- */
  var statusEls = [document.getElementById("statusChip"), document.getElementById("openStatus")];

  function istNow() {
    var now = new Date();
    var utc = now.getTime() + now.getTimezoneOffset() * 60000;
    return new Date(utc + 5.5 * 3600000);
  }

  function updateStatus() {
    var ist = istNow();
    var day = ist.getDay();
    var minutes = ist.getHours() * 60 + ist.getMinutes();
    var openAt = 10 * 60 + 30;
    var closeAt = 21 * 60;
    var open = minutes >= openAt && minutes < closeAt;
    var label = open ? "Open now · closes 9 PM" : "Closed · opens 10:30 AM";

    statusEls.forEach(function (el) {
      if (!el) return;
      el.textContent = open ? "Open now · till 9 PM" : "Closed · opens 10:30 AM";
      el.classList.toggle("is-closed", !open);
    });

    // Hero meta keeps the full hours wording.
    var heroStatus = document.getElementById("openStatus");
    if (heroStatus) heroStatus.textContent = label + " (IST)";

    document.querySelectorAll(".hours-list li").forEach(function (li) {
      li.classList.toggle("today", Number(li.getAttribute("data-day")) === day);
    });
  }

  updateStatus();
  window.setInterval(updateStatus, 60000);

  /* ---------------- Year ---------------- */
  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
