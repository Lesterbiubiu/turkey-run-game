/* Don't Be Dinner! — the farm itself: obstacles, pickups, spawning and collisions. */
'use strict';

/* Obstacle shapes. width/height are the solid hitbox; the drawing may spill a little. */
const OBSTACLE_DEFS = {
  hay:      { width: 62, height: 52,  label: 'hay bale' },
  fence:    { width: 24, height: 66,  label: 'fence' },
  oven:     { width: 104, height: 118, label: 'oven' },
  knife:    { width: 46, height: 84,  label: 'carving knife' },
  mud:      { width: 120, height: 12, label: 'mud puddle' },
  scarecrow:{ width: 42, height: 92,  label: 'scarecrow' },
};

/* createWorld: empty field, ready to scroll. */
function createWorld(seed) {
  return {
    random: mulberry32(seed || 1234),
    obstacles: [],
    pickups: [],
    spawnX: GAME_WIDTH + 80,
    distanceSinceSpawn: 0,
    nextGap: 420,
    mudSlowTimer: 0,
  };
}

/* pickObstacle: weighted by distance — the oven and the knife only show up later. */
function pickObstacle(random, distance) {
  const pool = ['hay', 'hay', 'fence', 'fence', 'scarecrow', 'mud'];
  if (distance > 150) pool.push('oven', 'knife');
  if (distance > 400) pool.push('oven', 'knife', 'fence');
  return pool[Math.floor(random() * pool.length)];
}

/* spawnObstacle: one hazard (and sometimes a snack trail with it). */
function spawnObstacle(world, distance) {
  const type = pickObstacle(world.random, distance);
  const def = OBSTACLE_DEFS[type];
  const obstacle = {
    type: type,
    x: world.spawnX,
    width: def.width,
    height: def.height,
    passed: false,
    swingPhase: world.random() * Math.PI * 2, /* the knife's pendulum */
  };
  world.obstacles.push(obstacle);

  /* a corn arc over jumpable hazards, a line of corn after a mud puddle */
  if (type === 'hay' || type === 'fence' || type === 'scarecrow') {
    for (let i = 0; i < 4; i++) {
      world.pickups.push({
        kind: 'corn',
        x: obstacle.x + 10 + i * 26,
        y: GROUND_Y - 96 - Math.sin((i / 3) * Math.PI) * 42,
        taken: false,
      });
    }
  } else if (type === 'mud') {
    for (let i = 0; i < 3; i++) {
      world.pickups.push({
        kind: 'corn',
        x: obstacle.x + obstacle.width + 30 + i * 28,
        y: GROUND_Y - 36,
        taken: false,
      });
    }
  }

  /* a rare golden feather, high up where only a double jump reaches */
  if (world.random() < 0.16) {
    world.pickups.push({
      kind: 'feather',
      x: world.spawnX + 160,
      y: GROUND_Y - 190,
      taken: false,
    });
  }

  /* a pumpkin bonus, sitting low between hazards */
  if (world.random() < 0.2) {
    world.pickups.push({
      kind: 'pumpkin',
      x: world.spawnX + 260,
      y: GROUND_Y - 22,
      taken: false,
    });
  }
}

/* updateWorld: scroll everything, spawn ahead, drop what fell behind. */
function updateWorld(world, dt, speed, distance) {
  const scroll = speed * dt;
  world.distanceSinceSpawn += scroll;
  if (world.mudSlowTimer > 0) world.mudSlowTimer -= dt;

  if (world.distanceSinceSpawn >= world.nextGap) {
    world.distanceSinceSpawn = 0;
    world.nextGap = 340 + world.random() * 260 - Math.min(140, distance * 0.12);
    spawnObstacle(world, distance);
  }

  for (const obstacle of world.obstacles) {
    obstacle.x -= scroll;
    if (obstacle.type === 'knife') obstacle.swingPhase += dt * 3.2;
  }
  for (const pickup of world.pickups) pickup.x -= scroll;

  world.obstacles = world.obstacles.filter((o) => o.x + o.width > -80);
  world.pickups = world.pickups.filter((p) => p.x > -40 && !p.taken);
}

