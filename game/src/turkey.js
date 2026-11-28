/* Don't Be Dinner! — the turkey: physics, stumbles and all of its drawing. */
'use strict';

/* createTurkey: a fresh turkey at the start of a run. */
function createTurkey() {
  return {
    x: TURKEY_X,
    y: GROUND_Y,          /* y is the turkey's feet */
    vy: 0,
    jumpsUsed: 0,
    onGround: true,
    sliding: false,
    slideTimer: 0,
    invincibleTimer: 0,
    runTime: 0,           /* drives the leg-flap animation */
    stumbleFlash: 0,      /* white flash right after a hit */
    dead: false,
  };
}

/* updateTurkey: gravity, jumps, slides, and the farmer's shadow never touching it. */
function updateTurkey(turkey, dt) {
  turkey.runTime += dt;

  if (turkey.invincibleTimer > 0) turkey.invincibleTimer -= dt;
  if (turkey.stumbleFlash > 0) turkey.stumbleFlash -= dt;

  if (turkey.sliding) {
    turkey.slideTimer -= dt;
    if (turkey.slideTimer <= 0) turkey.sliding = false;
  }

  /* a queued jump: first jump from the ground, second one mid-air */
  if (Input.consumeJump()) {
    if (turkey.onGround) {
      turkey.vy = JUMP_VELOCITY;
      turkey.jumpsUsed = 1;
      turkey.onGround = false;
      turkey.sliding = false;
      SoundFX.jump();
    } else if (turkey.jumpsUsed < 2) {
      turkey.vy = DOUBLE_JUMP_VELOCITY;
      turkey.jumpsUsed = 2;
      turkey.sliding = false;
      SoundFX.doubleJump();
    }
  }

  /* a queued slide: only useful on the ground, and it cancels a jump's hang time */
  if (Input.consumeSlide() && turkey.onGround && !turkey.sliding) {
    turkey.sliding = true;
    turkey.slideTimer = SLIDE_SECONDS;
  }

  turkey.vy += GRAVITY * dt;
  turkey.y += turkey.vy * dt;
  if (turkey.y >= GROUND_Y) {
    turkey.y = GROUND_Y;
    turkey.vy = 0;
    turkey.onGround = true;
    turkey.jumpsUsed = 0;
  } else {
    turkey.onGround = false;
  }
}

/* turkeyHitbox: a forgiving box, shorter while sliding. */
function turkeyHitbox(turkey) {
  const height = turkey.sliding ? TURKEY_SLIDE_HEIGHT : TURKEY_BODY_HEIGHT;
  return {
    x: turkey.x - TURKEY_BODY_WIDTH / 2 + 8,
    y: turkey.y - height + 4,
    width: TURKEY_BODY_WIDTH - 16,
    height: height - 6,
  };
}

/* drawTurkey: a plump brown bird, drawn with canvas shapes — no image files. */
function drawTurkey(ctx, turkey) {
  const feetY = turkey.y;
  const bodyH = turkey.sliding ? TURKEY_SLIDE_HEIGHT : TURKEY_BODY_HEIGHT;
  const bodyW = turkey.sliding ? TURKEY_BODY_WIDTH + 22 : TURKEY_BODY_WIDTH;
  const cx = turkey.x;
  const cy = feetY - bodyH / 2;

  /* blink while invincible after a hit */
  if (turkey.invincibleTimer > 0 && Math.floor(turkey.runTime * 14) % 2 === 0) {
    ctx.globalAlpha = 0.35;
  }

  const flap = Math.sin(turkey.runTime * 14) * (turkey.onGround ? 1 : 0.3);

  /* tail feathers, fanned behind */
  ctx.fillStyle = '#8a5a2b';
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.translate(cx - bodyW / 2 + 4, cy - 6);
    ctx.rotate(-0.5 + i * 0.28);
    ctx.beginPath();
    ctx.ellipse(-16, -14, 7, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#c98f4e';
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.translate(cx - bodyW / 2 + 4, cy - 6);
    ctx.rotate(-0.5 + i * 0.28);
    ctx.beginPath();
    ctx.ellipse(-16, -18, 3.5, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* body */
  const bodyGrad = ctx.createLinearGradient(cx, cy - bodyH / 2, cx, cy + bodyH / 2);
  bodyGrad.addColorStop(0, '#a9713d');
  bodyGrad.addColorStop(1, '#7a4a22');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, bodyW / 2, bodyH / 2, 0, 0, Math.PI * 2);
  ctx.fill();

  /* belly patch */
  ctx.fillStyle = '#d9b380';
  ctx.beginPath();
  ctx.ellipse(cx + 6, cy + 10, bodyW / 4, bodyH / 4, 0, 0, Math.PI * 2);
  ctx.fill();

  /* wing, flapping as it runs */
  ctx.fillStyle = '#6e3f1c';
  ctx.save();
  ctx.translate(cx - 4, cy + 2);
  ctx.rotate(flap * 0.35);
  ctx.beginPath();
  ctx.ellipse(-6, 0, 16, 9, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  /* neck and head */
  const headX = cx + bodyW / 2 - 2;
  const headY = cy - bodyH / 2 + 2;
  ctx.strokeStyle = '#a9713d';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx + 12, cy - 8);
  ctx.lineTo(headX, headY + 6);
  ctx.stroke();

  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.arc(headX + 2, headY, 13, 0, Math.PI * 2);
  ctx.fill();

  /* beak */
  ctx.fillStyle = '#e8a13a';
  ctx.beginPath();
  ctx.moveTo(headX + 10, headY - 2);
  ctx.lineTo(headX + 24, headY + 3);
  ctx.lineTo(headX + 10, headY + 7);
  ctx.closePath();
  ctx.fill();

  /* wattle */
  ctx.fillStyle = '#d43d2a';
  ctx.beginPath();
  ctx.ellipse(headX + 8, headY + 10, 4, 7, 0.2, 0, Math.PI * 2);
  ctx.fill();

  /* eye, wide and worried */
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(headX + 5, headY - 4, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath();
  ctx.arc(headX + 6.5, headY - 4, 2.2, 0, Math.PI * 2);
  ctx.fill();

  /* legs: a quick two-step while running, tucked while airborne */
  ctx.strokeStyle = '#e8a13a';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  if (turkey.onGround && !turkey.sliding) {
    const step = Math.sin(turkey.runTime * 16) * 8;
    ctx.beginPath();
    ctx.moveTo(cx - 8, feetY - 4);
    ctx.lineTo(cx - 8 + step, feetY);
    ctx.moveTo(cx + 8, feetY - 4);
    ctx.lineTo(cx + 8 - step, feetY);
    ctx.stroke();
  } else if (!turkey.onGround) {
    ctx.beginPath();
    ctx.moveTo(cx - 8, feetY - 4);
    ctx.lineTo(cx - 14, feetY + 2);
    ctx.moveTo(cx + 8, feetY - 4);
    ctx.lineTo(cx + 14, feetY + 2);
    ctx.stroke();
  }

  /* stumble flash */
  if (turkey.stumbleFlash > 0) {
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx, cy, bodyW / 2 + 4, bodyH / 2 + 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalAlpha = 1;
}
