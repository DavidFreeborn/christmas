(() => {
  "use strict";

  function initArcade() {
    const music = document.getElementById("arcade-music");
    const musicButton = document.getElementById("music-toggle");
    const motionButton = document.getElementById("motion-toggle");
    const enterButton = document.getElementById("enter-arcade");
    const soundStatus = document.getElementById("sound-status");
    const snowLayer = document.getElementById("snow-layer");
    const games = document.getElementById("games");
    const phonePlayButton = document.getElementById("phone-play-button");
    const phoneDialog = document.getElementById("phone-dialog");

    phonePlayButton?.addEventListener("click", () => {
      if (phoneDialog && !phoneDialog.open) phoneDialog.showModal();
    });
    phoneDialog?.addEventListener("click", (event) => {
      if (event.target !== phoneDialog) return;
      const bounds = phoneDialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) {
        phoneDialog.close();
      }
    });

    const MUSIC_KEY = "cpl-arcade-music-muted";
    const MOTION_KEY = "cpl-arcade-motion";

    function readPreference(key) {
      try { return window.localStorage.getItem(key); }
      catch { return null; }
    }

    function writePreference(key, value) {
      try { window.localStorage.setItem(key, value); }
      catch { /* The controls also work without persistent storage. */ }
    }

    const storedMusic = readPreference(MUSIC_KEY);
    let savedMuted = storedMusic === "1" ? true : storedMusic === "0" ? false : null;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const compactViewport = window.matchMedia("(max-width: 640px)");
    const storedMotion = readPreference(MOTION_KEY);
    let motionOverride = storedMotion === "on" ? true : storedMotion === "off" ? false : null;
    let motionEnabled = motionOverride ?? !reducedMotion.matches;

    function renderSwitch(button, enabled) {
      if (!button) return;
      button.setAttribute("aria-pressed", String(enabled));
      const state = button.querySelector("[data-state]");
      if (state) {
        state.textContent = enabled ? "ON" : "OFF";
        state.setAttribute("aria-hidden", "true");
      }
    }

    function renderMotion() {
      motionEnabled = motionOverride ?? !reducedMotion.matches;
      document.body.classList.toggle("effects-paused", !motionEnabled);
      renderSwitch(motionButton, motionEnabled);
      if (motionButton) motionButton.title = motionEnabled ? "Pause snowfall and lights" : "Play snowfall and lights";
    }

    function renderSnow() {
      if (!snowLayer) return;
      const compact = compactViewport.matches;
      const depths = [
        { name: "far", count: compact ? 24 : 50, size: [2, 4], duration: [23, 34], opacity: [0.34, 0.58], drift: [20, 48] },
        { name: "mid", count: compact ? 20 : 40, size: [4, 7], duration: [15, 24], opacity: [0.56, 0.82], drift: [34, 80] },
        { name: "near", count: compact ? 8 : 18, size: compact ? [7, 10] : [8, 13], duration: [9, 15], opacity: [0.78, 0.96], drift: [56, 120] },
      ];
      // Repeatable distribution spreads every depth across the viewport.
      // Negative offsets make the snowfall full immediately on entry.
      let seed = 0xc1c0ffee;
      const random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      const between = ([min, max]) => min + random() * (max - min);
      const snow = document.createDocumentFragment();
      depths.forEach((depth, layer) => {
        for (let i = 0; i < depth.count; i += 1) {
          const flake = document.createElement("span");
          const duration = between(depth.duration);
          const phase = (i * 0.61803398875 + layer * 0.271 + 0.137) % 1;
          const drift = Math.round(between(depth.drift)) * (random() < 0.5 ? -1 : 1);
          flake.className = `snowflake snowflake--${depth.name}`;
          flake.style.setProperty("--x", `${((i + 0.1 + random() * 0.8) * 100 / depth.count).toFixed(2)}%`);
          flake.style.setProperty("--delay", `${(-duration * phase).toFixed(2)}s`);
          flake.style.setProperty("--duration", `${duration.toFixed(2)}s`);
          flake.style.setProperty("--size", `${Math.round(between(depth.size))}px`);
          flake.style.setProperty("--opacity", between(depth.opacity).toFixed(2));
          flake.style.setProperty("--drift", `${drift}px`);
          flake.style.setProperty("--sway", `${Math.round(drift * 0.35 + between([-18, 18]))}px`);
          flake.style.setProperty("--rotation", `${Math.round(between([-120, 120]))}deg`);
          snow.append(flake);
        }
      });
      snowLayer.replaceChildren(snow);
    }
    renderSnow();
    if (typeof compactViewport.addEventListener === "function") {
      compactViewport.addEventListener("change", renderSnow);
    } else {
      compactViewport.addListener(renderSnow);
    }

    const bulbColours = ["red", "gold", "mint", "blue"];
    document.querySelectorAll("[data-arcade-bulbs]").forEach((container, stringIndex) => {
      if (container.childElementCount) return;
      const requestedCount = Number.parseInt(container.dataset.bulbCount, 10);
      const count = Number.isFinite(requestedCount) ? Math.max(4, Math.min(80, requestedCount)) : 24;
      const bulbs = document.createDocumentFragment();
      container.setAttribute("aria-hidden", "true");
      for (let i = 0; i < count; i += 1) {
        const bulb = document.createElement("span");
        bulb.className = `arcade-bulb arcade-bulb--${bulbColours[i % bulbColours.length]}`;
        bulb.style.setProperty("--bulb-index", String(i));
        bulb.style.setProperty("--bulb-delay", `${(-((i % 8) * 0.3 + stringIndex * 0.19)).toFixed(2)}s`);
        bulbs.append(bulb);
      }
      container.append(bulbs);
    });

    motionButton?.addEventListener("click", () => {
      motionOverride = !motionEnabled;
      writePreference(MOTION_KEY, motionOverride ? "on" : "off");
      renderMotion();
    });
    if (typeof reducedMotion.addEventListener === "function") {
      reducedMotion.addEventListener("change", renderMotion);
    } else {
      reducedMotion.addListener(renderMotion);
    }
    renderMotion();
    document.body.classList.toggle("effects-hidden", document.hidden);

    // Music is enabled by default. Browser autoplay restrictions may defer
    // playback until a real user interaction; an explicit mute is respected.
    let requested = false;
    let playing = false;
    let pending = false;
    let resumeOnVisible = false;
    let gamePaused = false;
    let revision = 0;

    function setStatus(message) {
      if (soundStatus) soundStatus.textContent = message;
    }

    function renderMusic() {
      const enabled = savedMuted !== true;
      renderSwitch(musicButton, enabled);
      if (musicButton) {
        musicButton.setAttribute("aria-busy", String(pending));
        musicButton.dataset.playback = playing ? "playing" : enabled ? "waiting" : "muted";
        musicButton.title = !enabled ? "Turn Christmas music on" :
          playing ? "Turn Christmas music off" : "Music enabled; starts when the browser allows it. Click to turn off.";
        musicButton.setAttribute("aria-description", !enabled ? "Soundtrack disabled." :
          playing ? "Soundtrack playing." : "Soundtrack enabled, awaiting playback.");
      }
      if (enterButton) enterButton.setAttribute("aria-label", savedMuted === true ? "Enter arcade" : "Enter arcade with Christmas music");
    }

    function rememberMuted(value) {
      savedMuted = value;
      writePreference(MUSIC_KEY, value ? "1" : "0");
    }

    function stopMusic({ remember = false, preserveResume = false } = {}) {
      const canResume = preserveResume && !gamePaused &&
        (resumeOnVisible || (requested && playing));
      revision += 1;
      requested = false;
      pending = false;
      resumeOnVisible = canResume;
      if (music) music.pause();
      playing = false;
      if (remember) rememberMuted(true);
      renderMusic();
    }

    async function startMusic({ remember = false, explicit = false } = {}) {
      if (!music || document.hidden || (gamePaused && !explicit)) return false;
      const requestRevision = ++revision;
      requested = true;
      pending = true;
      resumeOnVisible = false;
      if (explicit) gamePaused = false;
      setStatus("");
      renderMusic();

      try {
        // Keep play() in the synchronous portion of the click handler.
        // Awaiting a fetch or timer first could lose the activation gesture.
        if (music.error) music.load();
        await music.play();
        if (requestRevision !== revision) {
          // A stale promise must not pause a newer, explicitly started track.
          if (!requested || document.hidden || gamePaused) music.pause();
          return false;
        }
        if (!requested || document.hidden || gamePaused) {
          stopMusic();
          return false;
        }
        pending = false;
        playing = !music.paused;
        if (playing && remember) rememberMuted(false);
        renderMusic();
        return playing;
      } catch (error) {
        if (requestRevision !== revision) return false;
        stopMusic();
        if (error?.name === "NotAllowedError") {
          if (explicit) setStatus("Select Enter arcade to start the soundtrack.");
        } else {
          if (explicit) setStatus("The soundtrack couldn’t load. Try switching Music off and on.");
        }
        return false;
      }
    }

    if (music) {
      music.volume = 0.6;
      music.addEventListener("playing", () => {
        if (!requested || document.hidden || gamePaused) {
          music.pause();
          return;
        }
        playing = true;
        pending = false;
        renderMusic();
      });
      music.addEventListener("pause", () => {
        if (!music.paused) return;
        playing = false;
        renderMusic();
      });
      music.addEventListener("ended", () => stopMusic());
      music.addEventListener("error", () => {
        if (!requested && !pending) return;
        stopMusic();
        setStatus("The soundtrack couldn’t load. Tap Music to try again.");
      });
    }
    renderMusic();

    musicButton?.addEventListener("click", () => {
      if (savedMuted !== true) {
        stopMusic({ remember: true });
        setStatus("");
      } else {
        rememberMuted(false);
        void startMusic({ explicit: true });
      }
    });

    function startOnInteraction(event) {
      if (!event.isTrusted || savedMuted === true || requested || playing ||
          pending || document.hidden || gamePaused) return;
      if (event.target?.closest?.("#music-toggle,#enter-arcade,[data-game-link]")) return;
      if (event.type === "keydown" && (event.repeat || event.ctrlKey || event.altKey ||
          event.metaKey || ["Shift","Control","Alt","Meta","Escape"].includes(event.key))) return;
      void startMusic();
    }
    document.addEventListener("click", startOnInteraction, true);
    document.addEventListener("keydown", startOnInteraction, true);

    enterButton?.addEventListener("click", () => {
      if (savedMuted !== true && !requested && !playing) {
        void startMusic({ explicit: true });
      }
      games?.scrollIntoView({ behavior: motionEnabled ? "smooth" : "auto", block: "start" });
    });

    function suspendForNavigation(event) {
      if (event.type === "auxclick" && event.button !== 1) return;
      if (event.type === "click" && event.button !== 0) return;
      if (!event.target?.closest?.("[data-game-link]")) return;
      gamePaused = true;
      stopMusic();
    }
    document.addEventListener("click", suspendForNavigation, true);
    document.addEventListener("auxclick", suspendForNavigation, true);

    function resumeAfterHide() {
      document.body.classList.toggle("effects-hidden", document.hidden);
      if (!document.hidden && savedMuted !== true && !gamePaused && !requested && !playing) {
        void startMusic();
      }
    }
    document.addEventListener("visibilitychange", () => {
      document.body.classList.toggle("effects-hidden", document.hidden);
      if (document.hidden) stopMusic({ preserveResume: true });
      else resumeAfterHide();
    });
    window.addEventListener("pagehide", () => {
      document.body.classList.add("effects-hidden");
      stopMusic({ preserveResume: true });
    });
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) gamePaused = false;
      resumeAfterHide();
    });
    if (savedMuted !== true && !document.hidden) void startMusic();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initArcade, { once: true });
  } else {
    initArcade();
  }
})();
