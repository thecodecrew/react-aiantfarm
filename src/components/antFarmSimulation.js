import {
    moveAntTowardWithWander,
    moveAntSearching,
} from './antMovement.js';
import { createFoodSource, hasReachedFood, hasDetectedFood } from './foodMechanics.js';
import { createSoilGrains, renderFarm } from './farmRenderer.js';
import { TunnelNetwork } from './tunneling.js';
import { Ant, ANT_TYPES } from './ant.js';

const FORAGING = 'foraging';
const RETURNING = 'returning';
const SEARCHING = 'searching';
const WAITING = 'waiting';
const TUNNEL_POINT_SPACING = 4;
const TUNNELING_ENABLED = false;
const TUNNEL_LIFETIME_MS = 60_000;
const TUNNEL_CLEANUP_INTERVAL_MS = 5_000;

export class AntFarmSimulation {
    ants = [];
    nextAntId = 1;
    lastSpawnTime = 0;
    simulationTime = 0;
    maxAnts = 5;
    tunnelNetwork = null;
    scoutPath = [];
    tunnelEstablished = false;
    foodRouteEstablished = false;
    needsNewTunnel = false;
    scoutAntId = null;
    nextTunnelCleanupTime = 0;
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
        this.scoutPath = [{ x: this.nest.x, y: this.nest.y }];
        this.tunnelNetwork = TUNNELING_ENABLED ? new TunnelNetwork() : null;
        if (this.tunnelNetwork) this.tunnelNetwork.getOrCreateNode(this.nest);
        this.tunnelEstablished = false;
        this.foodRouteEstablished = false;
        this.needsNewTunnel = false;
        this.scoutAntId = null;
        this.nextTunnelCleanupTime = 0;
        this.hasSpawnedFriendlyAnt = false;
    }

    setMaxAnts(value) {
        this.maxAnts = value;
    }

    setFoodAmount(value) {
        this.food.maxAmount = value;
        this.food.amount = Math.min(this.food.amount, value);
        if (this.food.amount <= 0) {
            this.needsNewTunnel = true;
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

                this.recordTunnelPoint(ant);

                if (hasReachedFood(ant, this.food)) {
                    this.recordTunnelPoint(ant, true);
                    ant.state = RETURNING;
                    ant.hasFood = true;
                    if (TUNNELING_ENABLED) {
                        const path = this.tunnelNetwork.addPath(this.scoutPath, this.simulationTime);
                        this.planTunnelRoute(ant, this.nest, path.endId);
                    }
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

        if (this.simulationTime >= this.nextTunnelCleanupTime) {
            if (TUNNELING_ENABLED) {
                this.tunnelNetwork.pruneExpired(this.simulationTime, TUNNEL_LIFETIME_MS, this.ants);
            }
            this.nextTunnelCleanupTime = this.simulationTime + TUNNEL_CLEANUP_INTERVAL_MS;
        }
    }

    render(ctx) {
        renderFarm(ctx, {
            width: this.width,
            height: this.height,
            nest: this.nest,
            food: this.food,
            ants: this.ants,
            tunnelSegments: TUNNELING_ENABLED ? this.tunnelNetwork.getSegments() : [],
            scoutPath: TUNNELING_ENABLED && (this.tunnelEstablished || this.needsNewTunnel) ? [] : [],
            tunnelEstablished: TUNNELING_ENABLED && this.tunnelEstablished,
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

    recordTunnelPoint(ant, force = false) {
        if (!TUNNELING_ENABLED) return;

        const lastPoint = this.scoutPath[this.scoutPath.length - 1];
        if (Math.hypot(ant.x - lastPoint.x, ant.y - lastPoint.y) >= TUNNEL_POINT_SPACING || force) {
            if (Math.hypot(ant.x - lastPoint.x, ant.y - lastPoint.y) > 0.5) {
                this.scoutPath.push({ x: ant.x, y: ant.y });
            }
        }
    }

    planTunnelRoute(ant, destination, startNodeId = null) {
        if (!TUNNELING_ENABLED) return;

        const startId = startNodeId ?? this.tunnelNetwork.connectNearest({ x: ant.x, y: ant.y });
        const destinationId = this.tunnelNetwork.connectNearest(destination);
        const route = this.tunnelNetwork.findRoute(startId, destinationId);

        if (!route) {
            this.tunnelNetwork.addPath([{ x: ant.x, y: ant.y }, destination], this.simulationTime);
            ant.route = [{ x: ant.x, y: ant.y }, { x: destination.x, y: destination.y }];
            ant.routeIndex = 1;
            ant.routeDirection = 1;
            return;
        }

        if (Math.hypot(route[0].x - ant.x, route[0].y - ant.y) > 0.5) {
            route.unshift({ x: ant.x, y: ant.y });
        }

        const lastWaypoint = route[route.length - 1];
        if (Math.hypot(lastWaypoint.x - destination.x, lastWaypoint.y - destination.y) > 0.5) {
            this.tunnelNetwork.addPath([lastWaypoint, destination], this.simulationTime);
            route.push({ x: destination.x, y: destination.y });
        }

        ant.route = route;
        ant.routeIndex = route.length > 1 ? 1 : 0;
        ant.routeDirection = 1;
    }

    collectFood() {
        this.food.amount = Math.max(0, this.food.amount - 1);
        if (this.food.amount <= 0) {
            this.needsNewTunnel = true;
            this.tunnelEstablished = false;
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
        if (!this.needsNewTunnel) return;

        const hasReturningForager = this.ants.some((ant) =>
            ant.state === RETURNING && ant.type === ANT_TYPES.FORAGER);
        if (hasReturningForager) return;

        this.food = createFoodSource(this.width, this.height, this.nest, this.food.maxAmount, this.food);
        this.scoutPath = [{ x: this.nest.x, y: this.nest.y }];
        this.tunnelEstablished = false;
        this.foodRouteEstablished = false;
        this.needsNewTunnel = false;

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