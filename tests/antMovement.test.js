import test from 'node:test';
import assert from 'node:assert/strict';

import { moveAntTowardWithWander } from '../src/components/antMovement.js';

test('direct target movement keeps a subtle lateral character', () => {
    const ant = {
        x: 0,
        y: 0,
        heading: 0,
        wanderAngle: 0,
        wanderIntensity: 0.1,
    };

    moveAntTowardWithWander(ant, { x: 100, y: 0 }, 5, {
        random: () => 1,
    });

    assert.ok(ant.x > 0);
    assert.ok(ant.y > 0);
    assert.ok(ant.x < 5);
    assert.ok(ant.gaitPhase > 0);
});

test('direct target movement snaps when it reaches the target', () => {
    const ant = {
        x: 8,
        y: 0,
        heading: 0,
        wanderAngle: 0,
        wanderIntensity: 0.1,
    };

    moveAntTowardWithWander(ant, { x: 10, y: 0 }, 5, {
        random: () => 0.5,
    });

    assert.equal(ant.x, 10);
    assert.equal(ant.y, 0);
});
