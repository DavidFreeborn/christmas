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

    if (snowLayer && !snowLayer.childElementCount) {
      const snow = document.createDocumentFragment();
      for (let i = 0; i < 28; i += 1) {
        const flake = document.createElement("span");
        flake.className = "snowflake";
        flake.style.setProperty("--x", `${((i + 0.5) * 100 / 28).toFixed(2)}%`);
        flake.style.setProperty("--delay", `${-((i * 2.37) % 19).toFixed(2)}s`);
        flake.style.setProperty("--duration", `${14 + (i * 7) % 11}s`);
        flake.style.setProperty("--size", `${2 + i % 3}px`);
        snow.append(flake);
      }
      snowLayer.append(snow);
    }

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

    // A stored preference never starts audio on page load. Only the two
    // explicitly labelled music/enter controls initiate a fresh playback.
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
      renderSwitch(musicButton, playing);
      if (musicButton) {
        musicButton.setAttribute("aria-busy", String(pending));
        musicButton.title = playing ? "Turn Christmas music off" : "Play Christmas music";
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
          setStatus("Tap Music to start the soundtrack.");
        } else {
          setStatus("The soundtrack couldn’t load. Tap Music to try again.");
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
      if (requested || playing) {
        stopMusic({ remember: true });
        setStatus("");
      } else {
        void startMusic({ remember: true, explicit: true });
      }
    });

    enterButton?.addEventListener("click", () => {
      if (savedMuted !== true && !requested && !playing) {
        void startMusic({ remember: true, explicit: true });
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
      if (!document.hidden && resumeOnVisible && !gamePaused) {
        void startMusic();
      }
    }
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopMusic({ preserveResume: true });
      else resumeAfterHide();
    });
    window.addEventListener("pagehide", () => stopMusic({ preserveResume: true }));
    window.addEventListener("pageshow", resumeAfterHide);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initArcade, { once: true });
  } else {
    initArcade();
  }
})();
