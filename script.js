// Replace these sample values with the celebrant's details.
const CONFIG = {
  name: "VEEP",
  age: "34",
  jerseyNumber: "30",
  message: "Have a legendary year on and off the court!",
  letter: "I hope your birthday is full of happiness, laughter, and all the things you love. You deserve a wonderful year ahead. Keep chasing your dreams, and never forget how special you are. Wishing you an amazing birthday and a fantastic year to come!",
  signature: "Mika",
};

const scene = document.getElementById("scene");
const countdown = document.getElementById("countdown");
const openingCopy = document.getElementById("opening-copy");
const ballsLayer = document.getElementById("balls");
const player = document.getElementById("player");
const playerName = document.getElementById("player-name");
const playerNumber = document.getElementById("player-number");
const backboardName = document.getElementById("backboard-name");
const aimGuide = document.getElementById("aim-guide");
const aimPath = document.getElementById("aim-path");
const aimTarget = document.getElementById("aim-target");
const shotBall = document.getElementById("shot-ball");
const shootPrompt = document.getElementById("shoot-prompt");
const shotCallout = document.getElementById("shot-callout");
const hoop = document.getElementById("hoop");
const greeting = document.getElementById("greeting");
const celebrant = document.getElementById("celebrant");
const birthdayDetails = document.getElementById("birthday-details");
const age = document.getElementById("age");
const message = document.getElementById("message");
const letterOpen = document.getElementById("letter-open");
const letterDialog = document.getElementById("letter-dialog");
const letterClose = document.getElementById("letter-close");
const letterTitle = document.getElementById("letter-title");
const letterBody = document.getElementById("letter-body");
const letterSignature = document.getElementById("letter-signature");
const replay = document.getElementById("replay");
const soundToggle = document.getElementById("sound-toggle");
const shareButton = document.getElementById("share-button");
const feedback = document.getElementById("feedback");
const flash = document.getElementById("flash");
const canvas = document.getElementById("confetti");
const ctx = canvas.getContext("2d");

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let activeRun = 0;
let particles = [];
let phase = "ready";
let isAiming = false;
let soundEnabled = false;
let audioContext = null;
let musicNodes = [];
let musicEndTime = 0;
let playerPositionRatio = null;
let isDraggingPlayer = false;
let playerDragOffsetX = 0;
let walkTimer = null;
let ballDragOffsetX = 0;
let ballDragOffsetY = 0;
let showTrajectory = false;

function createAmbientBalls() {
  const positions = [
    [7, 28, 38, 7.1], [15, 79, 32, 8.2], [30, 91, 26, 6.8],
    [78, 30, 30, 7.6], [89, 56, 42, 8.8], [94, 84, 28, 6.5],
    [53, 11, 26, 7.9],
  ];

  ballsLayer.replaceChildren();
  positions.forEach(([x, y, size, duration], index) => {
    const ball = document.createElement("div");
    ball.className = "ball";
    ball.style.setProperty("--x", `${x}%`);
    ball.style.setProperty("--y", `${y}%`);
    ball.style.setProperty("--size", `${size}px`);
    ball.style.setProperty("--duration", `${duration}s`);
    ball.style.animationDelay = `${-index * 0.43}s`;
    ballsLayer.appendChild(ball);
  });
}

function getShotPath() {
  const sceneRect = scene.getBoundingClientRect();
  const playerRect = player.getBoundingClientRect();
  const hoopRect = hoop.getBoundingClientRect();
  const rimRect = hoop.querySelector(".rim").getBoundingClientRect();

  return {
    startX: playerRect.left - sceneRect.left + playerRect.width * 0.4,
    startY: playerRect.top - sceneRect.top + playerRect.height * 0.46,
    endX: rimRect.left - sceneRect.left + rimRect.width * 0.5 - 24,
    endY: rimRect.top - sceneRect.top + rimRect.height * 0.25 - 24,
  };
}

function updateShotBallPosition() {
  const path = getShotPath();
  shotBall.style.transform =
    `translate(${path.startX}px, ${path.startY}px) rotate(0deg)`;
  if (showTrajectory && phase === "ready") {
    drawAimGuide(path.startX, path.startY);
  }
}

