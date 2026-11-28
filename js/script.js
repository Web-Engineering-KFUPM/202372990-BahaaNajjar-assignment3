"use strict";

const isArabic = document.documentElement.lang === "ar";
const formCopy = isArabic
  ? {
      required: {
        name: "يرجى إدخال اسمك.",
        email: "يرجى إدخال بريدك الإلكتروني.",
        message: "يرجى كتابة رسالة.",
      },
      invalidEmail: "يرجى إدخال بريد إلكتروني صالح، مثل you@example.com.",
      tooLong: (limit) => `يرجى استخدام ${limit} حرفًا أو أقل.`,
      invalid: "يرجى مراجعة الحقول الموضّحة. لم تُرسل رسالتك.",
      valid:
        "رسالتك جاهزة. هذا نموذج تجريبي لا يرسل شيئًا، لذا استخدم رابط البريد الإلكتروني بدلًا منه.",
    }
  : {
      required: {
        name: "Please enter your name.",
        email: "Please enter your email address.",
        message: "Please write a message.",
      },
      invalidEmail: "Enter a valid email address, such as you@example.com.",
      tooLong: (limit) => `Please use ${limit} characters or fewer.`,
      invalid:
        "Please check the highlighted fields. Your message has not been sent.",
      valid:
        "Your message looks good. This demo doesn’t send anything, so please use the email link instead.",
    };

// This is a nonmodal disclosure: keyboard focus follows normal page order.
const header = document.querySelector(".site-header");
const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#navigation");
const mobileLayout = window.matchMedia("(max-width: 767px)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let menuAnimation = null;
let menuOpen = false;

function finishMenuAnimation() {
  navigation.hidden = mobileLayout.matches && !menuOpen;
  if (menuAnimation) {
    menuAnimation.onfinish = null;
    menuAnimation.cancel();
    menuAnimation = null;
  }
}

function setMenu(open, restoreFocus = false, animate = true) {
  if (restoreFocus) menuButton.focus();
  if (animate && open === menuOpen) return;
  menuOpen = open;
  menuButton.setAttribute("aria-expanded", String(open));
  navigation.inert = mobileLayout.matches && !open;
  if (!animate || !mobileLayout.matches || reducedMotion.matches || !navigation.animate) {
    finishMenuAnimation();
    return;
  }

  // Capture the current frame so a rapid toggle reverses without jumping.
  const collapsed = { opacity: 0, transform: "translateY(-8px) scale(.98)" };
  const expanded = { opacity: 1, transform: "translateY(0) scale(1)" };
  const current = getComputedStyle(navigation);
  const from = navigation.hidden
    ? collapsed
    : { opacity: current.opacity, transform: current.transform };
  if (menuAnimation) {
    menuAnimation.onfinish = null;
    menuAnimation.cancel();
  }
  navigation.hidden = false;
  menuAnimation = navigation.animate([from, open ? expanded : collapsed], {
    duration: open ? 280 : 220,
    easing: "cubic-bezier(.2,.8,.2,1)",
    fill: "both",
  });
  menuAnimation.onfinish = finishMenuAnimation;
}
function updateNavigation() {
  menuButton.hidden = !mobileLayout.matches;
  setMenu(false, false, false);
}
header.classList.add("is-enhanced");
updateNavigation();
mobileLayout.addEventListener("change", updateNavigation);
reducedMotion.addEventListener("change", finishMenuAnimation);
menuButton.addEventListener("click", () =>
  setMenu(menuButton.getAttribute("aria-expanded") !== "true"),
);
document.addEventListener("keydown", (event) => {
  if (
    event.key === "Escape" &&
    mobileLayout.matches &&
    menuButton.getAttribute("aria-expanded") === "true"
  )
    setMenu(false, true);
});
document.addEventListener("click", (event) => {
  if (mobileLayout.matches && !header.contains(event.target)) setMenu(false);
});
header.addEventListener("focusout", () => {
  requestAnimationFrame(() => {
    if (mobileLayout.matches && !header.contains(document.activeElement))
      setMenu(false);
  });
});
navigation.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    setMenu(false);
    const section = document.querySelector(link.hash);
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
  });
});