/* obstacleHitbox: the solid box of a hazard (the knife's is its swinging blade tip). */
function obstacleHitbox(obstacle, time) {
  if (obstacle.type === 'knife') {
    const pivotX = obstacle.x + obstacle.width / 2;
    const pivotY = GROUND_Y - obstacle.height - 6;
    const angle = Math.sin(obstacle.swingPhase) * 0.9;
    const tipX = pivotX + Math.sin(angle) * 58;
    const tipY = pivotY + Math.cos(angle) * 58;
    return { x: tipX - 13, y: tipY - 13, width: 26, height: 26, round: true };
  }
  return {
    x: obstacle.x,
    y: GROUND_Y - obstacle.height,
    width: obstacle.width,
    height: obstacle.height,
  };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x &&
    a.y < b.y + b.height && a.y + a.height > b.y;
}

/* checkCollisions: returns what the turkey ran into this frame. */
function checkCollisions(world, turkey) {
  const result = { hit: null, mud: false, corn: 0, feather: false, pumpkin: false };
  const box = turkeyHitbox(turkey);

  for (const obstacle of world.obstacles) {
    if (obstacle.passed) continue;
    const hit = obstacleHitbox(obstacle, 0);
    if (boxesOverlap(box, hit)) {
      if (obstacle.type === 'mud') {
        result.mud = true;
        obstacle.passed = true;
      } else {
        result.hit = obstacle;
        obstacle.passed = true;
      }
    } else if (obstacle.x + obstacle.width < box.x && !obstacle.passed) {
      obstacle.passed = true; /* cleared it cleanly */
    }
  }

  for (const pickup of world.pickups) {
    if (pickup.taken) continue;
    const pickupBox = { x: pickup.x - 14, y: pickup.y - 14, width: 28, height: 28 };
    if (boxesOverlap(box, pickupBox)) {
      pickup.taken = true;
      if (pickup.kind === 'corn') result.corn += 1;
      if (pickup.kind === 'feather') result.feather = true;
      if (pickup.kind === 'pumpkin') result.pumpkin = true;
    }
  }

  return result;
}

