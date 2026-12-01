// input.js — keyboard and pointer plumbing for the canvas.
// Normalizes key names, scales pointer coordinates into the 1280x720 canvas space,
// and hands raw events to main.js. No game rules live here.

import { WIDTH, HEIGHT } from './config.js';

export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const w = rect.width || WIDTH;
  const h = rect.height || HEIGHT;
  return {
    x: ((event.clientX - rect.left) / w) * WIDTH,
    y: ((event.clientY - rect.top) / h) * HEIGHT,
  };
}

const PREVENT = new Set([' ', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

export function createInput(canvas, handlers = {}) {
  const pointer = { x: -1, y: -1, inside: false };
  const keys = new Set();

  const keyHandler = (event) => {
    const key = event.key;
    if (PREVENT.has(key)) event.preventDefault();
    if (!event.repeat) keys.add(key);
    if (handlers.onKey) handlers.onKey(key, event);
  };
  const keyUpHandler = (event) => {
    keys.delete(event.key);
  };

  const moveHandler = (event) => {
    const p = canvasPoint(canvas, event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.inside = true;
    if (handlers.onMove) handlers.onMove(p.x, p.y);
  };
  const leaveHandler = () => {
    pointer.inside = false;
  };
  const downHandler = (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    event.preventDefault();
    const p = canvasPoint(canvas, event);
    pointer.x = p.x;
    pointer.y = p.y;
    if (handlers.onClick) handlers.onClick(p.x, p.y);
  };
  const menuHandler = (event) => event.preventDefault();

  window.addEventListener('keydown', keyHandler);
  window.addEventListener('keyup', keyUpHandler);
  canvas.addEventListener('pointermove', moveHandler);
  canvas.addEventListener('pointerleave', leaveHandler);
  canvas.addEventListener('pointerdown', downHandler);
  canvas.addEventListener('contextmenu', menuHandler);

  return {
    pointer,
    keys,
    destroy() {
      window.removeEventListener('keydown', keyHandler);
      window.removeEventListener('keyup', keyUpHandler);
      canvas.removeEventListener('pointermove', moveHandler);
      canvas.removeEventListener('pointerleave', leaveHandler);
      canvas.removeEventListener('pointerdown', downHandler);
      canvas.removeEventListener('contextmenu', menuHandler);
    },
  };
}
