const get = (selector) => document.querySelector(selector);
get("#year").textContent = new Date().getFullYear();

const menu = get(".nav-toggle");
const nav = get("#primaryNav");
function setMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("open", open);
}
menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
const compactNav = matchMedia("(max-width: 1024px)");
compactNav.addEventListener("change", () => {
  const focusWasInside = nav.contains(document.activeElement);
  const toggleWasFocused = document.activeElement === menu;
  setMenu(false);
  if (compactNav.matches && focusWasInside) menu.focus();
  if (!compactNav.matches && toggleWasFocused) nav.querySelector("a")?.focus();
});
document.addEventListener("pointerdown", event => {
  if (menu.getAttribute("aria-expanded") === "true" &&
      !nav.contains(event.target) && !menu.contains(event.target)) {
    setMenu(false);
  }
});
get("#siteHeader").addEventListener("focusout", event => {
  if (compactNav.matches && menu.getAttribute("aria-expanded") === "true" &&
      event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
    setMenu(false);
  }
});
nav.addEventListener("click", event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || menu.getAttribute("aria-expanded") !== "true") return;
  setMenu(false);

  const target = document.getElementById(link.hash.slice(1));
  if (target) {
    target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    setMenu(false);
    menu.focus();
  }
});
get("#backToTop").addEventListener("click", () => {
  // Remove stale section fragments so refreshing after returning to the top does not jump back.
  if (location.hash) history.replaceState(history.state, "", location.pathname + location.search);
  window.scrollTo({ top: 0, behavior: motion.matches ? "instant" : "smooth" });
  get(".brand").focus({preventScroll:true});
});

const motion = matchMedia("(prefers-reduced-motion: reduce)");
const progress = get("#scrollProgress");
let pending = false;
function paint() {
  pending = false;
  const offset = scrollY;
  if (offset <= 0 || !Number.isFinite(offset)) {
    progress.style.removeProperty("transform");
    return;
  }

  const distance = document.documentElement.scrollHeight - innerHeight;
  progress.style.transform = "scaleX(" + (distance > 0 ? Math.max(0, Math.min(1, offset / distance)) : 0) + ")";
}
function schedulePaint() {
  if (!pending) {
    pending = true;
    requestAnimationFrame(paint);
  }
}
addEventListener("scroll", schedulePaint, {passive:true});
addEventListener("resize", schedulePaint);
addEventListener("pageshow", schedulePaint);

const captureSwitch = get(".evidence-switch");
const captureButtons = captureSwitch.querySelectorAll("[data-capture]");
const captures = document.querySelectorAll("[data-evidence-image]");
captureSwitch.hidden = false;
captureButtons.forEach(button => {
  button.addEventListener("click", () => {
    for (const option of captureButtons) {
      option.setAttribute("aria-pressed", String(option === button));
    }
    for (const capture of captures) {
      const selected = capture.dataset.evidenceImage === button.dataset.capture;
      const wasHidden = capture.hidden;
      capture.hidden = !selected;
      if (selected && wasHidden && !motion.matches) {
        capture.animate?.([{ transform: "scale(1.035)" }, { transform: "scale(1)" }], {
          duration: 270,
          easing: "ease-out"
        });
      }
    }
  });
});

// Load the optional renderer only as the investigation approaches the viewport.
const investigation = get(".investigation");
const richScene = matchMedia("(min-width: 761px) and (min-height: 601px) and (prefers-reduced-motion: no-preference)");
let sceneNearby = false;
let sceneVersion = 0;
let disposeScene;
async function updateInvestigation() {
  const version = ++sceneVersion;
  disposeScene?.();
  disposeScene = undefined;
  if (!sceneNearby || !richScene.matches) return;
  try {
    const { mountInspection } = await import("./scenes/inspection.js");
    if (version !== sceneVersion) return;
    const dispose = await mountInspection(investigation);
    if (version === sceneVersion) disposeScene = dispose;
    else dispose?.();
  } catch {
    // Original image captures and workbooks are available without WebGL.
  }
}
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    sceneNearby = true;
    updateInvestigation();
  }, {rootMargin:"350px"});
  observer.observe(investigation);
  richScene.addEventListener("change", updateInvestigation);
}

const deviceModel = get(".device-model");
const deviceButtons = [...document.querySelectorAll("[data-device]")];
const dimensions = {
  desktop: "Desktop · 1366 × 768",
  tablet: "Tablet · 768 × 1024",
  mobile: "Mobile · 390 × 844"
};
for (const button of deviceButtons) {
  button.addEventListener("click", () => {
    const mode = button.dataset.device;
    deviceModel.dataset.mode = mode;
    for (const option of deviceButtons) {
      option.setAttribute("aria-pressed", String(option === button));
    }
    get("#device-dimensions").textContent = dimensions[mode];
  });
}

