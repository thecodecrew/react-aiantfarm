import test from 'node:test';
import assert from 'node:assert/strict';

import { ANT_TYPES } from '../src/components/ant.js';
import { AntFarmSimulation } from '../src/components/antFarmSimulation.js';

test('an ant hides and re-emerges after entering the nest', () => {
    const simulation = new AntFarmSimulation(800, 500, 5, 15);
    const ant = simulation.createAnt(ANT_TYPES.FORAGER);
    ant.hasFood = true;
    simulation.ants = [ant];

    simulation.antReturned(ant);

    assert.equal(ant.nestOpacity, 0);
    assert.ok(ant.nestDelay > 0);
    assert.ok(ant.nestReemergeDelay > 0);

    ant.nestDelay = 0;
    ant.nestReemergeDelay = 350;
    simulation.update(1);

    assert.ok(ant.nestOpacity > 0);
    assert.ok(ant.nestOpacity < 1);
});

test('waiting foragers stay hidden until the scout returns with food', () => {
    const simulation = new AntFarmSimulation(800, 500, 5, 15);
    const scout = simulation.createAnt(ANT_TYPES.SCOUT);
    const forager = simulation.createAnt(ANT_TYPES.FORAGER);
    simulation.ants = [scout, forager];

    assert.equal(forager.isNestHidden, true);
    assert.equal(forager.nestOpacity, 0);

    scout.state = 'returning';
    scout.hasFood = true;
    simulation.antReturned(scout);

    assert.equal(forager.isNestHidden, false);
    assert.equal(forager.state, 'foraging');
    assert.ok(forager.nestReemergeDelay > 0);
});
