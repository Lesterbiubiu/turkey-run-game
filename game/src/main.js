/* Don't Be Dinner! — the run itself: states, the loop, scoring and endings. */
'use strict';

/* The one game object: canvas, state, and everything the run needs. */
const Game = {
  canvas: null,
  ctx: null,
  state: 'title',        /* title | playing | paused | caught | escaped */
  turkey: null,
  farmer: null,
  world: null,
  sky: null,
  score: 0,
  distance: 0,
  lives: START_LIVES,
  corn: 0,
  combo: 0,
  comboTimer: 0,
  speed: START_SPEED,
  scrollX: 0,
  time: 0,
  shake: 0,
  bursts: [],
  best: { score: 0, distance: 0 },
  seed: 1234,
  muted: false,
};

/* loadBest: the best run so far, kept in the browser. */
function loadBest() {
  try {
    const saved = JSON.parse(localStorage.getItem('dont-be-dinner-best') || '{}');
    return {
      score: typeof saved.score === 'number' ? saved.score : 0,
      distance: typeof saved.distance === 'number' ? saved.distance : 0,
    };
  } catch (error) {
    return { score: 0, distance: 0 };
  }
}

function saveBest() {
  try {
    localStorage.setItem('dont-be-dinner-best', JSON.stringify(Game.best));
  } catch (error) {
    /* private mode or no storage — the run still counts */
  }
}

/* startRun: fresh turkey, fresh farmer, fresh field. */
function startRun() {
  Game.turkey = createTurkey();
  Game.farmer = createFarmer();
  Game.world = createWorld(Game.seed + Math.floor(Math.random() * 100000));
  Game.score = 0;
  Game.distance = 0;
  Game.lives = START_LIVES;
  Game.corn = 0;
  Game.combo = 0;
  Game.comboTimer = 0;
  Game.speed = START_SPEED;
  Game.scrollX = 0;
  Game.bursts = [];
  Game.shake = 0;
  Game.state = 'playing';
  SoundFX.gobble();
}

/* makeFeatherBurst: feathers fly when the turkey is hit. */
function makeFeatherBurst(x, y) {
  const pieces = [];
  const colors = ['#a9713d', '#d9b380', '#ffffff', '#8a5a2b'];
  for (let i = 0; i < 14; i++) {
    pieces.push({
      x: x,
      y: y - 20,
      vx: (Math.random() - 0.5) * 260,
      vy: -40 - Math.random() * 160,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 10,
      color: colors[i % colors.length],
      life: 0.9,
    });
  }
  Game.bursts.push({ pieces: pieces, life: 0.9 });
}

/* stumble: a hit costs a heart and the farmer lunges. */
function stumble(obstacle) {
  if (Game.turkey.invincibleTimer > 0) return;
  Game.lives -= 1;
  Game.turkey.invincibleTimer = INVINCIBLE_SECONDS;
  Game.turkey.stumbleFlash = 0.4;
  Game.farmer.lunge = 1;
  Game.shake = 10;
  Game.combo = 0;
  makeFeatherBurst(Game.turkey.x, Game.turkey.y - 30);
  SoundFX.thud();
  if (Game.lives <= 0) {
    endRun(false);
  }
}

/* endRun: caught or escaped — freeze the numbers and remember the best. */
function endRun(won) {
  Game.state = won ? 'escaped' : 'caught';
  Game.turkey.dead = !won;
  if (won) {
    SoundFX.fanfare();
    makeFeatherBurst(Game.turkey.x, Game.turkey.y - 30);
  } else {
    Game.farmer.hasTurkey = true;
    SoundFX.caught();
    SoundFX.gobble();
  }
  const newBest = Game.score > Game.best.score;
  if (newBest) {
    Game.best = { score: Math.floor(Game.score), distance: Math.floor(Game.distance) };
    saveBest();
  }
  Game.endResult = {
    won: won,
    score: Math.floor(Game.score),
    distance: Game.distance,
    corn: Game.corn,
    best: Game.best.score,
    newBest: newBest,
  };
}

/* updatePlaying: one frame of the run — scroll, physics, collisions, score. */
function updatePlaying(dt) {
  /* speed grows with distance, and mud slows the whole world for a while */
  const targetSpeed = Math.min(MAX_SPEED, START_SPEED + (Game.distance / 100) * SPEED_RAMP);
  let speed = targetSpeed;
  if (Game.world.mudSlowTimer > 0) speed *= 0.55;
  Game.speed = speed;

  const scroll = speed * dt;
  Game.distance += scroll * METRES_PER_PIXEL;
  Game.scrollX += scroll;
  Game.score += scroll * METRES_PER_PIXEL; /* one point per metre survived */

  if (Game.comboTimer > 0) {
    Game.comboTimer -= dt;
    if (Game.comboTimer <= 0) Game.combo = 0;
  }

  updateTurkey(Game.turkey, dt);
  updateFarmer(Game.farmer, Game.lives, dt);
  updateWorld(Game.world, dt, speed, Game.distance);

  const hits = checkCollisions(Game.world, Game.turkey);
  if (hits.hit) stumble(hits.hit);
  if (hits.mud) {
    Game.world.mudSlowTimer = 1.1;
    Game.farmer.lunge = Math.max(Game.farmer.lunge, 0.5);
  }
  if (hits.corn > 0) {
    Game.corn += hits.corn;
    Game.combo += hits.corn;
    Game.comboTimer = 2.5;
    Game.score += hits.corn * CORN_POINTS * (1 + Math.min(4, Game.combo - 1) * 0.25);
    SoundFX.coin();
  }
  if (hits.feather) {
    Game.score += FEATHER_POINTS;
    if (Game.lives < START_LIVES) Game.lives += 1;
    SoundFX.feather();
  }
  if (hits.pumpkin) {
    Game.score += PUMPKIN_POINTS;
    SoundFX.coin();
  }

  if (Game.distance >= ESCAPE_DISTANCE && Game.state === 'playing') {
    endRun(true);
  }
}

