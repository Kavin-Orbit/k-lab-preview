from common import *
C = 'MAT281'
P = []
def add(id, topic, title, q, answer, hints, solution, check, viz=None, fmt=None, tol=None):
    d = dict(id=f'{C}-{id:02d}', course=C, topic=topic, title=title, q=q, answer=answer, hints=hints, solution=solution, check=check)
    if viz: d['viz'] = viz
    if fmt: d['format'] = fmt
    if tol: d['tol'] = tol
    P.append(d)

T1, T2, T3, T4, T5, T6, T7 = 'Partial derivatives', 'Gradient and directional derivatives', 'Chain rule, tangent planes, linear approximation', 'Extrema and Lagrange multipliers', 'Double integrals', 'Triple integrals and other coordinates', 'Vector fields'

add(1, T1, 'A first partial derivative', r'For $f(x,y)=x^3y^2+4xy-y^3$, find $f_x(1,2)$.', '20',
    [r'Treat $y$ as a constant and differentiate with respect to $x$ only.', r'$f_x = 3x^2y^2 + 4y$ (the $-y^3$ term has no $x$).', r'Substitute $x=1$, $y=2$.'],
    [r'Hold $y$ fixed: $$f_x = 3x^2y^2 + 4y.$$', r'At $(1,2)$: $f_x = 3(1)(4) + 8 = 20.$'],
    lambda: diff(x**3*y**2 + 4*x*y - y**3, x).subs({x: 1, y: 2}), viz={'type': 'surface', 'f': 'x^3*y^2+4*x*y-y^3', 'range': [-1.5, 1.5]})
add(2, T1, 'Product of exponential and sine', r'For $f(x,y)=e^{xy}\sin y$, find $f_y(1,0)$.', '1',
    [r'Use the product rule in $y$; $x$ is a constant.', r'$\partial_y e^{xy} = x e^{xy}$.', r'$f_y = x e^{xy}\sin y + e^{xy}\cos y$, then substitute.'],
    [r'$$f_y = x e^{xy}\sin y + e^{xy}\cos y.$$', r'At $(1,0)$: $f_y = 1\cdot 1\cdot 0 + 1\cdot 1 = 1.$'],
    lambda: diff(exp(x*y)*sin(y), y).subs({x: 1, y: 0}))
add(3, T1, 'Mixed partial derivative', r'For $f(x,y)=x^2y^3+\ln(xy)$ with $x,y>0$, find $f_{xy}(2,1)$. Check that $f_{yx}$ gives the same value.', '12',
    [r'Write $\ln(xy)=\ln x+\ln y$; each piece depends on one variable only.', r'$f_x = 2xy^3 + 1/x$.', r'Differentiate $f_x$ with respect to $y$: the $1/x$ term vanishes.'],
    [r'$f_x = 2xy^3 + \dfrac1x$, so $f_{xy} = 6xy^2$.', r'$f_y = 3x^2y^2 + \dfrac1y$, so $f_{yx} = 6xy^2$ as well (Clairaut’s theorem).', r'At $(2,1)$: $6\cdot2\cdot1 = 12.$'],
    lambda: diff(x**2*y**3 + log(x) + log(y), x, y).subs({x: 2, y: 1}))
add(4, T1, 'A second derivative', r'For $f(x,y)=\dfrac{x}{x^2+y^2}$, find $f_{xx}(1,0)$.', '2',
    [r'You may set $y=0$ before differentiating twice in $x$ — why is that allowed?', r'Along $y=0$, $f = 1/x$.', r'$\dfrac{d^2}{dx^2}\,x^{-1} = 2x^{-3}$.'],
    [r'Partial derivatives in $x$ never change $y$, so we can fix $y=0$ first: $f(x,0)=x^{-1}$.', r'$f_{xx}(x,0)=2x^{-3}$, so $f_{xx}(1,0)=2$.'],
    lambda: diff(x/(x**2 + y**2), x, 2).subs({x: 1, y: 0}))
add(5, T1, 'A harmonic function', r'Find the constant $k$ for which $u(x,y)=x^3+kxy^2$ satisfies Laplace’s equation $u_{xx}+u_{yy}=0$.', '-3',
    [r'Compute $u_{xx}$ and $u_{yy}$ separately.', r'$u_{xx}=6x$ and $u_{yy}=2kx$.', r'Their sum must vanish for every $x$.'],
    [r'$u_{xx}=6x$, $u_{yy}=2kx$.', r'$6x+2kx=0$ for all $x$ gives $k=-3$, so $u=x^3-3xy^2=\mathrm{Re}(x+iy)^3$.'],
    lambda: solve(diff(x**3 + s*x*y**2, x, 2) + diff(x**3 + s*x*y**2, y, 2), s)[0], viz={'type': 'surface', 'f': 'x^3-3*x*y^2', 'range': [-1.5, 1.5]})
