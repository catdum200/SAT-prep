/**
 * The Desmos side of the Math course: for every kind of question the
 * calculator can solve, the idea and the trap a student needs to do it there,
 * and a short Desmos part for each Math basics lesson.
 *
 * The lesson page and the feedback show these first; the by-hand idea and
 * steps that live with each generator (js/gen) are the backup, and take over
 * when "Show Desmos methods" is off. Kinds that are about reading a study
 * (what a margin of error means, who a result applies to) have no entry.
 *
 * The ~ solver examples, the key presses and a sample of the other values were
 * checked on the College Board's own Desmos page.
 * Kept free of DOM code so Node tests can import it.
 */

import { BANK_TIPS, TYPE_TIP_FITS } from './desmos-bank.js';

export const DESMOS_LESSONS = {
  /* ------------------------------------------------------------ algebra */
  'alg-lin1-value-of-expression': {
    idea: 'Let Desmos find $x$, then ask it for the expression. Type the equation with x1 for $x$ and ~ for the equals sign, such as $3x_1 + 15 \\sim 42$. Desmos shows $x_1 = 9$. On the next line type the expression you were asked for, such as $x_1 + 5$, and read its value.',
    trap: 'Stopping at $x_1$. The question asks for the whole expression, so there is always a second line to type.',
  },
  'alg-lin1-fractions': {
    idea: 'You do not have to clear any fractions. Type the equation as it is printed, with x1 for every $x$ and ~ for the equals sign, and Desmos shows the solution under the line. To type a fraction, press / first, fill in the top, press the down arrow, fill in the bottom, then press the right arrow to get out.',
    trap: 'Forgetting the right arrow, so the rest of the equation lands inside the bottom of the fraction. Check that the line on screen looks exactly like the one in the question.',
  },
  'alg-lin1-infinitely-many': {
    idea: 'Infinitely many solutions means both sides are the same line. Type $y = $ the left side on line 1 and $y = $ the right side on line 2, and add a slider for $k$. Move $k$ until the two lines lie exactly on top of each other.',
    trap: 'Stopping when the lines are only parallel. Parallel lines never meet, which means no solution. You want one line hiding the other.',
  },
  'alg-lin1-fee-plus-rate': {
    idea: 'Your job is to say the story as an equation: the one-time amount, plus the rate times the unknown, makes the total. Type it with x1 for the unknown and ~ for the equals sign, such as $20 + 5x_1 \\sim 65$. Desmos shows $x_1 = 9$.',
    trap: 'Putting $x_1$ on the wrong number. It goes on the amount that repeats (per week, per mile), never on the one-time fee.',
  },
  'alg-lin1-no-solution': {
    idea: 'No solution means the two sides are parallel lines that never meet. Type $y = $ the left side on line 1 and $y = $ the right side on line 2, and add a slider for $k$. Move $k$ until the lines are parallel.',
    trap: 'Lines that look parallel but are slightly off still cross somewhere far away. Set the slider step to 1 so $k$ lands on whole numbers, then zoom out to check.',
  },
  'alg-lin2-two-points': {
    idea: 'Let Desmos find the line. Click + and choose "table", type the two points, then on the next line type $y_1 \\sim mx_1 + b$. Desmos shows the slope $m$ and the y-intercept $b$. Match them to the choices.',
    trap: 'Desmos shows decimals, and the choices may use fractions. Type a fraction such as $\\frac{5}{2}$ on its own line to see its decimal and compare.',
  },
  'alg-lin2-standard-form': {
    idea: 'The question gives you one of the two counts. Put that number in the equation where it belongs, use x1 for the count you still need and ~ for the equals sign, and Desmos shows it. For $4x + 7y = 62$ with $x = 5$, type $4(5) + 7x_1 \\sim 62$ and read $x_1 = 6$.',
    trap: 'Putting the known count on the wrong price. Read which letter stands for which item before you type.',
  },
  'alg-lin2-slope-from-standard': {
    idea: 'Type the equation exactly as printed and Desmos draws the line. Click the points where it crosses the two axes. The slope is how much $y$ changes divided by how much $x$ changes between those points, and you can type that division too.',
    trap: 'Losing the minus sign. Look at the picture: if the line falls from left to right, rule out every positive choice, and if it rises, rule out every negative one.',
  },
  'alg-lin2-parallel-perpendicular': {
    idea: 'Type the given line, then the point, such as $(2, 5)$, which shows as a dot. Now type each answer choice. The right one goes through the dot and is either parallel to the given line or crosses it at a right angle, whichever the question asks for.',
    trap: 'Checking only one of the two conditions. A wrong choice often goes through the dot with the wrong slope, or has the right slope and misses the dot.',
  },
  'alg-lin2-graph-equation': {
    idea: 'Read two clear points off the graph, put them in a Desmos table, and type $y_1 \\sim mx_1 + b$ on the next line. Desmos shows the slope and the y-intercept. You can also type each choice and see which line matches the picture.',
    trap: 'Reading a point that is not exactly on a grid corner. Pick two places where the line passes right through a crossing of the grid lines.',
  },
  'alg-func-interpret': {
    idea: 'Let Desmos show you what each number does. Type the function as $f(x)$, then type $f(0)$ and $f(1)$. $f(0)$ is the starting amount. The change from $f(0)$ to $f(1)$ is how much it goes up or down for each 1 more of the input.',
    trap: 'Mixing up the start and the change. If the number in the question equals $f(0)$, it is the start. If it equals $f(1) - f(0)$, it is the rate.',
  },
  'alg-func-values': {
    idea: 'Two values of a linear function are two points. Put them in a Desmos table and type $y_1 \\sim mx_1 + b$. Desmos finds the line. Then type $m$ times the new input, plus $b$, to get the value you need.',
    trap: 'Swapping the columns. In $f(5) = 39$, the 5 goes in the $x_1$ column and the 39 goes in the $y_1$ column.',
  },
  'alg-func-increment': {
    idea: 'The change in $f$ divided by the change in $x$ is the slope. Type that division, then build the line through the point you know: $f(x) = m(x - 8) + 21$ has slope $m$ and $f(8) = 21$. Type the $f$ value you were asked for and read it.',
    trap: 'Using the whole change as the slope. If $f(x + 5) - f(x) = 45$, the slope is $\\frac{45}{5}$, not 45.',
  },
  'alg-func-from-table': {
    idea: 'Copy the table into Desmos: click +, choose "table", and type the numbers. On the next line type $y_1 \\sim mx_1 + b$. Desmos shows the slope $m$ and the y-intercept $b$, which are the two numbers in the answer.',
    trap: 'A decimal such as 1.66667 is a fraction in disguise. Type the fractions from the choices to see which one matches.',
  },
  'alg-sys-solve-substitution': {
    idea: 'Type both equations exactly as printed, one on each line. The solution is the point where the two graphs cross. Click it and Desmos shows $(x, y)$. No algebra needed.',
    trap: 'Answering with the wrong part of the point. Check whether the question wants $x$, $y$, both, or something like $x + y$.',
  },
  'alg-sys-solve-elimination': {
    idea: 'Type both equations exactly as printed, one on each line; Desmos does not need $y$ alone on one side. Click the point where the lines cross and read $(x, y)$. If you cannot see it, zoom out with the − button.',
    trap: 'A mistyped sign gives a different line and a different answer. Compare both lines with the question before you trust the crossing point.',
  },
  'alg-sys-parameter-k': {
    idea: 'Type both equations and add a slider for $k$. Infinitely many solutions means the lines lie on top of each other. No solution means they are parallel and separate. Move $k$ until you see the one you were asked for.',
    trap: 'Mixing up the two cases. One line hiding the other is infinitely many solutions; two lines that never touch is none.',
  },
  'alg-sys-word-problem': {
    idea: 'The story gives two facts, so type two equations: one for how many there are, such as $x + y = 48$, and one for the money, such as $16x + 9y = 544$. Zoom out until you see the lines cross, then click the crossing point.',
    trap: 'Forgetting which item you called $x$. Write it down before you type, then read the matching number from the point.',
  },
  'alg-ineq-word-problem': {
    idea: 'Write the story as a total, then pick the sign: "at least" is $\\ge$ and "at most" is $\\le$. Type your inequality, then each choice, and see which one shades the same part of the graph. For $\\ge$, type > and then =.',
    trap: 'Reading "at least" as less than. At least 273 means 273 or more, so the shading should cover the bigger values.',
  },
  'alg-ineq-greatest-integer': {
    idea: 'Type the inequality as printed, and Desmos shades every $x$ that works. To get the exact edge, type $y = $ each side on its own line and click where they cross. Then take the last whole number on the shaded side.',
    trap: 'Rounding the edge the normal way. If the shading stops at 1.55556, the greatest whole number that works is 1, not 2.',
  },
  'alg-ineq-system-point': {
    idea: 'Type both inequalities, and Desmos shades each one. Then type each answer choice as a point, such as $(5, 2)$. The answer is the dot that sits where the two shadings overlap.',
    trap: 'A dot on a dashed line does not count, because < and > leave the edge out. A dot on a solid line does count.',
  },

  /* ----------------------------------------------------- advanced math */
  'adv-equiv-expand': {
    idea: 'Equivalent expressions have the same graph. Type $y = $ the expression from the question, then $y = $ each choice. The answer is the choice whose graph lands exactly on top of the first one. Click the colored circles to switch graphs on and off.',
    trap: 'Choosing a graph that only crosses or touches the first one. It has to match everywhere, so switch the first graph off and on and see that nothing moves.',
  },
  'adv-equiv-factor-monic': {
    idea: 'No factoring needed. Type $y = $ the quadratic on line 1 and $y = $ each choice below it. The right choice draws exactly the same parabola. Its zeros also help: a parabola crossing at $-5$ and $-9$ has factors $(x + 5)(x + 9)$.',
    trap: 'Matching the numbers but not the signs. A zero at $-5$ comes from $(x + 5)$, with the opposite sign.',
  },
  'adv-equiv-factor-leading': {
    idea: 'Type $y = $ the quadratic on line 1 and $y = $ each factored choice below it. Only the right one draws exactly the same parabola, so you can skip the factoring by hand.',
    trap: 'Two choices can cross the x-axis at the same places and still be different. The whole curve has to match, including how low or high it goes.',
  },
  'adv-equiv-exponent-rules': {
    idea: 'Test with a number. Type the expression as $f(x)$, then $f(2)$, and Desmos gives a value. Now type each choice with 2 in place of $x$. The choice that gives the same value is the answer. If two choices match, try 3 as well. No exponent rules to remember.',
    trap: 'Testing with 0 or 1, where many different expressions give the same value. Use 2 or 3.',
  },
  'adv-equiv-structure': {
    idea: 'Type both equations as printed, such as $x + y = 14$ and $xy = 45$, and click a point where the graphs cross. That gives you an $x$ and a $y$. Type them into the expression the question asks for and read the value.',
    trap: 'Forgetting parentheses around a negative number. Type $(-3)^{2}$, because without the parentheses Desmos gives $-9$.',
  },
  'adv-equiv-rearrange-formula': {
    idea: 'Test with numbers. Pick easy values for the letters on one side, work out the other letter with Desmos, then type the right side of each choice with those values. The choice that gives back the number you started with is the answer.',
    trap: 'Picking 0 or 1, or the same number twice, which can make a wrong choice look right. Use different numbers, such as 5 and 3.',
  },
  'adv-equiv-remainder-factor': {
    idea: 'For a remainder, type the polynomial as $p(x)$. The remainder when you divide by $x - 3$ is $p(3)$, so type that and read it. For a missing $k$ when $x + 3$ is a factor, the graph has to cross the x-axis at $x = -3$: add a slider for $k$, type the point $(-3, 0)$, and move $k$ until the curve goes through the dot.',
    trap: 'Using the wrong sign. Dividing by $x + 3$ means $x = -3$, and dividing by $x - 3$ means $x = 3$.',
  },
  'adv-nl-sum-of-solutions': {
    idea: 'Type $y = $ the quadratic. Its solutions are the two places where the parabola crosses the x-axis. Click both grey points, then type the sum of their x-values on a new line.',
    trap: 'Using ~ here. With two solutions Desmos would give you only one of them. Use the graph so you see both.',
  },
  'adv-nl-one-real-solution': {
    idea: 'One real solution means the parabola just touches the x-axis. Type $y = $ the quadratic without the unknown constant and click the vertex, its lowest or highest point. The constant has to move the vertex up or down to 0.',
    trap: 'Taking the sign from the wrong direction. If the vertex sits at $-6.05$, the constant is $+6.05$, because the graph must move up.',
  },
  'adv-nl-line-parabola': {
    idea: 'Type both equations as printed. The solutions are the points where the line and the parabola cross. Click each grey point and read the one the question asks about.',
    trap: 'Reading only the first crossing you see. There are usually two, so zoom out until you see both, then check whether you need the greater $x$, the smaller $x$, or a $y$.',
  },
  'adv-nl-radical-extraneous': {
    idea: 'Type $y = $ the left side and $y = $ the right side (type sqrt for the root). Click where the graphs cross; the x-value is the solution. Fake solutions that show up by hand never appear on the graph.',
    trap: 'Letting the root cover too much. Press the right arrow to get out from under it before you type the rest.',
  },
  'adv-nl-absolute-value': {
    idea: 'Type $y = $ the left side, using the | key for the bars, and $y = $ the right side. The V-shaped graph usually meets the flat line twice. Click both points and use both x-values.',
    trap: 'Finding only one solution. An absolute value equation usually has two, so look on both sides of the V.',
  },
  'adv-fn-zeros': {
    idea: 'The zeros are where the graph crosses the x-axis. Type $y = $ the function and click the grey points on the axis. Their x-values are the answer.',
    trap: 'Reading the signs straight from the factors. $(x - 8)$ gives the zero 8, not $-8$. Trust the points on the graph.',
  },
  'adv-fn-extreme-value': {
    idea: 'Type $y = $ the function and click the very bottom or top of the parabola. Desmos shows the vertex $(x, y)$. The minimum or maximum value is its $y$.',
    trap: 'Answering with the $x$. The $x$ tells you where the minimum happens; the $y$ tells you what the minimum is.',
  },
  'adv-fn-exponential-interpret': {
    idea: 'Type the function as $f(x)$. $f(0)$ is the starting amount. To see the growth, divide: $f(5) / f(0)$ shows what the amount is multiplied by over 5 units of time. A result of 0.6 means 60% is left, a 40% decrease.',
    trap: 'Reading 0.6 as a 60% decrease. It is what is left. The decrease is $1 - 0.6 = 0.4$, or 40%.',
  },
  'adv-fn-exponential-solve': {
    idea: 'Put the numbers you know into the function and use $x$ for the one you do not. Type $y = $ that on line 1 and $y = $ the amount on line 2, then click where the graphs cross. The x-value is the answer.',
    trap: 'The crossing is often far off the screen. Use the wrench to set the axis range so $y$ goes past the amount in the question.',
  },
  'adv-fn-exponential-model': {
    idea: 'Work out one value you are sure of. Down 40% twice means multiply by 0.6 two times, so type $200(0.6)^{2}$. Then type each choice as $f(t)$ and check its value at that same time. The one that agrees is the model.',
    trap: 'Checking only at time 0. Every choice may start at the same amount, so test a later time.',
  },
  'adv-fn-transformation-vertex': {
    idea: 'Desmos can move the graph for you. Type $f(x) = $ the function, then $g(x) = f(x + 3) + 3$ for 3 left and 3 up. Click the vertex of $g$ and read the point.',
    trap: 'Left and right are backwards inside the parentheses: left 3 is $x + 3$ and right 3 is $x - 3$. Look at the graph to see that it moved the right way.',
  },
  'adv-fn-graph-to-function': {
    idea: 'Type each choice and compare its graph with the picture. Look at three things: where the vertex is, whether it opens up or down, and one more point on the curve.',
    trap: 'Stopping at the vertex. Two choices can share it and open in opposite directions, or be wider and narrower.',
  },

  /* ---------------------------------------- problem solving and data */
  'psda-units-convert': {
    idea: 'Type the whole conversion on one line: start with the rate, multiply by each number that makes the units bigger, and divide by each one that groups them, such as $500 * 1440 / 1000$. Desmos does the arithmetic.',
    trap: 'Multiplying when you should divide. Ask if the answer should be bigger or smaller: there are fewer liters than milliliters, so divide by 1000.',
  },
  'psda-ratio-proportion': {
    idea: 'Write two equal fractions with the same thing on top in both. Use x1 for the number you need and ~ for the equals sign, such as $\\frac{x_1}{25} \\sim \\frac{4}{5}$. Desmos shows $x_1 = 20$. No cross-multiplying.',
    trap: 'Flipping one of the fractions. If pages are on top on the left, pages have to be on top on the right.',
  },
  'psda-ratio-density-units': {
    idea: 'Do it in two short lines. First type the area in the unit you need, such as $A = 600 * 600 / 10000$ for square meters. Then use it: $A / 5$ if 1 liter covers 5 square meters.',
    trap: 'Dividing by 100 for square units. 1 meter is 100 centimeters, so 1 square meter is $100 * 100 = 10000$ square centimeters.',
  },
  'psda-pct-original-price': {
    idea: 'Turn the percent into a multiplier: 25% off leaves 0.75 of the price, and 8% tax makes 1.08 of it. Then let Desmos work backward: type the multiplier times x1, then ~ and the amount paid, such as $0.75x_1 \\sim 60$. It shows $x_1 = 80$.',
    trap: 'Taking the percent of the final price. The percent was taken from the original price, which is why the original has to be $x_1$.',
  },
  'psda-pct-successive-change': {
    idea: 'Each change is a multiplier: up 30% is 1.3 and down 40% is 0.6. Type them multiplied together, $1.3 * 0.6$, and Desmos shows 0.78. That means 78% of the start is left, which is 22% lower.',
    trap: 'Adding and subtracting the percents. Up 30% and then down 40% is not down 10%, because the 40% is taken from a bigger price.',
  },
  'psda-pct-reverse-chain': {
    idea: 'Write the whole story with x1 for the starting price: each change is a multiplier, and the end price goes after the ~. Up 40% and then down 50% to 322 is $1.4 \\cdot 0.5x_1 \\sim 322$. Desmos shows $x_1 = 460$.',
    trap: 'Undoing the percents by adding them back on. A 50% cut is not undone by a 50% increase, so let Desmos solve for the start.',
  },
  'psda-pct-change': {
    idea: 'Type 100 times the change, divided by the old value: $100 * (78 - 195) / 195$. Desmos shows the percent change. A minus sign means a decrease.',
    trap: 'Dividing by the new value. Always divide by where it started, and keep the parentheses around the subtraction.',
  },
  'psda-stats-mean-new-value': {
    idea: 'Write the new mean as one fraction, with x1 for the missing value: the old total plus $x_1$, over the new count, then ~ and the new mean. If 5 scores average 88 and a sixth makes it 82, type $\\frac{5 \\cdot 88 + x_1}{6} \\sim 82$. Desmos shows $x_1 = 52$.',
    trap: 'Dividing by the old count. The new value adds one more, so the bottom goes up by 1.',
  },
  'psda-stats-effect-of-change': {
    idea: 'Give Desmos both lists. Type $L = [2, 5, 9]$ for the first and $M = [2, 5, 30]$ for the changed one, then type mean(L), mean(M), median(L), median(M). For the range, type max(L) - min(L). Compare the numbers.',
    trap: 'Leaving a value out while typing. Type length(L) to check that the count matches the question.',
  },
  'psda-stats-freq-table': {
    idea: 'Type every value as many times as the table says it happened: $L = [2, 2, 2, 3, 3]$ if 2 came up three times and 3 came up twice. Then type median(L) or mean(L).',
    trap: 'Taking the median of the values column only. The counts matter, so check length(L) against the total in the table.',
  },
  'psda-scatter-predict': {
    idea: 'Type the line of best fit as a function, such as $f(x) = 3.5x + 21$, then type $f(16)$ to get the prediction for $x = 16$.',
    trap: 'Reading a dot near that $x$ instead of the line. "Predicted" always means the value on the line.',
  },
  'psda-scatter-residual': {
    idea: 'Type the line of best fit as $f(x)$. A residual is the actual value minus the predicted one, so type the actual $y$, a minus sign, then $f$ of that $x$, such as $84 - f(16)$.',
    trap: 'Subtracting in the wrong order. It is actual minus predicted, so a dot below the line gives a negative number.',
  },
  'psda-scatter-interpret': {
    idea: 'Type the line of best fit as $f(x)$, then $f(0)$ and $f(1)$. $f(0)$ is the predicted $y$ when $x$ is 0. The change from $f(0)$ to $f(1)$ is the slope: how much $y$ is predicted to change for each 1 more $x$.',
    trap: 'Choosing words that sound certain. The line gives a prediction or an average, not what happens for every single dot.',
  },
  'psda-scatter-model-from-plot': {
    idea: 'Type the four choices, and Desmos draws four graphs. Keep the ones that go up or down the way the dots do, then compare where each one crosses the y-axis with the scatterplot.',
    trap: 'Checking only the direction. Two choices usually go the same way, and the starting height tells them apart.',
  },
  'psda-prob-complement': {
    idea: 'Count the ones that are NOT the thing named, divide by the total, and let Desmos turn it into a decimal: $(11 + 7) / 30$. Then type each choice as a fraction and pick the one with the same decimal.',
    trap: 'Missing the word "not". Read the question again and check that you counted the right group.',
  },
  'psda-prob-two-way-table': {
    idea: 'The words after "if" or "given" tell you which row or column to use. Its total goes on the bottom, and the cell you want goes on top. Type that fraction, then type the choices and match the decimal.',
    trap: 'Dividing by the total of the whole table. If the question picks from one group only, only that group goes on the bottom.',
  },
  'psda-moe-sample-size': {
    idea: 'A sample $n$ times as big has a margin of error $\\sqrt{n}$ times smaller. Type the square root of the new size over the old, such as $\\sqrt{8000 / 500}$, which is 4. Then divide the old margin by that number.',
    trap: 'Dividing by how many times bigger the sample is. A sample 16 times as big cuts the margin to a fourth, not a sixteenth.',
  },

  /* ----------------------------------------------- geometry and trig */
  'geo-area-cutout': {
    idea: 'Type the big area minus the piece cut out, all on one line: $19 * 16 - 5^{2}$. After an exponent, press the right arrow before you type anything else.',
    trap: 'Subtracting the side of the square instead of its area. A square with side 5 takes away $5^{2} = 25$.',
  },
  'geo-volume-cylinder': {
    idea: 'Take the formula from the reference sheet and put in what you know, with x1 for the missing part and ~ for the equals sign: $\\pi \\cdot 7^{2}x_1 \\sim 686\\pi$. Type pi for $\\pi$. Desmos shows $x_1 = 14$.',
    trap: 'Using the diameter as the radius. If the question gives the diameter, halve it before you type.',
  },
  'geo-volume-displacement': {
    idea: 'The water that rises has the same volume as the object. Type the base of the tank times x1, then ~ and the volume of the object: $32 \\cdot 32x_1 \\sim 16^{3}$. Desmos shows how far the water rises, $x_1 = 4$.',
    trap: 'Dividing by the base of the cube. The water spreads over the whole tank, so use the length and width of the tank.',
  },
  'geo-area-similar-scale': {
    idea: 'Areas grow by the scale factor squared. Type the area you know times the ratio of the sides, squared: $36 * (7 / 2)^{2}$. In the ratio, the side of the shape you want goes on top and the side of the shape you know goes on the bottom.',
    trap: 'Forgetting to square. If the sides are 3 times as long, the area is 9 times as big.',
  },
  'geo-lines-parallel-angles': {
    idea: 'With parallel lines, two angles are either equal or add to 180. Decide which from the picture or the names, then type it with x1 and ~. Equal angles: $5x_1 + 14 \\sim 3x_1 + 68$. Adding to 180: $(5x_1 + 14) + (3x_1 + 6) \\sim 180$.',
    trap: 'Setting the angles equal when they add to 180. If one looks sharp and the other looks wide, they add to 180.',
  },
  'geo-similar-triangles-side': {
    idea: 'Match the sides using the letter order, then write two equal fractions with the same triangle on top in both. Use x1 for the missing side and ~ for the equals sign: $\\frac{x_1}{36} \\sim \\frac{30}{24}$. Desmos shows $x_1 = 45$.',
    trap: 'Matching sides by how the picture looks. In $ABC$ and $DEF$, $AB$ goes with $DE$ and $BC$ goes with $EF$.',
  },
  'geo-triangle-exterior-angle': {
    idea: 'An outside angle of a triangle equals the two far inside angles added together. Type that with x1 and ~: $(x_1 + 23) + (3x_1 + 9) \\sim 128$. Desmos shows $x_1 = 24$.',
    trap: 'Using 180 in place of the outside angle. 180 is the sum of all three inside angles.',
  },
  'geo-isosceles-vertex-angle': {
    idea: 'Equal sides have equal angles across from them. Type one angle, ~, the other, with x1 for $x$. Desmos finds $x_1$. Then type 180 minus both equal angles to get the third angle.',
    trap: 'Answering with $x_1$, or with one of the equal angles. Check which angle the question wants before you stop.',
  },
  'geo-trig-ratio': {
    idea: 'Find any missing side first: $\\sqrt{32^{2} + 60^{2}}$ gives the longest side. Then use SOH CAH TOA to pick the two sides, type them as a fraction, and match its decimal with the choices.',
    trap: 'Using the wrong corner. Opposite and adjacent depend on the angle named in the question, so label the sides from that angle.',
  },
  'geo-right-triangle-word': {
    idea: 'A ladder or wire is the longest side. To find a shorter side, type the square root of the longest side squared minus the known side squared: $\\sqrt{68^{2} - 32^{2}}$. Type sqrt for the root.',
    trap: 'Adding when you should subtract. Add the squares only when the longest side is the one missing.',
  },
  'geo-trig-cofunction': {
    idea: 'When the sine of one acute angle equals the cosine of another, the two angles add to 90. Type that with x1 and ~: $2x_1 + (x_1 + 12) \\sim 90$. Desmos shows $x_1 = 26$. You never type sin or cos.',
    trap: 'Setting the two angles equal, or using 180. Sine and cosine match when the angles add to 90.',
  },
  'geo-trig-find-hypotenuse': {
    idea: 'Tangent is opposite over adjacent, so use it to get the other leg first: with $\\tan A = \\frac{8}{15}$ and an opposite side of 72, type $72 * 15 / 8$. Then type the square root of both legs squared and added.',
    trap: 'Stopping at the second leg. The question asks for the longest side, so there is one more line to type.',
  },
  'geo-circle-equation-center': {
    idea: 'Type the equation exactly as printed and Desmos draws the circle. Click it to see its top and bottom points. The center is halfway between them: the same $x$, and the average of the two $y$ values.',
    trap: 'Copying the signs from the equation. $(x - 5)^{2}$ means the center has $x = 5$, not $-5$. The picture shows you the right side.',
  },
  'geo-circle-arc-sector': {
    idea: 'Take the part of the circle, angle over 360, times the whole thing. For an arc, type $(270 / 360) * 2 * \\pi * 5$. For a sector area, type $(270 / 360) * \\pi * 5^{2}$. Then type the choices and match the decimal.',
    trap: 'Mixing up arc length and area. A length uses $2\\pi r$, and an area uses $\\pi r^{2}$.',
  },
  'geo-circle-complete-square': {
    idea: 'Skip completing the square. Type the equation exactly as printed and Desmos draws the circle. Click its top and bottom points. The distance between them is the diameter, and half of that is the radius.',
    trap: 'Giving the diameter. Divide the distance between the top and bottom by 2 when the question asks for the radius.',
  },
  'geo-special-right-triangles': {
    idea: 'Copy the side pattern from the reference sheet: $x$, $x\\sqrt{3}$, $2x$ for 30-60-90 and $x$, $x$, $x\\sqrt{2}$ for 45-45-90. Find the short side, type it as $t$, then type the side you need, such as $t\\sqrt{3}$, and match its decimal with the choices.',
    trap: 'Putting the $\\sqrt{3}$ on the wrong side. The side with $\\sqrt{3}$ is across from the 60 degree angle, and $2x$ is always the longest side.',
  },
  'geo-volume-sphere-cone-pyramid': {
    idea: 'Copy the formula from the reference sheet and type it with your numbers, such as $14 * 13 * 3 / 3$ for a pyramid. Type pi for $\\pi$. If the choices have $\\pi$ in them, type those too and match the decimals.',
    trap: 'Leaving out the $\\frac{1}{3}$ for a cone or a pyramid, or typing the diameter where the formula wants the radius.',
  },
  'geo-radians-arc-length': {
    idea: 'With an angle in radians, arc length is just radius times angle, so type $24 * 3.5$. To change degrees to radians, multiply by $\\pi / 180$, and to go back, multiply by $180 / \\pi$. Type pi for $\\pi$.',
    trap: 'Using the 360 formula with radians. If the angle has $\\pi$ in it, or says radians, there is no 360.',
  },
  'geo-triangle-straight-angle': {
    idea: 'Two facts do it all: angles on a straight line add to 180, and the angles of a triangle add to 180. Type 180 minus what you know to get the next angle, then use that answer on the next line.',
    trap: 'Stopping one angle early. The first answer is usually the angle in the middle of the problem, not the one the question asks for.',
  },
  'geo-circle-tangent-radius': {
    idea: 'A tangent line meets the radius at a right angle, so there is a right triangle, and its longest side runs from the center to the outside point. For a missing shorter side, type $\\sqrt{68^{2} - 60^{2}}$.',
    trap: 'Adding the squares every time. Add only when the longest side, from the center to the outside point, is the missing one.',
  },
};