function drawAimGuide(ballX, ballY) {
  const sceneRect = scene.getBoundingClientRect();
  const path = getShotPath();
  const startX = ballX + 24;
  const startY = ballY + 24;
  const endX = path.endX + 24;
  const endY = path.endY + 24;
  const arcHeight = Math.max(70, Math.min(190, sceneRect.width * 0.12));
  const controlY = (startY + endY) / 2 - 2 * arcHeight;

  aimGuide.setAttribute("viewBox", `0 0 ${sceneRect.width} ${sceneRect.height}`);
  aimPath.setAttribute(
    "d",
    `M ${startX} ${startY} Q ${(startX + endX) / 2} ${controlY} ${endX} ${endY}`
  );
  aimTarget.setAttribute("cx", String(endX));
  aimTarget.setAttribute("cy", String(endY));
  aimGuide.classList.add("visible");
}

function setPlayerLeft(left) {
  const maxLeft = Math.max(0, scene.clientWidth - player.getBoundingClientRect().width);
  const clampedLeft = Math.max(0, Math.min(maxLeft, left));
  player.style.left = `${clampedLeft}px`;
  playerPositionRatio = maxLeft > 0 ? clampedLeft / maxLeft : 0;
  showTrajectory = true;
  updateShotBallPosition();
}

function movePlayerBy(direction) {
  const sceneRect = scene.getBoundingClientRect();
  const playerRect = player.getBoundingClientRect();
  const currentLeft = playerRect.left - sceneRect.left;
  setPlayerLeft(currentLeft + direction * 34);
  player.classList.add("walking");
  window.clearTimeout(walkTimer);
  walkTimer = window.setTimeout(() => player.classList.remove("walking"), 260);
}

function arcAt(start, end, progress, height) {
  const x = start.x + (end.x - start.x) * progress;
  const y = start.y + (end.y - start.y) * progress -
    Math.sin(progress * Math.PI) * height;
  return { x, y };
}

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function updateCountdown() {
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  let birthday = Date.UTC(now.getFullYear(), 11, 30);

  if (birthday < today) {
    birthday = Date.UTC(now.getFullYear() + 1, 11, 30);
  }

  const days = Math.round((birthday - today) / 86400000);
  countdown.textContent = days === 0
    ? "It's game day!"
    : `${days} day${days === 1 ? "" : "s"} until tip-off`;
}

function stopBirthdayMusic() {
  if (audioContext) {
    musicNodes.forEach(({ oscillator, end }) => {
      if (audioContext.currentTime < end) oscillator.stop();
    });
  }
  musicNodes = [];
  musicEndTime = 0;
}

function playBirthdayMusic() {
  if (!soundEnabled || !audioContext || audioContext.state !== "running") return;
  if (audioContext.currentTime < musicEndTime) return;

  const beat = 0.36;
  const melody = [
    [392, 1.5], [392, 0.5], [440, 2], [392, 2], [523, 2], [494, 3],
    [392, 1.5], [392, 0.5], [440, 2], [392, 2], [587, 2], [523, 3],
    [392, 1.5], [392, 0.5], [784, 2], [659, 2], [523, 2], [494, 2], [440, 3],
    [698, 1.5], [698, 0.5], [659, 2], [523, 2], [587, 2], [523, 3],
  ];
  let start = audioContext.currentTime + 0.04;
  musicNodes = [];

  melody.forEach(([frequency, duration]) => {
    const oscillator = audioContext.createOscillator();
    const volume = audioContext.createGain();
    const end = start + duration * beat;

    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(frequency, start);
    volume.gain.setValueAtTime(0.0001, start);
    volume.gain.exponentialRampToValueAtTime(0.055, start + 0.025);
    volume.gain.setValueAtTime(0.04, end - 0.04);
    volume.gain.exponentialRampToValueAtTime(0.0001, end);
    oscillator.connect(volume);
    volume.connect(audioContext.destination);
    oscillator.start(start);
    oscillator.stop(end);
    musicNodes.push({ oscillator, end });
    start = end + 0.025;
  });
  musicEndTime = start;
}

