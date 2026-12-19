(function () {
  "use strict";

  const files = "abcdefgh";
  const symbols = {
    K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙",
    k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟"
  };
  const names = { k: "king", q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn" };
  const knightSteps = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  const kingSteps = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  const diagonals = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const orthogonals = [[-1, 0], [1, 0], [0, -1], [0, 1]];

  function isWhite(piece) {
    return piece === piece.toUpperCase();
  }

  function square(index) {
    return files[index % 8] + (8 - Math.floor(index / 8));
  }

  function indexOfSquare(name) {
    if (!/^[a-h][1-8]$/.test(name)) return -1;
    return (8 - Number(name[1])) * 8 + files.indexOf(name[0]);
  }

  function parsePosition(fen) {
    const parts = fen.trim().split(/\s+/);
    if (parts.length !== 6 || parts[1] !== "w" || parts[2] !== "-" || parts[3] !== "-") {
      throw new Error("The chess position must be White to move, without castling or en passant.");
    }
    const rows = parts[0].split("/");
    if (rows.length !== 8) throw new Error("The chess position must have eight ranks.");
    const board = [];
    rows.forEach(function (row) {
      let width = 0;
      for (const char of row) {
        if (/^[1-8]$/.test(char)) {
          width += Number(char);
          for (let count = 0; count < Number(char); count += 1) board.push(null);
        } else if (symbols[char]) {
          board.push(char);
          width += 1;
        } else {
          throw new Error("The chess position contains an unknown piece.");
        }
      }
      if (width !== 8) throw new Error("Every chess rank must contain eight squares.");
    });
    if (board.filter(function (piece) { return piece === "K"; }).length !== 1 ||
        board.filter(function (piece) { return piece === "k"; }).length !== 1) {
      throw new Error("The chess position must contain one king of each color.");
    }
    return board;
  }

  function isAttacked(board, target, byWhite) {
    const targetRow = Math.floor(target / 8);
    const targetCol = target % 8;
    for (let from = 0; from < 64; from += 1) {
      const piece = board[from];
      if (!piece || isWhite(piece) !== byWhite) continue;
      const row = Math.floor(from / 8);
      const col = from % 8;
      const dr = targetRow - row;
      const dc = targetCol - col;
      const kind = piece.toLowerCase();
      if (kind === "p" && dr === (byWhite ? -1 : 1) && Math.abs(dc) === 1) return true;
      if (kind === "n" && ((Math.abs(dr) === 2 && Math.abs(dc) === 1) || (Math.abs(dr) === 1 && Math.abs(dc) === 2))) return true;
      if (kind === "k" && Math.max(Math.abs(dr), Math.abs(dc)) === 1) return true;
      const diagonal = Math.abs(dr) === Math.abs(dc) && dr !== 0;
      const straight = (dr === 0) !== (dc === 0);
      if (!((kind === "b" && diagonal) || (kind === "r" && straight) || (kind === "q" && (diagonal || straight)))) continue;
      const stepRow = Math.sign(dr);
      const stepCol = Math.sign(dc);
      let r = row + stepRow;
      let c = col + stepCol;
      let clear = true;
      while (r !== targetRow || c !== targetCol) {
        if (board[r * 8 + c]) { clear = false; break; }
        r += stepRow;
        c += stepCol;
      }
      if (clear) return true;
    }
    return false;
  }

  function applyMove(board, move) {
    const next = board.slice();
    next[move.to] = next[move.from];
    next[move.from] = null;
    return next;
  }

  function legalMoves(board, white) {
    const result = [];
    for (let from = 0; from < 64; from += 1) {
      const piece = board[from];
      if (!piece || isWhite(piece) !== white) continue;
      const row = Math.floor(from / 8);
      const col = from % 8;
      const kind = piece.toLowerCase();
      const candidates = [];
      function add(r, c) {
        if (r < 0 || r > 7 || c < 0 || c > 7) return false;
        const target = board[r * 8 + c];
        if (target && (isWhite(target) === white || target.toLowerCase() === "k")) return false;
        candidates.push({ from: from, to: r * 8 + c });
        return !target;
      }
      if (kind === "p") {
        const direction = white ? -1 : 1;
        const nextRow = row + direction;
        if (nextRow >= 0 && nextRow < 8) {
          if (!board[nextRow * 8 + col]) {
            add(nextRow, col);
            const start = white ? 6 : 1;
            if (row === start && !board[(row + direction * 2) * 8 + col]) add(row + direction * 2, col);
          }
          [-1, 1].forEach(function (offset) {
            const c = col + offset;
            if (c >= 0 && c < 8 && board[nextRow * 8 + c] && isWhite(board[nextRow * 8 + c]) !== white) add(nextRow, c);
          });
        }
      } else {
        let steps;
        if (kind === "n") steps = knightSteps;
        else if (kind === "k") steps = kingSteps;
        else if (kind === "b") steps = diagonals;
        else if (kind === "r") steps = orthogonals;
        else steps = diagonals.concat(orthogonals);
        steps.forEach(function (step) {
          let r = row + step[0];
          let c = col + step[1];
          while (r >= 0 && r < 8 && c >= 0 && c < 8) {
            if (!add(r, c) || kind === "n" || kind === "k") break;
            r += step[0];
            c += step[1];
          }
        });
      }
      candidates.forEach(function (move) {
        if (kind === "p" && (Math.floor(move.to / 8) === 0 || Math.floor(move.to / 8) === 7)) {
          throw new Error("Chess puzzles with pawn promotion are not supported.");
        }
        const next = applyMove(board, move);
        const king = next.indexOf(white ? "K" : "k");
        if (!isAttacked(next, king, !white)) result.push(move);
      });
    }
    return result;
  }

  function moveText(move) {
    return square(move.from) + square(move.to);
  }

  function isMate(board, white) {
    return isAttacked(board, board.indexOf(white ? "K" : "k"), !white) && legalMoves(board, white).length === 0;
  }

  function verify(layer) {
    const board = parsePosition(layer.position);
    const key = legalMoves(board, true).find(function (move) { return moveText(move) === layer.keyMove; });
    if (!key || board[key.to]) throw new Error("The configured key must be a legal, non-capturing move.");
    const afterKey = applyMove(board, key);
    if (isAttacked(afterKey, afterKey.indexOf("k"), true)) throw new Error("The configured key must not give check.");
    const replies = legalMoves(afterKey, false);
    if (!replies.length || !Array.isArray(layer.defenses) || replies.length !== layer.defenses.length) {
      throw new Error("The chess defense table must include every legal Black move exactly once.");
    }
    const seen = new Set();
    layer.defenses.forEach(function (defense) {
      const reply = replies.find(function (move) { return moveText(move) === defense.move; });
      if (!reply || seen.has(defense.move)) throw new Error("A chess defense is illegal or duplicated: " + defense.move);
      seen.add(defense.move);
      const afterReply = applyMove(afterKey, reply);
      const mate = legalMoves(afterReply, true).find(function (move) { return moveText(move) === defense.mate; });
      if (!mate || !isMate(applyMove(afterReply, mate), false)) {
        throw new Error("The configured reply is not checkmate after " + defense.move + ".");
      }
    });
    return board;
  }

  function render(stage, chapter, layer, onSuccess) {
    let initial;
    try {
      initial = verify(layer);
    } catch (error) {
      console.error("Chess puzzle configuration error:", error);
      const message = document.createElement("p");
      message.className = "feedback";
      message.textContent = "The chess puzzle could not be loaded: " + error.message;
      chapter.appendChild(message);
      stage.replaceChildren(chapter);
      return;
    }

    let board = initial.slice();
    let selected = -1;
    let phase = "key";
    let hintLevel = 0;
    let defenseIndex = 0;
    let timer = null;
    let lastMove = null;
    const layout = document.createElement("div");
    layout.className = "chess-layout";
    const boardElement = document.createElement("div");
    boardElement.className = "chess-board";
    boardElement.setAttribute("role", "group");
    boardElement.setAttribute("aria-label", "Chessboard, White at the bottom");
    boardElement.setAttribute("aria-live", "off");
    const panel = document.createElement("div");
    panel.className = "chess-panel";
    const status = document.createElement("p");
    status.className = "chess-status";
    status.setAttribute("role", "status");
    const hint = document.createElement("p");
    hint.className = "chess-hint";
    const successMessage = document.createElement("p");
    successMessage.className = "chess-success-message";
    const actions = document.createElement("div");
    actions.className = "chess-actions";
    const hintButton = document.createElement("button");
    hintButton.type = "button";
    hintButton.className = "button button--ghost";
    const resetButton = document.createElement("button");
    resetButton.type = "button";
    resetButton.className = "button button--ghost";
    resetButton.textContent = "Restart puzzle";
    actions.append(hintButton, resetButton);
    panel.append(status, hint, successMessage, actions);
    layout.append(boardElement, panel);
    chapter.appendChild(layout);

    function draw() {
      const moves = phase === "key" || phase === "mate" ? legalMoves(board, true) : [];
      const destinations = moves.filter(function (move) { return move.from === selected; }).map(function (move) { return move.to; });
      boardElement.replaceChildren();
      for (let index = 0; index < 64; index += 1) {
        const piece = board[index];
        const button = document.createElement("button");
        button.type = "button";
        button.className = "chess-square " + ((Math.floor(index / 8) + index % 8) % 2 ? "chess-square--dark" : "chess-square--light");
        if (index === selected) button.classList.add("is-selected");
        if (destinations.includes(index)) {
          button.classList.add("is-legal");
          if (piece) button.classList.add("is-capture");
        }
        if (lastMove && (lastMove.from === index || lastMove.to === index)) button.classList.add("is-last-move");
        if (phase === "key" && hintLevel >= 2 && index === indexOfSquare(layer.keyMove.slice(0, 2))) button.classList.add("is-hinted");
        const description = piece ? (isWhite(piece) ? "white " : "black ") + names[piece.toLowerCase()] : "empty";
        button.setAttribute("aria-label", square(index) + ", " + description + (destinations.includes(index) ? ", legal move" : ""));
        if (index % 8 === 0 || index >= 56) {
          if (index % 8 === 0) {
            const rank = document.createElement("span");
            rank.className = "chess-coordinate chess-coordinate--rank";
            rank.setAttribute("aria-hidden", "true");
            rank.textContent = String(8 - Math.floor(index / 8));
            button.appendChild(rank);
          }
          if (index >= 56) {
            const file = document.createElement("span");
            file.className = "chess-coordinate chess-coordinate--file";
            file.setAttribute("aria-hidden", "true");
            file.textContent = files[index % 8];
            button.appendChild(file);
          }
        }
        if (piece) {
          const icon = document.createElement("span");
          icon.className = "chess-piece " + (isWhite(piece) ? "chess-piece--white" : "chess-piece--black");
          if (lastMove && lastMove.to === index) icon.classList.add("is-moved");
          icon.setAttribute("aria-hidden", "true");
          icon.textContent = symbols[piece];
          button.appendChild(icon);
        }
        button.addEventListener("click", function () { selectSquare(index); });
        boardElement.appendChild(button);
      }
      hintButton.hidden = phase !== "key";
      hintButton.disabled = hintLevel >= layer.hints.length;
      hintButton.textContent = hintLevel >= layer.hints.length ? "All hints revealed" : "Hint " + (hintLevel + 1) + " of " + layer.hints.length;
    }

    function selectSquare(index) {
      if (phase !== "key" && phase !== "mate") return;
      const moves = legalMoves(board, true);
      const move = moves.find(function (candidate) { return candidate.from === selected && candidate.to === index; });
      if (!move) {
        if (board[index] && isWhite(board[index])) {
          selected = selected === index ? -1 : index;
          draw();
        } else if (selected !== -1) {
          status.textContent = "That piece cannot move there. Choose a highlighted square.";
        }
        return;
      }
      if (phase === "key" && moveText(move) !== layer.keyMove) {
        status.textContent = "A tempting move, but it doesn't force mate in two. Try another.";
        selected = -1;
        draw();
        return;
      }
      const next = applyMove(board, move);
      if (phase === "mate" && !isMate(next, false)) {
        status.textContent = "Not quite checkmate. Look for a move that leaves no escape.";
        selected = -1;
        draw();
        return;
      }
      board = next;
      selected = -1;
      lastMove = move;
      if (phase === "key") {
        phase = "black";
        hint.textContent = "";
        status.textContent = "A quiet move. Black is considering a defense…";
        draw();
        timer = window.setTimeout(function () {
          if (!chapter.isConnected) return;
          const defense = layer.defenses[defenseIndex % layer.defenses.length];
          const reply = legalMoves(board, false).find(function (candidate) { return moveText(candidate) === defense.move; });
          board = applyMove(board, reply);
          lastMove = reply;
          phase = "mate";
          status.textContent = "Black plays " + defense.notation + ". Find checkmate in one.";
          draw();
        }, 700);
      } else {
        phase = "solved";
        status.textContent = layer.success;
        successMessage.textContent = layer.successMessage;
        draw();
        timer = window.setTimeout(function () {
          if (chapter.isConnected) onSuccess();
        }, 2200);
      }
    }

    hintButton.addEventListener("click", function () {
      if (phase !== "key" || hintLevel >= layer.hints.length) return;
      hint.textContent = layer.hints[hintLevel];
      hintLevel += 1;
      draw();
    });
    resetButton.addEventListener("click", function () {
      window.clearTimeout(timer);
      board = initial.slice();
      selected = -1;
      phase = "key";
      hintLevel = 0;
      defenseIndex += 1;
      lastMove = null;
      hint.textContent = "";
      successMessage.textContent = "";
      status.textContent = "White to move. Find the quiet key.";
      draw();
    });
    status.textContent = "White to move. Find the quiet key.";
    draw();
    stage.replaceChildren(chapter);
  }

  window.ChessPuzzle = { render: render };
}());
