from common import *
C = 'MAT248'
P = []
q = Symbol('q')
def add(id, topic, title, qs, answer, hints, solution, check, viz=None, fmt=None, tol=None):
    d = dict(id=f'{C}-{id:02d}', course=C, topic=topic, title=title, q=qs, answer=answer, hints=hints, solution=solution, check=check)
    if viz: d['viz'] = viz
    if fmt: d['format'] = fmt
    if tol: d['tol'] = tol
    P.append(d)
M = Matrix
T1, T2, T3, T4, T5, T6, T7 = 'Matrices and vectors', 'Determinants', 'Inverses and linear systems', 'Eigenvalues and eigenvectors', 'Linear maps', 'Rank and subspaces', 'Orthogonality'
F4 = 'four numbers a₁₁, a₁₂, a₂₁, a₂₂ separated by commas'

add(1, T1, 'Matrix product', r'Compute $AB$ for $A=\begin{pmatrix}1&2\\3&4\end{pmatrix}$, $B=\begin{pmatrix}0&1\\5&-2\end{pmatrix}$.', '10,-3,20,-5',
    [r'Entry $(i,j)$ of $AB$ is row $i$ of $A$ dotted with column $j$ of $B$.', r'$(AB)_{11}=1\cdot0+2\cdot5$.', r'Repeat for the other three entries.'],
    [r'$AB=\begin{pmatrix}1\cdot0+2\cdot5&1\cdot1+2(-2)\\3\cdot0+4\cdot5&3\cdot1+4(-2)\end{pmatrix}=\begin{pmatrix}10&-3\\20&-5\end{pmatrix}$.'],
    lambda: list(M([[1, 2], [3, 4]])*M([[0, 1], [5, -2]])), fmt=F4)
add(2, T1, 'Trace of a square', r'For $A=\begin{pmatrix}1&2\\3&4\end{pmatrix}$, find $\operatorname{tr}(A^2)$.', '29',
    [r'Compute $A^2=AA$ first.', r'$A^2=\begin{pmatrix}7&10\\15&22\end{pmatrix}$.', r'The trace is the sum of the diagonal.'],
    [r'$A^2=\begin{pmatrix}7&10\\15&22\end{pmatrix}$, so $\operatorname{tr}(A^2)=29$.', r'Check: $\operatorname{tr}(A^2)=\lambda_1^2+\lambda_2^2=(\operatorname{tr}A)^2-2\det A=25+4=29$.'],
    lambda: (M([[1, 2], [3, 4]])**2).trace())
add(3, T1, 'Cross product', r'Find $\mathbf u\times\mathbf v$ for $\mathbf u=(1,2,3)$ and $\mathbf v=(4,-1,2)$.', '7,10,-9',
    [r'$\mathbf u\times\mathbf v=(u_2v_3-u_3v_2,\;u_3v_1-u_1v_3,\;u_1v_2-u_2v_1)$.', r'First component: $2\cdot2-3\cdot(-1)$.', r'Check: the answer must be perpendicular to both $\mathbf u$ and $\mathbf v$.'],
    [r'$\mathbf u\times\mathbf v=(4+3,\;12-2,\;-1-8)=(7,10,-9)$.', r'Check: $(7,10,-9)\cdot(1,2,3)=0$ and $\cdot(4,-1,2)=0$.'],
    lambda: list(M([1, 2, 3]).cross(M([4, -1, 2]))), fmt='three numbers separated by commas')
add(4, T1, 'Powers of a shear', r'Find the top-right entry of $A^5$ for $A=\begin{pmatrix}1&1\\0&1\end{pmatrix}$.', '5',
    [r'Compute $A^2$ and $A^3$ and look for a pattern.', r'$A^2=\begin{pmatrix}1&2\\0&1\end{pmatrix}$.', r'$A^n=\begin{pmatrix}1&n\\0&1\end{pmatrix}$ (prove by induction).'],
    [r'$A^n=\begin{pmatrix}1&n\\0&1\end{pmatrix}$, since $A^{n}A=\begin{pmatrix}1&n+1\\0&1\end{pmatrix}$.', r'Top-right entry of $A^5$: 5. Geometrically, five shears add up.'],
    lambda: (M([[1, 1], [0, 1]])**5)[0, 1], viz={'type': 'matrix', 'M': [[1, 1], [0, 1]]})
