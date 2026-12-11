from common import *
from sympy.physics.units import meter as m_, second as sec, kilogram as kg, newton as N_, joule as J_, coulomb as Cb, volt as V_, ohm as Ohm, farad as F_, tesla as T_, ampere as A_, henry as H_, hertz as Hz_, watt as W_
Cc = 'PHY112'
P = []
D = lambda a: nsimplify(a, rational=True)
eps0 = D('8.854e-12')*F_/m_
kC = 1/(4*pi*eps0)
mu0 = 4*pi*10**-7*H_/m_
e_ = D('1.602e-19')*Cb
me, mp = D('9.109e-31')*kg, D('1.673e-27')*kg
G = D('6.674e-11')*N_*m_**2/kg**2
uC, nC, uF, pF, mm = 10**-6*Cb, 10**-9*Cb, 10**-6*F_, 10**-12*F_, 10**-3*m_
def add(id, topic, title, q, answer, unit, si, hints, solution, check, viz=None, tol=1e-3):
    d = dict(id=f'{Cc}-{id:02d}', course=Cc, topic=topic, title=title, q=q, answer=answer, unit=unit, si=si, hints=hints, solution=solution, check=check, tol=tol)
    if viz: d['viz'] = viz
    P.append(d)
T = ['Coulomb’s law', 'Electric field', 'Gauss’s law', 'Electric potential', 'Capacitance', 'Current and circuits', 'Magnetic force', 'Magnetic fields of currents', 'Electromagnetic induction', 'Inductance and AC']
NC = N_/Cb

add(1, T[0], 'Two point charges', r'Find the magnitude of the force between charges of $+2.0\ \mu\mathrm C$ and $-3.0\ \mu\mathrm C$ that are $0.10\ \mathrm m$ apart.', '5.393', 'N', N_,
    [r'Coulomb: $F=k|q_1q_2|/r^2$ with $k=1/4\pi\varepsilon_0=8.988\times10^9\ \mathrm{N\,m^2/C^2}$.', r'$|q_1q_2|=6.0\times10^{-12}\ \mathrm{C^2}$.', r'$r^2=0.010\ \mathrm{m^2}$.'],
    [r'$F=\dfrac{(8.988\times10^9)(6.0\times10^{-12})}{0.010}=5.393\ \mathrm N$, attractive (opposite signs).'],
    lambda: kC*2*uC*3*uC/(D('0.1')*m_)**2)
add(2, T[0], 'Where the field cancels', r'Charges $+1.0\ \mu\mathrm C$ and $+4.0\ \mu\mathrm C$ are $0.30\ \mathrm m$ apart. How far from the $1.0\ \mu\mathrm C$ charge, between them, is the electric field zero?', '0.1', 'm', m_,
    [r'Between two like charges the fields point in opposite directions.', r'Set $\dfrac{kq_1}{x^2}=\dfrac{kq_2}{(0.30-x)^2}$.', r'$\dfrac{0.30-x}{x}=\sqrt{q_2/q_1}=2$.'],
    [r'$\dfrac{0.30-x}{x}=2\Rightarrow x=0.10\ \mathrm m$ from the smaller charge — closer to the smaller charge, as expected.'],
    lambda: [v for v in solve(Eq(1/x**2, 4/(D('0.3') - x)**2), x) if 0 < v < D('0.3')][0]*m_)
add(3, T[0], 'Two electrons', r'Find the electric force between two electrons $1.0\times10^{-10}\ \mathrm m$ apart (about the size of an atom).', '2.307e-8', 'N', N_,
    [r'$F=ke^2/r^2$ with $e=1.602\times10^{-19}\ \mathrm C$.', r'$e^2=2.566\times10^{-38}\ \mathrm{C^2}$.', r'$r^2=10^{-20}\ \mathrm{m^2}$.'],
    [r'$F=\dfrac{(8.988\times10^9)(1.602\times10^{-19})^2}{(10^{-10})^2}=2.307\times10^{-8}\ \mathrm N$ (repulsive).'],
    lambda: kC*e_**2/(D('1e-10')*m_)**2)