/* updateBursts: feathers drift down and fade. */
function updateBursts(dt) {
  for (const burst of Game.bursts) {
    burst.life -= dt;
    for (const piece of burst.pieces) {
      piece.x += piece.vx * dt;
      piece.y += piece.vy * dt;
      piece.vy += 300 * dt;
      piece.rot += piece.vr * dt;
    }
  }
  Game.bursts = Game.bursts.filter((b) => b.life > 0);
}

/* render: background, field, farmer, turkey, bursts, HUD and screens. */
function render() {
  const ctx = Game.ctx;
  ctx.save();
  if (Game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * Game.shake, (Math.random() - 0.5) * Game.shake);
  }
  drawBackground(ctx, Game.sky, Game.distance, Game.scrollX, Game.time);

  for (const obstacle of Game.world.obstacles) drawObstacle(ctx, obstacle, Game.time);
  for (const pickup of Game.world.pickups) drawPickup(ctx, pickup, Game.time);

  drawFarmer(ctx, Game.farmer, Game.turkey.x);
  drawTurkey(ctx, Game.turkey);
  for (const burst of Game.bursts) drawFeatherBurst(ctx, burst);

  ctx.restore();

  if (Game.state === 'playing' || Game.state === 'paused') {
    drawHUD(ctx, {
      score: Math.floor(Game.score),
      distance: Game.distance,
      lives: Game.lives,
      danger: 1 - farmerGapFor(Game.lives) / FARMER_GAP_SAFE,
      muted: Game.muted,
    });
  }
  if (Game.state === 'title') drawTitleScreen(ctx, Game.time, Game.best);
  if (Game.state === 'paused') drawPaused(ctx);
  if (Game.state === 'caught' || Game.state === 'escaped') {
    drawEndScreen(ctx, Game.endResult, Game.time);
  }
}

/* loop: the heartbeat — fixed clamp so a tab-switch never teleports the turkey. */
function loop(timestamp) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.033, (timestamp - (Game.lastTimestamp || timestamp)) / 1000 || 0);
  Game.lastTimestamp = timestamp;
  Game.time += dt;
  if (Game.shake > 0) Game.shake = Math.max(0, Game.shake - dt * 30);

  /* global keys that work in every state */
  if (Input.consumeMute()) {
    Game.muted = !Game.muted;
    SoundFX.muted = Game.muted;
  }

  if (Game.state === 'title') {
    Game.scrollX += 40 * dt; /* the farm drifts by behind the title */
    Game.turkey.runTime += dt;
    if (Input.consumeAny()) startRun();
  } else if (Game.state === 'playing') {
    if (Input.consumePause()) {
      Game.state = 'paused';
    } else {
      updatePlaying(dt);
    }
  } else if (Game.state === 'paused') {
    if (Input.consumePause() || Input.consumeAny()) Game.state = 'playing';
  } else if (Game.state === 'caught' || Game.state === 'escaped') {
    if (Input.consumeRestart() || Input.consumeAny()) startRun();
  }

  updateBursts(dt);
  render();
}

/* applyShot: ?shot=start|play|caught|escaped&seed=N jumps straight to a moment,
   so screenshots of each screen are reproducible. */
function applyShot() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed'));
  if (Number.isInteger(seed)) Game.seed = seed;
  if (!shot) return;

  if (shot === 'play') {
    startRun();
    /* fast-forward a believable mid-run: distance, corn, a few hazards on screen */
    Game.distance = 342;
    Game.score = 418;
    Game.corn = 9;
    Game.speed = 330;
    Game.world = createWorld(Game.seed);
    Game.world.obstacles = [
      { type: 'hay', x: 560, width: 62, height: 52, passed: false, swingPhase: 0 },
      { type: 'oven', x: 780, width: 104, height: 118, passed: false, swingPhase: 0 },
      { type: 'knife', x: 420, width: 46, height: 84, passed: false, swingPhase: 1.2 },
    ];
    Game.world.pickups = [
      { kind: 'corn', x: 300, y: GROUND_Y - 60, taken: false },
      { kind: 'corn', x: 330, y: GROUND_Y - 90, taken: false },
      { kind: 'corn', x: 360, y: GROUND_Y - 60, taken: false },
      { kind: 'feather', x: 660, y: GROUND_Y - 190, taken: false },
      { kind: 'pumpkin', x: 900, y: GROUND_Y - 22, taken: false },
    ];
  } else if (shot === 'caught') {
    startRun();
    Game.distance = 617;
    Game.score = 742;
    Game.corn = 14;
    Game.lives = 0;
    endRun(false);
  } else if (shot === 'escaped') {
    startRun();
    Game.distance = ESCAPE_DISTANCE;
    Game.score = 1240;
    Game.corn = 21;
    endRun(true);
  }
  /* shot=start (or anything else) leaves the title screen up */
}

/* boot: find the canvas, wire input, and start the heartbeat. */
function boot() {
  Game.canvas = $('game');
  Game.ctx = Game.canvas.getContext('2d');
  Game.best = loadBest();
  Game.muted = false;
  Game.turkey = createTurkey();
  Game.farmer = createFarmer();
  Game.world = createWorld(Game.seed);
  Game.sky = createSky(Game.seed);
  Input.init(Game.canvas);
  applyShot();
  requestAnimationFrame(loop);
}

document.addEventListener('DOMContentLoaded', boot);
