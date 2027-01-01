/* ==========================================================================
   Pay It 4Ward Pickleball Academy — site scripts
   Preloader · navigation · photo carousel · gallery grid · reveal · form
   ========================================================================== */
(function () {
  "use strict";

  /* ---------------------------------------------------------------- utils */
  var $  = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
  };

  /* ================================================================
     1. PRELOADER — logo splash shown on every page load
     ================================================================ */
  (function preloader() {
    var el = $("#preloader");
    if (!el) return;

    var MIN_MS = 700;                 // keep the logo on screen at least this long
    var start = Date.now();
    var done = false;

    function finish() {
      if (done) return;
      done = true;
      var wait = Math.max(0, MIN_MS - (Date.now() - start));
      setTimeout(function () {
        el.classList.add("is-done");
        document.body.style.removeProperty("overflow");
        setTimeout(function () { el.setAttribute("hidden", ""); }, 600);
      }, wait);
    }

    document.body.style.overflow = "hidden";
    window.addEventListener("load", finish);
    setTimeout(finish, 3500);         // safety net if something stalls
  })();

  /* ================================================================
     2. NAVIGATION — mobile toggle + sticky shadow + current page
     ================================================================ */
  (function nav() {
    var toggle = $("#navToggle");
    var links  = $("#navLinks");
    var header = $("#siteHeader");

    if (toggle && links) {
      toggle.addEventListener("click", function () {
        var open = links.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", String(open));
      });
      $$("a", links).forEach(function (a) {
        a.addEventListener("click", function () {
          links.classList.remove("is-open");
          toggle.setAttribute("aria-expanded", "false");
        });
      });
    }

    if (header) {
      var onScroll = function () {
        header.classList.toggle("is-stuck", window.scrollY > 8);
      };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    // mark the current page in the nav
    var here = location.pathname.split("/").pop() || "index.html";
    $$(".nav__links a").forEach(function (a) {
      var target = a.getAttribute("href");
      if (target === here) a.setAttribute("aria-current", "page");
    });
  })();

  /* ================================================================
     3. CAROUSEL — builds slides from assets/js/gallery-config.js
     ================================================================ */
  (function carousel() {
    var root = $("#carousel");
    if (!root) return;

    var track = $(".carousel__track", root);
    var dots  = $(".carousel__dots", root);
    var prev  = $(".carousel__btn--prev", root);
    var next  = $(".carousel__btn--next", root);

    var photos = Array.isArray(window.P4W_GALLERY) ? window.P4W_GALLERY : [];
    var index = 0;
    var timer = null;
    var AUTOPLAY_MS = 5200;

    /* ---- build the slides ---- */
    if (photos.length) {
      photos.forEach(function (photo, i) {
        var slide = document.createElement("div");
        slide.className = "carousel__slide";
        slide.setAttribute("role", "group");
        slide.setAttribute("aria-roledescription", "slide");
        slide.setAttribute("aria-label", (i + 1) + " of " + photos.length);

        var img = document.createElement("img");
        img.src = photo.src;
        img.alt = photo.alt || "";
        if (photo.focus) img.style.objectPosition = photo.focus;
        img.loading = i === 0 ? "eager" : "lazy";
        img.decoding = "async";
        slide.appendChild(img);

        if (photo.caption) {
          var cap = document.createElement("div");
          cap.className = "carousel__caption";
          cap.textContent = photo.caption;
          slide.appendChild(cap);
        }
        track.appendChild(slide);
      });
    } else {
      /* no photos yet — show three friendly placeholders */
      [
        ["📷", "Photos coming soon", "Drop images into assets/gallery/ and list them in assets/js/gallery-config.js"],
        ["🏓", "Lessons & group sessions", "This slot is ready for your court photos"],
        ["🏆", "Student milestones", "Add a caption with each picture"]
      ].forEach(function (ph, i) {
        var slide = document.createElement("div");
        slide.className = "carousel__slide";
        slide.setAttribute("role", "group");
        slide.setAttribute("aria-roledescription", "slide");
        slide.setAttribute("aria-label", (i + 1) + " of 3");
        slide.innerHTML =
          '<div class="carousel__placeholder">' +
            '<div class="ph-icon">' + ph[0] + "</div>" +
            "<strong>" + ph[1] + "</strong>" +
            "<small>" + ph[2] + "</small>" +
          "</div>";
        track.appendChild(slide);
      });
    }

    var slides = $$(".carousel__slide", track);
    var count = slides.length;
    if (!count) return;

    /* ---- dots ---- */
    slides.forEach(function (_, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-label", "Go to photo " + (i + 1));
      b.addEventListener("click", function () { go(i); restart(); });
      dots.appendChild(b);
    });
    var dotBtns = $$("button", dots);

    function go(i) {
      index = (i + count) % count;
      track.style.transform = "translateX(" + (-index * 100) + "%)";
      dotBtns.forEach(function (d, n) {
        d.setAttribute("aria-selected", String(n === index));
      });
      slides.forEach(function (s, n) {
        s.setAttribute("aria-hidden", String(n !== index));
      });
    }

    function nextSlide() { go(index + 1); }
    function stop()  { if (timer) { clearInterval(timer); timer = null; } }
    function play()  { if (count > 1 && !timer) timer = setInterval(nextSlide, AUTOPLAY_MS); }
    function restart() { stop(); play(); }

    prev && prev.addEventListener("click", function () { go(index - 1); restart(); });
    next && next.addEventListener("click", function () { go(index + 1); restart(); });

    root.addEventListener("mouseenter", stop);
    root.addEventListener("mouseleave", play);
    root.addEventListener("focusin", stop);
    root.addEventListener("focusout", play);

    /* ---- keyboard ---- */
    root.setAttribute("tabindex", "0");
    root.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft")  { go(index - 1); restart(); }
      if (e.key === "ArrowRight") { go(index + 1); restart(); }
    });

    /* ---- swipe ---- */
    var x0 = null;
    root.addEventListener("touchstart", function (e) {
      x0 = e.touches[0].clientX; stop();
    }, { passive: true });
    root.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 45) go(index + (dx < 0 ? 1 : -1));
      x0 = null;
      play();
    });

    /* ---- pause when tab is hidden ---- */
    document.addEventListener("visibilitychange", function () {
      document.hidden ? stop() : play();
    });

    go(0);
    play();
  })();

  /* ================================================================
     4. GALLERY PAGE — same photo list rendered as a grid
     ================================================================ */
  (function galleryGrid() {
    var grid = $("#galleryGrid");
    if (!grid) return;

    var photos = Array.isArray(window.P4W_GALLERY) ? window.P4W_GALLERY : [];

    if (!photos.length) {
      var n = 6;
      for (var i = 0; i < n; i++) {
        var fig = document.createElement("figure");
        fig.innerHTML =
          '<figcaption>📷<br>Photo slot ' + (i + 1) +
          "<br><small>Add images to assets/gallery/</small></figcaption>";
        grid.appendChild(fig);
      }
      return;
    }

    photos.forEach(function (photo) {
      var fig = document.createElement("figure");
      var img = document.createElement("img");
      img.src = photo.src;
      img.alt = photo.alt || "";
      if (photo.focus) img.style.objectPosition = photo.focus;
      img.loading = "lazy";
      img.decoding = "async";
      fig.appendChild(img);
      grid.appendChild(fig);
    });
  })();

  /* ================================================================
     4b. REVIEWS: conveyor belt of cards from assets/js/reviews-config.js
     ================================================================ */
  (function reviews() {
    var belt = $("#reviewBelt");
    var list = Array.isArray(window.P4W_REVIEWS) ? window.P4W_REVIEWS : [];
    if (!belt || !list.length) return;

    var COPIES = 2, STEP_MS = 5000;

    function el(tag, cls, text) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text) n.textContent = text;
      return n;
    }
    function initials(name) {
      return name.split(/\s+/).map(function (w) { return w[0]; }).join("").toUpperCase();
    }
    function firstTwo(text) {
      var s = text.split(/\n\s*\n/)[0].match(/[^.!?]+[.!?]+(?=\s|$)/g) || [text];
      return s.slice(0, 2).join("").trim();
    }

    /* ---- the full review ---- */
    /* a plain overlay, not <dialog>, so it also opens on older phones */
    var overlay = el("div", "review-overlay");
    overlay.hidden = true;
    var box = el("div", "review-full");
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-labelledby", "reviewFullName");
    var opener = null;
    var head = el("div", "review-full__head");
    var who = el("h3");
    who.id = "reviewFullName";
    var close = el("button", "btn", "Close");
    close.type = "button";
    var body = el("div", "review-full__body");
    body.tabIndex = 0;
    head.appendChild(who); head.appendChild(close);
    box.appendChild(head); box.appendChild(body);
    overlay.appendChild(box);
    document.body.appendChild(overlay);

    function shut() {
      overlay.hidden = true;
      document.documentElement.style.overflow = "";
      if (opener) opener.focus({ preventScroll: true });
    }
    close.addEventListener("click", shut);
    overlay.addEventListener("click", function (e) { if (e.target === overlay) shut(); });
    overlay.addEventListener("keydown", function (e) {
      if (e.key === "Escape") shut();
      if (e.key === "Tab") {             // only two stops: Close and the text
        e.preventDefault();
        (document.activeElement === close ? body : close).focus();
      }
    });

    function open(r, from) {
      opener = from;
      who.textContent = r.name;
      body.textContent = "";
      if (r.title) body.appendChild(el("h4", "", r.title));
      r.text.split(/\n\s*\n/).forEach(function (p) { body.appendChild(el("p", "", p)); });
      overlay.hidden = false;
      document.documentElement.style.overflow = "hidden";
      body.scrollTop = 0;
      close.focus({ preventScroll: true });
    }

    /* ---- the cards ---- */
    var track = el("div", "belt__track");
    for (var c = 0; c < COPIES; c++) {
      list.forEach(function (r, i) {
        var card = el("figure", "review");
        var stars = el("div", "review__stars", "★★★★★");
        stars.setAttribute("role", "img");
        stars.setAttribute("aria-label", "5 out of 5 stars");
        var top = el("div", "review__top");
        var pic = el("div", "review__photo");
        if (r.photo) {
          var im = el("img");
          im.src = r.photo;
          im.alt = c ? "" : "Photo of " + r.name;
          pic.appendChild(im);
        } else {
          pic.textContent = "Photo";
          pic.setAttribute("aria-hidden", "true");
        }
        top.appendChild(pic);
        top.appendChild(stars);

        var short = firstTwo(r.text);
        top.appendChild(el("blockquote", "review__text", short));
        card.appendChild(top);
        if (short.length < r.text.trim().length) {
          var more = el("button", "review__more", "Read full review");
          more.type = "button";
          more.setAttribute("aria-label", "Read full review from " + r.name);
          if (c) more.tabIndex = -1;
          more.addEventListener("click", function () { open(r, more); });
          card.appendChild(more);
        }

        var by = el("figcaption", "review__by");
        var av = el("span", "review__avatar" + (i % 2 ? " review__avatar--blue" : ""), initials(r.name));
        av.setAttribute("aria-hidden", "true");
        var names = el("span");
        names.appendChild(el("span", "review__name", r.name));
        names.appendChild(el("span", "review__role", "Student"));
        by.appendChild(av); by.appendChild(names);
        card.appendChild(by);

        if (c) { card.setAttribute("aria-hidden", "true"); card.dataset.copy = ""; }
        track.appendChild(card);
      });
    }
    belt.appendChild(track);

    /* ---- move along one card at a time ---- */
    var cards = track.children;
    var stopped = false, touchedAt = 0;
    /* hold still after a touch, so a card never slides away under a finger */
    ["touchstart", "touchend"].forEach(function (type) {
      belt.addEventListener(type, function () { touchedAt = Date.now(); }, { passive: true });
    });
    function advance() {
      if (stopped || document.hidden || !overlay.hidden) return;
      if (Date.now() - touchedAt < 12000) return;
      if (matchMedia("(hover: hover)").matches && belt.matches(":hover")) return;
      try { if (belt.querySelector(":focus-visible")) return; }   // keyboard users
      catch (e) { /* older browsers don't know :focus-visible */ }
      var step = cards[1].offsetLeft - cards[0].offsetLeft;
      var oneSet = step * list.length;
      var at = Math.round(belt.scrollLeft / step) * step;
      if (at >= oneSet - 1) {            // on the second copy: hop back unseen
        at -= oneSet;
        belt.scrollTo({ left: at, behavior: "instant" });
      }
      belt.scrollTo({ left: at + step, behavior: "smooth" });
    }
    if (list.length > 1 && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setInterval(advance, STEP_MS);
    }

    /* pause button, for touch screens and anyone who finds motion distracting */
    var row = el("p", "belt__controls");
    var pause = el("button", "belt__pause", "Pause reviews");
    pause.type = "button";
    pause.addEventListener("click", function () {
      stopped = !stopped;
      pause.textContent = stopped ? "Play reviews" : "Pause reviews";
    });
    row.appendChild(pause);
    belt.after(row);
  })();

  /* ================================================================
     4c. FIVE-STEP MENU on the homepage: marks the step on screen
     ================================================================ */
  (function steps() {
    var list = $(".steps__nav ol");
    if (!list) return;
    var links = $$("a", list);
    var current = null, waiting = false;

    function update() {
      waiting = false;
      var line = window.innerHeight * 0.4, now = links[0];
      links.forEach(function (a) {
        var target = document.getElementById(a.getAttribute("href").slice(1));
        if (target && target.getBoundingClientRect().top <= line) now = a;
      });
      /* the last section can be too short to reach the line */
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        now = links[links.length - 1];
      }
      if (now === current) return;
      if (current) current.removeAttribute("aria-current");
      current = now;
      now.setAttribute("aria-current", "true");
      if (list.scrollWidth > list.clientWidth) {
        list.scrollTo({ left: now.offsetLeft - (list.clientWidth - now.offsetWidth) / 2, behavior: "smooth" });
      }
    }
    window.addEventListener("scroll", function () {
      if (!waiting) { waiting = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener("resize", update);
    update();
  })();

  /* ================================================================
     5. SCROLL REVEAL
     ================================================================ */
  (function reveal() {
    var items = $$(".reveal");
    if (!items.length) return;

    if (!("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

    items.forEach(function (el, i) {
      el.style.transitionDelay = (Math.min(i % 4, 3) * 80) + "ms";
      io.observe(el);
    });
  })();

  /* ================================================================
     6. CONTACT FORM
     Works with Formspree. If no endpoint is configured yet, the form
     falls back to opening a pre-filled text message / email instead of
     silently failing.
     ================================================================ */
  (function contactForm() {
    var form = $("#contactForm");
    if (!form) return;

    var status = $("#formStatus");
    var action = form.getAttribute("action") || "";
    var configured = action.indexOf("YOUR_FORM_ID") === -1 && action.indexOf("http") === 0;

    function say(msg, ok) {
      if (!status) return;
      status.hidden = false;
      status.textContent = msg;
      status.className = "form__status " + (ok ? "form__status--ok" : "form__status--err");
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var data = new FormData(form);

      if (!configured) {
        // No Formspree endpoint yet — hand the message off to the phone's SMS app.
        var body =
          "Pickleball lesson inquiry%0A%0A" +
          "Name: " + encodeURIComponent(data.get("name") || "") + "%0A" +
          "Email: " + encodeURIComponent(data.get("email") || "") + "%0A" +
          "Level: " + encodeURIComponent(data.get("level") || "") + "%0A" +
          "Message: " + encodeURIComponent(data.get("message") || "");
        say("Opening your messaging app so you can send this to Coach Kai directly.", true);
        window.location.href = "sms:+19174598600?&body=" + body;
        return;
      }

      var btn = $("button[type=submit]", form);
      var label = btn ? btn.textContent : "";
      if (btn) { btn.disabled = true; btn.textContent = "Sending…"; }

      fetch(action, {
        method: "POST",
        body: data,
        headers: { Accept: "application/json" }
      })
        .then(function (res) {
          if (res.ok) {
            form.reset();
            say("Thanks! Your message is on its way — Coach Kai will get back to you soon.", true);
          } else {
            say("Something went wrong. Please call or text 917-459-8600 instead.", false);
          }
        })
        .catch(function () {
          say("Network hiccup. Please call or text 917-459-8600 instead.", false);
        })
        .finally(function () {
          if (btn) { btn.disabled = false; btn.textContent = label; }
        });
    });
  })();

  /* ================================================================
     6b. SELF-ASSESSMENT QUIZ
     Questions live in assets/js/quiz-config.js. The result is handed to
     the contact page through sessionStorage so Kai sees it when someone
     reaches out. Nothing is sent anywhere until they submit the form.
     ================================================================ */
  (function quiz() {
    var root = $("#quiz");
    if (!root) return;

    var cfg = window.P4W_QUIZ;
    if (!cfg || !cfg.questions || !cfg.questions.length) return;

    var qs = cfg.questions;
    var answers = new Array(qs.length).fill(null);
    var step = 0;

    var bar    = $("#quizBar", root);
    var body   = $("#quizBody", root);
    var result = $("#quizResult", root);

    var LETTERS = ["A", "B", "C", "D", "E"];

    function progress() {
      var done = answers.filter(function (a) { return a !== null; }).length;
      if (bar) bar.style.width = Math.round((done / qs.length) * 100) + "%";
    }

    function render() {
      var q = qs[step];
      body.innerHTML = "";

      var count = document.createElement("p");
      count.className = "quiz__count";
      count.textContent = "Question " + (step + 1) + " of " + qs.length;
      body.appendChild(count);

      var h = document.createElement("p");
      h.className = "quiz__q";
      h.textContent = q.q;
      body.appendChild(h);

      if (q.help) {
        var help = document.createElement("p");
        help.className = "quiz__help";
        help.textContent = q.help;
        body.appendChild(help);
      }

      var list = document.createElement("div");
      list.className = "quiz__options";

      q.options.forEach(function (opt, i) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "quiz__option";
        b.setAttribute("aria-pressed", String(answers[step] === i));

        var key = document.createElement("span");
        key.className = "quiz__key";
        key.textContent = LETTERS[i] || String(i + 1);
        b.appendChild(key);

        var txt = document.createElement("span");
        txt.textContent = opt.label;
        b.appendChild(txt);

        b.addEventListener("click", function () {
          answers[step] = i;
          progress();
          $$(".quiz__option", list).forEach(function (o, n) {
            o.setAttribute("aria-pressed", String(n === i));
          });
          setTimeout(function () {
            if (step < qs.length - 1) { step++; render(); }
            else { finish(); }
          }, 220);
        });

        list.appendChild(b);
      });
      body.appendChild(list);

      var nav = document.createElement("div");
      nav.className = "quiz__nav";
      var back = document.createElement("button");
      back.type = "button";
      back.className = "quiz__back";
      back.textContent = "← Back";
      back.hidden = step === 0;
      back.addEventListener("click", function () { step--; render(); });
      nav.appendChild(back);
      body.appendChild(nav);

      progress();
    }

    function pick(table, score) {
      for (var i = 0; i < table.length; i++) {
        if (score <= table[i].max) return table[i];
      }
      return table[table.length - 1];
    }

    function finish() {
      var skill = 0, commit = 0, focus = [];

      qs.forEach(function (q, i) {
        var opt = q.options[answers[i]];
        if (!opt) return;
        if (q.type === "commitment") commit += opt.points;
        else {
          skill += opt.points;
          if (opt.focus) focus.push({ text: opt.focus, points: opt.points });
        }
      });

      var band = pick(cfg.levelBands, skill);
      var mood = pick(cfg.commitment, commit);

      // weakest areas first, at most three
      focus.sort(function (a, b) { return a.points - b.points; });
      var focusText = focus.slice(0, 3).map(function (f) { return f.text; });

      var suggestion = mood.suggest === "group"
        ? { key: "group",      name: "Small group session (2–3 players)" }
        : { key: "individual", name: "Individual lesson" };

      // hand the result to the contact page
      var payload = {
        band: band.band,
        name: band.name,
        focus: focusText,
        mood: mood.label,
        suggest: suggestion.key,
        suggestName: suggestion.name,
        answers: qs.map(function (q, i) {
          var o = q.options[answers[i]];
          return { q: q.q, a: o ? o.label : "" };
        })
      };
      try { sessionStorage.setItem("p4w_quiz", JSON.stringify(payload)); } catch (e) {}

      body.hidden = true;
      if (bar) bar.style.width = "100%";

      result.innerHTML =
        '<div class="result__band">' +
          "<b>" + band.band + "</b>" +
          "<strong>" + band.name + "</strong>" +
          "<small>Your self-assessed starting point</small>" +
        "</div>" +
        "<p>" + band.blurb + "</p>" +
        '<p class="result__caveat">This is a self-assessment, not an official ' +
          "USA Pickleball or DUPR rating — those come from rated matches. It just " +
          "gives Kai a sensible place to start on day one, and he'll adjust once " +
          "he sees you play.</p>" +
        "<h3>What to work on first</h3>" +
        '<ul class="result__focus">' +
          (focusText.length
            ? focusText.map(function (f) { return "<li>" + f + "</li>"; }).join("")
            : "<li>Sharpening what you already do well — Kai will find the gaps on court.</li>") +
        "</ul>" +
        '<span class="result__tag">' + mood.label + "</span>" +
        "<p>" + mood.note + "</p>" +
        "<h3>Suggested starting point</h3>" +
        "<p><strong>" + suggestion.name + "</strong> — but either option is open to you; " +
          "pick whichever you'd enjoy more.</p>" +
        '<div class="btn-row" style="margin-top:22px">' +
          '<a class="btn" href="contact.html?from=quiz">Take this to Kai</a>' +
          '<button class="btn btn--ghost" type="button" id="quizReset">Start over</button>' +
        "</div>";

      result.hidden = false;
      result.scrollIntoView({ behavior: "smooth", block: "center" });

      var reset = $("#quizReset", result);
      reset && reset.addEventListener("click", function () {
        answers = new Array(qs.length).fill(null);
        step = 0;
        try { sessionStorage.removeItem("p4w_quiz"); } catch (e) {}
        result.hidden = true;
        body.hidden = false;
        render();
        root.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    }

    render();
  })();

  /* ================================================================
     6c. CARRY THE QUIZ RESULT INTO THE CONTACT FORM
     ================================================================ */
  (function prefillFromQuiz() {
    var form = $("#contactForm");
    if (!form) return;

    var raw = null;
    try { raw = sessionStorage.getItem("p4w_quiz"); } catch (e) { return; }
    if (!raw) return;

    var data;
    try { data = JSON.parse(raw); } catch (e) { return; }
    if (!data || !data.band) return;

    // level select
    var level = $("#level", form);
    if (level) {
      var wanted = data.name.toLowerCase();
      $$("option", level).forEach(function (o) {
        if (o.textContent.toLowerCase().indexOf(wanted) !== -1) level.value = o.value;
      });
    }

    // lesson type select
    var interest = $("#interest", form);
    if (interest) {
      var key = data.suggest === "group" ? "group" : "individual";
      $$("option", interest).forEach(function (o) {
        if (o.textContent.toLowerCase().indexOf(key) !== -1) interest.value = o.value;
      });
    }

    // message
    var msg = $("#message", form);
    if (msg && !msg.value.trim()) {
      var lines = [
        "I took the self-assessment and came out at " + data.band + " (" + data.name + ").",
        ""
      ];
      if (data.focus && data.focus.length) {
        lines.push("Things to work on:");
        data.focus.forEach(function (f) { lines.push("- " + f); });
        lines.push("");
      }
      if (data.answers && data.answers.length) {
        lines.push("My answers:");
        data.answers.forEach(function (a) { lines.push("- " + a.q + " " + a.a); });
      }
      msg.value = lines.join("\n");
    }

    var flag = $("#quizFlag");
    if (flag) {
      flag.hidden = false;
      flag.textContent = "Filled in from your self-assessment (" + data.band +
                         " · " + data.name + "). Edit anything you like before sending.";
    }
  })();

  /* ================================================================
     7. FOOTER YEAR
     ================================================================ */
  $$("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
