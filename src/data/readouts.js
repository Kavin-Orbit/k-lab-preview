// B3 · What each simulation readout means. Looked up by simulation id, then by the readout label exactly as shown.
const DRIFT = 'Largest drift in total energy so far, as a fraction of the starting energy. Energy should stay constant, so a tiny number (like 10⁻⁷) means the calculation is accurate.';
export const MEANINGS = {
  kepler: {
    'a': 'Semi-major axis: half the longest width of the orbit, which is also the average distance from the star. In AU (Earth–Sun distance).',
    'e': 'Eccentricity: how stretched the orbit is. 0 is a circle; close to 1 is a long, thin ellipse. No unit.',
    'T': 'Orbital period: the time for one full orbit, in years.',
    'r_peri': 'Perihelion: the closest the planet comes to the star, in AU.',
    'r_apo': 'Aphelion: the farthest the planet goes from the star, in AU.',
    '|v|': 'The planet’s speed right now, in km/s. It is fastest at perihelion and slowest at aphelion.',
    'ΔE/E max': DRIFT,
    'ΔL/L max': 'Largest drift in angular momentum, as a fraction. It should stay tiny: conserved angular momentum is why equal areas are swept in equal times (Kepler’s second law).',
    'T²/a³ vs 4π²/μ': 'Kepler’s third law check: the measured T²/a³ compared with the theory value 4π²/μ (μ = G × the star’s mass). They should agree.'
  },
  pendulum: {
    'ΔE/E max': DRIFT,
    'θ₁': 'Angle of the upper arm from straight down, in degrees.',
    'θ₂': 'Angle of the lower arm from straight down, in degrees.',
    'Twin separation': 'Distance between the lower bobs of the two twin pendulums, which started only 0.001 rad apart. In metres.',
    'Diverged at': 'The time when the twins became completely different (lower bobs more than half the total arm length apart). In seconds.'
  },
  gauss: {
    'Flux Φ (2D)': 'Electric flux through the dashed surface, found by adding up the field crossing every small piece of it.',
    'λ_enc / ε₀': 'The charge inside the surface divided by ε₀. Gauss’s law says this must equal the flux.',
    'Difference': 'Computed flux minus Gauss’s law prediction. It should be tiny, limited only by rounding.',
    'Charges inside': 'How many of the line charges are inside the surface.',
    '3D sphere: Φ vs Q/ε₀': 'The same test in 3D: flux through a sphere around a point charge against Q/ε₀.'
  },
  spacetime: {
    'γ': 'Lorentz factor, 1/√(1 − β²): how much moving clocks run slow and moving lengths shrink. 1 at rest, growing without limit near light speed.',
    'Rapidity η': 'Another way to measure speed, η = artanh(β). Unlike speeds, rapidities simply add when you combine two boosts.',
    'B in S′ (ct′, x′)': 'Event B’s time and position as measured by the moving observer (frame S′).',
    'C in S′ (ct′, x′)': 'Event C’s time and position as measured by the moving observer (frame S′).',
    's²(A,B) spacelike': 'The spacetime interval between events A and B. Every observer measures the same value. “Spacelike” means no signal could travel between them.',
    's²(A,B) timelike': 'The spacetime interval between events A and B. Every observer measures the same value. “Timelike” means one could cause the other.',
    's² change on boost': 'How much the interval changes when you switch to the moving frame. It should be zero apart from rounding.'
  },
  projectile: {
    'Range · no drag': 'How far the ball lands with no air (the textbook answer), in metres.',
    'Range · with drag': 'How far the ball lands with air resistance, in metres.',
    'Drag shortens it by': 'The percentage of range lost to air resistance.',
    'Max height (drag)': 'The highest point reached with air resistance, in metres.',
    'Flight time (drag)': 'Time in the air with air resistance, in seconds.',
    'Terminal speed v_t': 'The fastest the ball could ever fall, when drag balances its weight, in m/s.',
    'Best angle (drag)': 'The launch angle that gives the longest range with air resistance. Always below 45°.'
  },
  slit: {
    'Spacing λL/d': 'Distance between neighbouring bright fringes on the screen (wavelength × screen distance ÷ slit separation).',
    '1st bright fringe': 'Position of the first bright fringe beside the centre, from the full calculation.',
    'mλ/d predicts': 'Where the simple formula d sinθ = mλ puts that fringe.',
    'Inward shift (envelope)': 'How much the single-slit pattern pulls the fringe towards the centre, compared with the simple formula.',
    'Ratio a/d': 'Slit width divided by slit separation. It decides which fringes go missing.'
  },
  box: {
    'E1': 'Energy of the lowest level, in electronvolts (eV).',
    'E2': 'Energy of the second level, in eV. Theory: exactly 4 × E1.',
    'E2 / E1': 'Ratio of the two lowest energies. Theory says exactly 4, because E grows as n².',
    'Slosh period h/ΔE': 'Time for the mixed state to slosh from one side of the box and back: Planck’s constant divided by the energy difference.',
    '∫|Ψ|²dx': 'Total probability of finding the electron somewhere in the box. It must always be 1.',
    '⟨x⟩ / L': 'The electron’s average position, as a fraction of the box width (0.5 is the middle).'
  },
  tunnel: {
    'Energy (above V₀)': 'The packet’s energy. Here it is above the barrier height, so classically it would always pass.',
    'Energy (below V₀)': 'The packet’s energy. Here it is below the barrier height, so classically it could never pass: anything that gets through is tunnelling.',
    'Simulated T': 'Fraction of the wave packet that got through the barrier in the simulation.',
    'Analytic ⟨T⟩': 'The exact theory prediction for the same packet, for comparison.',
    'Difference': 'Simulation minus theory. It should be small.',
    'Plane-wave T(E₀)': 'Transmission for a wave with exactly one energy E₀, instead of a spread of energies.',
    'Norm drift': 'How much the total probability has changed. It should stay tiny, because the method conserves it.',
    'Run': 'Status of the background calculation.'
  },
  methods: {
    'Euler · max error': 'Largest energy error with Euler’s method, the simplest way to step through time.',
    'Euler · slope (order)': 'How fast the error shrinks with smaller steps. Order 1: halving the step halves the error.',
    'Verlet · max error': 'Largest energy error with the Verlet method.',
    'Verlet · slope (order)': 'Order 2: halving the step makes the error 4 times smaller.',
    'RK4 · max error': 'Largest energy error with the Runge–Kutta (RK4) method.',
    'RK4 · slope (order)': 'Order 4: halving the step makes the error 16 times smaller.'
  },
  montecarlo: {
    'Estimate of π': '4 × the fraction of random points that land inside the quarter circle.',
    'Error': 'Estimate minus the true value of π.',
    'Expected σ (1/√N)': 'The typical error expected by chance. It shrinks as 1/√N: 100 times more points, 10 times smaller error.',
    'Within ±1.96σ?': 'Whether the error is within what chance predicts 95% of the time.',
    'Seed': 'The number that fixes the random sequence, so the same run can be repeated.'
  },
  fourier: {
    'Harmonics used': 'The highest harmonic N included in the sum.',
    'Non-zero terms': 'How many sine waves actually contribute (a square wave uses only odd harmonics).',
    'RMS error': 'The typical difference between the sum and the true wave.',
    'Peak value': 'The highest point of the sum near the jump.',
    'Overshoot / jump': 'How far the sum overshoots, as a fraction of the jump size.',
    'Gibbs limit': 'The overshoot never vanishes: with infinitely many terms it approaches about 8.95% of the jump (the Gibbs phenomenon).'
  }
};
export function meaning(sim, label) { const m = MEANINGS[sim]; return m ? m[label] || m[label.replace(/\s+/g, ' ').trim()] || null : null; }
