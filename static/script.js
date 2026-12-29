(() => {
  const $ = (id) => document.getElementById(id);

  // ===========================================================================
  // STATE
  // ===========================================================================
  const state = {
    languages: [],
    source: "auto",
    target: "ar",
    tone: "standard",
    slowTTS: false,
    reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    lastResult: null,
    debounceTimer: null,
    controller: null,
    audio: new Audio(),
    audioCtx: null,
    audioAnalyser: null,
    audioSourceBound: false,
    audioUrl: null,
    history: JSON.parse(localStorage.getItem("verba_liq_history") || "[]"),
    saved: JSON.parse(localStorage.getItem("verba_liq_saved") || "[]"),
    photoFile: null,
    docFile: null,
    docTranslatedText: "",
    potdIdx: new Date().getDate() % 6,
    fcIdx: 0,
    quizIdx: 0,
    quizScore: 0,
    quizAnswered: 0,
    popWordData: null,
    cmdSelectedIdx: 0,
    cmdFiltered: [],
  };

  const DAILY_PHRASES = [
    { phrase: "صَبَاحُ الخَيْر", reading: "Sabah al-khayr", meaning: "Good morning", note: "Literally 'morning of goodness' — a warm Arabic greeting.", lang: "Arabic", code: "ar", rtl: true },
    { phrase: "অনেক ধন্যবাদ", reading: "Onek dhonnobad", meaning: "Thank you very much", note: "Used across West Bengal and Bangladesh in polite speech.", lang: "Bengali", code: "bn", rtl: false },
    { phrase: "一期一会", reading: "Ichigo ichie", meaning: "One time, one meeting", note: "A Japanese reminder to treasure every unique encounter.", lang: "Japanese", code: "ja", rtl: false },
    { phrase: "Poco a poco", reading: "Po-ko ah po-ko", meaning: "Little by little", note: "A Spanish phrase celebrating steady daily progress.", lang: "Spanish", code: "es", rtl: false },
    { phrase: "آپ کیسے ہیں؟", reading: "Aap kaise hain?", meaning: "How are you?", note: "Polite Urdu greeting using the respectful form 'Aap'.", lang: "Urdu", code: "ur", rtl: true },
    { phrase: "C'est la vie", reading: "Say lah vee", meaning: "That is life", note: "A calm French phrase for accepting unexpected turns.", lang: "French", code: "fr", rtl: false },
  ];

  const ESSENTIAL_FLASHCARDS = [
    { front: "شُكْراً جَزِيلاً", phonetic: "Shukran jazeelan", back: "Thank you very much", note: "Polite everyday expression", lang: "Arabic", code: "ar", rtl: true },
    { front: "আপনি কেমন আছেন?", phonetic: "Apni kemon achen?", back: "How are you?", note: "Respectful Bengali greeting", lang: "Bengali", code: "bn", rtl: false },
    { front: "すみません", phonetic: "Sumimasen", back: "Excuse me / Sorry", note: "Essential polite Japanese phrase", lang: "Japanese", code: "ja", rtl: false },
    { front: "Je voudrais un café", phonetic: "Zhuh voo-dray uhn ka-fay", back: "I would like a coffee", note: "Polite ordering in French", lang: "French", code: "fr", rtl: false },
    { front: "مہر بانی فرما کر", phonetic: "Meherbani farma kar", back: "Kindly / Please", note: "Courteous Urdu request", lang: "Urdu", code: "ur", rtl: true },
    { front: "Vielen Dank", phonetic: "Fee-len dahnk", back: "Many thanks", note: "Warm German expression of gratitude", lang: "German", code: "de", rtl: false },
  ];

  const QUIZ_QUESTIONS = [
    { meta: "Spanish → English", q: "¿Dónde está la estación?", options: ["Where is the station?", "When does the train leave?", "How much is a ticket?", "Is this seat taken?"], ans: 0 },
    { meta: "Arabic → English", q: "أهلاً وسهلاً", options: ["Good night", "Welcome", "See you tomorrow", "Excuse me"], ans: 1 },
    { meta: "French → English", q: "À bientôt", options: ["Good evening", "Nice to meet you", "See you soon", "No problem"], ans: 2 },
    { meta: "Japanese → English", q: "ありがとうございます", options: ["Good morning", "Please wait", "I understand", "Thank you very much"], ans: 3 },
    { meta: "Bengali → English", q: "শুভ রাত্রি", options: ["Good night", "Good morning", "Welcome home", "Happy journey"], ans: 0 },
  ];

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function toast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("show"), 2200);
  }

  function getLang(code) {
    return state.languages.find((l) => l.code === code);
  }

  function getLangLabel(code) {
    if (code === "auto") return "Auto Detect";
    const l = getLang(code);
    return l ? `${l.name} · ${l.native}` : code.toUpperCase();
  }

  // ===========================================================================
  // SMOOTH CURSOR-FOLLOWING EDGE LIGHT (LERPED 60FPS, RESPECTS REDUCED MOTION)
  // ===========================================================================
  function initEdgeGlow() {
    const targets = document.querySelectorAll(".dark-pane, .quiet-card, .nav-bar");

    targets.forEach((el) => {
      el.classList.add("edge-glow");
      let targetX = 0;
      let targetY = 0;
      let currX = 0;
      let currY = 0;
      let active = false;
      let raf = null;

      const animate = () => {
        currX += (targetX - currX) * 0.18;
        currY += (targetY - currY) * 0.18;
        el.style.setProperty("--gx", `${currX}px`);
        el.style.setProperty("--gy", `${currY}px`);

        if (active || Math.abs(targetX - currX) > 0.4 || Math.abs(targetY - currY) > 0.4) {
          raf = requestAnimationFrame(animate);
        } else {
          raf = null;
        }
      };

      const onMove = (e) => {
        if (state.reducedMotion) return;
        const rect = el.getBoundingClientRect();
        targetX = e.clientX - rect.left;
        targetY = e.clientY - rect.top;
        if (!active) {
          currX = targetX;
          currY = targetY;
          active = true;
          el.style.setProperty("--glow-on", "1");
        }
        if (!raf) raf = requestAnimationFrame(animate);
      };

      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerdown", onMove);
      el.addEventListener("pointerleave", () => {
        active = false;
        el.style.setProperty("--glow-on", "0");
      });
    });
  }

  // ===========================================================================
  // BLANK-SPACE CURSOR AURA & FLOATING SCROLL ICON
  // ===========================================================================
  function initBlankSpaceGlow() {
    const spot = $("cursorAuraSpot");
    if (!spot) return;

    let tx = window.innerWidth / 2;
    let ty = window.innerHeight / 2;
    let cx = tx;
    let cy = ty;
    let active = false;
    let raf = null;

    const loop = () => {
      cx += (tx - cx) * 0.12;
      cy += (ty - cy) * 0.12;
      spot.style.transform = `translate3d(${cx - 280}px, ${cy - 280}px, 0)`;

      if (active || Math.abs(tx - cx) > 0.5 || Math.abs(ty - cy) > 0.5) {
        raf = requestAnimationFrame(loop);
      } else {
        raf = null;
      }
    };

    const handlePointer = (e) => {
      if (state.reducedMotion) return;
      tx = e.clientX;
      ty = e.clientY;
      if (!active) {
        cx = tx;
        cy = ty;
        active = true;
        spot.classList.add("visible");
      }
      if (!raf) raf = requestAnimationFrame(loop);
    };

    window.addEventListener("pointermove", handlePointer, { passive: true });
    window.addEventListener("pointerdown", handlePointer, { passive: true });
    document.addEventListener("mouseleave", () => {
      active = false;
      spot.classList.remove("visible");
    });
  }

  function initFloatingIconMotion() {
    const navMark = document.querySelector(".brand-mark");
    const floatBtn = $("floatingBrandBtn");
    if (!floatBtn) return;

    let lastY = window.scrollY;
    let settleTimer = null;

    if (navMark) {
      navMark.addEventListener(
        "animationend",
        () => {
          navMark.style.animation = "none";
        },
        { once: true }
      );
    }

    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - lastY;
      lastY = y;

      const shouldShow = y > 90;
      floatBtn.classList.toggle("show", shouldShow);

      if (state.reducedMotion) return;

      const navOffset = Math.max(-6, Math.min(6, -delta * 0.25));
      const btnOffset = Math.max(-12, Math.min(12, -delta * 0.45));

      if (navMark && navMark.style.animation === "none") {
        navMark.style.transform = `translate3d(0, ${navOffset}px, 0) scale(1.04)`;
      }
      floatBtn.style.setProperty("--scroll-float", `${btnOffset}px`);

      clearTimeout(settleTimer);
      settleTimer = setTimeout(() => {
        if (navMark && navMark.style.animation === "none") {
          navMark.style.transform = "translate3d(0, 0, 0) scale(1)";
        }
        floatBtn.style.setProperty("--scroll-float", "0px");
      }, 140);
    };

    window.addEventListener("scroll", onScroll, { passive: true });

    floatBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: state.reducedMotion ? "auto" : "smooth" });
    });
  }

  // ===========================================================================
  // SPRING PILL SLIDERS & REVEAL MOTION
  // ===========================================================================
  function movePill(groupEl, targetItem) {
    if (!groupEl || !targetItem) return;
    const slider = groupEl.querySelector(".pill-slider");
    if (!slider) return;
    const tx = targetItem.offsetLeft - 3;
    const w = targetItem.offsetWidth;
    if (!w) return;
    slider.style.width = `${w}px`;
    slider.style.transform = `translate3d(${tx}px, 0, 0)`;
  }

  function initAllPillGroups() {
    const alignAll = () => {
      document.querySelectorAll(".pill-group").forEach((group) => {
        const active = group.querySelector(".pill-item.active");
        if (active) movePill(group, active);
      });
    };
    requestAnimationFrame(alignAll);
    window.addEventListener("resize", alignAll);
  }

  function initScrollTracking() {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add("visible")),
      { threshold: 0.08 }
    );
    document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

    const navGroup = $("navPillGroup");
    const sections = ["translator", "features", "languages", "practice", "faq"];
    const secIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const link = navGroup.querySelector(`[data-section="${entry.target.id}"]`);
            if (link) {
              navGroup.querySelectorAll(".pill-item").forEach((a) => a.classList.remove("active"));
              link.classList.add("active");
              movePill(navGroup, link);
            }
            document.querySelectorAll(".dock-item[data-dock]").forEach((d) => {
              d.classList.toggle("active", d.dataset.dock === entry.target.id);
            });
          }
        });
      },
      { rootMargin: "-35% 0px -55% 0px" }
    );
    sections.forEach((id) => $(id) && secIO.observe($(id)));
  }

  // ===========================================================================
  // REAL WEB AUDIO TEAL WAVEFORM
  // ===========================================================================
  class AcousticWaveform {
    constructor(canvas, wrap) {
      this.canvas = canvas;
      this.wrap = wrap;
      this.ctx = canvas.getContext("2d");
      this.running = false;
      this.phase = 0;
      this.raf = null;
      this.analyser = null;
      this.freqData = null;
    }

    start(analyser = null) {
      this.analyser = analyser;
      this.freqData = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;
      this.wrap.classList.remove("hidden");
      if (this.running) return;
      this.running = true;

      const draw = () => {
        if (!this.running) return;
        const { width: w, height: h } = this.canvas;
        const ctx = this.ctx;
        ctx.clearRect(0, 0, w, h);
        this.phase += state.reducedMotion ? 0.02 : 0.085;

        let energy = 0.55;
        if (this.analyser && this.freqData) {
          this.analyser.getByteFrequencyData(this.freqData);
          let sum = 0;
          const bins = Math.min(32, this.freqData.length);
          for (let i = 0; i < bins; i++) sum += this.freqData[i];
          energy = 0.24 + Math.min(1.25, (sum / (bins * 255)) * 2.3);
        }

        const layers = [
          { amp: 12 * energy, freq: 0.024, speed: 1.0, color: "rgba(20, 184, 166, 0.92)" },
          { amp: 8 * energy, freq: 0.034, speed: 1.35, color: "rgba(20, 184, 166, 0.42)" },
        ];

        layers.forEach((l) => {
          ctx.beginPath();
          ctx.lineWidth = 2;
          ctx.strokeStyle = l.color;
          for (let x = 0; x <= w; x += 3) {
            const env = Math.sin((x / w) * Math.PI);
            const y = h / 2 + Math.sin(x * l.freq + this.phase * l.speed) * l.amp * env;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        });
        this.raf = requestAnimationFrame(draw);
      };
      draw();
    }

    stop() {
      this.running = false;
      this.analyser = null;
      if (this.raf) cancelAnimationFrame(this.raf);
      this.wrap.classList.add("hidden");
    }
  }

  const inputWave = new AcousticWaveform($("inputWaveCanvas"), $("inputWaveWrap"));
  const outputWave = new AcousticWaveform($("outputWaveCanvas"), $("outputWaveWrap"));

  function ensureOutputAnalyser() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!state.audioCtx) state.audioCtx = new AudioCtx();
      if (!state.audioSourceBound) {
        const src = state.audioCtx.createMediaElementSource(state.audio);
        const analyser = state.audioCtx.createAnalyser();
        analyser.fftSize = 128;
        src.connect(analyser);
        analyser.connect(state.audioCtx.destination);
        state.audioAnalyser = analyser;
        state.audioSourceBound = true;
      }
      if (state.audioCtx.state === "suspended") state.audioCtx.resume();
      return state.audioAnalyser;
    } catch {
      return null;
    }
  }

  // ===========================================================================
  // THEME & REDUCED MOTION
  // ===========================================================================
  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    $("sunIcon").classList.toggle("hidden", theme === "light");
    $("moonIcon").classList.toggle("hidden", theme === "dark");
  }

  function toggleTheme() {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next);
    localStorage.setItem("verba_theme_v2", next);
  }

  function toggleReducedMotion() {
    state.reducedMotion = !state.reducedMotion;
    document.body.classList.toggle("reduced-motion", state.reducedMotion);
    $("motionToggle").setAttribute("aria-pressed", String(state.reducedMotion));
    $("motionToggle").classList.toggle("active", state.reducedMotion);
    toast(state.reducedMotion ? "Reduced motion on" : "Smooth motion on");
  }

  function initThemeAndMotion() {
    applyTheme(localStorage.getItem("verba_theme_v2") || "light");
    $("themeToggle").addEventListener("click", toggleTheme);

    if (state.reducedMotion) document.body.classList.add("reduced-motion");
    $("motionToggle").setAttribute("aria-pressed", String(state.reducedMotion));
    $("motionToggle").classList.toggle("active", state.reducedMotion);
    $("motionToggle").addEventListener("click", toggleReducedMotion);
  }

  // ===========================================================================
  // LIBRARY DRAWER (SAVED & HISTORY)
  // ===========================================================================
  function openDrawer(tab = "saved") {
    $("drawerBackdrop").classList.remove("hidden");
    $("memoryDrawer").classList.add("open");
    $("memoryDrawer").setAttribute("aria-hidden", "false");
    switchDrawerTab(tab);
  }

  function closeDrawer() {
    $("drawerBackdrop").classList.add("hidden");
    $("memoryDrawer").classList.remove("open");
    $("memoryDrawer").setAttribute("aria-hidden", "true");
  }

  function switchDrawerTab(tab) {
    const group = $("drawerTabGroup");
    group.querySelectorAll(".pill-item").forEach((btn) => {
      const match = btn.dataset.drawerTab === tab;
      btn.classList.toggle("active", match);
      if (match) requestAnimationFrame(() => movePill(group, btn));
    });
    $("drawerSavedPane").classList.toggle("active", tab === "saved");
    $("drawerHistoryPane").classList.toggle("active", tab === "history");
  }

  function initDrawer() {
    $("drawerOpenBtn").addEventListener("click", () => openDrawer("saved"));
    $("mobileDrawerBtn").addEventListener("click", () => openDrawer("saved"));
    $("openLibraryInlineBtn").addEventListener("click", () => openDrawer("history"));
    $("drawerCloseBtn").addEventListener("click", closeDrawer);
    $("drawerBackdrop").addEventListener("click", closeDrawer);

    $("drawerTabGroup").querySelectorAll(".pill-item").forEach((btn) => {
      btn.addEventListener("click", () => switchDrawerTab(btn.dataset.drawerTab));
    });
  }

  // ===========================================================================
  // COMMAND BAR (CTRL + K) & SHORTCUTS
  // ===========================================================================
  function buildCommands() {
    const base = [
      { label: "Switch to Text mode", cat: "Mode", run: () => switchMode("text") },
      { label: "Switch to Photo mode", cat: "Mode", run: () => switchMode("photo") },
      { label: "Switch to Document mode", cat: "Mode", run: () => switchMode("document") },
      { label: "Switch to Conversation mode", cat: "Mode", run: () => switchMode("conversation") },
      { label: "Swap source and target languages", cat: "Action", run: () => $("swapBtn").click() },
      { label: "Check meaning (back-translation)", cat: "Action", run: () => runBackTranslation() },
      { label: "Open Saved Phrases & History", cat: "Library", run: () => openDrawer("saved") },
      { label: "Switch light / dark theme", cat: "Display", run: () => toggleTheme() },
      { label: "Toggle reduced motion", cat: "Display", run: () => toggleReducedMotion() },
    ];
    const langs = state.languages.map((l) => ({
      label: `Translate to ${l.name} (${l.native})`,
      cat: "Language",
      run: () => {
        switchMode("text");
        state.target = l.code;
        $("targetLabel").textContent = getLangLabel(l.code);
        if ($("sourceInput").value.trim()) runTranslation();
        toast(`Target set to ${l.name}`);
      },
    }));
    return [...base, ...langs];
  }

  function openCmdPalette() {
    $("cmdBackdrop").classList.remove("hidden");
    $("cmdModal").classList.remove("hidden");
    $("cmdInput").value = "";
    state.cmdSelectedIdx = 0;
    renderCmdList("");
    $("cmdInput").focus();
  }

  function closeCmdPalette() {
    $("cmdBackdrop").classList.add("hidden");
    $("cmdModal").classList.add("hidden");
  }

  function renderCmdList(query) {
    const q = query.trim().toLowerCase();
    state.cmdFiltered = buildCommands()
      .filter((c) => !q || c.label.toLowerCase().includes(q) || c.cat.toLowerCase().includes(q))
      .slice(0, 12);
    if (state.cmdSelectedIdx >= state.cmdFiltered.length) state.cmdSelectedIdx = 0;

    $("cmdList").innerHTML = state.cmdFiltered
      .map(
        (c, i) => `
        <button type="button" class="cmd-item ${i === state.cmdSelectedIdx ? "selected" : ""}" data-cmd-idx="${i}">
          <span>${escapeHtml(c.label)}</span>
          <span class="cmd-cat">${escapeHtml(c.cat)}</span>
        </button>`
      )
      .join("");

    $("cmdList").querySelectorAll(".cmd-item").forEach((el) => {
      el.addEventListener("click", () => {
        const cmd = state.cmdFiltered[Number(el.dataset.cmdIdx)];
        closeCmdPalette();
        if (cmd) cmd.run();
      });
    });
  }

  function initCommandPalette() {
    $("cmdOpenBtn").addEventListener("click", openCmdPalette);
    $("mobileCmdBtn").addEventListener("click", openCmdPalette);
    $("cmdBackdrop").addEventListener("click", closeCmdPalette);

    $("cmdInput").addEventListener("input", () => {
      state.cmdSelectedIdx = 0;
      renderCmdList($("cmdInput").value);
    });

    $("cmdInput").addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        state.cmdSelectedIdx = (state.cmdSelectedIdx + 1) % Math.max(1, state.cmdFiltered.length);
        renderCmdList($("cmdInput").value);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        state.cmdSelectedIdx = (state.cmdSelectedIdx - 1 + state.cmdFiltered.length) % Math.max(1, state.cmdFiltered.length);
        renderCmdList($("cmdInput").value);
      } else if (e.key === "Enter" && state.cmdFiltered[state.cmdSelectedIdx]) {
        e.preventDefault();
        const cmd = state.cmdFiltered[state.cmdSelectedIdx];
        closeCmdPalette();
        cmd.run();
      }
    });

    document.addEventListener("keydown", (e) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        $("cmdModal").classList.contains("hidden") ? openCmdPalette() : closeCmdPalette();
      } else if (mod && e.shiftKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        $("swapBtn").click();
      } else if (mod && e.key.toLowerCase() === "l") {
        if (state.lastResult) {
          e.preventDefault();
          playTTS(state.lastResult.translated_text, state.target, true);
        }
      } else if (mod && e.key === "Enter" && document.activeElement === $("sourceInput")) {
        e.preventDefault();
        clearTimeout(state.debounceTimer);
        runTranslation();
      } else if (e.key === "Escape") {
        closeCmdPalette();
        closeDrawer();
        $("sourceDropdown").classList.add("hidden");
        $("targetDropdown").classList.add("hidden");
        $("wordPopover").classList.add("hidden");
      }
    });
  }

  // ===========================================================================
  // LANGUAGES & SEARCHABLE PICKERS
  // ===========================================================================
  async function loadLanguages() {
    const res = await fetch("/api/languages");
    const data = await res.json();
    state.languages = data.languages;

    setupPicker("source", true);
    setupPicker("target", false);

    const opts = state.languages
      .map((l) => `<option value="${l.code}">${l.name} (${l.native})</option>`)
      .join("");
    ["photoTargetSelect", "docTargetSelect", "convLangA", "convLangB"].forEach((id) => {
      $(id).innerHTML = opts;
    });
    $("photoTargetSelect").value = "en";
    $("docTargetSelect").value = "bn";
    $("convLangA").value = "en";
    $("convLangB").value = "ar";

    renderLanguageDirectory();
  }

  function setupPicker(side, allowAuto) {
    const trigger = $(`${side}Trigger`);
    const dropdown = $(`${side}Dropdown`);
    const search = $(`${side}Search`);
    const list = $(`${side}List`);

    const renderList = (query = "") => {
      const q = query.trim().toLowerCase();
      const items = [];
      if (allowAuto && ("auto detect".includes(q) || !q)) {
        items.push({ code: "auto", name: "Auto Detect", native: "Auto" });
      }
      state.languages.forEach((l) => {
        if (!q || l.name.toLowerCase().includes(q) || l.native.toLowerCase().includes(q) || l.code.toLowerCase().includes(q)) {
          items.push(l);
        }
      });

      list.innerHTML = items
        .map(
          (l) => `
          <button type="button" class="lang-option ${state[side] === l.code ? "selected" : ""}" data-code="${l.code}">
            <span>${escapeHtml(l.name)}</span>
            <span class="lang-option-native">${escapeHtml(l.native)}</span>
          </button>`
        )
        .join("");

      list.querySelectorAll(".lang-option").forEach((btn) => {
        btn.addEventListener("click", () => {
          state[side] = btn.dataset.code;
          $(`${side}Label`).textContent = getLangLabel(state[side]);
          dropdown.classList.add("hidden");
          trigger.setAttribute("aria-expanded", "false");
          if ($("sourceInput").value.trim()) runTranslation();
        });
      });
    };

    renderList();

    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const other = side === "source" ? "target" : "source";
      $(`${other}Dropdown`).classList.add("hidden");
      const open = dropdown.classList.toggle("hidden") === false;
      trigger.setAttribute("aria-expanded", String(open));
      if (open) {
        search.value = "";
        renderList();
        search.focus();
      }
    });

    search.addEventListener("input", () => renderList(search.value));
    dropdown.addEventListener("click", (e) => e.stopPropagation());
  }

  document.addEventListener("click", () => {
    $("sourceDropdown").classList.add("hidden");
    $("targetDropdown").classList.add("hidden");
    $("wordPopover").classList.add("hidden");
  });

  function renderLanguageDirectory(filterText = "", region = "All") {
    const q = filterText.trim().toLowerCase();
    const filtered = state.languages.filter((l) => {
      const regMatch = region === "All" || l.region === region;
      const textMatch = !q || l.name.toLowerCase().includes(q) || l.native.toLowerCase().includes(q) || l.code.toLowerCase().includes(q);
      return regMatch && textMatch;
    });

    $("languageDirectoryGrid").innerHTML = filtered
      .map(
        (l) => `
        <button type="button" class="dir-lang-card" data-dir-code="${l.code}">
          <span class="dir-lang-native" dir="${l.rtl ? "rtl" : "ltr"}">${escapeHtml(l.native)}</span>
          <span class="dir-lang-en"><span>${escapeHtml(l.name)}</span><span>${l.rtl ? "RTL" : l.code.toUpperCase()}</span></span>
        </button>`
      )
      .join("");

    $("languageDirectoryGrid").querySelectorAll(".dir-lang-card").forEach((card) => {
      card.addEventListener("click", () => {
        state.target = card.dataset.dirCode;
        $("targetLabel").textContent = getLangLabel(state.target);
        switchMode("text");
        $("translator").scrollIntoView({ behavior: "smooth" });
        if ($("sourceInput").value.trim()) runTranslation();
        toast(`Target set to ${getLang(state.target)?.name}`);
      });
    });
  }

  // ===========================================================================
  // CORE TRANSLATION + TRAVELING DOT + TAP-A-WORD + VERIFY MEANING
  // ===========================================================================
  async function runTranslation(saveHistory = true) {
    const text = $("sourceInput").value.trim();
    if (!text) return resetOutput();

    if (state.controller) state.controller.abort();
    state.controller = new AbortController();

    const out = $("targetOutput");
    out.classList.add("blur-in");
    $("verifyBox").classList.add("hidden");
    $("langJourneyBar").classList.add("translating");

    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          source: state.source,
          target: state.target,
          tone: state.tone,
          engine: "auto",
        }),
        signal: state.controller.signal,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Translation failed");

      state.lastResult = { ...data, source_text: text };
      renderTranslation(data);

      if (saveHistory) {
        pushHistory({
          source_text: text,
          translated_text: data.translated_text,
          source_code: data.detected_code || state.source,
          source_name: data.detected_name,
          target_code: state.target,
          target_name: data.target_name,
        });
      }
    } catch (err) {
      if (err.name === "AbortError") return;
      out.classList.remove("placeholder", "blur-in");
      out.dir = "ltr";
      out.textContent = `Unable to translate: ${err.message}`;
    } finally {
      $("langJourneyBar").classList.remove("translating");
    }
  }

  function renderTranslation(data) {
    const out = $("targetOutput");
    out.classList.remove("placeholder");
    out.dir = data.is_rtl ? "rtl" : "ltr";

    const tokens = data.translated_text.split(/(\s+)/);
    out.innerHTML = tokens
      .map((tok) => (!tok.trim() ? escapeHtml(tok) : `<span class="t-word" tabindex="0" data-word="${escapeHtml(tok)}">${escapeHtml(tok)}</span>`))
      .join("");

    requestAnimationFrame(() => out.classList.remove("blur-in"));

    out.querySelectorAll(".t-word").forEach((span) => {
      const openWord = (e) => {
        e.stopPropagation();
        showWordMeaning(span.dataset.word, span);
      };
      span.addEventListener("click", openWord);
      span.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && openWord(e));
    });

    if (data.transliteration && data.transliteration.toLowerCase() !== data.translated_text.toLowerCase()) {
      $("pronunciationGuide").textContent = data.transliteration;
      $("pronunciationGuide").classList.remove("hidden");
    } else {
      $("pronunciationGuide").classList.add("hidden");
    }

    if (data.alternatives && data.alternatives.length) {
      $("alternativesRow").innerHTML = data.alternatives
        .map((alt) => `<button type="button" class="alt-chip" data-alt="${escapeHtml(alt)}">${escapeHtml(alt)}</button>`)
        .join("");
      $("alternativesRow").classList.remove("hidden");
      $("alternativesRow").querySelectorAll(".alt-chip").forEach((chip) => {
        chip.addEventListener("click", () => {
          state.lastResult.translated_text = chip.dataset.alt;
          renderTranslation({ ...state.lastResult, translated_text: chip.dataset.alt });
          toast("Applied alternative wording");
        });
      });
    } else {
      $("alternativesRow").classList.add("hidden");
    }

    $("detectedBadge").textContent =
      state.source === "auto" ? `Detected: ${data.detected_name}` : getLang(state.source)?.name || state.source;
    $("engineBadge").textContent = `${data.engine}${data.tone !== "standard" ? ` · ${data.tone}` : ""}`;
    $("latencyBadge").textContent = `${data.latency_ms} ms`;
    $("verifyMeaningBtn").classList.remove("hidden");
    updateStarIcon();
  }

  async function runBackTranslation() {
    if (!state.lastResult?.translated_text) return toast("Translate something first");
    const box = $("verifyBox");
    box.classList.remove("hidden");
    $("verifyMeta").textContent = "Checking meaning…";
    $("verifyText").textContent = "";

    const backTarget = state.source === "auto" ? state.lastResult.detected_code || "en" : state.source;
    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: state.lastResult.translated_text,
          source: state.target,
          target: backTarget,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Check unavailable");
      $("verifyMeta").textContent = `Back to ${data.target_name} · ${data.latency_ms} ms`;
      $("verifyText").textContent = data.translated_text;
      $("verifyText").dir = data.is_rtl ? "rtl" : "ltr";
    } catch (err) {
      $("verifyMeta").textContent = "Check failed";
      $("verifyText").textContent = err.message;
    }
  }

  function resetOutput() {
    state.lastResult = null;
    const out = $("targetOutput");
    out.className = "translation-text placeholder";
    out.dir = "ltr";
    out.textContent = "Translation appears here";
    $("pronunciationGuide").classList.add("hidden");
    $("alternativesRow").classList.add("hidden");
    $("verifyBox").classList.add("hidden");
    $("verifyMeaningBtn").classList.add("hidden");
    $("detectedBadge").textContent = "Auto-detect";
    $("engineBadge").textContent = "Tap any word";
    $("latencyBadge").textContent = "";
    $("savePhraseBtn").classList.remove("active");
  }

  async function showWordMeaning(word, anchorEl) {
    const pop = $("wordPopover");
    const rect = anchorEl.getBoundingClientRect();
    const popW = Math.min(300, window.innerWidth - 24);
    const top = Math.min(window.innerHeight - 200, Math.max(16, rect.bottom + 8));
    const left = Math.min(window.innerWidth - popW - 12, Math.max(12, rect.left));
    pop.style.top = `${top}px`;
    pop.style.left = `${left}px`;
    pop.classList.remove("hidden");

    $("popWord").textContent = word;
    $("popPron").textContent = "Looking up…";
    $("popMeaning").textContent = "";
    $("popDict").innerHTML = "";

    const backTarget = state.source === "auto" ? state.lastResult?.detected_code || "en" : state.source;
    try {
      const res = await fetch("/api/word", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word, source: state.target, target: backTarget }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Lookup unavailable");

      state.popWordData = data;
      $("popWord").textContent = data.word;
      $("popPron").textContent = data.pronunciation || getLang(state.target)?.name || "";
      $("popMeaning").textContent = data.meaning;

      if (data.dictionary && data.dictionary.length) {
        $("popDict").innerHTML = data.dictionary
          .map((g) => `<div><strong>${escapeHtml(g.pos)}:</strong> ${g.terms.map((t) => escapeHtml(t.word)).join(", ")}</div>`)
          .join("");
      } else if (data.alternatives && data.alternatives.length) {
        $("popDict").textContent = `Also: ${data.alternatives.join(", ")}`;
      }
    } catch (err) {
      $("popPron").textContent = "";
      $("popMeaning").textContent = err.message;
    }
  }

  $("wordPopover").addEventListener("click", (e) => e.stopPropagation());
  $("popCloseBtn").addEventListener("click", () => $("wordPopover").classList.add("hidden"));
  $("popListenBtn").addEventListener("click", () => {
    if (state.popWordData) playTTS(state.popWordData.word, state.popWordData.source_code, false);
  });

  // ===========================================================================
  // VOICE & TTS PLAYBACK
  // ===========================================================================
  async function playTTS(text, langCode, showWave = true) {
    if (!text || !text.trim()) return;
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, lang: langCode, slow: state.slowTTS }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Audio unavailable");
      }
      const blob = await res.blob();
      if (state.audioUrl) URL.revokeObjectURL(state.audioUrl);
      state.audioUrl = URL.createObjectURL(blob);
      state.audio.src = state.audioUrl;

      const analyser = showWave ? ensureOutputAnalyser() : null;
      if (showWave) outputWave.start(analyser);
      state.audio.onended = () => outputWave.stop();
      state.audio.onerror = () => outputWave.stop();
      await state.audio.play();
    } catch (err) {
      outputWave.stop();
      toast(err.message);
    }
  }

  async function startSpeechInput(langCode, onTranscript, btnEl, useWave = false) {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return toast("Voice input requires Chrome or Edge");

    let micStream = null;
    let micCtx = null;
    const cleanupMic = () => {
      if (micStream) micStream.getTracks().forEach((t) => t.stop());
      if (micCtx) micCtx.close().catch(() => {});
      btnEl.classList.remove("recording");
      if (useWave) inputWave.stop();
    };

    if (useWave && navigator.mediaDevices?.getUserMedia) {
      try {
        micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        micCtx = new AudioCtx();
        const src = micCtx.createMediaStreamSource(micStream);
        const analyser = micCtx.createAnalyser();
        analyser.fftSize = 128;
        src.connect(analyser);
        inputWave.start(analyser);
      } catch {
        inputWave.start(null);
      }
    }

    const rec = new SpeechRec();
    rec.lang = langCode === "auto" ? "en-US" : langCode;
    rec.interimResults = false;
    btnEl.classList.add("recording");

    rec.onresult = (e) => onTranscript(e.results[0][0].transcript);
    rec.onend = cleanupMic;
    rec.onerror = () => {
      cleanupMic();
      toast("Microphone unavailable");
    };
    rec.start();
  }

  // ===========================================================================
  // HISTORY (JOURNEY LINES IN RIGHT PANEL + DRAWER) & SAVED PHRASES
  // ===========================================================================
  function pushHistory(item) {
    if (state.history[0]?.source_text === item.source_text && state.history[0]?.target_code === item.target_code) return;
    state.history.unshift(item);
    state.history = state.history.slice(0, 15);
    localStorage.setItem("verba_liq_history", JSON.stringify(state.history));
    renderMemoryLists();
  }

  function isSaved() {
    if (!state.lastResult) return false;
    return state.saved.some(
      (s) => s.source_text === state.lastResult.source_text && s.target_code === state.target
    );
  }

  function updateStarIcon() {
    $("savePhraseBtn").classList.toggle("active", isSaved());
  }

  function toggleSaveCurrent(customItem = null) {
    const item =
      customItem ||
      (state.lastResult && {
        source_text: state.lastResult.source_text,
        translated_text: state.lastResult.translated_text,
        source_code: state.lastResult.detected_code || state.source,
        source_name: state.lastResult.detected_name,
        target_code: state.target,
        target_name: state.lastResult.target_name,
        phonetic: state.lastResult.transliteration || "",
      });
    if (!item) return toast("Translate something first to save it");

    const idx = state.saved.findIndex(
      (s) => s.source_text === item.source_text && s.target_code === item.target_code
    );
    if (idx >= 0) {
      state.saved.splice(idx, 1);
      toast("Removed from saved phrases");
    } else {
      state.saved.unshift(item);
      toast("Saved to library & flashcards");
    }
    localStorage.setItem("verba_liq_saved", JSON.stringify(state.saved));
    updateStarIcon();
    renderMemoryLists();
    if ($("deckSelect").value === "saved") renderFlashcard();
  }

  function recallItem(it) {
    switchMode("text");
    $("sourceInput").value = it.source_text;
    $("charCount").textContent = `${it.source_text.length.toLocaleString()} / 5,000`;
    $("clearBtn").classList.remove("hidden");
    state.target = it.target_code;
    $("targetLabel").textContent = getLangLabel(state.target);
    closeDrawer();
    runTranslation(false);
  }

  function renderMemoryLists() {
    const savedTotal = state.saved.length;
    $("savedCount").textContent = String(savedTotal);
    $("drawerBadge").textContent = String(savedTotal);
    $("drawerBadge").classList.toggle("hidden", savedTotal === 0);

    const jList = $("journeyHistoryList");
    if (!state.history.length) {
      jList.innerHTML = `<div class="journey-empty">Your recent language journeys appear here.</div>`;
    } else {
      jList.innerHTML = state.history
        .slice(0, 4)
        .map((it, idx) => {
          const srcCode = (it.source_code || "auto").split("-")[0].toUpperCase();
          const tgtCode = (it.target_code || "en").split("-")[0].toUpperCase();
          return `
            <button type="button" class="journey-item" data-j-idx="${idx}">
              <div class="journey-route">
                <span class="journey-code">${escapeHtml(srcCode)}</span>
                <span class="journey-line" aria-hidden="true"></span>
                <span class="journey-code dest">${escapeHtml(tgtCode)}</span>
              </div>
              <div class="journey-src">${escapeHtml(it.source_text)}</div>
              <div class="journey-tgt">${escapeHtml(it.translated_text)}</div>
            </button>`;
        })
        .join("");

      jList.querySelectorAll(".journey-item").forEach((btn) => {
        btn.addEventListener("click", () => recallItem(state.history[Number(btn.dataset.jIdx)]));
      });
    }

    const drawDrawerList = (el, items, emptyMsg) => {
      if (!items.length) {
        el.className = "drawer-list empty";
        el.textContent = emptyMsg;
        return;
      }
      el.className = "drawer-list";
      el.innerHTML = items
        .map(
          (it, idx) => `
          <button type="button" class="drawer-item" data-idx="${idx}">
            <div class="drawer-item-meta">${escapeHtml(it.source_name || "Auto")} → ${escapeHtml(it.target_name)}</div>
            <div class="drawer-item-src">${escapeHtml(it.source_text)}</div>
            <div class="drawer-item-tgt">${escapeHtml(it.translated_text)}</div>
          </button>`
        )
        .join("");

      el.querySelectorAll(".drawer-item").forEach((row) => {
        row.addEventListener("click", () => recallItem(items[Number(row.dataset.idx)]));
      });
    };

    drawDrawerList($("historyList"), state.history, "Your recent translations will appear here.");
    drawDrawerList($("savedList"), state.saved, "Star any translation to save it here.");
  }

  // ===========================================================================
  // MODES: PHOTO OCR, DOCUMENT & CONVERSATION
  // ===========================================================================
  function switchMode(mode) {
    const group = $("modePillGroup");
    group.querySelectorAll(".pill-item").forEach((b) => {
      const match = b.dataset.mode === mode;
      b.classList.toggle("active", match);
      b.setAttribute("aria-selected", String(match));
      if (match) movePill(group, b);
    });
    document.querySelectorAll(".mode-panel").forEach((p) => p.classList.remove("active"));
    $(`mode-${mode}`).classList.add("active");
    $("tonePillGroup").classList.toggle("hidden", mode !== "text");
  }

  function loadScriptOnce(src) {
    return new Promise((resolve, reject) => {
      if (window.Tesseract) return resolve();
      const s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = () => reject(new Error("Could not load OCR engine"));
      document.head.appendChild(s);
    });
  }

  function initPhotoMode() {
    const handleFile = (file) => {
      if (!file) return;
      state.photoFile = file;
      $("photoDropLabel").textContent = `${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
      $("photoPreviewImg").src = URL.createObjectURL(file);
      $("photoPreviewWrap").classList.remove("hidden");
      $("ocrProgressWrap").classList.add("hidden");
      $("ocrStatus").textContent = "Image ready. Tap Read & Translate.";
    };

    $("photoInput").addEventListener("change", (e) => handleFile(e.target.files[0]));
    $("photoDropZone").addEventListener("dragover", (e) => e.preventDefault());
    $("photoDropZone").addEventListener("drop", (e) => {
      e.preventDefault();
      handleFile(e.dataTransfer.files[0]);
    });

    $("runPhotoOcrBtn").addEventListener("click", async () => {
      if (!state.photoFile) return;
      const ocrLang = $("photoOcrLang").value;
      $("ocrProgressWrap").classList.remove("hidden");
      $("ocrProgressFill").style.width = "10%";
      $("ocrStatus").textContent = "Loading OCR engine…";

      try {
        await loadScriptOnce("https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js");
        const result = await window.Tesseract.recognize(state.photoFile, ocrLang, {
          logger: (m) => {
            if (m.status) {
              const pct = Math.round((m.progress || 0) * 100);
              $("ocrProgressFill").style.width = `${Math.max(10, pct)}%`;
              $("ocrStatus").textContent = `${m.status}… ${pct}%`;
            }
          },
        });
        const extracted = (result.data.text || "").trim();
        $("photoExtractedText").value = extracted;
        if (!extracted) {
          $("ocrStatus").textContent = "No readable text found. Check the selected script.";
          return;
        }
        $("ocrStatus").textContent = "Translating…";
        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: extracted, source: "auto", target: $("photoTargetSelect").value }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Translation failed");
        $("photoTranslatedBox").textContent = data.translated_text;
        $("photoTranslatedBox").dir = data.is_rtl ? "rtl" : "ltr";
        $("ocrProgressFill").style.width = "100%";
        $("ocrStatus").textContent = `Done · ${data.latency_ms} ms`;
      } catch (err) {
        $("ocrStatus").textContent = `Error: ${err.message}`;
      }
    });
  }

  function initDocumentMode() {
    const handleDoc = (file) => {
      if (!file) return;
      state.docFile = file;
      $("docDropLabel").textContent = `${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
    };
    $("docInput").addEventListener("change", (e) => handleDoc(e.target.files[0]));
    $("docDropZone").addEventListener("dragover", (e) => e.preventDefault());
    $("docDropZone").addEventListener("drop", (e) => {
      e.preventDefault();
      handleDoc(e.dataTransfer.files[0]);
    });

    $("translateDocBtn").addEventListener("click", async () => {
      if (!state.docFile) return toast("Choose a PDF, TXT, or Markdown file first");
      const status = $("docStatus");
      status.classList.remove("hidden");
      status.textContent = "Translating paragraphs…";
      $("docSegments").innerHTML = "";

      const form = new FormData();
      form.append("file", state.docFile);
      form.append("target", $("docTargetSelect").value);

      try {
        const res = await fetch("/api/document", { method: "POST", body: form });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Document error");
        state.docTranslatedText = data.full_translated;
        status.textContent = `${data.filename} · ${data.segments.length} paragraphs · ${data.latency_ms} ms`;
        $("downloadDocBtn").classList.remove("hidden");
        $("docSegments").innerHTML = data.segments
          .map(
            (s) => `
            <div class="bilingual-row">
              <div class="bilingual-src">${escapeHtml(s.source)}</div>
              <div dir="${s.is_rtl ? "rtl" : "ltr"}">${escapeHtml(s.translated)}</div>
            </div>`
          )
          .join("");
      } catch (err) {
        status.textContent = `Error: ${err.message}`;
      }
    });

    $("downloadDocBtn").addEventListener("click", () => {
      if (!state.docTranslatedText) return;
      const blob = new Blob([state.docTranslatedText], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `verba_${$("docTargetSelect").value}.txt`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }

  function initConversationMode() {
    const sendTurn = async (speaker) => {
      const input = $(speaker === "a" ? "convInputA" : "convInputB");
      const text = input.value.trim();
      if (!text) return;
      input.value = "";

      const src = $(speaker === "a" ? "convLangA" : "convLangB").value;
      const tgt = $(speaker === "a" ? "convLangB" : "convLangA").value;

      const thread = $("convThread");
      const empty = thread.querySelector(".conv-empty");
      if (empty) empty.remove();

      try {
        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, source: src, target: tgt }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Translation failed");

        const bubble = document.createElement("div");
        bubble.className = `conv-bubble ${speaker}`;
        bubble.innerHTML = `
          <div class="conv-bubble-orig">${escapeHtml(text)}</div>
          <div class="conv-bubble-trans" dir="${data.is_rtl ? "rtl" : "ltr"}">${escapeHtml(data.translated_text)}</div>`;
        thread.appendChild(bubble);
        thread.scrollTop = thread.scrollHeight;

        if ($("convAutoSpeak").checked) playTTS(data.translated_text, tgt, false);
      } catch (err) {
        toast(err.message);
      }
    };

    $("convSendA").addEventListener("click", () => sendTurn("a"));
    $("convSendB").addEventListener("click", () => sendTurn("b"));
    $("convInputA").addEventListener("keydown", (e) => e.key === "Enter" && sendTurn("a"));
    $("convInputB").addEventListener("keydown", (e) => e.key === "Enter" && sendTurn("b"));

    $("convMicA").addEventListener("click", () =>
      startSpeechInput($("convLangA").value, (t) => { $("convInputA").value = t; sendTurn("a"); }, $("convMicA"))
    );
    $("convMicB").addEventListener("click", () =>
      startSpeechInput($("convLangB").value, (t) => { $("convInputB").value = t; sendTurn("b"); }, $("convMicB"))
    );
  }

  // ===========================================================================
  // PHRASE OF THE DAY, FLASHCARDS & QUIZ
  // ===========================================================================
  function renderPOTD() {
    const p = DAILY_PHRASES[state.potdIdx];
    $("potdLangBadge").textContent = p.lang;
    $("potdPhrase").textContent = p.phrase;
    $("potdPhrase").dir = p.rtl ? "rtl" : "ltr";
    $("potdReading").textContent = p.reading;
    $("potdMeaning").textContent = p.meaning;
    $("potdNote").textContent = p.note;
  }

  function getActiveDeck() {
    if ($("deckSelect").value === "saved" && state.saved.length) {
      return state.saved.map((s) => ({
        front: s.translated_text,
        phonetic: s.phonetic || "",
        back: s.source_text,
        note: `${s.source_name || "Source"} → ${s.target_name}`,
        lang: s.target_name,
        code: s.target_code,
        rtl: getLang(s.target_code)?.rtl || false,
      }));
    }
    return ESSENTIAL_FLASHCARDS;
  }

  function renderFlashcard() {
    const deck = getActiveDeck();
    if (state.fcIdx >= deck.length) state.fcIdx = 0;
    const card = deck[state.fcIdx];
    $("flashcardInner").classList.remove("flipped");
    $("fcFrontLang").textContent = card.lang;
    $("fcFrontText").textContent = card.front;
    $("fcFrontText").dir = card.rtl ? "rtl" : "ltr";
    $("fcFrontPhonetic").textContent = card.phonetic;
    $("fcBackText").textContent = card.back;
    $("fcBackNote").textContent = card.note;
    $("fcCounter").textContent = `${state.fcIdx + 1} / ${deck.length}`;
  }

  function renderQuiz() {
    const q = QUIZ_QUESTIONS[state.quizIdx];
    $("quizLangMeta").textContent = q.meta;
    $("quizQuestionWord").textContent = q.q;
    $("quizFeedback").textContent = "";
    $("quizNextBtn").classList.add("hidden");
    $("quizScoreBadge").textContent = `Score ${state.quizScore} / ${state.quizAnswered}`;

    $("quizOptions").innerHTML = q.options
      .map((opt, idx) => `<button type="button" class="quiz-opt" data-opt="${idx}">${escapeHtml(opt)}</button>`)
      .join("");

    $("quizOptions").querySelectorAll(".quiz-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        const chosen = Number(btn.dataset.opt);
        const all = $("quizOptions").querySelectorAll(".quiz-opt");
        all.forEach((b) => (b.disabled = true));
        state.quizAnswered += 1;

        if (chosen === q.ans) {
          btn.classList.add("correct");
          state.quizScore += 1;
          $("quizFeedback").textContent = "Correct";
        } else {
          btn.classList.add("wrong");
          all[q.ans].classList.add("correct");
          $("quizFeedback").textContent = `Answer: ${q.options[q.ans]}`;
        }
        $("quizScoreBadge").textContent = `Score ${state.quizScore} / ${state.quizAnswered}`;
        $("quizNextBtn").classList.remove("hidden");
      });
    });
  }

  // ===========================================================================
  // EVENT WIRING
  // ===========================================================================
  function initEvents() {
    $("modePillGroup").querySelectorAll(".pill-item").forEach((btn) => {
      btn.addEventListener("click", () => switchMode(btn.dataset.mode));
    });

    $("tonePillGroup").querySelectorAll(".pill-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("tonePillGroup").querySelectorAll(".pill-item").forEach((b) => {
          b.classList.remove("active");
          b.setAttribute("aria-checked", "false");
        });
        btn.classList.add("active");
        btn.setAttribute("aria-checked", "true");
        movePill($("tonePillGroup"), btn);
        state.tone = btn.dataset.tone;
        if ($("sourceInput").value.trim()) runTranslation(false);
      });
    });

    $("sourceInput").addEventListener("input", () => {
      const val = $("sourceInput").value;
      $("charCount").textContent = `${val.length.toLocaleString()} / 5,000`;
      $("clearBtn").classList.toggle("hidden", !val.length);
      clearTimeout(state.debounceTimer);
      if (!val.trim()) return resetOutput();
      state.debounceTimer = setTimeout(() => runTranslation(), 550);
    });

    $("translateBtn").addEventListener("click", () => {
      clearTimeout(state.debounceTimer);
      runTranslation();
    });

    $("clearBtn").addEventListener("click", () => {
      $("sourceInput").value = "";
      $("charCount").textContent = "0 / 5,000";
      $("clearBtn").classList.add("hidden");
      resetOutput();
      $("sourceInput").focus();
    });

    $("swapBtn").addEventListener("click", () => {
      $("swapBtn").classList.toggle("swapped");
      const prevSrc = state.source === "auto" ? state.lastResult?.detected_code || "en" : state.source;
      const prevTgt = state.target;
      state.source = prevTgt;
      state.target = prevSrc;
      $("sourceLabel").textContent = getLangLabel(state.source);
      $("targetLabel").textContent = getLangLabel(state.target);
      if (state.lastResult?.translated_text) {
        $("sourceInput").value = state.lastResult.translated_text;
        $("charCount").textContent = `${$("sourceInput").value.length.toLocaleString()} / 5,000`;
        runTranslation();
      }
    });

    $("verifyMeaningBtn").addEventListener("click", runBackTranslation);
    $("verifyCloseBtn").addEventListener("click", () => $("verifyBox").classList.add("hidden"));

    $("micBtn").addEventListener("click", () => {
      startSpeechInput(
        state.source,
        (transcript) => {
          $("sourceInput").value = $("sourceInput").value ? `${$("sourceInput").value} ${transcript}` : transcript;
          $("charCount").textContent = `${$("sourceInput").value.length.toLocaleString()} / 5,000`;
          $("clearBtn").classList.remove("hidden");
          runTranslation();
        },
        $("micBtn"),
        true
      );
    });

    $("listenSourceBtn").addEventListener("click", () => {
      const lang = state.source === "auto" ? state.lastResult?.detected_code || "en" : state.source;
      playTTS($("sourceInput").value, lang, true);
    });

    $("listenTargetBtn").addEventListener("click", () => {
      if (state.lastResult) playTTS(state.lastResult.translated_text, state.target, true);
    });

    $("speedBtn").addEventListener("click", () => {
      state.slowTTS = !state.slowTTS;
      $("speedBtn").textContent = state.slowTTS ? "0.75x" : "1.0x";
      $("speedBtn").classList.toggle("active", state.slowTTS);
      toast(state.slowTTS ? "Slower speed (0.75x)" : "Normal speed (1.0x)");
    });

    $("copyBtn").addEventListener("click", async () => {
      if (!state.lastResult) return;
      await navigator.clipboard.writeText(state.lastResult.translated_text);
      toast("Copied translation");
    });

    $("shareBtn").addEventListener("click", async () => {
      if (!state.lastResult) return toast("Translate something to share");
      const text = `${state.lastResult.source_text}\n→ ${state.lastResult.translated_text}`;
      if (navigator.share) {
        try { await navigator.share({ title: "Verba Translation", text }); return; } catch {}
      }
      await navigator.clipboard.writeText(text);
      toast("Copied shareable translation");
    });

    $("savePhraseBtn").addEventListener("click", () => toggleSaveCurrent());

    $("clearHistoryBtn").addEventListener("click", () => {
      state.history = [];
      localStorage.removeItem("verba_liq_history");
      renderMemoryLists();
      toast("History cleared");
    });

    $("exportSavedBtn").addEventListener("click", () => {
      if (!state.saved.length) return toast("No saved phrases yet");
      const blob = new Blob([JSON.stringify(state.saved, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "verba_saved_phrases.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    document.querySelectorAll(".feature-jump").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchMode("text");
        state.source = "en";
        state.target = btn.dataset.tryLang;
        $("sourceLabel").textContent = getLangLabel("en");
        $("targetLabel").textContent = getLangLabel(state.target);
        $("sourceInput").value = btn.dataset.tryPhrase;
        $("charCount").textContent = `${btn.dataset.tryPhrase.length} / 5,000`;
        $("clearBtn").classList.remove("hidden");
        $("translator").scrollIntoView({ behavior: "smooth" });
        runTranslation();
      });
    });

    let activeRegion = "All";
    $("dirSearch").addEventListener("input", () => renderLanguageDirectory($("dirSearch").value, activeRegion));
    $("regionFilters").querySelectorAll(".filter-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        $("regionFilters").querySelectorAll(".filter-chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        activeRegion = chip.dataset.region;
        renderLanguageDirectory($("dirSearch").value, activeRegion);
      });
    });

    $("potdListenBtn").addEventListener("click", () => {
      const p = DAILY_PHRASES[state.potdIdx];
      playTTS(p.phrase, p.code, false);
    });
    $("potdSaveBtn").addEventListener("click", () => {
      const p = DAILY_PHRASES[state.potdIdx];
      toggleSaveCurrent({
        source_text: p.meaning,
        translated_text: p.phrase,
        source_code: "en",
        source_name: "English",
        target_code: p.code,
        target_name: p.lang,
        phonetic: p.reading,
      });
    });
    $("potdNextBtn").addEventListener("click", () => {
      state.potdIdx = (state.potdIdx + 1) % DAILY_PHRASES.length;
      renderPOTD();
    });

    const flip = () => $("flashcardInner").classList.toggle("flipped");
    $("flashcardStage").addEventListener("click", flip);
    $("flashcardStage").addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), flip()));
    $("deckSelect").addEventListener("change", () => { state.fcIdx = 0; renderFlashcard(); });
    $("fcNextBtn").addEventListener("click", () => {
      state.fcIdx = (state.fcIdx + 1) % getActiveDeck().length;
      renderFlashcard();
    });
    $("fcPrevBtn").addEventListener("click", () => {
      const len = getActiveDeck().length;
      state.fcIdx = (state.fcIdx - 1 + len) % len;
      renderFlashcard();
    });
    $("fcListenBtn").addEventListener("click", () => {
      const card = getActiveDeck()[state.fcIdx];
      playTTS(card.front, card.code, false);
    });

    $("quizNextBtn").addEventListener("click", () => {
      state.quizIdx = (state.quizIdx + 1) % QUIZ_QUESTIONS.length;
      renderQuiz();
    });

    document.querySelectorAll(".faq-trigger").forEach((trigger) => {
      trigger.addEventListener("click", () => {
        const item = trigger.parentElement;
        const panel = item.querySelector(".faq-panel");
        const opening = !item.classList.contains("open");
        document.querySelectorAll(".faq-item.open").forEach((other) => {
          other.classList.remove("open");
          other.querySelector(".faq-trigger").setAttribute("aria-expanded", "false");
          other.querySelector(".faq-panel").style.maxHeight = null;
        });
        if (opening) {
          item.classList.add("open");
          trigger.setAttribute("aria-expanded", "true");
          panel.style.maxHeight = `${panel.scrollHeight}px`;
        }
      });
    });
  }

  // ===========================================================================
  // BOOT
  // ===========================================================================
  (async function boot() {
    initThemeAndMotion();
    initEdgeGlow();
    initBlankSpaceGlow();
    initFloatingIconMotion();
    await loadLanguages();
    initDrawer();
    initCommandPalette();
    initEvents();
    initPhotoMode();
    initDocumentMode();
    initConversationMode();
    renderMemoryLists();
    renderPOTD();
    renderFlashcard();
    renderQuiz();
    initAllPillGroups();
    initScrollTracking();
  })();
})();