add(6, T2, 'Gradient in three dimensions', r'Find $\nabla f(1,2,-1)$ for $f(x,y,z)=x^2y+yz^2$.', '4,2,-4',
    [r'$\nabla f = (f_x, f_y, f_z)$.', r'$f_x=2xy$, $f_y=x^2+z^2$, $f_z=2yz$.', r'Substitute the point into each component.'],
    [r'$$\nabla f = (2xy,\; x^2+z^2,\; 2yz).$$', r'At $(1,2,-1)$: $(4,\;2,\;-4)$.'],
    lambda: [diff(x**2*y + y*z**2, v).subs({x: 1, y: 2, z: -1}) for v in (x, y, z)], fmt='three numbers separated by commas')
add(7, T2, 'Directional derivative', r'Find the rate of change of $f(x,y)=x^2+3xy$ at $(1,2)$ in the direction of the vector $(3,4)$.', '7.2',
    [r'The direction must be a unit vector.', r'$\hat u=(3,4)/5$ and $\nabla f=(2x+3y,\;3x)$.', r'$D_{\hat u}f=\nabla f\cdot\hat u$.'],
    [r'$\nabla f(1,2)=(8,3)$, $\hat u=(0.6,0.8)$.', r'$D_{\hat u}f = 8(0.6)+3(0.8)=7.2.$'],
    lambda: (diff(x**2 + 3*x*y, x)*Rational(3, 5) + diff(x**2 + 3*x*y, y)*Rational(4, 5)).subs({x: 1, y: 2}), viz={'type': 'contour', 'f': 'x^2+3*x*y', 'range': [-3, 3], 'point': [1, 2], 'dir': [0.6, 0.8]})
add(8, T2, 'Steepest ascent', r'What is the maximum rate of increase of $f(x,y)=xe^{y}+y$ at $(2,0)$?', 'sqrt(10)',
    [r'The maximum rate of increase is the length of the gradient.', r'$\nabla f=(e^y,\;xe^y+1)$.', r'At $(2,0)$ the gradient is $(1,3)$.'],
    [r'$\nabla f(2,0)=(1,3)$.', r'Maximum rate $=|\nabla f|=\sqrt{1+9}=\sqrt{10}\approx3.162$, in the direction of $(1,3)$.'],
    lambda: sqrt(diff(x*exp(y) + y, x)**2 + diff(x*exp(y) + y, y)**2).subs({x: 2, y: 0}))
add(9, T2, 'Fastest cooling', r'The temperature on a plate is $T(x,y)=100-x^2-2y^2$ (°C, with $x,y$ in metres). At $(1,1)$, how fast does the temperature fall if you move in the direction in which it falls fastest? Answer in °C per metre.', '2*sqrt(5)',
    [r'Temperature falls fastest in the direction $-\nabla T$.', r'$\nabla T=(-2x,-4y)=(-2,-4)$ at $(1,1)$.', r'The rate is $|\nabla T|$.'],
    [r'$\nabla T(1,1)=(-2,-4)$; the fastest fall is along $(2,4)$, i.e. $(1,2)/\sqrt5$.', r'Rate $=|\nabla T|=\sqrt{4+16}=2\sqrt5\approx4.47$ °C/m.'],
    lambda: sqrt(diff(100 - x**2 - 2*y**2, x)**2 + diff(100 - x**2 - 2*y**2, y)**2).subs({x: 1, y: 1}), viz={'type': 'contour', 'f': '100-x^2-2*y^2', 'range': [-3, 3], 'point': [1, 1]})
add(10, T2, 'Slope of a level curve', r'The level curve of $f(x,y)=x^2-y^2$ passes through $(2,1)$. Find its slope $dy/dx$ there.', '2',
    [r'Along a level curve $f$ is constant, so $df=f_x\,dx+f_y\,dy=0$.', r'$dy/dx=-f_x/f_y$.', r'$f_x=2x$, $f_y=-2y$.'],
    [r'$\dfrac{dy}{dx}=-\dfrac{f_x}{f_y}=-\dfrac{2x}{-2y}=\dfrac{x}{y}$.', r'At $(2,1)$: slope $=2$. (The gradient $(4,-2)$ is perpendicular to the curve.)'],
    lambda: (-diff(x**2 - y**2, x)/diff(x**2 - y**2, y)).subs({x: 2, y: 1}), viz={'type': 'contour', 'f': 'x^2-y^2', 'range': [-3, 3], 'point': [2, 1]})