add(5, T2, 'A 3×3 determinant', r'Compute $\det\begin{pmatrix}2&-1&3\\0&4&1\\1&2&-2\end{pmatrix}$.', '-33',
    [r'Expand along the first row (or the first column, which has a zero).', r'$2\begin{vmatrix}4&1\\2&-2\end{vmatrix}-(-1)\begin{vmatrix}0&1\\1&-2\end{vmatrix}+3\begin{vmatrix}0&4\\1&2\end{vmatrix}$.', r'The minors are $-10$, $-1$, $-4$.'],
    [r'$\det=2(-10)+1(-1)+3(-4)=-20-1-12=-33$.'],
    lambda: M([[2, -1, 3], [0, 4, 1], [1, 2, -2]]).det())
add(6, T2, 'Triangular matrix', r'Find the determinant of the upper-triangular matrix with diagonal entries $2,3,-1,5$ (the entries above the diagonal are arbitrary).', '-30',
    [r'Expand repeatedly along the first column.', r'Only the diagonal survives.', r'Multiply the diagonal entries.'],
    [r'For a triangular matrix $\det=\prod a_{ii}=2\cdot3\cdot(-1)\cdot5=-30$, whatever lies above the diagonal.'],
    lambda: M([[2, 7, -4, 1], [0, 3, 9, 2], [0, 0, -1, 8], [0, 0, 0, 5]]).det())
add(7, T2, 'Area of a parallelogram', r'Find the area of the parallelogram spanned by $(3,1)$ and $(1,2)$.', '5',
    [r'Area $=|\det|$ of the matrix with these vectors as columns.', r'$\det\begin{pmatrix}3&1\\1&2\end{pmatrix}$.', r'$6-1$.'],
    [r'Area $=\left|\det\begin{pmatrix}3&1\\1&2\end{pmatrix}\right|=|6-1|=5$.'],
    lambda: Abs(M([[3, 1], [1, 2]]).det()), viz={'type': 'matrix', 'M': [[3, 1], [1, 2]]})
add(8, T2, 'Volume of a parallelepiped', r'Find the volume of the parallelepiped spanned by $(1,0,2)$, $(0,3,1)$ and $(2,1,0)$.', '13',
    [r'Volume $=|\det|$ of the $3\times3$ matrix of the vectors.', r'Expand along the first row: $1(0-1)-0+2(0-6)$.', r'Take the absolute value.'],
    [r'$\det=1(0\cdot0-1\cdot1)+2(0\cdot1-3\cdot2)=-1-12=-13$.', r'Volume $=13$ (the negative sign means the vectors form a left-handed set).'],
    lambda: Abs(M([[1, 0, 2], [0, 3, 1], [2, 1, 0]]).det()))
add(9, T2, 'Scaling a determinant', r'$A$ is a $3\times3$ matrix with $\det A=5$. Find $\det(2A)$.', '40',
    [r'Multiplying a matrix by 2 multiplies every row by 2.', r'Each row scaling multiplies the determinant by 2.', r'Three rows: $2^3$.'],
    [r'$\det(2A)=2^3\det A=8\cdot5=40$.'],
    lambda: (2*M([[1, 2, 0], [0, 5, 3], [0, 0, 1]])).det() if M([[1, 2, 0], [0, 5, 3], [0, 0, 1]]).det() == 5 else None)
add(10, T3, '2×2 inverse', r'Find $A^{-1}$ for $A=\begin{pmatrix}2&1\\5&3\end{pmatrix}$.', '3,-1,-5,2',
    [r'For $\begin{pmatrix}a&b\\c&d\end{pmatrix}$, $A^{-1}=\dfrac{1}{ad-bc}\begin{pmatrix}d&-b\\-c&a\end{pmatrix}$.', r'$\det A=6-5=1$.', r'Swap the diagonal, negate the off-diagonal.'],
    [r'$\det A=1$, so $A^{-1}=\begin{pmatrix}3&-1\\-5&2\end{pmatrix}$.', r'Check: $AA^{-1}=I$.'],
    lambda: list(M([[2, 1], [5, 3]]).inv()), fmt=F4, viz={'type': 'matrix', 'M': [[2, 1], [5, 3]]})
