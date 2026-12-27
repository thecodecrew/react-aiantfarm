export const ANT_TYPES = Object.freeze({
    FORAGER: 'forager',
    SCOUT: 'scout',
});

export class Ant {
    constructor({ id, x, y, type, state, speed, heading, isScout = false }) {
        this.id = id;
        this.x = x;
        this.y = y;
        this.type = type;
        this.state = state;
        this.speed = speed;
        this.heading = heading;
        this.wanderAngle = (Math.random() - 0.5) * 0.1;
        this.wanderIntensity = 0.025 + Math.random() * 0.025;
        this.gaitPhase = Math.random() * Math.PI * 2;
        this.isScout = isScout;
        this.route = null;
        this.routeIndex = undefined;
        this.routeDirection = 1;
        this.hasFood = false;
        this.nestOpacity = 1;
        this.nestDelay = 0;
        this.nestReemergeDelay = 0;
        this.isNestHidden = false;
        this.isAlive = true;
    }
}