add(4, T[0], 'Electric versus gravitational', r'For an electron and a proton, find the ratio of the electric attraction to the gravitational attraction. ($m_e=9.109\times10^{-31}\ \mathrm{kg}$, $m_p=1.673\times10^{-27}\ \mathrm{kg}$, $G=6.674\times10^{-11}$ SI.)', '2.269e39', '', 1,
    [r'Both forces go as $1/r^2$, so the distance cancels.', r'Ratio $=\dfrac{ke^2}{Gm_em_p}$.', r'Compute numerator and denominator separately.'],
    [r'$\dfrac{ke^2}{Gm_em_p}=\dfrac{(8.988\times10^9)(1.602\times10^{-19})^2}{(6.674\times10^{-11})(9.109\times10^{-31})(1.673\times10^{-27})}=2.269\times10^{39}$.', r'Gravity is utterly negligible inside atoms.'],
    lambda: kC*e_**2/(G*me*mp))
add(5, T[1], 'Field of a point charge', r'Find the electric field $0.50\ \mathrm m$ from a $5.0\ \mathrm{nC}$ point charge.', '179.8', 'N/C', NC,
    [r'$E=kq/r^2$.', r'$q=5.0\times10^{-9}\ \mathrm C$, $r^2=0.25\ \mathrm{m^2}$.', r'The field points away from a positive charge.'],
    [r'$E=\dfrac{(8.988\times10^9)(5.0\times10^{-9})}{0.25}=179.8\ \mathrm{N/C}$, pointing away from the charge.'],
    lambda: kC*5*nC/(D('0.5')*m_)**2)
add(6, T[1], 'Midway between a dipole', r'Charges of $+3.0\ \mathrm{nC}$ and $-3.0\ \mathrm{nC}$ are $0.20\ \mathrm m$ apart. Find the field at the midpoint.', '5393', 'N/C', NC,
    [r'Each charge is $0.10\ \mathrm m$ from the midpoint.', r'Both fields point the same way (from $+$ towards $-$).', r'Add the magnitudes.'],
    [r'Each: $E=\dfrac{(8.988\times10^9)(3.0\times10^{-9})}{0.010}=2696\ \mathrm{N/C}$.', r'Total $=2\times2696=5393\ \mathrm{N/C}$, pointing towards the negative charge.'],
    lambda: 2*kC*3*nC/(D('0.1')*m_)**2, viz={'type': 'field', 'P': '(x+1)/((x+1)^2+y^2)^1.5-(x-1)/((x-1)^2+y^2)^1.5', 'Q': 'y/((x+1)^2+y^2)^1.5-y/((x-1)^2+y^2)^1.5', 'range': [-3, 3], 'label': 'Field of +q (left) and −q (right), not to scale'})
add(7, T[1], 'Electron in a field', r'An electron is released in a uniform field of $2000\ \mathrm{N/C}$. Find the magnitude of its acceleration.', '3.517e14', 'm/s²', m_/sec**2,
    [r'$F=eE$.', r'$a=F/m_e$.', r'$m_e=9.109\times10^{-31}\ \mathrm{kg}$.'],
    [r'$a=\dfrac{eE}{m_e}=\dfrac{(1.602\times10^{-19})(2000)}{9.109\times10^{-31}}=3.517\times10^{14}\ \mathrm{m/s^2}$, opposite to the field.'],
    lambda: e_*2000*NC/me)
add(8, T[1], 'Line of charge', r'A long straight wire carries $2.0\ \mu\mathrm C$ per metre. Find the field $5.0\ \mathrm{cm}$ from it.', '7.190e5', 'N/C', NC,
    [r'For an infinite line, $E=\dfrac{\lambda}{2\pi\varepsilon_0r}$ (from Gauss’s law with a cylinder).', r'$\lambda=2.0\times10^{-6}\ \mathrm{C/m}$, $r=0.050\ \mathrm m$.', r'$2\pi\varepsilon_0=5.563\times10^{-11}$.'],
    [r'$E=\dfrac{2.0\times10^{-6}}{2\pi(8.854\times10^{-12})(0.050)}=7.190\times10^5\ \mathrm{N/C}$.'],
    lambda: 2*uC/m_/(2*pi*eps0*D('0.05')*m_))
add(9, T[2], 'Flux through a closed surface', r'A closed surface of any shape surrounds a total charge of $3.0\ \mathrm{nC}$. What is the electric flux through it?', '338.8', 'N·m²/C', NC*m_**2,
    [r'Gauss’s law: $\Phi=Q_{\rm enc}/\varepsilon_0$.', r'The shape does not matter.', r'$3.0\times10^{-9}/8.854\times10^{-12}$.'],
    [r'$\Phi=\dfrac{3.0\times10^{-9}}{8.854\times10^{-12}}=338.8\ \mathrm{N\,m^2/C}$.'],
    lambda: 3*nC/eps0)
