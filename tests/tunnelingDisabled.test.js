import test from 'node:test';
import assert from 'node:assert/strict';

import { ANT_TYPES } from '../src/components/ant.js';
import { AntFarmSimulation } from '../src/components/antFarmSimulation.js';

test('tunneling is disabled while direct foraging remains active', () => {
    const simulation = new AntFarmSimulation(800, 500, 5, 15);
    const forager = simulation.createAnt(ANT_TYPES.FORAGER);

    assert.equal(simulation.tunnelNetwork, null);
    assert.equal(forager.state, 'waiting');

    simulation.recordTunnelPoint(forager, true);
    simulation.planTunnelRoute(forager, simulation.food);

    assert.equal(simulation.tunnelNetwork, null);
    assert.equal(forager.route, null);
});

test('waiting foragers start only when the scout returns with food', () => {
    const simulation = new AntFarmSimulation(800, 500, 5, 15);
    const scout = simulation.createAnt(ANT_TYPES.SCOUT);
    const forager = simulation.createAnt(ANT_TYPES.FORAGER);
    simulation.ants = [scout, forager];

    scout.state = 'returning';
    scout.hasFood = false;
    simulation.antReturned(scout);

    assert.equal(forager.state, 'waiting');

    scout.state = 'returning';
    scout.hasFood = true;
    simulation.antReturned(scout);

    assert.equal(forager.state, 'foraging');
});

test('straight-to-food mode overrides only scout searching', () => {
    const simulation = new AntFarmSimulation(800, 500, 5, 15);
    simulation.setScoutStraightToFood(true);
    const scout = simulation.createAnt(ANT_TYPES.SCOUT);
    const forager = simulation.createAnt(ANT_TYPES.FORAGER);
    simulation.ants = [scout, forager];

    simulation.update(10);

    assert.ok(scout.x !== simulation.nest.x || scout.y !== simulation.nest.y);
    assert.equal(forager.state, 'waiting');
});

test('a new scout waits until foragers have returned to the nest', () => {
    const simulation = new AntFarmSimulation(800, 500, 5, 15);
    const scout = simulation.createAnt(ANT_TYPES.SCOUT);
    const forager = simulation.createAnt(ANT_TYPES.FORAGER);
    simulation.ants = [scout, forager];
    simulation.scoutAntId = scout.id;
    simulation.needsNewTunnel = true;
    scout.state = 'waiting';
    forager.state = 'returning';

    simulation.finishNewSearchIfReady();

    assert.equal(scout.state, 'waiting');
    assert.equal(forager.state, 'returning');

    forager.state = 'foraging';
    forager.x = simulation.nest.x;
    forager.y = simulation.nest.y;
    simulation.finishNewSearchIfReady();

    assert.equal(scout.state, 'searching');
    assert.equal(forager.state, 'returning');

    simulation.updateReturningAnt(forager, 1);
    assert.equal(forager.state, 'waiting');
});
