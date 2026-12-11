from common import *
C = 'MAT256'
P = []
f = Function('f'); q = Symbol('q')  # complex symbol for characteristic roots
def add(id, topic, title, q, answer, hints, solution, check, viz=None, fmt=None, tol=None):
    d = dict(id=f'{C}-{id:02d}', course=C, topic=topic, title=title, q=q, answer=answer, hints=hints, solution=solution, check=check)
    if viz: d['viz'] = viz
    if fmt: d['format'] = fmt
    if tol: d['tol'] = tol
    P.append(d)
def ivp(eq, ics, at, var=x):
    sol = dsolve(eq, f(var), ics=ics); return sol.rhs.subs(var, at)
fp, fpp = f(x).diff(x), f(x).diff(x, 2)
ft, ftp, ftpp = f(t), f(t).diff(t), f(t).diff(t, 2)
T1, T2, T3, T4, T5, T6, T7 = 'Separable equations', 'Linear first-order equations', 'First-order models', 'Second-order homogeneous', 'Non-homogeneous equations', 'Damping and resonance', 'Systems of equations'

add(1, T1, 'Exponential growth in x²', r'Solve $y\'=2xy$, $y(0)=3$, and find $y(1)$.', '3*e',
    [r'Separate: $\dfrac{dy}{y}=2x\,dx$.', r'Integrate: $\ln|y|=x^2+C$.', r'$y=Ae^{x^2}$; use $y(0)=3$.'],
    [r'$\ln|y|=x^2+C\Rightarrow y=Ae^{x^2}$, and $y(0)=3$ gives $A=3$.', r'$y(1)=3e\approx8.155$.'],
    lambda: ivp(Eq(fp, 2*x*f(x)), {f(0): 3}, 1), viz={'type': 'slope', 'F': '2*x*y', 'sol': '3*exp(x^2)', 'range': [-1.5, 1.5, -1, 12]})
add(2, T1, 'Circles and hyperbolas', r'Solve $y\'=x/y$ with $y(0)=2$, and find $y(3)$.', 'sqrt(13)',
    [r'Separate: $y\,dy=x\,dx$.', r'$\tfrac12y^2=\tfrac12x^2+C$.', r'$y(0)=2$ gives $y^2=x^2+4$; take the positive root.'],
    [r'$y^2=x^2+4$, so $y=\sqrt{x^2+4}$ (positive because $y(0)>0$).', r'$y(3)=\sqrt{13}\approx3.606$.'],
    lambda: ivp(Eq(fp, x/f(x)), {f(0): 2}, 3), viz={'type': 'slope', 'F': 'x/y', 'sol': 'sqrt(x^2+4)', 'range': [-4, 4, 0.5, 5.5]})
add(3, T1, 'Logistic growth', r'A population obeys $P\'=0.5P\left(1-\dfrac{P}{100}\right)$ with $P(0)=10$. Find $P(4)$.', '100/(1+9*exp(-2))',
    [r'The logistic solution is $P=\dfrac{K}{1+Ae^{-rt}}$ with $K=100$, $r=0.5$.', r'$P(0)=10$ gives $A=9$.', r'Put $t=4$: $e^{-2}$.'],
    [r'$P(t)=\dfrac{100}{1+9e^{-0.5t}}$.', r'$P(4)=\dfrac{100}{1+9e^{-2}}\approx45.09$.'],
    lambda: ivp(Eq(ftp, Rational(1, 2)*ft*(1 - ft/100)), {f(0): 10}, 4, t), viz={'type': 'slope', 'F': '0.5*y*(1-y/100)', 'sol': '100/(1+9*exp(-0.5*x))', 'range': [0, 16, 0, 110]})
add(4, T1, 'Exponentials on both sides', r'Solve $y\'=e^{x-y}$ with $y(0)=1$ and find $y(1)$.', 'ln(2*e-1)',
    [r'$e^{x-y}=e^xe^{-y}$, so $e^y\,dy=e^x\,dx$.', r'$e^y=e^x+C$.', r'$y(0)=1$: $e=1+C$.'],
    [r'$e^y=e^x+e-1$, so $y=\ln(e^x+e-1)$.', r'$y(1)=\ln(2e-1)\approx1.496$.'],
    lambda: ivp(Eq(fp, exp(x - f(x))), {f(0): 1}, 1))
