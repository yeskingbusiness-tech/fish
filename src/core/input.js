/**
 * Input handling — pointer lock, WASD movement, mouse look, interact.
 */

export class Input {
  constructor(canvas, onInteract) {
    this.canvas = canvas;
    this.onInteract = onInteract;
    this.keys = new Set();
    this.pointerLocked = false;
    this.yaw = 0;
    this.pitch = -0.25; // look slightly down so floor is in view

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onMouseMove = this._onMouseMove.bind(this);
    this._onPointerChange = this._onPointerChange.bind(this);
    this._onClick = this._onClick.bind(this);

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('mousemove', this._onMouseMove);
    document.addEventListener('pointerlockchange', this._onPointerChange);
    canvas.addEventListener('click', this._onClick);
    canvas.tabIndex = 0;
    canvas.style.outline = 'none';
  }

  _onKeyDown(e) {
    this.keys.add(e.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyE'].includes(e.code)) {
      e.preventDefault();
    }
  }

  _onKeyUp(e) {
    this.keys.delete(e.code);
  }

  _onMouseMove(e) {
    if (!this.pointerLocked) return;
    this.yaw -= e.movementX * 0.003;
    this.pitch -= e.movementY * 0.003;
    this.pitch = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, this.pitch));
  }

  _onPointerChange() {
    this.pointerLocked = document.pointerLockElement === this.canvas;
  }

  _onClick() {
    if (this.pointerLocked && this.onInteract) {
      this.onInteract();
    }
  }

  requestLock() {
    this.canvas.requestPointerLock();
  }

  getMovement(dt) {
    const speed = 12;
    const move = speed * dt;
    let dx = 0, dz = 0;

    // Camera forward (flattened to XZ plane) from yaw
    const fx = -Math.sin(this.yaw);
    const fz = -Math.cos(this.yaw);
    const rx = Math.cos(this.yaw);
    const rz = Math.sin(this.yaw);

    if (this.keys.has('KeyW')) { dx += fx * move; dz += fz * move; }
    if (this.keys.has('KeyS')) { dx -= fx * move; dz -= fz * move; }
    if (this.keys.has('KeyA')) { dx -= rx * move; dz -= rz * move; }
    if (this.keys.has('KeyD')) { dx += rx * move; dz += rz * move; }

    return { dx, dz };
  }

  isLocked() {
    return this.pointerLocked;
  }

  getYaw() {
    return this.yaw;
  }

  getPitch() {
    return this.pitch;
  }
}
