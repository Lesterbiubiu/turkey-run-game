/* Don't Be Dinner! — the farm at dusk: sky, parallax hills, particles and the HUD. */
'use strict';

/* createSky: a handful of clouds and drifting leaves, seeded so shots repeat. */
function createSky(seed) {
  const random = mulberry32(seed || 777);
  const clouds = [];
  for (let i = 0; i < 7; i++) {
    clouds.push({
      x: random() * GAME_WIDTH,
      y: 40 + random() * 120,
      scale: 0.7 + random() * 0.9,
      speed: 6 + random() * 10,
    });
  }
  const leaves = [];
  for (let i = 0; i < 26; i++) {
    leaves.push({
      x: random() * GAME_WIDTH,
      y: random() * GAME_HEIGHT,
      size: 3 + random() * 4,
      speed: 20 + random() * 30,
      sway: random() * Math.PI * 2,
    });
  }
  return { clouds, leaves };
}

/* skyColors: dawn gold gives way to noon blue, then to a long dusk as you escape. */
function skyColors(distance) {
  const t = clamp(distance / ESCAPE_DISTANCE, 0, 1);
  if (t < 0.45) {
    const k = t / 0.45;
    return {
      top: mixColor([255, 190, 110], [122, 184, 230], k),
      bottom: mixColor([255, 226, 160], [214, 238, 250], k),
      sun: [255, 214, 110],
    };
  }
  const k = (t - 0.45) / 0.55;
  return {
    top: mixColor([122, 184, 230], [94, 74, 130], k),
    bottom: mixColor([214, 238, 250], [240, 150, 100], k),
    sun: [255, 170, 80],
  };
}

function mixColor(a, b, k) {
  return [
    Math.round(lerp(a[0], b[0], k)),
    Math.round(lerp(a[1], b[1], k)),
    Math.round(lerp(a[2], b[2], k)),
  ];
}

function rgb(color) {
  return 'rgb(' + color[0] + ',' + color[1] + ',' + color[2] + ')';
}