add(5, T1, 'Radiocarbon', r'Carbon-14 decays as $N\'=-\lambda N$ with a half-life of 5730 years. What fraction of the original carbon-14 remains after 2000 years?', '2^(-2000/5730)',
    [r'$N=N_0e^{-\lambda t}$ with $\lambda=\ln2/5730$.', r'Equivalently $N/N_0=2^{-t/5730}$.', r'Put $t=2000$.'],
    [r'$N/N_0=2^{-2000/5730}=e^{-0.2419}\approx0.785$, about 78.5%.'],
    lambda: ivp(Eq(ftp, -log(2)/5730*ft), {f(0): 1}, 2000, t), tol=1e-9)
add(6, T2, 'Integrating factor', r'Solve $y\'+2y=4$, $y(0)=0$, and find $y(1)$.', '2*(1-exp(-2))',
    [r'Integrating factor $\mu=e^{2x}$.', r'$(e^{2x}y)\'=4e^{2x}$.', r'$e^{2x}y=2e^{2x}+C$, and $y(0)=0$ gives $C=-2$.'],
    [r'$y=2-2e^{-2x}$, which rises towards the steady state $y=2$.', r'$y(1)=2(1-e^{-2})\approx1.729$.'],
    lambda: ivp(Eq(fp + 2*f(x), 4), {f(0): 0}, 1), viz={'type': 'slope', 'F': '4-2*y', 'sol': '2-2*exp(-2*x)', 'range': [0, 3, -0.5, 3]})
add(7, T2, 'Variable coefficient', r'Solve $y\'+\dfrac{y}{x}=x^2$ for $x>0$ with $y(1)=1$, and find $y(2)$.', '19/8',
    [r'Integrating factor $e^{\int dx/x}=x$.', r'$(xy)\'=x^3$.', r'$xy=\tfrac{x^4}{4}+C$ and $y(1)=1$ gives $C=\tfrac34$.'],
    [r'$y=\dfrac{x^3}{4}+\dfrac{3}{4x}$.', r'$y(2)=2+\tfrac38=\tfrac{19}{8}=2.375$.'],
    lambda: ivp(Eq(fp + f(x)/x, x**2), {f(1): 1}, 2))
add(8, T2, 'Exponential forcing', r'Solve $y\'-y=e^{2x}$, $y(0)=0$, and find $y(1)$.', 'e^2-e',
    [r'Integrating factor $e^{-x}$.', r'$(e^{-x}y)\'=e^{x}$.', r'$e^{-x}y=e^x+C$ with $C=-1$.'],
    [r'$y=e^{2x}-e^{x}$.', r'$y(1)=e^2-e\approx4.671$.'],
    lambda: ivp(Eq(fp - f(x), exp(2*x)), {f(0): 0}, 1))
add(9, T2, 'Linear forcing', r'Solve $y\'=y+x$, $y(0)=1$, and find $y(1)$.', '2*e-2',
    [r'Rewrite as $y\'-y=x$; integrating factor $e^{-x}$.', r'$\int xe^{-x}dx=-(x+1)e^{-x}$.', r'General solution $y=Ce^x-x-1$.'],
    [r'$y=Ce^x-x-1$; $y(0)=1$ gives $C=2$.', r'$y(1)=2e-2\approx3.437$.'],
    lambda: ivp(Eq(fp, f(x) + x), {f(0): 1}, 1), viz={'type': 'slope', 'F': 'y+x', 'sol': '2*exp(x)-x-1', 'range': [-2, 1.5, -2, 5]})
def addu(*a, unit=None, **kw):
    add(*a, **kw);
    if unit: P[-1]['unit'] = unit
addu(10, T3, 'Newton’s law of cooling', r'Tea at 90 °C cools in a 20 °C room following $T\'=-k(T-20)$. After 10 minutes it is at 60 °C. What is its temperature after 20 minutes?', '300/7',
    [r'$T-20=70e^{-kt}$.', r'At $t=10$: $e^{-10k}=40/70=4/7$.', r'At $t=20$: $e^{-20k}=(4/7)^2$.'],
    [r'$T=20+70e^{-kt}$ and $e^{-10k}=\tfrac47$.', r'$T(20)=20+70\cdot\tfrac{16}{49}=20+\tfrac{160}{7}=\tfrac{300}{7}\approx42.9$ °C.'],
    lambda: (lambda kk: ivp(Eq(ftp, -kk*(ft - 20)), {f(0): 90}, 20, t))(solve(Eq(20 + 70*exp(-s*10), 60), s)[0]), unit='°C', viz={'type': 'graph', 'f': '20+70*(4/7)^(x/10)', 'range': [0, 60]})