add(11, T3, 'Chain rule along a path', r'Let $z=x^2y$ with $x=\cos t$, $y=\sin t$. Find $dz/dt$ at $t=\pi/4$.', '-sqrt(2)/4',
    [r'$\dfrac{dz}{dt}=z_x\dfrac{dx}{dt}+z_y\dfrac{dy}{dt}$.', r'$z_x=2xy$, $z_y=x^2$, $\dot x=-\sin t$, $\dot y=\cos t$.', r'At $t=\pi/4$, $x=y=1/\sqrt2$.'],
    [r'$\dfrac{dz}{dt}=2xy(-\sin t)+x^2\cos t$.', r'With $x=y=\sin t=\cos t=1/\sqrt2$: $-2\cdot\tfrac12\cdot\tfrac1{\sqrt2}+\tfrac12\cdot\tfrac1{\sqrt2}=-\tfrac1{2\sqrt2}=-\tfrac{\sqrt2}{4}\approx-0.354.$'],
    lambda: diff(cos(t)**2*sin(t), t).subs(t, pi/4))
add(12, T3, 'Tangent plane', r'Find the tangent plane to $z=x^2+y^2$ at $(1,2,5)$, and use it to estimate $z$ at $(1.1,\,1.9)$.', '4.8',
    [r'Tangent plane: $z=z_0+f_x(x-x_0)+f_y(y-y_0)$.', r'$f_x=2x=2$, $f_y=2y=4$ at $(1,2)$.', r'Put $x-1=0.1$ and $y-2=-0.1$.'],
    [r'Plane: $z=5+2(x-1)+4(y-2)$.', r'At $(1.1,1.9)$: $z\approx5+0.2-0.4=4.8$ (the exact value is $4.82$).'],
    lambda: (5 + 2*(x - 1) + 4*(y - 2)).subs({x: Rational(11, 10), y: Rational(19, 10)}) if diff(x**2 + y**2, x).subs(x, 1) == 2 and diff(x**2 + y**2, y).subs(y, 2) == 4 else None, viz={'type': 'surface', 'f': 'x^2+y^2', 'range': [-2.5, 2.5]})
add(13, T3, 'Linear approximation', r'Use a linear approximation of $f(x,y)=\sqrt{x^2+y^2}$ at $(3,4)$ to estimate $f(3.02,\,3.97)$.', '4.988',
    [r'$f(3,4)=5$.', r'$f_x=x/f=3/5$, $f_y=y/f=4/5$ at $(3,4)$.', r'$L=5+\tfrac35(0.02)+\tfrac45(-0.03)$.'],
    [r'$L(x,y)=5+\tfrac35(x-3)+\tfrac45(y-4)$.', r'$L(3.02,3.97)=5+0.012-0.024=4.988$ (exact: $4.98810\ldots$).'],
    lambda: (sqrt(x**2 + y**2) + diff(sqrt(x**2 + y**2), x)*Rational(2, 100) + diff(sqrt(x**2 + y**2), y)*Rational(-3, 100)).subs({x: 3, y: 4}))
add(14, T3, 'Implicit differentiation', r'The surface $x^2+y^2+z^2=9$ defines $z$ as a function of $x,y$ near $(1,2,2)$. Find $\partial z/\partial x$ there.', '-1/2',
    [r'Differentiate both sides with respect to $x$, treating $z$ as $z(x,y)$.', r'$2x+2z\,z_x=0$.', r'$z_x=-x/z$.'],
    [r'$2x+2z\,\dfrac{\partial z}{\partial x}=0\Rightarrow\dfrac{\partial z}{\partial x}=-\dfrac{x}{z}$.', r'At $(1,2,2)$: $-\tfrac12$.'],
    lambda: (-diff(x**2 + y**2 + z**2, x)/diff(x**2 + y**2 + z**2, z)).subs({x: 1, y: 2, z: 2}))
