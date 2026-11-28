/* Don't Be Dinner! — tuning constants and helpers shared by every module. */
'use strict';

/* Canvas playfield (internal pixels; CSS scales it to the screen). */
const GAME_WIDTH = 960;
const GAME_HEIGHT = 540;
const GROUND_Y = 470;

/* The run. */
const ESCAPE_DISTANCE = 1000;      /* metres to run before the turkey is free */
const START_SPEED = 260;           /* world scroll, px per second */
const MAX_SPEED = 580;
const SPEED_RAMP = 9;              /* extra px/s gained every 100 metres */
const METRES_PER_PIXEL = 1 / 50;   /* 50 scrolled px = 1 metre of escape */
const START_LIVES = 3;

/* The turkey. */
const TURKEY_X = 180;              /* the turkey never moves sideways; the world does */
const TURKEY_BODY_WIDTH = 56;
const TURKEY_BODY_HEIGHT = 62;
const TURKEY_SLIDE_HEIGHT = 34;
const GRAVITY = 2600;
const JUMP_VELOCITY = -950;
const DOUBLE_JUMP_VELOCITY = -820;
const SLIDE_SECONDS = 0.55;
const INVINCIBLE_SECONDS = 1.4;

/* The farmer. He starts this far behind the turkey and closes in as hearts are lost. */
const FARMER_GAP_SAFE = 150;
const FARMER_GAP_PER_HEART = 34;

/* Pickups. */
const CORN_POINTS = 10;
const PUMPKIN_POINTS = 25;
const FEATHER_POINTS = 50;

/* Deterministic random numbers, so a ?seed= screenshot run looks the same twice. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function $(id) {
  return document.getElementById(id);
}
