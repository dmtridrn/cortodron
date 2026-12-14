(() => {
  const root = document.documentElement;
  const themeToggle = document.getElementById("theme-toggle");
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  const applyTheme = (theme) => {
    const isLight = theme === "light";
    if (isLight) {
      root.dataset.theme = "light";
    } else {
      delete root.dataset.theme;
    }

    if (themeToggle) {
      themeToggle.textContent = isLight ? "Sombre" : "Clair";
      themeToggle.setAttribute(
        "aria-label",
        isLight ? "Passer en mode sombre" : "Passer en mode clair"
      );
    }

    if (themeMeta) {
      themeMeta.setAttribute("content", isLight ? "#e2e2c4" : "#102f31");
    }
  };

  try {
    const savedTheme = localStorage.getItem("theme");
    if (savedTheme === "light" || savedTheme === "dark") {
      applyTheme(savedTheme);
    }
  } catch {
    // Stockage local indisponible
  }

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const nextTheme = root.dataset.theme === "light" ? "dark" : "light";
      applyTheme(nextTheme);
      try {
        localStorage.setItem("theme", nextTheme);
      } catch {
        // Stockage local indisponible
      }
    });
  }

  // Gestion de la modale des mentions légales
  const legalDialog = document.getElementById("legal-dialog");
  const legalOpen = document.getElementById("legal-open");
  const legalClose = document.getElementById("legal-close");

  if (legalDialog && legalOpen && legalClose) {
    legalOpen.addEventListener("click", () => {
      if (typeof legalDialog.showModal === "function") {
        legalDialog.showModal();
      } else {
        legalDialog.setAttribute("open", "");
      }
    });

    legalClose.addEventListener("click", () => {
      legalDialog.close();
    });

    legalDialog.addEventListener("click", (event) => {
      if (event.target === legalDialog) {
        legalDialog.close();
      }
    });
  }

  // Apparition progressive au défilement
  const revealTargets = document.querySelectorAll(".project, .skill-card");
  revealTargets.forEach((el) => el.classList.add("reveal"));

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealTargets.forEach((el) => observer.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add("is-visible"));
  }

  // Respect de prefers-reduced-motion pour les animations SMIL des carpes koï
  const pondArt = document.querySelector(".pond-art");
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  const syncSvgMotion = (prefersReduced) => {
    if (!pondArt) return;
    if (prefersReduced && typeof pondArt.pauseAnimations === "function") {
      pondArt.pauseAnimations();
    } else if (!prefersReduced && typeof pondArt.unpauseAnimations === "function") {
      pondArt.unpauseAnimations();
    }
  };

  syncSvgMotion(reducedMotionQuery.matches);
  reducedMotionQuery.addEventListener("change", (event) => {
    syncSvgMotion(event.matches);
  });

  // Interaction de la grenouille et des nénuphars
  const pond = document.getElementById("pond");
  const frog = document.getElementById("pond-frog");
  const frogRotator = document.getElementById("frog-rotator");
  const pads = Array.from(document.querySelectorAll(".lily-pad"));
  const ripples = new Map(
    Array.from(document.querySelectorAll(".pond-ripple")).map((el) => [
      el.dataset.rippleSpot,
      el,
    ])
  );

  if (pond && frog && pads.length > 0) {
    const padBySpot = new Map(pads.map((pad) => [pad.dataset.spot, pad]));
    let currentSpot = pond.dataset.spot || "1";
    let currentAngle = 24;

    const restartClass = (element, ...classNames) => {
      if (!element) return;
      element.classList.remove(...classNames);
      void element.offsetWidth;
      element.classList.add(...classNames);
    };

    const triggerRipple = (spot, isArrival = false) => {
      const ripple = ripples.get(spot);
      if (!ripple) return;
      ripple.classList.remove("is-rippling", "is-arrival");
      void ripple.offsetWidth;
      ripple.classList.add("is-rippling");
      if (isArrival) {
        ripple.classList.add("is-arrival");
      }
    };

    const jumpToSpot = (targetSpot) => {
      const targetPad = padBySpot.get(targetSpot);
      const originPad = padBySpot.get(currentSpot);
      if (!targetPad || !originPad) return;

      const x1 = parseFloat(originPad.dataset.x);
      const y1 = parseFloat(originPad.dataset.y);
      const x2 = parseFloat(targetPad.dataset.x);
      const y2 = parseFloat(targetPad.dataset.y);
      const dx = x2 - x1;
      const dy = y2 - y1;
      const dist = Math.hypot(dx, dy);

      if (dist > 0.5 && frogRotator) {
        const targetAngle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
        const delta = ((((targetAngle - currentAngle) % 360) + 540) % 360) - 180;
        currentAngle += delta;
        frogRotator.style.setProperty("--frog-angle", `${currentAngle.toFixed(1)}deg`);
      }

      const jumpHeight = dist > 0.5 ? Math.round(Math.max(30, Math.min(58, dist * 0.85))) : 24;
      frog.style.setProperty("--jump-height", `${jumpHeight}px`);
      frog.style.left = `${x2}%`;
      frog.style.top = `${y2}%`;

      if (targetSpot !== currentSpot) {
        restartClass(originPad, "is-releasing");
        triggerRipple(currentSpot, false);
        restartClass(targetPad, "is-landing");
        triggerRipple(targetSpot, true);
      } else {
        restartClass(targetPad, "is-landing");
        triggerRipple(targetSpot, true);
      }

      restartClass(frog, "is-jumping");

      currentSpot = targetSpot;
      pond.dataset.spot = targetSpot;
      pads.forEach((pad) => {
        pad.setAttribute("aria-pressed", String(pad.dataset.spot === targetSpot));
      });
    };

    pads.forEach((pad) => {
      pad.addEventListener("click", () => {
        jumpToSpot(pad.dataset.spot);
      });
    });

    frog.addEventListener("click", () => {
      const otherPads = pads.filter((pad) => pad.dataset.spot !== currentSpot);
      if (otherPads.length === 0) return;
      const nextPad = otherPads[Math.floor(Math.random() * otherPads.length)];
      jumpToSpot(nextPad.dataset.spot);
    });
  }
})();