// Shared disclosure motion for any native details with a summary and content div.
const disclosures = new Map();
function enhanceDisclosure(details) {
  const summary = details.querySelector(":scope > summary");
  const panel = details.querySelector(":scope > div");
  if (!summary || !panel || !panel.animate) return null;
  let animation = null;
  let targetOpen = details.open;

  function finish() {
    if (animation) {
      animation.onfinish = null;
      animation.cancel();
      animation = null;
    }
    details.open = targetOpen;
    details.classList.remove("is-closing");
    panel.style.removeProperty("overflow");
    panel.inert = false;
  }

  function setOpen(open) {
    if (open === targetOpen && (animation || details.open === open)) return;
    targetOpen = open;
    // Capture the current rendered height before cancelling, so rapid clicks reverse smoothly.
    const fromHeight = details.open ? panel.getBoundingClientRect().height : 0;
    if (animation) {
      animation.onfinish = null;
      animation.cancel();
      animation = null;
    }
    if (reducedMotion.matches) {
      finish();
      return;
    }
    if (!open && panel.contains(document.activeElement)) summary.focus();
    details.open = true;
    const toHeight = open ? panel.getBoundingClientRect().height : 0;
    details.classList.toggle("is-closing", !open);
    panel.inert = !open;
    panel.style.overflow = "hidden";
    animation = panel.animate(
      [{ height: `${fromHeight}px` }, { height: `${toHeight}px` }],
      { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" },
    );
    animation.onfinish = finish;
  }

  summary.addEventListener("click", (event) => {
    event.preventDefault();
    setOpen(!targetOpen);
  });
  return { setOpen, finish };
}
document.querySelectorAll("details").forEach((details) => {
  const controller = enhanceDisclosure(details);
  if (controller) disclosures.set(details, controller);
});
// Finish at natural height if the viewport or motion preference changes mid-transition.
window.addEventListener("resize", () =>
  disclosures.forEach((controller) => controller.finish()),
);
reducedMotion.addEventListener("change", () =>
  disclosures.forEach((controller) => controller.finish()),
);

// Project filters: a category chip and the live search combine, and both must match.
const projectTools = document.querySelector("#project-tools");
const projects = [...document.querySelectorAll(".project")];
const chips = [...projectTools.querySelectorAll(".chip")];
const searchInput = document.querySelector("#project-search");
const filterStatus = document.querySelector("#filter-status");
const emptyState = document.querySelector("#project-empty");
const categoryNames = new Map(
  chips.map((chip) => [chip.dataset.filter, chip.textContent.trim()]),
);
let activeCategory = "all";
let statusTimer;
// Declared here because filtering (which can run from a hash link at load) uses it.
let revealObserver;

// Fold case, Latin accents, and Arabic diacritics/letter variants, so "resume"
// finds "résumé" and "اداره" finds "إدارة". NFKD splits hamza forms from alef.
function normalizeSearch(text) {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u0640\u064b-\u065f\u0670]/g, "")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .toLowerCase();
}

// Index each card once: its title, caption, tags, notes, and category names.
const searchIndex = new Map(
  projects.map((project) => {
    const categories = project.dataset.categories.split(" ");
    const text = [
      ...project.querySelectorAll("h3, .project-caption, .project-details p"),
    ].map((element) => element.textContent);
    categories.forEach((key) => text.push(key, categoryNames.get(key) ?? ""));
    return [project, { categories, text: normalizeSearch(text.join(" ")) }];
  }),
);

function describeResults(shown, query) {
  const total = projects.length;
  const category =
    activeCategory === "all" ? "" : categoryNames.get(activeCategory);
  if (isArabic) {
    if (shown > 0)
      return `المشاريع المعروضة: ${shown} من ${total}`;
    const scope = category ? ` في فئة ${category}` : "";
    return query
      ? `لا توجد مشاريع تطابق «\u2068${query}\u2069»${scope}.`
      : `لا توجد مشاريع${scope} حاليًا.`;
  }
  if (shown === total) return `Showing all ${total} projects`;
  if (shown > 0) return `Showing ${shown} of ${total} projects`;
  const scope = category ? ` in ${category}` : "";
  return query
    ? `No projects match “\u2068${query}\u2069”${scope}.`
    : `No projects${scope} yet.`;
}

// Typing waits for a pause before updating the live region, so screen readers
// announce the result once instead of on every keystroke.
function announceResults(message, debounce) {
  clearTimeout(statusTimer);
  const write = () => {
    if (filterStatus.textContent !== message) filterStatus.textContent = message;
  };
  if (debounce) statusTimer = setTimeout(write, 450);
  else write();
}

