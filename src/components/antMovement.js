const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const normalizeAngle = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

const advanceGait = (ant, distance) => {
    ant.gaitPhase = (ant.gaitPhase ?? 0) + distance * 0.18;
};

export const moveAntToward = (ant, target, distance) => {
    const deltaX = target.x - ant.x;
    const deltaY = target.y - ant.y;
    const distanceToTarget = Math.hypot(deltaX, deltaY);

    if (distanceToTarget === 0 || distance <= 0) return;

    if (distanceToTarget <= distance) {
        ant.x = target.x;
        ant.y = target.y;
        return;
    }

    ant.x += (deltaX / distanceToTarget) * distance;
    ant.y += (deltaY / distanceToTarget) * distance;
};

export const moveAntTowardWithWander = (
    ant,
    target,
    distance,
    { random = Math.random } = {},
) => {
    const deltaX = target.x - ant.x;
    const deltaY = target.y - ant.y;
    const distanceToTarget = Math.hypot(deltaX, deltaY);

    if (distanceToTarget === 0 || distance <= 0) return;
    advanceGait(ant, distance);

    if (distanceToTarget <= distance) {
        ant.x = target.x;
        ant.y = target.y;
        return;
    }

    if (distanceToTarget <= 12) {
        moveAntToward(ant, target, distance);
        return;
    }

    const targetHeading = Math.atan2(deltaY, deltaX);
    ant.heading ??= targetHeading;
    ant.wanderAngle ??= 0;
    ant.wanderIntensity ??= 0.04;

    const headingDifference = normalizeAngle(targetHeading - ant.heading);
    ant.wanderAngle = ant.wanderAngle * 0.82
        + (random() - 0.5) * ant.wanderIntensity;

    const targetPull = clamp(distanceToTarget / 80, 0.35, 1);
    ant.heading = normalizeAngle(
        ant.heading
        + headingDifference * 0.16
        + ant.wanderAngle * targetPull,
    );

    ant.x += Math.cos(ant.heading) * distance;
    ant.y += Math.sin(ant.heading) * distance;
};

export const moveAntAlongTunnel = (ant, tunnel, distance, direction) => {
    if (tunnel.length === 0 || distance <= 0) return false;

    if (tunnel.length === 1) {
        const waypoint = tunnel[0];
        const distanceToWaypoint = Math.hypot(waypoint.x - ant.x, waypoint.y - ant.y);
        if (distanceToWaypoint <= distance) {
            ant.x = waypoint.x;
            ant.y = waypoint.y;
            ant.routeIndex = direction > 0 ? 1 : -1;
            return true;
        }

        ant.x += ((waypoint.x - ant.x) / distanceToWaypoint) * distance;
        ant.y += ((waypoint.y - ant.y) / distanceToWaypoint) * distance;
        ant.routeIndex = 0;
        return false;
    }

    let routeIndex = ant.routeIndex ?? (direction > 0 ? 1 : tunnel.length - 2);
    if (!Number.isInteger(routeIndex) || routeIndex < 0 || routeIndex >= tunnel.length) {
        const reachedEnd = direction > 0 ? routeIndex >= tunnel.length : routeIndex < 0;
        if (reachedEnd) {
            const destination = tunnel[direction > 0 ? tunnel.length - 1 : 0];
            ant.x = destination.x;
            ant.y = destination.y;
            ant.routeIndex = direction > 0 ? tunnel.length : -1;
            return true;
        }
        routeIndex = direction > 0 ? 1 : tunnel.length - 2;
    }

    let remainingDistance = distance;

    while (remainingDistance > 0 && routeIndex >= 0 && routeIndex < tunnel.length) {
        const waypoint = tunnel[routeIndex];
        const deltaX = waypoint.x - ant.x;
        const deltaY = waypoint.y - ant.y;
        const distanceToWaypoint = Math.hypot(deltaX, deltaY);

        if (distanceToWaypoint <= remainingDistance) {
            ant.x = waypoint.x;
            ant.y = waypoint.y;
            remainingDistance -= distanceToWaypoint;
            routeIndex += direction;
        } else {
            ant.x += (deltaX / distanceToWaypoint) * remainingDistance;
            ant.y += (deltaY / distanceToWaypoint) * remainingDistance;
            remainingDistance = 0;
        }
    }

    ant.routeIndex = routeIndex;
    return direction > 0 ? routeIndex >= tunnel.length : routeIndex < 0;
};

export const moveAntSearching = (ant, width, height, distance) => {
    advanceGait(ant, distance);
    ant.heading ??= Math.random() * Math.PI * 2;
    ant.heading += (Math.random() - 0.5) * 0.12;

    const margin = 30;
    const nextX = ant.x + Math.cos(ant.heading) * distance;
    const nextY = ant.y + Math.sin(ant.heading) * distance;

    if (nextX < margin || nextX > width - margin) ant.heading = Math.PI - ant.heading;
    if (nextY < margin || nextY > height - margin) ant.heading = -ant.heading;

    ant.x = clamp(ant.x + Math.cos(ant.heading) * distance, margin, width - margin);
    ant.y = clamp(ant.y + Math.sin(ant.heading) * distance, margin, height - margin);
};