add(10, T[2], 'Outside a charged sphere', r'A sphere of radius $0.10\ \mathrm m$ carries $8.0\ \mathrm{nC}$ spread uniformly over it. Find the field $0.30\ \mathrm m$ from its centre.', '798.9', 'N/C', NC,
    [r'Use a spherical Gaussian surface of radius $0.30\ \mathrm m$.', r'Outside, the sphere acts like a point charge at its centre.', r'$E=kQ/r^2$.'],
    [r'$E=\dfrac{(8.988\times10^9)(8.0\times10^{-9})}{0.090}=798.9\ \mathrm{N/C}$.'],
    lambda: 8*nC/(eps0*4*pi*(D('0.3')*m_)**2))
add(11, T[2], 'Inside a charged ball', r'An insulating ball of radius $0.20\ \mathrm m$ holds $10\ \mathrm{nC}$ spread uniformly through its volume. Find the field $0.10\ \mathrm m$ from its centre.', '1123', 'N/C', NC,
    [r'Only the charge inside radius $r$ counts: $Q_{\rm enc}=Q(r/R)^3$.', r'Gauss: $E\cdot4\pi r^2=Q_{\rm enc}/\varepsilon_0$.', r'So $E=\dfrac{kQr}{R^3}$, growing linearly with $r$.'],
    [r'$Q_{\rm enc}=10\times(0.5)^3=1.25\ \mathrm{nC}$.', r'$E=\dfrac{kQ_{\rm enc}}{r^2}=\dfrac{(8.988\times10^9)(1.25\times10^{-9})}{0.010}=1123\ \mathrm{N/C}$.'],
    lambda: 10*nC*Rational(1, 8)/(eps0*4*pi*(D('0.1')*m_)**2))
add(12, T[2], 'Sheet of charge', r'A large flat sheet carries $5.0\ \mu\mathrm C/\mathrm m^2$. Find the field near it.', '2.824e5', 'N/C', NC,
    [r'Use a Gaussian “pillbox” crossing the sheet.', r'Flux leaves through both faces: $2EA=\sigma A/\varepsilon_0$.', r'$E=\sigma/2\varepsilon_0$, independent of distance.'],
    [r'$E=\dfrac{\sigma}{2\varepsilon_0}=\dfrac{5.0\times10^{-6}}{2(8.854\times10^{-12})}=2.824\times10^5\ \mathrm{N/C}$.'],
    lambda: 5*uC/m_**2/(2*eps0))
add(13, T[3], 'Potential of a point charge', r'Find the electric potential $0.20\ \mathrm m$ from a $4.0\ \mathrm{nC}$ charge (zero at infinity).', '179.8', 'V', V_,
    [r'$V=kq/r$ — note $r$, not $r^2$.', r'$q=4.0\times10^{-9}\ \mathrm C$.', r'Potential is a scalar: no direction.'],
    [r'$V=\dfrac{(8.988\times10^9)(4.0\times10^{-9})}{0.20}=179.8\ \mathrm V$.'],
    lambda: kC*4*nC/(D('0.2')*m_))
add(14, T[3], 'Bringing two charges together', r'How much work is needed to bring a $2.0\ \mu\mathrm C$ charge from far away to $0.10\ \mathrm m$ from a fixed $5.0\ \mu\mathrm C$ charge?', '0.8988', 'J', J_,
    [r'Work $=$ change in electric potential energy $U=kq_1q_2/r$.', r'At infinity $U=0$.', r'$q_1q_2=10^{-11}\ \mathrm{C^2}$.'],
    [r'$W=\dfrac{(8.988\times10^9)(2.0\times10^{-6})(5.0\times10^{-6})}{0.10}=0.8988\ \mathrm J$.'],
    lambda: kC*2*uC*5*uC/(D('0.1')*m_))
add(15, T[3], 'Accelerating an electron', r'An electron starts from rest and is accelerated through a potential difference of $500\ \mathrm V$. Find its final speed (non-relativistic).', '1.326e7', 'm/s', m_/sec,
    [r'Energy gained $=eV$.', r'$\tfrac12m_ev^2=eV$.', r'$v=\sqrt{2eV/m_e}$.'],
    [r'$v=\sqrt{\dfrac{2(1.602\times10^{-19})(500)}{9.109\times10^{-31}}}=1.326\times10^7\ \mathrm{m/s}$ (4% of $c$, so non-relativistic is fine).'],
    lambda: sqrt(2*e_*500*V_/me))