function applyFilters({ animate = true, debounce = false } = {}) {
  const query = searchInput.value.trim();
  const terms = normalizeSearch(query).split(/\s+/).filter(Boolean);
  let shown = 0;
  let revealed = 0;
  projects.forEach((project) => {
    const { categories, text } = searchIndex.get(project);
    const matches =
      (activeCategory === "all" || categories.includes(activeCategory)) &&
      terms.every((term) => text.includes(term));
    const wasHidden = project.hidden;
    project.hidden = !matches;
    if (!matches) return;
    shown += 1;
    // Fade in only cards that were hidden, staggered so the change reads clearly.
    if (animate && wasHidden && !reducedMotion.matches && project.animate) {
      revealObserver?.unobserve(project);
      project.animate(
        [
          { opacity: 0, transform: "translateY(12px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        {
          duration: 400,
          delay: revealed * 60,
          easing: "cubic-bezier(.2,.8,.2,1)",
          fill: "backwards",
        },
      );
      revealed += 1;
    }
  });
  emptyState.hidden = shown > 0;
  announceResults(describeResults(shown, query), debounce);
}

function setCategory(category) {
  activeCategory = category;
  chips.forEach((chip) =>
    chip.setAttribute("aria-pressed", String(chip.dataset.filter === category)),
  );
}

function resetFilters() {
  searchInput.value = "";
  setCategory("all");
  applyFilters();
}

chips.forEach((chip) =>
  chip.addEventListener("click", () => {
    setCategory(chip.dataset.filter);
    applyFilters();
  }),
);
searchInput.addEventListener("input", () => applyFilters({ debounce: true }));
// The reset button disappears with the empty state, so move focus to the search field.
document.querySelector("#filter-reset").addEventListener("click", () => {
  resetFilters();
  searchInput.focus();
});
projectTools.hidden = false;
applyFilters({ animate: false });

function openProjectDetails(target) {
  if (!(target instanceof HTMLDetailsElement)) return;
  // A link to a filtered-out project clears the filters so its notes are visible.
  // The browser already tried to scroll while the card was hidden, so scroll again.
  if (target.closest(".project")?.hidden) {
    resetFilters();
    target.scrollIntoView({
      block: "start",
      behavior: reducedMotion.matches ? "auto" : "smooth",
    });
  }
  const controller = disclosures.get(target);
  if (controller) controller.setOpen(true);
  else target.open = true;
}
function openProjectFromHash() {
  openProjectDetails(document.getElementById(location.hash.slice(1)));
}
window.addEventListener("hashchange", openProjectFromHash);
document.querySelectorAll(".project-cover").forEach((link) => {
  link.addEventListener("click", () =>
    openProjectDetails(document.querySelector(link.hash)),
  );
});
openProjectFromHash();

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navigation.querySelectorAll("a").forEach((link) => {
          if (link.hash === `#${entry.target.id}`)
            link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        });
      });
    },
    { rootMargin: "-15% 0px -55% 0px", threshold: 0 },
  );
  document
    .querySelectorAll("main > section")
    .forEach((section) => observer.observe(section));
}

const form = document.querySelector("#contact-form");
const submitButton = document.querySelector("#submit-button");
const status = document.querySelector("#form-status");
const fields = [...form.querySelectorAll("input, textarea")];
form.noValidate = true;
submitButton.disabled = false;

function validateField(field) {
  let error = "";
  if (!field.value.trim()) {
    error = formCopy.required[field.name];
  } else if (field.type === "email" && field.validity.typeMismatch) {
    error = formCopy.invalidEmail;
  } else if (field.validity.tooLong) {
    error = formCopy.tooLong(field.maxLength);
  }
  field.setAttribute("aria-invalid", String(Boolean(error)));
  document.getElementById(`${field.id}-error`).textContent = error;
  return !error;
}
fields.forEach((field) => {
  field.addEventListener("blur", () => {
    if (field.value || field.hasAttribute("aria-invalid")) validateField(field);
  });
  field.addEventListener("input", () => {
    if (field.hasAttribute("aria-invalid")) validateField(field);
    status.textContent = "";
    delete status.dataset.state;
  });
});
// Slide the status message in so a repeated result still reads as new feedback.
function showStatus(state, message) {
  status.dataset.state = state;
  status.textContent = message;
  if (reducedMotion.matches || !status.animate) return;
  status.animate(
    [
      { opacity: 0, transform: "translateY(-6px)" },
      { opacity: 1, transform: "translateY(0)" },
    ],
    { duration: 200, easing: "cubic-bezier(.2,.8,.2,1)" },
  );
}
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const results = fields.map(validateField);
  if (results.includes(false)) {
    showStatus("invalid", formCopy.invalid);
    fields[results.indexOf(false)].focus();
    return;
  }
  // Local checks are synchronous. Never simulate a request or claim delivery.
  showStatus("valid", formCopy.valid);
});
document.querySelector("#year").textContent = new Date().getFullYear();

