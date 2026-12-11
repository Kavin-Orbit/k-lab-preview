// CR-05 · "What is this page?" cards. One entry per screen: what it is, how to use it, what the numbers mean, one thing to try.
// Plain text only (no HTML). Kept short: each card should take about 30 seconds to read.

const SIM_COMMON = 'Tap any readout (the boxes of numbers) to see what it means. Buttons on the picture: save (disk) keeps this exact set-up in your Notebook · compare (two panels) sets what is on screen now beside a saved experiment · reset starts again · play/pause. Tap the equation to enlarge it. Model card (below the graphs) states the exact model, method and tests.';

export const GUIDE = {
  home: { title: 'Home', what: 'Your starting point: a note from Mom & Dad, tonight’s sky, where you left off, your progress and what to try next. Every part of K-Lab is one tap from here.',
    how: ['Tonight: the Moon, the best planet to look for and the next ISS pass you can see, for your location (set it in Sky).', 'Carry on: the last places you opened. Your progress: problems solved and game results. Suggested next: the topic to revise first.', 'Simulation Lab: interactive physics, each built on a stated mathematical model.', 'The menu: Home, Lab (simulations and the two games), Study (problems, formulas, maths tools), Notebook (notes, saved experiments, Insights) and Sky.', 'Settings (top right): backup, offline status, and the AI tutor choice.', 'The ⓘ button at the top of any screen opens a card like this one; the ☾ button next to it changes the colours (Dark, Midnight blue, Light).'],
    nums: ['SIM-01 · PHY111 on a card means simulation 1, linked to your PHY111 course.', '“Advanced exploration” marks material from later-year courses: a first look, not first-year work.'],
    try: 'Open “Start here” for a one-page tour, then try Kepler orbits.' },
  lab: { title: 'Lab: all simulations', what: 'Every simulation, grouped: classical and relativity, Quantum World, computational physics and experimental (lab-session) tools.',
    how: ['Tap a card to open it.', 'Saved experiments at the bottom: Open restores the exact settings; Details shows graphs, export and compare.', 'The two games, Slingshot and Photon, are at the top of the Lab page. Notes, Compare, Export and Insights are under Notebook in the menu.'],
    nums: ['Every simulation checks its own accuracy while it runs (for example, energy error) and shows it on screen.'],
    try: 'Open Theory vs Reality, change the launch angle, and see how air drag changes the best angle.' },
  play: { title: 'Play', what: 'Physics games. Real physics, set as puzzles; every level has been solved by a computer first.', how: ['Slingshot: space missions with gravity assists.', 'Photon: light puzzles with mirrors, glass, prisms and lenses.'], nums: ['Slingshot gives stars for saving fuel; Photon marks each level solved.'], try: 'Start Slingshot level 1.' },
  slingshot: { title: 'Slingshot: levels', what: 'Ten space missions, from your first orbit change to a Voyager-style grand tour.', how: ['Levels open one after another.', 'Replay any level for more stars.'], nums: ['★★★ = within 10% of the least fuel the computer found; ★★ = within 35%.'], try: 'Level 2 teaches launch windows: why Mars missions launch every 26 months.' },
  photon: { title: 'Photon: levels', what: 'Fifteen light puzzles: reflection, refraction, total internal reflection, colours and lenses.', how: ['Levels open one after another; replay any level.'], nums: [], try: 'Level 11 splits white light into a rainbow, as Newton did.' },
  'photon-level': { title: 'Photon: a puzzle', what: 'Guide the light into the targets using the pieces you are given.',
    how: ['Tap a piece button (for example “Mirror ×1”) to put it on the board.', 'Drag a piece to move it. Tap a piece to select it, then turn it with ⟲ and ⟳ (15° each). Remove takes it back.', 'The light updates instantly. Grey walls absorb light; pieces marked “fixed” cannot be moved.', 'On a computer: R turns the selected piece, Delete removes it.'],
    nums: ['White targets need all the light, every colour and every ray of a wide beam. A coloured target needs that colour only: a wrong colour turns its ring red.', 'Prisms are dense flint glass; blocks and right-angle prisms are crown glass. Real refractive indices.'],
    try: 'Turn a mirror one step at a time and watch the reflected beam move twice as far as the mirror turns.' },
  'slingshot-level': { title: 'Slingshot: a mission', what: 'Plan a launch from Earth. The planets move while you fly, and their gravity bends your path.',
    how: ['Wait: how many days to wait before launching (the planets move meanwhile).', 'Direction: 0° = along Earth’s motion, 90° = away from the Sun, 180° = backwards. The green arrow shows it.', 'Burn Δv: how hard to push. The fuel bar shows how much of your budget you use.', 'The dashed line predicts your path; the top-right of the map says whether it will succeed. Dotted rings show where each planet will be when you pass closest to it. Then press Launch.', 'Use − and + for fine adjustment (hold to repeat). Hint gives clues one at a time.'],
    nums: ['Δv in km/s (Earth itself moves at 29.8 km/s). Distances in AU (1 AU = Earth to Sun). Dashed amber circles are targets.', 'Planet masses are scaled up and planets drawn larger so flybys show at this scale; the gravity law is exact.'],
    try: 'Change only one control at a time and watch how the dashed path responds.' },
  settings: { title: 'Settings', what: 'Looks after your data and how the app behaves.',
    how: ['Backup: download a file with all your experiments, notes and progress. Restore it on any device.', 'Offline copy: “ready” means K-Lab works with no internet.', 'Colours: Dark, Midnight blue or Light. Pictures and the Sky screen always stay dark.', 'Reduce motion: calmer animations, if moving pictures are tiring.', 'Performance meter: shows frames per second, for testing only.'],
    nums: ['Everything you do is stored only on this device unless you make a backup.'],
    try: 'Make a backup now and keep the file in iCloud or Google Drive.' },
  start: { title: 'Start here', what: 'A one-page tour of K-Lab.', how: ['Read it once; come back any time from Home or Settings.'], nums: [], try: 'Pick any area below and open it.' },

  // ---------- simulations ----------
  kepler: { title: 'Kepler orbits', what: 'A planet moving around a star under gravity alone (PHY111). You set how it is launched; Newton’s law of gravitation does the rest.',
    how: ['Set the central mass, start distance r₀, launch speed v₀ and launch angle.', 'Watch the orbit form. Turn on “Equal areas” to see Kepler’s second law: each shaded slice is swept in the same time.', 'Push the speed up until the orbit opens out: that is escape (energy E ≥ 0).', SIM_COMMON],
    nums: ['a = semi-major axis (average size of the ellipse, in AU; Earth’s orbit is 1 AU). e = eccentricity: 0 is a circle, close to 1 is a long thin ellipse.', 'T = period in years. Kepler’s third law: T² / a³ is the same for every orbit around the same star.', 'Energy error: how far the computer’s answer drifts from exact energy conservation. Tiny numbers (10⁻⁷) mean the method is accurate.'],
    try: 'Keep r₀ fixed and raise v₀ a little at a time. Note a, e and T each time, and check that T²/a³ stays constant.' },
  pendulum: { title: 'Double pendulum: chaos', what: 'One pendulum hanging from another. Simple equations, yet the motion is chaotic: tiny changes at the start grow into completely different motion.',
    how: ['Set start angles, rod lengths and masses.', 'Turn on the twin run: a second pendulum starts just 0.001 rad different. Watch when the two separate.', 'The phase-space graph plots angle against angular speed for the top arm.', SIM_COMMON],
    nums: ['Diverged at: the time when the twins are clearly different. Chaos means this time is short even for tiny differences.', 'Energy error: proof the calculation is trustworthy (RK4 method).'],
    try: 'Start with small angles (10°): the motion is regular and the twins stay together. Then try 120° and compare.' },
  gauss: { title: 'Field lines & Gauss’s law', what: 'Electric field of up to three line charges (PHY112), with a closed surface you can drag. Gauss’s law: the flux through the surface depends only on the charge inside.',
    how: ['Set the charges λ₁, λ₂, λ₃ (positive or negative).', 'Drag the charges, or drag the dashed surface; change its size and switch between circle and square.', 'Watch the flux readout as charges go in and out of the surface.', SIM_COMMON],
    nums: ['Flux Φ is computed by adding up the field across the surface. λ_enc / ε₀ is the charge inside divided by ε₀. Gauss’s law says the two are equal, and the app checks it live.'],
    try: 'Put one charge inside and one outside. Move the outside one closer: the field lines bend, but the flux does not change.' },
  spacetime: { title: 'Spacetime & Lorentz', what: 'Special relativity on a spacetime diagram (PHY111): how events look from a moving frame.',
    how: ['Slide the frame velocity β = v/c to see the tilted axes of a moving observer.', 'Simultaneity: drag events B and C. Events at the same time in one frame need not be simultaneous in another.', 'Muon scenario: muons made high in the atmosphere reach the ground only because of time dilation.', SIM_COMMON],
    nums: ['β is speed as a fraction of light speed. Rapidity η adds simply when speeds combine.', 'Interval A–B is the same in every frame: that is what relativity keeps fixed.'],
    try: 'Set β = 0.6. Find two events that are simultaneous in the moving frame but not in yours.' },
  projectile: { title: 'Theory vs Reality: air drag', what: 'A thrown ball with and without air resistance (PHY111). Grey is the textbook answer with no air; amber is the real flight with drag.',
    how: ['Choose a ball (cricket, tennis, table-tennis, football) or set diameter and drag coefficient yourself.', 'Change launch speed and angle.', 'The second graph shows range against every launch angle.', SIM_COMMON],
    nums: ['Range with and without drag, and how much drag shortens it.', 'Best angle with drag is below 45°, unlike the textbook result.', 'Terminal speed v_t: the fastest the ball can fall, when drag balances weight.'],
    try: 'Compare a table-tennis ball and a cricket ball at the same speed and angle. Why is the difference so large?' },
  slit: { title: 'Double slit', what: 'Light through two narrow slits makes a pattern of bright and dark fringes (PHY212, advanced exploration).',
    how: ['Change wavelength (the colour changes too), slit separation d, slit width a and screen distance L.', 'Turn the single-slit envelope on to see the effect of slit width.', SIM_COMMON],
    nums: ['Fringe spacing ≈ λL/d.', 'Bright fringes where d sinθ = mλ, slightly shifted inward when slits have real width.'],
    try: 'Double d and watch the fringes squeeze together by half.' },
  box: { title: 'Particle in a box', what: 'An electron trapped between two walls (PHY310, advanced exploration). It can have only certain energies.',
    how: ['Change the box width L and the level n.', 'Mix in the next level to see a superposition that moves back and forth.', SIM_COMMON],
    nums: ['Energy levels in eV. E grows as n²: level 2 has 4 times the energy of level 1.', 'A narrower box gives higher energies (E ∝ 1/L²).'],
    try: 'Halve L and check that every energy becomes four times larger.' },
  tunnel: { title: 'Quantum tunnelling', what: 'A quantum wave packet hitting a barrier (PHY310, advanced exploration). Part of it gets through even when, in classical physics, it could not.',
    how: ['Set the packet’s wavenumber k₀ (its energy), barrier height V₀ and width w, and packet width σ.', 'Press play and watch the packet split into reflected and transmitted parts.', SIM_COMMON],
    nums: ['Simulated T: the fraction that got through. Analytic ⟨T⟩: the exact theory value. They should agree.', 'Natural units ħ = m = 1, so numbers are not in SI.'],
    try: 'Make the barrier twice as wide. Transmission drops sharply, roughly exponentially.' },
  methods: { title: 'Numerical methods compared', what: 'Three ways a computer steps through time (Euler, Verlet, RK4), run on the same spring so you can see which stays accurate.',
    how: ['Change the time step h and run length.', 'Watch the energy error over time for each method.', 'The second graph shows error against step size.', SIM_COMMON],
    nums: ['Red Euler, blue Verlet, green RK4.', 'On the log–log graph the slope is the method’s order: halve h and RK4’s error falls about 16 times.'],
    try: 'Make h ten times smaller and see which method improves the most.' },
  montecarlo: { title: 'Monte Carlo', what: 'Using random numbers to calculate: estimating π by throwing points at a square, and random walks.',
    how: ['Choose how many points to throw and a seed (each seed gives a repeatable random sequence).', 'Random walk: many walkers each take random steps.', SIM_COMMON],
    nums: ['Error shrinks like 1/√N: 100 times more points gives only 10 times better accuracy.', '“Within ±1.96σ?” checks the estimate is as close as chance predicts (95% of runs should be).', 'Random walk: average squared distance ⟨r²⟩ grows in step with the number of steps n.'],
    try: 'Throw 10⁶ points. How many correct decimal places of π do you get?' },
  fourier: { title: 'Fourier series', what: 'Building square, triangle and sawtooth waves from sine waves.',
    how: ['Choose a wave and the highest harmonic N.', 'Turn on the animation to add harmonics one at a time.', SIM_COMMON],
    nums: ['RMS error: how far the sum is from the true wave.', 'Near a jump the sum overshoots by about 9% of the jump (peak ≈ 1.18 for a square wave of height 1), however many terms you add: the Gibbs effect.'],
    try: 'Square wave: go from N = 5 to N = 201. The overshoot gets narrower but not lower.' },
  fitlab: { title: 'Data & curve fitting', what: 'For your PHY121/122 lab sessions: type or paste measurements, fit a line or curve, and test a theory against your data.',
    how: ['Enter x, y and the uncertainty σ for each reading (Enter moves to the next box), or paste from Excel or Google Sheets.', 'Choose the fit: straight line, power law or exponential.', 'Try a sample data set first to see how it works.'],
    nums: ['Each fitted value comes with ± its uncertainty, rounded properly.', 'χ² and p-value: whether the data agree with the fit within the uncertainties. A plain-English verdict is shown.'],
    try: 'Load “pendulum period vs length”, fit a power law, and check the exponent is close to 0.5.' },
  uncert: { title: 'Uncertainty calculator', what: 'Works out the uncertainty in a result calculated from measured values (error propagation).',
    how: ['Type a formula (or pick an example such as R = V/I).', 'Enter each input with its uncertainty.', 'Run the Monte Carlo cross-check to confirm the answer by simulation.'],
    nums: ['Result ± uncertainty, with advice on significant figures.', 'Contribution of each input: which measurement to improve first.'],
    try: 'Spring period: see which input contributes most, and how much better the result gets if you halve that uncertainty.' },

  // ---------- study ----------
  study: { title: 'Study', what: 'Problem sets for your courses, maths tools with pictures, and the Formula Explorer.',
    how: ['Pick a course to see its problems by topic.', 'Formula Explorer: every formula with its symbols explained.', 'Studio tools: plotter, 3D surfaces, matrix visualiser and slope fields.'],
    nums: ['“N solved” on each course counts problems solved without revealing the solution.'],
    try: 'Do the first two problems of PHY111 and see the progress update.' },
  formulas: { title: 'Formula Explorer', what: '70 formulas from your courses, each with every symbol explained and its unit.',
    how: ['Search by name or idea (for example “orbit” or “capacitor”), or filter by course.', 'Open a card to see the symbol table and when the formula applies.', 'Enlarge, open the matching simulation, practise a problem, or ask the tutor.'],
    nums: ['“When it applies” states the assumptions. A formula used outside them gives wrong answers.'],
    try: 'Search “energy” and compare where each energy formula applies.' },
  course: { title: 'Course problems', what: 'All problems for this course, grouped by topic, with your progress.',
    how: ['Tap a problem to open it.', 'Labels show which you have started and solved.'],
    nums: ['Every answer has been checked independently by computer algebra (and units checked for physics).'],
    try: 'Start with the first topic and work down.' },
  problem: { title: 'Problem', what: 'One problem with an answer check, hints, a full worked solution and the AI tutor.',
    how: ['Type your answer in the unit shown next to the box, then Check.', 'Stuck? Hints come in three levels; each gives a little more.', 'The worked solution shows every step. Revealing it marks the problem as “seen”, not solved.', 'Ask tutor sends the problem and your attempt, so the tutor can help without just giving the answer.'],
    nums: ['Answers are accepted within 0.5% (decimals or exact forms such as 2*pi).', 'Constants to use are listed above the question.'],
    try: 'Try once without hints, then use only the first hint.' },
  'tool:plotter': { title: 'Plotter', what: 'Draws functions y = f(x), parametric curves and vector fields.', how: ['Type a formula, for example sin(x)/x. Use * for multiply and ^ for powers.', 'Switch modes for parametric curves (x(t), y(t)) and vector fields.'], nums: ['Angles are in radians.'], try: 'Plot sin(x), sin(2x) and sin(x)+sin(2x) one after another.' },
  'tool:surface': { title: '3D surfaces', what: 'A function of two variables z = f(x, y) as a 3D surface, with its contour map and gradient (MAT281).', how: ['Type a formula in x and y.', 'Drag to rotate the surface.', 'Compare the surface with its contour map.'], nums: ['Gradient arrows point uphill, at right angles to the contour lines.'], try: 'Try x^2 - y^2 (a saddle) and find where the gradient is zero.' },
  'tool:matrix': { title: 'Matrix visualiser', what: 'Shows what a 2×2 matrix does to the plane: rotate, stretch, shear, reflect or project (MAT248).', how: ['Enter four numbers or pick an example.', 'Tap the picture to replay the transformation.'], nums: ['det (area factor): how areas scale; negative means the plane is flipped.', 'Eigenvalues: how much the eigenvector directions (dashed lines) are stretched; those directions never turn.'], try: 'Compare Shear and Rotation 45°: which one keeps areas the same?' },
  'tool:ode': { title: 'Slope fields', what: 'Draws the direction field of a differential equation dy/dx = f(x, y) and solution curves through it (MAT256).', how: ['Type f(x, y).', 'Tap the field to start a solution curve from that point.'], nums: ['Each short line has the slope the equation demands at that point.'], try: 'Try y (exponential growth), then -y. How do the solution curves differ?' },

  // ---------- sky ----------
  sky: { title: 'Tonight’s sky', what: 'The whole sky above you, right now, as if lying on your back looking up. Centre = straight overhead; edge = the horizon all round.',
    how: ['North is at the top but East is on the left: correct when you hold the screen above your head facing north.', 'It updates by itself every 30 seconds. Drag Time to see −12 h to +36 h; Now brings it back.', 'Choose Ahmedabad, Mumbai, or Use my location.', 'Tap any star, planet or the Moon to identify it.', 'Zoom with + and − (or pinch, or the mouse wheel); when zoomed in, drag to move around and see more star names. ⟲ resets the view.'],
    nums: ['Faint inner rings: 30° and 60° above the horizon.', 'Observing list: 68° · S means look south, about two-thirds of the way up.', 'ISS passes: it looks like a bright, steady star crossing in a few minutes. “Orbit data 0.6 days old” is refreshed daily.', 'Star colours are real: bluish stars are hotter, orange ones cooler.'],
    try: 'Find the next ISS pass that climbs above 40°, set an alarm, and watch it.' },

  // ---------- notebook ----------
  notebook: { title: 'Lab Notebook: notes', what: 'Your notes, with proper maths and a calculator beside each one.',
    how: ['New note opens the editor.', 'Notes are stored on this device and included in backups.'], nums: [], try: 'Start a note about the last simulation you used.' },
  note: { title: 'Writing a note', what: 'A note with maths, a calculator and links to saved experiments.',
    how: ['Maths: use the maths keys above the box (fraction, power, √, Greek letters and more); they add the maths markers for you. Or type $v=u+at$ inside a sentence, $$E=mc^2$$ on its own line. The preview shows it typeset.', 'Calculator: type 2*pi*sqrt(0.8/g) and press Enter. Store values with v0 = 20 and reuse them. “Insert last into note” copies the result in.', 'Link a saved experiment to keep its settings and graphs with your note.', 'Notes save automatically.'],
    nums: ['Constants such as g, c, G, h and qe (electron charge) are built in, in SI units. Your own name for a value wins over a constant with the same name.'],
    try: 'Calculate the period of a 1 m pendulum: T = 2*pi*sqrt(1/g).' },
  experiments: { title: 'Saved experiments', what: 'Everything you saved with the save button on a simulation.',
    how: ['Details: settings, results, graphs, and download as PNG or CSV.', 'Tick two and press Compare selected.'], nums: [], try: 'Save the same simulation twice with one setting changed, then compare.' },
  exp: { title: 'Experiment details', what: 'One saved experiment: its exact settings, results, graphs and a picture of the screen.',
    how: ['Open in Lab restores exactly these settings.', 'Download PNG for a lab report; CSV opens in Excel or Google Sheets, with units in the column headings.', 'Add to a note, or Compare with another experiment.'], nums: [], try: 'Download a CSV and open it in a spreadsheet.' },
  compare: { title: 'Compare', what: 'Two experiments, A and B, compared: a table of what changed and how the results differ.',
    how: ['On a computer the graphs sit side by side on the same axes; on a phone they are drawn over each other (A blue, B amber).', 'Swap A and B, or ask the tutor to explain the difference.'],
    nums: ['B − A and the percentage change are shown for every number. Grey rows are unchanged.'], try: 'Compare two Theory vs Reality runs at 45° and 30°.' },
  insights: { title: 'Insights', what: 'A summary of your own activity, worked out on this device. Nothing is sent anywhere.',
    how: ['What to revise next lists the topics where you had the most wrong answers, hints or revealed solutions, with problems to retry.'],
    nums: ['Wrong answers count every check that was not correct.'], try: 'Use the first suggestion this week.' }
};