add(11, T3, 'Three equations', r'Solve $x+2y+z=1$, $2x-y+3z=9$, $3x+y-z=0$. Give $x,y,z$.', '1,-1,2',
    [r'Use elimination: subtract multiples of the first equation from the others.', r'Eliminate $x$ to get two equations in $y,z$.', r'Back-substitute.'],
    [r'$R_2-2R_1$: $-5y+z=7$. $R_3-3R_1$: $-5y-4z=-3$.', r'Subtract: $5z=10\Rightarrow z=2$, then $y=-1$, then $x=1$.', r'Check in all three equations.'],
    lambda: list(M([[1, 2, 1], [2, -1, 3], [3, 1, -1]]).LUsolve(M([1, 9, 0]))), fmt='three numbers separated by commas')
add(12, T3, 'Cramer’s rule', r'Use Cramer’s rule to find $y$ in $2x+3y=7$, $x-4y=-2$.', '1',
    [r'$y=\det A_y/\det A$, where $A_y$ has the right-hand side in the $y$ column.', r'$\det A=2(-4)-3\cdot1=-11$.', r'$\det A_y=2(-2)-7\cdot1=-11$.'],
    [r'$y=\dfrac{-11}{-11}=1$ (and then $x=2$).'],
    lambda: M([[2, 7], [1, -2]]).det()/M([[2, 3], [1, -4]]).det())
add(13, T3, 'When a system fails', r'For which value of $k$ does the system $x+ky=1$, $kx+4y=2$ have no solution at all?', '-2',
    [r'No unique solution when $\det=4-k^2=0$, so $k=\pm2$.', r'Check each: is the system inconsistent or does it have infinitely many solutions?', r'$k=2$: the second equation is twice the first.'],
    [r'$k=2$: $2x+4y=2$ is twice $x+2y=1$, so infinitely many solutions.', r'$k=-2$: $x-2y=1$ and $-2x+4y=2$, i.e. $x-2y=-1$: contradictory, so no solution.'],
    lambda: [kk for kk in solve(4 - s**2, s) if M([[1, kk, 1], [kk, 4, 2]]).rank() > M([[1, kk], [kk, 4]]).rank()][0])
add(14, T3, 'One entry of an inverse', r'For $A=\begin{pmatrix}1&2&0\\0&1&3\\0&0&1\end{pmatrix}$, find the top-right entry of $A^{-1}$.', '6',
    [r'Solve $A\mathbf x=\mathbf e_3$ by back-substitution; $\mathbf x$ is the third column of $A^{-1}$.', r'From the bottom: $x_3=1$, then $x_2+3=0$.', r'Then $x_1+2x_2=0$.'],
    [r'$x_3=1$, $x_2=-3$, $x_1=6$.', r'So $A^{-1}=\begin{pmatrix}1&-2&6\\0&1&-3\\0&0&1\end{pmatrix}$, top-right entry 6.'],
    lambda: M([[1, 2, 0], [0, 1, 3], [0, 0, 1]]).inv()[0, 2])
add(15, T4, 'Eigenvalues', r'Find the eigenvalues of $A=\begin{pmatrix}4&1\\2&3\end{pmatrix}$, in increasing order.', '2,5',
    [r'Solve $\det(A-\lambda I)=0$.', r'$(4-\lambda)(3-\lambda)-2=\lambda^2-7\lambda+10$.', r'Factorise.'],
    [r'$\lambda^2-7\lambda+10=(\lambda-2)(\lambda-5)=0$.', r'Eigenvalues 2 and 5. Check: sum $=7=\operatorname{tr}A$, product $=10=\det A$.'],
    lambda: sorted(M([[4, 1], [2, 3]]).eigenvals().keys()), fmt='two numbers separated by commas', viz={'type': 'matrix', 'M': [[4, 1], [2, 3]]})
