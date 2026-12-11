from common import *
from sympy.physics.units import meter as m_, second as sec, kilogram as kg, newton as N_, joule as J_, watt as W_, kilometer as km_, microsecond as us_, hertz as Hz_
Cc = 'PHY111'
P = []
g = Rational(981, 100)*m_/sec**2
G = Rational(6674, 1000)*10**-11*N_*m_**2/kg**2
cl = 299792458*m_/sec
def add(id, topic, title, q, answer, unit, si, hints, solution, check, viz=None, tol=1e-3):
    d = dict(id=f'{Cc}-{id:02d}', course=Cc, topic=topic, title=title, q=q, answer=answer, unit=unit, si=si, hints=hints, solution=solution, check=check, tol=tol)
    if viz: d['viz'] = viz
    P.append(d)
D = lambda a: nsimplify(a, rational=True)   # exact decimal data
T = ['One-dimensional motion', 'Projectile motion', 'Newton’s laws and friction', 'Circular motion', 'Work, energy and power', 'Momentum and collisions', 'Rotation', 'Gravitation and orbits', 'Oscillations', 'Special relativity']
ms, ms2 = m_/sec, m_/sec**2

add(1, T[0], 'Accelerating from rest', r'A car starts from rest and accelerates uniformly at $3.0\ \mathrm{m/s^2}$ for $8.0\ \mathrm{s}$. How far does it travel?', '96', 'm', m_,
    [r'Which equation links distance, acceleration and time when you start from rest?', r'$s=ut+\tfrac12at^2$ with $u=0$.', r'$\tfrac12(3.0)(8.0)^2$.'],
    [r'$s=\tfrac12at^2=\tfrac12(3.0\ \mathrm{m/s^2})(8.0\ \mathrm{s})^2=96\ \mathrm m$.'],
    lambda: Rational(1, 2)*3*ms2*(8*sec)**2)
add(2, T[0], 'Throwing a ball upwards', r'A ball is thrown straight up at $15\ \mathrm{m/s}$. How high does it rise?', '11.47', 'm', m_,
    [r'At the top the velocity is zero.', r'$v^2=u^2-2gh$ with $v=0$.', r'$h=u^2/2g$.'],
    [r'$h=\dfrac{u^2}{2g}=\dfrac{(15)^2}{2(9.81)}=11.47\ \mathrm m$.'],
    lambda: (15*ms)**2/(2*g))
add(3, T[0], 'Braking distance', r'A car travelling at $25\ \mathrm{m/s}$ stops in $50\ \mathrm m$ with constant deceleration. What is the magnitude of the deceleration?', '6.25', 'm/s²', ms2,
    [r'You know $u$, $v=0$ and $s$; you don’t know $t$.', r'$v^2=u^2+2as$.', r'$a=-u^2/2s$.'],
    [r'$0=u^2+2as\Rightarrow a=-\dfrac{u^2}{2s}=-\dfrac{625}{100}=-6.25\ \mathrm{m/s^2}$, so the magnitude is $6.25\ \mathrm{m/s^2}$.'],
    lambda: (25*ms)**2/(2*50*m_))
add(4, T[0], 'Stone off a cliff', r'A stone is dropped from rest from a cliff $45\ \mathrm m$ high. How long does it take to reach the ground (ignore air resistance)?', '3.029', 's', sec,
    [r'Starting from rest: $h=\tfrac12gt^2$.', r'Solve for $t$.', r'$t=\sqrt{2h/g}$.'],
    [r'$t=\sqrt{\dfrac{2h}{g}}=\sqrt{\dfrac{90}{9.81}}=3.029\ \mathrm s$.'],
    lambda: sqrt(2*45*m_/g))
add(5, T[1], 'Range of a kick', r'A football is kicked from level ground at $20\ \mathrm{m/s}$, $30^\circ$ above the horizontal. Find its range (ignore air resistance).', '35.31', 'm', m_,
    [r'Split the velocity: $u_x=u\cos\theta$, $u_y=u\sin\theta$.', r'Time of flight $t=2u_y/g$; range $=u_xt$.', r'Together: $R=u^2\sin2\theta/g$.'],
    [r'$R=\dfrac{u^2\sin2\theta}{g}=\dfrac{400\sin60^\circ}{9.81}=35.31\ \mathrm m$.'],
    lambda: (20*ms*cos(pi/6))*(2*20*ms*sin(pi/6)/g), viz={'type': 'graph', 'f': 'x*tan(pi/6)-9.81*x^2/(2*400*cos(pi/6)^2)', 'range': [0, 36]})