add(16, T[3], 'Field between plates', r'Two parallel plates $5.0\ \mathrm{mm}$ apart have a potential difference of $120\ \mathrm V$. Find the field between them.', '24000', 'V/m', V_/m_,
    [r'Between parallel plates the field is uniform.', r'$E=V/d$.', r'$d=0.0050\ \mathrm m$.'],
    [r'$E=\dfrac{120}{0.0050}=2.4\times10^4\ \mathrm{V/m}$ (the same as N/C).'],
    lambda: 120*V_/(5*mm))
add(17, T[4], 'Parallel-plate capacitor', r'Find the capacitance of two parallel plates of area $0.020\ \mathrm{m^2}$ separated by $1.0\ \mathrm{mm}$ of air.', '177.1', 'pF', pF,
    [r'$C=\varepsilon_0A/d$.', r'$A=0.020\ \mathrm{m^2}$, $d=1.0\times10^{-3}\ \mathrm m$.', r'$1\ \mathrm{pF}=10^{-12}\ \mathrm F$.'],
    [r'$C=\dfrac{(8.854\times10^{-12})(0.020)}{1.0\times10^{-3}}=1.771\times10^{-10}\ \mathrm F=177.1\ \mathrm{pF}$.'],
    lambda: eps0*D('0.02')*m_**2/mm)
add(18, T[4], 'Energy in a capacitor', r'A $47\ \mu\mathrm F$ capacitor is charged to $12\ \mathrm V$. How much energy does it store, in millijoules?', '3.384', 'mJ', 10**-3*J_,
    [r'$U=\tfrac12CV^2$.', r'$C=47\times10^{-6}\ \mathrm F$.', r'$V^2=144\ \mathrm{V^2}$.'],
    [r'$U=\tfrac12(47\times10^{-6})(144)=3.384\times10^{-3}\ \mathrm J=3.384\ \mathrm{mJ}$.'],
    lambda: Rational(1, 2)*47*uF*(12*V_)**2)
add(19, T[4], 'Capacitors in series', r'Find the equivalent capacitance of $3.0\ \mu\mathrm F$ and $6.0\ \mu\mathrm F$ in series.', '2', 'µF', uF,
    [r'In series, reciprocals add: $\dfrac1C=\dfrac1{C_1}+\dfrac1{C_2}$.', r'$\tfrac13+\tfrac16=\tfrac12$.', r'The result is smaller than either.'],
    [r'$\dfrac1C=\dfrac13+\dfrac16=\dfrac12\Rightarrow C=2.0\ \mu\mathrm F$.'],
    lambda: 1/(1/(3*uF) + 1/(6*uF)))
add(20, T[4], 'A capacitor network', r'Capacitors of $2.0\ \mu\mathrm F$ and $3.0\ \mu\mathrm F$ are connected in parallel, and the pair is connected in series with a $5.0\ \mu\mathrm F$ capacitor. Find the total capacitance.', '2.5', 'µF', uF,
    [r'Parallel capacitances add.', r'The parallel pair is $5.0\ \mu\mathrm F$.', r'Then combine $5.0$ and $5.0$ in series.'],
    [r'Parallel: $2.0+3.0=5.0\ \mu\mathrm F$.', r'Series with $5.0$: $\dfrac{5.0\times5.0}{5.0+5.0}=2.5\ \mu\mathrm F$.'],
    lambda: 1/(1/(2*uF + 3*uF) + 1/(5*uF)))
add(21, T[5], 'Resistance of a wire', r'Find the resistance of a copper wire $10\ \mathrm m$ long with cross-section $1.0\ \mathrm{mm^2}$. ($\rho=1.68\times10^{-8}\ \Omega\,\mathrm m$.)', '0.168', 'Ω', Ohm,
    [r'$R=\rho L/A$.', r'$1.0\ \mathrm{mm^2}=1.0\times10^{-6}\ \mathrm{m^2}$.', r'$1.68\times10^{-8}\times10/10^{-6}$.'],
    [r'$R=\dfrac{(1.68\times10^{-8})(10)}{1.0\times10^{-6}}=0.168\ \Omega$.'],
    lambda: D('1.68e-8')*Ohm*m_*10*m_/(mm**2))