addu(11, T3, 'Charging a capacitor', r'A capacitor charges through a resistor: $RC\,V\'=V_0-V$ with $V(0)=0$, $R=10\ \text{k}\Omega$, $C=100\ \mu\text{F}$. How long until $V$ reaches 90% of $V_0$?', '10*0.0001*1000*ln(10)',
    [r'$RC=10^4\times10^{-4}=1$ s.', r'$V=V_0(1-e^{-t/RC})$.', r'Solve $1-e^{-t}=0.9$.'],
    [r'$V=V_0(1-e^{-t/RC})$ with $RC=1$ s.', r'$e^{-t}=0.1\Rightarrow t=\ln10\approx2.30$ s.'],
    lambda: solve(Eq(ivp(Eq(ftp, 1 - ft), {f(0): 0}, s, t), Rational(9, 10)), s)[0], unit='s', viz={'type': 'graph', 'f': '1-exp(-x)', 'range': [0, 5]})
addu(12, T3, 'Mixing tank', r'A 100 L tank of pure water receives brine at 0.1 kg of salt per litre, at 5 L/min, and the well-mixed solution drains at 5 L/min. How much salt is in the tank after 20 minutes?', '10*(1-exp(-1))',
    [r'Salt in: $0.1\times5=0.5$ kg/min. Salt out: $\dfrac{Q}{100}\times5$.', r'$Q\'=0.5-Q/20$, $Q(0)=0$.', r'$Q=10(1-e^{-t/20})$.'],
    [r'$Q\'=0.5-\dfrac{Q}{20}$ gives $Q=10\left(1-e^{-t/20}\right)$.', r'$Q(20)=10(1-e^{-1})\approx6.32$ kg (the tank approaches 10 kg).'],
    lambda: ivp(Eq(ftp, Rational(1, 2) - ft/20), {f(0): 0}, 20, t), unit='kg', viz={'type': 'graph', 'f': '10*(1-exp(-x/20))', 'range': [0, 100]})
addu(13, T3, 'Falling with linear drag', r'A 1 kg object falls from rest with drag force $0.5v$ (N), so $v\'=9.8-0.5v$. Find its speed after 2 s.', '19.6*(1-exp(-1))',
    [r'Terminal speed: $v_t=9.8/0.5=19.6$ m/s.', r'$v=v_t(1-e^{-0.5t})$.', r'Put $t=2$.'],
    [r'$v=19.6\left(1-e^{-t/2}\right)$.', r'$v(2)=19.6(1-e^{-1})\approx12.39$ m/s.'],
    lambda: ivp(Eq(ftp, Rational(98, 10) - ft/2), {f(0): 0}, 2, t), unit='m/s')
addu(14, T2, 'A Bernoulli equation', r'Solve $y\'+y=y^2$ with $y(0)=\tfrac12$, and find $y(1)$.', '1/(1+e)',
    [r'Substitute $u=1/y$, so $u\'=-y\'/y^2$.', r'The equation becomes $u\'-u=-1$.', r'$u=1+Ce^{x}$, and $u(0)=2$ gives $C=1$.'],
    [r'$u=1+e^x$, so $y=\dfrac{1}{1+e^x}$.', r'$y(1)=\dfrac{1}{1+e}\approx0.269$.'],
    lambda: ivp(Eq(fp + f(x), f(x)**2), {f(0): Rational(1, 2)}, 1))
addu(15, T4, 'Distinct real roots', r'Solve $y\'\'-3y\'+2y=0$, $y(0)=1$, $y\'(0)=0$, and find $y(1)$.', '2*e-e^2',
    [r'Characteristic equation $r^2-3r+2=0$.', r'$r=1,2$: $y=Ae^x+Be^{2x}$.', r'$A+B=1$, $A+2B=0$.'],
    [r'$A=2$, $B=-1$: $y=2e^x-e^{2x}$.', r'$y(1)=2e-e^2\approx-1.953$.'],
    lambda: ivp(Eq(fpp - 3*fp + 2*f(x), 0), {f(0): 1, fp.subs(x, 0): 0}, 1), viz={'type': 'graph', 'f': '2*exp(x)-exp(2*x)', 'range': [-2, 1.2]})