add(6, T[1], 'Height of the kick', r'For the same kick ($20\ \mathrm{m/s}$ at $30^\circ$), what maximum height does the ball reach?', '5.097', 'm', m_,
    [r'Only the vertical motion matters for the height.', r'$u_y=20\sin30^\circ=10\ \mathrm{m/s}$.', r'$H=u_y^2/2g$.'],
    [r'$H=\dfrac{(u\sin\theta)^2}{2g}=\dfrac{100}{19.62}=5.097\ \mathrm m$.'],
    lambda: (20*ms*sin(pi/6))**2/(2*g))
add(7, T[1], 'Thrown horizontally', r'A ball is thrown horizontally at $12\ \mathrm{m/s}$ from the top of a building $20\ \mathrm m$ high. How far from the base does it land?', '24.23', 'm', m_,
    [r'Horizontal and vertical motions are independent.', r'Fall time from $20=\tfrac12gt^2$.', r'Distance $=12\,t$.'],
    [r'$t=\sqrt{2(20)/9.81}=2.019\ \mathrm s$.', r'$x=12\times2.019=24.23\ \mathrm m$.'],
    lambda: 12*ms*sqrt(2*20*m_/g))
add(8, T[1], 'Landing speed', r'For the ball in the previous problem (thrown horizontally at $12\ \mathrm{m/s}$ from $20\ \mathrm m$), find its speed just before landing.', '23.16', 'm/s', ms,
    [r'$v_x$ stays $12\ \mathrm{m/s}$.', r'$v_y^2=2gh$.', r'Speed $=\sqrt{v_x^2+v_y^2}$ — or use energy conservation.'],
    [r'$v_y^2=2(9.81)(20)=392.4\ \mathrm{m^2/s^2}$.', r'$v=\sqrt{144+392.4}=23.16\ \mathrm{m/s}$ (same as $\sqrt{u^2+2gh}$ from energy).'],
    lambda: sqrt((12*ms)**2 + 2*g*20*m_))
add(9, T[2], 'Pulling a box', r'A $5.0\ \mathrm{kg}$ box is pulled across a floor by a horizontal force of $30\ \mathrm N$. The coefficient of kinetic friction is $0.40$. Find the acceleration.', '2.076', 'm/s²', ms2,
    [r'Draw a free-body diagram: pull, friction, weight, normal force.', r'Friction $=\mu_kN=\mu_kmg$.', r'$ma=F-\mu_kmg$.'],
    [r'Friction $=0.40(5.0)(9.81)=19.62\ \mathrm N$.', r'$a=\dfrac{30-19.62}{5.0}=2.076\ \mathrm{m/s^2}$.'],
    lambda: (30*N_ - D('0.40')*5*kg*g)/(5*kg))
add(10, T[2], 'Sliding down a smooth incline', r'A block slides down a frictionless plane inclined at $30^\circ$. Find its acceleration.', '4.905', 'm/s²', ms2,
    [r'Resolve gravity along and perpendicular to the slope.', r'Component along the slope: $mg\sin\theta$.', r'The mass cancels.'],
    [r'$a=g\sin30^\circ=9.81\times0.5=4.905\ \mathrm{m/s^2}$, whatever the mass.'],
    lambda: g*sin(pi/6))
add(11, T[2], 'Atwood machine', r'Masses of $3.0\ \mathrm{kg}$ and $5.0\ \mathrm{kg}$ hang from a light string over a frictionless pulley. Find the tension in the string.', '36.79', 'N', N_,
    [r'Write $F=ma$ for each mass, with the same $a$ and $T$.', r'$T-m_1g=m_1a$ and $m_2g-T=m_2a$.', r'Add them to find $a$, then substitute.'],
    [r'$a=\dfrac{(m_2-m_1)g}{m_1+m_2}=\dfrac{2(9.81)}{8}=2.4525\ \mathrm{m/s^2}$.', r'$T=m_1(g+a)=3.0(12.2625)=36.79\ \mathrm N$ $\left(=\dfrac{2m_1m_2g}{m_1+m_2}\right)$.'],
    lambda: 3*kg*(g + (5 - 3)*g/8))
