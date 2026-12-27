import {
    moveAntTowardWithWander,
    moveAntSearching,
} from './antMovement.js';
import { createFoodSource, hasReachedFood, hasDetectedFood } from './foodMechanics.js';
import { createSoilGrains, renderFarm } from './farmRenderer.js';
import { Ant, ANT_TYPES } from './ant.js';

const FORAGING = 'foraging';
const RETURNING = 'returning';
const SEARCHING = 'searching';
const WAITING = 'waiting';

export class AntFarmSimulation {
    ants = [];
    nextAntId = 1;
    lastSpawnTime = 0;
    simulationTime = 0;
    maxAnts = 5;
    foodRouteEstablished = false;
    needsNewFood = false;
    scoutAntId = null;
    hasSpawnedFriendlyAnt = false;
    scoutStraightToFood = false;

    constructor(width, height, maxAnts = 5, foodAmount = 15) {
        this.width = width;
        this.height = height;
        this.maxAnts = maxAnts;
        this.reset(foodAmount);
    }

    reset(foodAmount = this.food?.maxAmount ?? 15) {
        this.ants = [];
        this.nextAntId = 1;
        this.lastSpawnTime = 0;
        this.simulationTime = 0;
        this.nest = { x: this.width * 0.2, y: this.height * 0.72, radius: 20 };
        this.food = createFoodSource(this.width, this.height, this.nest, foodAmount);
        this.soilGrains = createSoilGrains(this.width, this.height);
        this.foodRouteEstablished = false;
        this.needsNewFood = false;
        this.scoutAntId = null;
        this.hasSpawnedFriendlyAnt = false;
    }

    setMaxAnts(value) {
        this.maxAnts = value;
    }

    setFoodAmount(value) {
        this.food.maxAmount = value;
        this.food.amount = Math.min(this.food.amount, value);
        if (this.food.amount <= 0) {
            this.needsNewFood = true;
            this.sendForagersHome();
        }
    }

    setScoutStraightToFood(value) {
        this.scoutStraightToFood = Boolean(value);
    }

    getAntCount() {
        return this.ants.length;
    }

    resetIfNoWorkers() {
        const hasActiveWorker = this.ants.some((ant) =>
            ant.isAlive
            && (ant.type === ANT_TYPES.SCOUT || ant.type === ANT_TYPES.FORAGER)
            && (ant.state === SEARCHING || ant.state === FORAGING || ant.state === RETURNING));
        if (!this.hasSpawnedFriendlyAnt || hasActiveWorker) return false;

        this.reset(this.food.maxAmount);
        return true;
    }

    update(speedMultiplier = 1) {
        if (this.resetIfNoWorkers()) return;

        this.simulationTime += 1000 / 60;

        if (this.ants.length < this.maxAnts && this.simulationTime - this.lastSpawnTime > 250) {
            this.ants.push(this.createAnt());
            this.hasSpawnedFriendlyAnt = true;
            this.lastSpawnTime = this.simulationTime;
        }

        this.ants.forEach((ant) => {
            const stepDistance = ant.speed * speedMultiplier;

            if (ant.nestDelay > 0) {
                ant.nestDelay -= 1000 / 60;
                ant.nestOpacity = 0;
                return;
            }

            if (ant.nestReemergeDelay > 0) {
                ant.nestReemergeDelay -= 1000 / 60;
                ant.nestOpacity = Math.min(1, 1 - ant.nestReemergeDelay / 350);
                return;
            }

            if (ant.isNestHidden) {
                ant.nestOpacity = 0;
                return;
            }

            if (ant.state === SEARCHING) {
                if (this.scoutStraightToFood) {
                    moveAntTowardWithWander(ant, this.food, stepDistance);
                } else if (hasDetectedFood(ant, this.food)) {
                    moveAntTowardWithWander(ant, this.food, stepDistance);
                } else {
                    moveAntSearching(ant, this.width, this.height, stepDistance);
                }

                if (hasReachedFood(ant, this.food)) {
                    ant.state = RETURNING;
                    ant.hasFood = true;
                    this.collectFood();
                }
            } else if (ant.state === FORAGING) {
                moveAntTowardWithWander(ant, this.food, stepDistance);

                if (hasReachedFood(ant, this.food)) {
                    ant.state = RETURNING;
                    ant.hasFood = true;
                    ant.route = null;
                    this.collectFood();
                }
            } else if (ant.state === RETURNING) {
                this.updateReturningAnt(ant, stepDistance);
            }
        });

        this.finishNewSearchIfReady();

        this.ants = this.ants.filter((ant) => ant.isAlive);

        if (this.resetIfNoWorkers()) return;

    }

