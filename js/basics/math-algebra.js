/**
 * Basics for Algebra: the five linear skills. See js/basics/index.js and
 * docs/BASICS.md for the format.
 */

export default [
  {
    id: 'b-lin1-desmos',
    kind: 'basics',
    section: 'math',
    domain: 'Algebra',
    skill: 'Linear equations in 1 variable',
    title: 'Desmos from zero',
    opensSection: true, // taught before any other Math (js/hour.js)
    minutes: 10, // shorter than other basics, so the first unit still fits the hour
    idea: 'The real test has the Desmos calculator built in for every Math question, and it can do most of the work on a lot of them. After this lesson you can make it do arithmetic, solve an equation, find where two graphs cross, and check answer choices.',
    sections: [
      {
        heading: 'Open it and type',
        body: [
          'Press Calculator at the top of this page. The list on the left is where you type, one thing on each line, and the grid on the right is where graphs appear. Press Enter for a new line. The + button at the top of the list adds a table.',
          'Start with arithmetic. Type $19 * 16 - 25$ and Desmos shows 279 on the same line. You never have to do long multiplication on this test.',
        ],
        list: [
          'Fraction: press /, type the bottom, then press the right arrow to get out of it.',
          'Exponent: press ^ (Shift and 6), type it, then press the right arrow.',
          'Square root: type sqrt. For $\\pi$, type pi.',
        ],
      },
      {
        heading: 'Solve an equation with x1 and ~',
        body: [
          'This is the trick to learn first. To solve $3x + 7 = 22$, type it with two changes: x1 in place of $x$, and ~ in place of the equals sign. So you type 3x1+7~22, and the line looks like $3x_1 + 7 \\sim 22$.',
          'The ~ key is Shift and the key to the left of 1. Under the line Desmos shows $x_1 = 5$, and that is the answer. It works with fractions, decimals and $x$ on both sides.',
          'Use it when the equation has one answer. If there is an $x^{2}$ or an absolute value there can be two answers, and Desmos would show only one of them. Use a graph for those.',
        ],
      },
      {
        heading: 'Use graphs to find answers',
        body: [
          'Type an equation with $x$ and $y$ and Desmos draws it. Type two, and the point where they cross makes both of them true. Click a line and grey dots appear at the points that matter; click a dot to read it.',
          'A curve crosses the x-axis at its solutions, and its lowest or highest point is also a grey dot. If you cannot see what you need, press the − button at the side of the graph to zoom out.',
        ],
      },
      {
        heading: 'Let the answer choices help',
        body: [
          'If a question asks which expression is equal to another, graph the first one and then each choice. The right choice lands exactly on top.',
          'If the choices are fractions or have $\\pi$ or a root in them, type each one to see its decimal, and match it to yours.',
          'Your job is to turn the question into something to type. The Math lessons after this one show you what to type for each kind of question.',
        ],
      },
    ],
    terms: [
      { term: 'expression line', meaning: 'One row of the list on the left in Desmos. Each thing you type gets its own line.' },
      { term: '~ (tilde)', meaning: 'Typed in place of the equals sign, it tells Desmos to find the number that makes the line true.' },
      { term: '$x_1$', meaning: 'What you see when you type x1. Use it for the unknown number when you use ~.' },
      { term: 'intersection', meaning: 'The point where two graphs cross. It makes both equations true.' },
      { term: 'slider', meaning: 'A bar Desmos offers when you type a letter it does not know, such as $k$. Drag it to change the number.' },
    ],
    examples: [
      {
        problem: 'Solve $5x - 8 = 2x + 19$ with Desmos.',
        steps: [
          'Type 5x1-8~2x1+19. The line shows $5x_1 - 8 \\sim 2x_1 + 19$.',
          'Look under the line. Desmos shows $x_1 = 9$.',
          'Check it: type $5(9) - 8$ and $2(9) + 19$. Both show 37.',
        ],
        answer: '$x = 9$',
      },
      {
        problem: 'Where do the lines $x + y = 7$ and $y = 2x + 1$ cross?',
        steps: [
          'Type $x + y = 7$ on line 1.',
          'Type $y = 2x + 1$ on line 2.',
          'Click the point where the two lines cross. Desmos shows $(2, 5)$.',
        ],
        answer: '$(2, 5)$',
      },
    ],
    check: [
      {
        prompt: 'You want Desmos to solve $4x + 9 = 33$. What do you type?',
        choices: ['4x+9', '4x1+9~33', '4+9=33', 'x=4+9~33'],
        answer: 1,
        why: 'Type the whole equation with x1 for the unknown and ~ for the equals sign. Desmos then shows $x_1 = 6$ under the line.',
      },
      {
        prompt: 'Use Desmos to solve $\\frac{x}{6} + 4 = 11$. What is $x$?',
        choices: ['7', '90', '15', '42'],
        answer: 3,
        why: 'Type x1/6, press the right arrow to leave the fraction, then type +4~11. Desmos shows $x_1 = 42$. Check: $42 / 6 + 4 = 7 + 4 = 11$.',
      },
      {
        prompt: 'You graph two lines and click the point where they cross. Desmos shows $(3, -2)$. What does that tell you?',
        choices: ['$x = 3$ and $y = -2$ make both equations true', 'The slopes of the lines are 3 and $-2$', 'The equations have no solution', '$x = -2$ and $y = 3$ make both equations true'],
        answer: 0,
        why: 'A crossing point lies on both lines, so it makes both equations true. The first number is $x$ and the second number is $y$.',
      },
      {
        prompt: 'Why should you graph $x^{2} - 5x + 6 = 0$ and not use ~ on it?',
        choices: ['Desmos cannot draw curves', 'The ~ key only works with whole numbers', 'It has two solutions, and ~ shows only one of them', 'It has no solutions at all'],
        answer: 2,
        why: 'The curve crosses the x-axis at 2 and at 3, so there are two solutions. The graph shows both, while ~ stops at one of them.',
      },
    ],
  },
  {
    id: 'b-lin1-expressions',
    kind: 'basics',
    section: 'math',
    domain: 'Algebra',
    skill: 'Linear equations in 1 variable',
    title: 'Letters that stand for numbers',
    idea: 'Algebra uses letters for numbers you do not know yet. After this lesson you can read an expression such as $3x + 5$, find its value for any $x$, and tidy it up by combining like terms and clearing parentheses.',
    sections: [
      {
        heading: 'A variable is a number in disguise',
        body: [
          'A variable is a letter, such as $x$, that stands for a number. $x + 5$ means "some number, plus 5." If $x$ is 2, then $x + 5$ is 7; if $x$ is 10, it is 15.',
          'A number written right next to a letter means multiply: $3x$ means $3 \\times x$. A fraction bar means divide: $\\frac{x}{4}$ means $x \\div 4$. Two letters side by side multiply too: $xy$ means $x \\times y$.',
          'An expression is any mix of numbers, letters and operations with no equals sign, such as $3x + 5$. The pieces joined by $+$ or $-$ are its terms: $3x + 5$ has the terms $3x$ and 5. The number in front of a letter (3 here) is its coefficient, and a term with no letter (5 here) is a constant.',
        ],
      },
      {
        heading: 'Finding the value of an expression',
        body: [
          'To evaluate an expression, put the number in place of the letter, inside parentheses, then work it out in the usual order: parentheses, exponents, multiplying and dividing, then adding and subtracting.',
          'If $x = 4$, then $3x + 5 = 3(4) + 5 = 12 + 5 = 17$. If $x = -2$, then $3x + 5 = 3(-2) + 5 = -6 + 5 = -1$. The parentheses keep the minus sign attached to its number.',
        ],
      },
      {
        heading: 'Combining like terms',
        body: [
          'Like terms have exactly the same letter part: $4x$ and $2x$ are like terms, and so are 7 and 3. Combine like terms by adding or subtracting their coefficients: $4x + 2x = 6x$, because four of something plus two more of the same thing is six of it.',
          'Unlike terms stay apart. $4x + 3$ cannot become $7x$, because 3 is not a number of $x$s. A letter on its own has coefficient 1, so $x + x = 2x$ and $5x - x = 4x$.',
        ],
      },
      {
        heading: 'Clearing parentheses',
        body: [
          'A number outside parentheses multiplies everything inside them. This is called distributing: $3(x + 4) = 3x + 12$, not $3x + 4$.',
          'Watch the signs. A minus sign in front of parentheses multiplies each term inside by $-1$: $-(x - 6) = -x + 6$, and $-2(x - 5) = -2x + 10$.',
        ],
      },
    ],
    terms: [
      { term: 'variable', meaning: 'A letter that stands for a number.' },
      { term: 'expression', meaning: 'Numbers, letters and operations with no equals sign, such as $3x + 5$.' },
      { term: 'term', meaning: 'One piece of an expression, separated from the others by $+$ or $-$.' },
      { term: 'coefficient', meaning: 'The number multiplying a variable: 3 in $3x$.' },
      { term: 'constant', meaning: 'A term with no variable, such as the 5 in $3x + 5$.' },
      { term: 'like terms', meaning: 'Terms with the same letter part, such as $4x$ and $2x$. Only like terms can be combined.' },
      { term: 'distribute', meaning: 'Multiply a number outside parentheses by each term inside them.' },
    ],
    examples: [
      {
        problem: 'Simplify $2(x + 3) + 4x - 1$.',
        steps: [
          'Clear the parentheses: $2(x + 3) = 2x + 6$, so the expression is $2x + 6 + 4x - 1$.',
          'Find the like terms: the $x$ terms are $2x$ and $4x$; the constants are 6 and $-1$.',
          'Combine each group: $2x + 4x = 6x$ and $6 - 1 = 5$.',
        ],
        answer: '$6x + 5$',
      },
      {
        problem: 'Find the value of $5 - 2x$ when $x = -3$.',
        steps: [
          'Put $-3$ in place of $x$, inside parentheses: $5 - 2(-3)$.',
          'Multiply first: $2(-3) = -6$, so this is $5 - (-6)$.',
          'Subtracting a negative is the same as adding: $5 + 6 = 11$.',
        ],
        answer: '11',
      },
    ],
    check: [
      {
        prompt: 'What is the value of $4x - 7$ when $x = 3$?',
        choices: ['5', '19', '-5', '36'],
        answer: 0,
        why: '$4x$ means $4 \\times 3 = 12$, and $12 - 7 = 5$. Getting 36 comes from reading $4x$ as the two digits 4 and 3 (43) instead of 4 times 3.',
      },
      {
        prompt: 'Which expression is equivalent to $2(x + 4) + x$?',
        choices: ['$3x + 4$', '$3x + 8$', '$2x + 9$', '$11x$'],
        answer: 1,
        why: 'Distribute first: $2(x + 4) = 2x + 8$. Then add the like terms $2x$ and $x$ to get $3x$, leaving $3x + 8$. $3x + 4$ forgets to multiply the 4 by 2.',
      },
      {
        prompt: 'Which expression is equivalent to $5x + 2 - 3x$?',
        choices: ['$4x$', '$8x + 2$', '$2x + 2$', '$2x$'],
        answer: 2,
        why: 'The like terms are $5x$ and $-3x$, which make $2x$. The constant 2 has nothing to combine with, so it stays: $2x + 2$. $4x$ wrongly adds the constant to the $x$ terms.',
      },
      {
        prompt: 'Which expression is equivalent to $-2(x - 5)$?',
        choices: ['$-2x - 10$', '$-2x + 5$', '$2x - 10$', '$-2x + 10$'],
        answer: 3,
        why: 'Multiply each term inside by $-2$: $-2 \\times x = -2x$ and $-2 \\times (-5) = +10$. A negative times a negative is positive, which is why it is $+10$, not $-10$.',
      },
    ],
  },
  {
    id: 'b-lin1-solving',
    kind: 'basics',
    section: 'math',
    domain: 'Algebra',
    skill: 'Linear equations in 1 variable',
    title: 'Solving an equation',
    idea: 'An equation says two amounts are equal. After this lesson you can solve a linear equation by doing the same thing to both sides, check your answer by putting it back in, and turn a simple word problem into an equation.',
    sections: [
      {
        heading: 'An equation is a balance',
        body: [
          'An equation is two expressions joined by an equals sign, such as $2x + 3 = 11$. It says both sides have the same value. To solve it is to find the value of the variable that makes it true. That value is the solution, and it is said to satisfy the equation.',
          'Picture a balance scale with its two sides level. Add 5 to one side only and it tips; add 5 to both sides and it stays level. So the rule of solving is: whatever you do to one side, do to the other. You may add, subtract, multiply or divide both sides by the same number, but never divide by 0.',
          'This unit is about linear equations, where the variable is only multiplied by numbers: never by itself, and never on the bottom of a fraction. $2x + 3 = 11$ is linear, but an equation with $x^2$ (which means $x \\times x$) or $\\frac{1}{x}$ in it is not.',
        ],
      },
      {
        heading: 'Undo what was done to the variable',
        body: [
          'To get the variable alone, undo what was done to it, in reverse order. Subtracting undoes adding, and dividing undoes multiplying.',
          'Solve $2x + 3 = 11$. Here $x$ was multiplied by 2, then 3 was added. Undo the adding first: subtract 3 from both sides to get $2x = 8$. Then undo the multiplying: divide both sides by 2 to get $x = 4$.',
          'In $\\frac{x}{5} = 3$, $x$ was divided by 5, so multiply both sides by 5: $x = 15$. In $-x = 7$, the coefficient of $x$ is $-1$, so divide both sides by $-1$: $x = -7$.',
        ],
      },
      {
        heading: 'Variables on both sides, and parentheses',
        body: [
          'First tidy each side: distribute to clear parentheses, and combine like terms. Then get the variable terms on one side by adding or subtracting a variable term on both sides, and finish as before.',
          'Solve $3(x - 2) = x + 8$. Distribute: $3x - 6 = x + 8$. Subtract $x$ from both sides: $2x - 6 = 8$. Add 6 to both sides: $2x = 14$. Divide both sides by 2: $x = 7$.',
          'Distributing also works backward: $3x + 15 = 3(x + 5)$. This is called factoring out the 3. It helps when a question asks for an expression instead of $x$. If $3x + 15 = 24$, then $3(x + 5) = 24$, and dividing both sides by 3 gives $x + 5 = 8$ in one step.',
          'Sometimes the variable terms cancel. If what is left is false, such as $4 = 9$, no value works: the equation has no solution. If it is always true, such as $4 = 4$, every value works: there are infinitely many solutions.',
        ],
      },
      {
        heading: 'Check by substituting',
        body: [
          'To substitute is to put a number in place of a variable. To check a solution, substitute it into the original equation, not one of your later lines, and work out each side on its own. If the sides match, the solution is right.',
          'Check $x = 7$ in $3(x - 2) = x + 8$. Left side: $3(7 - 2) = 3(5) = 15$. Right side: $7 + 8 = 15$. They match. Had you got $x = 5$, the sides would be 9 and 13, a sign of a slip.',
        ],
      },
      {
        heading: 'Turning words into an equation',
        body: [
          'To turn words into an equation, choose a letter for the unknown number, write each phrase as math, and put an equals sign between the two equal amounts. "Per" and "each" mean multiply, "plus" and "more than" mean add, and "less than" subtracts in reverse order: 4 less than $n$ is $n - 4$.',
          'A taxi charges a \\$5 fee plus \\$2 per mile, and a ride cost \\$21. Let $m$ be the number of miles. The miles cost $2m$ dollars and the fee is paid once, so $5 + 2m = 21$. Subtract 5 from both sides: $2m = 16$. Divide both sides by 2: $m = 8$ miles.',
          'Do not divide the whole total by the rate: $21 \\div 2 = 10.5$ miles forgets the fee. Take away the one-time amount first.',
        ],
      },
    ],
    terms: [
      { term: 'equation', meaning: 'Two expressions joined by an equals sign, such as $2x + 3 = 11$.' },
      { term: 'solution', meaning: 'A value of the variable that makes an equation true.' },
      { term: 'satisfy', meaning: 'A value satisfies an equation when putting it in place of the variable makes the equation true.' },
      { term: 'linear equation', meaning: 'An equation in which the variable is only multiplied by numbers, never by itself or on the bottom of a fraction.' },
      { term: 'substitute', meaning: 'Put a number in place of a variable.' },
      { term: 'factor out', meaning: 'Distribute backward: rewrite $3x + 15$ as $3(x + 5)$.' },
      { term: 'no solution', meaning: 'No value works: the variable terms cancel and leave something false, such as $4 = 9$.' },
      { term: 'per', meaning: 'For each. \\$2 per mile for $m$ miles is $2m$ dollars.' },
    ],
    examples: [
      {
        problem: 'Solve $5x - 4 = 2x + 11$.',
        steps: [
          'The variable is on both sides. Subtract $2x$ from both sides: $3x - 4 = 11$.',
          'Add 4 to both sides: $3x = 15$.',
          'Divide both sides by 3: $x = 5$.',
          'Check in the original equation: the left side is $5(5) - 4 = 21$ and the right side is $2(5) + 11 = 21$. They match.',
        ],
        answer: '$x = 5$',
      },
      {
        problem: 'Solve $4 - 2(x + 1) = 10$.',
        steps: [
          'Distribute the $-2$ to both terms in the parentheses: $-2(x + 1) = -2x - 2$, so the equation is $4 - 2x - 2 = 10$.',
          'Combine the constants on the left: $4 - 2 = 2$, so $2 - 2x = 10$.',
          'Subtract 2 from both sides: $-2x = 8$.',
          'Divide both sides by $-2$: $x = -4$.',
          'Check: $4 - 2(-4 + 1) = 4 - 2(-3) = 4 + 6 = 10$. It matches.',
        ],
        answer: '$x = -4$',
      },
      {
        problem: 'A phone plan costs \\$15 a month plus \\$0.10 per text message. One month the bill was \\$23. How many texts were sent?',
        steps: [
          'Let $t$ be the number of texts. The texts cost $0.10t$ dollars, and the \\$15 is paid once.',
          'Write the equation: $15 + 0.10t = 23$.',
          'Subtract 15 from both sides: $0.10t = 8$.',
          'Divide both sides by 0.10: $t = 80$.',
          'Check: $15 + 0.10(80) = 15 + 8 = 23$.',
        ],
        answer: '80 texts',
      },
    ],
    check: [
      {
        prompt: 'What value of $x$ satisfies $3x + 7 = 22$?',
        choices: ['15', '$\\frac{29}{3}$', '5', '$\\frac{1}{3}$'],
        answer: 2,
        why: 'Subtract 7 from both sides to get $3x = 15$, then divide both sides by 3 to get $x = 5$. Answering 15 stops one step early, before undoing the multiplication by 3.',
      },
      {
        prompt: 'What is the solution to $2(x + 3) = 5x - 9$?',
        choices: ['5', '4', '$-1$', '$\\frac{15}{7}$'],
        answer: 0,
        why: 'Distribute first: $2x + 6 = 5x - 9$. Subtract $2x$ from both sides to get $6 = 3x - 9$, add 9 to get $15 = 3x$, and divide by 3: $x = 5$. Getting 4 comes from writing $2(x + 3)$ as $2x + 3$, which forgets to multiply the 3 by 2.',
      },
      {
        prompt: 'A student solves $4(x - 1) = 2x + 6$ and gets $x = 5$. What happens when you check this by substituting?',
        choices: [
          'Both sides equal 16, so the solution is $x = 16$.',
          'The left side is 19 and the right side is 16, so $x = 5$ is wrong.',
          'The left side is 16 and the right side is 31, so $x = 5$ is wrong.',
          'Both sides equal 16, so $x = 5$ is correct.',
        ],
        answer: 3,
        why: 'Left side: $4(5 - 1) = 4(4) = 16$. Right side: $2(5) + 6 = 16$. They match, so $x = 5$ is correct; 16 is the value of each side, not the solution, and a left side of 19 comes from forgetting to multiply the 1 by 4.',
      },
      {
        prompt: 'A plumber charges a \\$40 fee for a visit plus \\$25 per hour. One visit cost \\$140 in all. Which equation can you solve to find the number of hours, $h$?',
        choices: ['$25 + 40h = 140$', '$40 + 25h = 140$', '$65h = 140$', '$25h = 140$'],
        answer: 1,
        why: 'The fee is paid once, so 40 is added once, and "per hour" means 25 for each hour: $25h$. So $40 + 25h = 140$, which gives $h = 4$. $25 + 40h = 140$ swaps the fee and the hourly rate.',
      },
    ],
  },
  {
    id: 'b-lin2-plane',
    kind: 'basics',
    section: 'math',
    domain: 'Algebra',
    skill: 'Linear equations in 2 variables',
    title: 'Points and graphs on the coordinate plane',
    idea: 'An equation in $x$ and $y$ has many solutions, and each one is a point. After this lesson you can plot points, test whether a pair of numbers solves an equation, find a missing value, and read a graph as the picture of every solution.',
    sections: [
      {
        heading: 'Two number lines make a plane',
        body: [
          'The coordinate plane is a flat grid built from two number lines that cross at 0. The horizontal one, running left to right, is the $x$-axis. The vertical one, running up and down, is the $y$-axis. The point where they cross is the origin. The SAT calls this grid the $xy$-plane.',
          'On the $x$-axis, positive numbers are to the right of the origin and negative numbers are to the left. On the $y$-axis, positive numbers are above the origin and negative numbers are below.',
        ],
      },
      {
        heading: 'Ordered pairs name points',
        body: [
          'Every point has an address written as an ordered pair $(x, y)$. The first number is the $x$-coordinate: how far to go right (positive) or left (negative) from the origin. The second number is the $y$-coordinate: how far to go up (positive) or down (negative). The origin is $(0, 0)$.',
          'To plot $(3, 2)$, start at the origin, go 3 right, then 2 up. To plot $(-4, -1)$, go 4 left, then 1 down. A point with a 0 sits on an axis: $(0, -3)$ is on the $y$-axis, 3 below the origin. Order matters, which is why the pair is called ordered: $(3, 2)$ and $(2, 3)$ are different points.',
        ],
        figure: {
          type: 'graph',
          alt: 'A coordinate plane with the points (3, 2), (2, 3), (−4, −1) and (0, −3) plotted and labeled.',
          x: { min: -5, max: 5, step: 1 },
          y: { min: -5, max: 5, step: 1 },
          points: [
            { at: [3, 2], label: '(3, 2)', dir: [1, -0.4] },
            { at: [2, 3], label: '(2, 3)', dir: [-0.6, 1] },
            { at: [-4, -1], label: '(−4, −1)', dir: [0.3, 1] },
            { at: [0, -3], label: '(0, −3)', dir: [1, -0.3] },
          ],
        },
      },
      {
        heading: 'A solution is a pair of numbers',
        body: [
          'An equation can have two variables, such as $2x + 3y = 12$. Recall that to substitute is to put a number in place of a variable. A solution of this equation is an ordered pair $(x, y)$ that makes it true when you substitute both of its numbers: the first for $x$ and the second for $y$.',
          'Test $(3, 2)$: $2(3) + 3(2) = 6 + 6 = 12$. True, so $(3, 2)$ is a solution. Test $(1, 4)$: $2(1) + 3(4) = 2 + 12 = 14$, not 12, so $(1, 4)$ is not a solution.',
          'This equation has many solutions, such as $(0, 4)$, $(3, 2)$ and $(6, 0)$. If you know one coordinate, substitute it and solve for the other, just as you solved equations before. If $x = 9$, then $2(9) + 3y = 12$, so $18 + 3y = 12$, then $3y = -6$ and $y = -2$. The solution is $(9, -2)$.',
        ],
      },
      {
        heading: 'The graph shows every solution',
        body: [
          'Plot every solution of an equation and the points form a picture called the graph of the equation. When $x$ and $y$ are only multiplied by numbers, as in $2x + 3y = 12$, the solutions line up in a straight line. That is why these are called linear equations.',
          'Every point on the line is a solution, and every solution is on the line. A point off the line, such as $(1, 4)$, is not a solution.',
        ],
        figure: {
          type: 'graph',
          alt: 'The line 2x + 3y = 12 passing through the labeled points (0, 4), (3, 2) and (6, 0), with the point (1, 4) above the line.',
          x: { min: -2, max: 8, step: 1 },
          y: { min: -2, max: 6, step: 1 },
          lines: [{ m: -2 / 3, b: 4 }],
          points: [
            { at: [0, 4], label: '(0, 4)', dir: [-1, -0.6] },
            { at: [3, 2], label: '(3, 2)', dir: [-0.5, -1] },
            { at: [6, 0], label: '(6, 0)', dir: [0.6, 1] },
            { at: [1, 4], label: '(1, 4)', dir: [0.6, 1], open: true },
          ],
        },
      },
    ],
    terms: [
      { term: 'coordinate plane', meaning: 'A flat grid made of two number lines, the $x$-axis and the $y$-axis, crossing at 0. The SAT calls it the $xy$-plane.' },
      { term: 'horizontal', meaning: 'Running left to right, like the horizon.' },
      { term: 'vertical', meaning: 'Running straight up and down.' },
      { term: 'x-axis', meaning: 'The horizontal number line of the coordinate plane.' },
      { term: 'y-axis', meaning: 'The vertical number line of the coordinate plane.' },
      { term: 'origin', meaning: 'The point $(0, 0)$, where the two axes cross.' },
      { term: 'ordered pair', meaning: 'Two numbers $(x, y)$ that name a point: left or right first, then up or down.' },
      { term: 'coordinates', meaning: 'The two numbers in an ordered pair: the $x$-coordinate and the $y$-coordinate.' },
      { term: 'solution of an equation in x and y', meaning: 'An ordered pair that makes the equation true.' },
      { term: 'graph of an equation', meaning: 'The picture made by plotting every solution of the equation.' },
    ],
    examples: [
      {
        problem: 'Is $(4, -1)$ a solution of $3x + 2y = 10$?',
        steps: [
          'The pair says $x = 4$ and $y = -1$.',
          'Substitute both: $3(4) + 2(-1) = 12 - 2 = 10$.',
          'The left side is 10, the same as the right side, so the equation is true.',
        ],
        answer: 'Yes, $(4, -1)$ is a solution.',
      },
      {
        problem: 'A shop sells pens for \\$2 each and notebooks for \\$5 each. The equation $2x + 5y = 40$ says the shop took in \\$40, where $x$ is the number of pens sold and $y$ is the number of notebooks sold. If 5 pens were sold, how many notebooks were sold?',
        steps: [
          'Each term is a price times a count: $2x$ is the money from pens and $5y$ is the money from notebooks.',
          'Substitute $x = 5$: $2(5) + 5y = 40$, so $10 + 5y = 40$.',
          'Subtract 10 from both sides: $5y = 30$.',
          'Divide both sides by 5: $y = 6$.',
          'The question asks for a count of notebooks, so the answer is 6, not the \\$30 they brought in.',
        ],
        answer: '6 notebooks',
      },
    ],
    check: [
      {
        prompt: 'What are the coordinates of point $P$ in the graph?',
        figure: {
          type: 'graph',
          alt: 'A coordinate plane from −5 to 5 on both axes with one point, P, plotted to the left of the y-axis and above the x-axis.',
          x: { min: -5, max: 5, step: 1 },
          y: { min: -5, max: 5, step: 1 },
          points: [{ at: [-3, 2], label: 'P' }],
        },
        choices: ['$(2, -3)$', '$(-3, 2)$', '$(3, 2)$', '$(-3, -2)$'],
        answer: 1,
        why: 'From the origin, $P$ is 3 to the left, so $x = -3$, and 2 up, so $y = 2$. The $x$-coordinate always comes first, so $(2, -3)$ has the numbers in the wrong order.',
      },
      {
        prompt: 'Which ordered pair $(x, y)$ is a solution of $2x + y = 11$?',
        choices: ['$(3, 4)$', '$(5, 6)$', '$(11, 0)$', '$(4, 3)$'],
        answer: 3,
        why: 'Substitute both numbers: $2(4) + 3 = 8 + 3 = 11$, which is true. $(3, 4)$ uses the same numbers in the wrong order and gives $2(3) + 4 = 10$, not 11.',
      },
      {
        prompt: 'The point $(x, 2)$ is a solution of $3x + 4y = 20$. What is the value of $x$?',
        choices: ['4', '12', '$\\frac{28}{3}$', '$\\frac{7}{2}$'],
        answer: 0,
        why: 'The pair says $y = 2$, so substitute it for $y$: $3x + 8 = 20$, then $3x = 12$ and $x = 4$. $\\frac{7}{2}$ comes from putting the 2 in for $x$ instead of $y$.',
      },
      {
        prompt: 'The point $(5, 1)$ lies on the graph of a linear equation in $x$ and $y$. Which statement must be true?',
        choices: [
          'The point $(1, 5)$ is also on the graph.',
          'The pair $(5, 1)$ is the only solution of the equation.',
          'Substituting $x = 5$ and $y = 1$ makes the equation true.',
          'The graph crosses the $x$-axis at 5.',
        ],
        answer: 2,
        why: 'The graph is made of exactly the solutions, so a point on it makes the equation true. $(1, 5)$ is a different point, because the order of an ordered pair matters.',
      },
    ],
  },
  {
    id: 'b-lin2-slope',
    kind: 'basics',
    section: 'math',
    domain: 'Algebra',
    skill: 'Linear equations in 2 variables',
    title: 'Slope and slope-intercept form',
    idea: 'Slope measures how steep a line is and which way it tilts. After this lesson you can find a slope from a graph or from two points, read the slope and $y$-intercept from $y = mx + b$, and rewrite an equation such as $3x + 2y = 8$ into that form.',
    sections: [
      {
        heading: 'Slope is rise over run',
        body: [
          'From the last lesson, the graph of an equation such as $2x + 3y = 12$ is a straight line. Slope measures how steep a line is.',
          'Move along a line from one point to another. The run is how far you move to the right. The rise is how far you move up; moving down counts as a negative rise. The slope is the rise divided by the run: $\\text{slope} = \\frac{\\text{rise}}{\\text{run}}$. On a straight line you get the same slope from any two points.',
          'A slope of 2 means up 2 for every 1 to the right. A slope of $\\frac{2}{3}$ means up 2 for every 3 to the right, as in the graph. A slope of $-3$ means down 3 for every 1 to the right.',
        ],
        figure: {
          type: 'graph',
          alt: 'The line through (0, 1) and (3, 3), with a dashed step from (0, 1) going 3 units right and then 2 units up, labeled run 3 and rise 2.',
          x: { min: -2, max: 6, step: 1 },
          y: { min: -2, max: 5, step: 1 },
          lines: [{ m: 2 / 3, b: 1 }],
          segments: [
            { from: [0, 1], to: [3, 1], dashed: true },
            { from: [3, 1], to: [3, 3], dashed: true },
          ],
          points: [
            { at: [0, 1], label: '(0, 1)', dir: [-1, 0.6] },
            { at: [3, 3], label: '(3, 3)', dir: [-0.7, 1] },
          ],
          texts: [
            { at: [1.5, 1], text: 'run 3', dir: [0, -1] },
            { at: [3, 2], text: 'rise 2', dir: [1, 0] },
          ],
        },
      },
      {
        heading: 'Slope from two points',
        body: [
          'You can find a slope without a graph. The rise is the change in $y$ and the run is the change in $x$. For the points $(x_1, y_1)$ and $(x_2, y_2)$, the slope is $m = \\frac{y_2 - y_1}{x_2 - x_1}$. The letter $m$ is the usual name for slope, and the small 1 and 2 written low are only labels for the first and second point.',
          'For $(1, 2)$ and $(4, 11)$: $m = \\frac{11 - 2}{4 - 1} = \\frac{9}{3} = 3$. For $(-2, 5)$ and $(2, -3)$: $m = \\frac{-3 - 5}{2 - (-2)} = \\frac{-8}{4} = -2$.',
          'Put the change in $y$ on top, not the change in $x$. And subtract in the same order on top and bottom, or the sign comes out wrong.',
        ],
      },
      {
        heading: 'Four kinds of slope',
        body: [
          'Read a line from left to right. The sign of its slope tells you which way it tilts, and the bigger the number without its sign, the steeper the line: a slope of 5 or $-5$ is steeper than a slope of 1 or $-1$.',
        ],
        list: [
          'Positive slope: the line rises.',
          'Negative slope: the line falls.',
          'Zero slope: the line is horizontal (flat). Every point on it has the same $y$, so the rise is 0. Its equation looks like $y = 4$.',
          'Undefined slope: the line is vertical (straight up and down). Every point on it has the same $x$, so the run is 0, and you cannot divide by 0. Its equation looks like $x = -2$.',
        ],
      },
      {
        heading: 'Intercepts and slope-intercept form',
        body: [
          'The $y$-intercept is the point where a line crosses the $y$-axis. Every point on the $y$-axis has $x = 0$, so the $y$-intercept looks like $(0, b)$. In the same way, the $x$-intercept is where a line crosses the $x$-axis, where $y = 0$.',
          'Any line that is not vertical can be written as $y = mx + b$, where $m$ is the slope and the line crosses the $y$-axis at $(0, b)$. This is called slope-intercept form. In $y = 3x - 4$ the slope is 3 and the line crosses the $y$-axis at $(0, -4)$. In $y = -x + 6$ the slope is $-1$, since $-x$ means $-1 \\times x$.',
          'Why: put $x = 0$ into $y = mx + b$ and you get $y = b$, the crossing point. Each step of 1 to the right adds $m$ to $y$.',
          'If you know the slope and one point, put both into $y = mx + b$ and solve for $b$. For slope 2 through $(3, 1)$: $1 = 2(3) + b$, so $1 = 6 + b$ and $b = -5$. The line is $y = 2x - 5$.',
        ],
      },
      {
        heading: 'Rewriting standard form',
        body: [
          'An equation such as $3x + 2y = 8$, with both variables on one side, is in standard form, $Ax + By = C$. To find its slope, solve for $y$: do the same thing to both sides until $y$ is alone.',
          'Subtract $3x$ from both sides: $2y = -3x + 8$. Divide every term by 2: $y = -\\frac{3}{2}x + 4$. The slope is $-\\frac{3}{2}$, and the line crosses the $y$-axis at $(0, 4)$.',
          'Divide every term by the number in front of $y$, not just one of them. And keep the sign: $3x$ on the left becomes $-3x$ on the right.',
        ],
      },
    ],
    terms: [
      { term: 'slope', meaning: 'How steep a line is: rise divided by run. Its usual letter is $m$.' },
      { term: 'rise', meaning: 'The change in $y$ between two points on a line; negative when the line goes down.' },
      { term: 'run', meaning: 'The change in $x$ between the same two points.' },
      { term: 'y-intercept', meaning: 'The point where a line crosses the $y$-axis, $(0, b)$.' },
      { term: 'x-intercept', meaning: 'The point where a line crosses the $x$-axis, where $y = 0$.' },
      { term: 'slope-intercept form', meaning: '$y = mx + b$: slope $m$, crossing the $y$-axis at $(0, b)$.' },
      { term: 'standard form', meaning: '$Ax + By = C$, with both variables on one side.' },
      { term: 'horizontal line', meaning: 'A flat line such as $y = 4$. Its slope is 0.' },
      { term: 'vertical line', meaning: 'An up-and-down line such as $x = -2$. Its slope is undefined.' },
      { term: 'undefined', meaning: 'Not a number at all. A vertical line has undefined slope because its run is 0, and you cannot divide by 0.' },
    ],
    examples: [
      {
        problem: 'Find the slope of the line through $(-1, 7)$ and $(3, -1)$.',
        steps: [
          'Call $(-1, 7)$ the first point and $(3, -1)$ the second.',
          'Change in $y$: $-1 - 7 = -8$.',
          'Change in $x$, in the same order: $3 - (-1) = 4$.',
          'Slope: $\\frac{-8}{4} = -2$. It is negative, so the line falls from left to right.',
        ],
        answer: '$-2$',
      },
      {
        problem: 'Write $4x - 2y = 6$ in slope-intercept form, and give the slope and the $y$-intercept.',
        steps: [
          'Subtract $4x$ from both sides: $-2y = -4x + 6$.',
          'Divide every term by $-2$: $y = 2x - 3$.',
          'The number multiplying $x$ is the slope: 2.',
          'The constant is $-3$, so the line crosses the $y$-axis at $(0, -3)$.',
          'Check with the original equation: at $(0, -3)$, $4(0) - 2(-3) = 6$. True.',
        ],
        answer: '$y = 2x - 3$: slope 2, $y$-intercept $(0, -3)$',
      },
      {
        problem: 'Write the equation of the line in the graph.',
        figure: {
          type: 'graph',
          alt: 'A line falling from left to right through the marked points (0, 3) and (4, 1).',
          x: { min: -2, max: 8, step: 1 },
          y: { min: -2, max: 5, step: 1 },
          lines: [{ m: -0.5, b: 3 }],
          points: [
            { at: [0, 3], label: '(0, 3)', dir: [-1, -0.6] },
            { at: [4, 1], label: '(4, 1)', dir: [-0.4, -1] },
          ],
        },
        steps: [
          'Find two points where the line passes exactly through grid corners: $(0, 3)$ and $(4, 1)$.',
          'From $(0, 3)$ to $(4, 1)$ you go 4 right and 2 down: the run is 4 and the rise is $-2$.',
          'Slope: $\\frac{-2}{4} = -\\frac{1}{2}$. The line falls, so a negative slope makes sense.',
          'The line crosses the $y$-axis at $(0, 3)$, so $b = 3$.',
          'Put the slope and $b$ into $y = mx + b$.',
        ],
        answer: '$y = -\\frac{1}{2}x + 3$',
      },
    ],
    check: [
      {
        prompt: 'What is the slope of the line through $(2, 3)$ and $(6, 11)$?',
        choices: ['$\\frac{1}{2}$', '$-2$', '$\\frac{11}{6}$', '2'],
        answer: 3,
        why: 'Change in $y$: $11 - 3 = 8$. Change in $x$: $6 - 2 = 4$. The slope is $\\frac{8}{4} = 2$; $\\frac{1}{2}$ puts the change in $x$ on top, run over rise instead of rise over run.',
      },
      {
        prompt: 'What are the slope and the $y$-intercept of the line $y = -4x + 7$?',
        choices: [
          'Slope 7, $y$-intercept $(0, -4)$',
          'Slope $-4$, $y$-intercept $(0, 7)$',
          'Slope 4, $y$-intercept $(0, 7)$',
          'Slope $-4$, $y$-intercept $(7, 0)$',
        ],
        answer: 1,
        why: 'In $y = mx + b$ the number multiplying $x$ is the slope, $-4$, and the line crosses the $y$-axis at $(0, b)$, which is $(0, 7)$. Slope 7 mixes up the two roles: 7 is the constant, not the number multiplying $x$.',
      },
      {
        prompt: 'What is the slope of the line $2x + 5y = 10$?',
        choices: ['$\\frac{2}{5}$', '$-\\frac{5}{2}$', '$-\\frac{2}{5}$', '2'],
        answer: 2,
        why: 'Subtract $2x$ from both sides, $5y = -2x + 10$, then divide every term by 5: $y = -\\frac{2}{5}x + 2$. The slope is $-\\frac{2}{5}$; $\\frac{2}{5}$ forgets that moving $2x$ to the other side makes it negative.',
      },
      {
        prompt: 'Which equation describes the line through $(3, -2)$ whose slope is undefined?',
        choices: ['$x = 3$', '$y = -2$', '$x = -2$', '$y = 3$'],
        answer: 0,
        why: 'An undefined slope means a vertical line, and every point on a vertical line has the same $x$-coordinate, here 3. So the line is $x = 3$. $y = -2$ is the horizontal line through the point, which has slope 0.',
      },
    ],
  },
  {
    id: 'b-func-notation',
    kind: 'basics',
    section: 'math',
    domain: 'Algebra',
    skill: 'Linear functions',
    title: 'Functions and f(x) notation',
    idea: 'A function turns each input into exactly one output. After this lesson you can read $f(x)$ notation, evaluate $f(3)$, find a linear function from a table, and say what its slope and starting value mean in a real situation.',
    sections: [
      {
        heading: 'Input in, output out',
        body: [
          'A function is a rule that takes in a number and gives back exactly one number. The number you put in is the input, and the number you get back is the output. The rule "multiply by 2, then add 1" turns the input 3 into the output 7.',
          'A function gets a name, usually a letter such as $f$. The rule above is written $f(x) = 2x + 1$ and read "f of $x$". The $x$ is the input and $f(x)$ is the output. These parentheses do not mean multiply: $f(x)$ is not $f$ times $x$. They hold the input.',
          'Other letters work the same way. $P(t) = 5t + 20$ is a function named $P$ whose input is $t$.',
        ],
      },
      {
        heading: 'Evaluating a function',
        body: [
          'To evaluate $f(3)$, put 3 in place of every $x$ in the rule and work it out, as you did with expressions. If $f(x) = 2x + 1$, then $f(3) = 2(3) + 1 = 7$ and $f(-4) = 2(-4) + 1 = -7$.',
          '$f(3) = 7$ says the input 3 gives the output 7. On a graph the input goes across and the output goes up, so $f(3) = 7$ is the point $(3, 7)$, and the graph of $f$ is the graph of $y = f(x)$.',
          'A question can also give the output and ask for the input. "For what $x$ is $f(x) = 15$?" means solve $2x + 1 = 15$, so $x = 7$.',
        ],
      },
      {
        heading: 'Linear functions',
        body: [
          'A linear function has the form $f(x) = mx + b$. It is the line $y = mx + b$ from the last unit, with $f(x)$ written in place of $y$. Recall that $m$ is the slope and that the line crosses the $y$-axis at $(0, b)$.',
          'For a function, the slope is also called the rate of change: how much the output changes each time the input goes up by 1. The constant $b$ equals $f(0)$, the output when the input is 0, so it is also called the starting value or initial value.',
        ],
      },
      {
        heading: 'Reading a function from a table',
        body: [
          'A table can show a function: each row pairs an input with its output. Suppose a table for a function $g$ lists the inputs 0, 1, 2 and 3 with the outputs 5, 8, 11 and 14.',
          'Each time the input goes up by 1, the output goes up by 3. When equal steps in the input always give equal changes in the output, the function is linear. Its slope is the change in output divided by the change in input: $\\frac{3}{1} = 3$. The output for input 0 is 5, so $b = 5$ and $g(x) = 3x + 5$. Check a row: $g(2) = 3(2) + 5 = 11$.',
          'If the inputs jump by more than 1, divide. Inputs 2, 4 and 6 with outputs 7, 13 and 19 go up 6 for every 2, so the slope is $\\frac{6}{2} = 3$, not 6. No row has input 0, so find $b$ from any row: $7 = 3(2) + b$, so $b = 1$.',
        ],
      },
      {
        heading: 'What slope and starting value mean',
        body: [
          'In a real situation, the slope is a rate and the constant is a starting amount. A plant is 4 centimeters tall when you buy it and grows 1.5 centimeters per week. Its height after $w$ weeks is $h(w) = 1.5w + 4$ centimeters. The 1.5 is the rate: the height goes up 1.5 centimeters each week. The 4 is the starting value: the height at week 0.',
          'A negative slope means the amount goes down. A tank holds 200 liters and drains 8 liters per minute, so the water left after $t$ minutes is $V(t) = 200 - 8t$. The rate is $-8$: the water falls by 8 liters each minute. The order of the terms does not matter; the number multiplying the input is still the slope.',
          'The usual mistake is giving a number the wrong role, such as calling 4 the growth per week. Ask: is it multiplied by the input (a rate), or added on its own (a starting amount)?',
        ],
      },
    ],
    terms: [
      { term: 'function', meaning: 'A rule that turns each input into exactly one output.' },
      { term: 'input', meaning: 'The number you put into a function, often $x$.' },
      { term: 'output', meaning: 'The number a function gives back, written $f(x)$.' },
      { term: 'f(x)', meaning: 'Read "f of $x$": the output of the function $f$ for the input $x$. It does not mean $f$ times $x$.' },
      { term: 'evaluate', meaning: 'Find the output for a given input by putting the input into the rule.' },
      { term: 'linear function', meaning: 'A function of the form $f(x) = mx + b$. Its graph is a line.' },
      { term: 'rate of change', meaning: 'The slope $m$: how much the output changes when the input goes up by 1.' },
      { term: 'starting value', meaning: 'The constant $b$, equal to $f(0)$: the output when the input is 0. Also called the initial value.' },
    ],
    examples: [
      {
        problem: 'If $f(x) = 5 - 3x$, what is $f(-2)$?',
        steps: [
          'Put $-2$ in place of $x$, inside parentheses: $f(-2) = 5 - 3(-2)$.',
          'Multiply first: $3(-2) = -6$, so this is $5 - (-6)$.',
          'Subtracting a negative is the same as adding: $5 + 6 = 11$.',
        ],
        answer: '$f(-2) = 11$',
      },
      {
        problem: 'A table for a linear function $f$ lists the inputs 1, 3 and 5 with the outputs 4, 10 and 16. Write the rule for $f$.',
        steps: [
          'From input 1 to input 3, the output goes from 4 to 10. Slope: $\\frac{10 - 4}{3 - 1} = \\frac{6}{2} = 3$.',
          'Check the next pair of rows: $\\frac{16 - 10}{5 - 3} = \\frac{6}{2} = 3$ again, so the slope stays the same.',
          'Use a row to find $b$: $4 = 3(1) + b$, so $b = 1$.',
          'Check the last row: $f(5) = 3(5) + 1 = 16$.',
        ],
        answer: '$f(x) = 3x + 1$',
      },
      {
        problem: 'A gym charges $C(m) = 30m + 50$ dollars for $m$ months of membership. What do the 30 and the 50 mean?',
        steps: [
          '30 multiplies the input $m$, so it is the rate: the cost goes up \\$30 for each month.',
          '50 is added on its own, so it is the starting value: $C(0) = 50$.',
          'A cost of \\$50 for 0 months is a one-time joining fee.',
        ],
        answer: '\\$30 per month, plus a one-time \\$50 fee',
      },
    ],
    check: [
      {
        prompt: 'If $f(x) = 4x - 3$, what is $f(5)$?',
        choices: ['17', '2', '23', '42'],
        answer: 0,
        why: 'Put 5 in place of $x$: $f(5) = 4(5) - 3 = 20 - 3 = 17$. The choice 2 solves $4x - 3 = 5$, which treats 5 as the output instead of the input.',
      },
      {
        prompt: 'A table for a linear function $g$ lists the inputs 0, 2 and 4 with the outputs 7, 11 and 15. Which rule defines $g$?',
        choices: ['$g(x) = 4x + 7$', '$g(x) = 7x + 2$', '$g(x) = 2x + 7$', '$g(x) = 2x + 11$'],
        answer: 2,
        why: 'The output goes up 4 each time the input goes up 2, so the slope is $\\frac{4}{2} = 2$, and the output for input 0 is 7, so $b = 7$. $g(x) = 4x + 7$ uses the change in output as the slope without dividing by the change in input.',
      },
      {
        prompt: 'A taxi ride of $m$ miles costs $T(m) = 2.5m + 4$ dollars. What does the 4 mean?',
        choices: [
          'Each mile adds \\$4 to the cost.',
          'A ride of 0 miles would cost \\$4, a starting charge.',
          'The ride is 4 miles long.',
          'The whole ride costs \\$4.',
        ],
        answer: 1,
        why: 'The 4 is added on its own, so it is the starting value: $T(0) = 4$. The cost per mile is the number multiplying $m$, \\$2.50, so "each mile adds \\$4" gives the 4 the wrong role.',
      },
      {
        prompt: 'The water in a tank, in liters, is $W(t) = 300 - 12t$ after $t$ minutes. Which statement is true?',
        choices: [
          'The tank gains 12 liters each minute.',
          'The tank loses 300 liters each minute.',
          'The tank is empty after 12 minutes.',
          'The tank loses 12 liters each minute.',
        ],
        answer: 3,
        why: 'The number multiplying $t$ is $-12$, so the water changes by $-12$ liters each minute: it goes down. Reading it as a gain of 12 ignores the minus sign in front of $12t$.',
      },
    ],
  },
  {
    id: 'b-sys-basics',
    kind: 'basics',
    section: 'math',
    domain: 'Algebra',
    skill: 'Systems of two linear equations in two variables',
    title: 'Two equations at once',
    idea: 'A system is a set of equations that must all be true at once. After this lesson you can check whether an ordered pair solves a system, see the solution as the point where two lines cross, and solve a system by substitution.',
    sections: [
      {
        heading: 'What a system is',
        body: [
          'Recall that an equation in $x$ and $y$, such as $x + y = 7$, has many solutions. Each one is an ordered pair $(x, y)$, and together they form a line.',
          'A system of equations is two or more equations that must be true at the same time. On the SAT a system is usually two linear equations in $x$ and $y$, such as $y = 2x + 1$ and $x + y = 7$. A solution of the system is an ordered pair that makes both equations true.',
        ],
      },
      {
        heading: 'Checking a pair',
        body: [
          'To check a pair, substitute it into each equation. It solves the system only if both come out true.',
          'Check $(2, 5)$. First equation: $2(2) + 1 = 5$, true. Second equation: $2 + 5 = 7$, true. So $(2, 5)$ is the solution.',
          'Now check $(3, 4)$. The second equation works, since $3 + 4 = 7$. But the first gives $2(3) + 1 = 7$, not 4. Working in one equation is not enough, so $(3, 4)$ is not a solution of the system.',
        ],
      },
      {
        heading: 'The solution is where the lines cross',
        body: [
          'Each equation has a line as its graph, and the points on that line are the solutions of that equation. A point on both lines solves both equations. So the solution of the system is the point where the two lines cross, called the intersection point.',
          'The graph shows $y = 2x + 1$ and $x + y = 7$. The lines cross at $(2, 5)$, the solution you checked above.',
        ],
        figure: {
          type: 'graph',
          alt: 'The lines y = 2x + 1 and x + y = 7 crossing at the labeled point (2, 5).',
          x: { min: -1, max: 7, step: 1 },
          y: { min: -1, max: 9, step: 1 },
          lines: [
            { m: 2, b: 1, label: 'y = 2x + 1', labelX: 3.5 },
            { m: -1, b: 7, label: 'x + y = 7', labelX: 5.5, tone: 2 },
          ],
          points: [{ at: [2, 5], label: '(2, 5)', dir: [-1, 0.2] }],
        },
      },
      {
        heading: 'Solving by substitution',
        body: [
          'Reading a graph only works when the crossing point lands neatly on the grid. Substitution finds it exactly. Here are its steps, using the same system.',
        ],
        list: [
          'Find an equation that gives one variable in terms of the other, meaning written using the other. $y = 2x + 1$ gives $y$ in terms of $x$. If neither equation does, solve one of them for a variable first.',
          'Substitute: in the other equation, replace $y$ with $(2x + 1)$, in parentheses. $x + y = 7$ becomes $x + (2x + 1) = 7$. Keep the parentheses: in an equation like $3x - y = 1$ you would get $3x - (2x + 1) = 1$, and the minus sign applies to both terms.',
          'Solve that equation, which has only $x$ in it: $3x + 1 = 7$, so $3x = 6$ and $x = 2$.',
          'Put $x = 2$ into either equation to find $y$: $y = 2(2) + 1 = 5$.',
          'Write the answer as $(x, y) = (2, 5)$, with $x$ first, and check it in both equations.',
        ],
      },
      {
        heading: 'When the lines never meet',
        body: [
          'Recall that the slope of a line is how steep it is; in $y = mx + b$ it is $m$. Two lines with the same slope that cross the $y$-axis at different points are parallel: they run side by side and never meet. A system of two parallel lines has no solution.',
          'For example, $y = 2x + 1$ and $y = 2x - 3$ share no point. Substitution shows it: $2x + 1 = 2x - 3$ leaves $1 = -3$ once the $2x$ terms cancel, and that is false.',
          'If both equations describe the same line, such as $y = 2x + 1$ and $2y = 4x + 2$, every point on that line works, and the system has infinitely many solutions.',
        ],
      },
    ],
    terms: [
      { term: 'system of equations', meaning: 'Two or more equations that must be true at the same time.' },
      { term: 'solution of a system', meaning: 'An ordered pair that makes every equation in the system true.' },
      { term: 'intersection point', meaning: 'The point where two lines cross.' },
      { term: 'in terms of', meaning: '"$y$ in terms of $x$" means $y$ written using $x$, such as $y = 2x + 1$.' },
      { term: 'substitution', meaning: 'Solving a system by replacing a variable in one equation with an equal expression from the other.' },
      { term: 'parallel lines', meaning: 'Lines with the same slope that never meet. As a system, they have no solution.' },
      { term: 'infinitely many solutions', meaning: 'What a system has when both equations describe the same line.' },
    ],
    examples: [
      {
        problem: 'Solve the system $y = x - 3$ and $2x + y = 9$.',
        steps: [
          'The first equation gives $y$ in terms of $x$. Substitute $(x - 3)$ for $y$ in the second: $2x + (x - 3) = 9$.',
          'Combine like terms: $3x - 3 = 9$.',
          'Add 3 to both sides: $3x = 12$, so $x = 4$.',
          'Find $y$ from the first equation: $y = 4 - 3 = 1$.',
          'Check both: $1 = 4 - 3$ is true, and $2(4) + 1 = 9$ is true.',
        ],
        answer: '$(4, 1)$',
      },
      {
        problem: 'Solve the system $x + 2y = 10$ and $3x - y = 2$.',
        steps: [
          'Neither equation has a variable alone, so solve the first for $x$: subtract $2y$ from both sides to get $x = 10 - 2y$.',
          'Substitute $(10 - 2y)$ for $x$ in the second equation: $3(10 - 2y) - y = 2$.',
          'Distribute and combine like terms: $30 - 6y - y = 2$, so $30 - 7y = 2$.',
          'Subtract 30 from both sides: $-7y = -28$. Divide both sides by $-7$: $y = 4$.',
          'Find $x$: $x = 10 - 2(4) = 2$.',
          'Check both: $2 + 2(4) = 10$ and $3(2) - 4 = 2$. Both are true.',
        ],
        answer: '$(2, 4)$',
      },
    ],
    check: [
      {
        prompt: 'What is the solution of the system $y = x + 2$ and $x + y = 8$?',
        choices: ['$(5, 3)$', '$(2, 4)$', '$(3, 5)$', '$(5, 7)$'],
        answer: 2,
        why: 'Substitute $(x + 2)$ for $y$: $x + (x + 2) = 8$, so $2x = 6$ and $x = 3$; then $y = 3 + 2 = 5$. $(5, 3)$ works in $x + y = 8$ but not in $y = x + 2$, and a solution must work in both.',
      },
      {
        prompt: 'The graph shows the lines $y = -2x + 1$ and $y = x + 4$. What is the solution of the system made of these two equations?',
        figure: {
          type: 'graph',
          alt: 'Two lines on a coordinate plane: y = −2x + 1 falls from left to right, y = x + 4 rises, and they cross once.',
          x: { min: -6, max: 4, step: 1 },
          y: { min: -3, max: 7, step: 1 },
          lines: [
            { m: -2, b: 1, label: 'y = −2x + 1', labelX: 1.5 },
            { m: 1, b: 4, label: 'y = x + 4', labelX: -5 },
          ],
        },
        choices: ['$(3, -1)$', '$(0, 4)$', '$(-4, 0)$', '$(-1, 3)$'],
        answer: 3,
        why: 'The solution is where the lines cross, at $(-1, 3)$. Check: $-2(-1) + 1 = 3$ and $-1 + 4 = 3$. $(0, 4)$ is where only one of the lines crosses the $y$-axis, so it solves just one equation.',
      },
      {
        prompt: 'To solve the system $y = 3x - 2$ and $5x - y = 10$, you substitute for $y$ in the second equation. Which equation do you get?',
        choices: ['$5x - (3x - 2) = 10$', '$5x - 3x - 2 = 10$', '$5x + 3x - 2 = 10$', '$5(3x - 2) - y = 10$'],
        answer: 0,
        why: 'The whole expression $3x - 2$ replaces $y$, so it goes in parentheses: $5x - (3x - 2) = 10$. Dropping the parentheses, as in $5x - 3x - 2 = 10$, subtracts only the $3x$ and gets the sign of the 2 wrong.',
      },
      {
        prompt: 'How many solutions does the system $y = 4x - 1$ and $y = 4x + 3$ have?',
        choices: [
          'Infinitely many, because the slopes are the same.',
          'None, because the lines are parallel.',
          'Exactly one, the point $(0, -1)$.',
          'Exactly one, because two lines always cross once.',
        ],
        answer: 1,
        why: 'Both lines have slope 4 but cross the $y$-axis at different points, so they are parallel and never meet. Infinitely many solutions would need the same line, not just the same slope.',
      },
    ],
  },
  {
    id: 'b-ineq-basics',
    kind: 'basics',
    section: 'math',
    domain: 'Algebra',
    skill: 'Linear inequalities in 1 or 2 variables',
    title: 'Inequalities: less than and greater than',
    idea: 'An inequality says one amount is less than or greater than another. After this lesson you can read the four symbols and the words for them, show solutions on a number line, solve an inequality, and test whether a point solves an inequality in $x$ and $y$.',
    sections: [
      {
        heading: 'Four symbols',
        body: [
          'An inequality compares two amounts that may not be equal. It uses one of four symbols. The open side of the symbol always faces the larger amount.',
        ],
        list: [
          '$<$ means "is less than": $3 < 8$.',
          '$>$ means "is greater than": $8 > 3$.',
          '$\\le$ means "is less than or equal to": $x \\le 5$ allows 5 and every number below it.',
          '$\\ge$ means "is greater than or equal to": $x \\ge 5$ allows 5 and every number above it.',
        ],
      },
      {
        heading: 'Words that mean each symbol',
        body: [
          'SAT word problems give these symbols in words. Build the amount as you would for an equation, such as a starting amount plus a rate times the number of items, then pick the symbol from the wording:',
        ],
        list: [
          '"At least", "no less than" and "a minimum of" mean $\\ge$: at least 10 people is $p \\ge 10$.',
          '"At most", "no more than" and "a maximum of" mean $\\le$: no more than \\$40 is $c \\le 40$.',
          '"More than" and "over" mean $>$; "less than", "fewer than" and "under" mean $<$.',
        ],
      },
      {
        heading: 'Solutions on a number line',
        body: [
          'An inequality usually has endless solutions: $x \\ge -1$ is true for $-1$, 0, 2.5, 100 and every other number from $-1$ up. To show them on a number line, draw a dot at the boundary, the number where the solutions stop, and a thick arrow toward the numbers that work.',
          'A closed (filled-in) dot means the boundary is included, for $\\le$ or $\\ge$. An open (hollow) dot means it is left out, for $<$ or $>$. The symbols $<$ and $>$ are called strict, because they leave out the boundary: 5 makes $x \\le 5$ true but makes $x < 5$ false.',
          'On a number line the number farther right is the greater one. So $-2 > -6$: although 6 is more than 2, $-2$ sits to the right of $-6$.',
        ],
        figure: {
          type: 'numberline',
          alt: 'A number line from −5 to 5 with a closed dot at −1 and a thick arrow pointing right, showing every number from −1 up.',
          min: -5,
          max: 5,
          step: 1,
          rays: [{ from: -1, dir: 'right' }],
        },
      },
      {
        heading: 'Solving: one new rule',
        body: [
          'Solve an inequality with the same balance steps as an equation. Adding or subtracting the same number on both sides keeps the symbol. So does multiplying or dividing both sides by a positive number.',
          'Multiplying or dividing both sides by a negative number flips the symbol: $<$ becomes $>$, and $\\le$ becomes $\\ge$. To see why, start with $2 < 5$, which is true. Multiply both sides by $-1$ to get $-2$ and $-5$. Now $-2$ is to the right of $-5$, so $-2 > -5$: the order reversed.',
          'Solve $5 - 3x \\ge 11$. Subtract 5 from both sides: $-3x \\ge 6$. Divide both sides by $-3$ and flip the symbol: $x \\le -2$. Check with a number that should work, such as $-3$: $5 - 3(-3) = 14$, and $14 \\ge 11$ is true.',
          'An integer is a whole number or the negative of one: ..., $-2$, $-1$, 0, 1, 2, .... If $x < 3$, the greatest integer that works is 2, because 3 itself is left out. If $x < -\\frac{1}{2}$, it is $-1$, not 0, because 0 is greater than $-\\frac{1}{2}$.',
        ],
      },
      {
        heading: 'Inequalities in x and y',
        body: [
          'An inequality can have two variables, such as $y > 2x - 1$. Its solutions are ordered pairs $(x, y)$. To test a point, substitute both of its numbers and see whether the statement is true.',
          'Test $(1, 3)$: is $3 > 2(1) - 1$? That is $3 > 1$, which is true, so $(1, 3)$ is a solution. Test $(2, 3)$: is $3 > 2(2) - 1$? That is $3 > 3$, which is false. The point $(2, 3)$ lies on the boundary line $y = 2x - 1$, and a strict inequality leaves out its boundary. For $y \\ge 2x - 1$ it would count.',
          'The solutions of an inequality in $x$ and $y$ fill the whole region on one side of the boundary line. In a system of inequalities, a solution must make every inequality true at once, just as in a system of equations.',
        ],
      },
    ],
    terms: [
      { term: 'inequality', meaning: 'A statement that compares two amounts with $<$, $>$, $\\le$ or $\\ge$.' },
      { term: 'boundary', meaning: 'The number where the solutions stop; for an inequality in $x$ and $y$, the boundary line.' },
      { term: 'strict inequality', meaning: 'One that uses $<$ or $>$. The boundary itself is not a solution.' },
      { term: 'closed dot', meaning: 'A filled-in dot on a number line: the number is included ($\\le$ or $\\ge$).' },
      { term: 'open dot', meaning: 'A hollow dot on a number line: the number is left out ($<$ or $>$).' },
      { term: 'at least', meaning: 'That much or more: $\\ge$.' },
      { term: 'at most', meaning: 'That much or less: $\\le$.' },
      { term: 'flip the symbol', meaning: 'Reverse the inequality, as you must when you multiply or divide both sides by a negative number.' },
      { term: 'integer', meaning: 'A whole number or the negative of one: ..., $-2$, $-1$, 0, 1, 2, ...' },
    ],
    examples: [
      {
        problem: 'Solve $7 - 2x > 1$ and show the solution on a number line.',
        figure: {
          type: 'numberline',
          alt: 'A number line from −2 to 6 with an open dot at 3 and a thick arrow pointing left.',
          min: -2,
          max: 6,
          step: 1,
          rays: [{ from: 3, dir: 'left', open: true }],
        },
        steps: [
          'Subtract 7 from both sides: $-2x > -6$.',
          'Divide both sides by $-2$. It is negative, so flip the symbol: $x < 3$.',
          'Check a number that should work, 0: $7 - 2(0) = 7$, and $7 > 1$ is true.',
          'Check a number that should not, 4: $7 - 2(4) = -1$, and $-1 > 1$ is false.',
          'On the number line, draw an open dot at 3, because $<$ is strict, and an arrow to the left, as in the picture.',
        ],
        answer: '$x < 3$',
      },
      {
        problem: 'Parking costs \\$10, and each ticket costs \\$12. You can spend at most \\$70. What is the greatest number of tickets you can buy?',
        steps: [
          'Let $t$ be the number of tickets. The cost is the \\$10 paid once plus $12t$ for the tickets: $10 + 12t$.',
          '"At most \\$70" means the cost is 70 or less: $10 + 12t \\le 70$.',
          'Subtract 10 from both sides: $12t \\le 60$.',
          'Divide both sides by 12, a positive number, so the symbol stays: $t \\le 5$.',
          'Check: 5 tickets cost $10 + 60 = 70$, which is allowed; 6 tickets would cost 82, which is too much.',
        ],
        answer: '5 tickets ($t \\le 5$)',
      },
      {
        problem: 'Is $(3, -1)$ a solution of $2x - y \\ge 7$?',
        steps: [
          'Substitute $x = 3$ and $y = -1$: $2(3) - (-1) = 6 + 1 = 7$.',
          'Is $7 \\ge 7$? Yes, because $\\ge$ allows equal.',
          'The point lies on the boundary line $2x - y = 7$, and it counts because the inequality is not strict.',
        ],
        answer: 'Yes',
      },
    ],
    check: [
      {
        prompt: 'Riders on a roller coaster must be at least 48 inches tall. Which inequality describes the allowed heights $h$, in inches?',
        choices: ['$h \\le 48$', '$h \\ge 48$', '$h > 48$', '$h < 48$'],
        answer: 1,
        why: '"At least 48" means 48 or more, so $h \\ge 48$. $h > 48$ is close but strict: it would turn away a rider who is exactly 48 inches tall.',
      },
      {
        prompt: 'Which inequality gives all the solutions of $-4x + 3 < 15$?',
        choices: ['$x > -3$', '$x < -3$', '$x > -\\frac{9}{2}$', '$x > 3$'],
        answer: 0,
        why: 'Subtract 3 from both sides: $-4x < 12$. Dividing both sides by $-4$ flips the symbol: $x > -3$. $x < -3$ divides correctly but forgets to flip.',
      },
      {
        prompt: 'Which inequality does the number line show?',
        figure: {
          type: 'numberline',
          alt: 'A number line from −6 to 2 with a filled-in dot at −3 and a thick arrow pointing left.',
          min: -6,
          max: 2,
          step: 1,
          rays: [{ from: -3, dir: 'left' }],
        },
        choices: ['$x < -3$', '$x \\ge -3$', '$x > -3$', '$x \\le -3$'],
        answer: 3,
        why: 'The dot is filled in, so $-3$ itself is included, and the arrow points left, toward smaller numbers: $x \\le -3$. $x < -3$ would need a hollow dot.',
      },
      {
        prompt: 'Which ordered pair $(x, y)$ is a solution of $y < 3x - 2$?',
        choices: ['$(1, 2)$', '$(1, 1)$', '$(2, 1)$', '$(0, -1)$'],
        answer: 2,
        why: 'For $(2, 1)$: $3(2) - 2 = 4$, and $1 < 4$ is true. $(1, 1)$ gives $1 < 1$, which is false: that point is on the boundary line, and a strict inequality leaves the boundary out.',
      },
    ],
  },
];
