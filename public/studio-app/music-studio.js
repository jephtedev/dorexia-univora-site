(() => {
  "use strict";
  const $ = (selector) => document.querySelector(selector);
  const form = $("#musicBriefForm");
  if (!form) return;
  const STORAGE_KEY = "dorexia.univoraMusicBrief.v1";
  const modeInputs = [...form.querySelectorAll('input[name="musicMode"]')];
  const lyricsWrap = $("#musicLyricsWrap");
  const status = $("#musicBriefStatus");
  const readBrief = () => ({
    product: "UNIVORA Music",
    version: 1,
    mode: form.querySelector('input[name="musicMode"]:checked')?.value || "song",
    prompt: $("#musicPrompt").value.trim(),
    genre: $("#musicGenre").value,
    mood: $("#musicMoodPro").value,
    language: $("#musicLanguagePro").value,
    durationSeconds: Number($("#musicDurationPro").value),
    tempoBpm: Math.max(50, Math.min(200, Number($("#musicTempoPro").value) || 100)),
    vocalStyle: $("#musicVocalStyle").value,
    lyrics: $("#musicLyrics").value.trim(),
    createdAt: new Date().toISOString()
  });
  const syncMode = () => {
    modeInputs.forEach(input => input.closest(".music-mode-option")?.classList.toggle("is-selected", input.checked));
    const instrumental = form.querySelector('input[name="musicMode"]:checked')?.value === "instrumental";
    lyricsWrap.hidden = instrumental;
    $("#musicVocalStyle").disabled = instrumental;
    if (instrumental) $("#musicLanguagePro").value = "instrumental";
    else if ($("#musicLanguagePro").value === "instrumental") $("#musicLanguagePro").value = "fr";
  };
  modeInputs.forEach(input => input.addEventListener("change", syncMode));
  syncMode();
  const engineStatus = document.querySelector(".music-engine-status small");
  if (engineStatus) {
    fetch("/api/music/capabilities", { credentials: "same-origin", headers: { accept: "application/json" } })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (!data || data.product !== "UNIVORA Music") return;
        engineStatus.textContent = data.provider?.generationEnabled
          ? "Moteur musical connecté. Les générations restent soumises aux droits et quotas."
          : "API serveur disponible. Moteur IA non configuré : aucune génération ni dépense.";
      })
      .catch(() => {
        // The static Wix build may not expose the Next.js API; retain the truthful fallback label.
      });
  }
  form.addEventListener("submit", event => {
    event.preventDefault();
    const brief = readBrief();
    if (!brief.prompt) {
      status.textContent = "Décrivez d’abord la musique que vous souhaitez créer.";
      $("#musicPrompt").focus();
      return;
    }
    if (brief.mode === "song" && brief.language === "instrumental") brief.language = "fr";
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(brief));
      status.textContent = "Brief musical enregistré sur cet appareil. La génération audio IA n’est pas encore connectée.";
      status.dataset.state = "saved";
    } catch (error) {
      status.textContent = "Impossible d’enregistrer le brief dans le stockage local de ce navigateur.";
      status.dataset.state = "error";
    }
  });
  $("#exportMusicBrief").addEventListener("click", () => {
    const brief = readBrief();
    if (!brief.prompt) {
      status.textContent = "Ajoutez une description avant d’exporter le brief.";
      $("#musicPrompt").focus();
      return;
    }
    const blob = new Blob([JSON.stringify(brief, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "univora-music-brief.json";
    link.click();
    URL.revokeObjectURL(url);
    status.textContent = "Brief musical exporté en JSON. Aucun audio n’a été généré.";
  });
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved && saved.product === "UNIVORA Music") {
      $("#musicPrompt").value = saved.prompt || "";
      $("#musicGenre").value = saved.genre || "afropop";
      $("#musicMoodPro").value = saved.mood || "joyful";
      $("#musicLanguagePro").value = saved.language || "fr";
      $("#musicDurationPro").value = String(saved.durationSeconds || 120);
      $("#musicTempoPro").value = String(saved.tempoBpm || 100);
      $("#musicVocalStyle").value = saved.vocalStyle || "warm";
      $("#musicLyrics").value = saved.lyrics || "";
      const mode = form.querySelector('input[name="musicMode"][value="' + (saved.mode === "instrumental" ? "instrumental" : "song") + '"]');
      if (mode) mode.checked = true;
      syncMode();
      status.textContent = "Votre dernier brief musical a été restauré depuis cet appareil.";
    }
  } catch (_) {
    status.textContent = "Le stockage local n’est pas disponible. Vous pouvez toujours exporter le brief.";
  }
})();