const ruleTargets = ".inspection-steps article, .footer-primary";
let motionLoading = false;
let motionUnavailable = false;

async function mountPortfolioMotion() {
  if (motion.matches || motionLoading || motionUnavailable) return;
  motionLoading = true;

  try {
    const [{ gsap }, { ScrollTrigger }] = await Promise.all([
      import("gsap"),
      import("gsap/ScrollTrigger")
    ]);
    gsap.registerPlugin(ScrollTrigger);
    removeEventListener("scroll", startScrollMotion);
    const media = gsap.matchMedia();

    media.add("(prefers-reduced-motion: no-preference)", () => {
      for (const target of document.querySelectorAll(ruleTargets)) {
        gsap.fromTo(target, { "--rule-progress": .16 }, {
          "--rule-progress": 1,
          ease: "none",
          scrollTrigger: { trigger: target, start: "top 90%", end: "top 55%", scrub: true }
        });
      }

      const revealTargets = ".career-highlights dl > div, .section-heading h2, .timeline article, .work-body, .professional-case, .approach-track article, .toolkit-grid article, .education-panel, .editorial-profile h2, .portfolio-verification h2, .site-footer h2";
      for (const target of document.querySelectorAll(revealTargets)) {
        gsap.fromTo(target, { y: 12 }, {
          y: 0,
          duration: .58,
          ease: "power2.out",
          immediateRender: false,
          clearProps: "transform",
          scrollTrigger: { trigger: target, start: "top 88%", once: true }
        });
      }

      gsap.fromTo(".device-stage", { "--device-turn": "-7deg" }, {
        "--device-turn": "7deg",
        ease: "none",
        scrollTrigger: { trigger: ".device-stage", start: "top bottom", end: "bottom top", scrub: true }
      });
    });

    // Keep the authentic portrait stationary; depth is reserved for project evidence.
  } catch {
    // Native scrolling and the complete content are independent of motion.
    motionLoading = false;
    motionUnavailable = true;
    removeEventListener("scroll", startScrollMotion);
  }
}

function startScrollMotion() {
  if (motion.matches || (scrollY === 0 && !location.hash)) return;
  mountPortfolioMotion();
}

addEventListener("scroll", startScrollMotion, { passive: true });
addEventListener("hashchange", startScrollMotion);
motion.addEventListener("change", startScrollMotion);
if (location.hash) startScrollMotion();

const copyEmail = get("#copyEmail");
if (copyEmail && navigator.clipboard?.writeText) {
  copyEmail.hidden = false;
  copyEmail.addEventListener("click", async () => {
    try {
      const mail = get('.footer-contact-links a[href^="mailto:"]').getAttribute("href").slice(7);
      await navigator.clipboard.writeText(mail);
      get("#copyEmailStatus").textContent = "Email address copied.";
    } catch {
      get("#copyEmailStatus").textContent = "Could not copy. Use the email link above.";
    }
  });
}
const sectionLinks = [...nav.querySelectorAll('a[href^="#"]:not(.nav-resume)')];
let navFrame = 0;
function updateActiveNav() {
  navFrame = 0;
  const visible = sectionLinks.map(link => ({link,target:document.getElementById(link.hash.slice(1))})).filter(item=>item.target).sort((a,b)=>a.target.getBoundingClientRect().top-b.target.getBoundingClientRect().top);
  const active = visible.filter(item=>item.target.getBoundingClientRect().top<=Math.min(180,innerHeight*.3)).at(-1);
  for (const link of sectionLinks) {
    if (link===active?.link) link.setAttribute("aria-current","location");
    else link.removeAttribute("aria-current");
  }
}
function scheduleActiveNav(){if(!navFrame)navFrame=requestAnimationFrame(updateActiveNav);}
addEventListener("scroll",scheduleActiveNav,{passive:true});
addEventListener("resize",scheduleActiveNav);
scheduleActiveNav();

// QA lab interactions
const form=document.querySelector('#qa-boundary');
form.addEventListener('submit',event=>{event.preventDefault();const raw=document.querySelector('#qa-value').value.trim();const n=Number(raw);document.querySelector('#qa-result').textContent=/^[+-]?\d+$/.test(raw)&&Number.isInteger(n)&&n>=1&&n<=10?'Expected: accepted.':'Expected: rejected.';});
const stage=document.querySelector('#qa-stage');const descriptions=['Record reproduction steps and evidence.','Developer investigates the defect.','A fix is ready for verification.','Repeat original steps and check related flows.','Close only after successful verification.'];stage.addEventListener('change',()=>{document.querySelector('#qa-stage-result').textContent=descriptions[stage.selectedIndex];});
