// Simple Dictionary App using https://api.dictionaryapi.dev

(function () {
  const API_URL = "https://api.dictionaryapi.dev/api/v2/entries/en/";

  const form = document.getElementById("searchForm");
  const input = document.getElementById("query");
  const messageEl = document.getElementById("message");

  const card = document.getElementById("resultCard");
  const wordText = document.getElementById("wordText");
  const phoneticEl = document.getElementById("phonetic");
  const posEl = document.getElementById("partOfSpeech");
  const defEl = document.getElementById("definition");
  const exampleEl = document.getElementById("example");
  const synonymsBlock = document.getElementById("synonymsBlock");
  const synonymsEl = document.getElementById("synonyms");
  const playAudioBtn = document.getElementById("playAudio");

  let currentAudio = null;

  const STORAGE_KEY = "dictionary.lastWord";

  function setMessage(text, isError = false) {
    messageEl.textContent = text || "";
    messageEl.classList.toggle("error", !!isError);
  }

  function setLoading(isLoading) {
    if (isLoading) {
      setMessage("Searching…");
      form.querySelector("button").disabled = true;
    } else {
      form.querySelector("button").disabled = false;
    }
  }

  function renderResult(entry, originalWord) {
    if (!entry) {
      card.classList.add("hidden");
      setMessage("No definitions found.", true);
      return;
    }

    const word = entry.word || originalWord;
    wordText.textContent = word;

    // phonetic
    const phon =
      entry.phonetic ||
      (Array.isArray(entry.phonetics) &&
        entry.phonetics.find((p) => p.text)?.text) ||
      "";
    phoneticEl.textContent = phon || "";

    // part of speech + definition + example
    const meaningEntry =
      entry.meanings && entry.meanings.length ? entry.meanings[0] : null;

    if (meaningEntry) {
      posEl.textContent = meaningEntry.partOfSpeech || "";

      const def =
        meaningEntry.definitions && meaningEntry.definitions.length
          ? meaningEntry.definitions[0]
          : null;

      defEl.textContent = def?.definition || "No definition available.";
      exampleEl.textContent =
        def && def.example
          ? `"${def.example}"`
          : "No example sentence available.";
    } else {
      posEl.textContent = "";
      defEl.textContent = "No definition available.";
      exampleEl.textContent = "No example sentence available.";
    }

    // synonyms
    synonymsEl.innerHTML = "";
    let synonyms = [];

    if (meaningEntry && Array.isArray(meaningEntry.synonyms)) {
      synonyms = meaningEntry.synonyms.slice(0, 10);
    }

    if (synonyms.length) {
      synonymsBlock.style.display = "";
      synonyms.forEach((s) => {
        const chip = document.createElement("span");
        chip.textContent = s;
        synonymsEl.appendChild(chip);
      });
    } else {
      synonymsBlock.style.display = "none";
    }

    // audio
    currentAudio = null;
    if (Array.isArray(entry.phonetics)) {
      const phonWithAudio = entry.phonetics.find((p) => p.audio);
      if (phonWithAudio && phonWithAudio.audio) {
        currentAudio = new Audio(phonWithAudio.audio);
      }
    }
    playAudioBtn.disabled = !currentAudio;

    card.classList.remove("hidden");
    setMessage("");
  }

  async function searchWord(word) {
    const query = word.trim();
    if (!query) return;

    setLoading(true);
    card.classList.add("hidden");
    currentAudio = null;
    playAudioBtn.disabled = true;

    try {
      const res = await fetch(API_URL + encodeURIComponent(query));
      if (!res.ok) {
        // 404 npr: Word not found
        setMessage("Word not found.", true);
        card.classList.add("hidden");
        return;
      }

      const data = await res.json();
      if (!Array.isArray(data) || !data.length) {
        setMessage("No definitions found.", true);
        card.classList.add("hidden");
        return;
      }

      renderResult(data[0], query);

      try {
        localStorage.setItem(STORAGE_KEY, query);
      } catch (_) {}
    } catch (err) {
      console.error(err);
      setMessage("Network error. Please try again.", true);
      card.classList.add("hidden");
    } finally {
      setLoading(false);
    }
  }

  // Submit
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    searchWord(input.value);
  });

  // Enter on load – focus
  input.addEventListener("focus", () => {
    messageEl.textContent = "";
    messageEl.classList.remove("error");
  });

  // Play audio
  playAudioBtn.addEventListener("click", () => {
    if (!currentAudio) return;
    currentAudio.currentTime = 0;
    currentAudio.play().catch(() => {});
  });
    // Klik na synonym chip -> nova pretraga te riječi
  synonymsEl.addEventListener("click", (e) => {
    const chip = e.target.closest("span");
    if (!chip) return;
    const word = chip.textContent.trim();
    if (!word) return;

    input.value = word;
    searchWord(word);
  });

  // Init – load last word if postoji
  (function init() {
    try {
      const last = localStorage.getItem(STORAGE_KEY);
      if (last) {
        input.value = last;
        searchWord(last);
      }
    } catch (_) {
      // ignore
    }
  })();
})();