    render(ctx) {
        renderFarm(ctx, {
            width: this.width,
            height: this.height,
            nest: this.nest,
            food: this.food,
            ants: this.ants,
            soilGrains: this.soilGrains,
        });
    }

    createAnt(type = null) {
        const id = this.nextAntId++;
        const isScout = type ? type === ANT_TYPES.SCOUT : this.scoutAntId === null;
        const antType = type ?? (isScout ? ANT_TYPES.SCOUT : ANT_TYPES.FORAGER);
        if (isScout) this.scoutAntId = id;

        const ant = new Ant({
            id,
            x: this.nest.x,
            y: this.nest.y,
            type: antType,
            state: isScout ? SEARCHING : WAITING,
            speed: 0.42 + Math.random() * 0.18,
            heading: Math.random() * Math.PI * 2,
            isScout,
        });
        if (!isScout) {
            ant.isNestHidden = true;
            ant.nestOpacity = 0;
        }
        return ant;
    }

    updateReturningAnt(ant, stepDistance) {
        moveAntTowardWithWander(ant, this.nest, stepDistance);
        const reachedNest = Math.hypot(ant.x - this.nest.x, ant.y - this.nest.y) < this.nest.radius;

        if (reachedNest) this.antReturned(ant);
    }

    collectFood() {
        this.food.amount = Math.max(0, this.food.amount - 1);
        if (this.food.amount <= 0) {
            this.needsNewFood = true;
            this.sendForagersHome();
        }
    }

    sendForagersHome() {
        this.ants.forEach((ant) => {
            if (ant.state === FORAGING || ant.state === SEARCHING) {
                ant.state = RETURNING;
                ant.route = null;
                ant.routeIndex = undefined;
                ant.routeDirection = 1;
            }
        });
    }

    moveAntHome(ant, distance) {
        moveAntTowardWithWander(ant, this.nest, distance);
        return Math.hypot(ant.x - this.nest.x, ant.y - this.nest.y) < this.nest.radius;
    }

    antReturned(ant) {
        const returnedWithFood = ant.hasFood;
        ant.hasFood = false;
        ant.nestOpacity = 0;
        ant.nestDelay = 350;
        ant.nestReemergeDelay = 350;

        if (ant.isScout && returnedWithFood && !this.foodRouteEstablished) {
            this.foodRouteEstablished = true;
            this.ants.forEach((waitingAnt) => {
                if (waitingAnt.state === WAITING) {
                    waitingAnt.isNestHidden = false;
                    waitingAnt.nestOpacity = 0;
                    waitingAnt.nestReemergeDelay = 350;
                    waitingAnt.state = FORAGING;
                    waitingAnt.route = null;
                    waitingAnt.routeIndex = undefined;
                }
            });
        }

        ant.state = ant.isScout || this.foodRouteEstablished ? FORAGING : WAITING;
        if (!ant.isScout && !this.foodRouteEstablished) {
            ant.isNestHidden = true;
            ant.nestOpacity = 0;
        }
        ant.route = null;
        ant.routeIndex = undefined;
        ant.routeDirection = 1;
    }

    finishNewSearchIfReady() {
        if (!this.needsNewFood) return;

        const hasReturningForager = this.ants.some((ant) =>
            ant.state === RETURNING && ant.type === ANT_TYPES.FORAGER);
        if (hasReturningForager) return;

        this.food = createFoodSource(this.width, this.height, this.nest, this.food.maxAmount, this.food);
        this.foodRouteEstablished = false;
        this.needsNewFood = false;

        this.ants.forEach((ant) => {
            ant.state = ant.isScout ? WAITING : RETURNING;
            ant.route = null;
            ant.routeIndex = undefined;
        });

        let scout = this.ants.find((ant) => ant.id === this.scoutAntId)
            ?? this.ants[0];

        if (!scout) {
            scout = this.createAnt(ANT_TYPES.SCOUT);
            this.ants.push(scout);
            this.hasSpawnedFriendlyAnt = true;
        }

        scout.isScout = true;
        this.scoutAntId = scout.id;
        scout.state = SEARCHING;
        scout.hasFood = false;
        scout.heading = Math.random() * Math.PI * 2;
        scout.wanderAngle = 0;
    }
}