async function sharePage() {
  const url = window.location.href;
  const shareData = {
    title: CONFIG.name.trim() ? `Happy Birthday, ${CONFIG.name.trim()}!` : "Happy Birthday!",
    text: "Take a birthday shot and celebrate game night!",
    url,
  };

  if (navigator.share) {
    try {
      await navigator.share(shareData);
      feedback.textContent = "Birthday link shared!";
    } catch (error) {
      if (error.name !== "AbortError") {
        feedback.textContent = "Couldn't open sharing. Copy this link: " + url;
      }
    }
    return;
  }

  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(url);
      feedback.textContent = "Birthday link copied!";
    } catch (error) {
      feedback.textContent = "Couldn't copy the link. Copy it here: " + url;
    }
    return;
  }

  feedback.textContent = "Copy this birthday link: " + url;
}

function prepareShot(runId) {
  if (runId !== activeRun) return;
  const displayName = CONFIG.name.trim();
  playerName.textContent = displayName.slice(0, 10) || "PLAYER";
  backboardName.textContent = CONFIG.signature.trim().slice(0, 10).toUpperCase() || "MIKA";
  playerNumber.textContent = CONFIG.jerseyNumber.trim() || "00";
  player.setAttribute(
    "aria-label",
    `${displayName || "Basketball player"}. Drag to move or use the left and right arrow keys.`
  );
  phase = "ready";
  isAiming = false;
  showTrajectory = false;
  openingCopy.classList.remove("hidden");
  greeting.classList.remove("show");
  celebrant.classList.remove("show");
  birthdayDetails.classList.remove("show");
  replay.classList.remove("show");
  shootPrompt.classList.remove("hidden");
  hoop.classList.remove("swish");
  shotCallout.classList.remove("pop");
  aimGuide.classList.remove("visible");
  player.classList.remove("crouch", "release");

  const path = getShotPath();
  shotBall.style.opacity = "1";
  shotBall.classList.add("ready");
  shotBall.style.transform =
    `translate(${path.startX}px, ${path.startY}px) rotate(0deg)`;
}

async function shootBall(runId) {
  if (phase !== "ready" || runId !== activeRun) return;
  phase = "flying";
  isAiming = false;
  showTrajectory = false;
  openingCopy.classList.add("hidden");
  aimGuide.classList.remove("visible");
  shootPrompt.classList.add("hidden");
  shotBall.classList.remove("ready");
  player.classList.remove("crouch");
  player.classList.add("release");

  const path = getShotPath();
  const computed = shotBall.style.transform.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/);
  const start = computed
    ? { x: Number(computed[1]), y: Number(computed[2]) }
    : { x: path.startX, y: path.startY };
  const end = { x: path.endX, y: path.endY };

  if (reducedMotion.matches) {
    shotBall.style.opacity = "0";
    phase = "shown";
    hoop.classList.add("swish");
    playBirthdayMusic();
    shotCallout.classList.remove("pop");
    void shotCallout.offsetWidth;
    shotCallout.classList.add("pop");
    flash.classList.remove("burst");
    void flash.offsetWidth;
    flash.classList.add("burst");
    burstConfetti(end.x + 24, end.y + 24, 76);
    showGreeting(runId);
    return;
  }

  const duration = 780;
  const sceneWidth = scene.clientWidth;
  const arcHeight = Math.max(70, Math.min(190, sceneWidth * 0.12));
  const startTime = performance.now();

  await new Promise((resolve) => {
    function frame(now) {
      if (runId !== activeRun) {
        resolve();
        return;
      }

      const progress = Math.min(1, (now - startTime) / duration);
      const point = arcAt(start, end, progress, arcHeight);
      const rotation = progress * 540;
      shotBall.style.transform =
        `translate(${point.x}px, ${point.y}px) rotate(${rotation}deg)`;

      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        resolve();
      }
    }
    requestAnimationFrame(frame);
  });

  if (runId !== activeRun) return;
  shotBall.style.opacity = "0";
  hoop.classList.add("swish");
  playBirthdayMusic();
  shotCallout.classList.remove("pop");
  void shotCallout.offsetWidth;
  shotCallout.classList.add("pop");
  flash.classList.remove("burst");
  void flash.offsetWidth;
  flash.classList.add("burst");
  burstConfetti(path.endX + 24, path.endY + 24, 76);

  await wait(250);
  if (runId !== activeRun) return;
  phase = "shown";
  showGreeting(runId);
}

