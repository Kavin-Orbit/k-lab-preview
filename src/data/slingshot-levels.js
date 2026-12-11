// Slingshot starter levels (spec 4.8: 10 at launch). Distances in AU; speeds in units of 29.78 km/s; times in units of 58.1 days.
// Planets on circular orbits at real distances. mu = GM / GM☉; scaled up (and radius R enlarged) where a flyby is the point of the level.
// zone = capture distance for a target. best = lowest Δv found by the automatic solver (tests/make_slingshot.mjs), on the slider grid.
const E = { name: 'Earth', r: 1, phase: 0, mu: 0, R: 0.05, color: '#5AA9FF' };
const mars = (phase, zone = 0.1) => ({ name: 'Mars', r: 1.524, phase, mu: 0, R: 0.04, zone, color: '#FF8A65' });
const venus = (phase, mu = 0, zone = 0.08) => ({ name: 'Venus', r: 0.723, phase, mu, R: 0.045, zone, color: '#FFE0A3' });
const jup = (phase, mu = 0.01, zone = 0.5) => ({ name: 'Jupiter', r: 5.2, phase, mu, R: 0.14, zone, color: '#E8B27A' });
const sat = (phase, mu = 0.002, zone = 0.45) => ({ name: 'Saturn', r: 9.54, phase, mu, R: 0.1, zone, color: '#E9D8A6' });

export const LEVELS = [
  { id: 1, name: 'Leave home', planets: [E], home: 0, goal: { type: 'ring', r: 1.5 }, budget: 0.15, waitMax: 0, maxT: 12,
    brief: 'Reach the dashed ring at 1.5 AU.', learn: 'A burn along your orbital motion (0°) raises the far side of your orbit. Burning sideways wastes fuel: only the part of the push along your motion changes your orbit’s energy efficiently.', link: ['kepler', 'Kepler orbits'] },
  { id: 2, name: 'Mars rendezvous', planets: [E, mars(2.0)], home: 0, goal: { type: 'planet', target: 1 }, budget: 0.15, waitMax: 14, maxT: 12,
    brief: 'Reach Mars. Use Wait to choose when to launch.', learn: 'This is a Hohmann transfer: half an ellipse touching Earth’s orbit and Mars’s orbit. It only works if Mars is in the right place when you arrive, about 44° ahead of Earth at launch. That is why real Mars missions launch every 26 months (a “launch window”).', link: ['kepler', 'Kepler orbits'] },
  { id: 3, name: 'Fall to Venus', planets: [E, venus(2.2)], home: 0, goal: { type: 'planet', target: 1 }, budget: 0.12, waitMax: 11, maxT: 10,
    brief: 'Reach Venus, closer to the Sun.', learn: 'To go inwards you burn backwards (180°). Slowing down lets the Sun pull you into a smaller orbit. Counter-intuitive: to fall towards the Sun you must brake, and you then speed up as you fall.', link: ['kepler', 'Kepler orbits'] },
  { id: 4, name: 'Asteroid Ceres', planets: [E, { name: 'Ceres', r: 2.77, phase: 1.4, mu: 0, R: 0.03, zone: 0.12, color: '#B8C0CC' }], home: 0, goal: { type: 'planet', target: 1 }, budget: 0.25, waitMax: 9, maxT: 16,
    brief: 'Reach Ceres in the asteroid belt with as little fuel as possible.', learn: 'The cheapest route between two circular orbits is the Hohmann transfer: one burn at the start, along your motion, exactly big enough that the far end of your ellipse touches the target orbit. More fuel gets there faster, but costs more.', link: ['kepler', 'Kepler orbits'] },
  { id: 5, name: 'First gravity assist', planets: [E, jup(2.4)], home: 0, goal: { type: 'ring', r: 11 }, budget: 0.345, waitMax: 8, maxT: 40,
    brief: 'Reach the outer ring at 11 AU. You do not have enough fuel to get there directly.', learn: 'Pass behind Jupiter as it moves. In Jupiter’s own frame your speed is the same before and after the flyby, but your direction turns. Seen from the Sun, Jupiter’s motion is added to yours: you leave faster than you arrived. Voyager and Cassini used exactly this.', link: ['formulas', 'Formula Explorer'] },
  { id: 6, name: 'Saturn via Jupiter', planets: [E, jup(2.4), sat(3.1384, 0, 0.6)], home: 0, goal: { type: 'planet', target: 2 }, budget: 0.335, waitMax: 8, maxT: 40,
    brief: 'Reach Saturn using a Jupiter flyby.', learn: 'A flyby also steers. How close you pass, and on which side, sets how far your path bends. Passing behind the planet (relative to its motion) speeds you up; passing in front slows you down.', link: ['formulas', 'Formula Explorer'] },
  { id: 7, name: 'Brake at Venus', planets: [E, venus(1.9, 0.0004, 0.08), { name: 'Mercury', r: 0.387, phase: 0.7, mu: 0, R: 0.025, zone: 0.06, color: '#C9C4BC' }], home: 0, goal: { type: 'planet', target: 2 }, budget: 0.212, waitMax: 11, maxT: 14,
    brief: 'Reach Mercury. Going straight there costs more fuel than you have.', learn: 'Flybys can slow you down too: pass in front of Venus and it takes some of your speed, so you fall closer to the Sun. MESSENGER and BepiColombo used Venus flybys to reach Mercury.', link: ['formulas', 'Formula Explorer'] },
  { id: 8, name: 'Arrive at Jupiter', planets: [E, jup(2.4, 0.01, 0.4)], home: 0, goal: { type: 'planet', target: 1 }, budget: 0.33, waitMax: 8, maxT: 25,
    brief: 'Reach Jupiter’s neighbourhood without hitting the planet.', learn: 'The trip takes about 2.7 years, so you aim at where Jupiter will be, not where it is. Close in, Jupiter’s gravity bends your path strongly: aim slightly off-centre or you will crash. Galileo and Juno both flew Hohmann-like paths to Jupiter.', link: ['kepler', 'Kepler orbits'] },
  { id: 9, name: 'Fast track to Jupiter', planets: [E, jup(2.4, 0.01, 0.4)], home: 0, goal: { type: 'planet', target: 1 }, budget: 0.45, waitMax: 8, maxT: 10, timed: true,
    brief: 'Reach Jupiter in under 580 days. The cheapest route takes about 1,000 days.', learn: 'Time costs fuel. A bigger launch burn makes your orbit cross Jupiter’s orbit steeply instead of just touching it, so you get there sooner. The price: much more fuel, and you arrive faster, which is harder to stop. New Horizons took this kind of fast route and passed Jupiter only 13 months after launch.', link: ['kepler', 'Kepler orbits'] },
  { id: 10, name: 'Grand tour', planets: [E, jup(2.4), sat(-2.3177, 0.005, 0.6)], home: 0, goal: { type: 'tour', seq: [1, 2], then: { type: 'ring', r: 11.5 } }, budget: 0.31, waitMax: 8, maxT: 45,
    brief: 'Fly past Jupiter, then Saturn, then leave the solar system through the outer ring.', learn: 'This is Voyager’s path in miniature. Each flyby both steers and speeds you up, so one small launch burn can carry you past several worlds. The giant planets line up like this only about once every 175 years; Voyager 2 used the 1977 alignment.', link: ['formulas', 'Formula Explorer'] }
];
