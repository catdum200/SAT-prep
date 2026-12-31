/**
 * Desmos tips for the question bank (data/questions.json), whose questions
 * have no steps of their own.
 *
 * TYPE_TIP_FITS: the idea for the question's type (js/desmos-lessons.js) was
 * read against that very question and works on it as written.
 * BANK_TIPS: it does not, so the question has a tip of its own.
 * A question in neither shows no tip: a tip that does not work is worse than
 * none. tests/desmos.test.mjs fails when a new question has not been checked.
 *
 * Every calculation in BANK_TIPS was run on the College Board's own Desmos page
 * and compared with the answer key.
 */

export const TYPE_TIP_FITS = new Set([
  'adv-easy-001', 'adv-easy-002', 'adv-easy-006', 'adv-easy-007', 'adv-easy-012', 'adv-easy-016',
  'adv-hard-004', 'adv-medium-002', 'adv-medium-003', 'adv-medium-004', 'adv-medium-005',
  'adv-medium-011', 'adv-medium-014', 'adv-medium-018',
  'alg-easy-007', 'alg-easy-011', 'alg-easy-012', 'alg-easy-013', 'alg-easy-015', 'alg-easy-017',
  'alg-hard-004', 'alg-hard-014', 'alg-medium-001', 'alg-medium-005', 'alg-medium-006',
  'alg-medium-007', 'alg-medium-011', 'alg-medium-014', 'alg-medium-015',
  'geo-easy-001', 'geo-easy-003', 'geo-easy-004', 'geo-easy-006', 'geo-easy-008', 'geo-easy-009',
  'geo-easy-014', 'geo-easy-015', 'geo-easy-016', 'geo-easy-018', 'geo-medium-003', 'geo-medium-006',
  'psda-easy-002', 'psda-easy-006', 'psda-easy-007', 'psda-easy-008', 'psda-easy-013', 'psda-easy-014',
  'psda-medium-012', 'psda-medium-017',
].map((id) => `math-${id}`));