function showGreeting(runId) {
  if (runId !== activeRun) return;
  greeting.classList.add("show");
  celebrant.textContent = CONFIG.name.trim();
  playerName.textContent = CONFIG.name.trim().slice(0, 10) || "PLAYER";
  backboardName.textContent = CONFIG.signature.trim().slice(0, 10).toUpperCase() || "MIKA";
  playerNumber.textContent = CONFIG.jerseyNumber.trim() || "00";
  celebrant.classList.toggle("show", Boolean(CONFIG.name.trim()));
  age.textContent = CONFIG.age.trim();
  message.textContent = CONFIG.message.trim();
  birthdayDetails.classList.toggle(
    "show",
    Boolean(CONFIG.age.trim() || CONFIG.message.trim())
  );
  replay.classList.add("show");
}

function resizeCanvas() {
  if (playerPositionRatio !== null) {
    const maxLeft = Math.max(0, scene.clientWidth - player.getBoundingClientRect().width);
    player.style.left = `${playerPositionRatio * maxLeft}px`;
  }
  if (phase === "ready" && !isAiming && !isDraggingPlayer) {
    updateShotBallPosition();
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(canvas.clientWidth * dpr);
  canvas.height = Math.round(canvas.clientHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function burstConfetti(x, y, count) {
  const colors = ["#ff8b32", "#ffc56d", "#fff8e8", "#3e79b2", "#164d7e"];
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 3 + Math.random() * 8;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 3,
      gravity: 0.14 + Math.random() * 0.08,
      size: 4 + Math.random() * 7,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.24,
      life: 70 + Math.random() * 35,
    });
  }
}

function drawConfetti() {
  ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
  particles = particles.filter((particle) => particle.life > 0);

  particles.forEach((particle) => {
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.vy += particle.gravity;
    particle.vx *= 0.992;
    particle.rotation += particle.spin;
    particle.life -= 1;

    ctx.save();
    ctx.translate(particle.x, particle.y);
    ctx.rotate(particle.rotation);
    ctx.globalAlpha = Math.min(1, particle.life / 25);
    ctx.fillStyle = particle.color;
    ctx.fillRect(-particle.size / 2, -particle.size / 3, particle.size, particle.size * 0.66);
    ctx.restore();
  });

  requestAnimationFrame(drawConfetti);
}

function replayShot() {
  activeRun += 1;
  particles = [];
  prepareShot(activeRun);
}

createAmbientBalls();
updateCountdown();
window.setInterval(updateCountdown, 60000);
resizeCanvas();
drawConfetti();

replay.addEventListener("click", replayShot);
shareButton.addEventListener("click", sharePage);
letterOpen.addEventListener("click", () => {
  const name = CONFIG.name.trim();
  letterTitle.textContent = name ? `Dear ${name},` : "Dear you,";
  letterBody.textContent = CONFIG.letter;
  letterSignature.textContent = CONFIG.signature;
  letterDialog.showModal();
});
letterClose.addEventListener("click", () => letterDialog.close());
letterDialog.addEventListener("click", (event) => {
  if (event.target === letterDialog) letterDialog.close();
});
soundToggle.addEventListener("click", async () => {
  if (soundEnabled) {
    soundEnabled = false;
    stopBirthdayMusic();
    soundToggle.textContent = "Music: off";
    soundToggle.setAttribute("aria-pressed", "false");
    feedback.textContent = "Music off.";
    return;
  }

  if (!window.AudioContext) {
    feedback.textContent = "Music isn't supported by this browser.";
    return;
  }

  try {
    if (!audioContext) audioContext = new window.AudioContext();
    await audioContext.resume();
    soundEnabled = true;
    soundToggle.textContent = "Music: on";
    soundToggle.setAttribute("aria-pressed", "true");
    playBirthdayMusic();
    feedback.textContent = "Happy Birthday music on.";
  } catch (error) {
    soundEnabled = false;
    soundToggle.textContent = "Music: off";
    soundToggle.setAttribute("aria-pressed", "false");
    feedback.textContent = `Couldn't enable music: ${error.message}`;
  }
});