add(22, T[5], 'Series and parallel', r'A $4.0\ \Omega$ and a $12\ \Omega$ resistor in parallel are connected in series with a $3.0\ \Omega$ resistor across a $12\ \mathrm V$ battery. Find the current from the battery.', '2', 'A', A_,
    [r'Combine the parallel pair first: $\dfrac{4\times12}{4+12}$.', r'Add the series resistor.', r'$I=V/R_{\rm total}$.'],
    [r'Parallel pair: $3.0\ \Omega$. Total: $6.0\ \Omega$.', r'$I=12/6.0=2.0\ \mathrm A$.'],
    lambda: 12*V_/(3*Ohm + 1/(1/(4*Ohm) + 1/(12*Ohm))))
add(23, T[5], 'A light bulb', r'A bulb is rated $60\ \mathrm W$ at $230\ \mathrm V$. What is its resistance when operating?', '881.7', 'Ω', Ohm,
    [r'$P=V^2/R$.', r'$R=V^2/P$.', r'$230^2=52\,900$.'],
    [r'$R=\dfrac{230^2}{60}=881.7\ \Omega$.'],
    lambda: (230*V_)**2/(60*W_))
add(24, T[5], 'Internal resistance', r'A battery of emf $12\ \mathrm V$ and internal resistance $0.50\ \Omega$ drives a $5.5\ \Omega$ load. Find the terminal voltage.', '11', 'V', V_,
    [r'Current $I=\varepsilon/(R+r)$.', r'$I=12/6.0=2.0\ \mathrm A$.', r'Terminal voltage $=\varepsilon-Ir$ (or $IR$).'],
    [r'$I=2.0\ \mathrm A$; $V=12-2.0(0.50)=11\ \mathrm V$.'],
    lambda: 12*V_*D('5.5')/D('6.0'))
add(25, T[5], 'Half-life of an RC circuit', r'A $50\ \mu\mathrm F$ capacitor discharges through a $20\ \mathrm{k}\Omega$ resistor. How long until its voltage halves?', '0.6931', 's', sec,
    [r'$V=V_0e^{-t/RC}$.', r'$RC=(20\times10^3)(50\times10^{-6})=1.0\ \mathrm s$.', r'$e^{-t/RC}=\tfrac12$.'],
    [r'$t=RC\ln2=1.0\times0.6931=0.6931\ \mathrm s$.'],
    lambda: 20000*Ohm*50*uF*log(2), viz={'type': 'graph', 'f': 'exp(-x)', 'range': [0, 5]})
add(26, T[6], 'Proton in a magnetic field', r'A proton moves at $2.0\times10^6\ \mathrm{m/s}$ perpendicular to a $0.50\ \mathrm T$ field. Find the radius of its circular path.', '0.04177', 'm', m_,
    [r'The magnetic force $qvB$ provides the centripetal force.', r'$qvB=mv^2/r$.', r'$r=mv/qB$.'],
    [r'$r=\dfrac{(1.673\times10^{-27})(2.0\times10^6)}{(1.602\times10^{-19})(0.50)}=0.04177\ \mathrm m\approx4.2\ \mathrm{cm}$.'],
    lambda: mp*2*10**6*m_/sec/(e_*D('0.5')*T_))
add(27, T[6], 'Force on a wire', r'A $0.20\ \mathrm m$ length of wire carrying $3.0\ \mathrm A$ lies perpendicular to a $0.40\ \mathrm T$ field. Find the force on it.', '0.24', 'N', N_,
    [r'$F=ILB\sin\theta$.', r'Perpendicular: $\sin\theta=1$.', r'$3.0\times0.20\times0.40$.'],
    [r'$F=ILB=3.0(0.20)(0.40)=0.24\ \mathrm N$.'],
    lambda: 3*A_*D('0.2')*m_*D('0.4')*T_)
add(28, T[6], 'Cyclotron frequency', r'Find the frequency at which an electron circles in a $0.10\ \mathrm T$ magnetic field.', '2.799e9', 'Hz', Hz_,
    [r'$\omega=qB/m$, independent of speed.', r'$f=\omega/2\pi$.', r'$eB/m_e=1.759\times10^{10}\ \mathrm{rad/s}$.'],
    [r'$f=\dfrac{eB}{2\pi m_e}=\dfrac{(1.602\times10^{-19})(0.10)}{2\pi(9.109\times10^{-31})}=2.799\times10^9\ \mathrm{Hz}$ (microwave frequencies).'],
    lambda: e_*D('0.1')*T_/(2*pi*me))