addu(16, T4, 'Simple harmonic motion', r'Solve $y\'\'+4y=0$, $y(0)=1$, $y\'(0)=2$, and find $y(\pi/8)$.', 'sqrt(2)',
    [r'$r=\pm2i$: $y=A\cos2x+B\sin2x$.', r'$A=1$ and $2B=2$.', r'At $x=\pi/8$, $2x=\pi/4$.'],
    [r'$y=\cos2x+\sin2x=\sqrt2\sin(2x+\pi/4)$.', r'$y(\pi/8)=\tfrac{\sqrt2}{2}+\tfrac{\sqrt2}{2}=\sqrt2\approx1.414$ — the maximum.'],
    lambda: ivp(Eq(fpp + 4*f(x), 0), {f(0): 1, fp.subs(x, 0): 2}, pi/8), viz={'type': 'graph', 'f': 'cos(2*x)+sin(2*x)', 'range': [0, 6.3]})
addu(17, T4, 'Complex roots', r'Solve $y\'\'+2y\'+5y=0$, $y(0)=0$, $y\'(0)=2$, and find $y(\pi/4)$.', 'exp(-pi/4)',
    [r'$r^2+2r+5=0$ gives $r=-1\pm2i$.', r'$y=e^{-x}(A\cos2x+B\sin2x)$.', r'$A=0$; $y\'(0)=2B=2$.'],
    [r'$y=e^{-x}\sin2x$.', r'$y(\pi/4)=e^{-\pi/4}\sin(\pi/2)=e^{-\pi/4}\approx0.456$.'],
    lambda: ivp(Eq(fpp + 2*fp + 5*f(x), 0), {f(0): 0, fp.subs(x, 0): 2}, pi/4), viz={'type': 'graph', 'f': 'exp(-x)*sin(2*x)', 'range': [0, 6]})
addu(18, T4, 'Repeated root', r'Solve $y\'\'-4y\'+4y=0$, $y(0)=1$, $y\'(0)=3$, and find $y(1)$.', '2*e^2',
    [r'$(r-2)^2=0$: a repeated root.', r'$y=(A+Bx)e^{2x}$.', r'$A=1$; $y\'(0)=2A+B=3$.'],
    [r'$y=(1+x)e^{2x}$.', r'$y(1)=2e^2\approx14.78$.'],
    lambda: ivp(Eq(fpp - 4*fp + 4*f(x), 0), {f(0): 1, fp.subs(x, 0): 3}, 1))
addu(19, T4, 'Mass on a spring', r'A 0.5 kg mass hangs on a spring of stiffness 8 N/m: $0.5\,x\'\'+8x=0$. What is the period of oscillation?', 'pi/2',
    [r'$x\'\'+\omega^2x=0$ with $\omega^2=k/m$.', r'$\omega=\sqrt{8/0.5}=4$ rad/s.', r'$T=2\pi/\omega$.'],
    [r'$\omega=\sqrt{k/m}=4$ rad/s.', r'$T=\dfrac{2\pi}{4}=\dfrac{\pi}{2}\approx1.571$ s.'],
    lambda: 2*pi/sqrt(solve(Eq(Rational(1, 2)*(-w**2) + 8, 0), w)[1]**2), unit='s')
addu(20, T5, 'Forced by a ramp', r'Solve $y\'\'+y=x$, $y(0)=0$, $y\'(0)=0$, and find $y(\pi)$.', 'pi',
    [r'Try $y_p=ax+b$: you get $y_p=x$.', r'$y=A\cos x+B\sin x+x$.', r'$A=0$; $y\'(0)=B+1=0$.'],
    [r'$y=x-\sin x$.', r'$y(\pi)=\pi\approx3.142$.'],
    lambda: ivp(Eq(fpp + f(x), x), {f(0): 0, fp.subs(x, 0): 0}, pi), viz={'type': 'graph', 'f': 'x-sin(x)', 'range': [0, 10]})
addu(21, T5, 'Exponential forcing', r'Solve $y\'\'-y=e^{2x}$, $y(0)=0$, $y\'(0)=0$, and find $y(1)$.', 'e^2/3-e/2+1/(6*e)',
    [r'Try $y_p=ae^{2x}$: $4a-a=1$.', r'$y=Ae^x+Be^{-x}+\tfrac13e^{2x}$.', r'$A+B=-\tfrac13$, $A-B=-\tfrac23$.'],
    [r'$A=-\tfrac12$, $B=\tfrac16$: $y=\tfrac13e^{2x}-\tfrac12e^x+\tfrac16e^{-x}$.', r'$y(1)=\tfrac{e^2}{3}-\tfrac e2+\tfrac1{6e}\approx1.164$.'],
    lambda: ivp(Eq(fpp - f(x), exp(2*x)), {f(0): 0, fp.subs(x, 0): 0}, 1))