const TIPS = {
  /* ------------------------------------------------------ advanced math */
  'adv-easy-009': 'Losing half each week means multiplying by 0.5 once a week. Type $6400 * 0.5^{3}$ for 3 weeks and read the value.',
  'adv-easy-013': 'The expression has the same value for every $n$, so pick one. Type it as $f(n)$, then type $f(2)$. That value is $k$.',
  'adv-easy-015': 'Type the equation with x1 for $x$ and ~ for the equals sign: $3^{x_1 - 1} \\sim 81$. Desmos shows $x_1$.',
  'adv-easy-017': 'Type the function with $x$ in place of $t$: $f(x) = 800(1 / 2)^{x / 5}$. Then type $f(20)$ and read the mass after 20 days.',
  'adv-easy-018': 'Type the points $(3, -2)$ and $(5, 6)$, then type each choice. Only one parabola goes through both dots.',
  'adv-hard-007': 'Type both equations as printed and click the two points where the circle and the line cross. Then type the two $y$-values added together.',
  'adv-hard-011': 'Type $y = $ the whole expression from the question, both fractions, then $y = $ each choice. The answer is the choice whose graph lands exactly on top of the first one.',
  'adv-hard-012': 'Test with two different numbers. Type $a = 4$ and $b = 9$, then type the expression and each choice. The choice with the same value is the answer.',
  'adv-hard-013': 'Type $y = x^{4} - 13x^{2} + 36$ and click every place it crosses the x-axis. There are four, not two. Then type each $x$-value squared, with negatives in parentheses, and add all four.',
  'adv-hard-014': 'Type both equations as printed, with $x$ and $y$, and click the point where the graphs cross. Then multiply its two numbers.',
  'adv-hard-015': 'Say it as an equation: the period with 5 more meters is 3 times the old one. Type $2\\sqrt{x_1 + 5} \\sim 3 * 2\\sqrt{x_1}$. Desmos shows the original length, $x_1$.',
  'adv-hard-017': 'Type $y = 2x^{2} - 12x$ without the $k$ and click the lowest point. It is at $-18$, and it should be at $-5$, so $k = -5 - (-18) = 13$. Now type $f(x) = 2x^{2} - 12x + 13$ and $f(1)$.',
  'adv-hard-018': 'From $t = 1$ to $t = 3$ the population is multiplied by $108 / 12$, which takes two hours. One hour is the square root of that. Type $108 * \\sqrt{108 / 12}$ to go one more hour, from $t = 3$ to $t = 4$.',
  'adv-medium-001': 'Type $y = $ the whole fraction from the question, top and bottom, then $y = $ each choice. The answer is the choice whose graph lands exactly on top of the first one.',
  'adv-medium-007': '$D$ counts thousands, so 1,440,000 downloads is 1440. Type $90 * 2^{x_1 / 3} \\sim 1440$ and Desmos shows the number of months, $x_1$.',
  'adv-medium-008': 'Type $y = $ the function and look at the three places where it meets the x-axis. At two of them it goes through to the other side. At one it only touches and turns back. Click that point and read its $x$.',
  'adv-medium-010': 'Type $y = $ the whole expression from the question, both fractions, then $y = $ each choice. The answer is the choice whose graph lands exactly on top of the first one.',
  'adv-medium-012': 'Test with 1 day, which is 24 hours. Type $80(1 / 2)^{24 / 12}$ to get the real mass. Then type each choice with 1 in place of $d$. The one with the same value is the answer.',
  'adv-medium-013': 'Both sides are equal when one divided by the other is 1. Type $f(x) = 9^{x - 1} / 27^{x + 2}$, then type $f$ of each choice, such as $f(4)$. The answer is the one that gives 1.',
  'adv-medium-016': 'Type $y = (x - 2)(x + 6)$ without the $a$ and click the lowest point. Its $y$ is $-16$. The real lowest value is $-32$, so type $-32 / -16$ to get $a$.',
  'adv-medium-017': 'The ball lands when its height is 0. Type $y = -3(x - 2)^{2} + 27$ and click the point on the right where the graph crosses the x-axis. Its $x$ is the time. The top of the graph is the highest point, not the landing.',

  /* ------------------------------------------------------------ algebra */
  'alg-easy-004': 'The slope is the change in $y$ over the change in $x$. Type $(5 - (-4)) / (3 - 0)$ and read it.',
  'alg-easy-006': 'Desmos only graphs $x$ and $y$, so use $x$ for mugs and $y$ for bowls. Type $x + y = 30$ and $x - y = 6$, zoom out until you see them cross, and click the point. The $x$ is the number of mugs.',
  'alg-easy-010': 'Put in the 8 markers and find where the money runs out: type $4(8) + 7x_1 \\sim 100$. Then round $x_1$ down, because going over the limit is not allowed.',
  'alg-easy-016': 'Find where the money runs out: type $11 + 7x_1 \\sim 60$. If $x_1$ is not a whole number, round it down.',
  'alg-easy-018': 'Find when the two gyms cost the same: type $30 + 18x_1 \\sim 24x_1$. At that month they tie. Gym A has to be less, so the answer is the next whole number.',
  'alg-hard-001': 'Test with a number. Let $k = 1$ and type $\\frac{2(x_1 - 3)}{5} \\sim 1 + \\frac{x_1}{4}$, with $x_1$ standing for $P$. Then type each choice with 1 in place of $k$ and match the value.',
  'alg-hard-005': 'For infinitely many solutions, the second equation is the first one multiplied by some number. Type $8 / (2 / 3)$ to find that number, 12. So $d$ is $12 * 5$ and $c$ is $12 / 4$. Type $(12 * 5) / (12 / 4)$.',
  'alg-hard-007': 'To fit the most hardcovers, take the fewest paperbacks, 6. Type $0.8x_1 + 0.5(6) \\sim 15.6$ and round $x_1$ down. Then add the 6 paperbacks to check that the load is not over 24 parcels.',
  'alg-hard-008': 'The highest point of the shared region is where the two lines cross, so that point has $y = 12$. Type $y = \\frac{1}{2}x + 9$ and $y = 12$ and click where they cross, at $x = 6$. The other line goes through $(6, 12)$ too, so type $12 + 3(6)$ to get $k$.',
  'alg-hard-009': 'From $(p, 0)$ to $(0, 5p)$ the slope is $-5$, so $f(x) = -5x + 5p$. Put in $f(3) = -7$ with x1 for $p$: type $-5(3) + 5x_1 \\sim -7$.',
  'alg-hard-010': 'Let Desmos try every number of small vases. Type $s = [1...49]$, one for each count that leaves room for a large vase. A count works when the money left, $900 - 18s$, splits evenly into 30s. Type length(s[mod(900 - 18s, 30) = 0]) and Desmos counts them.',
  'alg-hard-011': 'Both sides have to match piece by piece. The $x$ parts match when $a = 3 * 2$. The plain numbers match when $3x_1 \\sim 12$, with $x_1$ standing for $b$. Then add $a$ and $b$.',
  'alg-hard-015': 'Type both equations as printed and click the point where the lines cross. Then type its $y$ squared minus its $x$ squared.',
  'alg-hard-016': 'Divide the second inequality by 3, so it says $y > 3x + \\frac{2k}{3}$. The lines have the same slope, so nothing is shared once the second one starts at 12 or higher. Type $\\frac{2x_1}{3} \\sim 12$ to get the least $k$.',
  'alg-hard-018': 'The line goes from $(2b, 0)$ to $(0, b)$, so its slope is $-1/2$. Start at $(6, 5)$ and go 6 to the left to reach the y-axis: type $5 + 6 * (1 / 2)$.',
  'alg-medium-002': 'One garage loses cars and the other gains them: type $48 - 3x_1 \\sim 12 + 6x_1$. That gives the hours. The question asks for cars, so type $12 + 6x_1$ on the next line.',
  'alg-medium-003': 'Test with a number. Let $s = 1$ and type $4(x_1 + 3) \\sim 7x_1 - 9$, with $x_1$ standing for $L$. Then type each choice with 1 in place of $s$ and match the value.',
  'alg-medium-004': 'The new bracket weighs $9 + 3$ and the new carton weighs $14 - 5$. To check a choice, test 2 brackets: type $(9 + 3) * 2 + (14 - 5)$, then each choice with 2 in place of $n$, and match the value.',
  'alg-medium-008': 'No solution means both lines have the same slope, so the $x$ numbers and the $y$ numbers make equal fractions. Type $\\frac{x_1}{10} \\sim \\frac{10}{-4}$, with $x_1$ standing for $k$.',
  'alg-medium-009': 'Find where the platform reaches its limit: type $165 + 62x_1 \\sim 1500$. Then round $x_1$ down, because going over is not allowed.',
  'alg-medium-010': 'Find when the two plans cost the same: type $40 + 22x_1 \\sim 30x_1$. At that visit they tie. The punch card has to be less, so the answer is the next whole number.',
  'alg-medium-012': 'Use x1 for the minutes pump A runs. Pump B runs 6 minutes less. Type $4x_1 + 6(x_1 - 6) \\sim 104$ and read $x_1$.',
  'alg-medium-017': 'Put in the 5 microphones and find where the money runs out: type $35x_1 + 60(5) \\sim 400$. Then round $x_1$ down.',
  'alg-medium-018': 'Put in the 6 soil crates and find where the cooler is full: type $7.5(6) + 12x_1 \\sim 90$. Then round $x_1$ down.',

  /* ----------------------------------------------------------- geometry */
  'geo-easy-002': 'The second tank has radius $2 * 5 = 10$ and height 8. Type $\\pi * 10^{2} * 8$, then type each choice and match the decimal. Type pi for $\\pi$.',
  'geo-easy-005': 'The cable is the longest side, so add the squares: type $\\sqrt{7^{2} + 24^{2}}$. Type sqrt for the root.',
  'geo-easy-007': 'The two sharp angles add to 90, so the cosine of one is the sine of the other, and no work is needed. To see it, set Desmos to degrees with the wrench and type $\\cos(90 - \\arcsin(8 / 17))$, then match the decimal with the choices.',
  'geo-easy-010': 'The number after the equals sign is the radius squared. Type $\\sqrt{49}$.',
  'geo-easy-013': 'The outside angle equals the two far inside angles added together. Type $(2x_1 + 9) + (x_1 + 27) \\sim 5x_1 - 12$. The question asks for the angle, not $x$, so type $5x_1 - 12$ on the next line.',
  'geo-easy-017': 'Use x1 for the angle: the part of the circle times the whole way around equals the crust. Type $\\frac{x_1}{360} * 2\\pi * 9 \\sim 3\\pi$ and read $x_1$.',
  'geo-hard-001': 'Type the circle as printed and $x = 9$ on the next line. Click the two points where they cross. The distance is the difference between their $y$-values.',
  'geo-hard-003': 'Sine is 2 times cosine, so the side across from $J$ is 2 times the side next to it. Use 2 and 1. The longest side is $\\sqrt{2^{2} + 1^{2}}$. For angle $L$ the two sides trade places, so type $\\frac{1}{\\sqrt{5}} * \\frac{2}{\\sqrt{5}}$.',
  'geo-hard-004': 'In the small triangle, the two half angles add to $180 - 118$. The full angles $B$ and $C$ are twice that. Type $180 - 2(180 - 118)$ to get angle $A$.',
  'geo-hard-005': 'Arc length is radius times angle, so find the radius first: type $\\frac{3\\pi}{5}x_1 \\sim 12\\pi$. The area is half the radius squared times the angle: type $\\frac{1}{2}x_1^{2} * \\frac{3\\pi}{5}$ and match the decimal with the choices.',
  'geo-hard-007': 'The box is as tall as the ball, $2r$, so its volume is $2\\pi r^{3} = 54$. The ball is $\\frac{4}{3}\\pi r^{3}$, which is $\\frac{2}{3}$ of the box. Type $54 - (2 / 3) * 54$.',
  'geo-hard-010': 'The base diagonal is $\\sqrt{12^{2} + 9^{2}} = 15$. The rod is the longest side: type $\\sqrt{15^{2} + 8^{2}}$. Sine is the height, 8, over the rod. Type that fraction and match its decimal.',
  'geo-hard-012': 'Volume is $\\pi r^{2}h$ and the curved surface is $2\\pi rh$. Volume divided by curved surface is $r / 2$, so type $2 * 600\\pi / (120\\pi)$ to get the radius. Put parentheses around the bottom.',
  'geo-hard-018': 'The area of a sector is half the radius times the arc. Type $\\frac{1}{2} * 12x_1 \\sim 48$ to get the radius. The angle in radians is arc over radius, so type $12 / x_1$ on the next line.',
  'geo-medium-001': 'The new radius is 1.5 times the old one, and it is squared in the volume. The new height is 0.8 times the old one. Type $330 * 1.5^{2} * 0.8$.',
  'geo-medium-002': 'Angles on the same side between parallel lines add to 180. Type $(3x_1 + 10) + (2x_1 + 20) \\sim 180$. Then type $3x_1 + 10$ and $2x_1 + 20$ on their own lines and take the smaller one.',
  'geo-medium-004': 'The edge is the arc plus two straight sides. Type $6 * \\frac{2\\pi}{3} + 6 + 6$, then type each choice and match the decimal.',
  'geo-medium-005': 'Half of 8 is 4 and half of 12 is 6, so the radius squared is $k + 4^{2} + 6^{2}$. It has to be $10^{2}$, so type $10^{2} - 4^{2} - 6^{2}$. To check, type the circle with your $k$ and look at its top and bottom points: they should be 20 apart.',
  'geo-medium-007': 'Add the two pieces on one line: type $5 * 4 * 2 + \\pi * 3^{2} * 2$, then type each choice and match the decimal.',
  'geo-medium-008': 'The whole side $RS$ is $8 + 12$. Match small over big: type $\\frac{x_1}{25} \\sim \\frac{8}{8 + 12}$ and read $x_1$.',
  'geo-medium-009': 'Half the bar is 12, the distance to the center is 5, and the radius is the longest side of that right triangle. The diameter is twice the radius: type $2\\sqrt{12^{2} + 5^{2}}$.',
  'geo-medium-010': 'With $\\tan J = \\frac{3}{4}$, the sides are in the ratio 3, 4, and $\\sqrt{3^{2} + 4^{2}} = 5$. $KL$ is across from $J$, so it is the 3 part: type $20 * 3 / 5$.',
  'geo-medium-011': 'Surface area grows by the scale squared, so the scale is $\\sqrt{4} = 2$. Volume grows by the scale cubed: type $30 * 2^{3}$.',
  'geo-medium-015': 'Tangent is the height over the 80 meters. Set Desmos to degrees first: click the wrench and choose Degrees. Then type $80 * \\tan(55)$.',
  'geo-medium-017': 'Type the equation as printed and click the top and bottom points of the circle, $(4, 5)$ and $(4, -7)$. The center is halfway between them and the radius is half the distance. Add the three numbers.',
  'geo-medium-018': 'The area of a sector is half the radius times the arc. Type $\\frac{1}{2} * 12 * 15$.',

  /* ------------------------------------------------------ data analysis */
  'psda-easy-001': 'The speed is per second, so turn 4 minutes into seconds on the same line: type $3 * 4 * 60$.',
  'psda-easy-004': 'Five scores with a mean of 12 add up to $5 * 12$. Add the new score and divide by 6: type $(5 * 12 + 24) / 6$.',
  'psda-easy-011': 'Use minutes on both sides: 2 hours is 120 minutes. Type $\\frac{x_1}{120} \\sim \\frac{45}{6}$ and read $x_1$.',
  'psda-easy-015': 'Only count students who do not play strings, so use the brass and percussion rows. Type $(22 + 18) / (40 + 30)$, then type each choice and match the decimal.',
  'psda-easy-018': 'Only count members who have a job. The bottom is everyone with a job, and the top is the seniors among them: type $15 / (15 + 9)$.',
  'psda-hard-002': 'Start from 1. Up 25% is 1.25, and the end is 10% less than the start, 0.9. Type $1.25(1 - x_1 / 100) \\sim 0.9$ and read $x_1$, which is $p$.',
  'psda-hard-005': 'Use x1 for the fraction in greenhouse B, so $1 - x_1$ is in A. Type $82(1 - x_1) + 92x_1 \\sim 86.4$ and read $x_1$.',
  'psda-hard-006': 'The line gives the mean of the $y$-values, not the missing one. The mean of the $x$-values is mean(2, 4, 7, 10, 12), which is 7. Type $2.5 * 7 + 17.5$ to get the mean of the $y$-values, 35. Then type $\\frac{22 + 27 + 37 + 42 + x_1}{5} \\sim 35$.',
  'psda-hard-007': '7 out of 10 pass buyers came on a weekend, so the 45 weekday buyers are the other 3 out of 10. Type $45 / 0.3$ to get all the pass buyers, 150. Weekend buyers are $0.7 * 150$. Then type $300 - 0.7 * 150$.',
  'psda-hard-011': 'Desmos can do the mean: type $(12 * 62 - 8) / 11$ and see that it goes above 62. For the median, the lowest value is gone, so the middle moves up to the next value in order or stays level. It cannot go down.',
  'psda-hard-012': 'Type $f(x) = 240 - 3.5x$. January 15 is 14 days after January 1, so $f(14)$ is the start. One week later is $f(21)$. The change from $f(14)$ to $f(21)$ is the number that goes with $s$.',
  'psda-hard-013': 'Put all the seedlings with spots on the bottom and the treated ones on top: type $\\frac{0.65 * 0.2}{0.65 * 0.2 + 0.35 * 0.35}$. Then type each choice and match the decimal.',
  'psda-hard-016': 'Half the margin is the square root, so square it to undo the root. Type $0.2 * 0.8 / (0.032 / 2)^{2}$ to get $n$.',
  'psda-medium-001': 'Time is the length divided by the speed. Turn meters into millimeters, then seconds into hours: type $252 * 1000 / 35 / 3600$.',
  'psda-medium-003': 'Type the new list, $L = [6, 8, 8, 11, 14, 15, 22, 36]$, then mean(L) - median(L).',
  'psda-medium-004': '30 minutes or more is two columns, so add them. Type $(60 + 30) / (105 + 45)$, then type each choice and match the decimal.',
  'psda-medium-007': 'Type $f(x) = 34x + 210$. The question asks how much greater the prediction is, so the prediction goes first: type $f(4) - 322$.',
  'psda-medium-008': 'Add each year first: $A = 480 + 1250 + 2270$ and $B = 528 + 1400 + 2672$. Then type $100 * (B - A) / A$.',
  'psda-medium-009': 'Each centimeter is $5 / 2$ meters. Change both sides to meters before you multiply: type $(6 * 5 / 2) * (3.2 * 5 / 2)$.',
  'psda-medium-010': 'Only count seeds that did not sprout. There are 200 cilantro seeds. Type $\\frac{0.06 * 200}{0.12 * 300 + 0.06 * 200}$.',
  'psda-medium-011': 'Time is the amount of data divided by the speed. Turn gigabytes into megabits, then seconds into minutes: type $1.8 * 1000 * 8 / 2.4 / 60$.',
  'psda-medium-013': 'The removed sample is the old total minus the new total: type $9 * 14 - 8 * 12.5$.',
  'psda-medium-015': 'The line of best fit goes through the two means, $(70, 130)$. Start there and go up by the slope: type $130 + 3.2(85 - 70)$.',
  'psda-medium-016': '"Or" means count everyone who fits either one, but only once. That is all the blue seedlings plus the red ones that germinated, out of all 240: type $(150 + 63) / 240$. Then type each choice and match the decimal.',
};

export const BANK_TIPS = Object.fromEntries(Object.entries(TIPS).map(([id, text]) => [`math-${id}`, text]));
