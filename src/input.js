/**
 * Dead Hungry — First-person input.
 * Mouse look from screen center (no pointer lock required).
 * WASD movement relative to camera.
 * Interact with E / click.
 */

import * as THREE from 'three';

export class Input {
  constructor(game, camera, canvas) {
    this.game = game;
    this.camera = camera;
    this.canvas = canvas;
    this.keys = new Set();
    this.justPressed = new Set();
    this.lastMouse = { x: 0, y: 0 };
    this.hasMouse = false;

    this._forward = new THREE.Vector3();
    this._right = new THREE.Vector3();

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onMouseMove = this._onMouseMove.bind(this);
    this._onMouseDown = this._onMouseDown.bind(this);

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('mousedown', this._onMouseDown);

    this.canvas.tabIndex = 0;
    this.canvas.style.outline = 'none';

    // Click canvas to focus and start interacting
    this.canvas.addEventListener('click', () => {
      this.canvas.focus();
    });
  }

  _onKeyDown(e) {
    this.keys.add(e.code);
    this.justPressed.add(e.code);
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyE'].includes(e.code)) {
      e.preventDefault();
    }
  }

  _onKeyUp(e) {
    this.keys.delete(e.code);
  }

  _onMouseMove(e) {
    // Rotate camera based on mouse delta from last position
    if (!this.hasMouse) {
      this.lastMouse = { x: e.clientX, y: e.clientY };
      this.hasMouse = true;
      return;
    }
    const dx = (e.clientX - this.lastMouse.x) * 0.004;
    const dy = (e.clientY - this.lastMouse.y) * 0.004;
    this.lastMouse = { x: e.clientX, y: e.clientY };
    this.game.rotateCamera(dx, dy);
  }

  _onMouseDown() {
    this.justPressed.add('Interact');
  }

  update(dt) {
    const game = this.game;
    if (game.state === 'MENU' || game.state === 'GAME_OVER') {
      this.justPressed.clear();
      return;
    }

    // Movement relative to camera direction (flattened to XZ plane)
    const speed = 120;
    const move = speed * dt;
    let dx = 0, dz = 0;

    this.camera.getWorldDirection(this._forward);
    this._forward.y = 0;
    this._forward.normalize();
    this._right.crossVectors(this._forward, new THREE.Vector3(0, 1, 0));
    this._right.normalize();

    if (this.keys.has('KeyW')) {
      dx += this._forward.x * move;
      dz += this._forward.z * move;
    }
    if (this.keys.has('KeyS')) {
      dx -= this._forward.x * move;
      dz -= this._forward.z * move;
    }
    if (this.keys.has('KeyA')) {
      dx -= this._right.x * move;
      dz -= this._right.z * move;
    }
    if (this.keys.has('KeyD')) {
      dx += this._right.x * move;
      dz += this._right.z * move;
    }

    game.movePlayer(dx, dz);

    // Interact (E or click)
    if (this.justPressed.has('KeyE') || this.justPressed.has('Interact')) {
      game.interact();
    }

    this.justPressed.clear();
  }
}