addu(22, T6, 'Resonance', r'An undamped oscillator is driven at its natural frequency: $y\'\'+4y=8\sin2t$, $y(0)=0$, $y\'(0)=0$. Find $y(\pi)$.', '-2*pi',
    [r'$\sin2t$ already solves the homogeneous equation, so try $y_p=t(a\cos2t+b\sin2t)$.', r'You should find $y_p=-2t\cos2t$.', r'$y=A\cos2t+B\sin2t-2t\cos2t$; $A=0$, $2B-2=0$.'],
    [r'$y=\sin2t-2t\cos2t$: the amplitude grows linearly with time (resonance).', r'$y(\pi)=0-2\pi\cdot1=-2\pi\approx-6.283$.'],
    lambda: ivp(Eq(ftpp + 4*ft, 8*sin(2*t)), {f(0): 0, ftp.subs(t, 0): 0}, pi, t), viz={'type': 'graph', 'f': 'sin(2*x)-2*x*cos(2*x)', 'range': [0, 20]})
addu(23, T6, 'Steady-state amplitude', r'For $y\'\'+3y\'+2y=10\cos t$, find the amplitude of the steady-state (particular) solution.', 'sqrt(10)',
    [r'Try $y_p=A\cos t+B\sin t$.', r'Matching gives $A+3B=10$ and $B-3A=0$.', r'Amplitude $=\sqrt{A^2+B^2}$.'],
    [r'$A=1$, $B=3$: $y_p=\cos t+3\sin t$.', r'Amplitude $=\sqrt{10}\approx3.162$. Check: $10/\sqrt{(2-1)^2+3^2}=\sqrt{10}$.'],
    lambda: (lambda c: sqrt(c[s]**2 + c[k]**2))(solve([Eq(s + 3*k, 10), Eq(k - 3*s, 0)], [s, k])) if simplify(diff(s*cos(t) + k*sin(t), t, 2) + 3*diff(s*cos(t) + k*sin(t), t) + 2*(s*cos(t) + k*sin(t)) - ((s + 3*k)*cos(t) + (k - 3*s)*sin(t))) == 0 else None)
addu(24, T6, 'Critical damping', r'For $x\'\'+c\,x\'+16x=0$, what value of $c$ gives critical damping?', '8',
    [r'Critical damping: the characteristic equation has a repeated root.', r'Discriminant $c^2-4\cdot16=0$.', r'Take the positive root.'],
    [r'$c^2=64\Rightarrow c=8$ (the fastest return without overshoot).'],
    lambda: [v for v in solve(s**2 - 64, s) if v > 0][0], viz={'type': 'graph', 'f': '(1+4*x)*exp(-4*x)', 'range': [0, 3]})
addu(25, T6, 'Damped frequency', r'A 2 kg mass on a spring with $k=50$ N/m and damping $c=4$ N·s/m obeys $2x\'\'+4x\'+50x=0$. Find the damped angular frequency $\omega_d$.', '2*sqrt(6)',
    [r'Divide by 2: $x\'\'+2x\'+25x=0$.', r'Roots $r=-1\pm i\omega_d$ with $\omega_d=\sqrt{25-1}$.', r'$\omega_d=\sqrt{\omega_0^2-\beta^2}$ with $\beta=c/2m$.'],
    [r'$r=-1\pm i\sqrt{24}$.', r'$\omega_d=\sqrt{24}=2\sqrt6\approx4.899$ rad/s (slightly below $\omega_0=5$).'],
    lambda: Max(*[im(v) for v in solve(2*q**2 + 4*q + 50, q)]), unit='rad/s')