add(12, T[2], 'On the point of slipping', r'A block rests on a plank. The plank is tilted slowly; the block starts to slide when the angle reaches $25^\circ$. Find the coefficient of static friction.', '0.4663', '', 1,
    [r'Just before slipping, friction is at its maximum $\mu_sN$.', r'Along the slope: $mg\sin\theta=\mu_smg\cos\theta$.', r'$\mu_s=\tan\theta$.'],
    [r'$\mu_s=\tan25^\circ=0.4663$ (no units).'],
    lambda: tan(25*pi/180))
add(13, T[2], 'Weighing yourself in a lift', r'A $70\ \mathrm{kg}$ person stands on bathroom scales in a lift accelerating upwards at $2.0\ \mathrm{m/s^2}$. What force do the scales read?', '826.7', 'N', N_,
    [r'Forces on the person: weight down, normal force $N$ up.', r'$N-mg=ma$.', r'$N=m(g+a)$.'],
    [r'$N=70(9.81+2.0)=826.7\ \mathrm N$ — the person feels heavier.'],
    lambda: 70*kg*(g + 2*ms2))
add(14, T[3], 'Grip on a curve', r'A $1200\ \mathrm{kg}$ car rounds a flat curve of radius $50\ \mathrm m$ at $15\ \mathrm{m/s}$. How much friction force is needed?', '5400', 'N', N_,
    [r'Friction provides the centripetal force.', r'$F=mv^2/r$.', r'$1200\times225/50$.'],
    [r'$F=\dfrac{mv^2}{r}=\dfrac{1200(15)^2}{50}=5400\ \mathrm N$, directed towards the centre.'],
    lambda: 1200*kg*(15*ms)**2/(50*m_))
add(15, T[3], 'Maximum cornering speed', r'What is the maximum speed for a car on a flat curve of radius $40\ \mathrm m$ if $\mu_s=0.60$?', '15.34', 'm/s', ms,
    [r'Maximum friction $=\mu_smg$.', r'Set $\mu_smg=mv^2/r$.', r'The mass cancels: $v=\sqrt{\mu_sgr}$.'],
    [r'$v_{\max}=\sqrt{\mu_sgr}=\sqrt{0.60(9.81)(40)}=15.34\ \mathrm{m/s}$ (about 55 km/h).'],
    lambda: sqrt(D('0.60')*g*40*m_))
add(16, T[3], 'Loop-the-loop', r'What is the minimum speed at the top of a vertical loop of radius $5.0\ \mathrm m$ for a cart to stay on the track?', '7.004', 'm/s', ms,
    [r'At the top, gravity and the normal force both point to the centre.', r'Minimum speed: the normal force just reaches zero.', r'$mg=mv^2/r$.'],
    [r'$v_{\min}=\sqrt{gr}=\sqrt{9.81\times5.0}=7.004\ \mathrm{m/s}$.'],
    lambda: sqrt(g*5*m_))
add(17, T[4], 'Down a smooth ramp', r'A block slides from rest down a frictionless ramp, dropping $3.0\ \mathrm m$ vertically. Find its speed at the bottom.', '7.672', 'm/s', ms,
    [r'Use conservation of energy.', r'$mgh=\tfrac12mv^2$.', r'The shape of the ramp does not matter.'],
    [r'$v=\sqrt{2gh}=\sqrt{2(9.81)(3.0)}=7.672\ \mathrm{m/s}$.'],
    lambda: sqrt(2*g*3*m_))
add(18, T[4], 'Spring launcher', r'A spring of stiffness $400\ \mathrm{N/m}$ is compressed by $0.10\ \mathrm m$ and launches a $0.050\ \mathrm{kg}$ ball horizontally. Find the ball’s speed.', '8.944', 'm/s', ms,
    [r'Elastic energy becomes kinetic energy.', r'$\tfrac12kx^2=\tfrac12mv^2$.', r'$v=x\sqrt{k/m}$.'],
    [r'$\tfrac12(400)(0.10)^2=2.0\ \mathrm J=\tfrac12(0.050)v^2$.', r'$v=\sqrt{80}=8.944\ \mathrm{m/s}$.'],
    lambda: sqrt(400*N_/m_*(D('0.10')*m_)**2/(D('0.050')*kg)))
