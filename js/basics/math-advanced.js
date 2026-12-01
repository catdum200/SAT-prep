/**
 * Basics for Advanced Math: equivalent expressions, nonlinear equations and
 * systems, nonlinear functions. See js/basics/index.js and docs/BASICS.md for
 * the format.
 */

export default [
  {
    id: 'b-equiv-exponents',
    kind: 'basics',
    section: 'math',
    domain: 'Advanced Math',
    skill: 'Equivalent expressions',
    title: 'Exponents and their rules',
    idea: 'An exponent tells you how many times to multiply a number by itself. After this lesson you can multiply, divide and raise powers with three rules, say why each rule works, and find the value of zero, negative and fractional exponents.',
    sections: [
      {
        heading: 'What a power means',
        body: [
          'An exponent is a small raised number that tells you how many times to multiply a number by itself. $2^5$ means $2 \\cdot 2 \\cdot 2 \\cdot 2 \\cdot 2 = 32$. (The raised dot $\\cdot$ is another way to write times.) The number being multiplied, 2, is the base, and the whole expression $2^5$ is a power, read "2 to the fifth power."',
          '$x^2$ is read "x squared" and means $x \\cdot x$. $x^3$ is read "x cubed" and means $x \\cdot x \\cdot x$. An exponent of 1 changes nothing: $x^1 = x$.',
          'An exponent applies only to what sits directly below it. In $3x^2$ only the $x$ is squared: $3x^2 = 3 \\cdot x \\cdot x$. To square the 3 as well, use parentheses: $(3x)^2 = 3x \\cdot 3x = 9x^2$. In the same way, $(-4)^2 = 16$, but $-4^2 = -16$, because there only the 4 is squared.',
          'One term made of a number times variables with whole-number exponents, such as $5x^3$, is called a monomial.',
        ],
      },
      {
        heading: 'Multiplying and dividing powers',
        body: [
          'To multiply powers of the same base, add the exponents: $x^3 \\cdot x^4 = x^7$. Write it out to see why: $(x \\cdot x \\cdot x)(x \\cdot x \\cdot x \\cdot x)$ is seven $x$s multiplied together. With numbers in front, multiply the numbers and add the exponents: $2x^3 \\cdot 5x^4 = 10x^7$.',
          'To divide powers of the same base, subtract the exponents: $\\frac{x^6}{x^2} = x^4$. Written out, there are six $x$s on top and two on the bottom. Each $x$ on the bottom cancels (divides out) one $x$ on top, just as you simplify a fraction, and four are left. With numbers: $\\frac{15x^6}{3x^2} = 5x^4$.',
          'The usual mistakes: $x^3 \\cdot x^4$ is not $x^{12}$, because you add exponents when you multiply. The rules need the same base, so $x^2 \\cdot y^3$ stays as it is. And they are for multiplying, not adding: $x^3 + x^4$ cannot be combined, because they are not like terms: their letter parts, $x^3$ and $x^4$, differ.',
        ],
      },
      {
        heading: 'A power of a power',
        body: [
          'To raise a power to another power, multiply the exponents: $(x^3)^2 = x^6$. Why: $(x^3)^2 = x^3 \\cdot x^3$, two groups of three $x$s, which makes six.',
          'An exponent outside parentheses applies to everything multiplied inside, including the number in front. So $(2x^3)^4 = 2^4 \\cdot x^{12} = 16x^{12}$.',
          'The usual mistakes with $(2x^3)^4$ are $2x^{12}$, which never raises the 2 to the 4th power, and $8x^{12}$, which multiplies the 2 by 4 instead.',
        ],
      },
      {
        heading: 'Zero and negative exponents',
        body: [
          'Follow the powers of 2 downward: $2^3 = 8$, $2^2 = 4$, $2^1 = 2$. Each time the exponent drops by 1, the value is divided by 2. Keep going and you get $2^0 = 1$, $2^{-1} = \\frac{1}{2}$ and $2^{-2} = \\frac{1}{4}$.',
          'The dividing rule says the same thing. $\\frac{x^3}{x^3} = 1$, since any number other than 0 divided by itself is 1, and subtracting the exponents gives $x^{3-3} = x^0$. So $x^0 = 1$ for any $x$ other than 0. That condition is written $x \\ne 0$, where the sign $\\ne$ means "is not equal to."',
          'Likewise, canceling in $\\frac{x^2}{x^5}$ leaves $\\frac{1}{x^3}$, and subtracting gives $x^{2-5} = x^{-3}$. So a negative exponent means one over the power: $x^{-3} = \\frac{1}{x^3}$ and $5^{-2} = \\frac{1}{25}$. A negative exponent never makes a number negative: $2^{-3}$ is $\\frac{1}{8}$, not $-8$.',
        ],
      },
      {
        heading: 'Roots and fractional exponents',
        body: [
          'The square root of a number is the number that, multiplied by itself, gives it. $\\sqrt{9} = 3$ because $3 \\cdot 3 = 9$. The $\\sqrt{9}$ symbol always means the root that is not negative, so it is 3, not $-3$. The cube root is the number whose cube is the given number: $\\sqrt[3]{8} = 2$ because $2^3 = 8$.',
          'An exponent of $\\frac{1}{2}$ means a square root: $x^{\\frac{1}{2}} = \\sqrt{x}$ for any $x$ that is not negative. Why: by the multiplying rule, $x^{\\frac{1}{2}} \\cdot x^{\\frac{1}{2}} = x^{\\frac{1}{2} + \\frac{1}{2}} = x^1 = x$, so $x^{\\frac{1}{2}}$ is a number that times itself gives $x$. In the same way, $x^{\\frac{1}{3}} = \\sqrt[3]{x}$. So $16^{\\frac{1}{2}} = 4$ and $8^{\\frac{1}{3}} = 2$.',
          'In a fractional exponent, the bottom names the root and the top is an ordinary power: $8^{\\frac{2}{3}} = (\\sqrt[3]{8})^2 = 2^2 = 4$. The usual mistake is to multiply by the fraction: $16^{\\frac{1}{2}}$ is 4, not 8.',
        ],
      },
    ],
    terms: [
      { term: 'exponent', meaning: 'The small raised number that says how many times the base is multiplied by itself: 5 in $2^5$.' },
      { term: 'base', meaning: 'The number or variable being multiplied: 2 in $2^5$.' },
      { term: 'power', meaning: 'A base with an exponent, such as $2^5$ or $x^3$.' },
      { term: 'monomial', meaning: 'One term made of a number times variables with whole-number exponents, such as $5x^3$.' },
      { term: 'square root', meaning: 'The number that, multiplied by itself, gives a given number. $\\sqrt{9} = 3$; the symbol means the root that is not negative.' },
      { term: 'cube root', meaning: 'The number whose cube is a given number: $\\sqrt[3]{8} = 2$ because $2^3 = 8$.' },
    ],
    examples: [
      {
        problem: 'Simplify $(3x^2)^3 \\cdot 2x^4$.',
        steps: [
          'Do the parentheses first. The outer exponent 3 applies to the 3 and to $x^2$: $3^3 = 27$ and $(x^2)^3 = x^{2 \\cdot 3} = x^6$. So $(3x^2)^3 = 27x^6$.',
          'Now multiply $27x^6 \\cdot 2x^4$. Multiply the numbers: $27 \\cdot 2 = 54$.',
          'Add the exponents of $x$: $6 + 4 = 10$.',
        ],
        answer: '$54x^{10}$',
      },
      {
        problem: 'Simplify $\\frac{x^5 \\cdot x^3}{x^{10}}$, where $x \\ne 0$, and write the answer without a negative exponent.',
        steps: [
          'Multiply on top by adding exponents: $x^5 \\cdot x^3 = x^8$.',
          'Divide by subtracting exponents, top minus bottom: $\\frac{x^8}{x^{10}} = x^{8-10} = x^{-2}$.',
          'A negative exponent means one over the power: $x^{-2} = \\frac{1}{x^2}$.',
        ],
        answer: '$\\frac{1}{x^2}$',
      },
      {
        problem: 'Find the value of $4^{\\frac{3}{2}}$.',
        steps: [
          'The bottom of the fraction, 2, names a square root: $\\sqrt{4} = 2$.',
          'The top, 3, is an ordinary power: $2^3 = 8$.',
          'So $4^{\\frac{3}{2}} = (\\sqrt{4})^3 = 2^3 = 8$.',
        ],
        answer: '8',
      },
    ],
    check: [
      {
        prompt: 'Which expression is equivalent to $4x^3 \\cdot 2x^5$?',
        choices: ['$6x^{8}$', '$8x^{15}$', '$8x^{8}$', '$6x^{15}$'],
        answer: 2,
        why: 'Multiply the numbers, $4 \\cdot 2 = 8$, and add the exponents, $3 + 5 = 8$, to get $8x^8$. $8x^{15}$ multiplies the exponents, but $x^3 \\cdot x^5$ is eight $x$s multiplied together, not fifteen.',
      },
      {
        prompt: 'Which expression is equivalent to $(5x^2)^3$?',
        choices: ['$125x^{6}$', '$5x^{6}$', '$15x^{6}$', '$125x^{5}$'],
        answer: 0,
        why: 'The outer exponent applies to the 5 and to $x^2$: $5^3 = 125$ and $(x^2)^3 = x^{2 \\cdot 3} = x^6$. $5x^6$ forgets to cube the 5, and $15x^6$ multiplies 5 by 3 instead of cubing it.',
      },
      {
        prompt: 'For $x \\ne 0$, which expression is equivalent to $\\frac{x^2}{x^6}$?',
        choices: ['$x^{4}$', '$-x^{4}$', '$x^{\\frac{1}{3}}$', '$\\frac{1}{x^{4}}$'],
        answer: 3,
        why: 'Subtract the exponents, top minus bottom: $x^{2-6} = x^{-4}$, and a negative exponent means one over the power, $\\frac{1}{x^4}$. $-x^4$ is the tempting slip: a negative exponent turns the power into one over it; it does not make it negative.',
      },
      {
        prompt: 'What is the value of $25^{\\frac{1}{2}}$?',
        choices: ['12.5', '5', '625', '$\\frac{1}{25}$'],
        answer: 1,
        why: 'An exponent of $\\frac{1}{2}$ means the square root: $25^{\\frac{1}{2}} = \\sqrt{25} = 5$, because $5 \\cdot 5 = 25$. 12.5 multiplies 25 by $\\frac{1}{2}$, but an exponent never multiplies the base.',
      },
    ],
  },
  {
    id: 'b-equiv-polynomials',
    kind: 'basics',
    section: 'math',
    domain: 'Advanced Math',
    skill: 'Equivalent expressions',
    title: 'Multiplying and factoring polynomials',
    idea: 'After this lesson you can multiply two binomials, square a binomial without losing the middle term, and run multiplication backward to factor: pulling out a common factor, splitting $x^2 + bx + c$ into two binomials, and spotting a difference of squares.',
    sections: [
      {
        heading: 'Polynomial words',
        body: [
          'Recall that a term is one piece of a sum, a coefficient is the number multiplying a variable, and a constant is a term with no variable. A polynomial is a sum of terms, each a number times a variable raised to a whole-number exponent, such as $4x^3 - 2x + 7$. One term, such as $5x^2$, is a monomial; two terms, such as $x + 3$, a binomial; three terms, such as $x^2 + 5x + 6$, a trinomial.',
          'Polynomials are usually written from the highest exponent down. The highest exponent is the degree, so $4x^3 - 2x + 7$ has degree 3. A polynomial of degree 2, such as $x^2 + 5x + 6$, is a quadratic. The coefficient of the first term is the leading coefficient: 4 in $4x^3 - 2x + 7$.',
          'Factors are the pieces that multiply to make a product. Since $3 \\cdot 4 = 12$, 3 and 4 are factors of 12. To factor an expression means to rewrite it as a product.',
        ],
      },
      {
        heading: 'Multiplying two binomials',
        body: [
          'To multiply $(x + 3)(x + 5)$, multiply each term of the first binomial by each term of the second. That makes four products, often remembered as FOIL: first $x \\cdot x = x^2$, outer $x \\cdot 5 = 5x$, inner $3 \\cdot x = 3x$, last $3 \\cdot 5 = 15$. (A box does the same job: one binomial along the top, the other down the side, a product in each cell.)',
          'Add the four products and combine the like terms in the middle: $x^2 + 5x + 3x + 15 = x^2 + 8x + 15$.',
          'Keep each minus sign with the number after it. For $(x - 4)(x + 2)$ the products are $x^2$, $2x$, $-4x$ and $-8$, so the result is $x^2 - 2x - 8$.',
        ],
      },
      {
        heading: 'Squaring a binomial',
        body: [
          '$(x + 3)^2$ means $(x + 3)(x + 3)$. Multiply it out like any two binomials: $x^2 + 3x + 3x + 9 = x^2 + 6x + 9$.',
          'The usual mistake is to square each term and stop: $(x + 3)^2 \\ne x^2 + 9$. That drops the two middle products. Test it with $x = 1$: $(1 + 3)^2 = 16$, but $1^2 + 9 = 10$.',
          'The pattern is $(a + b)^2 = a^2 + 2ab + b^2$ and $(a - b)^2 = a^2 - 2ab + b^2$: the middle term is twice the product of the two terms. An equation like this, true for every value of the letters, is called an identity. So $(x - 5)^2 = x^2 - 10x + 25$.',
        ],
      },
      {
        heading: 'Factoring out a common factor',
        body: [
          'Factoring is multiplying in reverse. First look for a factor that every term shares. In $6x^2 + 9x$, each term can be divided by 3 and by $x$, so pull out $3x$: $6x^2 + 9x = 3x(2x + 3)$. Distribute to check: $3x \\cdot 2x = 6x^2$ and $3x \\cdot 3 = 9x$.',
          'When a whole term is pulled out, a 1 stays in its place: $4x + 4 = 4(x + 1)$. Writing just $4(x)$ would lose the second term.',
        ],
      },
      {
        heading: 'Factoring a quadratic into two binomials',
        body: [
          'Multiplying $(x + 2)(x + 5)$ gives $x^2 + 7x + 10$: the 7 is $2 + 5$ and the 10 is $2 \\cdot 5$. So to factor a quadratic written as $x^2 + bx + c$, where $b$ and $c$ stand for its numbers, find two numbers that multiply to $c$ and add to $b$. They are the numbers in the two binomials.',
          'For $x^2 + 7x + 10$: the pairs that multiply to 10 are 1 and 10, and 2 and 5. Only 2 and 5 add to 7, so $x^2 + 7x + 10 = (x + 2)(x + 5)$.',
          'Signs: if $c$ is negative, one number is negative and the other positive. For $x^2 - 2x - 15$ you need a product of $-15$ and a sum of $-2$, which is $-5$ and 3, so it factors as $(x - 5)(x + 3)$. If $c$ is positive and $b$ is negative, both numbers are negative. Always check the sum, not just the product: $(x + 5)(x - 3)$ also multiplies to $-15$, but its middle term is $+2x$.',
        ],
      },
      {
        heading: 'Difference of squares',
        body: [
          'Multiply $(x + 5)(x - 5)$: $x^2 - 5x + 5x - 25 = x^2 - 25$. The middle terms add to 0. So a square minus a square, called a difference of squares, factors at once: $a^2 - b^2 = (a + b)(a - b)$.',
          'For example, $x^2 - 49 = (x + 7)(x - 7)$, and $4x^2 - 9 = (2x + 3)(2x - 3)$ because $4x^2 = (2x)^2$. A sum of two squares, such as $x^2 + 9$, does not factor at all using the numbers on the SAT. Take out a common factor first: $2x^2 - 18 = 2(x^2 - 9) = 2(x + 3)(x - 3)$.',
        ],
      },
    ],
    terms: [
      { term: 'polynomial', meaning: 'A sum of terms, each a number times a variable to a whole-number exponent, such as $4x^3 - 2x + 7$.' },
      { term: 'binomial', meaning: 'A polynomial with two terms, such as $x + 3$. One term is a monomial; three terms, a trinomial.' },
      { term: 'degree', meaning: 'The highest exponent in a polynomial: 3 in $4x^3 - 2x + 7$.' },
      { term: 'quadratic', meaning: 'A polynomial of degree 2, such as $x^2 + 5x + 6$.' },
      { term: 'leading coefficient', meaning: 'The coefficient of the term with the highest exponent: 4 in $4x^3 - 2x + 7$.' },
      { term: 'factor', meaning: 'As a noun, a piece that multiplies to make a product. As a verb, to rewrite an expression as a product.' },
      { term: 'identity', meaning: 'An equation that is true for every value of its letters, such as $(a + b)^2 = a^2 + 2ab + b^2$.' },
      { term: 'difference of squares', meaning: 'A square minus a square, $a^2 - b^2$, which factors as $(a + b)(a - b)$.' },
    ],
    examples: [
      {
        problem: 'Multiply $(2x + 3)(x - 4)$.',
        steps: [
          'First: $2x \\cdot x = 2x^2$.',
          'Outer: $2x \\cdot (-4) = -8x$.',
          'Inner: $3 \\cdot x = 3x$.',
          'Last: $3 \\cdot (-4) = -12$.',
          'Combine the middle terms: $-8x + 3x = -5x$.',
        ],
        answer: '$2x^2 - 5x - 12$',
      },
      {
        problem: 'Factor $x^2 + 2x - 24$.',
        steps: [
          'You need two numbers that multiply to $-24$ and add to 2.',
          'The product is negative, so one number is negative and one is positive. Their sum is then the gap between them, so look for a pair that is 2 apart.',
          'Pairs that multiply to 24: 1 and 24, 2 and 12, 3 and 8, 4 and 6. Only 4 and 6 are 2 apart.',
          'The sum is $+2$, so the larger one is positive: 6 and $-4$.',
          'Check: $(x + 6)(x - 4) = x^2 - 4x + 6x - 24 = x^2 + 2x - 24$.',
        ],
        answer: '$(x + 6)(x - 4)$',
      },
      {
        problem: 'Factor $3x^2 - 12$ completely, so that no piece can be factored any further.',
        steps: [
          'Both terms share a factor of 3: $3x^2 - 12 = 3(x^2 - 4)$.',
          '$x^2 - 4$ is a difference of squares, $x^2 - 2^2$, so it factors as $(x + 2)(x - 2)$.',
        ],
        answer: '$3(x + 2)(x - 2)$',
      },
    ],
    check: [
      {
        prompt: 'Which expression is equivalent to $(x + 6)^2$?',
        choices: ['$x^{2} + 36$', '$x^{2} + 12x + 36$', '$x^{2} + 6x + 36$', '$2x + 12$'],
        answer: 1,
        why: '$(x + 6)^2 = (x + 6)(x + 6) = x^2 + 6x + 6x + 36 = x^2 + 12x + 36$. $x^2 + 36$ squares each term but leaves out the two middle products, the most common mistake with a squared binomial.',
      },
      {
        prompt: 'Which expression is equivalent to $(x - 3)(x + 7)$?',
        choices: ['$x^{2} - 21$', '$x^{2} - 4x - 21$', '$x^{2} + 4x + 21$', '$x^{2} + 4x - 21$'],
        answer: 3,
        why: 'The four products are $x^2$, $7x$, $-3x$ and $-21$. The middle terms combine to $7x - 3x = 4x$, giving $x^2 + 4x - 21$. $x^2 - 21$ keeps only the first and last products and drops the middle ones.',
      },
      {
        prompt: 'Which expression is a factored form of $x^2 - 8x + 15$?',
        choices: ['$(x - 3)(x - 5)$', '$(x + 3)(x + 5)$', '$(x - 1)(x - 15)$', '$(x - 3)(x + 5)$'],
        answer: 0,
        why: 'You need two numbers that multiply to 15 and add to $-8$: $-3$ and $-5$. $(x + 3)(x + 5)$ has the right product but gives $+8x$; with a positive constant and a negative middle term, both numbers must be negative.',
      },
      {
        prompt: 'Which expression is equivalent to $x^2 - 36$?',
        choices: ['$(x - 6)(x - 6)$', '$x(x - 36)$', '$(x + 6)(x - 6)$', '$(x - 36)(x + 1)$'],
        answer: 2,
        why: '$x^2 - 36$ is a difference of squares, $x^2 - 6^2$, so it factors as $(x + 6)(x - 6)$; the middle terms $6x$ and $-6x$ add to 0. $(x - 6)(x - 6)$ multiplies out to $x^2 - 12x + 36$, which has a middle term and a positive constant.',
      },
    ],
  },
  {
    id: 'b-nl-quadratics',
    kind: 'basics',
    section: 'math',
    domain: 'Advanced Math',
    skill: 'Nonlinear equations in one variable and systems of equations in two variables',
    title: 'Solving quadratic equations',
    idea: 'A quadratic equation has an $x^2$ term and can have two solutions, one, or none. After this lesson you can solve one by factoring, by taking square roots, or with the quadratic formula, count its solutions with the discriminant, and find where a line meets a parabola.',
    sections: [
      {
        heading: 'What a quadratic equation is',
        body: [
          'A quadratic equation is an equation in which the highest power of the variable is 2, such as $x^2 - 5x + 6 = 0$. Any quadratic equation can be rearranged into the form $ax^2 + bx + c = 0$, where $a$, $b$ and $c$ are numbers and $a \\ne 0$ ($a$ is not equal to 0).',
          'A solution is a value of $x$ that makes the equation true. A linear equation usually has one; a quadratic equation can have two. Both 2 and 3 solve $x^2 - 5x + 6 = 0$: $2^2 - 5(2) + 6 = 0$ and $3^2 - 5(3) + 6 = 0$.',
          'To read $a$, $b$ and $c$, first move every term to one side so the other side is 0, and keep each sign with its number. $x^2 = 4x + 5$ becomes $x^2 - 4x - 5 = 0$, so $a = 1$, $b = -4$ and $c = -5$.',
        ],
      },
      {
        heading: 'Solving by factoring',
        body: [
          'If two numbers multiply to 0, at least one of them is 0. This is the zero product property, and it is why factoring solves equations.',
          'To solve $x^2 - 5x + 6 = 0$, factor the left side. Two numbers that multiply to 6 and add to $-5$ are $-2$ and $-3$, so $(x - 2)(x - 3) = 0$. Then $x - 2 = 0$ or $x - 3 = 0$, which gives $x = 2$ or $x = 3$.',
          'Watch the sign: the factor $(x + 4)$ is 0 when $x = -4$, not 4. And the property needs 0 on one side. $(x - 1)(x - 2) = 6$ does not mean $x - 1 = 6$; multiply out, move the 6 over, and factor again.',
        ],
      },
      {
        heading: 'When there is no x term: plus or minus',
        body: [
          'In $x^2 = 25$, both 5 and $-5$ work, because $(-5)^2 = 25$ too. Write $x = \\pm 5$, read "plus or minus 5," which means $x = 5$ or $x = -5$.',
          'So to solve $x^2 = k$, get $x^2$ alone, then take the square root of both sides and put $\\pm$ in front: $x = \\pm\\sqrt{k}$. For $2x^2 - 18 = 0$, add 18 and divide by 2 to get $x^2 = 9$, so $x = \\pm 3$. If $k$ is not a whole number squared, leave the root: $x^2 = 7$ gives $x = \\pm\\sqrt{7}$, about $\\pm 2.65$.',
          'The same move works on a squared binomial: $(x - 3)^2 = 16$ gives $x - 3 = \\pm 4$, so $x = 7$ or $x = -1$.',
          'If $k$ is negative, there is no real solution, since no real number (a number on the number line) has a negative square. $x^2 = -4$ has no real solution.',
        ],
      },
      {
        heading: 'The quadratic formula',
        body: [
          'Some quadratic equations do not factor with whole numbers. The quadratic formula solves every one. For $ax^2 + bx + c = 0$: $x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$. The $\\pm$ gives two answers, one with $+$ and one with $-$. The formula is not on the SAT reference sheet, so learn it by heart.',
          'Three habits prevent most errors. Start with $-b$: if $b = -4$, then $-b = 4$. Square $b$ inside parentheses: $(-4)^2 = 16$. Divide the whole top by $2a$, not just the square root. The second worked example below goes through every step.',
          'Answers can keep a square root: $x^2 - 3x + 1 = 0$ gives $x = \\frac{3 \\pm \\sqrt{5}}{2}$.',
        ],
      },
      {
        heading: 'The discriminant counts the solutions',
        body: [
          'The part under the square root, $b^2 - 4ac$, is the discriminant. Find it before solving to learn how many real solutions there are.',
        ],
        list: [
          'Positive: two real solutions, since adding and subtracting its root give two different numbers.',
          'Zero: exactly one real solution, since adding or subtracting 0 gives the same number. $x^2 + 6x + 9 = 0$ has $36 - 36 = 0$, and its one solution is $x = -3$.',
          'Negative: no real solutions, since no real number is the square root of a negative number. $x^2 + 2x + 5 = 0$ has $4 - 20 = -16$.',
        ],
      },
      {
        heading: 'Quadratics on a graph',
        body: [
          'The graph of $y = x^2$, or of any $y = ax^2 + bx + c$, is a U-shaped curve called a parabola. You will study these graphs in the next skill. For now, one fact: the solutions of $ax^2 + bx + c = 0$ are the x-values where the parabola crosses the x-axis, its x-intercepts, because there $y = 0$.',
          'Recall that the solution of a system is a point that fits both equations. A line and a parabola can cross at two points, and at each one the two y-values are equal. For $y = x^2$ and $y = x + 2$, set $x^2 = x + 2$. Then $x^2 - x - 2 = 0$, so $(x - 2)(x + 1) = 0$ and $x = 2$ or $x = -1$. Put each into the line to get $y$: the points are $(2, 4)$ and $(-1, 1)$.',
        ],
        figure: {
          type: 'graph',
          alt: 'The parabola y = x squared and the line y = x + 2 cross at the two marked points (−1, 1) and (2, 4).',
          x: { min: -3, max: 4, step: 1 },
          y: { min: -1, max: 9, step: 1 },
          equal: false,
          curves: [{ fn: 'x^2' }],
          lines: [{ m: 1, b: 2, tone: 2 }],
          points: [
            { at: [-1, 1], label: '(−1, 1)', dir: [-1, 0.6] },
            { at: [2, 4], label: '(2, 4)', dir: [1, -0.4] },
          ],
        },
      },
    ],
    terms: [
      { term: 'quadratic equation', meaning: 'An equation whose highest power of the variable is 2; it can be written $ax^2 + bx + c = 0$ with $a \\ne 0$.' },
      { term: 'solution', meaning: 'A value of the variable that makes the equation true.' },
      { term: 'zero product property', meaning: 'If a product is 0, at least one of its factors is 0.' },
      { term: 'plus or minus', meaning: 'The sign $\\pm$: $x = \\pm 5$ means $x = 5$ or $x = -5$.' },
      { term: 'real number', meaning: 'Any number on the number line. No real number has a negative square.' },
      { term: 'quadratic formula', meaning: 'For $ax^2 + bx + c = 0$, $x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$. It solves every quadratic equation.' },
      { term: 'discriminant', meaning: 'The number $b^2 - 4ac$. Positive means two real solutions, zero means one, negative means none.' },
      { term: 'parabola', meaning: 'The U-shaped graph of $y = ax^2 + bx + c$.' },
      { term: 'x-intercept', meaning: 'A point where a graph crosses the x-axis, where $y = 0$.' },
    ],
    examples: [
      {
        problem: 'Solve $x^2 + x = 12$.',
        steps: [
          'Move 12 to the left so the right side is 0: $x^2 + x - 12 = 0$.',
          'Find two numbers that multiply to $-12$ and add to 1: 4 and $-3$.',
          'Factor: $(x + 4)(x - 3) = 0$.',
          'Set each factor equal to 0: $x + 4 = 0$ gives $x = -4$, and $x - 3 = 0$ gives $x = 3$.',
          'Check: $(-4)^2 + (-4) = 16 - 4 = 12$ and $3^2 + 3 = 12$.',
        ],
        answer: '$x = -4$ or $x = 3$',
      },
      {
        problem: 'Solve $2x^2 + x - 6 = 0$ with the quadratic formula.',
        steps: [
          'Read the numbers: $a = 2$, $b = 1$, $c = -6$.',
          'Find the discriminant: $b^2 - 4ac = 1^2 - 4(2)(-6) = 1 + 48 = 49$.',
          'Its square root is $\\sqrt{49} = 7$, and $2a = 4$, so $x = \\frac{-1 \\pm 7}{4}$.',
          'With $+$: $x = \\frac{-1 + 7}{4} = \\frac{6}{4} = \\frac{3}{2}$.',
          'With $-$: $x = \\frac{-1 - 7}{4} = \\frac{-8}{4} = -2$.',
          'Check $x = -2$: $2(-2)^2 + (-2) - 6 = 8 - 2 - 6 = 0$.',
        ],
        answer: '$x = \\frac{3}{2}$ or $x = -2$',
      },
    ],
    check: [
      {
        prompt: 'What are the solutions of $(x + 2)(x - 9) = 0$?',
        choices: ['$x = 2$ and $x = -9$', '$x = 9$ only', '$x = 2$ and $x = 9$', '$x = -2$ and $x = 9$'],
        answer: 3,
        why: 'A product is 0 only when a factor is 0. $x + 2 = 0$ gives $x = -2$, and $x - 9 = 0$ gives $x = 9$. Choosing 2 and $-9$ copies the signs from the parentheses; each sign flips when you solve.',
      },
      {
        prompt: 'What are all the solutions of $x^2 = 49$?',
        choices: ['$x = 7$ only', '$x = 7$ and $x = -7$', '$x = 24.5$', '$x = 2401$'],
        answer: 1,
        why: 'Both $7^2$ and $(-7)^2$ equal 49, so $x = \\pm 7$. Answering only 7 is the usual slip: whenever you take a square root to solve an equation, put $\\pm$ in front.',
      },
      {
        prompt: 'How many real solutions does $x^2 - 6x + 10 = 0$ have?',
        choices: ['Exactly two', 'Exactly one', 'None', 'Infinitely many'],
        answer: 2,
        why: 'The discriminant is $b^2 - 4ac = (-6)^2 - 4(1)(10) = 36 - 40 = -4$. It is negative, so there are no real solutions. Choosing two comes from assuming every quadratic has two solutions, or from adding $4ac$ instead of subtracting it.',
      },
      {
        prompt: 'Which expression gives the solutions of $x^2 + 5x + 2 = 0$?',
        choices: ['$\\frac{-5 \\pm \\sqrt{17}}{2}$', '$\\frac{5 \\pm \\sqrt{17}}{2}$', '$\\frac{-5 \\pm \\sqrt{33}}{2}$', '$-5 \\pm \\frac{\\sqrt{17}}{2}$'],
        answer: 0,
        why: 'Here $a = 1$, $b = 5$ and $c = 2$, so $b^2 - 4ac = 25 - 8 = 17$ and $x = \\frac{-5 \\pm \\sqrt{17}}{2(1)}$. The choice starting with $+5$ forgets that the formula begins with $-b$; the one with $\\sqrt{33}$ adds $4ac$ instead of subtracting it.',
      },
    ],
  },
  {
    id: 'b-nl-roots-abs',
    kind: 'basics',
    section: 'math',
    domain: 'Advanced Math',
    skill: 'Nonlinear equations in one variable and systems of equations in two variables',
    title: 'Square roots and absolute value',
    idea: 'After this lesson you can simplify a square root, solve an absolute value equation by splitting it into two cases, and solve a square root equation by squaring both sides, then checking every answer and throwing out any that do not work.',
    sections: [
      {
        heading: 'Square roots and perfect squares',
        body: [
          'Recall that the square root of a number is the number that, multiplied by itself, gives it: $\\sqrt{36} = 6$. Both 6 and $-6$ square to 36, but the $\\sqrt{36}$ symbol always means the root that is not negative. That is why $x^2 = 36$ needs $\\pm$ but $\\sqrt{36}$ is just 6.',
          'A perfect square is a whole number times itself: 1, 4, 9, 16, 25, 36, 49, 64, 81, 100. Other numbers have square roots that are not whole numbers. $\\sqrt{20}$ is between 4 and 5, since $4^2 = 16$ and $5^2 = 25$.',
        ],
      },
      {
        heading: 'Simplifying a square root',
        body: [
          'The root of a product is the product of the roots: $\\sqrt{4 \\cdot 5} = \\sqrt{4} \\cdot \\sqrt{5}$. To simplify a root, write the number as a perfect square times another number, then take the root of the perfect square: $\\sqrt{20} = \\sqrt{4 \\cdot 5} = 2\\sqrt{5}$. Here $2\\sqrt{5}$ means 2 times $\\sqrt{5}$.',
          'Use the largest perfect square you can: $\\sqrt{72} = \\sqrt{36 \\cdot 2} = 6\\sqrt{2}$. Starting with $\\sqrt{4 \\cdot 18} = 2\\sqrt{18}$ leaves a perfect square, 9, inside the root.',
          'Roots do not split over adding: $\\sqrt{9 + 16} = \\sqrt{25} = 5$, not $3 + 4$. For a positive $x$, $\\sqrt{x^2} = x$, so $\\sqrt{9x^2} = 3x$.',
        ],
      },
      {
        heading: 'Absolute value is distance from zero',
        body: [
          'The absolute value of a number is its distance from 0 on the number line. It is written with bars: $|5| = 5$ and $|-5| = 5$, since both are 5 units from 0. A distance cannot be negative, so an absolute value is never negative.',
          'Work out the inside first, then take the distance: $|3 - 8| = |-5| = 5$. An expression such as $|x - 3|$ is the distance between $x$ and 3 on the number line.',
        ],
      },
      {
        heading: 'Absolute value equations: two cases',
        body: [
          '$|x - 3| = 5$ says $x$ is 5 units from 3. There are two such numbers, one on each side of 3: 8 and $-2$.',
          'To solve it with algebra, split it into two cases: the inside equals 5, or the inside equals $-5$. Case 1: $x - 3 = 5$, so $x = 8$. Case 2: $x - 3 = -5$, so $x = -2$. Check: $|8 - 3| = 5$ and $|-2 - 3| = |-5| = 5$.',
          'Get the absolute value alone before you split. In $2|x + 1| - 4 = 6$, add 4 and divide by 2 to get $|x + 1| = 5$; then the cases give $x = 4$ and $x = -6$. If an absolute value equals a negative number, there is no solution: $|x| = -2$ is impossible.',
        ],
        figure: {
          type: 'numberline',
          alt: 'A number line from negative 4 to 10 with dots at negative 2 and 8, each 5 units from 3.',
          min: -4,
          max: 10,
          step: 1,
          marks: [{ at: -2 }, { at: 8 }],
        },
      },
      {
        heading: 'Square root equations and answers that fail',
        body: [
          'A square root sign is also called a radical, and an equation with the variable under one, such as $\\sqrt{x + 1} = 3$, is a radical equation. To undo the root, get it alone and square both sides: $x + 1 = 9$, so $x = 8$. Check: $\\sqrt{8 + 1} = \\sqrt{9} = 3$.',
          'Squaring can create answers that do not work in the original equation. These are extraneous solutions. They appear because squaring hides signs: $\\sqrt{4} = -2$ is false, but squaring both sides gives $4 = 4$, which is true.',
          'So always put each answer back into the original equation. A square root is never negative, so an answer that makes the other side negative must be thrown out. When the other side has two terms, square all of it: $(x + 2)^2 = x^2 + 4x + 4$.',
        ],
      },
    ],
    terms: [
      { term: 'perfect square', meaning: 'A whole number times itself, such as 1, 4, 9, 16 or 25.' },
      { term: 'absolute value', meaning: 'The distance of a number from 0 on the number line, written with bars: $|-5| = 5$. It is never negative.' },
      { term: 'case', meaning: 'One of the possibilities you solve separately, such as "the inside equals 5" and "the inside equals $-5$."' },
      { term: 'radical equation', meaning: 'An equation with the variable under a square root sign (a radical), such as $\\sqrt{x + 1} = 3$.' },
      { term: 'extraneous solution', meaning: 'An answer that turns up while solving, often after squaring, but does not make the original equation true.' },
    ],
    examples: [
      {
        problem: 'Simplify $\\sqrt{48}$.',
        steps: [
          'Find the perfect squares that go into 48 evenly: 4 and 16.',
          'Use the largest: $48 = 16 \\cdot 3$.',
          'Take the root of the perfect square: $\\sqrt{48} = \\sqrt{16} \\cdot \\sqrt{3} = 4\\sqrt{3}$.',
        ],
        answer: '$4\\sqrt{3}$',
      },
      {
        problem: 'Solve $3|x - 2| + 1 = 13$.',
        steps: [
          'Get the absolute value alone. Subtract 1: $3|x - 2| = 12$.',
          'Divide by 3: $|x - 2| = 4$.',
          'Case 1: $x - 2 = 4$, so $x = 6$.',
          'Case 2: $x - 2 = -4$, so $x = -2$.',
          'Check: $3|6 - 2| + 1 = 3(4) + 1 = 13$ and $3|-2 - 2| + 1 = 3(4) + 1 = 13$.',
        ],
        answer: '$x = 6$ or $x = -2$',
      },
      {
        problem: 'Solve $\\sqrt{2x + 7} = x + 2$.',
        steps: [
          'The root is already alone. Square both sides, squaring all of $x + 2$: $2x + 7 = x^2 + 4x + 4$.',
          'Move everything to one side: $0 = x^2 + 2x - 3$.',
          'Factor: $(x + 3)(x - 1) = 0$, so $x = -3$ or $x = 1$.',
          'Check $x = 1$: $\\sqrt{2(1) + 7} = \\sqrt{9} = 3$ and $1 + 2 = 3$. It works.',
          'Check $x = -3$: $\\sqrt{2(-3) + 7} = \\sqrt{1} = 1$, but $-3 + 2 = -1$. A square root cannot equal $-1$, so $-3$ is extraneous.',
        ],
        answer: '$x = 1$',
      },
    ],
    check: [
      {
        prompt: 'Which expression is equal to $\\sqrt{45}$?',
        choices: ['$3\\sqrt{5}$', '$5\\sqrt{3}$', '$9\\sqrt{5}$', '22.5'],
        answer: 0,
        why: '45 is $9 \\cdot 5$ and 9 is a perfect square, so $\\sqrt{45} = \\sqrt{9} \\cdot \\sqrt{5} = 3\\sqrt{5}$. $9\\sqrt{5}$ pulls the 9 out without taking its square root.',
      },
      {
        prompt: 'What are the solutions of $|x + 4| = 6$?',
        choices: ['$x = 2$ only', '$x = -2$ and $x = 10$', '$x = 2$ and $x = -10$', '$x = 2$ and $x = -2$'],
        answer: 2,
        why: 'Split into two cases: $x + 4 = 6$ gives $x = 2$, and $x + 4 = -6$ gives $x = -10$. Check: $|2 + 4| = 6$ and $|-10 + 4| = |-6| = 6$. Stopping at $x = 2$ misses the second case.',
      },
      {
        prompt: 'What is the solution to $\\sqrt{x + 12} = x$?',
        choices: ['$x = 4$ and $x = -3$', '$x = 4$', '$x = -3$', '$x = 3$ and $x = -4$'],
        answer: 1,
        why: 'Squaring gives $x + 12 = x^2$, so $x^2 - x - 12 = 0$ and $(x - 4)(x + 3) = 0$. Check both: $\\sqrt{16} = 4$ works, but $x = -3$ gives $\\sqrt{9} = 3$ on the left and $-3$ on the right, so it is extraneous. Keeping both answers skips the check.',
      },
      {
        prompt: 'What is the value of $|2 - 9| - |-3|$?',
        choices: ['10', '$-4$', '$-10$', '4'],
        answer: 3,
        why: 'Work inside each pair of bars first: $|2 - 9| = |-7| = 7$ and $|-3| = 3$, so $7 - 3 = 4$. Getting 10 treats $|-3|$ as $-3$, but an absolute value is never negative.',
      },
    ],
  },
  {
    id: 'b-nlf-parabolas',
    kind: 'basics',
    section: 'math',
    domain: 'Advanced Math',
    skill: 'Nonlinear functions',
    title: 'Parabolas: graphs of quadratic functions',
    idea: 'The graph of a quadratic function is a parabola. After this lesson you can tell whether a parabola opens up or down, find its zeros, y-intercept and vertex, and read the vertex straight from vertex form.',
    sections: [
      {
        heading: 'The graph of a quadratic function',
        body: [
          'Recall that $f(x)$ is the output of the function $f$ for the input $x$, and the graph of $f$ is all the points $(x, f(x))$. A quadratic function has the form $f(x) = ax^2 + bx + c$ with $a \\ne 0$. Its graph is a U-shaped curve called a parabola.',
          'Take $f(x) = x^2 - 2x - 3$. For $x = -1, 0, 1, 2, 3$ the outputs are $0, -3, -4, -3, 0$. They fall, turn at $x = 1$, and rise again in mirror image. The vertical line through the turning point, here $x = 1$, is the axis of symmetry: each side of the parabola is the reflection of the other.',
        ],
        figure: {
          type: 'graph',
          alt: 'The parabola y = x squared minus 2x minus 3 opens up, crosses the x-axis at (−1, 0) and (3, 0), crosses the y-axis at (0, −3), and turns at its lowest point (1, −4) on the dashed line x = 1.',
          x: { min: -3, max: 5, step: 1 },
          y: { min: -5, max: 6, step: 1 },
          equal: false,
          curves: [{ fn: 'x^2-2*x-3' }],
          lines: [{ x: 1, dashed: true }],
          points: [
            { at: [-1, 0], label: '(−1, 0)', dir: [-1, -1] },
            { at: [3, 0], label: '(3, 0)', dir: [1, 0.7] },
            { at: [0, -3], label: '(0, −3)', dir: [-1, 0] },
            { at: [1, -4], label: '(1, −4)', dir: [1, -0.5] },
          ],
        },
      },
      {
        heading: 'Opening up or down',
        body: [
          'The leading coefficient $a$, the number multiplying $x^2$, sets the direction. If $a$ is positive, the parabola opens up, like a cup. If $a$ is negative, it opens down, like a hill. So $y = 2x^2 + 1$ opens up and $y = -x^2 + 4$ opens down.',
          'The reason: when $x$ is far from 0, $ax^2$ is much bigger than the other terms. $x^2$ is positive, so the sign of $a$ decides whether the outputs head up or down at both ends.',
        ],
      },
      {
        heading: 'Zeros and the y-intercept',
        body: [
          'A zero of a function is an input that makes the output 0. On the graph, the zeros are the x-intercepts, where the parabola crosses the x-axis. To find them, set $f(x) = 0$ and solve: $x^2 - 2x - 3 = (x + 1)(x - 3) = 0$, so the zeros are $-1$ and 3.',
          'In factored form, $f(x) = a(x - p)(x - q)$, the zeros are $p$ and $q$, and $a$ is the same leading coefficient. Mind the sign: $(x + 1)$ gives the zero $-1$. The number $a$ adds no zero, since it is never 0.',
          'The y-intercept is where the graph crosses the y-axis, where $x = 0$: $f(0) = 0^2 - 2(0) - 3 = -3$. In the form $ax^2 + bx + c$ the y-intercept is just $c$.',
          'A parabola can cross the x-axis twice, touch it once at its turning point, or miss it: two, one or no real zeros. The discriminant $b^2 - 4ac$ from solving quadratic equations predicts which: positive, zero or negative.',
        ],
      },
      {
        heading: 'The vertex: minimum or maximum',
        body: [
          'The vertex is the point where the parabola turns. If it opens up, the vertex is the lowest point, and its y-coordinate is the minimum value of the function. If it opens down, the vertex is the highest point, and its y-coordinate is the maximum value.',
          'For $f(x) = x^2 - 2x - 3$ the vertex is $(1, -4)$. The minimum value is $-4$, and it happens at $x = 1$. A common slip is to give the x-coordinate when the question asks for the value.',
          'Because of the symmetry, the vertex sits halfway between the two zeros: $\\frac{-1 + 3}{2} = 1$. For any $ax^2 + bx + c$, the x-coordinate of the vertex is $-\\frac{b}{2a}$; here that is $-\\frac{-2}{2(1)} = 1$.',
        ],
      },
      {
        heading: 'Vertex form',
        body: [
          'A quadratic written as $f(x) = a(x - h)^2 + k$ is in vertex form, because its vertex is $(h, k)$. Why: $(x - h)^2$ is never negative and equals 0 only when $x = h$. So when $a$ is positive, the smallest output is $k$, at $x = h$ (when $a$ is negative, $k$ is the largest).',
          'Mind the sign inside. $f(x) = 2(x - 5)^2 + 3$ has vertex $(5, 3)$, but $g(x) = (x + 4)^2 - 1$ has vertex $(-4, -1)$, because $x + 4$ is $x - (-4)$. The $k$ keeps its own sign.',
          'Expanding vertex form gives the usual form: $(x - 1)^2 - 4 = x^2 - 2x + 1 - 4 = x^2 - 2x - 3$, the parabola in the graph above.',
          'Sliding a graph without turning or stretching it is a translation. Moving it right 2 adds 2 to every x-coordinate, so a vertex at $(h, k)$ moves to $(h + 2, k)$. Moving it down 3 subtracts 3 from every y-coordinate, giving $(h, k - 3)$.',
        ],
      },
    ],
    terms: [
      { term: 'quadratic function', meaning: 'A function $f(x) = ax^2 + bx + c$ with $a \\ne 0$.' },
      { term: 'parabola', meaning: 'The U-shaped graph of a quadratic function.' },
      { term: 'zero', meaning: 'An input that makes the output 0. On the graph it is an x-intercept.' },
      { term: 'y-intercept', meaning: 'Where a graph crosses the y-axis, at $x = 0$.' },
      { term: 'vertex', meaning: 'The turning point of a parabola: its lowest point if it opens up, its highest if it opens down.' },
      { term: 'minimum value', meaning: 'The smallest output of a function; for a parabola that opens up, the y-coordinate of the vertex.' },
      { term: 'maximum value', meaning: 'The largest output of a function; for a parabola that opens down, the y-coordinate of the vertex.' },
      { term: 'axis of symmetry', meaning: 'The vertical line through the vertex; the parabola is a mirror image on its two sides.' },
      { term: 'vertex form', meaning: '$f(x) = a(x - h)^2 + k$, a quadratic whose vertex is $(h, k)$.' },
      { term: 'translation', meaning: 'Sliding a graph left, right, up or down without turning or stretching it.' },
    ],
    examples: [
      {
        problem: 'For $f(x) = -(x - 2)^2 + 9$, find the vertex, say whether 9 is a minimum or a maximum, and find the zeros.',
        steps: [
          'The form is $a(x - h)^2 + k$ with $a = -1$, $h = 2$ and $k = 9$, so the vertex is $(2, 9)$.',
          '$a$ is negative, so the parabola opens down and 9 is the maximum value.',
          'For the zeros, set $f(x) = 0$: $-(x - 2)^2 + 9 = 0$, so $(x - 2)^2 = 9$.',
          'Take the square root with $\\pm$: $x - 2 = \\pm 3$, so $x = 5$ or $x = -1$.',
          'Check the symmetry: halfway between $-1$ and 5 is 2, the x-coordinate of the vertex.',
        ],
        answer: 'Vertex $(2, 9)$; 9 is the maximum value; the zeros are $-1$ and 5.',
        figure: {
          type: 'graph',
          alt: 'The parabola y = −(x − 2) squared + 9 opens down, with its highest point at (2, 9) and x-intercepts at (−1, 0) and (5, 0).',
          x: { min: -2, max: 6, step: 1 },
          y: { min: -3, max: 11, step: 1 },
          equal: false,
          curves: [{ fn: '-(x-2)^2+9' }],
          points: [
            { at: [2, 9], label: '(2, 9)', dir: [1, 0.5] },
            { at: [-1, 0], label: '(−1, 0)', dir: [-1, 0.7] },
            { at: [5, 0], label: '(5, 0)', dir: [1, 0.7] },
          ],
        },
      },
      {
        problem: 'Find the minimum value of $g(x) = 2(x + 1)(x - 5)$.',
        steps: [
          'The zeros are $-1$ and 5, because $x + 1 = 0$ at $x = -1$ and $x - 5 = 0$ at $x = 5$.',
          'The vertex is halfway between them: $x = \\frac{-1 + 5}{2} = 2$.',
          'Find the output there: $g(2) = 2(2 + 1)(2 - 5) = 2(3)(-3) = -18$.',
          '$a = 2$ is positive, so the parabola opens up and the vertex is its lowest point.',
        ],
        answer: 'The minimum value is $-18$, at $x = 2$.',
      },
    ],
    check: [
      {
        prompt: 'What is the vertex of the graph of $y = 3(x - 4)^2 + 7$?',
        choices: ['$(-4, 7)$', '$(7, 4)$', '$(4, 7)$', '$(-4, -7)$'],
        answer: 2,
        why: 'Vertex form $a(x - h)^2 + k$ has vertex $(h, k)$. Here $x - 4$ means $h = 4$, and $k = 7$, so the vertex is $(4, 7)$. $(-4, 7)$ copies the minus sign from the parentheses; the x-coordinate is the number that makes $x - 4$ equal 0.',
      },
      {
        prompt: 'The graph of $f(x) = -2x^2 + 8x + 1$ has its vertex at $(2, 9)$. Which statement is true?',
        choices: ['The minimum value of $f$ is 9.', 'The maximum value of $f$ is 2.', 'The minimum value of $f$ is 2.', 'The maximum value of $f$ is 9.'],
        answer: 3,
        why: 'The leading coefficient, $-2$, is negative, so the parabola opens down and the vertex is its highest point: the maximum value is the y-coordinate, 9. Calling 9 a minimum ignores the sign of $a$, and 2 is where the maximum happens, not its value.',
      },
      {
        prompt: 'What are the zeros of $f(x) = 4(x - 1)(x + 6)$?',
        choices: ['1 and $-6$', '$-1$ and 6', '4, 1 and $-6$', '1 and 6'],
        answer: 0,
        why: 'Each factor is 0 at one x-value: $x - 1 = 0$ at $x = 1$ and $x + 6 = 0$ at $x = -6$. The 4 in front is never 0, so it adds no zero. $-1$ and 6 copy the signs instead of flipping them.',
      },
      {
        prompt: 'What is the y-intercept of the graph of $y = (x - 3)^2 + 2$?',
        choices: ['$(0, 2)$', '$(0, 11)$', '$(3, 2)$', '$(0, -7)$'],
        answer: 1,
        why: 'The y-intercept is where $x = 0$: $(0 - 3)^2 + 2 = 9 + 2 = 11$, so it is $(0, 11)$. $(0, 2)$ takes $k$ as the y-intercept, but in vertex form $k$ is the y-coordinate of the vertex; $(3, 2)$ is the vertex itself.',
      },
    ],
  },
  {
    id: 'b-nlf-exponential',
    kind: 'basics',
    section: 'math',
    domain: 'Advanced Math',
    skill: 'Nonlinear functions',
    title: 'Exponential growth and decay',
    idea: 'Some quantities change by multiplying by the same number each step. After this lesson you can read and write $f(t) = a \\cdot b^t$, tell growth from decay, turn a percent change into the factor $b$, and tell an exponential pattern from a linear one.',
    sections: [
      {
        heading: 'Multiplying by the same factor',
        body: [
          'A colony of 100 bacteria doubles every hour. After 1 hour there are $100 \\cdot 2 = 200$, after 2 hours $100 \\cdot 2 \\cdot 2 = 400$, and after 3 hours $100 \\cdot 2^3 = 800$. After $t$ hours you have multiplied by 2 a total of $t$ times, so the count is $100 \\cdot 2^t$.',
          'A quantity that is multiplied by the same number in every equal time step changes exponentially. That number is the factor, also called the multiplier.',
        ],
      },
      {
        heading: 'The exponential function',
        body: [
          'An exponential function has the form $f(t) = a \\cdot b^t$, where $b$ is positive and not 1. The input $t$ usually counts time steps.',
          '$a$ is the starting value, also called the initial value: at $t = 0$, $b^0 = 1$, so $f(0) = a$. $b$ is the factor applied each time $t$ goes up by 1. It is also called the base, since it is the base of the power $b^t$.',
          'Raise to the power first, then multiply: $100 \\cdot 2^3 = 100 \\cdot 8 = 800$, not $200^3$.',
          'If the change happens once every 5 years instead of every year, then after $t$ years it has happened $\\frac{t}{5}$ times, so the model is $f(t) = a \\cdot b^{\\frac{t}{5}}$.',
        ],
      },
      {
        heading: 'Growth or decay',
        body: [
          'If $b > 1$, every step makes the quantity bigger: exponential growth. If $0 < b < 1$, every step makes it smaller: exponential decay.',
          '$f(t) = 50 \\cdot 3^t$ grows: 50, 150, 450, 1,350. $g(t) = 800(0.5)^t$ decays, halving each step: 800, 400, 200, 100. Decay never reaches 0; halving keeps giving smaller positive numbers.',
        ],
      },
      {
        heading: 'Percent change as a factor',
        body: [
          'Recall from the percentages unit that a percent increase, written as a decimal $r$ (5% is 0.05), multiplies by $1 + r$, and a percent decrease multiplies by $1 - r$. Up 5% is a factor of 1.05; down 20% is a factor of 0.80.',
          'So a quantity that starts at $a$ and grows by $r$ each period is $a(1 + r)^t$ after $t$ periods, and one that shrinks by $r$ each period is $a(1 - r)^t$. A town of 2,000 people growing 3% a year has $P(t) = 2000(1.03)^t$ people after $t$ years. A \\$15,000 car that loses 12% of its value each year is worth $V(t) = 15000(0.88)^t$ dollars.',
          'Read a factor backward the same way. A factor of 1.07 means 7% growth each period, not 107%. A factor of 0.75 means a 25% decrease, since $1 - 0.75 = 0.25$, not a 75% decrease.',
        ],
      },
      {
        heading: 'Linear or exponential?',
        body: [
          'A linear function adds the same amount each step; its graph is a line, and the slope is the amount added. An exponential function multiplies by the same factor each step; its graph is a curve. When it grows, the curve gets steeper and steeper; when it decays, the curve flattens out toward the $x$-axis.',
          'To tell them apart in a list of outputs for equal steps, compare the outputs. Equal differences mean linear: 3, 6, 9, 12 adds 3 each time. Equal ratios (each output divided by the one before) mean exponential: 3, 6, 12, 24 doubles each time.',
          'Growing by \\$50 a year is linear; growing by 50% a year is exponential. In the graph, both plans start at \\$100 and both reach \\$150 after one year, but after four years the linear plan has \\$300 and the exponential one about \\$506. Exponential growth always overtakes linear growth in the end.',
        ],
        figure: {
          type: 'graph',
          alt: 'Over 0 to 4 years, a dashed line rises from 100 by 50 each year to 300, while a curve starts at 100, multiplies by 1.5 each year and reaches about 506.',
          x: { min: 0, max: 4, step: 1, title: 'years' },
          y: { min: 0, max: 550, step: 100, title: 'dollars' },
          equal: false,
          curves: [{ fn: '100*1.5^x', label: 'times 1.5' }],
          lines: [{ m: 50, b: 100, dashed: true, tone: 2, label: 'plus 50' }],
        },
      },
    ],
    terms: [
      { term: 'exponential function', meaning: 'A function $f(t) = a \\cdot b^t$: a starting value times a factor raised to the number of steps.' },
      { term: 'initial value', meaning: 'The starting amount, $a$ in $a \\cdot b^t$; the value when $t = 0$.' },
      { term: 'factor', meaning: 'Here, the number $b$ the quantity is multiplied by each step. Also called the base or the multiplier.' },
      { term: 'exponential growth', meaning: 'Repeatedly multiplying by a factor greater than 1.' },
      { term: 'exponential decay', meaning: 'Repeatedly multiplying by a factor between 0 and 1.' },
      { term: 'linear function', meaning: 'A function that adds the same amount each step; its graph is a line.' },
    ],
    examples: [
      {
        problem: 'A painting is worth \\$4,000, and its value grows by 6% each year. Write a function for its value after $t$ years, and find its value after 2 years.',
        steps: [
          'Growth of 6% is a factor of $1 + 0.06 = 1.06$.',
          'The starting value is 4,000, so $V(t) = 4000(1.06)^t$.',
          'Put in $t = 2$. Raise first: $(1.06)^2 = 1.1236$.',
          'Then multiply: $4000 \\cdot 1.1236 = 4494.4$.',
        ],
        answer: '$V(t) = 4000(1.06)^t$, and the value after 2 years is \\$4,494.40.',
      },
      {
        problem: 'A lake holds 1,280 fish, and the number falls by 25% each year. How many fish are there after 3 years?',
        steps: [
          'A 25% decrease keeps 75%, a factor of $1 - 0.25 = 0.75$.',
          'The model is $F(t) = 1280(0.75)^t$.',
          'Year by year: $1280 \\cdot 0.75 = 960$, then $960 \\cdot 0.75 = 720$, then $720 \\cdot 0.75 = 540$.',
        ],
        answer: '540 fish',
      },
      {
        problem: 'For $t = 0, 1, 2, 3$, a quantity takes the values 5, 15, 45 and 135. Is the pattern linear or exponential? Write a function for it.',
        steps: [
          'Differences: $15 - 5 = 10$, $45 - 15 = 30$, $135 - 45 = 90$. They are not equal, so it is not linear.',
          'Ratios: $\\frac{15}{5} = 3$, $\\frac{45}{15} = 3$, $\\frac{135}{45} = 3$. They are equal, so it is exponential with factor 3.',
          'The value at $t = 0$ is 5, the starting value.',
        ],
        answer: 'Exponential: $f(t) = 5 \\cdot 3^t$',
      },
    ],
    check: [
      {
        prompt: 'A population is modeled by $P(t) = 300(1.08)^t$, where $t$ is the number of years. Which statement describes $P$?',
        choices: ['It increases by 108% each year.', 'It increases by 8% each year.', 'It increases by 8 each year.', 'It increases by 0.08% each year.'],
        answer: 1,
        why: 'The factor 1.08 is $1 + 0.08$, and 0.08 is 8%, so $P$ grows by 8% each year. 108% reads the factor as the percent itself; a 108% increase would multiply by 2.08.',
      },
      {
        prompt: 'A tablet costs \\$500 and loses 20% of its value each year. Which function gives its value, in dollars, after $t$ years?',
        choices: ['$V(t) = 500(0.8)^{t}$', '$V(t) = 500(0.2)^{t}$', '$V(t) = 500(1.2)^{t}$', '$V(t) = 500 - 100t$'],
        answer: 0,
        why: 'Losing 20% leaves 80% each year, so the factor is $1 - 0.20 = 0.8$. $500(0.2)^t$ multiplies by the part lost instead of the part kept, and $500 - 100t$ subtracts the same \\$100 every year, but 20% of a smaller value is less each year.',
      },
      {
        prompt: 'Which list of values, for $t = 0, 1, 2, 3$, could come from an exponential function?',
        choices: ['4, 8, 12, 16', '4, 7, 10, 13', '4, 8, 14, 22', '4, 12, 36, 108'],
        answer: 3,
        why: 'Each value in 4, 12, 36, 108 is 3 times the one before, a constant factor, which is exponential. 4, 8, 12, 16 starts by doubling, but then it adds 4 at every step, so it is linear.',
      },
      {
        prompt: 'The mass of a sample, in grams, is modeled by $M(t) = 60(0.5)^t$, where $t$ is the number of days. What is the mass after 3 days?',
        choices: ['90', '30', '7.5', '27,000'],
        answer: 2,
        why: 'Raise first, then multiply: $(0.5)^3 = 0.125$ and $60 \\cdot 0.125 = 7.5$, the same as halving 60 three times. 90 multiplies the factor by the exponent, $0.5 \\cdot 3 = 1.5$, instead of using it as a factor 3 times.',
      },
    ],
  },
];
