(function () {
  "use strict";

  const storageKey = window.ADVENTURE_CONFIG.storageKey + "-image-puzzle-v1";

  function makeElement(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function validConfig(layer) {
    return layer && typeof layer.image === "string" && layer.image.trim() &&
      Number.isInteger(layer.rows) && layer.rows >= 3 && layer.rows <= 5 &&
      layer.rows === layer.columns;
  }

  function signature(layer) {
    return JSON.stringify([layer.image, layer.rows, layer.columns]);
  }

  function solved(pieces) {
    return pieces.every(function (piece, index) { return piece === index; });
  }

  function readProgress(layer, notify) {
    if (!validConfig(layer)) return null;
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
      if (!saved || saved.signature !== signature(layer)) return null;
      const count = layer.rows * layer.columns;
      if (!Array.isArray(saved.pieces) || saved.pieces.length !== count ||
          new Set(saved.pieces).size !== count ||
          saved.pieces.some(function (piece) { return !Number.isInteger(piece) || piece < 0 || piece >= count; }) ||
          typeof saved.completed !== "boolean" || saved.completed !== solved(saved.pieces)) {
        notify("Saved image puzzle progress was invalid and will start fresh.");
        return null;
      }
      return saved;
    } catch (error) {
      notify("Image puzzle progress couldn't be read in this browser.");
      return null;
    }
  }

  function shuffle(count) {
    const pieces = Array.from({ length: count }, function (_, index) { return index; });
    for (let index = count - 1; index > 0; index -= 1) {
      const other = Math.floor(Math.random() * (index + 1));
      [pieces[index], pieces[other]] = [pieces[other], pieces[index]];
    }
    if (solved(pieces)) [pieces[0], pieces[1]] = [pieces[1], pieces[0]];
    return pieces;
  }

  function render(stage, chapter, layer, onContinue, celebrate, notify) {
    chapter.appendChild(makeElement("p", "image-puzzle__instructions", layer.instructions));
    if (!validConfig(layer)) {
      chapter.appendChild(makeElement("p", "feedback", "Set an image path and matching rows and columns of 3, 4, or 5 in the image puzzle configuration."));
      stage.replaceChildren(chapter);
      return;
    }

    const loading = makeElement("p", "image-puzzle__status", "Getting your picture ready…");
    chapter.appendChild(loading);
    stage.replaceChildren(chapter);
    const image = new Image();
    image.onload = function () {
      if (!chapter.isConnected) return;
      if (!image.naturalWidth || !image.naturalHeight) {
        loading.textContent = "This image has no usable dimensions. Please choose another image in the configuration.";
        return;
      }
      loading.remove();
      start(image.naturalWidth / image.naturalHeight);
    };
    image.onerror = function () {
      if (chapter.isConnected) loading.textContent = "The puzzle image couldn't be loaded. Check its path in config.js and refresh.";
    };
    image.src = layer.image;

    function start(ratio) {
      const count = layer.rows * layer.columns;
      const saved = readProgress(layer, notify);
      let pieces = saved ? saved.pieces.slice() : shuffle(count);
      let completed = saved ? saved.completed : false;
      let selected = null;
      let hintStep = 0;
      let hintedPiece = null;
      let previewTimer = null;
      const board = makeElement("div", "image-puzzle__board");
      board.style.aspectRatio = image.naturalWidth + " / " + image.naturalHeight;
      board.style.width = "min(100%, 560px, " + (ratio * 65) + "vh)";
      board.style.gridTemplateColumns = "repeat(" + layer.columns + ", minmax(0, 1fr))";
      board.style.gridTemplateRows = "repeat(" + layer.rows + ", minmax(0, 1fr))";
      board.setAttribute("aria-label", "Picture puzzle. Select two pieces to swap them.");
      const progress = makeElement("p", "image-puzzle__progress");
      progress.setAttribute("aria-live", "polite");
      const status = makeElement("p", "image-puzzle__status", "Tap or click two pieces to swap them.");
      status.setAttribute("aria-live", "polite");
      const controls = makeElement("div", "image-puzzle__controls");
      const completion = makeElement("div", "image-puzzle__completion");
      completion.hidden = true;
      completion.append(
        makeElement("p", "image-puzzle__success", layer.success),
        makeElement("p", "", layer.nextChallenge)
      );
      const next = makeElement("button", "button button--primary", layer.continueButton);
      next.type = "button";
      next.addEventListener("click", onContinue);
      completion.appendChild(next);

      const tiles = Array.from({ length: count }, function (_, index) {
        const tile = makeElement("button", "image-puzzle__piece");
        tile.type = "button";
        tile.addEventListener("click", function () { select(index); });
        board.appendChild(tile);
        return tile;
      });
      const preview = makeElement("img", "image-puzzle__preview");
      preview.src = layer.image;
      preview.alt = "The completed picture";
      preview.hidden = true;
      board.appendChild(preview);

      function save() {
        try {
          localStorage.setItem(storageKey, JSON.stringify({
            signature: signature(layer),
            pieces: pieces,
            completed: completed
          }));
        } catch (error) {
          notify("Image puzzle progress couldn't be saved in this browser.");
        }
      }

      function showPreview() {
        window.clearTimeout(previewTimer);
        preview.hidden = false;
        previewTimer = window.setTimeout(function () {
          if (!completed) preview.hidden = true;
        }, 2500);
      }

      function draw(moved) {
        const correct = pieces.filter(function (piece, index) { return piece === index; }).length;
        progress.textContent = correct + " / " + count + " pieces in place";
        tiles.forEach(function (tile, index) {
          const piece = pieces[index];
          const row = Math.floor(piece / layer.columns);
          const column = piece % layer.columns;
          tile.style.backgroundImage = "url(" + JSON.stringify(layer.image) + ")";
          tile.style.backgroundSize = (layer.columns * 100) + "% " + (layer.rows * 100) + "%";
          tile.style.backgroundPosition = (column * 100 / (layer.columns - 1)) + "% " + (row * 100 / (layer.rows - 1)) + "%";
          tile.classList.toggle("is-selected", selected === index);
          tile.classList.toggle("is-hint-piece", hintStep >= 2 && piece === hintedPiece);
          tile.classList.toggle("is-hint-destination", hintStep >= 3 && index === hintedPiece);
          tile.classList.remove("is-placed");
          if (moved && moved.indexOf(index) !== -1 && piece === index) {
            void tile.offsetWidth;
            tile.classList.add("is-placed");
          }
          tile.setAttribute("aria-label", "Position row " + (Math.floor(index / layer.columns) + 1) + ", column " + (index % layer.columns + 1) + (piece === index ? ", correctly placed" : "") + (selected === index ? ", selected" : ""));
          tile.setAttribute("aria-pressed", String(selected === index));
          tile.disabled = completed;
        });
        board.classList.toggle("is-complete", completed);
        preview.hidden = !completed;
        completion.hidden = !completed;
        controls.hidden = completed;
      }

      function select(index) {
        if (completed) return;
        if (selected === null) {
          selected = index;
          status.textContent = "Now choose another piece to swap.";
          draw();
        } else if (selected === index) {
          selected = null;
          status.textContent = "Selection cleared. Choose two pieces to swap.";
          draw();
        } else {
          const first = selected;
          [pieces[first], pieces[index]] = [pieces[index], pieces[first]];
          selected = null;
          hintStep = 0;
          hintedPiece = null;
          window.clearTimeout(previewTimer);
          completed = solved(pieces);
          status.textContent = completed ? "The picture is complete!" : "Lovely! Choose two pieces to swap.";
          save();
          draw([first, index]);
          if (completed) celebrate();
        }
      }

      function addControl(label, action) {
        const control = makeElement("button", "button button--ghost image-puzzle__control", label);
        control.type = "button";
        control.addEventListener("click", action);
        controls.appendChild(control);
      }

      function restart() {
        pieces = shuffle(count);
        completed = false;
        selected = null;
        hintStep = 0;
        hintedPiece = null;
        window.clearTimeout(previewTimer);
        status.textContent = "A fresh mix! Choose two pieces to swap.";
        save();
        draw();
      }

      addControl("Shuffle", restart);
      addControl("Reset", restart);
      if (layer.showPreview) addControl("Preview", function () {
        status.textContent = "Here's the whole picture for a moment.";
        showPreview();
      });
      if (layer.enableHints) addControl("Hint", function () {
        hintStep = Math.min(hintStep + 1, 3);
        if (hintStep === 1) {
          status.textContent = "First, a little look at the whole picture.";
          showPreview();
        } else {
          if (hintedPiece === null) hintedPiece = pieces.find(function (piece, index) { return piece !== index; });
          status.textContent = hintStep === 2 ? "The glowing piece belongs somewhere else." : "Move the glowing piece to the outlined destination.";
          draw();
        }
      });

      chapter.append(progress, board, status, controls, completion);
      if (!saved) save();
      draw();
    }
  }

  window.ImagePuzzle = {
    render: render,
    isCompleted: function (layer, notify) {
      const saved = readProgress(layer, notify);
      return Boolean(saved && saved.completed);
    },
    clearProgress: function () { localStorage.removeItem(storageKey); }
  };
}());