add(19, T[4], 'Power of a crane', r'A crane lifts a $500\ \mathrm{kg}$ load $20\ \mathrm m$ at constant speed in $10\ \mathrm s$. What power does it deliver?', '9810', 'W', W_,
    [r'Constant speed: the work done equals the gain in potential energy.', r'$W=mgh$.', r'$P=W/t$.'],
    [r'$W=500(9.81)(20)=98\,100\ \mathrm J$.', r'$P=98\,100/10=9810\ \mathrm W\approx9.8\ \mathrm{kW}$.'],
    lambda: 500*kg*g*20*m_/(10*sec))
add(20, T[4], 'Sled stopping distance', r'A sled moving at $6.0\ \mathrm{m/s}$ slides to rest on level snow with $\mu_k=0.10$. How far does it slide?', '18.35', 'm', m_,
    [r'Work done by friction removes all the kinetic energy.', r'$\mu_kmg\,d=\tfrac12mv^2$.', r'$d=v^2/(2\mu_kg)$.'],
    [r'$d=\dfrac{v^2}{2\mu_kg}=\dfrac{36}{2(0.10)(9.81)}=18.35\ \mathrm m$.'],
    lambda: (6*ms)**2/(2*D('0.10')*g))
add(21, T[5], 'Cars that stick together', r'A $1500\ \mathrm{kg}$ car at $20\ \mathrm{m/s}$ hits a stationary $1000\ \mathrm{kg}$ car and they move off together. Find their common speed.', '12', 'm/s', ms,
    [r'Momentum is conserved in the collision.', r'$m_1u_1=(m_1+m_2)v$.', r'$30\,000/2500$.'],
    [r'$v=\dfrac{1500(20)}{2500}=12\ \mathrm{m/s}$.'],
    lambda: 1500*kg*20*ms/(2500*kg))
add(22, T[5], 'Energy lost in the crash', r'In the previous collision ($1500\ \mathrm{kg}$ at $20\ \mathrm{m/s}$ sticking to a stationary $1000\ \mathrm{kg}$ car), how much kinetic energy is lost?', '120000', 'J', J_,
    [r'Compare kinetic energy before and after.', r'Before: $\tfrac12(1500)(20)^2$.', r'After: $\tfrac12(2500)(12)^2$.'],
    [r'Before: $300\,000\ \mathrm J$. After: $180\,000\ \mathrm J$.', r'Lost: $120\,000\ \mathrm J=1.2\times10^5\ \mathrm J$ (to heat, sound and deformation).'],
    lambda: Rational(1, 2)*1500*kg*(20*ms)**2 - Rational(1, 2)*2500*kg*(1500*20/2500*ms)**2)
add(23, T[5], 'Elastic collision', r'A $2.0\ \mathrm{kg}$ ball at $3.0\ \mathrm{m/s}$ collides head-on and elastically with a stationary $1.0\ \mathrm{kg}$ ball. Find the speed of the $1.0\ \mathrm{kg}$ ball afterwards.', '4', 'm/s', ms,
    [r'Use conservation of momentum and of kinetic energy.', r'For an elastic collision the relative speed is reversed: $v_2-v_1=u_1-u_2$.', r'$v_2=\dfrac{2m_1}{m_1+m_2}u_1$.'],
    [r'$v_2=\dfrac{2(2.0)}{3.0}(3.0)=4.0\ \mathrm{m/s}$ and $v_1=\dfrac{2.0-1.0}{3.0}(3.0)=1.0\ \mathrm{m/s}$.', r'Check: momentum $6=2(1)+1(4)$; energy $9=1+8$.'],
    lambda: (lambda sol: [v for v in sol if v[1] != 0][0][1])(solve([2*x + 1*y - 6, Rational(1, 2)*2*x**2 + Rational(1, 2)*y**2 - 9], [x, y])) * ms)
add(24, T[5], 'Hitting a cricket ball', r'A $0.15\ \mathrm{kg}$ ball arrives at $40\ \mathrm{m/s}$ and leaves the bat at $30\ \mathrm{m/s}$ in the opposite direction. The contact lasts $2.0\ \mathrm{ms}$. Find the average force on the ball.', '5250', 'N', N_,
    [r'Impulse $=F\Delta t=\Delta p$.', r'Velocity changes from $-40$ to $+30\ \mathrm{m/s}$.', r'$\Delta p=0.15\times70$.'],
    [r'$\Delta p=0.15(30-(-40))=10.5\ \mathrm{kg\,m/s}$.', r'$F=\dfrac{10.5}{0.0020}=5250\ \mathrm N$.'],
    lambda: D('0.15')*kg*(30*ms + 40*ms)/(D('0.002')*sec))
