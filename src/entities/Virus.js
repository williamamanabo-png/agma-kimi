import { CONFIG, radiusToMass } from '../config.js';

// Green spiky virus. Big cells that touch it pop into many pieces; huge cells
// can eat it for a small mass bonus. Rendered as a many-pointed polygon.
export class Virus {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = CONFIG.radius.virus;
    this.mass = radiusToMass(this.radius); // mass = size²/100
    this.spikes = 30;
    this.color = CONFIG.colors.virus;
    this.stroke = CONFIG.colors.virusStroke;
    this.pulsePhase = Math.random() * Math.PI * 2;
  }
}