add(15, T4, 'Minimum of a quadratic', r'Find the minimum value of $f(x,y)=x^2+xy+y^2-3x$.', '-3',
    [r'Set $f_x=0$ and $f_y=0$.', r'$2x+y-3=0$ and $x+2y=0$.', r'The critical point is $(2,-1)$; check $D>0$, $f_{xx}>0$.'],
    [r'Solving $2x+y=3$, $x+2y=0$ gives $(2,-1)$.', r'$D=f_{xx}f_{yy}-f_{xy}^2=4-1=3>0$ and $f_{xx}=2>0$: a minimum.', r'$f(2,-1)=4-2+1-6=-3$.'],
    lambda: (lambda c: (x**2 + x*y + y**2 - 3*x).subs(c))(solve([diff(x**2 + x*y + y**2 - 3*x, v) for v in (x, y)], [x, y])), viz={'type': 'surface', 'f': 'x^2+x*y+y^2-3*x', 'range': [-1, 4]})
add(16, T4, 'Classify the critical points', r'$f(x,y)=x^3-3x+y^2$ has two critical points. Find the value of $f$ at the local minimum.', '-2',
    [r'$f_x=3x^2-3$, $f_y=2y$.', r'Critical points: $(1,0)$ and $(-1,0)$.', r'Use $D=f_{xx}f_{yy}-f_{xy}^2=6x\cdot2$.'],
    [r'At $(1,0)$: $D=12>0$, $f_{xx}=6>0$: local minimum, $f=1-3=-2$.', r'At $(-1,0)$: $D=-12<0$: saddle point.'],
    lambda: (x**3 - 3*x + y**2).subs({x: 1, y: 0}) if (diff(x**3 - 3*x, x, 2).subs(x, 1) > 0) else None, viz={'type': 'surface', 'f': 'x^3-3*x+y^2', 'range': [-2, 2]})
add(17, T4, 'A function with three critical points', r'$f(x,y)=x^4+y^4-4xy+1$. Find its minimum value.', '-1',
    [r'$f_x=4x^3-4y=0$ and $f_y=4y^3-4x=0$.', r'So $y=x^3$ and $x=y^3=x^9$: $x\in\{0,1,-1\}$.', r'Evaluate $f$ at $(1,1)$ and $(-1,-1)$; $(0,0)$ is a saddle.'],
    [r'Critical points $(0,0)$, $(1,1)$, $(-1,-1)$.', r'At $(0,0)$: $D=0\cdot0-16<0$, a saddle. At $(\pm1,\pm1)$: $D=144-16>0$, $f_{xx}=12>0$: minima.', r'$f(1,1)=1+1-4+1=-1$.'],
    lambda: Min(*[(x**4 + y**4 - 4*x*y + 1).subs(c) for c in solve([4*x**3 - 4*y, 4*y**3 - 4*x], [x, y], dict=True) if c[x].is_real]), viz={'type': 'surface', 'f': 'x^4+y^4-4*x*y+1', 'range': [-1.6, 1.6]})
add(18, T4, 'Lagrange multiplier: fencing', r'Maximise $f(x,y)=xy$ subject to $x+2y=10$.', '25/2',
    [r'Lagrange: $\nabla f=\lambda\nabla g$ with $g=x+2y$.', r'$y=\lambda$ and $x=2\lambda$.', r'Substitute into the constraint: $4\lambda=10$.'],
    [r'$y=\lambda$, $x=2\lambda$; $2\lambda+2\lambda=10\Rightarrow\lambda=2.5$.', r'$(x,y)=(5,2.5)$ and $f=12.5$.'],
    lambda: (lambda sol: (x*y).subs(sol))(solve([y - s, x - 2*s, x + 2*y - 10], [x, y, s], dict=True)[0]))
add(19, T4, 'Distance to a plane', r'Use Lagrange multipliers to find the shortest distance from the origin to the plane $x+2y+2z=9$.', '3',
    [r'Minimise $d^2=x^2+y^2+z^2$ (easier than $d$).', r'$(2x,2y,2z)=\lambda(1,2,2)$, so the point is a multiple of $(1,2,2)$.', r'Put $(x,y,z)=c(1,2,2)$ into the constraint: $9c=9$.'],
    [r'The closest point is $(1,2,2)$.', r'Distance $=\sqrt{1+4+4}=3$ (agrees with $|d|/|\mathbf n|=9/3$).'],
    lambda: (lambda sol: sqrt(sol[x]**2 + sol[y]**2 + sol[z]**2))(solve([2*x - s, 2*y - 2*s, 2*z - 2*s, x + 2*y + 2*z - 9], [x, y, z, s], dict=True)[0]))
