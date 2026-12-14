const themeToggle = document.querySelector("#theme-toggle");
const themeColor = document.querySelector('meta[name="theme-color"]');
const legalDialog = document.querySelector("#legal-dialog");
const legalOpen = document.querySelector("#legal-open");
const legalClose = document.querySelector("#legal-close");
const pond = document.querySelector("#pond");
const pondFrog = document.querySelector("#pond-frog");
const lilyPads = [...pond.querySelectorAll(".lily-pad")];
const pondArt = pond.querySelector(".pond-art");
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const rippleTimers = new Map();

legalOpen.addEventListener("click", () => {
  legalDialog.showModal();
});

legalClose.addEventListener("click", () => {
  legalDialog.close();
});

legalDialog.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.preventDefault();
    legalDialog.close();
  }
});

legalDialog.addEventListener("click", (event) => {
  if (event.target !== legalDialog) {
    return;
  }

  const bounds = legalDialog.getBoundingClientRect();
  const clickedOutside = event.clientX < bounds.left
    || event.clientX > bounds.right
    || event.clientY < bounds.top
    || event.clientY > bounds.bottom;

  if (clickedOutside) {
    legalDialog.close();
  }
});

const updateKoiMotion = () => {
  if (motionPreference.matches) {
    pondArt.pauseAnimations();
  } else {
    pondArt.unpauseAnimations();
  }
};

updateKoiMotion();
motionPreference.addEventListener("change", updateKoiMotion);

const restartAnimation = (element, className) => {
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);
};

const triggerRipples = (pad, isArrival = false) => {
  const ripple = pondArt.querySelector(`[data-ripple-spot="${pad.dataset.spot}"]`);
  if (!ripple) {
    throw new Error(`Missing water ripple for lily pad ${pad.dataset.spot}`);
  }

  const previousTimer = rippleTimers.get(ripple);
  if (previousTimer) {
    window.clearTimeout(previousTimer);
  }

  ripple.classList.remove("is-rippling", "is-arrival");
  void ripple.getBoundingClientRect();
  ripple.classList.add("is-rippling");
  if (isArrival) {
    ripple.classList.add("is-arrival");
  }

  const timer = window.setTimeout(() => {
    ripple.classList.remove("is-rippling", "is-arrival");
    rippleTimers.delete(ripple);
  }, isArrival ? 2800 : 2000);
  rippleTimers.set(ripple, timer);
};

const moveFrog = (targetPad) => {
  const previousPad = lilyPads.find((pad) => pad.getAttribute("aria-pressed") === "true");
  lilyPads.forEach((pad) => pad.classList.remove("is-landing", "is-releasing"));

  if (previousPad && previousPad !== targetPad) {
    previousPad.classList.add("is-releasing");
    triggerRipples(previousPad);
    triggerRipples(targetPad, true);
  } else {
    triggerRipples(targetPad);
  }

  pond.dataset.spot = targetPad.dataset.spot;
  pondFrog.style.left = `${targetPad.dataset.x}%`;
  pondFrog.style.top = `${targetPad.dataset.y}%`;
  lilyPads.forEach((pad) => {
    pad.setAttribute("aria-pressed", String(pad === targetPad));
  });
  pondFrog.setAttribute(
    "aria-label",
    `Grenouille sur nénuphar ${targetPad.dataset.spot}, cliquer pour sauter vers un nénuphar au hasard`
  );
  restartAnimation(targetPad, "is-landing");
  restartAnimation(pondFrog, "is-jumping");
};

lilyPads.forEach((pad) => {
  pad.addEventListener("animationend", (event) => {
    if (event.animationName === "lily-land" || event.animationName === "lily-release") {
      pad.classList.remove("is-landing", "is-releasing");
    }
  });

  pad.addEventListener("click", () => {
    moveFrog(pad);
  });
});

pondFrog.addEventListener("animationend", (event) => {
  if (event.animationName === "frog-hop") {
    pondFrog.classList.remove("is-jumping");
  }
});

pondFrog.addEventListener("click", () => {
  const currentPad = lilyPads.find((pad) => pad.getAttribute("aria-pressed") === "true");
  const availablePads = lilyPads.filter((pad) => pad !== currentPad);
  const randomPad = availablePads[Math.floor(Math.random() * availablePads.length)];
  moveFrog(randomPad);
});

const revealItems = document.querySelectorAll(".project, .skill-card");
if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) {
        return;
      }

      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { rootMargin: "0px 0px -24px 0px", threshold: 0.12 });

  revealItems.forEach((item) => {
    item.classList.add("reveal");
    revealObserver.observe(item);
  });
}

themeToggle.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  const isDark = nextTheme === "dark";
  document.documentElement.dataset.theme = nextTheme;
  themeToggle.setAttribute("aria-label", isDark ? "Passer en mode clair" : "Passer en mode sombre");
  themeToggle.textContent = isDark ? "Clair" : "Sombre";
  themeColor.setAttribute("content", isDark ? "#102f31" : "#e2e2c4");
});