// Animate once when an element enters the viewport. No permanently hidden content.
function configureMotion() {
  revealObserver?.disconnect();
  if (reducedMotion.matches) {
    document.documentElement.classList.remove("motion-ready");
    document.getAnimations().forEach((animation) => animation.cancel());
    return;
  }
  document.documentElement.classList.add("motion-ready");
  if (!("IntersectionObserver" in window)) return;
  revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.animate(
          [
            { opacity: 0.2, transform: "translateY(24px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          { duration: 650, easing: "cubic-bezier(.2,.8,.2,1)" },
        );
        revealObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.1, rootMargin: "0px 0px -32px 0px" },
  );
  document
    .querySelectorAll(
      ".section-heading, .project, .about-grid > div, .about-block, .contact-grid > div, #contact-form",
    )
    .forEach((element) => revealObserver.observe(element));
}
configureMotion();
reducedMotion.addEventListener("change", configureMotion);

function updateLanguageDestination() {
  const switcher = document.querySelector(".language-switch");
  const page = isArabic ? "en.html" : "index.html";
  switcher.href = `${page}${location.hash}`;
}
updateLanguageDestination();
window.addEventListener("hashchange", updateLanguageDestination);

// Storage helpers: storage can be blocked (private mode, strict settings), so
// every read and write is guarded. Without storage, state lasts for this visit.
// `storage` is "localStorage" or "sessionStorage": the getter itself can throw.
function readStore(storage, key) {
  try {
    return window[storage].getItem(key);
  } catch {
    return null;
  }
}
function writeStore(storage, key, value) {
  try {
    if (value === null) window[storage].removeItem(key);
    else window[storage].setItem(key, value);
  } catch {
    // Ignored on purpose: the page keeps working with in-memory state.
  }
}

/* ------------------------------------------------------------------------
 * Visitor greeting (Assignment 3: state management, logic, timer)
 * - The name and visit count persist in localStorage.
 * - sessionStorage marks a tab session as counted, so reloads and language
 *   switches don't add visits.
 * - The greeting depends on the time of day, whether a name is saved, and
 *   whether this is a first or a returning visit.
 * - The timer counts only the time this tab is visible.
 * ---------------------------------------------------------------------- */
const visitorCopy = isArabic
  ? {
      dayPart: { morning: "صباح الخير", afternoon: "مساء الخير", evening: "مساء الخير" },
      firstVisit: (greeting) => `${greeting}! سعيد بزيارتك.`,
      returning: (greeting) => `${greeting}، أهلًا بعودتك!`,
      named: (greeting, name) => `${greeting} يا ⁨${name}⁩!`,
      namedReturning: (greeting, name) =>
        `${greeting} يا ⁨${name}⁩، أهلًا بعودتك!`,
      justSaved: (name) => `تشرفت بمعرفتك يا ⁨${name}⁩!`,
      visit: (count) => `الزيارة رقم ${count}`,
      nameRequired: "يرجى كتابة اسمك أولًا.",
      nameInvalid: "استخدم الحروف والمسافات والشرطة فقط.",
    }
  : {
      dayPart: { morning: "Good morning", afternoon: "Good afternoon", evening: "Good evening" },
      firstVisit: (greeting) => `${greeting}! Glad you stopped by.`,
      returning: (greeting) => `${greeting}, welcome back!`,
      named: (greeting, name) => `${greeting}, ⁨${name}⁩!`,
      namedReturning: (greeting, name) =>
        `${greeting}, ⁨${name}⁩. Welcome back!`,
      justSaved: (name) => `Nice to meet you, ⁨${name}⁩!`,
      visit: (count) => `Visit ${count}`,
      nameRequired: "Please type your name first.",
      nameInvalid: "Use letters, spaces, hyphens or apostrophes only.",
    };

const visitor = document.querySelector("#visitor");
const visitorGreeting = document.querySelector("#visitor-greeting");
const visitorForm = document.querySelector("#visitor-form");
const visitorInput = document.querySelector("#visitor-name");
const visitorError = document.querySelector("#visitor-name-error");
const visitorForget = document.querySelector("#visitor-forget");
const visitTimer = document.querySelector("#visit-timer");
// Letters from any script (Arabic included), then letters, spaces, - or '.
const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M}' -]*$/u;