add(20, T4, 'Maximum on a sphere', r'Find the maximum of $f=x+y+z$ on the sphere $x^2+y^2+z^2=12$.', '6',
    [r'$\nabla f=(1,1,1)=\lambda(2x,2y,2z)$.', r'So $x=y=z$.', r'$3x^2=12$ gives $x=\pm2$.'],
    [r'$x=y=z=\pm2$.', r'Maximum $f=6$ at $(2,2,2)$; minimum $-6$.'],
    lambda: Max(*[(x + y + z).subs(sl) for sl in solve([1 - 2*s*x, 1 - 2*s*y, 1 - 2*s*z, x**2 + y**2 + z**2 - 12], [x, y, z, s], dict=True)]))
add(21, T5, 'Rectangle', r'Evaluate $\displaystyle\int_0^1\!\!\int_0^2 (x+y^2)\,dy\,dx$.', '11/3',
    [r'Do the inner integral in $y$ first, with $x$ constant.', r'$\int_0^2(x+y^2)\,dy=2x+8/3$.', r'Now integrate $2x+8/3$ from 0 to 1.'],
    [r'Inner: $\left[xy+\tfrac{y^3}{3}\right]_0^2=2x+\tfrac83$.', r'Outer: $\left[x^2+\tfrac83x\right]_0^1=1+\tfrac83=\tfrac{11}{3}$.'],
    lambda: integrate(x + y**2, (y, 0, 2), (x, 0, 1)))
add(22, T5, 'Triangular region', r'Evaluate $\displaystyle\iint_R xy\,dA$ where $R$ is the triangle $0\le y\le x\le1$.', '1/8',
    [r'Sketch $R$: bounded by $y=0$, $y=x$ and $x=1$.', r'Use $\int_0^1\int_0^x xy\,dy\,dx$.', r'Inner integral: $x\cdot x^2/2$.'],
    [r'$\displaystyle\int_0^1\int_0^x xy\,dy\,dx=\int_0^1\frac{x^3}{2}\,dx=\frac18$.'],
    lambda: integrate(x*y, (y, 0, x), (x, 0, 1)))
add(23, T5, 'Reverse the order', r'Evaluate $\displaystyle\int_0^1\!\!\int_y^1 e^{x^2}\,dx\,dy$. (The inner integral cannot be done directly.)', '(e-1)/2',
    [r'Describe the region: $0\le y\le x\le1$.', r'Integrate in $y$ first: $\int_0^1\int_0^x e^{x^2}\,dy\,dx$.', r'Inner gives $x e^{x^2}$; substitute $u=x^2$.'],
    [r'Same region, reversed: $\displaystyle\int_0^1\int_0^x e^{x^2}\,dy\,dx=\int_0^1 xe^{x^2}\,dx$.', r'$=\tfrac12\left[e^{x^2}\right]_0^1=\tfrac{e-1}{2}\approx0.859$.'],
    lambda: integrate(exp(x**2), (y, 0, x), (x, 0, 1)))
add(24, T5, 'Polar coordinates', r'Evaluate $\displaystyle\iint_D (x^2+y^2)\,dA$ over the disc $x^2+y^2\le4$.', '8*pi',
    [r'Use polar coordinates; remember $dA=r\,dr\,d\theta$.', r'The integrand is $r^2$, so you integrate $r^3$.', r'$\int_0^{2\pi}\int_0^2 r^3\,dr\,d\theta$.'],
    [r'$\displaystyle\int_0^{2\pi}\int_0^2 r^2\cdot r\,dr\,d\theta=2\pi\cdot\frac{2^4}{4}=8\pi\approx25.13$.'],
    lambda: integrate(r**3, (r, 0, 2), (th, 0, 2*pi)))
add(25, T5, 'Area between curves', r'Use a double integral to find the area between $y=x^2$ and $y=x$.', '1/6',
    [r'The curves meet at $x=0$ and $x=1$.', r'Area $=\int_0^1\int_{x^2}^{x}dy\,dx$.', r'Inner integral: $x-x^2$.'],
    [r'$\displaystyle\int_0^1\!(x-x^2)\,dx=\tfrac12-\tfrac13=\tfrac16$.'],
    lambda: integrate(1, (y, x**2, x), (x, 0, 1)))
