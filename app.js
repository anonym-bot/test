/* ========= Config =========
   Du brauchst einen Backend-Endpunkt, um Mails + Fotos wirklich zu senden.
   Optionen:
   - eigener Endpoint (z.B. /api/offer via Node/PHP)
   - Formspree (ohne eigene Server-Logik) -> Endpoint eintragen
   - EmailJS (Clientseitig, aber mit Limits)
*/
const FORM_ENDPOINT = ""; // z.B. "https://formspree.io/f/DEINCODE" oder "/api/offer"

document.addEventListener("DOMContentLoaded", () => {
  setupMobileNav();
  setupDropdowns();
  setupAccordion();
  setupTestimonials();
  setupOfferForm();
});

/* ===== Mobile Nav ===== */
function setupMobileNav(){
  const toggle = document.getElementById("navToggle");
  const panel = document.getElementById("navPanel");
  if(!toggle || !panel) return;

  toggle.addEventListener("click", () => {
    const open = panel.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
  });

  // close on link click (mobile)
  panel.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if(!a) return;

    // If anchor link on same page, close menu
    if (a.getAttribute("href")?.startsWith("#")) {
      panel.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    }
  });

  // ESC closes
  document.addEventListener("keydown", (e) => {
    if(e.key === "Escape"){
      panel.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      closeAllDropdowns();
    }
  });
}

/* ===== Dropdowns ===== */
function setupDropdowns(){
  const dropdowns = document.querySelectorAll("[data-dropdown]");
  dropdowns.forEach(dd => {
    const btn = dd.querySelector(".dropdown__btn");
    if(!btn) return;

    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const isOpen = dd.classList.contains("is-open");
      closeAllDropdowns();
      dd.classList.toggle("is-open", !isOpen);
      btn.setAttribute("aria-expanded", String(!isOpen));
    });
  });

  // click outside closes
  document.addEventListener("click", (e) => {
    const inside = e.target.closest("[data-dropdown]") || e.target.closest("#navPanel") || e.target.closest("#navToggle");
    if(!inside) closeAllDropdowns();
  });
}

function closeAllDropdowns(){
  document.querySelectorAll("[data-dropdown].is-open").forEach(dd => {
    dd.classList.remove("is-open");
    const btn = dd.querySelector(".dropdown__btn");
    if(btn) btn.setAttribute("aria-expanded", "false");
  });
}

/* ===== Accordion (FAQ) ===== */
function setupAccordion(){
  const root = document.querySelector("[data-accordion]");
  if(!root) return;

  root.addEventListener("click", (e) => {
    const btn = e.target.closest(".accBtn");
    if(!btn) return;

    const item = btn.closest(".accItem");
    const panel = item?.querySelector(".accPanel");
    const icon = btn.querySelector(".accIcon");
    if(!panel) return;

    const open = btn.getAttribute("aria-expanded") === "true";
    // close others
    root.querySelectorAll(".accBtn[aria-expanded='true']").forEach(b => {
      if(b === btn) return;
      b.setAttribute("aria-expanded", "false");
      const i = b.querySelector(".accIcon");
      if(i) i.textContent = "+";
      const it = b.closest(".accItem");
      const p = it?.querySelector(".accPanel");
      if(p){ p.hidden = true; }
    });

    btn.setAttribute("aria-expanded", String(!open));
    if(icon) icon.textContent = open ? "+" : "–";
    panel.hidden = open;
  });
}

/* ===== Testimonials slider ===== */
function setupTestimonials(){
  const track = document.getElementById("testimonialTrack");
  if(!track) return;

  document.querySelectorAll("[data-slide]").forEach(btn => {
    btn.addEventListener("click", () => {
      const dir = btn.getAttribute("data-slide");
      const amount = Math.min(track.clientWidth * 0.9, 420);
      track.scrollBy({ left: dir === "next" ? amount : -amount, behavior: "smooth" });
    });
  });
}

/* ===== Offer form ===== */
function setupOfferForm(){
  const form = document.getElementById("offerForm");
  const photos = document.getElementById("photos");
  const list = document.getElementById("fileList");
  const note = document.getElementById("formNote");

  if(!form) return;

  if(photos && list){
    photos.addEventListener("change", () => {
      list.innerHTML = "";
      const files = Array.from(photos.files || []);
      if(files.length === 0) return;

      files.forEach(f => {
        const li = document.createElement("li");
        li.textContent = `${f.name} (${formatBytes(f.size)})`;
        list.appendChild(li);
      });
    });
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearNote(note);

    const data = new FormData(form);

    // Basic validation
    const requiredIds = ["name","email","phone","zip","message"];
    const missing = requiredIds.filter(id => {
      const el = document.getElementById(id);
      return !el || !String(el.value || "").trim();
    });

    if(missing.length){
      showNote(note, "Bitte füllen Sie alle Pflichtfelder (*) aus.", "warn");
      focusFirstMissing(missing);
      return;
    }

    // File size check (frontend)
    const maxPerFile = 10 * 1024 * 1024; // 10MB
    const files = Array.from((photos && photos.files) ? photos.files : []);
    const tooBig = files.find(f => f.size > maxPerFile);
    if(tooBig){
      showNote(note, `Die Datei "${tooBig.name}" ist zu groß. Bitte max. 10 MB pro Foto.`, "warn");
      return;
    }

    // If no endpoint configured -> demo mode (shows success message)
    if(!FORM_ENDPOINT){
      showNote(
        note,
        "Demo-Modus: Formular ist lokal validiert. Für echtes Senden bitte FORM_ENDPOINT in app.js setzen (z.B. Formspree oder eigener /api/offer Endpoint).",
        "ok"
      );
      form.reset();
      if(list) list.innerHTML = "";
      return;
    }

    // Real submit
    try{
      const res = await fetch(FORM_ENDPOINT, {
        method: "POST",
        body: data
      });

      if(!res.ok){
        throw new Error(`Server antwortete mit ${res.status}`);
      }

      showNote(note, "Danke! Anfrage wurde gesendet. Wir melden uns innerhalb eines Werktags.", "ok");
      form.reset();
      if(list) list.innerHTML = "";
    }catch(err){
      showNote(note, "Senden fehlgeschlagen. Bitte versuchen Sie es erneut oder kontaktieren Sie uns telefonisch.", "warn");
      console.error(err);
    }
  });
}

function showNote(node, text, type){
  if(!node) return;
  node.classList.remove("is-ok","is-warn");
  node.textContent = text;
  node.classList.add(type === "ok" ? "is-ok" : "is-warn");
}

function clearNote(node){
  if(!node) return;
  node.classList.remove("is-ok","is-warn");
  node.textContent = "";
}

function focusFirstMissing(ids){
  for(const id of ids){
    const el = document.getElementById(id);
    if(el){
      el.focus();
      return;
    }
  }
}

function formatBytes(bytes){
  if(bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const v = bytes / Math.pow(k, i);
  return `${v.toFixed(i === 0 ? 0 : 1)} ${sizes[i]}`;
}