// Returns { name } when valid, otherwise { error } with the message to show.
function checkVisitorName(value) {
  const name = value.trim().replace(/\s+/g, " ");
  if (!name) return { error: visitorCopy.nameRequired };
  if (name.length > 40 || !NAME_PATTERN.test(name))
    return { error: visitorCopy.nameInvalid };
  return { name };
}

// A stored value is re-validated, so a corrupted key never reaches the page.
function readVisitorName() {
  const result = checkVisitorName(readStore("localStorage", "visitor-name") ?? "");
  return result.name ?? null;
}

function countVisit() {
  const stored = Number.parseInt(readStore("localStorage", "visit-count") ?? "", 10);
  let count = Number.isInteger(stored) && stored > 0 ? stored : 0;
  if (readStore("sessionStorage", "visit-counted") !== "yes") {
    count += 1;
    writeStore("localStorage", "visit-count", String(count));
    writeStore("sessionStorage", "visit-counted", "yes");
  }
  return Math.max(count, 1);
}

function greetingFor(name, visits, justSaved) {
  const hour = new Date().getHours();
  const part = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
  const greeting = visitorCopy.dayPart[part];
  if (justSaved) return visitorCopy.justSaved(name);
  if (name && visits > 1) return visitorCopy.namedReturning(greeting, name);
  if (name) return visitorCopy.named(greeting, name);
  if (visits > 1) return visitorCopy.returning(greeting);
  return visitorCopy.firstVisit(greeting);
}

const visitCount = countVisit();
let visitorName = readVisitorName();

// Show either the name form or the "forget" button, never both.
function renderVisitor(justSaved = false) {
  visitorGreeting.textContent = greetingFor(visitorName, visitCount, justSaved);
  visitorForm.hidden = Boolean(visitorName);
  visitorForget.hidden = !visitorName;
  // Pre-fill the contact form, but never overwrite what the visitor typed.
  const contactName = form.elements.name;
  if (visitorName && !contactName.value) contactName.value = visitorName;
}

visitorForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const result = checkVisitorName(visitorInput.value);
  visitorInput.setAttribute("aria-invalid", String(Boolean(result.error)));
  visitorError.textContent = result.error ?? "";
  if (result.error) {
    visitorInput.focus();
    return;
  }
  visitorName = result.name;
  writeStore("localStorage", "visitor-name", visitorName);
  visitorInput.value = "";
  renderVisitor(true);
  visitorForget.focus();
});
visitorInput.addEventListener("input", () => {
  if (!visitorInput.hasAttribute("aria-invalid")) return;
  visitorInput.removeAttribute("aria-invalid");
  visitorError.textContent = "";
});
visitorForget.addEventListener("click", () => {
  const contactName = form.elements.name;
  if (contactName.value === visitorName) contactName.value = "";
  visitorName = null;
  writeStore("localStorage", "visitor-name", null);
  renderVisitor();
  visitorInput.focus();
});
document.querySelector("#visit-count").textContent = visitorCopy.visit(visitCount);