add(29, T[6], 'Velocity selector', r'In crossed fields $E=1.5\times10^4\ \mathrm{V/m}$ and $B=0.30\ \mathrm T$, which speed passes straight through?', '50000', 'm/s', m_/sec,
    [r'Electric and magnetic forces must balance.', r'$qE=qvB$.', r'$v=E/B$.'],
    [r'$v=\dfrac{E}{B}=\dfrac{1.5\times10^4}{0.30}=5.0\times10^4\ \mathrm{m/s}$, whatever the charge.'],
    lambda: 15000*V_/m_/(D('0.3')*T_))
add(30, T[7], 'Near a straight wire', r'Find the magnetic field $5.0\ \mathrm{cm}$ from a long straight wire carrying $10\ \mathrm A$, in microtesla.', '40', 'µT', 10**-6*T_,
    [r'Ampère’s law with a circle: $B\cdot2\pi r=\mu_0I$.', r'$B=\dfrac{\mu_0I}{2\pi r}$ with $\mu_0=4\pi\times10^{-7}\ \mathrm{T\,m/A}$.', r'$\mu_0/2\pi=2\times10^{-7}$.'],
    [r'$B=\dfrac{(2\times10^{-7})(10)}{0.050}=4.0\times10^{-5}\ \mathrm T=40\ \mu\mathrm T$ — comparable to the Earth’s field.'],
    lambda: mu0*10*A_/(2*pi*D('0.05')*m_))
add(31, T[7], 'Inside a solenoid', r'A long solenoid has $1000$ turns per metre and carries $2.0\ \mathrm A$. Find the field inside.', '2.513e-3', 'T', T_,
    [r'Ampère’s law with a rectangular loop gives $B=\mu_0nI$.', r'$n=1000\ \mathrm{m^{-1}}$.', r'$4\pi\times10^{-7}\times1000\times2.0$.'],
    [r'$B=\mu_0nI=(4\pi\times10^{-7})(1000)(2.0)=2.513\times10^{-3}\ \mathrm T$.'],
    lambda: mu0*1000/m_*2*A_)
add(32, T[7], 'Centre of a loop', r'Find the magnetic field at the centre of a circular loop of radius $0.10\ \mathrm m$ carrying $5.0\ \mathrm A$.', '3.142e-5', 'T', T_,
    [r'Use the Biot–Savart law; every element is at distance $R$ and perpendicular to $\hat r$.', r'$B=\dfrac{\mu_0I}{4\pi R^2}\times2\pi R$.', r'$B=\mu_0I/2R$.'],
    [r'$B=\dfrac{\mu_0I}{2R}=\dfrac{(4\pi\times10^{-7})(5.0)}{0.20}=3.142\times10^{-5}\ \mathrm T$.'],
    lambda: integrate(mu0*5*A_/(4*pi*(D('0.1')*m_)**2)*D('0.1')*m_, (th, 0, 2*pi)))
add(33, T[7], 'Force between wires', r'Two long parallel wires $1.0\ \mathrm m$ apart each carry $1.0\ \mathrm A$ in the same direction. Find the force per metre between them.', '2e-7', 'N/m', N_/m_,
    [r'Wire 1 makes $B=\mu_0I/2\pi d$ at wire 2.', r'Force per length on wire 2: $F/L=IB$.', r'$F/L=\mu_0I^2/2\pi d$.'],
    [r'$F/L=\dfrac{\mu_0I_1I_2}{2\pi d}=2\times10^{-7}\ \mathrm{N/m}$, attractive (same direction). This was the old definition of the ampere.'],
    lambda: mu0*1*A_*1*A_/(2*pi*1*m_))