addu(26, T6, 'Resonant driving frequency', r'For $x\'\'+0.4x\'+4x=\cos\omega t$, at what driving frequency $\omega$ is the steady-state amplitude largest?', 'sqrt(3.92)',
    [r'Amplitude $A(\omega)=1/\sqrt{(4-\omega^2)^2+(0.4\omega)^2}$.', r'Minimise the denominator $D=(4-\omega^2)^2+0.16\omega^2$ in $\omega^2$.', r'$dD/d(\omega^2)=-2(4-\omega^2)+0.16=0$.'],
    [r'$\omega^2=4-0.08=3.92$.', r'$\omega_{\rm res}=\sqrt{3.92}\approx1.980$ rad/s, just below $\omega_0=2$. With light damping the peak is close to the natural frequency.'],
    lambda: [v for v in solve(diff((4 - w**2)**2 + Rational(4, 10)**2*w**2, w), w) if v.is_positive][0], unit='rad/s', viz={'type': 'graph', 'f': '1/sqrt((4-x^2)^2+(0.4*x)^2)', 'range': [0, 4]})
addu(27, T6, 'Decay of a damped oscillation', r'For $x\'\'+0.2x\'+x=0$, by what factor does the amplitude shrink from one maximum to the next?', 'exp(-0.2*pi/sqrt(0.99))',
    [r'$x=Ae^{-0.1t}\cos(\omega_dt+\phi)$ with $\omega_d=\sqrt{1-0.01}$.', r'Successive maxima are one period $T_d=2\pi/\omega_d$ apart.', r'Ratio $=e^{-0.1T_d}$.'],
    [r'$\omega_d=\sqrt{0.99}$, $T_d=2\pi/\sqrt{0.99}$.', r'Ratio $=e^{-0.1\cdot2\pi/\sqrt{0.99}}\approx0.532$.'],
    lambda: (lambda r0: exp(re(r0)*2*pi/Abs(im(r0))))(solve(q**2 + Rational(2, 10)*q + 1, q)[0]), viz={'type': 'graph', 'f': 'exp(-0.1*x)*cos(sqrt(0.99)*x)', 'range': [0, 40]})
addu(28, T7, 'Coupled growth', r'Solve $x\'=3x+y$, $y\'=x+3y$ with $x(0)=1$, $y(0)=0$, and find $x(0.5)$.', '(e^2+e)/2',
    [r'The matrix $\begin{pmatrix}3&1\\1&3\end{pmatrix}$ has eigenvalues 4 and 2.', r'Eigenvectors $(1,1)$ and $(1,-1)$.', r'$(1,0)=\tfrac12(1,1)+\tfrac12(1,-1)$.'],
    [r'$\mathbf x=\tfrac12e^{4t}(1,1)+\tfrac12e^{2t}(1,-1)$, so $x=\tfrac12(e^{4t}+e^{2t})$.', r'$x(0.5)=\tfrac12(e^2+e)\approx5.054$.'],
    lambda: (exp(Matrix([[3, 1], [1, 3]])*Rational(1, 2))*Matrix([1, 0]))[0], fmt=None)
addu(29, T7, 'A stable node', r'Solve $x\'=-2x+y$, $y\'=x-2y$ with $x(0)=y(0)=1$, and find $y(1)$.', 'exp(-1)',
    [r'Eigenvalues of $\begin{pmatrix}-2&1\\1&-2\end{pmatrix}$: $-1$ and $-3$.', r'The starting point $(1,1)$ is an eigenvector.', r'So the solution stays on the line $x=y$ and decays like $e^{-t}$.'],
    [r'$(1,1)$ is an eigenvector with eigenvalue $-1$: $x=y=e^{-t}$.', r'$y(1)=e^{-1}\approx0.368$.'],
    lambda: (exp(Matrix([[-2, 1], [1, -2]]))*Matrix([1, 1]))[1], viz={'type': 'phase', 'A': [[-2, 1], [1, -2]], 'range': [-2, 2]})
addu(30, T7, 'Normal modes', r'Two equal masses joined by three equal springs obey $x\'\'=-2x+y$, $y\'\'=x-2y$. Find the higher normal-mode angular frequency.', 'sqrt(3)',
    [r'Try $x=a\cos\omega t$, $y=b\cos\omega t$.', r'$-\omega^2$ must be an eigenvalue of $\begin{pmatrix}-2&1\\1&-2\end{pmatrix}$.', r'Eigenvalues are $-1$ (in phase) and $-3$ (opposite phase).'],
    [r'$\omega^2=1$: masses move together. $\omega^2=3$: masses move in opposite directions.', r'Higher frequency $\omega=\sqrt3\approx1.732$ (in units of $\sqrt{k/m}$).'],
    lambda: sqrt(Max(*[-v for v in Matrix([[-2, 1], [1, -2]]).eigenvals()])))

if __name__ == '__main__':
    import sys; sys.exit(verify(P, '../src/data/mat256.json'))