add(16, T4, 'An eigenvector', r'For $A=\begin{pmatrix}4&1\\2&3\end{pmatrix}$, an eigenvector for $\lambda=2$ is $(1,m)$. Find $m$.', '-2',
    [r'Solve $(A-2I)\mathbf v=\mathbf0$.', r'$A-2I=\begin{pmatrix}2&1\\2&1\end{pmatrix}$.', r'$2\cdot1+m=0$.'],
    [r'$(A-2I)(1,m)^T=(2+m,\,2+m)=\mathbf0\Rightarrow m=-2$.', r'Check: $A(1,-2)^T=(2,-4)^T=2(1,-2)^T$.'],
    lambda: (lambda v: v[1]/v[0])((M([[4, 1], [2, 3]]) - 2*eye(2)).nullspace()[0]), viz={'type': 'matrix', 'M': [[4, 1], [2, 3]]})
add(17, T4, 'Symmetric 3×3', r'Find the largest eigenvalue of $\begin{pmatrix}2&1&0\\1&2&1\\0&1&2\end{pmatrix}$.', '2+sqrt(2)',
    [r'Write $A=2I+B$ with $B=\begin{pmatrix}0&1&0\\1&0&1\\0&1&0\end{pmatrix}$.', r'Eigenvalues of $B$: solve $-\mu^3+2\mu=0$.', r'$\mu=0,\pm\sqrt2$, and $\lambda=2+\mu$.'],
    [r'$\det(B-\mu I)=-\mu^3+2\mu$, so $\mu\in\{0,\pm\sqrt2\}$.', r'Eigenvalues of $A$: $2-\sqrt2,\;2,\;2+\sqrt2$. Largest: $2+\sqrt2\approx3.414$.'],
    lambda: Max(*M([[2, 1, 0], [1, 2, 1], [0, 1, 2]]).eigenvals().keys()))
add(18, T4, 'Powers by diagonalisation', r'For $A=\begin{pmatrix}1&1\\0&2\end{pmatrix}$, find the top-right entry of $A^{10}$.', '1023',
    [r'Eigenvalues 1 and 2, eigenvectors $(1,0)$ and $(1,1)$.', r'$A=PDP^{-1}$ so $A^n=PD^nP^{-1}$.', r'You should get $A^n=\begin{pmatrix}1&2^n-1\\0&2^n\end{pmatrix}$.'],
    [r'$P=\begin{pmatrix}1&1\\0&1\end{pmatrix}$, $D=\operatorname{diag}(1,2)$.', r'$A^n=PD^nP^{-1}=\begin{pmatrix}1&2^n-1\\0&2^n\end{pmatrix}$, so the entry is $2^{10}-1=1023$.'],
    lambda: (M([[1, 1], [0, 2]])**10)[0, 1])
add(19, T4, 'Complex eigenvalues', r'$A=\begin{pmatrix}3&-2\\2&3\end{pmatrix}$ has complex eigenvalues. Find their modulus $|\lambda|$.', 'sqrt(13)',
    [r'$\lambda^2-6\lambda+13=0$.', r'$\lambda=3\pm2i$.', r'$|\lambda|=\sqrt{3^2+2^2}$ (also $=\sqrt{\det A}$).'],
    [r'$\lambda=3\pm2i$ and $|\lambda|=\sqrt{13}\approx3.606$.', r'Geometrically, $A$ rotates by $\arctan(2/3)$ and scales by $\sqrt{13}$.'],
    lambda: Abs(list(M([[3, -2], [2, 3]]).eigenvals().keys())[0]), viz={'type': 'matrix', 'M': [[3, -2], [2, 3]]})
add(20, T4, 'Long-run behaviour of a Markov chain', r'Each year 10% of city dwellers move to the suburbs and 20% of suburb dwellers move to the city. In the long run, what fraction of people live in the city?', '2/3',
    [r'Transition matrix (columns sum to 1): $P=\begin{pmatrix}0.9&0.2\\0.1&0.8\end{pmatrix}$.', r'The steady state satisfies $P\mathbf v=\mathbf v$: an eigenvector for $\lambda=1$.', r'$0.1v_1=0.2v_2$ with $v_1+v_2=1$.'],
    [r'$-0.1v_1+0.2v_2=0\Rightarrow v_1=2v_2$.', r'With $v_1+v_2=1$: $v_1=\tfrac23$ in the city, $\tfrac13$ in the suburbs.'],
    lambda: (lambda v: v[0]/(v[0] + v[1]))((M([[Rational(9, 10), Rational(2, 10)], [Rational(1, 10), Rational(8, 10)]]) - eye(2)).nullspace()[0]))