add(25, T[6], 'Torque on a wrench', r'A force of $40\ \mathrm N$ is applied at the end of a $0.25\ \mathrm m$ wrench, at $60^\circ$ to the wrench. Find the torque.', '8.660', 'N·m', N_*m_,
    [r'$\tau=rF\sin\theta$, where $\theta$ is the angle between $\mathbf r$ and $\mathbf F$.', r'$\sin60^\circ=0.866$.', r'$0.25\times40\times0.866$.'],
    [r'$\tau=rF\sin\theta=0.25(40)\sin60^\circ=8.660\ \mathrm{N\,m}$.'],
    lambda: D('0.25')*m_*40*N_*sin(pi/3))
add(26, T[6], 'Spinning up a disc', r'A torque of $1.8\ \mathrm{N\,m}$ acts on a uniform disc of mass $2.0\ \mathrm{kg}$ and radius $0.30\ \mathrm m$ about its axis. Find its angular acceleration.', '20', 'rad/s²', 1/sec**2,
    [r'$\tau=I\alpha$.', r'For a uniform disc $I=\tfrac12MR^2$.', r'$I=0.090\ \mathrm{kg\,m^2}$.'],
    [r'$I=\tfrac12(2.0)(0.30)^2=0.090\ \mathrm{kg\,m^2}$.', r'$\alpha=\tau/I=1.8/0.090=20\ \mathrm{rad/s^2}$.'],
    lambda: D('1.8')*N_*m_/(Rational(1, 2)*2*kg*(D('0.30')*m_)**2))
add(27, T[6], 'Rolling down a hill', r'A solid sphere rolls without slipping from rest down a slope, dropping $2.0\ \mathrm m$ vertically. Find its speed at the bottom.', '5.294', 'm/s', ms,
    [r'Energy: $mgh=\tfrac12mv^2+\tfrac12I\omega^2$.', r'For a solid sphere $I=\tfrac25mR^2$, and rolling means $v=\omega R$.', r'So $mgh=\tfrac{7}{10}mv^2$.'],
    [r'$mgh=\tfrac12mv^2+\tfrac12\cdot\tfrac25mR^2\cdot\tfrac{v^2}{R^2}=\tfrac7{10}mv^2$.', r'$v=\sqrt{\tfrac{10}{7}gh}=\sqrt{28.03}=5.294\ \mathrm{m/s}$ — slower than a sliding block (6.26 m/s).'],
    lambda: sqrt(Rational(10, 7)*g*2*m_))
add(28, T[6], 'Spinning skater', r'A skater spins at $2.0\ \mathrm{rad/s}$ with moment of inertia $4.0\ \mathrm{kg\,m^2}$, then pulls her arms in, reducing it to $1.6\ \mathrm{kg\,m^2}$. Find her new angular speed.', '5', 'rad/s', 1/sec,
    [r'No external torque, so angular momentum is conserved.', r'$I_1\omega_1=I_2\omega_2$.', r'$\omega_2=4.0\times2.0/1.6$.'],
    [r'$\omega_2=\dfrac{I_1\omega_1}{I_2}=\dfrac{8.0}{1.6}=5.0\ \mathrm{rad/s}$. (Her kinetic energy rises — she does work pulling her arms in.)'],
    lambda: 4*kg*m_**2*2/sec/(D('1.6')*kg*m_**2))
add(29, T[6], 'Energy in a flywheel', r'A flywheel with moment of inertia $0.50\ \mathrm{kg\,m^2}$ spins at $3000$ revolutions per minute. How much kinetic energy does it store?', '24674', 'J', J_,
    [r'Convert to rad/s: one revolution is $2\pi$ rad.', r'$\omega=3000\times2\pi/60=100\pi\ \mathrm{rad/s}$.', r'$E=\tfrac12I\omega^2$.'],
    [r'$\omega=100\pi=314.2\ \mathrm{rad/s}$.', r'$E=\tfrac12(0.50)(100\pi)^2=24\,674\ \mathrm J\approx24.7\ \mathrm{kJ}$.'],
    lambda: Rational(1, 2)*D('0.5')*kg*m_**2*(3000*2*pi/(60*sec))**2)