/** Start-here tour (shown once on first launch; reachable from Home and Settings). */
export const START = {
  hello: 'Hi Kavin. K-Lab is a physics lab, problem book and sky guide built around your BSc courses at Ahmedabad University. Everything runs on this device and works offline.',
  areas: [
    ['#/lab', 'Lab', 'Interactive simulations: orbits, chaos, fields, relativity, optics, quantum, and the computational and lab-session tools. Each states its exact model and checks its own accuracy.'],
    ['#/study', 'Study', 'PHY111, PHY112, MAT281, MAT256 and MAT248 problems with hints and full solutions; the Formula Explorer; maths tools with 3D pictures.'],
    ['#/sky', 'Sky', 'Tonight’s sky over Ahmedabad: planets, Moon, stars and when to see the Space Station.'],
    ['#/notebook', 'Notebook', 'Notes with maths and a calculator; saved experiments; Compare, Export and Insights.'],
    ['#/play', 'Play (in Lab)', 'Two physics games: Slingshot (space missions with gravity assists) and Photon (light puzzles with mirrors, prisms and lenses). Find them at the top of the Lab page.'],
    ['#/settings', 'Settings', 'Backups and offline status. Make a backup now and then.']],
  tips: ['Every screen has an ⓘ button at the top that explains it.', 'Ask tutor sends what you are looking at to the AI tutor, which helps with hints rather than just answers.', 'Install K-Lab on your home screen so it opens like an app and works offline.']
};

/** Which card belongs to the current address. */
export function guideKey(hash) {
  const p = String(hash || '').replace(/^#\/?/, '').split('/').filter(Boolean);
  const [a, b] = p;
  if (!a || a === 'home') return 'home';
  if (a === 'lab') return b && GUIDE[b] ? b : 'lab';
  if (a === 'study') { if (!b) return 'study'; if (b === 'formulas') return 'formulas'; if (b === 'p') return 'problem'; if (b === 'tool') return GUIDE['tool:' + p[2]] ? 'tool:' + p[2] : 'study'; return 'course'; }
  if (a === 'play') { if (b === 'slingshot') return p[2] ? 'slingshot-level' : 'slingshot'; if (b === 'photon') return p[2] ? 'photon-level' : 'photon'; return 'play'; }
  if (a === 'notebook') { if (!b) return 'notebook'; return { note: 'note', experiments: 'experiments', exp: 'exp', compare: 'compare', insights: 'insights' }[b] || 'notebook'; }
  return GUIDE[a] ? a : 'home';
}
