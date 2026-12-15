// @hivelink DEC-001@1
(function () {
  "use strict";

  const SCORE_STORAGE_KEY = "hivelink_ttt_scores_v1";
  const WIN_LINES = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];

  function loadScores() {
    try {
      const raw = localStorage.getItem(SCORE_STORAGE_KEY);
      if (!raw) return { x: 0, o: 0, draw: 0 };
      const parsed = JSON.parse(raw);
      return {
        x: Number.isFinite(parsed?.x) ? parsed.x : 0,
        o: Number.isFinite(parsed?.o) ? parsed.o : 0,
        draw: Number.isFinite(parsed?.draw) ? parsed.draw : 0,
      };
    } catch {
      return { x: 0, o: 0, draw: 0 };
    }
  }

  function saveScores(scores) {
    try {
      localStorage.setItem(SCORE_STORAGE_KEY, JSON.stringify(scores));
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  function findWinner(board) {
    for (const line of WIN_LINES) {
      const [a, b, c] = line;
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return { winner: board[a], line };
      }
    }
    return null;
  }

  function minimax(board, depth, isMaximizing) {
    const result = findWinner(board);
    if (result) {
      return result.winner === "O" ? 10 - depth : depth - 10;
    }
    if (board.every((cell) => cell !== "")) {
      return 0;
    }

    if (isMaximizing) {
      let best = -Infinity;
      for (let i = 0; i < 9; i++) {
        if (board[i] === "") {
          board[i] = "O";
          best = Math.max(best, minimax(board, depth + 1, false));
          board[i] = "";
        }
      }
      return best;
    }

    let best = Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] === "") {
        board[i] = "X";
        best = Math.min(best, minimax(board, depth + 1, true));
        board[i] = "";
      }
    }
    return best;
  }

  function chooseBestCpuMove(board) {
    let bestScore = -Infinity;
    let bestMove = -1;
    for (let i = 0; i < 9; i++) {
      if (board[i] === "") {
        board[i] = "O";
        const score = minimax(board, 0, false);
        board[i] = "";
        if (score > bestScore) {
          bestScore = score;
          bestMove = i;
        }
      }
    }
    return bestMove;
  }

  function initTicTacToe() {
    const boardEl = document.getElementById("ttt-board");
    const statusEl = document.getElementById("ttt-status");
    const resetBtn = document.getElementById("ttt-reset");
    const resetScoresBtn = document.getElementById("ttt-reset-scores");
    const scoreXEl = document.getElementById("ttt-score-x");
    const scoreOEl = document.getElementById("ttt-score-o");
    const scoreDrawEl = document.getElementById("ttt-score-draw");
    const modeEl = document.getElementById("ttt-mode");

    if (!boardEl) {
      return;
    }

    const cells = Array.from(boardEl.querySelectorAll(".ttt-cell"));
    if (cells.length !== 9) {
      return;
    }

    let board = Array(9).fill("");
    let currentPlayer = "X";
    let gameOver = false;
    let winningLine = [];
    let scores = loadScores();
    let mode = modeEl && modeEl.value === "cpu" ? "cpu" : "2p";
    let cpuTimer = null;

    function clearCpuTimer() {
      if (cpuTimer !== null) {
        clearTimeout(cpuTimer);
        cpuTimer = null;
      }
    }

    function renderScores() {
      if (scoreXEl) scoreXEl.textContent = String(scores.x);
      if (scoreOEl) scoreOEl.textContent = String(scores.o);
      if (scoreDrawEl) scoreDrawEl.textContent = String(scores.draw);
      saveScores(scores);
    }

    function renderBoard() {
      for (const cell of cells) {
        const index = Number(cell.getAttribute("data-index"));
        if (!Number.isInteger(index) || index < 0 || index > 8) continue;

        const value = board[index];
        cell.textContent = value;
        cell.classList.toggle("x", value === "X");
        cell.classList.toggle("o", value === "O");
        cell.classList.toggle("win", winningLine.includes(index));
        cell.disabled = gameOver || value !== "" || (mode === "cpu" && currentPlayer === "O");
      }
    }

    function setStatus(message) {
      if (statusEl) {
        statusEl.textContent = message;
      }
    }

    function updateTurnStatus() {
      if (mode === "cpu" && currentPlayer === "O") {
        setStatus("CPU (O) is thinking...");
      } else {
        setStatus(`Player ${currentPlayer}'s turn`);
      }
    }

    function makeMove(index) {
      if (gameOver || board[index] !== "") {
        return;
      }

      board[index] = currentPlayer;
      const winResult = findWinner(board);

      if (winResult) {
        gameOver = true;
        winningLine = winResult.line;
        if (winResult.winner === "X") {
          scores.x += 1;
          setStatus("Player X wins!");
        } else {
          scores.o += 1;
          setStatus(mode === "cpu" ? "CPU (O) wins!" : "Player O wins!");
        }
        renderScores();
        renderBoard();
        return;
      }

      if (board.every((cell) => cell !== "")) {
        gameOver = true;
        winningLine = [];
        scores.draw += 1;
        setStatus("It's a draw!");
        renderScores();
        renderBoard();
        return;
      }

      currentPlayer = currentPlayer === "X" ? "O" : "X";
      updateTurnStatus();
      renderBoard();

      if (mode === "cpu" && currentPlayer === "O" && !gameOver) {
        clearCpuTimer();
        cpuTimer = setTimeout(() => {
          cpuTimer = null;
          const move = chooseBestCpuMove([...board]);
          if (move !== -1) {
            makeMove(move);
          }
        }, 250);
      }
    }

    function resetRound() {
      clearCpuTimer();
      board = Array(9).fill("");
      currentPlayer = "X";
      gameOver = false;
      winningLine = [];
      updateTurnStatus();
      renderBoard();
    }

    boardEl.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      const cell = target.closest(".ttt-cell");
      if (!cell) return;
      if (mode === "cpu" && currentPlayer === "O") return;

      const index = Number(cell.getAttribute("data-index"));
      if (!Number.isInteger(index) || index < 0 || index > 8) return;
      makeMove(index);
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", resetRound);
    }

    if (resetScoresBtn) {
      resetScoresBtn.addEventListener("click", () => {
        scores = { x: 0, o: 0, draw: 0 };
        renderScores();
      });
    }

    if (modeEl) {
      modeEl.addEventListener("change", () => {
        mode = modeEl.value === "cpu" ? "cpu" : "2p";
        resetRound();
      });
    }

    renderScores();
    updateTurnStatus();
    renderBoard();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initTicTacToe);
  } else {
    initTicTacToe();
  }
})();