// Time on page: add up visible stretches so a background tab doesn't count.
let visibleTime = 0;
let visibleSince = document.hidden ? null : performance.now();
function formatDuration(totalSeconds) {
  const pad = (value) => String(value).padStart(2, "0");
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours
    ? `${hours}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
}
function renderTimer() {
  const running = visibleSince === null ? 0 : performance.now() - visibleSince;
  visitTimer.textContent = formatDuration(Math.floor((visibleTime + running) / 1000));
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden && visibleSince !== null) {
    visibleTime += performance.now() - visibleSince;
    visibleSince = null;
  } else if (!document.hidden && visibleSince === null) {
    visibleSince = performance.now();
  }
  renderTimer();
});
setInterval(renderTimer, 1000);

renderVisitor();
visitor.hidden = false;

/* ------------------------------------------------------------------------
 * GitHub repositories (Assignment 3: API integration, filter + sort)
 * Flow: cache check → fetch with timeout → normalize → filter → sort → render.
 * Responses are cached for 15 minutes in localStorage. That keeps the page fast
 * and well under GitHub's 60 requests/hour limit for unauthenticated calls.
 * If a refresh fails, the last saved list is shown with a note.
 * API text is only ever written with textContent, never as HTML.
 * ---------------------------------------------------------------------- */
const GITHUB_USER = "0xffvirus";
const REPO_CACHE_KEY = "github-repos-v1";
const REPO_VIEW_KEY = "github-repo-view";
const REPO_CACHE_TTL = 15 * 60 * 1000;
const REPO_TIMEOUT = 8000;
const REPOS_COLLAPSED = 6;
const REPO_SORTS = ["updated", "created", "stars", "name"];
const locale = isArabic ? "ar-u-nu-latn" : "en";

const repoCopy = isArabic
  ? {
      loading: "جارٍ تحميل المستودعات من GitHub…",
      count: (shown, total) => `المستودعات المعروضة: ${shown} من ${total}`,
      stale: (when) => ` · بيانات محفوظة من ${when}، لتعذّر تحديثها الآن.`,
      updated: (when) => `آخر تحديث ${when}`,
      stars: (count) => `النجوم: ${count}`,
      noDescription: "لا يوجد وصف بعد.",
      other: "أخرى",
      showAll: (total) => `عرض الكل (${total})`,
      showFewer: "عرض أقل",
      justNow: "الآن",
      errors: {
        offline: "يبدو أنك غير متصل بالإنترنت. تحقق من اتصالك ثم حاول مجددًا.",
        timeout: "يستغرق GitHub وقتًا طويلًا للرد. حاول مجددًا بعد قليل.",
        rateLimit: (time) =>
          `تم بلوغ حد الطلبات لدى GitHub. حاول مجددًا بعد الساعة ${time}.`,
        http: (code) => `تعذّر تحميل المستودعات من GitHub الآن (الخطأ ${code}).`,
        network: "تعذّر الوصول إلى GitHub الآن. حاول مجددًا بعد قليل.",
      },
    }
  : {
      loading: "Loading repositories from GitHub…",
      count: (shown, total) =>
        shown === total
          ? `Showing all ${total} repositories`
          : `Showing ${shown} of ${total} repositories`,
      stale: (when) => ` · saved ${when}, because GitHub couldn’t be reached.`,
      updated: (when) => `Updated ${when}`,
      stars: (count) => `${count} ${count === 1 ? "star" : "stars"}`,
      noDescription: "No description yet.",
      other: "Other",
      showAll: (total) => `Show all (${total})`,
      showFewer: "Show fewer",
      justNow: "just now",
      errors: {
        offline: "You seem to be offline. Check your connection and try again.",
        timeout: "GitHub is taking too long to respond. Please try again in a moment.",
        rateLimit: (time) =>
          `GitHub’s hourly request limit was reached. Please try again after ${time}.`,
        http: (code) => `GitHub couldn’t load my repositories right now (error ${code}).`,
        network: "GitHub couldn’t be reached right now. Please try again in a moment.",
      },
    };

const repoTools = document.querySelector("#repo-tools");
const repoLanguage = document.querySelector("#repo-language");
const repoSort = document.querySelector("#repo-sort");
const repoStatus = document.querySelector("#repo-status");
const repoGrid = document.querySelector("#repo-grid");
const repoMore = document.querySelector("#repo-more");
const repoError = document.querySelector("#repo-error");
const relativeTime = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });

// Remembered view: validated, so an unknown sort falls back to the default.
const savedView = (() => {
  try {
    return JSON.parse(readStore("localStorage", REPO_VIEW_KEY)) ?? {};
  } catch {
    return {};
  }
})();
const repoState = {
  repos: [],
  language: typeof savedView.language === "string" ? savedView.language : "all",
  sort: REPO_SORTS.includes(savedView.sort) ? savedView.sort : "updated",
  expanded: false,
  staleSince: null,
};

class GitHubError extends Error {
  constructor(kind, detail) {
    super(kind);
    this.kind = kind;
    this.detail = detail;
  }
}

function timeAgo(date) {
  const seconds = (new Date(date).getTime() - Date.now()) / 1000;
  const units = [
    ["year", 31536000],
    ["month", 2592000],
    ["week", 604800],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size)
      return relativeTime.format(Math.round(seconds / size), unit);
  }
  return repoCopy.justNow;
}

// Keep only the fields the page uses; skip forks, archives and the profile README repo.
function normalizeRepos(data) {
  return data
    .filter(
      (repo) =>
        !repo.fork && !repo.archived && repo.name.toLowerCase() !== GITHUB_USER,
    )
    .map((repo) => ({
      name: repo.name,
      description: repo.description,
      url: repo.html_url,
      language: repo.language,
      stars: repo.stargazers_count,
      updated: repo.pushed_at,
      created: repo.created_at,
    }));
}

async function fetchRepos() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REPO_TIMEOUT);
  try {
    const response = await fetch(
      `https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=pushed`,
      { headers: { Accept: "application/vnd.github+json" }, signal: controller.signal },
    );
    if (!response.ok) {
      const limited =
        [403, 429].includes(response.status) &&
        response.headers.get("x-ratelimit-remaining") === "0";
      if (limited) {
        const reset = Number(response.headers.get("x-ratelimit-reset")) * 1000;
        throw new GitHubError("rateLimit", reset);
      }
      throw new GitHubError("http", response.status);
    }
    const data = await response.json();
    if (!Array.isArray(data)) throw new GitHubError("http", response.status);
    return normalizeRepos(data);
  } catch (error) {
    if (error instanceof GitHubError) throw error;
    if (error.name === "AbortError") throw new GitHubError("timeout");
    throw new GitHubError(navigator.onLine === false ? "offline" : "network");
  } finally {
    clearTimeout(timer);
  }
}

function readRepoCache() {
  try {
    const cache = JSON.parse(readStore("localStorage", REPO_CACHE_KEY));
    return cache && Array.isArray(cache.repos) && Number.isFinite(cache.savedAt)
      ? cache
      : null;
  } catch {
    return null;
  }
}

function errorMessage(error) {
  const { errors } = repoCopy;
  if (error.kind === "rateLimit") {
    const time = Number.isFinite(error.detail) && error.detail > 0
      ? new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(error.detail)
      : "…";
    return errors.rateLimit(time);
  }
  if (error.kind === "http") return errors.http(error.detail);
  return errors[error.kind] ?? errors.network;
}

const languageOf = (repo) => repo.language ?? repoCopy.other;

// Step 1: filter by language. Step 2: sort. Ties fall back to the latest update.
function visibleRepos() {
  const byUpdate = (a, b) => b.updated.localeCompare(a.updated);
  const sorters = {
    updated: byUpdate,
    created: (a, b) => b.created.localeCompare(a.created),
    stars: (a, b) => b.stars - a.stars || byUpdate(a, b),
    name: (a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }),
  };
  return repoState.repos
    .filter(
      (repo) =>
        repoState.language === "all" || languageOf(repo) === repoState.language,
    )
    .sort(sorters[repoState.sort]);
}

// Language options come from the data: most-used first, each with its count.
function renderLanguageOptions() {
  const counts = new Map();
  repoState.repos.forEach((repo) =>
    counts.set(languageOf(repo), (counts.get(languageOf(repo)) ?? 0) + 1),
  );
  const languages = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  if (repoState.language !== "all" && !counts.has(repoState.language))
    repoState.language = "all";
  repoLanguage.replaceChildren(
    repoLanguage.options[0],
    ...languages.map(([language, count]) => new Option(`${language} (${count})`, language)),
  );
  repoLanguage.value = repoState.language;
  repoSort.value = repoState.sort;
}

function textElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function repoCard(repo) {
  const item = textElement("li", "repo-card", "");
  const link = textElement("a", "repo-name", "");
  link.href = repo.url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  const name = document.createElement("bdi");
  name.textContent = repo.name;
  link.append(name, " ");
  const arrow = textElement("span", "", "↗");
  arrow.setAttribute("aria-hidden", "true");
  link.append(arrow);
  const description = textElement(
    "p",
    "repo-description",
    repo.description || repoCopy.noDescription,
  );
  description.dir = "auto";
  const meta = textElement("p", "repo-meta metadata", "");
  const language = textElement("span", "repo-language", languageOf(repo));
  language.dir = "ltr";
  meta.append(language);
  // Zero stars is noise on a personal profile, so the count appears only when earned.
  if (repo.stars > 0) meta.append(textElement("span", "", repoCopy.stars(repo.stars)));
  meta.append(textElement("span", "", repoCopy.updated(timeAgo(repo.updated))));
  item.append(link, description, meta);
  return item;
}

function renderRepos() {
  const list = visibleRepos();
  const shown = repoState.expanded ? list : list.slice(0, REPOS_COLLAPSED);
  repoGrid.replaceChildren(...shown.map(repoCard));
  repoGrid.removeAttribute("aria-busy");
  repoMore.hidden = list.length <= REPOS_COLLAPSED;
  repoMore.textContent = repoState.expanded
    ? repoCopy.showFewer
    : repoCopy.showAll(list.length);
  repoMore.setAttribute("aria-expanded", String(repoState.expanded));
  const stale = repoState.staleSince ? repoCopy.stale(timeAgo(repoState.staleSince)) : "";
  repoStatus.textContent = repoCopy.count(shown.length, list.length) + stale;
}

function showRepos(repos, staleSince = null) {
  repoState.repos = repos;
  repoState.staleSince = staleSince;
  repoError.hidden = true;
  repoTools.hidden = repos.length === 0;
  renderLanguageOptions();
  renderRepos();
}

function showLoading() {
  repoError.hidden = true;
  repoMore.hidden = true;
  repoGrid.setAttribute("aria-busy", "true");
  repoStatus.textContent = repoCopy.loading;
  const skeletons = Array.from({ length: REPOS_COLLAPSED }, () => {
    const item = textElement("li", "repo-card is-skeleton", "");
    item.setAttribute("aria-hidden", "true");
    return item;
  });
  repoGrid.replaceChildren(...skeletons);
}

function showRepoError(error) {
  repoTools.hidden = true;
  repoMore.hidden = true;
  repoGrid.replaceChildren();
  repoGrid.removeAttribute("aria-busy");
  repoStatus.textContent = errorMessage(error);
  repoError.hidden = false;
}

async function loadRepos({ useCache = true } = {}) {
  const cache = readRepoCache();
  if (useCache && cache && Date.now() - cache.savedAt < REPO_CACHE_TTL) {
    showRepos(cache.repos);
    return;
  }
  showLoading();
  try {
    const repos = await fetchRepos();
    writeStore("localStorage", REPO_CACHE_KEY, JSON.stringify({ savedAt: Date.now(), repos }));
    showRepos(repos);
  } catch (error) {
    // Graceful degradation: an old list beats an error when one exists.
    if (cache) showRepos(cache.repos, cache.savedAt);
    else showRepoError(error);
  }
}

function saveRepoView() {
  writeStore(
    "localStorage",
    REPO_VIEW_KEY,
    JSON.stringify({ language: repoState.language, sort: repoState.sort }),
  );
}
repoLanguage.addEventListener("change", () => {
  repoState.language = repoLanguage.value;
  repoState.expanded = false;
  saveRepoView();
  renderRepos();
});
repoSort.addEventListener("change", () => {
  repoState.sort = repoSort.value;
  saveRepoView();
  renderRepos();
});
repoMore.addEventListener("click", () => {
  repoState.expanded = !repoState.expanded;
  renderRepos();
});
document.querySelector("#repo-retry").addEventListener("click", () =>
  loadRepos({ useCache: false }),
);
loadRepos();

// Theme: the inline <head> script already applied the saved or system theme.
// The toggle saves an explicit choice; without one, the page follows the OS.
const themeToggle = document.querySelector(".theme-toggle");
const themeColor = document.querySelector('meta[name="theme-color"]');
const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
// Mirrors --color-canvas per theme. Read from JS rather than computed style:
// Safari can run this deferred script before the stylesheet applies.
const themeCanvas = { light: "#f7f7f7", dark: "#000000" };
let currentTheme = document.documentElement.dataset.theme;

function readSavedTheme() {
  try {
    const saved = localStorage.getItem("theme");
    return saved === "dark" || saved === "light" ? saved : null;
  } catch {
    return null;
  }
}

function applyTheme(theme) {
  currentTheme = theme;
  document.documentElement.dataset.theme = theme;
  themeToggle.setAttribute("aria-pressed", String(theme === "dark"));
  themeColor.content = themeCanvas[theme];
}

themeToggle.addEventListener("click", () => {
  // View Transitions apply the change asynchronously, so read the tracked value.
  const next = currentTheme === "dark" ? "light" : "dark";
  currentTheme = next;
  try {
    localStorage.setItem("theme", next);
  } catch {
    // Storage can be blocked (private mode); the theme still applies for this visit.
  }
  // Cross-fade where View Transitions are supported; otherwise switch instantly.
  if (document.startViewTransition && !reducedMotion.matches)
    document.startViewTransition(() => applyTheme(next));
  else applyTheme(next);
});
systemDark.addEventListener("change", (event) => {
  if (!readSavedTheme()) applyTheme(event.matches ? "dark" : "light");
});
applyTheme(readSavedTheme() ?? (systemDark.matches ? "dark" : "light"));
themeToggle.hidden = false;
