/* UNIVORA Studio — garde éditoriale locale DORÉXIA UNIVORA™ */
(() => {
  "use strict";

  const RULES = [
    {
      label: "contenu d’horreur",
      pattern: /\b(horreur|horrifique|epouvante|terreur|gore|slasher|film d['’ ]horreur|serie d['’ ]horreur|horror|horror movie|horror series|torture|zombie)\b/i
    },
    {
      label: "nudite ou contenu pornographique / sexuel",
      pattern: /\b(porn(?:o|ographie|ographique)?|pornographic|nudité|nu(e|es|s)?|naked|nudity|topless|sexe|sexuel(le|s)?|sexual|erotique|erotique|erotic|explicit|strip[- ]?tease|prostitution|adult content|contenu sexuel)\b/i
    },
    {
      label: "contenu centré sur la guerre",
      pattern: /\b(guerre(s)?|war(fare)?|bataille rangée|champ de bataille|soldat(s)?|armee(s)?|militaire(s)?|bombardement(s)?|invasion(s)?|massacre(s)?|war movie|war series|film de guerre|serie de guerre|arme(s) de guerre)\b/i
    }
  ];

  const BLOCKED_ACTIONS = new Set([
    "projectForm",
    "episodeForm",
    "sceneForm",
    "timelineClipForm",
    "musicBriefForm"
  ]);

  const ACTION_BUTTONS = new Set([
    "timelineRender",
    "exportProject",
    "composeMusic",
    "downloadMusic",
    "renderPoster",
    "downloadPoster",
    "speakText",
    "exportMusicBrief"
  ]);

  function collectFormText(form) {
    if (!form) return "";
    return [...form.querySelectorAll("input:not([type=hidden]), textarea")]
      .map((field) => field.value || "")
      .join(" ");
  }

  function collectActiveProjectText() {
    const detail = document.querySelector("#detail.active");
    if (!detail) return "";
    return detail.innerText || detail.textContent || "";
  }

  function collectActionText(target) {
    const form = target.closest("form");
    const currentForm = collectFormText(form);
    const activeProject = collectActiveProjectText();
    const voice = document.querySelector("#voiceText")?.value || "";
    const poster = [
      document.querySelector("#posterTitle")?.value || "",
      document.querySelector("#posterSubtitle")?.value || ""
    ].join(" ");
    return [currentForm, activeProject, voice, poster].join(" ");
  }

  function findViolation(text) {
    const normalized = String(text || "").normalize("NFD").replace(/[\\u0300-\\u036f]/g, "");
    return RULES.find((rule) => rule.pattern.test(normalized));
  }

  function showBlockedMessage(rule) {
    const message =
      "Création bloquée par la charte éditoriale DORÉXIA UNIVORA™. " +
      "UNIVORA Studio ne produit pas de contenus d’horreur, de nudité ou à caractère pornographique/sexuel, " +
      "ni de films ou séries centrés sur la guerre. " +
      "Choisissez une idée éducative, familiale, positive et constructive.";
    window.alert(message + (rule ? "\n\nMotif détecté : " + rule.label + "." : ""));
  }

  function insertPolicyNotice() {
    const home = document.querySelector("#home .hero");
    if (home && !document.querySelector("#editorialPolicyNotice")) {
      const notice = document.createElement("aside");
      notice.id = "editorialPolicyNotice";
      notice.className = "editorial-policy-notice";
      notice.setAttribute("role", "note");
      notice.style.cssText = "display:flex;gap:14px;align-items:flex-start;margin:18px 0 28px;padding:18px 20px;border:1px solid #806b32;border-radius:14px;background:linear-gradient(120deg,#172f49,#0b192c);color:#edf2f7;box-shadow:0 12px 28px #020a1330";
      notice.innerHTML =
        '<span class="editorial-policy-mark">✦</span>' +
        '<div><strong>Notre charte de création</strong>' +
        '<p>Des œuvres éducatives, familiales et positives. Horreur, nudité, pornographie, contenu sexuel et films ou séries centrés sur la guerre sont exclus.</p>' +
        '<small>Créer pour instruire, inspirer et faire grandir l’humanité.</small>' +
        '<small style="display:block;margin-top:7px;color:#aebdcb">Les médias importés restent à contrôler manuellement dans cette version.</small></div>';
      home.insertAdjacentElement("afterend", notice);
    }

    const creator = document.querySelector("#projectForm");
    if (creator && !document.querySelector("#editorialPolicyHint")) {
      const hint = document.createElement("p");
      hint.id = "editorialPolicyHint";
      hint.className = "editorial-policy-hint";
      hint.style.cssText = "margin:0 0 14px;padding:12px 14px;border-left:3px solid #d4af37;background:#132a42;color:#dce5f0;font-size:12px;line-height:1.6;border-radius:0 8px 8px 0";
      hint.textContent = "Chaque projet doit respecter la charte familiale, éducative et constructive de DORÉXIA UNIVORA™.";
      creator.insertAdjacentElement("beforebegin", hint);
    }
  }

  document.addEventListener("submit", (event) => {
    if (!BLOCKED_ACTIONS.has(event.target?.id)) return;
    const violation = findViolation(collectActionText(event.target));
    if (violation) {
      event.preventDefault();
      event.stopImmediatePropagation();
      showBlockedMessage(violation);
    }
  }, true);

  document.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button || !ACTION_BUTTONS.has(button.id)) return;
    const violation = findViolation(collectActionText(button));
    if (violation) {
      event.preventDefault();
      event.stopImmediatePropagation();
      showBlockedMessage(violation);
    }
  }, true);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", insertPolicyNotice, { once: true });
  } else {
    insertPolicyNotice();
  }
})();