/* drawObstacle: each hazard drawn from shapes, with its own little story. */
function drawObstacle(ctx, obstacle, time) {
  const x = obstacle.x;
  const top = GROUND_Y - obstacle.height;

  if (obstacle.type === 'hay') {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.ellipse(x + 31, GROUND_Y - 24, 32, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a97a24';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x + 31, GROUND_Y - 24, 22, 17, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 8, GROUND_Y - 34);
    ctx.lineTo(x + 54, GROUND_Y - 14);
    ctx.moveTo(x + 8, GROUND_Y - 14);
    ctx.lineTo(x + 54, GROUND_Y - 34);
    ctx.stroke();
  } else if (obstacle.type === 'fence') {
    ctx.fillStyle = '#8a6a42';
    ctx.fillRect(x + 2, top, 7, obstacle.height);
    ctx.fillRect(x + 15, top, 7, obstacle.height);
    ctx.fillStyle = '#a5824f';
    ctx.fillRect(x - 6, top + 12, 36, 8);
    ctx.fillRect(x - 6, top + 34, 36, 8);
  } else if (obstacle.type === 'oven') {
    /* a brick oven, fire glowing in its mouth — the thing the turkey fears most */
    ctx.fillStyle = '#7a4a34';
    ctx.fillRect(x, top, obstacle.width, obstacle.height);
    ctx.fillStyle = '#93583f';
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 3; col++) {
        ctx.fillRect(x + 6 + col * 33, top + 8 + row * 26, 26, 18);
      }
    }
    ctx.fillStyle = '#3a2a1e';
    ctx.beginPath();
    ctx.arc(x + obstacle.width / 2, GROUND_Y - 34, 24, Math.PI, 0);
    ctx.fill();
    const flicker = 0.7 + Math.sin(time * 9 + x) * 0.3;
    ctx.fillStyle = 'rgba(255,' + Math.floor(120 + 80 * flicker) + ',30,0.9)';
    ctx.beginPath();
    ctx.arc(x + obstacle.width / 2, GROUND_Y - 30, 12 * flicker + 6, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#5a3a28';
    ctx.fillRect(x - 8, top - 12, obstacle.width + 16, 12);
    ctx.fillStyle = '#2d2d2d';
    ctx.fillRect(x + obstacle.width / 2 - 6, top - 34, 12, 24);
  } else if (obstacle.type === 'knife') {
    /* a carving knife swinging from a branch, waiting for bad timing */
    const pivotX = x + obstacle.width / 2;
    const pivotY = top - 6;
    const angle = Math.sin(obstacle.swingPhase) * 0.9;
    ctx.strokeStyle = '#5a3a1a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(pivotX - 30, pivotY - 8);
    ctx.lineTo(pivotX + 30, pivotY - 8);
    ctx.stroke();
    const tipX = pivotX + Math.sin(angle) * 58;
    const tipY = pivotY + Math.cos(angle) * 58;
    ctx.strokeStyle = '#c0c8d0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
    ctx.fillStyle = '#e8ecf0';
    ctx.save();
    ctx.translate(tipX, tipY);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(-7, -4);
    ctx.lineTo(7, -4);
    ctx.lineTo(0, 26);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#4a3220';
    ctx.fillRect(pivotX - 5, pivotY - 4, 10, 12);
  } else if (obstacle.type === 'mud') {
    ctx.fillStyle = '#6b4a2a';
    ctx.beginPath();
    ctx.ellipse(x + 60, GROUND_Y + 2, 60, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7d5a34';
    ctx.beginPath();
    ctx.ellipse(x + 40, GROUND_Y + 1, 22, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 82, GROUND_Y + 3, 16, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (obstacle.type === 'scarecrow') {
    ctx.strokeStyle = '#6e4a22';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x + 21, GROUND_Y);
    ctx.lineTo(x + 21, top + 10);
    ctx.moveTo(x + 2, top + 34);
    ctx.lineTo(x + 40, top + 34);
    ctx.stroke();
    ctx.fillStyle = '#c23b2e';
    ctx.beginPath();
    ctx.moveTo(x + 21, top + 6);
    ctx.lineTo(x + 40, top + 40);
    ctx.lineTo(x + 2, top + 40);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(x + 21, top + 4, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0b95c';
    ctx.beginPath();
    ctx.ellipse(x + 21, top - 2, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/* drawPickup: corn, golden feather, pumpkin — the turkey's reasons to keep running. */
function drawPickup(ctx, pickup, time) {
  const bob = Math.sin(time * 4 + pickup.x * 0.05) * 3;
  if (pickup.kind === 'corn') {
    ctx.fillStyle = '#f2c230';
    ctx.beginPath();
    ctx.ellipse(pickup.x, pickup.y + bob, 9, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a41f';
    for (let i = -1; i <= 1; i++) {
      ctx.fillRect(pickup.x - 5 + i * 5, pickup.y + bob - 8, 2, 16);
    }
    ctx.fillStyle = '#5b7a3a';
    ctx.beginPath();
    ctx.moveTo(pickup.x - 8, pickup.y + bob + 10);
    ctx.lineTo(pickup.x + 8, pickup.y + bob + 10);
    ctx.lineTo(pickup.x, pickup.y + bob + 18);
    ctx.closePath();
    ctx.fill();
  } else if (pickup.kind === 'feather') {
    const glow = 0.5 + Math.sin(time * 5) * 0.3;
    ctx.fillStyle = 'rgba(255,215,80,' + glow + ')';
    ctx.beginPath();
    ctx.arc(pickup.x, pickup.y + bob, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f7c873';
    ctx.beginPath();
    ctx.ellipse(pickup.x, pickup.y + bob, 6, 14, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c98f4e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pickup.x, pickup.y + bob - 12);
    ctx.lineTo(pickup.x + 4, pickup.y + bob + 12);
    ctx.stroke();
  } else if (pickup.kind === 'pumpkin') {
    ctx.fillStyle = '#e07840';
    ctx.beginPath();
    ctx.ellipse(pickup.x, pickup.y + bob, 15, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b85a28';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(pickup.x, pickup.y + bob, 8, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#5b7a3a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pickup.x, pickup.y + bob - 12);
    ctx.quadraticCurveTo(pickup.x + 4, pickup.y + bob - 18, pickup.x + 8, pickup.y + bob - 15);
    ctx.stroke();
  }
}
