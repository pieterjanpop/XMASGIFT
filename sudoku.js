(function () {
  "use strict";

  const config = window.ADVENTURE_CONFIG;
  const units = [];
  for (let row = 0; row < 9; row += 1) {
    units.push(Array.from({ length: 9 }, function (_, column) { return row * 9 + column; }));
  }
  for (let column = 0; column < 9; column += 1) {
    units.push(Array.from({ length: 9 }, function (_, row) { return row * 9 + column; }));
  }
  for (let boxRow = 0; boxRow < 9; boxRow += 3) {
    for (let boxColumn = 0; boxColumn < 9; boxColumn += 3) {
      const box = [];
      for (let row = 0; row < 3; row += 1) {
        for (let column = 0; column < 3; column += 1) {
          box.push((boxRow + row) * 9 + boxColumn + column);
        }
      }
      units.push(box);
    }
  }

  function makeElement(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function readGrid(rows, name) {
    if (!Array.isArray(rows) || rows.length !== 9 || rows.some(function (row) {
      return typeof row !== "string" || !/^[0-9]{9}$/.test(row);
    })) {
      throw new Error(name + " must contain nine rows of nine digits.");
    }
    return rows.join("").split("").map(Number);
  }

  function isValidCompletedGrid(grid) {
    if (grid.length !== 81 || grid.some(function (value) { return value < 1 || value > 9; })) return false;
    return units.every(function (unit) {
      return new Set(unit.map(function (index) { return grid[index]; })).size === 9;
    });
  }

  function candidatesFor(grid, index) {
    const unavailable = new Set();
    units.forEach(function (unit) {
      if (unit.indexOf(index) !== -1) {
        unit.forEach(function (cell) {
          if (grid[cell]) unavailable.add(grid[cell]);
        });
      }
    });
    const candidates = new Set();
    for (let value = 1; value <= 9; value += 1) {
      if (!unavailable.has(value)) candidates.add(value);
    }
    return candidates;
  }

  function countSolutions(source, limit) {
    const grid = source.slice();
    let bestIndex = -1;
    let bestCandidates = null;
    for (let index = 0; index < 81; index += 1) {
      if (grid[index]) continue;
      const candidates = candidatesFor(grid, index);
      if (!candidates.size) return 0;
      if (!bestCandidates || candidates.size < bestCandidates.size) {
        bestIndex = index;
        bestCandidates = candidates;
      }
    }
    if (bestIndex === -1) return 1;
    let total = 0;
    bestCandidates.forEach(function (value) {
      if (total >= limit) return;
      grid[bestIndex] = value;
      total += countSolutions(grid, limit - total);
      grid[bestIndex] = 0;
    });
    return total;
  }

  function conflictingCells(grid) {
    const conflicts = new Set();
    units.forEach(function (unit) {
      const positions = new Map();
      unit.forEach(function (index) {
        if (!grid[index]) return;
        if (!positions.has(grid[index])) positions.set(grid[index], []);
        positions.get(grid[index]).push(index);
      });
      positions.forEach(function (cells) {
        if (cells.length > 1) cells.forEach(function (index) { conflicts.add(index); });
      });
    });
    return conflicts;
  }

  function regionInfo(unitIndex) {
    if (unitIndex < 9) {
      return { label: "row " + (unitIndex + 1), cells: units[unitIndex] };
    }
    if (unitIndex < 18) {
      return { label: "column " + (unitIndex - 8), cells: units[unitIndex] };
    }
    return { label: "box " + (unitIndex - 17), cells: units[unitIndex] };
  }

  function findLogicalMove(grid) {
    if (conflictingCells(grid).size) return null;
    const candidates = new Map();
    for (let index = 0; index < 81; index += 1) {
      if (!grid[index]) {
        const options = candidatesFor(grid, index);
        if (!options.size) return null;
        candidates.set(index, options);
      }
    }

    for (let index = 0; index < 81; index += 1) {
      if (candidates.has(index) && candidates.get(index).size === 1) {
        const regionIndex = units.findIndex(function (unit) { return unit.indexOf(index) !== -1; });
        return {
          index: index,
          value: candidates.get(index).values().next().value,
          region: regionInfo(regionIndex)
        };
      }
    }

    for (let unitIndex = 0; unitIndex < units.length; unitIndex += 1) {
      const unit = units[unitIndex];
      for (let value = 1; value <= 9; value += 1) {
        const places = unit.filter(function (index) {
          return candidates.has(index) && candidates.get(index).has(value);
        });
        if (places.length === 1) {
          return {
            index: places[0],
            value: value,
            region: regionInfo(unitIndex)
          };
        }
      }
    }

    for (let unitIndex = 0; unitIndex < units.length; unitIndex += 1) {
      const unit = units[unitIndex];
      const pairs = new Map();
      unit.forEach(function (index) {
        if (!candidates.has(index) || candidates.get(index).size !== 2) return;
        const pair = Array.from(candidates.get(index)).sort().join("");
        if (!pairs.has(pair)) pairs.set(pair, []);
        pairs.get(pair).push(index);
      });
      const entries = Array.from(pairs.entries());
      for (let pairIndex = 0; pairIndex < entries.length; pairIndex += 1) {
        const pair = entries[pairIndex][0];
        const pairCells = entries[pairIndex][1];
        if (pairCells.length !== 2) continue;
        const pairValues = new Set(pair.split("").map(Number));
        const reduced = new Map();
        unit.forEach(function (index) {
          if (!candidates.has(index) || pairCells.indexOf(index) !== -1) return;
          const remaining = new Set(Array.from(candidates.get(index)).filter(function (value) {
            return !pairValues.has(value);
          }));
          if (remaining.size !== candidates.get(index).size) reduced.set(index, remaining);
        });
        for (const entry of reduced.entries()) {
          if (entry[1].size === 1) {
            return {
              index: entry[0],
              value: entry[1].values().next().value,
              region: regionInfo(unitIndex)
            };
          }
        }
      }
    }
    return null;
  }

  function rowOf(index) { return Math.floor(index / 9); }
  function columnOf(index) { return index % 9; }
  function boxOf(index) { return Math.floor(rowOf(index) / 3) * 3 + Math.floor(columnOf(index) / 3); }

  function cloneNotes(notes) {
    return notes.map(function (cellNotes) { return cellNotes.slice(); });
  }

  function render(stage, chapter, layer, onSuccess) {
    const description = chapter.querySelector(".chapter__description");
    if (description) description.classList.add("sudoku-intro");
    let startingGrid;
    let solution;
    try {
      startingGrid = readGrid(layer.startingGrid, "The starting grid");
      solution = readGrid(layer.solution, "The solution");
      const givensMatch = startingGrid.every(function (value, index) {
        return value === 0 || value === solution[index];
      });
      if (!isValidCompletedGrid(solution) || conflictingCells(startingGrid).size ||
          !givensMatch || countSolutions(startingGrid, 2) !== 1) {
        throw new Error("The configured puzzle must be valid and have exactly one solution.");
      }
    } catch (error) {
      const message = makeElement("p", "feedback", "The Sudoku puzzle could not be loaded: " + error.message);
      chapter.appendChild(message);
      stage.replaceChildren(chapter);
      return;
    }

    const storageKey = config.storageKey + "-sudoku-v1";
    const puzzleSignature = startingGrid.join("");
    const state = {
      values: startingGrid.slice(),
      notes: Array.from({ length: 81 }, function () { return []; }),
      history: [],
      selected: -1,
      noteMode: false,
      completed: false,
      hintStage: 0,
      hintMove: null
    };

    const instruction = makeElement("p", "sudoku-instructions", layer.instructions);
    const layout = makeElement("div", "sudoku-layout");
    const boardWrap = makeElement("div", "sudoku-board-wrap");
    const board = makeElement("div", "sudoku-board");
    board.setAttribute("role", "grid");
    board.setAttribute("aria-label", "Sudoku board, nine rows and nine columns");
    const cells = [];
    const valueNodes = [];
    const noteNodes = [];
    const numberButtons = [];
    for (let index = 0; index < 81; index += 1) {
      const cell = makeElement("button", "sudoku-cell");
      cell.type = "button";
      cell.setAttribute("role", "gridcell");
      const value = makeElement("span", "sudoku-cell__value");
      value.setAttribute("aria-hidden", "true");
      const notes = makeElement("span", "sudoku-cell__notes");
      notes.setAttribute("aria-hidden", "true");
      for (let note = 1; note <= 9; note += 1) {
        const noteNode = makeElement("span", "sudoku-cell__note", String(note));
        noteNode.style.gridRow = String(Math.ceil(note / 3));
        noteNode.style.gridColumn = String((note - 1) % 3 + 1);
        notes.appendChild(noteNode);
      }
      cell.append(value, notes);
      cell.addEventListener("click", function () {
        state.selected = index;
        draw();
      });
      board.appendChild(cell);
      cells.push(cell);
      valueNodes.push(value);
      noteNodes.push(notes);
    }
    boardWrap.appendChild(board);

    const panel = makeElement("div", "sudoku-panel");
    const progress = makeElement("p", "sudoku-progress");
    const status = makeElement("p", "sudoku-status");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    const numberPad = makeElement("div", "sudoku-number-pad");
    numberPad.setAttribute("aria-label", "Sudoku number pad");
    for (let value = 1; value <= 9; value += 1) {
      const numberButton = makeElement("button", "sudoku-number", String(value));
      numberButton.type = "button";
      numberButton.setAttribute("aria-label", "Enter " + value);
      numberButton.addEventListener("click", function () { enterNumber(value); });
      numberPad.appendChild(numberButton);
      numberButtons.push(numberButton);
    }
    const actions = makeElement("div", "sudoku-actions");
    const undoButton = makeElement("button", "button button--ghost sudoku-action", "Undo");
    const eraseButton = makeElement("button", "button button--ghost sudoku-action", "Erase");
    const notesButton = makeElement("button", "button button--ghost sudoku-action", "Notes");
    const resetButton = makeElement("button", "button button--ghost sudoku-action", "Reset puzzle");
    [undoButton, eraseButton, notesButton, resetButton].forEach(function (action) {
      action.type = "button";
      actions.appendChild(action);
    });
    const hintButton = makeElement("button", "button button--primary sudoku-hint-button", "Hint 1 of 3");
    hintButton.type = "button";
    const hintText = makeElement("p", "sudoku-hint");
    const completePanel = makeElement("div", "sudoku-completion");
    completePanel.append(
      makeElement("p", "sudoku-completion__message", layer.success),
      makeElement("p", "sudoku-completion__prompt", layer.nextChallenge)
    );
    const continueButton = makeElement("button", "button button--primary sudoku-continue", layer.continueButton);
    continueButton.type = "button";
    completePanel.appendChild(continueButton);
    panel.append(progress, status, numberPad, actions, hintButton, hintText, completePanel);
    layout.append(boardWrap, panel);
    chapter.append(instruction, layout);

    function sanitizeValues(source) {
      if (!Array.isArray(source) || source.length !== 81) return startingGrid.slice();
      return source.map(function (value, index) {
        if (startingGrid[index]) return startingGrid[index];
        return Number.isInteger(value) && value >= 1 && value <= 9 ? value : 0;
      });
    }

    function sanitizeNotes(source, values) {
      return Array.from({ length: 81 }, function (_, index) {
        if (startingGrid[index] || values[index] || !Array.isArray(source && source[index])) return [];
        return Array.from(new Set(source[index].filter(function (value) {
          return Number.isInteger(value) && value >= 1 && value <= 9;
        }))).sort();
      });
    }

    function readSnapshot(snapshot) {
      if (!snapshot || !Array.isArray(snapshot.values)) return null;
      const values = sanitizeValues(snapshot.values);
      return { values: values, notes: sanitizeNotes(snapshot.notes, values) };
    }

    function restore() {
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
        if (!saved || saved.puzzle !== puzzleSignature) return;
        state.values = sanitizeValues(saved.values);
        state.notes = sanitizeNotes(saved.notes, state.values);
        state.history = Array.isArray(saved.history) ? saved.history.map(readSnapshot).filter(Boolean).slice(-100) : [];
        state.completed = state.values.every(function (value, index) { return value === solution[index]; });
        const move = findLogicalMove(state.values);
        if (move && move.index === saved.hintIndex && move.value === saved.hintValue) {
          state.hintMove = move;
          state.hintStage = Number.isInteger(saved.hintStage) ? Math.min(2, Math.max(0, saved.hintStage)) : 0;
        }
      } catch (error) {
        status.textContent = "Saved Sudoku progress couldn't be read; a fresh board is ready.";
      }
    }

    function save() {
      try {
        localStorage.setItem(storageKey, JSON.stringify({
          puzzle: puzzleSignature,
          values: state.values,
          notes: state.notes,
          history: state.history.slice(-100),
          completed: state.completed,
          hintStage: state.hintStage,
          hintIndex: state.hintMove ? state.hintMove.index : -1,
          hintValue: state.hintMove ? state.hintMove.value : 0
        }));
      } catch (error) {
        status.textContent = "Sudoku progress couldn't be saved in this browser.";
      }
    }

    function progressText() {
      const filled = state.values.reduce(function (total, value, index) {
        return total + (!startingGrid[index] && value ? 1 : 0);
      }, 0);
      const empty = startingGrid.filter(function (value) { return value === 0; }).length;
      progress.textContent = "Progress: " + filled + " / " + empty + " empty cells filled";
    }

    function draw() {
      const conflicts = conflictingCells(state.values);
      const selectedValue = state.selected >= 0 ? state.values[state.selected] : 0;
      const selectedRow = state.selected >= 0 ? rowOf(state.selected) : -1;
      const selectedColumn = state.selected >= 0 ? columnOf(state.selected) : -1;
      const selectedBox = state.selected >= 0 ? boxOf(state.selected) : -1;
      for (let index = 0; index < 81; index += 1) {
        const cell = cells[index];
        const value = state.values[index];
        cell.classList.toggle("is-given", Boolean(startingGrid[index]));
        cell.classList.toggle("has-value", Boolean(value));
        cell.classList.toggle("is-selected", index === state.selected);
        cell.classList.toggle("is-peer", state.selected >= 0 &&
          (rowOf(index) === selectedRow || columnOf(index) === selectedColumn || boxOf(index) === selectedBox));
        cell.classList.toggle("is-match", Boolean(selectedValue) && value === selectedValue);
        cell.classList.toggle("is-conflict", conflicts.has(index));
        cell.classList.toggle("is-hinted", Boolean(state.hintMove) && state.hintStage >= 2 && state.hintMove.index === index);
        cell.classList.toggle("in-hint-region", Boolean(state.hintMove) && state.hintStage === 1 &&
          state.hintMove.region.cells.indexOf(index) !== -1);
        valueNodes[index].textContent = value ? String(value) : "";
        valueNodes[index].hidden = !value;
        noteNodes[index].hidden = Boolean(value);
        const noteLabels = [];
        for (let note = 1; note <= 9; note += 1) {
          const noteNode = noteNodes[index].children[note - 1];
          const present = state.notes[index].indexOf(note) !== -1;
          noteNode.classList.toggle("has-note", present);
          noteNode.hidden = !present;
          if (present) noteLabels.push(note);
        }
        const description = "Row " + (rowOf(index) + 1) + ", column " + (columnOf(index) + 1) +
          (value ? ", " + value : ", empty") + (startingGrid[index] ? ", given" : "") +
          (noteLabels.length ? ", notes " + noteLabels.join(", ") : "") +
          (conflicts.has(index) ? ", conflicting number" : "");
        cell.setAttribute("aria-label", description);
      }
      const selectedIsEditable = state.selected >= 0 && !startingGrid[state.selected] && !state.completed;
      numberButtons.forEach(function (numberButton) {
        numberButton.disabled = !selectedIsEditable;
      });
      undoButton.disabled = !state.history.length || state.completed;
      eraseButton.disabled = !selectedIsEditable;
      notesButton.disabled = state.completed;
      notesButton.classList.toggle("is-active", state.noteMode);
      notesButton.setAttribute("aria-pressed", String(state.noteMode));
      hintButton.disabled = state.completed;
      hintButton.textContent = state.hintStage === 0 ? "Hint 1 of 3" :
        state.hintStage === 1 ? "Hint 2 of 3" : "Hint 3 of 3";
      completePanel.hidden = !state.completed;
      board.classList.toggle("is-complete", state.completed);
      progressText();
    }

    function recordHistory() {
      state.history.push({ values: state.values.slice(), notes: cloneNotes(state.notes) });
      if (state.history.length > 100) state.history.shift();
    }

    function clearHint() {
      state.hintMove = null;
      state.hintStage = 0;
      hintText.textContent = "";
    }

    function checkCompletion() {
      const full = state.values.every(function (value) { return value !== 0; });
      if (!full) {
        state.completed = false;
        return false;
      }
      state.completed = state.values.every(function (value, index) { return value === solution[index]; });
      return true;
    }

    function enterNumber(value) {
      if (state.selected < 0 || state.completed || startingGrid[state.selected]) return;
      const index = state.selected;
      if (state.noteMode && state.values[index]) {
        status.textContent = "Erase this number before adding candidate notes.";
        return;
      }
      recordHistory();
      if (state.noteMode) {
        const currentNotes = state.notes[index];
        const position = currentNotes.indexOf(value);
        if (position === -1) currentNotes.push(value);
        else currentNotes.splice(position, 1);
        currentNotes.sort();
        status.textContent = "Candidate note " + value + (position === -1 ? " added." : " erased.") + " You can change it anytime.";
      } else {
        state.values[index] = value;
        state.notes[index] = [];
        clearHint();
        const conflicts = conflictingCells(state.values);
        status.textContent = conflicts.size
          ? "Those numbers conflict in a row, column, or 3×3 box."
          : "Number entered. Keep following the clues.";
        if (checkCompletion()) {
          if (state.completed) status.textContent = "Every number is in its place.";
          else status.textContent = "Every cell is filled, but the grid isn't solved yet. Revisit your deductions.";
        }
      }
      checkCompletion();
      draw();
      save();
    }

    function eraseSelected() {
      if (state.selected < 0 || startingGrid[state.selected] || state.completed) return;
      const index = state.selected;
      if (!state.values[index] && !state.notes[index].length) return;
      recordHistory();
      state.values[index] = 0;
      state.notes[index] = [];
      state.completed = false;
      clearHint();
      status.textContent = "Cell erased.";
      draw();
      save();
    }

    function undo() {
      if (!state.history.length || state.completed) return;
      const previous = state.history.pop();
      state.values = previous.values;
      state.notes = previous.notes;
      state.completed = false;
      clearHint();
      status.textContent = "Your previous move has been undone.";
      draw();
      save();
    }

    function showHint() {
      if (state.completed) return;
      if (!state.hintMove) {
        if (conflictingCells(state.values).size || countSolutions(state.values, 2) !== 1) {
          status.textContent = "This board has a contradiction. Undo or erase a number before asking for a hint.";
          return;
        }
        state.hintMove = findLogicalMove(state.values);
        if (!state.hintMove) {
          status.textContent = "There isn't a safe logical hint in this position. Undo or erase an entry and try again.";
          return;
        }
      }
      if (state.hintStage === 0) {
        state.hintStage = 1;
        hintText.textContent = "Focus on " + state.hintMove.region.label + ".";
        status.textContent = "A little nudge, without giving the answer away.";
      } else if (state.hintStage === 1) {
        state.hintStage = 2;
        hintText.textContent = "This empty cell can be deduced by logic.";
        status.textContent = "The highlighted cell is the one to work on.";
      } else {
        const move = state.hintMove;
        const number = move.value;
        recordHistory();
        state.values[move.index] = number;
        state.notes[move.index] = [];
        checkCompletion();
        clearHint();
        status.textContent = "Hint revealed: row " + (rowOf(move.index) + 1) + ", column " +
          (columnOf(move.index) + 1) + " is " + number + ".";
        draw();
        save();
        return;
      }
      draw();
      save();
    }

    function resetPuzzle() {
      state.values = startingGrid.slice();
      state.notes = Array.from({ length: 81 }, function () { return []; });
      state.history = [];
      state.completed = false;
      state.noteMode = false;
      clearHint();
      status.textContent = "The Sudoku is ready for a fresh start.";
      draw();
      save();
    }

    undoButton.addEventListener("click", undo);
    eraseButton.addEventListener("click", eraseSelected);
    notesButton.addEventListener("click", function () {
      state.noteMode = !state.noteMode;
      status.textContent = state.noteMode ? "Notes mode is on. Choose a number to pencil it in." : "Notes mode is off.";
      draw();
      save();
    });
    resetButton.addEventListener("click", resetPuzzle);
    hintButton.addEventListener("click", showHint);
    continueButton.addEventListener("click", function () {
      if (state.completed) onSuccess();
    });
    chapter.addEventListener("keydown", function (event) {
      if (/^[1-9]$/.test(event.key)) {
        event.preventDefault();
        enterNumber(Number(event.key));
      } else if (event.key === "Backspace" || event.key === "Delete") {
        event.preventDefault();
        eraseSelected();
      } else if (event.key.toLowerCase() === "n") {
        event.preventDefault();
        notesButton.click();
      } else if (state.selected >= 0 && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].indexOf(event.key) !== -1) {
        event.preventDefault();
        const row = rowOf(state.selected);
        const column = columnOf(state.selected);
        if (event.key === "ArrowUp") state.selected = ((row + 8) % 9) * 9 + column;
        if (event.key === "ArrowDown") state.selected = ((row + 1) % 9) * 9 + column;
        if (event.key === "ArrowLeft") state.selected = row * 9 + (column + 8) % 9;
        if (event.key === "ArrowRight") state.selected = row * 9 + (column + 1) % 9;
        draw();
        cells[state.selected].focus({ preventScroll: true });
      }
    });

    restore();
    if (state.completed) status.textContent = "You've solved it. Your next challenge is waiting.";
    draw();
    stage.replaceChildren(chapter);
  }

  function clearProgress() {
    localStorage.removeItem(config.storageKey + "-sudoku-v1");
  }

  window.SudokuPuzzle = { render: render, clearProgress: clearProgress };
}());