add(34, T[8], 'Changing flux in a coil', r'A 200-turn coil of area $0.010\ \mathrm{m^2}$ is perpendicular to a field that rises from 0 to $0.50\ \mathrm T$ in $0.10\ \mathrm s$. Find the average induced emf.', '10', 'V', V_,
    [r'Faraday: $\varepsilon=N\,\Delta\Phi/\Delta t$.', r'$\Delta\Phi=A\Delta B=0.0050\ \mathrm{Wb}$.', r'$200\times0.0050/0.10$.'],
    [r'$\varepsilon=\dfrac{200\times0.010\times0.50}{0.10}=10\ \mathrm V$.'],
    lambda: 200*D('0.01')*m_**2*D('0.5')*T_/(D('0.1')*sec))
add(35, T[8], 'Moving rod', r'A $0.50\ \mathrm m$ rod moves at $4.0\ \mathrm{m/s}$ perpendicular to a $0.20\ \mathrm T$ field. Find the emf between its ends.', '0.4', 'V', V_,
    [r'Motional emf: $\varepsilon=BLv$.', r'Or: the swept area grows at $Lv$ per second.', r'$0.20\times0.50\times4.0$.'],
    [r'$\varepsilon=BLv=0.20(0.50)(4.0)=0.40\ \mathrm V$.'],
    lambda: D('0.2')*T_*D('0.5')*m_*4*m_/sec)
add(36, T[8], 'A generator', r'A generator coil has 100 turns of area $0.020\ \mathrm{m^2}$ and spins at $50\ \mathrm{Hz}$ in a $0.30\ \mathrm T$ field. Find the peak emf.', '188.5', 'V', V_,
    [r'$\Phi=NAB\cos\omega t$, so $\varepsilon=NAB\omega\sin\omega t$.', r'Peak: $NAB\omega$.', r'$\omega=2\pi\times50$.'],
    [r'$\varepsilon_0=NAB\omega=100(0.020)(0.30)(100\pi)=188.5\ \mathrm V$.'],
    lambda: 100*D('0.02')*m_**2*D('0.3')*T_*2*pi*50/sec, viz={'type': 'graph', 'f': '188.5*sin(2*pi*50*x)', 'range': [0, 0.04]})
add(37, T[8], 'Transformer', r'An ideal transformer has 1000 primary turns and 50 secondary turns. The primary is at $230\ \mathrm V$. Find the secondary voltage.', '11.5', 'V', V_,
    [r'The same changing flux links both coils.', r'$V_s/V_p=N_s/N_p$.', r'$230\times50/1000$.'],
    [r'$V_s=230\times\dfrac{50}{1000}=11.5\ \mathrm V$.'],
    lambda: 230*V_*50/1000)
add(38, T[9], 'Back emf of an inductor', r'The current in a $0.20\ \mathrm H$ inductor changes by $3.0\ \mathrm A$ in $0.010\ \mathrm s$. Find the average induced emf.', '60', 'V', V_,
    [r'$\varepsilon=L\,\Delta I/\Delta t$.', r'$\Delta I/\Delta t=300\ \mathrm{A/s}$.', r'$0.20\times300$.'],
    [r'$\varepsilon=0.20\times\dfrac{3.0}{0.010}=60\ \mathrm V$, opposing the change.'],
    lambda: D('0.2')*H_*3*A_/(D('0.01')*sec))
add(39, T[9], 'Energy in an inductor', r'How much energy is stored in a $50\ \mathrm{mH}$ inductor carrying $4.0\ \mathrm A$?', '0.4', 'J', J_,
    [r'$U=\tfrac12LI^2$.', r'$L=0.050\ \mathrm H$.', r'$\tfrac12\times0.050\times16$.'],
    [r'$U=\tfrac12(0.050)(4.0)^2=0.40\ \mathrm J$, stored in the magnetic field.'],
    lambda: Rational(1, 2)*D('0.05')*H_*(4*A_)**2)
add(40, T[9], 'LC resonance', r'Find the resonant frequency of an LC circuit with $L=10\ \mathrm{mH}$ and $C=1.0\ \mu\mathrm F$.', '1592', 'Hz', Hz_,
    [r'$\omega_0=1/\sqrt{LC}$.', r'$LC=10^{-8}\ \mathrm{s^2}$.', r'$f=\omega_0/2\pi$.'],
    [r'$\omega_0=1/\sqrt{10^{-8}}=10^4\ \mathrm{rad/s}$, so $f=\dfrac{10^4}{2\pi}=1592\ \mathrm{Hz}$.'],
    lambda: 1/(2*pi*sqrt(D('0.01')*H_*uF)))

if __name__ == '__main__':
    import sys; sys.exit(verify(P, '../src/data/phy112.json'))
