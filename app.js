(function () {
  "use strict";

  const config = window.ADVENTURE_CONFIG;
  const stage = document.getElementById("stage");
  const progressLabel = document.getElementById("progress-label");
  const progressFill = document.getElementById("progress-fill");
  const toast = document.getElementById("toast");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const state = {
    current: 0,
    started: false,
    completed: new Set(),
    quizIndex: 0,
    stars: new Set(),
    sequence: [],
    noCount: 0,
    toastTimer: null
  };
  const noExcuses = [
    "The no button has suddenly remembered an appointment.",
    "It says it needs a moment to think about this.",
    "It has fled to reconsider its life choices.",
    "Okay, we both know how this ends."
  ];

  if (!config || !Array.isArray(config.layerOrder) || !config.layers) {
    throw new Error("Adventure configuration is missing or invalid.");
  }

  function getLayer() {
    return config.layers[config.layerOrder[state.current]];
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function button(text, className, action) {
    const node = element("button", "button " + (className || "button--primary"), text);
    node.type = "button";
    if (action) node.addEventListener("click", action);
    return node;
  }

  function createChapter(layer, centered) {
    const chapter = element("article", "chapter" + (centered ? " chapter--center" : ""));
    if (layer.type === "quiz" || layer.type === "reveal" || layer.type === "sudoku" || layer.type === "imagePuzzle") chapter.classList.add("chapter--wide");
    if (layer.eyebrow) chapter.appendChild(element("div", "chapter__eyebrow", layer.eyebrow));
    if (layer.title) chapter.appendChild(element("h1", "", layer.title));
    if (layer.description) chapter.appendChild(element("p", "chapter__description", layer.description));
    return chapter;
  }

  function save() {
    try {
      localStorage.setItem(config.storageKey, JSON.stringify({
        current: state.current,
        started: state.started,
        layerOrder: config.layerOrder,
        completedLayers: Array.from(state.completed)
      }));
    } catch (error) {
      showToast("Progress couldn't be saved in this browser.");
    }
  }

  function restore() {
    try {
      const saved = JSON.parse(localStorage.getItem(config.storageKey) || "null");
      const previousOrder = saved && Array.isArray(saved.layerOrder)
        ? saved.layerOrder
        : ["invitation", "password", "memories", "treasure", "chess", "date", "reveal"];
      if (saved && Number.isInteger(saved.current) && saved.current >= 0 && saved.current < previousOrder.length) {
        const completed = new Set((Array.isArray(saved.completedLayers) ? saved.completedLayers : previousOrder.slice(0, saved.current)).map(function (id) {
          return id === "final-puzzle" ? "chess" : id;
        }));
        if (completed.has("imagePuzzle") && !window.ImagePuzzle.isCompleted(config.layers.imagePuzzle, showToast)) {
          completed.delete("imagePuzzle");
        }
        state.completed = completed;
        const next = config.layerOrder.findIndex(function (id) { return !completed.has(id); });
        state.current = next >= 0 ? next : config.layerOrder.length - 1;
        state.started = Boolean(saved.started);
        save();
      }
    } catch (error) {
      showToast("Saved progress couldn't be read, so this adventure starts fresh.");
    }
  }

  function updateProgress() {
    const total = config.layerOrder.length;
    const complete = state.started ? state.current : 0;
    progressLabel.textContent = state.started ? "chapter " + Math.min(state.current + 1, total) + " of " + total : "a little mystery";
    progressFill.style.width = (total && state.started ? (complete + 1) / total * 100 : 0) + "%";
    document.title = config.siteTitle || "A Little Elsewhere";
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 2800);
  }

  function advance() {
    state.completed.add(config.layerOrder[state.current]);
    const next = config.layerOrder.findIndex(function (id) { return !state.completed.has(id); });
    state.current = next >= 0 ? next : config.layerOrder.length - 1;
    state.quizIndex = 0;
    state.stars.clear();
    state.sequence = [];
    save();
    render();
  }

  function startAdventure() {
    state.started = true;
    state.current = 0;
    save();
    render();
  }

  function renderIntro() {
    const intro = config.intro;
    const chapter = element("article", "chapter chapter--center");
    const orbit = element("div", "intro-orbit");
    orbit.setAttribute("aria-hidden", "true");
    if (config.images.opening) {
      orbit.style.backgroundImage = "linear-gradient(rgba(23,23,43,.35), rgba(23,23,43,.35)), url(" + JSON.stringify(config.images.opening) + ")";
      orbit.style.backgroundSize = "cover";
      orbit.style.backgroundPosition = "center";
    }
    orbit.appendChild(element("span", "intro-orbit__star", "✧"));
    orbit.appendChild(element("span", "intro-orbit__dot", "✦"));
    chapter.appendChild(orbit);
    chapter.appendChild(element("div", "chapter__eyebrow", "A note for " + config.name));
    chapter.appendChild(element("h1", "", intro.greeting));
    chapter.appendChild(element("div", "rule"));
    intro.lines.forEach(function (line) {
      chapter.appendChild(element("p", "chapter__description", line));
    });
    const buttonRow = element("div", "button-row");
    buttonRow.appendChild(button(intro.button, "button--primary", startAdventure));
    chapter.appendChild(buttonRow);
    stage.replaceChildren(chapter);
  }

  function renderInvitation(layer) {
    const chapter = createChapter(layer, false);
    const card = element("div", "note-card");
    card.appendChild(element("p", "note-card__question", "A note addressed to " + config.name));
    card.appendChild(element("p", "body-copy", "The envelope is sealed with one tiny star. It looks official. It is almost certainly not."));
    const buttonRow = element("div", "button-row");
    buttonRow.appendChild(button(layer.button, "button--primary", advance));
    card.appendChild(buttonRow);
    chapter.appendChild(card);
    stage.replaceChildren(chapter);
  }

  function renderPassword(layer) {
    const chapter = createChapter(layer, false);
    const card = element("div", "note-card");
    card.appendChild(element("p", "note-card__question note-card__question--riddle", layer.question));
    let solved = false;
    const form = element("form", "");
    const input = element("input", "text-input");
    input.type = "text";
    input.name = "answer";
    input.autocomplete = "off";
    input.placeholder = "Your mysterious answer…";
    input.setAttribute("aria-label", "Answer to the question");
    const feedback = element("p", "feedback");
    feedback.setAttribute("aria-live", "polite");
    form.append(input, feedback);
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (solved) return;
      const answer = input.value.trim().toLowerCase();
      const expected = [layer.answer].concat(layer.acceptedAnswers || []);
      if (answer && expected.some(function (value) { return answer === String(value).trim().toLowerCase(); })) {
        solved = true;
        input.readOnly = true;
        submit.disabled = true;
        feedback.textContent = layer.success;
        celebrate(24);
        window.setTimeout(function () {
          if (chapter.isConnected) advance();
        }, 1400);
      } else {
        const messages = layer.wrongAnswers || ["Not quite. Try again, detective."];
        feedback.textContent = messages[Math.floor(Math.random() * messages.length)];
        input.select();
      }
    });
    const buttonRow = element("div", "button-row");
    const submit = button("Submit answer", "button--primary");
    submit.type = "submit";
    buttonRow.appendChild(submit);
    form.appendChild(buttonRow);
    card.appendChild(form);
    const hintButton = element("button", "hint-button", "I would like a hint");
    hintButton.type = "button";
    hintButton.setAttribute("aria-expanded", "false");
    hintButton.setAttribute("aria-controls", "riddle-hint");
    const hint = element("p", "hint-text hint-text--riddle");
    hint.id = "riddle-hint";
    hint.hidden = true;
    hintButton.addEventListener("click", function () {
      hint.hidden = !hint.hidden;
      hint.textContent = hint.hidden ? "" : layer.hint;
      hintButton.setAttribute("aria-expanded", String(!hint.hidden));
      hintButton.textContent = hint.hidden ? "I would like a hint" : "Hide hint";
    });
    card.append(hintButton, hint);
    chapter.appendChild(card);
    stage.replaceChildren(chapter);
    input.focus({ preventScroll: true });
  }

  function renderQuiz(layer) {
    const chapter = createChapter(layer, false);
    const questions = layer.questions;
    if (!Array.isArray(questions) || !questions.length) {
      chapter.appendChild(element("p", "feedback", "Add at least one quiz question in config.js to continue."));
      stage.replaceChildren(chapter);
      return;
    }
    const question = questions[state.quizIndex];
    const progress = element("div", "quiz-progress");
    progress.setAttribute("aria-label", "Question " + (state.quizIndex + 1) + " of " + questions.length);
    questions.forEach(function (_, index) {
      const marker = element("span", index < state.quizIndex ? "is-done" : (index === state.quizIndex ? "is-active" : ""));
      progress.appendChild(marker);
    });
    chapter.appendChild(progress);
    chapter.appendChild(element("h2", "serif", question.question));
    const grid = element("div", "choice-grid");
    const feedback = element("p", "feedback");
    feedback.setAttribute("aria-live", "polite");
    question.answers.forEach(function (answer, index) {
      const choice = element("button", "choice-card", answer);
      choice.type = "button";
      choice.addEventListener("click", function () {
        if (index === question.correct) {
          choice.classList.add("is-right");
          feedback.textContent = state.quizIndex === questions.length - 1 ? layer.success : "That's the one. Filed under: very us.";
          window.setTimeout(function () {
            if (state.quizIndex < questions.length - 1) {
              state.quizIndex += 1;
              render();
            } else {
              advance();
            }
          }, 800);
        } else {
          choice.classList.add("is-wrong");
          feedback.textContent = "Not that one. Our research remains inconclusive. Try again!";
          window.setTimeout(function () { choice.classList.remove("is-wrong"); }, 450);
        }
      });
      grid.appendChild(choice);
    });
    chapter.append(grid, feedback);
    stage.replaceChildren(chapter);
  }

  function renderDate(layer) {
    const chapter = createChapter(layer, true);
    const card = element("div", "date-card");
    const reaction = element("p", "date-reaction");
    reaction.setAttribute("aria-live", "polite");
    const yesButton = button(layer.yes, "button--primary date-card__yes", function () {
      reaction.textContent = layer.yesMessage;
      celebrate();
      window.setTimeout(advance, 1350);
    });
    const noButton = button(layer.no, "button--ghost date-card__no", function () {
      state.noCount += 1;
      reaction.textContent = noExcuses[Math.min(state.noCount - 1, noExcuses.length - 1)];
      const bounds = card.getBoundingClientRect();
      const buttonBounds = noButton.getBoundingClientRect();
      const maxX = Math.max(0, bounds.width - buttonBounds.width - 12);
      const maxY = Math.max(0, bounds.height - buttonBounds.height - 12);
      noButton.classList.add("is-running");
      noButton.style.left = Math.round(Math.random() * maxX) + "px";
      noButton.style.top = Math.round(Math.random() * maxY) + "px";
      if (state.noCount > 2) noButton.textContent = "Still no? 🤨";
      if (state.noCount > 4) {
        noButton.textContent = "Okay, okay 😅";
        noButton.style.transform = "scale(.78)";
      }
    });
    card.append(yesButton, noButton);
    chapter.append(card, reaction);
    const buttonRow = element("div", "button-row");
    buttonRow.appendChild(button("Fine, I accept this extremely charming date", "button--ghost", function () {
      reaction.textContent = layer.yesMessage;
      celebrate();
      window.setTimeout(advance, 900);
    }));
    chapter.appendChild(buttonRow);
    stage.replaceChildren(chapter);
  }

  function renderTreasure(layer) {
    const chapter = createChapter(layer, false);
    const board = element("div", "treasure-board");
    board.appendChild(element("p", "treasure-board__copy", "Psst. The stars have hidden in plain sight. Find all four and the next page is yours."));
    const count = element("p", "treasure-count", "0 / 4 stars found");
    const stars = ["✦", "✧", "✶", "✴"];
    stars.forEach(function (symbol, index) {
      const star = element("button", "hidden-star hidden-star--" + (index + 1), symbol);
      star.type = "button";
      star.setAttribute("aria-label", "Find hidden star " + (index + 1));
      star.addEventListener("click", function () {
        if (state.stars.has(index)) return;
        state.stars.add(index);
        star.classList.add("is-found");
        star.textContent = "♥";
        count.textContent = state.stars.size + " / 4 stars found";
        if (state.stars.size === stars.length) {
          count.textContent = layer.success;
          celebrate(24);
          window.setTimeout(advance, 1100);
        }
      });
      board.appendChild(star);
    });
    chapter.append(board, count);
    stage.replaceChildren(chapter);
  }

  function renderSequence(layer) {
    const chapter = createChapter(layer, false);
    const slots = element("div", "sequence-slots");
    slots.setAttribute("aria-label", "Your selected moon sequence");
    const feedback = element("p", "sequence-feedback");
    feedback.setAttribute("aria-live", "polite");
    function updateSlots() {
      slots.replaceChildren();
      layer.solution.forEach(function (_, index) {
        const slot = element("span", state.sequence[index] !== undefined ? "is-filled" : "", state.sequence[index] !== undefined ? layer.symbols[state.sequence[index]] : "·");
        slots.appendChild(slot);
      });
    }
    const choices = element("div", "sequence-lock");
    layer.symbols.forEach(function (symbol, index) {
      const choice = element("button", "phase-button", symbol);
      choice.type = "button";
      choice.setAttribute("aria-label", "Choose moon phase " + (index + 1));
      choice.addEventListener("click", function () {
        if (state.sequence.length >= layer.solution.length) return;
        state.sequence.push(index);
        feedback.textContent = "";
        updateSlots();
        if (state.sequence.length === layer.solution.length) {
          const correct = state.sequence.every(function (value, position) {
            return value === layer.solution[position];
          });
          if (correct) {
            feedback.textContent = layer.success;
            celebrate(36);
            window.setTimeout(advance, 1400);
          } else {
            feedback.textContent = "The moon is still a little scrambled. Clear the sequence and try again.";
          }
        }
      });
      choices.appendChild(choice);
    });
    const reset = button("Clear sequence", "button--ghost", function () {
      state.sequence = [];
      feedback.textContent = "";
      updateSlots();
    });
    updateSlots();
    chapter.append(slots, choices, feedback, reset);
    stage.replaceChildren(chapter);
  }

  function renderReveal(layer) {
    const chapter = createChapter(layer, true);
    const scene = element("div", "gift-scene");
    scene.setAttribute("aria-label", "A wrapped gift");
    ["✦", "✧", "✶"].forEach(function (symbol, index) {
      const spark = element("span", "gift-scene__spark gift-scene__spark--" + (index + 1), symbol);
      spark.setAttribute("aria-hidden", "true");
      scene.appendChild(spark);
    });
    if (config.images.gift) {
      scene.style.backgroundImage = "linear-gradient(rgba(23,23,43,.4), rgba(23,23,43,.35)), url(" + JSON.stringify(config.images.gift) + ")";
      scene.style.backgroundSize = "cover";
      scene.style.backgroundPosition = "center";
    }
    const box = element("div", "gift-box");
    box.setAttribute("aria-hidden", "true");
    box.appendChild(element("span", "gift-bow"));
    scene.appendChild(box);
    const openButton = button(layer.giftButton, "button--primary", function () {
      if (openButton.disabled) return;
      openButton.disabled = true;
      box.classList.add("is-open");
      celebrate(48);
      window.setTimeout(function () {
        scene.hidden = true;
        openButton.hidden = true;
        content.classList.add("is-visible");
        content.setAttribute("aria-hidden", "false");
      }, 700);
    });
    const content = element("div", "reveal-content");
    content.setAttribute("aria-hidden", "true");
    content.appendChild(element("div", "chapter__eyebrow", layer.eyebrow));
    content.appendChild(element("h1", "", layer.title));
    layer.message.forEach(function (line) {
      content.appendChild(element("p", "chapter__description", line));
    });
    content.appendChild(element("div", "rule"));
    content.appendChild(element("h2", "present-title", "❤️ " + layer.present + " ❤️"));
    const details = element("div", "gift-details");
    [
      ["Where", layer.location],
      ["When", layer.date],
      ["Time", layer.time],
      ["A little extra", layer.details]
    ].forEach(function (detail) {
      const item = element("div", "gift-detail");
      item.append(element("span", "gift-detail__label", detail[0]), element("span", "gift-detail__value", detail[1]));
      details.appendChild(item);
    });
    content.append(details, element("p", "signoff", layer.signoff));
    chapter.append(scene, openButton, content);
    stage.replaceChildren(chapter);
  }

  function render() {
    updateProgress();
    if (!state.started) {
      renderIntro();
      return;
    }
    const layer = getLayer();
    if (!layer) throw new Error("No layer configuration found for " + config.layerOrder[state.current]);
    switch (layer.type) {
      case "invitation": renderInvitation(layer); break;
      case "password": renderPassword(layer); break;
      case "quiz": renderQuiz(layer); break;
      case "date": renderDate(layer); break;
      case "treasure": renderTreasure(layer); break;
      case "sequence": renderSequence(layer); break;
      case "imagePuzzle": window.ImagePuzzle.render(stage, createChapter(layer, false), layer, function () {
        advance();
      }, function () { celebrate(48); }, showToast); break;
      case "sudoku": window.SudokuPuzzle.render(stage, createChapter(layer, false), layer, function () {
        celebrate(48);
        advance();
      }); break;
      case "chess": window.ChessPuzzle.render(stage, createChapter(layer, false), layer, function () {
        celebrate(36);
        advance();
      }); break;
      case "reveal": renderReveal(layer); break;
      default: throw new Error("Unsupported layer type: " + layer.type);
    }
  }

  function celebrate(count) {
    if (reducedMotion || (config.animations && (config.animations.enabled === false || config.animations.confetti === false))) return;
    const pieces = count || 28;
    const colors = ["#f6b6a9", "#f6d69b", "#fff7ec", "#c5a5d8"];
    for (let index = 0; index < pieces; index += 1) {
      const confetti = element("i", "confetti");
      confetti.style.left = Math.random() * 100 + "vw";
      confetti.style.backgroundColor = colors[index % colors.length];
      confetti.style.setProperty("--drift", (Math.random() * 180 - 90) + "px");
      confetti.style.animationDelay = Math.random() * .6 + "s";
      document.body.appendChild(confetti);
      window.setTimeout(function () { confetti.remove(); }, 3400);
    }
  }

  function restart() {
    if ((state.started || state.current > 0) && !window.confirm("Start the adventure over? Your current place will be forgotten.")) return;
    state.current = 0;
    state.started = false;
    state.completed.clear();
    state.quizIndex = 0;
    state.stars.clear();
    state.sequence = [];
    state.noCount = 0;
    try {
      window.SudokuPuzzle.clearProgress();
    } catch (error) {
      showToast("Sudoku progress couldn't be cleared in this browser.");
    }
    try {
      window.ImagePuzzle.clearProgress();
    } catch (error) {
      showToast("Image puzzle progress couldn't be cleared in this browser.");
    }
    try {
      localStorage.removeItem(config.storageKey);
    } catch (error) {
      showToast("Couldn't clear saved progress in this browser.");
    }
    render();
  }

  document.getElementById("site-title").textContent = config.siteTitle || "A Little Elsewhere";
  document.documentElement.style.setProperty("--night", config.colors.background);
  document.documentElement.style.setProperty("--rose", config.colors.accent);
  document.documentElement.style.setProperty("--gold", config.colors.highlight);
  if (config.animations && config.animations.enabled === false) document.body.classList.add("motion-disabled");
  document.getElementById("restart-button").addEventListener("click", restart);
  document.querySelector(".wordmark").addEventListener("click", function (event) {
    event.preventDefault();
    restart();
  });
  restore();
  render();
}());
