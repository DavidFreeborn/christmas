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
    const copyPhoneLink = document.getElementById("copy-phone-link");
    const phoneCopyStatus = document.getElementById("phone-copy-status");

    copyPhoneLink?.addEventListener("click", async () => {
      const url = new URL("./games/snow-globe/", window.location.href).href;
      try {
        await navigator.clipboard.writeText(url);
        if (phoneCopyStatus) phoneCopyStatus.textContent = "Link copied.";
      } catch {
        if (phoneCopyStatus) phoneCopyStatus.textContent = url;
      }
    });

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

    const MUSIC_KEY = "cpl-arcade-music-muted-v2"; // Reset the previous misleading switch state once.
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

    // Default to enabled, but never claim music is playing until playback
    // has actually begun. Retry synchronously on a trusted activation.
    let playing = false;
    let pending = null;
    let gamePaused = false;
    let revision = 0;

    function setStatus(message) {
      if (soundStatus) soundStatus.textContent = message;
    }

    function renderMusic() {
      const enabled = savedMuted !== true;
      const active = enabled && playing && music && !music.paused;
      if (musicButton) {
        const mode = !enabled ? "muted" : active ? "playing" : pending ? "loading" : "waiting";
        musicButton.dataset.playback = mode;
        musicButton.setAttribute("aria-pressed", String(!!active));
        musicButton.setAttribute("aria-busy", String(!!pending));
        const state = musicButton.querySelector("[data-state]");
        if (state) state.textContent = !enabled ? "OFF" : active ? "ON" : pending ? "…" : "PLAY";
        musicButton.title = active ? "Turn Christmas music off" :
          pending === "gesture" ? "Cancel soundtrack loading" : "Start Christmas music";
        musicButton.setAttribute("aria-description", active ? "Soundtrack playing. Click to mute." :
          pending === "gesture" ? "Loading soundtrack. Click to cancel." :
          !enabled ? "Soundtrack disabled. Click to enable." : "Click to start the soundtrack.");
      }
      if (enterButton) enterButton.setAttribute("aria-label", enabled ?
        "Enter arcade with Christmas music" : "Enter arcade");
    }

    function rememberMuted(value) {
      savedMuted = value;
      writePreference(MUSIC_KEY, value ? "1" : "0");
    }

    function stopMusic({ remember = false } = {}) {
      revision += 1;
      pending = null;
      playing = false;
      if (remember) rememberMuted(true);
      if (music) music.pause();
      renderMusic();
    }

    async function startMusic(gesture = false) {
      if (!music || savedMuted === true || document.hidden || (gamePaused && !gesture)) return false;
      if (playing && !music.paused) return true;
      // A gesture must be allowed to retry an automatic attempt that has not
      // resolved yet, without waiting for it and losing user activation.
      if (pending && !gesture) return false;
      if (gesture) gamePaused = false;
      const requestRevision = ++revision;
      pending = gesture ? "gesture" : "auto";
      setStatus("");
      renderMusic();
      try {
        if (music.error) music.load();
        music.muted = false;
        await music.play();
        if (requestRevision !== revision) return false;
        if (savedMuted === true || document.hidden || gamePaused) {
          stopMusic();
          return false;
        }
        pending = null;
        playing = !music.paused;
        renderMusic();
        return playing;
      } catch (error) {
        if (requestRevision !== revision) return false;
        pending = null;
        playing = false;
        renderMusic();
        if (gesture && error?.name !== "NotAllowedError") {
          setStatus("The soundtrack couldn’t load. Click Music to retry.");
        }
        return false;
      }
    }

    if (music) {
      music.volume = 0.6;
      music.addEventListener("playing", () => {
        if (savedMuted === true || document.hidden || gamePaused) {
          music.pause();
          return;
        }
        pending = null;
        playing = true;
        renderMusic();
      });
      music.addEventListener("pause", () => {
        if (!music.paused) return;
        playing = false;
        renderMusic();
      });
      music.addEventListener("error", () => {
        const wasExplicit = pending === "gesture";
        revision += 1;
        pending = null;
        playing = false;
        renderMusic();
        if (wasExplicit) setStatus("The soundtrack couldn’t load. Click Music to retry.");
      });
    }
    renderMusic();

    musicButton?.addEventListener("click", () => {
      if ((playing && music && !music.paused) || pending === "gesture") {
        stopMusic({ remember: true });
        setStatus("");
        return;
      }
      rememberMuted(false);
      void startMusic(true);
    });

    function startOnInteraction(event) {
      if (!event.isTrusted || savedMuted === true || playing ||
          pending === "gesture" || document.hidden || gamePaused) return;
      if (event.target?.closest?.("#music-toggle,#enter-arcade,[data-game-link]")) return;
      if (event.type === "keydown" && (event.repeat || event.ctrlKey || event.altKey ||
          event.metaKey || ["Shift","Control","Alt","Meta","Escape"].includes(event.key))) return;
      void startMusic(true);
    }
    document.addEventListener("click", startOnInteraction, true);
    document.addEventListener("keydown", startOnInteraction, true);

    enterButton?.addEventListener("click", () => {
      if (savedMuted !== true && !playing && pending !== "gesture") void startMusic(true);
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
      if (!document.hidden && savedMuted !== true && !gamePaused && !playing && !pending) {
        void startMusic();
      }
    }
    document.addEventListener("visibilitychange", () => {
      document.body.classList.toggle("effects-hidden", document.hidden);
      if (document.hidden) stopMusic();
      else resumeAfterHide();
    });
    window.addEventListener("pagehide", () => {
      document.body.classList.add("effects-hidden");
      stopMusic();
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
