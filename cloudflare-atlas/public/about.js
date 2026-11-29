(function () {
  var ROUTES = {
    "/about": "about",
    "/about/made": "about-made",
    "/about/geology": "about-geology",
    "/about/maps": "about-maps",
    "/sources": "about-sources",
    "/contribute": "about-contribute",
    "/open-source": "about-code",
    "/authors": "about-authors"
  };
  var TITLES = {
    "/about": "About",
    "/about/made": "How it's made",
    "/about/geology": "Geology",
    "/about/maps": "All maps",
    "/sources": "Sources",
    "/contribute": "Contribute",
    "/open-source": "Open source",
    "/authors": "Authors"
  };
  var TITLE_KEYS = {
    "/about": "about.h1",
    "/about/made": "made.h1",
    "/about/geology": "nav.geology",
    "/about/maps": "nav.maps",
    "/sources": "src.h1",
    "/contribute": "contrib.h1",
    "/open-source": "code.h1",
    "/authors": "authors.h1"
  };
  var EMBED_SRC = {
    "/about/geology": "/geology/",
    "/about/maps": "/maps"
  };
  var HANDLERS = [
    "scrollZoom", "boxZoom", "dragRotate", "dragPan",
    "keyboard", "doubleClickZoom", "touchZoomRotate", "touchPitch"
  ];
  var reduce = false;
  try { reduce = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  var open = false;

  function $(id) { return document.getElementById(id); }
  var LANG_PATH = /^\/(ru|kk)(?=\/|$)/;
  function langBase() {
    var m = LANG_PATH.exec(location.pathname || "");
    return m ? "/" + m[1] : "";
  }
  function pathOf() {
    var p = (location.pathname || "/").replace(LANG_PATH, "") || "/";
    if (p.length > 1 && p.charAt(p.length - 1) === "/") p = p.slice(0, -1);
    return p;
  }
  function hashOf() {
    var h = location.hash || "";
    if (h.charAt(0) === "#") h = h.slice(1);
    return h === "support" ? "support" : "";
  }
  function brandName() {
    return (window.ATLAS_SITE && window.ATLAS_SITE.mode === "atlas") ? "Atlas" : "kzgeology";
  }
  function setTitle(path) {
    var root = document.documentElement;
    if (root.getAttribute("data-ssr-title") && root.getAttribute("data-ssr-path") === path && !root.getAttribute("data-ssr-used")) {
      root.setAttribute("data-ssr-used", "1");
      document.title = root.getAttribute("data-ssr-title");
      return;
    }
    var key = TITLE_KEYS[path];
    var t = key && window.atlasI18n && window.atlasI18n.t ? window.atlasI18n.t(key) : TITLES[path];
    document.title = t ? (t + " · " + brandName()) : brandName();
  }
  function setMapLive(on) {
    var wrap = document.querySelector(".wrap");
    if (wrap) {
      if (on) {
        wrap.removeAttribute("inert");
        wrap.removeAttribute("aria-hidden");
      } else {
        wrap.setAttribute("inert", "");
        wrap.setAttribute("aria-hidden", "true");
      }
    }
    var map = window.atlasMap;
    if (!map) return;
    for (var i = 0; i < HANDLERS.length; i++) {
      var h = map[HANDLERS[i]];
      if (!h) continue;
      try { if (on) h.enable(); else h.disable(); } catch (e) {}
    }
    if (!on && typeof map.stop === "function") {
      try { map.stop(); } catch (e) {}
    }
    if (on && typeof map.resize === "function") {
      try { map.resize(); } catch (e) {}
    }
  }
  function markNav(path, hash) {
    var nav = $("about-nav");
    if (nav) {
      var links = nav.querySelectorAll("a[data-about], a[data-support]");
      for (var i = 0; i < links.length; i++) {
        var isSupport = links[i].hasAttribute("data-support");
        var href = (links[i].getAttribute("href") || "").split("#")[0].replace(LANG_PATH, "") || "/";
        var on = hash === "support" ? isSupport : (!isSupport && href === path);
        if (on) links[i].setAttribute("aria-current", "page");
        else links[i].removeAttribute("aria-current");
      }
      var current = nav.querySelector("a[aria-current='page']");
      if (current && current.scrollIntoView && !current.hasAttribute("data-support")) {
        try { current.scrollIntoView({ inline: "center", block: "nearest" }); } catch (e) {}
      }
    }
    var top = $("about-btn");
    if (top) {
      if (ROUTES[path]) top.setAttribute("aria-current", "page");
      else top.removeAttribute("aria-current");
    }
    var mapBtn = $("map-return");
    if (mapBtn) mapBtn.hidden = !ROUTES[path];
  }
  function runCounts(root) {
    var nodes = root.querySelectorAll("[data-count]");
    for (var i = 0; i < nodes.length; i++) {
      (function (el) {
        if (el.getAttribute("data-counted")) return;
        el.setAttribute("data-counted", "1");
        var end = parseInt(el.getAttribute("data-count"), 10);
        if (!end && end !== 0) return;
        if (reduce) { el.textContent = String(end); return; }
        var start = performance.now();
        var dur = 900;
        function tick(now) {
          var t = Math.min(1, (now - start) / dur);
          var eased = 1 - Math.pow(1 - t, 3);
          el.textContent = String(Math.round(end * eased));
          if (t < 1) requestAnimationFrame(tick);
        }
        el.textContent = "0";
        requestAnimationFrame(tick);
      })(nodes[i]);
    }
  }

  function embedLang() {
    var lang = (document.documentElement.lang || "").slice(0, 2);
    return lang === "kk" || lang === "ru" ? lang : "en";
  }
  function rewriteEmbedLinks(box) {
    var links = box.querySelectorAll("a[href]");
    for (var i = 0; i < links.length; i++) {
      var href = links[i].getAttribute("href") || "";
      var path = (href.split("?")[0].split("#")[0].replace(LANG_PATH, "")) || "/";
      if (path === "/maps") links[i].setAttribute("href", langBase() + "/about/maps");
    }
  }
  function fillEmbed(path) {
    var srcPath = EMBED_SRC[path];
    var id = ROUTES[path];
    var box = id ? $(id + "-embed") : null;
    if (!srcPath || !box) return;
    var lang = embedLang();
    if (box.getAttribute("data-embed-lang") === lang && box.querySelector("h1")) {
      rewriteEmbedLinks(box);
      return;
    }
    var status = (window.atlasI18n && window.atlasI18n.t) ? window.atlasI18n.t("about.loading") : "Loading.";
    box.setAttribute("aria-busy", "true");
    if (!box.querySelector("h1")) box.innerHTML = '<p class="about-embed-status"></p>';
    var st = box.querySelector(".about-embed-status");
    if (st) st.textContent = status;
    fetch(langBase() + srcPath, { credentials: "same-origin" }).then(function (res) {
      if (!res.ok) throw new Error(String(res.status));
      return res.text();
    }).then(function (html) {
      if (pathOf() !== path) return;
      var doc = new DOMParser().parseFromString(html, "text/html");
      var root = doc.querySelector("article.sp-article") || doc.querySelector("main.sp");
      if (!root) throw new Error("empty");
      var crumb = root.querySelector(".sp-crumb");
      if (crumb) crumb.remove();
      box.innerHTML = root.innerHTML;
      box.setAttribute("data-embed-lang", lang);
      box.setAttribute("aria-busy", "false");
      rewriteEmbedLinks(box);
    }).catch(function () {
      if (pathOf() !== path) return;
      var err = (window.atlasI18n && window.atlasI18n.t) ? window.atlasI18n.t("about.loadError") : "This page could not be loaded.";
      box.innerHTML = '<p class="about-embed-status"></p>';
      box.querySelector(".about-embed-status").textContent = err;
      box.removeAttribute("data-embed-lang");
      box.setAttribute("aria-busy", "false");
    });
  }
  function showSection(path) {
    var id = ROUTES[path];
    var blocks = document.querySelectorAll(".about-block");
    var target = id ? $(id) : null;
    for (var i = 0; i < blocks.length; i++) {
      if (blocks[i] === target) {
        blocks[i].classList.add("on");
      } else {
        blocks[i].classList.remove("on", "in");
      }
    }
    var scroller = document.querySelector(".about-wrap");
    if (scroller) scroller.scrollTop = 0;
    if (!target) return;
    function enter() {
      if (!target.classList.contains("on")) return;
      if (reduce) {
        target.classList.add("in");
        runCounts(target);
        return;
      }
      void target.offsetWidth;
      target.classList.add("in");
      runCounts(target);
    }
    requestAnimationFrame(function () { requestAnimationFrame(enter); });
    fillEmbed(path);
  }
  function scrollSupport() {
    var scroller = document.querySelector(".about-wrap");
    var section = document.querySelector(".about-block.on .about-support");
    if (!scroller || !section) return;
    var top = section.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - 12;
    scroller.scrollTo({ top: Math.max(0, top), behavior: reduce ? "auto" : "smooth" });
  }
  function showPages() {
    var pages = $("site-pages");
    if (!pages) return;
    pages.hidden = false;
    document.body.classList.add("about-on");
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    setMapLive(false);
  }
  function hidePages() {
    var pages = $("site-pages");
    if (pages) pages.hidden = true;
    var scroller = document.querySelector(".about-wrap");
    if (scroller) scroller.scrollTop = 0;
    var blocks = document.querySelectorAll(".about-block");
    for (var i = 0; i < blocks.length; i++) blocks[i].classList.remove("on", "in");
    document.body.classList.remove("about-on");
    open = false;
    markNav("/", "");
    setTitle("/");
    setMapLive(true);
  }
  function goTo(path, push, hash) {
    hash = hash === "support" ? "support" : "";
    if (!ROUTES[path]) {
      hidePages();
      if (push && (pathOf() !== "/" || hashOf())) history.pushState({ about: false }, "", langBase() ? langBase() + "/" : "/");
      return;
    }
    showPages();
    open = true;
    setTitle(path);
    markNav(path, hash);
    showSection(path);
    var url = langBase() + path + (hash ? "#" + hash : "");
    if (push && (pathOf() !== path || hashOf() !== hash)) {
      history.pushState({ about: true, path: path, hash: hash }, "", url);
    }
    if (hash === "support") {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { scrollSupport(); });
      });
    }
  }
  function onLinkClick(e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest ? e.target.closest("a") : null;
    if (!a) return;
    var href = a.getAttribute("href");
    if (!href || href.charAt(0) !== "/") return;
    if (a.getAttribute("target") === "_blank") return;
    var path = (href.split("?")[0].split("#")[0].replace(LANG_PATH, "")) || "/";
    var hash = href.split("#")[1] || "";
    if (path.length > 1 && path.charAt(path.length - 1) === "/") path = path.slice(0, -1);
    if (a.hasAttribute("data-support") || hash === "support") {
      e.preventDefault();
      var here = pathOf();
      if (here === "/about" || here === "/contribute") goTo(here, true, "support");
      else goTo("/about", true, "support");
      return;
    }
    if (path === "/" || ROUTES[path]) {
      e.preventDefault();
      goTo(path, true, "");
    }
  }

  function lockBrowserPageZoom() {
    ["gesturestart", "gesturechange", "gestureend"].forEach(function (type) {
      document.addEventListener(type, function (e) { e.preventDefault(); }, { passive: false, capture: true });
    });
    var lastTap = 0;
    document.addEventListener("touchend", function (e) {
      if (document.body.classList.contains("about-on")) return;
      if (e.touches && e.touches.length) return;
      var now = Date.now();
      if (now - lastTap < 350) e.preventDefault();
      lastTap = now;
    }, { passive: false });
  }

  document.addEventListener("DOMContentLoaded", function () {
    try { reduce = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    lockBrowserPageZoom();
    var mapBtn = $("map-return");
    if (mapBtn) mapBtn.addEventListener("click", function () { goTo("/", true); });
    var donate = $("about-donate");
    if (donate) {
      donate.addEventListener("click", function () {
        var btn = $("donate-btn");
        if (btn) btn.click();
      });
    }
    document.addEventListener("click", onLinkClick);
    window.addEventListener("popstate", function () {
      var p = pathOf();
      if (ROUTES[p]) goTo(p, false, hashOf());
      else hidePages();
    });
    var start = pathOf();
    if (ROUTES[start]) goTo(start, false, hashOf());
    else hidePages();
    if (window.atlasI18n && window.atlasI18n.onChange) {
      window.atlasI18n.onChange(function () {
        var p = pathOf();
        if (EMBED_SRC[p]) {
          var box = $(ROUTES[p] + "-embed");
          if (box) box.removeAttribute("data-embed-lang");
          fillEmbed(p);
          setTitle(p);
        }
      });
    }
  });
})();