/* drawBackground: gradient sky, sun, clouds, hills, trees, fence and ground. */
function drawBackground(ctx, sky, distance, scrollX, time) {
  const colors = skyColors(distance);

  const grad = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
  grad.addColorStop(0, rgb(colors.top));
  grad.addColorStop(0.62, rgb(colors.bottom));
  grad.addColorStop(0.62, '#8a9a5b');
  grad.addColorStop(1, '#6e7f45');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  /* low sun, sliding down as the escape goes on */
  const sunX = GAME_WIDTH - 150;
  const sunY = 70 + clamp(distance / ESCAPE_DISTANCE, 0, 1) * 90;
  ctx.fillStyle = rgb(colors.sun);
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,230,160,0.35)';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 48, 0, Math.PI * 2);
  ctx.fill();

  /* clouds drift slowly */
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const cloud of sky.clouds) {
    const cx = ((cloud.x - scrollX * 0.05) % (GAME_WIDTH + 200) + GAME_WIDTH + 200) % (GAME_WIDTH + 200) - 100;
    ctx.beginPath();
    ctx.ellipse(cx, cloud.y, 42 * cloud.scale, 15 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 26 * cloud.scale, cloud.y + 4, 28 * cloud.scale, 12 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 26 * cloud.scale, cloud.y + 5, 24 * cloud.scale, 11 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  /* distant hills */
  ctx.fillStyle = '#7d9155';
  ctx.beginPath();
  ctx.moveTo(0, 380);
  for (let x = 0; x <= GAME_WIDTH; x += 60) {
    const hx = x - ((scrollX * 0.15) % 120);
    ctx.lineTo(hx, 360 + Math.sin((x + scrollX * 0.15) * 0.012) * 22);
  }
  ctx.lineTo(GAME_WIDTH, 470);
  ctx.lineTo(0, 470);
  ctx.closePath();
  ctx.fill();

  /* a row of trees on the ridge */
  ctx.fillStyle = '#5d7040';
  for (let x = 20; x < GAME_WIDTH + 80; x += 90) {
    const tx = x - ((scrollX * 0.3) % 90);
    ctx.beginPath();
    ctx.moveTo(tx, 330);
    ctx.lineTo(tx - 17, 372);
    ctx.lineTo(tx + 17, 372);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(tx - 3, 372, 6, 12);
  }

  /* the farm fence, scrolling past */
  ctx.strokeStyle = '#7a5a36';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 428);
  ctx.lineTo(GAME_WIDTH, 428);
  ctx.moveTo(0, 448);
  ctx.lineTo(GAME_WIDTH, 448);
  ctx.stroke();
  ctx.fillStyle = '#6e4a22';
  for (let x = 10; x < GAME_WIDTH + 60; x += 70) {
    const fx = x - (scrollX % 70);
    ctx.fillRect(fx, 414, 8, 46);
  }

  /* ground */
  ctx.fillStyle = '#8a6a3d';
  ctx.fillRect(0, GROUND_Y, GAME_WIDTH, GAME_HEIGHT - GROUND_Y);
  ctx.fillStyle = '#9a7a48';
  ctx.fillRect(0, GROUND_Y, GAME_WIDTH, 8);
  ctx.fillStyle = '#7a5a30';
  for (let x = 14; x < GAME_WIDTH + 40; x += 56) {
    const gx = x - (scrollX % 56);
    ctx.beginPath();
    ctx.ellipse(gx, GROUND_Y + 42, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  /* drifting autumn leaves */
  for (const leaf of sky.leaves) {
    const lx = ((leaf.x - scrollX * 0.4 - time * leaf.speed) % (GAME_WIDTH + 40) + GAME_WIDTH + 40) % (GAME_WIDTH + 40) - 20;
    const ly = leaf.y + Math.sin(time * 2 + leaf.sway) * 8;
    ctx.fillStyle = 'rgba(200,120,40,0.75)';
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(time + leaf.sway);
    ctx.fillRect(-leaf.size / 2, -leaf.size / 4, leaf.size, leaf.size / 2);
    ctx.restore();
  }
}

/* drawFeatherBurst: the little explosion of feathers when the turkey is hit. */
function drawFeatherBurst(ctx, burst) {
  for (const feather of burst.pieces) {
    ctx.save();
    ctx.translate(feather.x, feather.y);
    ctx.rotate(feather.rot);
    ctx.fillStyle = feather.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/* drawHearts: three hearts, empty ones for lost lives. */
function drawHearts(ctx, lives, x, y) {
  for (let i = 0; i < START_LIVES; i++) {
    const hx = x + i * 30;
    ctx.fillStyle = i < lives ? '#e23b2e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(hx, y + 8);
    ctx.bezierCurveTo(hx - 10, y - 2, hx - 5, y - 10, hx, y - 3);
    ctx.bezierCurveTo(hx + 5, y - 10, hx + 10, y - 2, hx, y + 8);
    ctx.fill();
  }
}

/* drawHUD: score, distance to freedom, hearts, and the farmer's danger meter. */
function drawHUD(ctx, hud) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,14,8,0.55)';
  roundRect(ctx, 12, 10, 300, 74, 12);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('SCORE ' + hud.score, 26, 38);

  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(Math.floor(hud.distance) + ' m  /  ' + ESCAPE_DISTANCE + ' m to freedom', 26, 62);

  /* escape progress bar */
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 26, 68, 180, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#7ed957';
  roundRect(ctx, 26, 68, 180 * clamp(hud.distance / ESCAPE_DISTANCE, 0, 1), 8, 4);
  ctx.fill();

  drawHearts(ctx, hud.lives, 226, 24);

  /* farmer danger meter, top right */
  ctx.fillStyle = 'rgba(20,14,8,0.55)';
  roundRect(ctx, GAME_WIDTH - 238, 10, 226, 46, 12);
  ctx.fill();
  ctx.fillStyle = '#ffb199';
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillText('FARMER', GAME_WIDTH - 224, 29);
  const danger = clamp(hud.danger, 0, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, GAME_WIDTH - 224, 34, 198, 10, 5);
  ctx.fill();
  ctx.fillStyle = danger > 0.66 ? '#e23b2e' : danger > 0.33 ? '#f2a541' : '#7ed957';
  roundRect(ctx, GAME_WIDTH - 224, 34, 198 * danger, 10, 5);
  ctx.fill();

  /* pause and mute hints, bottom right */
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('P pause · M ' + (hud.muted ? 'unmute' : 'mute'), GAME_WIDTH - 14, GAME_HEIGHT - 12);
  ctx.restore();
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

/* drawTitleScreen: the game's front door — turkey, farmer, and the stakes. */
function drawTitleScreen(ctx, time, best) {
  ctx.fillStyle = 'rgba(30,18,8,0.45)';
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.fillText('THANKSGIVING IS COMING…', GAME_WIDTH / 2, 92);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 84px "Trebuchet MS", sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 5;
  ctx.fillText("DON'T BE DINNER!", GAME_WIDTH / 2, 180);
  ctx.shadowOffsetY = 0;

  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.fillText('— The Great Turkey Escape —', GAME_WIDTH / 2, 222);

  ctx.fillStyle = '#ffffff';
  ctx.font = '20px "Trebuchet MS", sans-serif';
  ctx.fillText('Outrun the farmer. Dodge the oven and the carving knife.', GAME_WIDTH / 2, 268);
  ctx.fillText('Grab corn, feathers and pumpkins — and make it 1000 m to freedom.', GAME_WIDTH / 2, 296);

  const blink = 0.8 + Math.sin(time * 4) * 0.2;
  ctx.fillStyle = 'rgba(20,14,8,0.6)';
  roundRect(ctx, GAME_WIDTH / 2 - 270, 324, 540, 46, 12);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,' + blink.toFixed(2) + ')';
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.fillText('PRESS SPACE OR CLICK TO RUN', GAME_WIDTH / 2, 356);

  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
  ctx.fillText('Jump: SPACE / ↑ / click (twice = double jump)      Slide: ↓ or S', GAME_WIDTH / 2, 404);
  ctx.fillText('3 hearts. Every stumble brings the farmer closer.', GAME_WIDTH / 2, 430);

  if (best && best.score > 0) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
    ctx.fillText('Best run: ' + best.score + ' points · ' + Math.floor(best.distance) + ' m', GAME_WIDTH / 2, 468);
  }
}

/* drawEndScreen: caught by the farmer, or free at last — with the run's numbers. */
function drawEndScreen(ctx, result, time) {
  ctx.fillStyle = result.won ? 'rgba(20,50,20,0.55)' : 'rgba(40,10,6,0.6)';
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  ctx.textAlign = 'center';
  ctx.fillStyle = result.won ? '#7ed957' : '#ff6a4d';
  ctx.font = 'bold 76px "Trebuchet MS", sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowOffsetY = 5;
  ctx.fillText(result.won ? 'ESCAPED!' : 'CAUGHT!', GAME_WIDTH / 2, 160);
  ctx.shadowOffsetY = 0;

  ctx.fillStyle = '#ffffff';
  ctx.font = '24px "Trebuchet MS", sans-serif';
  ctx.fillText(
    result.won
      ? 'The turkey made it 1000 m — Thanksgiving is cancelled (for him).'
      : 'The farmer got his turkey. The oven was already warm…',
    GAME_WIDTH / 2, 210,
  );

  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 28px "Trebuchet MS", sans-serif';
  ctx.fillText('SCORE  ' + result.score, GAME_WIDTH / 2, 268);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px "Trebuchet MS", sans-serif';
  ctx.fillText('Distance  ' + Math.floor(result.distance) + ' m     ·     Corn  ' + result.corn +
    '     ·     Best  ' + result.best, GAME_WIDTH / 2, 308);

  if (result.newBest) {
    ctx.fillStyle = '#7ed957';
    ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.fillText('★ NEW BEST RUN! ★', GAME_WIDTH / 2, 348);
  }

  const blink = 0.8 + Math.sin(time * 4) * 0.2;
  ctx.fillStyle = 'rgba(20,14,8,0.6)';
  roundRect(ctx, GAME_WIDTH / 2 - 280, 372, 560, 46, 12);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,' + blink.toFixed(2) + ')';
  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.fillText('PRESS R OR CLICK TO RUN AGAIN', GAME_WIDTH / 2, 404);
}

/* drawPaused: a simple frozen veil. */
function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20,14,8,0.55)';
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 56px "Trebuchet MS", sans-serif';
  ctx.fillText('PAUSED', GAME_WIDTH / 2, GAME_HEIGHT / 2 - 10);
  ctx.font = '20px "Trebuchet MS", sans-serif';
  ctx.fillText('Press P to keep running', GAME_WIDTH / 2, GAME_HEIGHT / 2 + 30);
}