add(21, T5, 'Rotation', r'Rotate the vector $(2,0)$ anticlockwise by $30^\circ$. Give its new coordinates.', 'sqrt(3),1',
    [r'$R_\theta=\begin{pmatrix}\cos\theta&-\sin\theta\\\sin\theta&\cos\theta\end{pmatrix}$.', r'$\cos30^\circ=\sqrt3/2$, $\sin30^\circ=1/2$.', r'Multiply $R$ by $(2,0)^T$.'],
    [r'$R(2,0)^T=(2\cos30^\circ,\;2\sin30^\circ)=(\sqrt3,\;1)$.'],
    lambda: list(M([[cos(pi/6), -sin(pi/6)], [sin(pi/6), cos(pi/6)]])*M([2, 0])), fmt='two numbers separated by commas', viz={'type': 'matrix', 'M': [[0.8660254, -0.5], [0.5, 0.8660254]]})
add(22, T5, 'A map from its columns', r'A linear map sends $(1,0)\mapsto(2,1)$ and $(0,1)\mapsto(-1,3)$. Where does it send $(3,2)$?', '4,9',
    [r'The images of the basis vectors are the columns of the matrix.', r'$T(3,2)=3T(1,0)+2T(0,1)$ by linearity.', r'$3(2,1)+2(-1,3)$.'],
    [r'$T=\begin{pmatrix}2&-1\\1&3\end{pmatrix}$ and $T(3,2)=3(2,1)+2(-1,3)=(4,9)$.'],
    lambda: list(M([[2, -1], [1, 3]])*M([3, 2])), fmt='two numbers separated by commas', viz={'type': 'matrix', 'M': [[2, -1], [1, 3]]})
add(23, T5, 'Area scaling', r'By what factor does $T=\begin{pmatrix}4&1\\2&3\end{pmatrix}$ multiply areas?', '10',
    [r'A linear map multiplies every area by $|\det T|$.', r'$\det T=4\cdot3-1\cdot2$.', r'The unit square becomes a parallelogram of that area.'],
    [r'$|\det T|=|12-2|=10$: the unit square maps to a parallelogram of area 10.'],
    lambda: Abs(M([[4, 1], [2, 3]]).det()), viz={'type': 'matrix', 'M': [[4, 1], [2, 3]]})
add(24, T5, 'Projection onto a line', r'Project $(3,1)$ orthogonally onto the line $y=2x$.', '1,2',
    [r'The line is spanned by $\mathbf u=(1,2)$.', r'$\operatorname{proj}=\dfrac{\mathbf v\cdot\mathbf u}{\mathbf u\cdot\mathbf u}\,\mathbf u$.', r'$\mathbf v\cdot\mathbf u=5$, $\mathbf u\cdot\mathbf u=5$.'],
    [r'$\operatorname{proj}=\tfrac55(1,2)=(1,2)$.', r'Check: $(3,1)-(1,2)=(2,-1)$ is perpendicular to $(1,2)$.'],
    lambda: list(M([1, 2])*(M([3, 1]).dot(M([1, 2]))/M([1, 2]).dot(M([1, 2])))), fmt='two numbers separated by commas', viz={'type': 'matrix', 'M': [[0.2, 0.4], [0.4, 0.8]]})
add(25, T5, 'Composition of maps', r'First rotate by $90^\circ$ anticlockwise, then reflect in the $x$-axis. Where does $(1,2)$ end up?', '-2,-1',
    [r'Rotation $R=\begin{pmatrix}0&-1\\1&0\end{pmatrix}$, reflection $F=\begin{pmatrix}1&0\\0&-1\end{pmatrix}$.', r'“First $R$, then $F$” is the matrix $FR$ (right to left).', r'$FR=\begin{pmatrix}0&-1\\-1&0\end{pmatrix}$.'],
    [r'$R(1,2)=(-2,1)$, then $F(-2,1)=(-2,-1)$.', r'$FR$ is the reflection in the line $y=-x$.'],
    lambda: list(M([[1, 0], [0, -1]])*M([[0, -1], [1, 0]])*M([1, 2])), fmt='two numbers separated by commas', viz={'type': 'matrix', 'M': [[0, -1], [-1, 0]]})