add(26, T7, 'Work by a conservative force', r'Find $\displaystyle\int_C\mathbf F\cdot d\mathbf r$ for $\mathbf F=(2xy+z,\;x^2,\;x)$ along any path $C$ from $(0,0,0)$ to $(1,2,3)$.', '5',
    [r'Check $\nabla\times\mathbf F=\mathbf0$; then $\mathbf F=\nabla\varphi$.', r'Try $\varphi=x^2y+xz$.', r'The integral equals $\varphi(\text{end})-\varphi(\text{start})$.'],
    [r'$\varphi=x^2y+xz$ satisfies $\nabla\varphi=(2xy+z,\,x^2,\,x)$.', r'$\varphi(1,2,3)-\varphi(0,0,0)=2+3=5$, for every path.'],
    lambda: integrate(((2*x*y + z)*1 + x**2*2 + x*3).subs({x: t, y: 2*t, z: 3*t}), (t, 0, 1)))
add(27, T6, 'Volume under a paraboloid', r'Find the volume of the solid under $z=4-x^2-y^2$ and above the plane $z=0$.', '8*pi',
    [r'The base is the disc where $4-x^2-y^2\ge0$: radius 2.', r'Use polar coordinates: height $4-r^2$.', r'$\int_0^{2\pi}\int_0^2(4-r^2)\,r\,dr\,d\theta$.'],
    [r'$\displaystyle\int_0^{2\pi}\int_0^2(4r-r^3)\,dr\,d\theta=2\pi(8-4)=8\pi\approx25.13$.'],
    lambda: integrate(4 - x**2 - y**2, (y, -sqrt(4 - x**2), sqrt(4 - x**2)), (x, -2, 2)), viz={'type': 'surface', 'f': '(4-x^2-y^2+abs(4-x^2-y^2))/2', 'range': [-2.5, 2.5]})
add(28, T6, 'Mass of a ball (spherical coordinates)', r'A ball of radius 1 has density equal to the distance from its centre, $\rho=r$. Find its mass.', 'pi',
    [r'In spherical coordinates $dV=r^2\sin\phi\,dr\,d\phi\,d\theta$.', r'Mass $=\int_0^{2\pi}\int_0^{\pi}\int_0^1 r\cdot r^2\sin\phi\,dr\,d\phi\,d\theta$.', r'The angular part gives $4\pi$.'],
    [r'$\displaystyle M=\int_0^{2\pi}\!d\theta\int_0^{\pi}\!\sin\phi\,d\phi\int_0^1\! r^3\,dr=2\pi\cdot2\cdot\tfrac14=\pi$.'],
    lambda: integrate(r**3*sin(ph), (r, 0, 1), (ph, 0, pi), (th, 0, 2*pi)))
add(29, T7, 'Divergence', r'Find $\nabla\cdot\mathbf F$ at $(1,1,1)$ for $\mathbf F=(x^2y,\;yz,\;xz^2)$.', '5',
    [r'$\nabla\cdot\mathbf F=\partial_xF_1+\partial_yF_2+\partial_zF_3$.', r'$2xy+z+2xz$.', r'Substitute $(1,1,1)$.'],
    [r'$\nabla\cdot\mathbf F=2xy+z+2xz$.', r'At $(1,1,1)$: $2+1+2=5$. Positive divergence: a net outflow (a source) there.'],
    lambda: (diff(x**2*y, x) + diff(y*z, y) + diff(x*z**2, z)).subs({x: 1, y: 1, z: 1}))
add(30, T7, 'Green’s theorem', r'Evaluate $\displaystyle\oint_C (x^2-y)\,dx+(x+y^2)\,dy$ anticlockwise around the circle $x^2+y^2=4$.', '8*pi',
    [r'Green: $\oint P\,dx+Q\,dy=\iint(Q_x-P_y)\,dA$.', r'$Q_x-P_y=1-(-1)=2$.', r'Multiply by the area of the disc.'],
    [r'$Q_x-P_y=2$, constant.', r'$\oint=2\times\pi\cdot2^2=8\pi\approx25.13$.'],
    lambda: integrate(((2*cos(t))**2 - 2*sin(t))*(-2*sin(t)) + (2*cos(t) + (2*sin(t))**2)*(2*cos(t)), (t, 0, 2*pi)), viz={'type': 'field', 'P': 'x^2-y', 'Q': 'x+y^2', 'range': [-3, 3], 'circle': 2})

if __name__ == '__main__':
    import sys; sys.exit(verify(P, '../src/data/mat281.json'))
