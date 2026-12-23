(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const domContainer = document.getElementById("dom-game-container");
  const overlay = document.getElementById("game-overlay");
  const overlayEmoji = document.getElementById("overlay-emoji");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayDesc = document.getElementById("overlay-desc");
  const overlayStartBtn = document.getElementById("overlay-start-btn");
  const restartBtn = document.getElementById("restart-btn");
  const liveScoreEl = document.getElementById("live-score");
  const liveBestEl = document.getElementById("live-best");
  const totalPointsEl = document.getElementById("total-points");
  const stageEmojiEl = document.getElementById("stage-emoji");
  const stageTitleEl = document.getElementById("stage-title");
  const stageSubEl = document.getElementById("stage-subtitle");
  const touchControls = document.getElementById("touch-controls");
  const soundToggleBtn = document.getElementById("sound-toggle");
  document.getElementById("year").textContent = new Date().getFullYear();

  // Audio Synth
  let soundEnabled = true;
  let audioCtx = null;
  function beep(freq = 440, dur = 0.08, type = "sine", vol = 0.08) {
    if (!soundEnabled) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.value = vol;
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.stop(audioCtx.currentTime + dur);
    } catch (_) {}
  }

  soundToggleBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundToggleBtn.textContent = soundEnabled ? "🔊" : "🔇";
  });

  // High Score Persistence
  const STORAGE_KEY = "emodimo8_scores_v1";
  const scores = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  let currentGameId = "catcher";
  let currentScore = 0;
  let cleanupGame = null;
  let animId = null;

  function saveScores() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(scores));
    refreshScoreBadges();
  }

  function refreshScoreBadges() {
    let total = 0;
    document.querySelectorAll("[data-best]").forEach((el) => {
      const id = el.getAttribute("data-best");
      const val = scores[id] || 0;
      el.textContent = val;
      total += val;
    });
    totalPointsEl.textContent = total;
    liveBestEl.textContent = scores[currentGameId] || 0;
  }

  function setScore(val) {
    currentScore = val;
    liveScoreEl.textContent = val;
    if (val > (scores[currentGameId] || 0)) {
      scores[currentGameId] = val;
      saveScores();
    }
  }

  function showOverlay(emoji, title, desc, btnText = "▶ Play Again") {
    overlayEmoji.textContent = emoji;
    overlayTitle.textContent = title;
    overlayDesc.textContent = desc;
    overlayStartBtn.textContent = btnText;
    overlay.classList.remove("hidden");
  }

  function hideOverlay() {
    overlay.classList.add("hidden");
  }

  function stopCurrentGame() {
    if (animId) {
      cancelAnimationFrame(animId);
      animId = null;
    }
    if (typeof cleanupGame === "function") {
      cleanupGame();
      cleanupGame = null;
    }
  }

  // ---------------- GAME 1: EMOJI CATCHER ----------------
  function startCatcher() {
    canvas.classList.remove("hidden");
    domContainer.classList.add("hidden");
    touchControls.classList.add("hidden");
    setScore(0);

    let basketX = canvas.width / 2;
    const basketW = 86;
    const basketH = 18;
    const goodEmojis = ["⭐", "🍕", "💎", "🎮", "🍩", "🍓"];
    const badEmojis = ["💣", "💀"];
    const items = [];
    let lives = 3;
    let frame = 0;
    let running = true;

    function spawnItem() {
      const isBad = Math.random() < 0.24;
      const list = isBad ? badEmojis : goodEmojis;
      items.push({
        x: 24 + Math.random() * (canvas.width - 48),
        y: -20,
        speed: 2.4 + Math.random() * 2.2 + Math.min(currentScore * 0.02, 3),
        emoji: list[Math.floor(Math.random() * list.length)],
        bad: isBad,
      });
    }

    function onMove(clientX) {
      const rect = canvas.getBoundingClientRect();
      const scale = canvas.width / rect.width;
      basketX = Math.max(basketW / 2, Math.min(canvas.width - basketW / 2, (clientX - rect.left) * scale));
    }

    const mouseHandler = (e) => onMove(e.clientX);
    const touchHandler = (e) => {
      if (e.touches[0]) onMove(e.touches[0].clientX);
    };
    const keyHandler = (e) => {
      if (e.key === "ArrowLeft") basketX = Math.max(basketW / 2, basketX - 28);
      if (e.key === "ArrowRight") basketX = Math.min(canvas.width - basketW / 2, basketX + 28);
    };

    canvas.addEventListener("mousemove", mouseHandler);
    canvas.addEventListener("touchmove", touchHandler, { passive: true });
    window.addEventListener("keydown", keyHandler);

    cleanupGame = () => {
      running = false;
      canvas.removeEventListener("mousemove", mouseHandler);
      canvas.removeEventListener("touchmove", touchHandler);
      window.removeEventListener("keydown", keyHandler);
    };

    function loop() {
      if (!running) return;
      frame++;
      if (frame % 28 === 0) spawnItem();

      ctx.fillStyle = "#080b12";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Lives HUD
      ctx.font = "18px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("❤️".repeat(lives), 14, 28);

      // Basket
      ctx.fillStyle = "#00e5ff";
      ctx.beginPath();
      ctx.roundRect(basketX - basketW / 2, canvas.height - 34, basketW, basketH, 9);
      ctx.fill();

      // Items
      ctx.font = "28px sans-serif";
      ctx.textAlign = "center";
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.y += it.speed;
        ctx.fillText(it.emoji, it.x, it.y);

        const hitBasket =
          it.y >= canvas.height - 42 &&
          it.y <= canvas.height - 14 &&
          Math.abs(it.x - basketX) < basketW / 2 + 12;

        if (hitBasket) {
          items.splice(i, 1);
          if (it.bad) {
            lives--;
            beep(150, 0.2, "sawtooth", 0.12);
            if (lives <= 0) {
              running = false;
              showOverlay("💥", "Boom! Game Over", `Final Score: ${currentScore}`);
              return;
            }
          } else {
            setScore(currentScore + 10);
            beep(620, 0.07, "triangle");
          }
          continue;
        }
        if (it.y > canvas.height + 30) items.splice(i, 1);
      }
      animId = requestAnimationFrame(loop);
    }
    loop();
  }

  // ---------------- GAME 2: NEON SNAKE ----------------
  function startSnake() {
    canvas.classList.remove("hidden");
    domContainer.classList.add("hidden");
    touchControls.classList.remove("hidden");
    setScore(0);

    const grid = 20;
    const cols = canvas.width / grid;
    const rows = canvas.height / grid;
    let snake = [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ];
    let dir = { x: 1, y: 0 };
    let nextDir = { x: 1, y: 0 };
    let food = randomFood();
    let timer = null;

    function randomFood() {
      return {
        x: Math.floor(Math.random() * cols),
        y: Math.floor(Math.random() * rows),
      };
    }

    function setDirection(d) {
      if (d === "up" && dir.y === 0) nextDir = { x: 0, y: -1 };
      if (d === "down" && dir.y === 0) nextDir = { x: 0, y: 1 };
      if (d === "left" && dir.x === 0) nextDir = { x: -1, y: 0 };
      if (d === "right" && dir.x === 0) nextDir = { x: 1, y: 0 };
    }

    const keyHandler = (e) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) e.preventDefault();
      if (e.key === "ArrowUp" || e.key === "w") setDirection("up");
      if (e.key === "ArrowDown" || e.key === "s") setDirection("down");
      if (e.key === "ArrowLeft" || e.key === "a") setDirection("left");
      if (e.key === "ArrowRight" || e.key === "d") setDirection("right");
    };

    const dpadButtons = touchControls.querySelectorAll(".dpad-btn");
    const dpadHandler = (e) => setDirection(e.currentTarget.dataset.dir);
    dpadButtons.forEach((b) => b.addEventListener("click", dpadHandler));
    window.addEventListener("keydown", keyHandler);

    cleanupGame = () => {
      clearInterval(timer);
      window.removeEventListener("keydown", keyHandler);
      dpadButtons.forEach((b) => b.removeEventListener("click", dpadHandler));
    };

    function tick() {
      dir = nextDir;
      const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

      if (
        head.x < 0 ||
        head.x >= cols ||
        head.y < 0 ||
        head.y >= rows ||
        snake.some((s) => s.x === head.x && s.y === head.y)
      ) {
        clearInterval(timer);
        beep(140, 0.25, "sawtooth");
        showOverlay("🐍", "Crashed!", `Final Score: ${currentScore}`);
        return;
      }

      snake.unshift(head);
      if (head.x === food.x && head.y === food.y) {
        setScore(currentScore + 10);
        beep(540, 0.08, "square");
        food = randomFood();
      } else {
        snake.pop();
      }

      // Draw
      ctx.fillStyle = "#080b12";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = "#ff4d6d";
      ctx.beginPath();
      ctx.arc(food.x * grid + grid / 2, food.y * grid + grid / 2, grid / 2.4, 0, Math.PI * 2);
      ctx.fill();

      snake.forEach((seg, idx) => {
        ctx.fillStyle = idx === 0 ? "#00e5ff" : "#7c5cff";
        ctx.fillRect(seg.x * grid + 2, seg.y * grid + 2, grid - 4, grid - 4);
      });
    }

    timer = setInterval(tick, 105);
    tick();
  }

  // ---------------- GAME 3: 2048 MERGE ----------------
  function start2048() {
    canvas.classList.add("hidden");
    domContainer.classList.remove("hidden");
    touchControls.classList.add("hidden");
    setScore(0);

    let board = Array(16).fill(0);
    const tileColors = {
      0: "#1b2338",
      2: "#2a3556",
      4: "#394873",
      8: "#5c4dff",
      16: "#7c3aed",
      32: "#db2777",
      64: "#ef4444",
      128: "#f59e0b",
      256: "#eab308",
      512: "#22c55e",
      1024: "#06b6d4",
      2048: "#00e5ff",
    };

    function addTile() {
      const empty = board.map((v, i) => (v === 0 ? i : -1)).filter((i) => i !== -1);
      if (!empty.length) return;
      board[empty[Math.floor(Math.random() * empty.length)]] = Math.random() < 0.9 ? 2 : 4;
    }

    addTile();
    addTile();

    const gridEl = document.createElement("div");
    gridEl.className = "grid-2048";
    domContainer.innerHTML = "";
    domContainer.appendChild(gridEl);

    function render() {
      gridEl.innerHTML = "";
      board.forEach((val) => {
        const cell = document.createElement("div");
        cell.className = "tile-2048";
        cell.style.background = tileColors[val] || "#00e5ff";
        cell.textContent = val ? val : "";
        gridEl.appendChild(cell);
      });
    }

    function slide(row) {
      let arr = row.filter((v) => v !== 0);
      for (let i = 0; i < arr.length - 1; i++) {
        if (arr[i] === arr[i + 1]) {
          arr[i] *= 2;
          setScore(currentScore + arr[i]);
          arr[i + 1] = 0;
          beep(500, 0.06, "triangle");
        }
      }
      arr = arr.filter((v) => v !== 0);
      while (arr.length < 4) arr.push(0);
      return arr;
    }

    function move(dir) {
      const prev = board.join(",");
      for (let i = 0; i < 4; i++) {
        let line = [];
        for (let j = 0; j < 4; j++) {
          if (dir === "left") line.push(board[i * 4 + j]);
          if (dir === "right") line.push(board[i * 4 + (3 - j)]);
          if (dir === "up") line.push(board[j * 4 + i]);
          if (dir === "down") line.push(board[(3 - j) * 4 + i]);
        }
        const merged = slide(line);
        for (let j = 0; j < 4; j++) {
          if (dir === "left") board[i * 4 + j] = merged[j];
          if (dir === "right") board[i * 4 + (3 - j)] = merged[j];
          if (dir === "up") board[j * 4 + i] = merged[j];
          if (dir === "down") board[(3 - j) * 4 + i] = merged[j];
        }
      }
      if (board.join(",") !== prev) {
        addTile();
        render();
        if (!canMove()) {
          showOverlay("🔢", "No Moves Left!", `Final Score: ${currentScore}`);
        }
      }
    }

    function canMove() {
      if (board.includes(0)) return true;
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const v = board[r * 4 + c];
          if (c < 3 && board[r * 4 + c + 1] === v) return true;
          if (r < 3 && board[(r + 1) * 4 + c] === v) return true;
        }
      }
      return false;
    }

    const keyHandler = (e) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) e.preventDefault();
      if (e.key === "ArrowLeft") move("left");
      if (e.key === "ArrowRight") move("right");
      if (e.key === "ArrowUp") move("up");
      if (e.key === "ArrowDown") move("down");
    };

    let sx = 0, sy = 0;
    const ts = (e) => {
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
    };
    const te = (e) => {
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return;
      if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? "right" : "left");
      else move(dy > 0 ? "down" : "up");
    };

    window.addEventListener("keydown", keyHandler);
    gridEl.addEventListener("touchstart", ts, { passive: true });
    gridEl.addEventListener("touchend", te, { passive: true });

    cleanupGame = () => {
      window.removeEventListener("keydown", keyHandler);
      gridEl.removeEventListener("touchstart", ts);
      gridEl.removeEventListener("touchend", te);
    };
    render();
  }

  // ---------------- GAME 4: FLAPPY ROCKET ----------------
  function startRocket() {
    canvas.classList.remove("hidden");
    domContainer.classList.add("hidden");
    touchControls.classList.add("hidden");
    setScore(0);

    let y = 180;
    let vy = 0;
    const gravity = 0.42;
    const thrust = -7.2;
    const gates = [];
    let frame = 0;
    let running = true;

    function flap() {
      vy = thrust;
      beep(380, 0.06, "sine");
    }

    const clickHandler = () => flap();
    const keyHandler = (e) => {
      if (e.code === "Space" || e.key === "ArrowUp") {
        e.preventDefault();
        flap();
      }
    };

    canvas.addEventListener("pointerdown", clickHandler);
    window.addEventListener("keydown", keyHandler);

    cleanupGame = () => {
      running = false;
      canvas.removeEventListener("pointerdown", clickHandler);
      window.removeEventListener("keydown", keyHandler);
    };

    function loop() {
      if (!running) return;
      frame++;
      vy += gravity;
      y += vy;

      if (frame % 85 === 0) {
        const gapTop = 60 + Math.random() * 170;
        gates.push({ x: canvas.width, gapTop, gapH: 120, passed: false });
      }

      ctx.fillStyle = "#080b12";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Rocket
      ctx.font = "28px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("🚀", 110, y + 10);

      for (let i = gates.length - 1; i >= 0; i--) {
        const g = gates[i];
        g.x -= 3.2;

        ctx.fillStyle = "#7c5cff";
        ctx.fillRect(g.x, 0, 44, g.gapTop);
        ctx.fillRect(g.x, g.gapTop + g.gapH, 44, canvas.height - (g.gapTop + g.gapH));

        if (!g.passed && g.x + 44 < 110) {
          g.passed = true;
          setScore(currentScore + 1);
          beep(660, 0.07, "triangle");
        }

        const hitX = 122 > g.x && 98 < g.x + 44;
        const hitY = y - 10 < g.gapTop || y + 10 > g.gapTop + g.gapH;
        if ((hitX && hitY) || y < 10 || y > canvas.height - 10) {
          running = false;
          beep(130, 0.25, "sawtooth");
          showOverlay("🚀", "Mission Crashed!", `Gates Passed: ${currentScore}`);
          return;
        }
        if (g.x < -60) gates.splice(i, 1);
      }

      animId = requestAnimationFrame(loop);
    }
    loop();
  }

  // ---------------- GAME 5: MEMORY MATCH ----------------
  function startMemory() {
    canvas.classList.add("hidden");
    domContainer.classList.remove("hidden");
    touchControls.classList.add("hidden");
    setScore(0);

    const emojis = ["🦊", "🐼", "🐸", "🦄", "🐙", "🐝", "🍉", "⚡"];
    const deck = [...emojis, ...emojis].sort(() => Math.random() - 0.5);
    const grid = document.createElement("div");
    grid.className = "memory-grid";
    domContainer.innerHTML = "";
    domContainer.appendChild(grid);

    let flipped = [];
    let matchedCount = 0;
    let locked = false;

    deck.forEach((em) => {
      const btn = document.createElement("button");
      btn.className = "mem-card";
      btn.textContent = "❓";
      btn.addEventListener("click", () => {
        if (locked || btn.classList.contains("flipped") || btn.classList.contains("matched")) return;
        btn.classList.add("flipped");
        btn.textContent = em;
        beep(440, 0.05);
        flipped.push({ btn, em });

        if (flipped.length === 2) {
          locked = true;
          const [a, b] = flipped;
          if (a.em === b.em) {
            a.btn.classList.add("matched");
            b.btn.classList.add("matched");
            matchedCount += 2;
            setScore(currentScore + 25);
            beep(680, 0.1, "triangle");
            flipped = [];
            locked = false;
            if (matchedCount === deck.length) {
              setTimeout(() => showOverlay("🏆", "All Matched!", `Score: ${currentScore}`), 300);
            }
          } else {
            setTimeout(() => {
              a.btn.classList.remove("flipped");
              b.btn.classList.remove("flipped");
              a.btn.textContent = "❓";
              b.btn.textContent = "❓";
              flipped = [];
              locked = false;
            }, 650);
          }
        }
      });
      grid.appendChild(btn);
    });

    cleanupGame = () => {
      domContainer.innerHTML = "";
    };
  }

  // ---------------- GAME 6: AIM CLICKER ----------------
  function startClicker() {
    canvas.classList.remove("hidden");
    domContainer.classList.add("hidden");
    touchControls.classList.add("hidden");
    setScore(0);

    let timeLeft = 25;
    let target = newTarget();
    let running = true;

    function newTarget() {
      return {
        x: 45 + Math.random() * (canvas.width - 90),
        y: 55 + Math.random() * (canvas.height - 95),
        r: 26,
      };
    }

    const countdown = setInterval(() => {
      timeLeft--;
      if (timeLeft <= 0) {
        running = false;
        clearInterval(countdown);
        showOverlay("🎯", "Time's Up!", `Final Score: ${currentScore}`);
      }
    }, 1000);

    const pointerHandler = (e) => {
      if (!running) return;
      const rect = canvas.getBoundingClientRect();
      const sx = (e.clientX - rect.left) * (canvas.width / rect.width);
      const sy = (e.clientY - rect.top) * (canvas.height / rect.height);
      const dist = Math.hypot(sx - target.x, sy - target.y);
      if (dist <= target.r + 6) {
        setScore(currentScore + 10);
        beep(720, 0.06, "triangle");
        target = newTarget();
      } else {
        beep(180, 0.06, "sawtooth");
      }
    };

    canvas.addEventListener("pointerdown", pointerHandler);

    cleanupGame = () => {
      running = false;
      clearInterval(countdown);
      canvas.removeEventListener("pointerdown", pointerHandler);
    };

    function loop() {
      if (!running) return;
      ctx.fillStyle = "#080b12";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = "#9aa5c4";
      ctx.font = "bold 18px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`⏱ ${timeLeft}s`, 16, 30);

      // Target rings
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(target.x, target.y, target.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(target.x, target.y, target.r * 0.58, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(target.x, target.y, target.r * 0.25, 0, Math.PI * 2);
      ctx.fill();

      animId = requestAnimationFrame(loop);
    }
    loop();
  }

  // ---------------- GAME REGISTRY & SWITCHING ----------------
  const GAMES = {
    catcher: {
      emoji: "😜",
      title: "Emoji Catcher",
      subtitle: "Move mouse or swipe to catch good emojis & dodge bombs!",
      start: startCatcher,
    },
    snake: {
      emoji: "🐍",
      title: "Neon Snake",
      subtitle: "Use Arrow Keys / WASD or D-Pad to eat orbs & grow!",
      start: startSnake,
    },
    merge2048: {
      emoji: "🔢",
      title: "2048 Merge",
      subtitle: "Arrow keys or swipe to merge matching numbers to 2048!",
      start: start2048,
    },
    rocket: {
      emoji: "🚀",
      title: "Flappy Rocket",
      subtitle: "Click, Tap, or press Space to fly through neon gates!",
      start: startRocket,
    },
    memory: {
      emoji: "🃏",
      title: "Memory Match",
      subtitle: "Flip cards to match all 8 emoji pairs!",
      start: startMemory,
    },
    clicker: {
      emoji: "🎯",
      title: "Aim Clicker",
      subtitle: "Click as many targets as you can in 25 seconds!",
      start: startClicker,
    },
  };

  function selectGame(id, autoStart = false) {
    stopCurrentGame();
    currentGameId = id;
    const g = GAMES[id];
    stageEmojiEl.textContent = g.emoji;
    stageTitleEl.textContent = g.title;
    stageSubEl.textContent = g.subtitle;
    setScore(0);
    refreshScoreBadges();

    document.querySelectorAll(".game-tab").forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.game === id);
    });

    if (autoStart) {
      hideOverlay();
      g.start();
    } else {
      showOverlay(g.emoji, g.title, g.subtitle, "▶ Play Now");
    }
  }

  document.getElementById("game-tabs").addEventListener("click", (e) => {
    const tab = e.target.closest(".game-tab");
    if (!tab) return;
    selectGame(tab.dataset.game, false);
  });

  overlayStartBtn.addEventListener("click", () => {
    hideOverlay();
    stopCurrentGame();
    GAMES[currentGameId].start();
  });

  restartBtn.addEventListener("click", () => {
    hideOverlay();
    stopCurrentGame();
    GAMES[currentGameId].start();
  });

  refreshScoreBadges();
  selectGame("catcher", false);
})();
