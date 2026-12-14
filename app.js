const chess = new Chess();
const boardEl = document.getElementById("board");
const statusEl = document.getElementById("status");
let selected = null;
let legalTargets = new Set();
let thinking = false;

const unicode = {
  wK: "♔", wQ: "♕", wR: "♖", wB: "♗", wN: "♘", wP: "♙",
  bK: "♚", bQ: "♛", bR: "♜", bB: "♝", bN: "♞", bP: "♟",
};

const values = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

function sqName(r, c) {
  return "abcdefgh"[c] + (8 - r);
}

function evalBoard() {
  let score = 0;
  const b = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = b[r][c];
      if (!p) continue;
      const v = values[p.type] + (p.type === "p" ? (p.color === "w" ? 6 - r : r - 1) : 0);
      score += p.color === "w" ? v : -v;
    }
  }
  return score;
}

function minimax(depth, alpha, beta, maximizing) {
  if (depth === 0 || chess.game_over()) return evalBoard();
  const moves = chess.moves({ verbose: true });
  if (maximizing) {
    let best = -Infinity;
    for (const m of moves) {
      chess.move(m);
      best = Math.max(best, minimax(depth - 1, alpha, beta, false));
      chess.undo();
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  }
  let best = Infinity;
  for (const m of moves) {
    chess.move(m);
    best = Math.min(best, minimax(depth - 1, alpha, beta, true));
    chess.undo();
    beta = Math.min(beta, best);
    if (beta <= alpha) break;
  }
  return best;
}

function engineMove() {
  const moves = chess.moves({ verbose: true });
  if (!moves.length) return;
  let best = null;
  let bestScore = Infinity;
  for (const m of moves) {
    chess.move(m);
    const score = minimax(2, -Infinity, Infinity, true);
    chess.undo();
    if (score < bestScore) {
      bestScore = score;
      best = m;
    }
  }
  if (best) chess.move(best);
}

function setStatus() {
  if (chess.in_checkmate()) {
    statusEl.textContent = chess.turn() === "w" ? "Engine wins" : "You win";
  } else if (chess.in_draw()) statusEl.textContent = "Draw";
  else if (thinking) statusEl.textContent = "Engine thinking…";
  else if (chess.in_check()) statusEl.textContent = "Check — your move";
  else statusEl.textContent = "Your move (White)";
}

function render() {
  boardEl.innerHTML = "";
  boardEl.classList.toggle("busy", thinking);
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const name = sqName(r, c);
      const sq = document.createElement("div");
      sq.className = `sq ${(r + c) % 2 ? "dark" : "light"}`;
      if (selected === name) sq.classList.add("selected");
      if (legalTargets.has(name)) sq.classList.add("dest");
      const p = board[r][c];
      if (p) sq.textContent = unicode[p.color + p.type.toUpperCase()];
      sq.addEventListener("click", () => onClick(name));
      boardEl.appendChild(sq);
    }
  }
  setStatus();
}

function afterPlayer() {
  if (chess.game_over()) {
    render();
    return;
  }
  thinking = true;
  render();
  setTimeout(() => {
    engineMove();
    thinking = false;
    selected = null;
    legalTargets = new Set();
    render();
  }, 80);
}

function onClick(name) {
  if (thinking || chess.turn() !== "w" || chess.game_over()) return;
  if (selected) {
    const tryMove = chess.move({ from: selected, to: name, promotion: "q" });
    selected = null;
    legalTargets = new Set();
    if (!tryMove) {
      pick(name);
      return;
    }
    render();
    afterPlayer();
    return;
  }
  pick(name);
}

function pick(name) {
  const piece = chess.get(name);
  if (!piece || piece.color !== "w") {
    selected = null;
    legalTargets = new Set();
    render();
    return;
  }
  const moves = chess.moves({ square: name, verbose: true });
  if (!moves.length) return;
  selected = name;
  legalTargets = new Set(moves.map((m) => m.to));
  render();
}

document.getElementById("reset").addEventListener("click", () => {
  chess.reset();
  selected = null;
  legalTargets = new Set();
  thinking = false;
  render();
});

render();
