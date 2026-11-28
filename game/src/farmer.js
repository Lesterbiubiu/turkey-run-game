/* Don't Be Dinner! — the farmer: he never stops chasing, and he shows it. */
'use strict';

/* createFarmer: starts a safe distance behind the turkey. */
function createFarmer() {
  return {
    gap: FARMER_GAP_SAFE,   /* px behind the turkey's x */
    runTime: 0,
    lunge: 0,               /* 0..1, a sudden grab forward right after a stumble */
    hasTurkey: false,
  };
}

/* farmerGapFor: how close the farmer runs, from the turkey's remaining hearts. */
function farmerGapFor(lives) {
  const lost = START_LIVES - lives;
  return FARMER_GAP_SAFE - lost * FARMER_GAP_PER_HEART;
}

/* updateFarmer: he eases toward his gap, and lunges whenever the turkey stumbles. */
function updateFarmer(farmer, lives, dt) {
  farmer.runTime += dt;
  if (farmer.lunge > 0) farmer.lunge = Math.max(0, farmer.lunge - dt * 2.2);
  const target = farmerGapFor(lives);
  farmer.gap += (target - farmer.gap) * Math.min(1, dt * 1.6);
}

/* farmerHitbox: only used for the caught sequence, when he grabs the turkey. */
function farmerHitbox(farmer, turkeyX) {
  const x = turkeyX - farmer.gap - farmer.lunge * 46;
  return { x: x - 26, y: GROUND_Y - 96, width: 52, height: 96 };
}

/* drawFarmer: overalls, straw hat, red shirt, and a very determined walk. */
function drawFarmer(ctx, farmer, turkeyX) {
  const x = turkeyX - farmer.gap - farmer.lunge * 46;
  const feetY = GROUND_Y + 4;
  const step = Math.sin(farmer.runTime * 12);
  const lean = 0.14 + farmer.lunge * 0.25;

  ctx.save();
  ctx.translate(x, feetY);
  ctx.rotate(lean * 0.4);

  /* legs, mid-stride */
  ctx.strokeStyle = '#3a4a6b';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -52);
  ctx.lineTo(-6 + step * 10, 0);
  ctx.moveTo(6, -52);
  ctx.lineTo(6 - step * 10, 0);
  ctx.stroke();

  /* overalls */
  ctx.fillStyle = '#3a4a6b';
  ctx.fillRect(-16, -92, 32, 44);
  ctx.fillStyle = '#c23b2e';
  ctx.fillRect(-16, -92, 32, 16);

  /* arms pumping forward, one hand reaching for the turkey */
  ctx.strokeStyle = '#c23b2e';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(10, -84);
  ctx.lineTo(30 - step * 6, -66 + step * 4);
  ctx.moveTo(-10, -84);
  ctx.lineTo(-24 - step * 6, -70 - step * 4);
  ctx.stroke();
  /* reaching hand */
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(31 - step * 6, -65 + step * 4, 6, 0, Math.PI * 2);
  ctx.fill();

  /* head */
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(0, -104, 13, 0, Math.PI * 2);
  ctx.fill();

  /* moustache and angry brows */
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(-8, -100, 16, 4);
  ctx.fillRect(-9, -112, 8, 3);
  ctx.fillRect(1, -112, 8, 3);

  /* straw hat */
  ctx.fillStyle = '#e0b95c';
  ctx.beginPath();
  ctx.ellipse(0, -112, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -116, 12, 8, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#8a6d2b';
  ctx.fillRect(-12, -116, 24, 3);

  ctx.restore();

  /* his shadow */
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x, GROUND_Y + 8, 30, 6, 0, 0, Math.PI * 2);
  ctx.fill();
}
