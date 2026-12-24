import test from 'node:test';
import assert from 'node:assert/strict';

import { ANT_TYPES, Ant } from '../src/components/ant.js';
import { AntFarmSimulation } from '../src/components/antFarmSimulation.js';

test('the active simulation contains only friendly ant types', () => {
    const simulation = new AntFarmSimulation(800, 500, 5, 15);
    const ant = new Ant({
        id: 1,
        x: 0,
        y: 0,
        type: ANT_TYPES.FORAGER,
        state: 'foraging',
        speed: 1,
        heading: 0,
    });

    assert.deepEqual(Object.keys(ANT_TYPES), ['FORAGER', 'SCOUT']);
    assert.equal('enemyAnts' in simulation, false);
    assert.equal('enemyNest' in simulation, false);
    assert.equal('targetEnemy' in ant, false);
    assert.equal('attackEnemy' in ant, false);
});