player.addEventListener("pointerdown", (event) => {
  if (phase !== "ready" || (event.pointerType === "mouse" && event.button !== 0)) return;
  event.preventDefault();
  event.stopPropagation();
  const playerRect = player.getBoundingClientRect();
  const sceneRect = scene.getBoundingClientRect();
  playerDragOffsetX = event.clientX - playerRect.left;
  isDraggingPlayer = true;
  player.classList.add("walking");
  player.setPointerCapture(event.pointerId);
  setPlayerLeft(playerRect.left - sceneRect.left);
});

player.addEventListener("pointermove", (event) => {
  if (!isDraggingPlayer) return;
  event.preventDefault();
  setPlayerLeft(event.clientX - scene.getBoundingClientRect().left - playerDragOffsetX);
});

function stopPlayerDrag(event) {
  if (!isDraggingPlayer) return;
  isDraggingPlayer = false;
  player.classList.remove("walking");
  if (player.hasPointerCapture(event.pointerId)) {
    player.releasePointerCapture(event.pointerId);
  }
}

player.addEventListener("pointerup", stopPlayerDrag);
player.addEventListener("pointercancel", stopPlayerDrag);

document.addEventListener("keydown", (event) => {
  if (phase !== "ready" || event.target.closest("button, input, textarea, select, [contenteditable='true']")) {
    return;
  }

  if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
    event.preventDefault();
    movePlayerBy(-1);
  } else if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
    event.preventDefault();
    movePlayerBy(1);
  }
});

shootPrompt.addEventListener("click", () => {
  if (phase === "ready") shootBall(activeRun);
});

scene.addEventListener("pointerdown", (event) => {
  if (event.target.closest("button")) return;
  if (greeting.classList.contains("show") && phase === "shown") {
    burstConfetti(event.clientX, event.clientY, 48);
    return;
  }
  if (phase !== "ready" || event.target !== shotBall) return;

  const sceneRect = scene.getBoundingClientRect();
  const ballRect = shotBall.getBoundingClientRect();
  ballDragOffsetX = event.clientX - ballRect.left;
  ballDragOffsetY = event.clientY - ballRect.top;
  isAiming = true;
  showTrajectory = true;
  player.classList.add("crouch");
  scene.setPointerCapture?.(event.pointerId);
  drawAimGuide(ballRect.left - sceneRect.left, ballRect.top - sceneRect.top);
  event.preventDefault();
});

scene.addEventListener("pointermove", (event) => {
  if (!isAiming || phase !== "ready") return;
  const sceneRect = scene.getBoundingClientRect();
  const x = Math.max(0, Math.min(sceneRect.width - 48, event.clientX - sceneRect.left - ballDragOffsetX));
  const y = Math.max(0, Math.min(sceneRect.height - 48, event.clientY - sceneRect.top - ballDragOffsetY));
  shotBall.style.transform = `translate(${x}px, ${y}px) rotate(-18deg)`;
  drawAimGuide(x, y);
});

scene.addEventListener("pointerup", (event) => {
  if (!isAiming || phase !== "ready") return;
  scene.releasePointerCapture?.(event.pointerId);
  isAiming = false;
  showTrajectory = false;
  aimGuide.classList.remove("visible");
  player.classList.remove("crouch");
  shootBall(activeRun);
});

scene.addEventListener("pointercancel", () => {
  isAiming = false;
  showTrajectory = false;
  aimGuide.classList.remove("visible");
  player.classList.remove("crouch");
});

window.addEventListener("resize", resizeCanvas);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    activeRun += 1;
    phase = "ready";
  }
});

activeRun = 1;
prepareShot(activeRun);
