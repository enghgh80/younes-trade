/* ============================================================
   Younes Trade — interactions, language switch & animations
   ============================================================ */

(function () {
  "use strict";

  var html = document.documentElement;
  var EN = (window.YT_I18N && window.YT_I18N.en) || {};
  var UI = (window.YT_I18N && window.YT_I18N.ui) || { ar: {}, en: {} };
  var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  var originals = {
    text: new Map(),
    placeholder: new Map(),
    alt: new Map(),
    aria: new Map()
  };

  var metaDescription = $('meta[name="description"]');
  var meta = {
    title: document.title,
    desc: metaDescription ? metaDescription.getAttribute("content") : ""
  };

  var currentLang = html.lang === "en" ? "en" : "ar";
  var menuIsOpen = false;

  /* ----------------------------------------------------------
     Language
     ---------------------------------------------------------- */

  function cacheOriginals() {
    $$("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (!originals.text.has(key)) originals.text.set(key, el.textContent);
    });
    $$("[data-i18n-placeholder]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-placeholder");
      if (!originals.placeholder.has(key)) originals.placeholder.set(key, el.getAttribute("placeholder") || "");
    });
    $$("[data-i18n-alt]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-alt");
      if (!originals.alt.has(key)) originals.alt.set(key, el.getAttribute("alt") || "");
    });
    $$("[data-i18n-aria]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-aria");
      if (!originals.aria.has(key)) originals.aria.set(key, el.getAttribute("aria-label") || "");
    });
  }

  function lookup(key) {
    if (currentLang === "en" && Object.prototype.hasOwnProperty.call(EN, key)) {
      return EN[key];
    }
    return originals.text.has(key) ? originals.text.get(key) : null;
  }

  function uiString(name) {
    var langPack = UI[currentLang] || UI.ar || {};
    return langPack[name] || (UI.ar && UI.ar[name]) || "";
  }

  function updateMenuLabel() {
    var toggle = $("#menuToggle");
    if (!toggle) return;
    var label = menuIsOpen ? uiString("menuOpen") : uiString("menuClose");
    toggle.setAttribute("aria-label", label);
  }

  /* ----------------------------------------------------------
     Theme (light / dark)
     ---------------------------------------------------------- */

  var THEME_KEY = "younes-theme";
  var themeMedia = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function storedTheme() {
    try {
      var value = localStorage.getItem(THEME_KEY);
      return value === "dark" || value === "light" ? value : null;
    } catch (e) {
      return null;
    }
  }

  function currentTheme() {
    return html.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function updateThemeToggle() {
    var dark = currentTheme() === "dark";
    $$(".theme-toggle").forEach(function (btn) {
      btn.setAttribute("aria-pressed", dark ? "true" : "false");
      btn.setAttribute("aria-label", uiString(dark ? "themeToLight" : "themeToDark"));
    });
  }

  function applyTheme(theme, persist) {
    theme = theme === "dark" ? "dark" : "light";
    html.setAttribute("data-theme", theme);
    html.style.colorScheme = theme;
    if (persist) {
      try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* ignore */ }
    }
    updateThemeToggle();
    document.dispatchEvent(new CustomEvent("yt:themechange", { detail: { theme: theme } }));
  }

  function initTheme() {
    var stored = storedTheme();
    var initial = stored || (themeMedia && themeMedia.matches ? "dark" : "light");
    applyTheme(initial, false);

    $$(".theme-toggle").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyTheme(currentTheme() === "dark" ? "light" : "dark", true);
      });
    });

    if (themeMedia) {
      var onChange = function (event) {
        if (!storedTheme()) applyTheme(event.matches ? "dark" : "light", false);
      };
      if (themeMedia.addEventListener) themeMedia.addEventListener("change", onChange);
      else if (themeMedia.addListener) themeMedia.addListener(onChange);
    }
  }

  function applyLanguage(lang) {
    currentLang = lang === "en" ? "en" : "ar";

    html.lang = currentLang;
    html.dir = currentLang === "ar" ? "rtl" : "ltr";
    html.classList.toggle("lang-en", currentLang === "en");

    $$("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      var value = lookup(key);
      if (value !== null) el.textContent = value;
    });

    $$("[data-i18n-placeholder]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-placeholder");
      var value = currentLang === "en" && EN[key] ? EN[key] : originals.placeholder.get(key);
      if (value !== undefined && value !== null) el.setAttribute("placeholder", value);
    });

    $$("[data-i18n-alt]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-alt");
      var value = currentLang === "en" && EN[key] ? EN[key] : originals.alt.get(key);
      if (value !== undefined && value !== null) el.setAttribute("alt", value);
    });

    $$("[data-i18n-aria]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-aria");
      var value = currentLang === "en" && EN[key] ? EN[key] : originals.aria.get(key);
      if (value !== undefined && value !== null) el.setAttribute("aria-label", value);
    });

    var page = document.body.getAttribute("data-page") || "home";
    var titleKey = "meta." + page + ".title";
    var descKey = "meta." + page + ".desc";
    document.title = currentLang === "en" && EN[titleKey] ? EN[titleKey] : meta.title;
    if (metaDescription) {
      metaDescription.setAttribute("content", currentLang === "en" && EN[descKey] ? EN[descKey] : meta.desc);
    }

    $$(".lang-btn").forEach(function (btn) {
      var active = btn.getAttribute("data-lang") === currentLang;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });

    updateMenuLabel();
    updateThemeToggle();

    try {
      localStorage.setItem("younes-lang", currentLang);
    } catch (e) { /* ignore */ }

    document.dispatchEvent(new CustomEvent("yt:langchange", { detail: { lang: currentLang } }));
  }

  /* ----------------------------------------------------------
     Header, menu & navigation
     ---------------------------------------------------------- */

  function initHeader() {
    var header = $("#siteHeader");
    var backTop = $("#backTop");
    var ticking = false;

    function onScroll() {
      var y = window.pageYOffset || document.documentElement.scrollTop;
      if (header) header.classList.toggle("is-scrolled", y > 24);
      if (backTop) backTop.classList.toggle("is-visible", y > 640);
      ticking = false;
    }

    window.addEventListener("scroll", function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(onScroll);
      }
    }, { passive: true });

    onScroll();

    if (backTop) {
      backTop.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
      });
    }
  }

  function initMenu() {
    var nav = $("#mainNav");
    var toggle = $("#menuToggle");
    var backdrop = $("#navBackdrop");
    if (!nav || !toggle || !backdrop) return;

    function openMenu() {
      menuIsOpen = true;
      backdrop.hidden = false;
      document.body.classList.add("menu-open");
      nav.classList.add("is-open");
      toggle.setAttribute("aria-expanded", "true");
      updateMenuLabel();
      window.requestAnimationFrame(function () {
        backdrop.classList.add("is-visible");
      });
    }

    function closeMenu() {
      if (!menuIsOpen) return;
      menuIsOpen = false;
      nav.classList.remove("is-open");
      backdrop.classList.remove("is-visible");
      document.body.classList.remove("menu-open");
      toggle.setAttribute("aria-expanded", "false");
      updateMenuLabel();
      window.setTimeout(function () {
        if (!menuIsOpen) backdrop.hidden = true;
      }, 380);
    }

    toggle.addEventListener("click", function () {
      if (menuIsOpen) closeMenu();
      else openMenu();
    });

    backdrop.addEventListener("click", closeMenu);

    $$("a", nav).forEach(function (link) {
      link.addEventListener("click", function () {
        closeMenu();
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && menuIsOpen) closeMenu();
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 960 && menuIsOpen) closeMenu();
    });
  }

  function initScrollSpy() {
    var ids = ["home", "about", "services", "clients", "contact"];
    var sections = ids.map(function (id) { return document.getElementById(id); }).filter(Boolean);
    var links = $$(".main-nav .nav-link[href^='#']").filter(function (link) {
      return !link.classList.contains("nav-mobile-cta");
    });
    if (!sections.length || !links.length || !("IntersectionObserver" in window)) return;

    function setActive(id) {
      links.forEach(function (link) {
        var active = link.getAttribute("href") === "#" + id;
        link.classList.toggle("is-active", active);
        if (active) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      });
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    }, { rootMargin: "-42% 0px -54% 0px", threshold: 0 });

    sections.forEach(function (section) { observer.observe(section); });
  }

  /* ----------------------------------------------------------
     Reveal & counters
     ---------------------------------------------------------- */

  function initReveal() {
    var elements = $$(".reveal");
    if (prefersReduced || !("IntersectionObserver" in window)) {
      elements.forEach(function (el) { el.classList.add("is-in-view"); });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in-view");
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });

    elements.forEach(function (el) { observer.observe(el); });
  }

  function initCounters() {
    var counters = $$("[data-count]");
    if (!counters.length) return;
    if (prefersReduced || !("IntersectionObserver" in window)) return;

    function animate(el) {
      var target = parseInt(el.getAttribute("data-count"), 10);
      var start = parseInt(el.getAttribute("data-start"), 10);
      if (isNaN(target)) return;
      if (isNaN(start)) start = 0;

      var duration = 1500;
      var started = null;

      function tick(timestamp) {
        if (started === null) started = timestamp;
        var progress = Math.min((timestamp - started) / duration, 1);
        var eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.round(start + (target - start) * eased);
        if (progress < 1) window.requestAnimationFrame(tick);
        else el.textContent = target;
      }

      window.requestAnimationFrame(tick);
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animate(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });

    counters.forEach(function (counter) { observer.observe(counter); });
  }

  /* ----------------------------------------------------------
     Toast & service shortcuts
     ---------------------------------------------------------- */

  var toastTimer = null;

  function showToast(message) {
    var toast = $("#toast");
    if (!toast || !message) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 4200);
  }

  function initServiceShortcuts() {
    var select = $("#service");
    var contact = $("#contact");

    $$("[data-service]").forEach(function (button) {
      button.addEventListener("click", function () {
        var value = button.getAttribute("data-service");

        if (!select || !contact) {
          window.location.href = "contact.html?service=" + encodeURIComponent(value) + "#contact";
          return;
        }

        select.value = value;
        select.classList.remove("is-invalid");
        contact.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" });

        var label = select.selectedIndex >= 0 ? select.options[select.selectedIndex].textContent : value;
        showToast(uiString("serviceSelected").replace("{service}", label));
      });
    });
  }

  /* ----------------------------------------------------------
     Contact form
     ---------------------------------------------------------- */

  function initForm() {
    var form = $("#contactForm");
    if (!form) return;

    var name = $("#name");
    var email = $("#email");
    var phone = $("#phone");
    var message = $("#message");
    var service = $("#service");
    var statusEl = $("#formStatus");

    var requestedService = null;
    try {
      requestedService = new URLSearchParams(window.location.search).get("service");
    } catch (e) { /* ignore */ }

    if (requestedService && service) {
      Array.prototype.some.call(service.options, function (option) {
        if (option.value !== requestedService) return false;
        service.value = requestedService;
        return true;
      });
    }

    var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    function setStatus(text, type) {
      if (!statusEl) return;
      statusEl.textContent = text;
      statusEl.className = "form-status is-visible " + type;
    }

    function clearStatus() {
      if (statusEl) statusEl.className = "form-status";
    }

    function mark(el, valid) {
      el.classList.toggle("is-invalid", !valid);
      el.setAttribute("aria-invalid", valid ? "false" : "true");
      return valid;
    }

    [name, email, phone, message].forEach(function (field) {
      if (!field) return;
      field.addEventListener("input", function () {
        field.classList.remove("is-invalid");
        field.setAttribute("aria-invalid", "false");
        clearStatus();
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var nameValid = mark(name, name.value.trim().length >= 2);
      var emailValid = mark(email, emailPattern.test(email.value.trim()));
      var messageValid = mark(message, message.value.trim().length >= 10);
      var phoneValid = true;
      if (phone && phone.value.trim()) {
        phoneValid = mark(phone, /^[+()\d\s.\-]{7,22}$/.test(phone.value.trim()));
      }

      if (!nameValid || !emailValid || !messageValid || !phoneValid) {
        setStatus(uiString("formError"), "is-error");
        var firstInvalid = $(".is-invalid", form);
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      var serviceLabel = service && service.selectedIndex >= 0 ? service.options[service.selectedIndex].textContent : "";
      var subject = uiString("mailSubject")
        .replace("{service}", serviceLabel || "-")
        .replace("{name}", name.value.trim());

      var lines = [
        uiString("mailName") + ": " + name.value.trim(),
        uiString("mailEmail") + ": " + email.value.trim(),
        uiString("mailPhone") + ": " + (phone && phone.value.trim() ? phone.value.trim() : "-"),
        uiString("mailService") + ": " + (serviceLabel || "-"),
        "",
        uiString("mailMessage") + ":",
        message.value.trim()
      ];

      var mailto = "mailto:info@younes-trade.com?subject=" +
        encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(lines.join("\r\n"));

      setStatus(uiString("formSuccess"), "is-success");
      showToast(uiString("formSuccess"));

      $$(".is-invalid", form).forEach(function (el) {
        el.classList.remove("is-invalid");
        el.setAttribute("aria-invalid", "false");
      });

      form.reset();

      // Trigger mailto synchronously (inside the submit gesture) so the browser
      // is allowed to open the user's mail app. A delayed navigation can be
      // ignored as non-user-initiated.
      var mailLink = document.createElement("a");
      mailLink.href = mailto;
      mailLink.style.display = "none";
      document.body.appendChild(mailLink);
      mailLink.click();
      document.body.removeChild(mailLink);
    });
  }

  /* ----------------------------------------------------------
     FAQ accordion (one open at a time)
     ---------------------------------------------------------- */

  function initFaq() {
    var items = $$(".faq-item");
    if (!items.length) return;
    items.forEach(function (item) {
      item.addEventListener("toggle", function () {
        if (!item.open) return;
        items.forEach(function (other) {
          if (other !== item) other.open = false;
        });
      });
    });
  }

  /* ----------------------------------------------------------
     Hero tilt
     ---------------------------------------------------------- */

  function initTilt() {
    var media = $("#heroMedia");
    var visual = media ? media.closest(".hero-visual") : null;
    if (!media || !visual) return;
    if (prefersReduced) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    visual.addEventListener("pointermove", function (event) {
      var rect = visual.getBoundingClientRect();
      var x = (event.clientX - rect.left) / rect.width - 0.5;
      var y = (event.clientY - rect.top) / rect.height - 0.5;
      media.style.transform = "rotateY(" + (x * 6).toFixed(2) + "deg) rotateX(" + (-y * 6).toFixed(2) + "deg) translateY(-4px)";
    });

    visual.addEventListener("pointerleave", function () {
      media.style.transform = "";
    });
  }

  /* ----------------------------------------------------------
     Media sliders
     ---------------------------------------------------------- */

  function initSliders() {
    var sliders = $$("[data-slider]");
    if (!sliders.length) return;

    sliders.forEach(function (root) {
      var viewport = $(".slider-viewport", root);
      var track = $(".slider-track", root);
      var slides = $$(".slider-slide", track);
      if (!viewport || !track || slides.length < 2) return;

      var prevBtn = $("[data-slider-prev]", root);
      var nextBtn = $("[data-slider-next]", root);
      var pauseBtn = $("[data-slider-pause]", root);
      var meter = $(".slider-meter span", root);
      var counter = $(".slider-counter", root);
      var index = 0;
      var timer = null;
      var pausedByUser = prefersReduced;
      var pausedByHover = false;
      var pausedByFocus = false;
      var isVisible = true;
      var autoplay = parseInt(root.getAttribute("data-autoplay"), 10) || 2000;
      var hasHover = window.matchMedia ? window.matchMedia("(hover: hover) and (pointer: fine)").matches : false;

      function perView() {
        var raw = getComputedStyle(root).getPropertyValue("--per-view").trim();
        var value = parseFloat(raw);
        return value > 0 ? Math.round(value) : 1;
      }

      function maxIndex() {
        return Math.max(0, slides.length - perView());
      }

      function gapSize() {
        var style = getComputedStyle(track);
        var value = parseFloat(style.columnGap || style.gap);
        return isNaN(value) ? 0 : value;
      }

      function stepSize() {
        return slides[0].getBoundingClientRect().width + gapSize();
      }

      function isRTL() {
        return getComputedStyle(track).direction === "rtl";
      }

      function pad(value) {
        return value < 10 ? "0" + value : String(value);
      }

      function render(animate) {
        if (animate === false) track.style.transition = "none";
        var offset = stepSize() * index;
        track.style.transform = "translate3d(" + (isRTL() ? offset : -offset) + "px, 0, 0)";
        if (animate === false) {
          void track.offsetWidth;
          track.style.transition = "";
        }

        var pages = maxIndex() + 1;
        if (counter) counter.textContent = pad(index + 1) + " / " + pad(pages);
        if (meter) meter.style.width = (maxIndex() === 0 ? 100 : (index / maxIndex()) * 100) + "%";
      }

      function goTo(next) {
        var max = maxIndex();
        if (next < 0) next = max;
        else if (next > max) next = 0;
        index = Math.min(Math.max(next, 0), max);
        render(true);
      }

      function canAuto() {
        return autoplay > 0 && !pausedByUser && !pausedByHover && !pausedByFocus && isVisible && !document.hidden;
      }

      function clearTimer() {
        if (timer) {
          window.clearInterval(timer);
          timer = null;
        }
      }

      function startTimer() {
        clearTimer();
        if (!canAuto()) return;
        timer = window.setInterval(function () {
          if (!canAuto()) {
            clearTimer();
            return;
          }
          goTo(index + 1);
        }, autoplay);
      }

      function restart() {
        clearTimer();
        startTimer();
      }

      function updatePauseButton() {
        root.classList.toggle("is-paused", pausedByUser);
        if (!pauseBtn) return;
        pauseBtn.setAttribute("aria-pressed", pausedByUser ? "true" : "false");
        pauseBtn.setAttribute("aria-label", uiString(pausedByUser ? "sliderPlay" : "sliderPause"));
      }

      if (prevBtn) {
        prevBtn.addEventListener("click", function () {
          goTo(index - 1);
          restart();
        });
      }

      if (nextBtn) {
        nextBtn.addEventListener("click", function () {
          goTo(index + 1);
          restart();
        });
      }

      if (pauseBtn) {
        pauseBtn.addEventListener("click", function () {
          pausedByUser = !pausedByUser;
          updatePauseButton();
          restart();
        });
      }

      if (hasHover) {
        root.addEventListener("mouseenter", function () {
          pausedByHover = true;
          clearTimer();
        });
        root.addEventListener("mouseleave", function () {
          pausedByHover = false;
          restart();
        });
      }

      root.addEventListener("focusin", function () {
        pausedByFocus = true;
        clearTimer();
      });

      root.addEventListener("focusout", function (event) {
        if (root.contains(event.relatedTarget)) return;
        pausedByFocus = false;
        restart();
      });

      root.addEventListener("keydown", function (event) {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        var rtl = isRTL();
        var forward = event.key === "ArrowRight" ? !rtl : rtl;
        event.preventDefault();
        goTo(index + (forward ? 1 : -1));
        restart();
      });

      document.addEventListener("visibilitychange", function () {
        if (document.hidden) clearTimer();
        else restart();
      });

      document.addEventListener("yt:langchange", function () {
        render(false);
        updatePauseButton();
      });

      var resizeTimer = null;
      function onResize() {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(function () {
          index = Math.min(index, maxIndex());
          render(false);
          restart();
        }, 120);
      }

      window.addEventListener("resize", onResize);
      if ("ResizeObserver" in window) {
        new ResizeObserver(onResize).observe(root);
      }

      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            isVisible = entry.isIntersecting;
            if (!isVisible) clearTimer();
            else restart();
          });
        }, { threshold: 0.08 }).observe(root);
      }

      updatePauseButton();
      render(false);
      startTimer();
    });
  }

  /* ----------------------------------------------------------
     Boot
     ---------------------------------------------------------- */

  function init() {
    cacheOriginals();

    $$(".lang-btn").forEach(function (button) {
      button.addEventListener("click", function () {
        applyLanguage(button.getAttribute("data-lang"));
      });
    });

    applyLanguage(currentLang);

    initTheme();
    initHeader();
    initMenu();
    initScrollSpy();
    initReveal();
    initCounters();
    initServiceShortcuts();
    initForm();
    initFaq();
    initTilt();
    initSliders();

    $$('a[href="#"]').forEach(function (link) {
      link.addEventListener("click", function (event) {
        event.preventDefault();
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