add(26, T6, 'Rank', r'Find the rank of $\begin{pmatrix}1&2&3\\2&4&6\\1&0&1\end{pmatrix}$.', '2',
    [r'Row-reduce and count the non-zero rows.', r'Row 2 is twice row 1.', r'Rows 1 and 3 are independent.'],
    [r'$R_2-2R_1=\mathbf0$; rows 1 and 3 are not multiples of each other.', r'Rank $=2$.'],
    lambda: M([[1, 2, 3], [2, 4, 6], [1, 0, 1]]).rank())
add(27, T6, 'Rank–nullity', r'A $3\times5$ matrix has rank 3. What is the dimension of its null space?', '2',
    [r'Rank–nullity: rank + nullity = number of columns.', r'There are 5 columns.', r'$5-3$.'],
    [r'nullity $=5-3=2$: two free variables in $A\mathbf x=\mathbf0$.'],
    lambda: len(M([[1, 0, 2, 0, 1], [0, 1, 1, 0, 3], [0, 0, 0, 1, 4]]).nullspace()) if M([[1, 0, 2, 0, 1], [0, 1, 1, 0, 3], [0, 0, 0, 1, 4]]).rank() == 3 else None)
add(28, T6, 'Dimension of a span', r'What is the dimension of the span of $(1,2,3)$, $(4,5,6)$ and $(7,8,9)$?', '2',
    [r'Check whether the determinant of the three vectors is zero.', r'Notice $(7,8,9)-(4,5,6)=(4,5,6)-(1,2,3)$.', r'So one vector depends on the other two.'],
    [r'$(7,8,9)=2(4,5,6)-(1,2,3)$, and $(1,2,3)$, $(4,5,6)$ are independent.', r'The span is a plane: dimension 2.'],
    lambda: M([[1, 2, 3], [4, 5, 6], [7, 8, 9]]).rank())
add(29, T7, 'Projection onto a vector', r'Find the projection of $\mathbf v=(2,3,4)$ onto $\mathbf u=(1,0,1)$.', '3,0,3',
    [r'$\operatorname{proj}_{\mathbf u}\mathbf v=\dfrac{\mathbf v\cdot\mathbf u}{\mathbf u\cdot\mathbf u}\mathbf u$.', r'$\mathbf v\cdot\mathbf u=6$, $\mathbf u\cdot\mathbf u=2$.', r'Multiply $(1,0,1)$ by 3.'],
    [r'$\operatorname{proj}=\tfrac62(1,0,1)=(3,0,3)$.', r'Check: $\mathbf v-\operatorname{proj}=(-1,3,1)$ is perpendicular to $\mathbf u$.'],
    lambda: list(M([1, 0, 1])*(M([2, 3, 4]).dot(M([1, 0, 1]))/2)), fmt='three numbers separated by commas')
add(30, T7, 'Gram–Schmidt', r'Apply Gram–Schmidt to $\mathbf u_1=(1,1,0)$, $\mathbf u_2=(1,0,1)$ (without normalising). Find $\mathbf v_2$.', '1/2,-1/2,1',
    [r'$\mathbf v_1=\mathbf u_1$.', r'$\mathbf v_2=\mathbf u_2-\dfrac{\mathbf u_2\cdot\mathbf v_1}{\mathbf v_1\cdot\mathbf v_1}\mathbf v_1$.', r'$\mathbf u_2\cdot\mathbf v_1=1$, $\mathbf v_1\cdot\mathbf v_1=2$.'],
    [r'$\mathbf v_2=(1,0,1)-\tfrac12(1,1,0)=(\tfrac12,-\tfrac12,1)$.', r'Check: $\mathbf v_2\cdot\mathbf v_1=\tfrac12-\tfrac12=0$.'],
    lambda: list(GramSchmidt([M([1, 1, 0]), M([1, 0, 1])])[1]), fmt='three numbers separated by commas')

if __name__ == '__main__':
    import sys; sys.exit(verify(P, '../src/data/mat248.json'))