/** What each Math basics lesson shows first: the same idea, done in Desmos. */
export const DESMOS_BASICS = {
  'b-lin1-expressions': {
    body: ['Desmos can do the arithmetic and check your algebra. To find $3x + 5$ when $x$ is 4, type $3(4) + 5$ and read 17.'],
    list: ['To see if two expressions are equal, type $y = 2(x + 4) + x$ and $y = 3x + 8$. The second graph lands exactly on the first, so they are the same.', 'Use parentheses around a negative number: $3(-2) + 5$.'],
  },
  'b-lin1-solving': {
    body: ['Desmos solves these for you. Type the equation with x1 where $x$ is and ~ where the equals sign is: $4x_1 - 7 \\sim 13$. Under the line it shows $x_1 = 5$.', 'So your real job is turning the words into an equation. The parts below help with that, and with understanding the answer.'],
  },
  'b-ratio-basics': {
    body: ['A proportion is two equal fractions, and Desmos solves it. Type $\\frac{x_1}{12} \\sim \\frac{2}{3}$ and it shows $x_1 = 8$.', 'For rates and unit changes, type the multiplying and dividing on one line, such as $60 * 5280 / 3600$, which is 88.'],
  },
  'b-pct-basics': {
    body: ['Type a percent as a decimal and multiply.'],
    list: ['15% of 80: type $0.15 * 80$, which is 12.', '80 raised by 15%: type $80 * 1.15$, which is 92.', '80 lowered by 15%: type $80 * 0.85$, which is 68.', 'Working backward from 60 after 25% off: type $0.75x_1 \\sim 60$, and Desmos shows $x_1 = 80$.'],
  },
  'b-lin2-plane': {
    body: ['Type a point such as $(3, 2)$ and Desmos draws the dot. Type an equation such as $x + y = 5$ and it draws the line.', 'If the line goes through the dot, that pair is a solution. Try $(3, 2)$ and $(4, 4)$ with that line: the first is on it and the second is not.'],
  },
  'b-lin2-slope': {
    body: ['Desmos can find a line from two points. Click +, choose "table", and type $(1, 3)$ and $(3, 7)$. On the next line type $y_1 \\sim mx_1 + b$. It shows the slope $m = 2$ and the y-intercept $b = 1$.', 'To see an equation, type it as printed, even $2x + 3y = 6$. Click the line to find where it crosses the axes.'],
  },
  'b-func-notation': {
    body: ['Desmos reads function notation. Type $f(x) = 2x + 3$, then type $f(5)$ on the next line. It shows 13.', 'To find the input that gives 11, type $2x_1 + 3 \\sim 11$. It shows $x_1 = 4$.'],
  },
  'b-sys-basics': {
    body: ['This is the best use of Desmos on the test. Type both equations exactly as printed, one per line, such as $x + y = 5$ and $x - y = 1$. Click the point where the lines cross: $(3, 2)$. That is the solution.'],
    list: ['The lines cross once: one solution.', 'They are parallel: no solution.', 'One lies on top of the other: infinitely many solutions.'],
  },
  'b-ineq-basics': {
    body: ['Type an inequality and Desmos shades every answer. Try $2x + 1 \\ge 7$: the shading covers 3 and everything to its right. For $\\ge$, type > and then =.', 'With $x$ and $y$, such as $y > x + 1$, a solid edge is included and a dashed edge is not. Type a point to see if its dot is in the shading.'],
  },
  'b-stats-center': {
    body: ['Type the numbers as a list with square brackets, $L = [4, 6, 6, 9, 15]$, then ask for what you need.'],
    list: ['mean(L) shows 8.', 'median(L) shows 6. You do not have to put the numbers in order first.', 'max(L) - min(L) shows 11, the range.'],
  },
  'b-stats-displays': {
    body: ['Turn the picture into a list. If a dot plot has 2 dots above 1 and 3 dots above 4, type $L = [1, 1, 4, 4, 4]$. Then mean(L) shows 2.8 and median(L) shows 4.', 'Type length(L) to check that you typed every dot.'],
  },
  'b-scatter-basics': {
    body: ['Type the line of best fit as a function, such as $f(x) = 2x + 10$. Then $f(7)$ shows the prediction for $x = 7$, which is 24.', 'If the real value was 21, type $21 - f(7)$ to get the residual, $-3$.'],
  },
  'b-prob-basics': {
    body: ['Type a probability as a fraction, such as $18 / 45$, and Desmos shows the decimal, 0.4. Type each answer choice the same way and match the decimals, so you never have to simplify a fraction.'],
  },
  'b-infer-samples': {
    body: ['Desmos helps with the arithmetic here. A 52% estimate with a margin of error of 4% runs from $52 - 4$ to $52 + 4$. An estimate for a whole town is the sample percent times the population, such as $0.52 * 3000$, which is 1560.', 'What the margin of error means is a reading question, so learn that part from the lesson below.'],
  },
  'b-area-shapes': {
    body: ['Copy the formula from the reference sheet and type it with your numbers. A triangle with base 10 and height 7: type $10 * 7 / 2$, which is 35. A circle with radius 3: type $\\pi * 3^{2}$ (type pi), about 28.27.', 'After an exponent, press the right arrow before you type anything else.'],
  },
  'b-volume-solids': {
    body: ['Copy the formula from the reference sheet and type it with your numbers. If a length is missing, use x1 for it and ~ for the equals sign: a box 5 by 4 with volume 60 is $5 \\cdot 4x_1 \\sim 60$, and Desmos shows $x_1 = 3$.'],
  },
  'b-angles-basics': {
    body: ['Once you know which angles are equal or add to 180, Desmos does the rest. For two angles on a straight line, type $(2x_1 + 10) + (3x_1 + 20) \\sim 180$ and it shows $x_1 = 30$.', 'So the thing to learn below is which angles match, not the algebra.'],
  },
  'b-similar-triangles': {
    body: ['Write matching sides as two equal fractions and let Desmos solve: $\\frac{x_1}{6} \\sim \\frac{10}{4}$ shows $x_1 = 15$.', 'Your part is matching the sides, which the lesson below explains.'],
  },
  'b-equiv-exponents': {
    body: ['A number shows you when an exponent rule is wrong. To see if $x^{3} \\cdot x^{4}$ is $x^{7}$, type $2^{3} \\cdot 2^{4}$ and $2^{7}$. Both show 128, so the rule holds up. If they were different, it would be wrong.', 'It also works out powers like $8^{2/3}$, which is 4, and $2^{-3}$, which is 0.125. Press the right arrow to get out of an exponent.'],
  },
  'b-equiv-polynomials': {
    body: ['Two expressions are equal when their graphs match. Type $y = (x + 3)(x - 2)$ and $y = x^{2} + x - 6$. You see one curve, because they are the same.', 'So for "which is equivalent", type the expression and every choice, and look for the one that lands on top.'],
  },
  'b-nl-quadratics': {
    body: ['Skip the factoring and the formula. Type $y = x^{2} - 5x + 6$ and click where the curve crosses the x-axis: 2 and 3 are the solutions.', 'Two crossings mean two solutions, one touch means one, and none means no real solution. Do not use ~ here, because it finds only one of them.'],
  },
  'b-nl-roots-abs': {
    body: ['Graph both sides and click where they cross. For $|x - 3| = 5$, type $y = |x - 3|$ and $y = 5$. They cross at $x = -2$ and $x = 8$.', 'It works for roots too (type sqrt), and answers that would fail never show up on the graph.'],
  },
  'b-nlf-parabolas': {
    body: ['Type $y = x^{2} - 4x + 3$ and click the grey points. Desmos shows everything the test asks about.'],
    list: ['The vertex is $(2, -1)$: the minimum value is $-1$.', 'The zeros are 1 and 3, where it crosses the x-axis.', 'The y-intercept is 3.'],
  },
  'b-nlf-exponential': {
    body: ['Type the function, such as $f(x) = 100(1.2)^{x}$. $f(0)$ shows the start, 100. $f(1) / f(0)$ shows 1.2, which means up 20% each time.', 'To find when it reaches 144, type $y = 144$ on another line and click where they cross: $x = 2$. Zoom out to see it.'],
  },
  'b-trig-pythagorean': {
    body: ['Type sqrt for the root. Legs 6 and 8: type $\\sqrt{6^{2} + 8^{2}}$, which is 10. Longest side 13 and one leg 5: type $\\sqrt{13^{2} - 5^{2}}$, which is 12.', 'Add when the longest side is missing. Subtract when a leg is missing.'],
  },
  'b-trig-sohcahtoa': {
    body: ['Set Desmos to degrees first: click the wrench at the top right of the graph and choose Degrees. Then $\\sin(30)$ shows 0.5. In radians it would show about $-0.988$.', 'If the choices are fractions, type each one and match its decimal.'],
  },
  'b-circle-parts': {
    body: ['Type the part of the circle times the whole. A 90 degree arc with radius 8 is $(90 / 360) * 2 * \\pi * 8$, about 12.566. The choice $4\\pi$ shows the same decimal.', 'To change 60 degrees to radians, type $60 * \\pi / 180$ and match it with the choices.'],
  },
  'b-circle-equation': {
    body: ['Type the equation as printed, such as $(x - 2)^{2} + (y + 1)^{2} = 9$, and Desmos draws the circle. Click its top and bottom points, $(2, 2)$ and $(2, -4)$. The center is halfway between them, $(2, -1)$, and the radius is half the distance, 3.'],
  },
};

/**
 * The Desmos tip for a bank question, which has no steps of its own: one
 * written for it, or its type's idea where that was checked to work on it.
 * `lessonIds` is what lessonsForQuestion gives.
 */
export function desmosTipFor(question, lessonIds) {
  if (question?.section !== 'math') return null;
  if (BANK_TIPS[question.id]) return { idea: BANK_TIPS[question.id] };
  if (!TYPE_TIP_FITS.has(question.id) || lessonIds.length !== 1) return null;
  const tip = DESMOS_LESSONS[lessonIds[0]];
  return tip ? { lesson: lessonIds[0], ...tip } : null;
}