add(30, T[7], 'Gravity far above the Earth', r'At the Earth’s surface $g=9.81\ \mathrm{m/s^2}$. What is $g$ at a height above the surface equal to one Earth radius?', '2.4525', 'm/s²', ms2,
    [r'$g=GM/r^2$ — an inverse-square law.', r'The distance from the centre doubles.', r'Divide by $2^2$.'],
    [r'$g\propto1/r^2$ and $r$ doubles, so $g=9.81/4=2.45\ \mathrm{m/s^2}$.'],
    lambda: g/4)
add(31, T[7], 'Satellite speed', r'Find the orbital speed of a satellite in a circular orbit $400\ \mathrm{km}$ above the Earth. Use $GM_E=3.986\times10^{14}\ \mathrm{m^3/s^2}$ and $R_E=6371\ \mathrm{km}$.', '7673', 'm/s', ms,
    [r'Gravity provides the centripetal force: $GMm/r^2=mv^2/r$.', r'$v=\sqrt{GM/r}$.', r'$r=R_E+h=6.771\times10^6\ \mathrm m$.'],
    [r'$r=6.771\times10^6\ \mathrm m$.', r'$v=\sqrt{3.986\times10^{14}/6.771\times10^6}=7673\ \mathrm{m/s}\approx7.7\ \mathrm{km/s}$ (the ISS speed).'],
    lambda: sqrt(D('3.986e14')*m_**3/sec**2/(6771*km_)))
add(32, T[7], 'Escaping the Moon', r'Find the escape speed from the Moon’s surface. $M=7.35\times10^{22}\ \mathrm{kg}$, $R=1737\ \mathrm{km}$, $G=6.674\times10^{-11}\ \mathrm{N\,m^2/kg^2}$.', '2377', 'm/s', ms,
    [r'Escape: kinetic energy at least equals the gravitational binding energy.', r'$\tfrac12mv^2=GMm/R$.', r'$v=\sqrt{2GM/R}$.'],
    [r'$v=\sqrt{\dfrac{2(6.674\times10^{-11})(7.35\times10^{22})}{1.737\times10^6}}=2377\ \mathrm{m/s}\approx2.4\ \mathrm{km/s}$.'],
    lambda: sqrt(2*G*D('7.35e22')*kg/(1737*km_)))
add(33, T[7], 'Geostationary orbit', r'A geostationary satellite has an orbital period of one sidereal day, $86\,164\ \mathrm s$. Find its orbital radius (from the Earth’s centre), using $GM_E=3.986\times10^{14}\ \mathrm{m^3/s^2}$.', '42164', 'km', km_,
    [r'Kepler’s third law: $T^2=\dfrac{4\pi^2}{GM}r^3$.', r'$r^3=GMT^2/4\pi^2$.', r'Take the cube root and convert to km.'],
    [r'$r=\left(\dfrac{GMT^2}{4\pi^2}\right)^{1/3}=4.2164\times10^7\ \mathrm m=42\,164\ \mathrm{km}$ (about 35\,800 km above the surface).'],
    lambda: (D('3.986e14')*m_**3/sec**2*(86164*sec)**2/(4*pi**2))**Rational(1, 3), tol=1e-4)
add(34, T[8], 'A seconds pendulum', r'What length of simple pendulum has a period of $2.0\ \mathrm s$?', '0.9940', 'm', m_,
    [r'$T=2\pi\sqrt{L/g}$ for small swings.', r'Rearrange: $L=gT^2/4\pi^2$.', r'$9.81\times4/39.48$.'],
    [r'$L=\dfrac{gT^2}{4\pi^2}=\dfrac{9.81(4.0)}{4\pi^2}=0.9940\ \mathrm m$.'],
    lambda: g*(2*sec)**2/(4*pi**2), viz={'type': 'graph', 'f': '2*pi*sqrt(x/9.81)', 'range': [0, 2]})
add(35, T[8], 'Fastest point of an oscillation', r'A $0.50\ \mathrm{kg}$ mass on a spring ($k=200\ \mathrm{N/m}$) oscillates with amplitude $0.050\ \mathrm m$. Find its maximum speed.', '1', 'm/s', ms,
    [r'$\omega=\sqrt{k/m}$.', r'$v_{\max}=A\omega$.', r'$\omega=20\ \mathrm{rad/s}$.'],
    [r'$\omega=\sqrt{200/0.50}=20\ \mathrm{rad/s}$, so $v_{\max}=0.050\times20=1.0\ \mathrm{m/s}$.', r'Check with energy: $\tfrac12kA^2=0.25\ \mathrm J=\tfrac12mv_{\max}^2$.'],
    lambda: D('0.05')*m_*sqrt(200*N_/m_/(D('0.5')*kg)))
add(36, T[8], 'Frequency of a spring', r'Find the frequency of oscillation of a $0.50\ \mathrm{kg}$ mass on a spring with $k=200\ \mathrm{N/m}$.', '3.183', 'Hz', Hz_,
    [r'Angular frequency $\omega=\sqrt{k/m}$.', r'Frequency $f=\omega/2\pi$.', r'$\omega=20\ \mathrm{rad/s}$.'],
    [r'$f=\dfrac{1}{2\pi}\sqrt{\dfrac km}=\dfrac{20}{2\pi}=3.183\ \mathrm{Hz}$.'],
    lambda: sqrt(200*N_/m_/(D('0.5')*kg))/(2*pi))
add(37, T[9], 'Lorentz factor', r'Find the Lorentz factor $\gamma$ for a speed of $0.80c$.', '1.6667', '', 1,
    [r'$\gamma=1/\sqrt{1-v^2/c^2}$.', r'$v^2/c^2=0.64$.', r'$\sqrt{0.36}=0.6$.'],
    [r'$\gamma=\dfrac{1}{\sqrt{1-0.64}}=\dfrac{1}{0.6}=1.667$.'],
    lambda: 1/sqrt(1 - D('0.8')**2), viz={'type': 'graph', 'f': '1/sqrt(1-x^2)', 'range': [0, 0.98]})
add(38, T[9], 'How far a muon travels', r'Muons have a mean lifetime of $2.197\ \mu\mathrm s$ at rest. How far does a muon moving at $0.995c$ travel, on average, in the Earth’s frame?', '6562', 'm', m_,
    [r'In the Earth frame the lifetime is dilated: $\gamma\tau_0$.', r'$\gamma=1/\sqrt{1-0.995^2}=10.01$.', r'Distance $=v\gamma\tau_0$.'],
    [r'$\gamma=10.01$, so the lifetime in the Earth frame is $22.0\ \mu\mathrm s$.', r'$d=0.995(2.998\times10^8)(22.0\times10^{-6})=6562\ \mathrm m$ — without time dilation it would be only $655\ \mathrm m$.'],
    lambda: D('0.995')*cl*D('2.197')*us_/sqrt(1 - D('0.995')**2))
add(39, T[9], 'Length contraction', r'A spaceship is $100\ \mathrm m$ long in its own rest frame. How long is it measured to be by an observer it passes at $0.60c$?', '80', 'm', m_,
    [r'Moving objects are shorter along their direction of motion: $L=L_0/\gamma$.', r'$\gamma=1/\sqrt{1-0.36}=1.25$.', r'$100/1.25$.'],
    [r'$L=L_0\sqrt{1-v^2/c^2}=100\times0.80=80\ \mathrm m$.'],
    lambda: 100*m_*sqrt(1 - D('0.6')**2))
add(40, T[9], 'Adding velocities', r'A spaceship moving at $0.70c$ fires a probe forwards at $0.60c$ relative to the ship. How fast is the probe moving relative to the Earth, as a fraction of $c$?', '0.9155', '× c', 1,
    [r'Velocities do not simply add: $0.7c+0.6c>c$.', r'$u=\dfrac{u\'+v}{1+u\'v/c^2}$.', r'$\dfrac{1.3}{1+0.42}$.'],
    [r'$u=\dfrac{0.60+0.70}{1+0.60\times0.70}c=\dfrac{1.30}{1.42}c=0.9155c$ — still below $c$.'],
    lambda: (D('0.6') + D('0.7'))/(1 + D('0.6')*D('0.7')))

if __name__ == '__main__':
    import sys; sys.exit(verify(P, '../src/data/phy111.json'))
