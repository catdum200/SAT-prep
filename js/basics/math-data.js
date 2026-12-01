/**
 * Basics for Problem-Solving and Data Analysis: ratios and units, percents,
 * one-variable data, scatterplots, probability, margin of error, and study
 * design. See js/basics/index.js and docs/BASICS.md for the format.
 */

/** A box plot drawn on a graph: whiskers at y = 1.5, the box from y = 1 to 2. */
const boxPlot = (lo, q1, med, q3, hi, x, alt) => ({
  type: 'graph',
  alt,
  height: 130,
  x,
  y: { min: 0, max: 3, step: 1, numbers: false, grid: false },
  segments: [
    { from: [q1, 1], to: [q3, 1] },
    { from: [q1, 2], to: [q3, 2] },
    { from: [q1, 1], to: [q1, 2] },
    { from: [q3, 1], to: [q3, 2] },
    { from: [med, 1], to: [med, 2] },
    { from: [lo, 1.5], to: [q1, 1.5] },
    { from: [q3, 1.5], to: [hi, 1.5] },
    { from: [lo, 1.2], to: [lo, 1.8] },
    { from: [hi, 1.2], to: [hi, 1.8] },
  ],
});

const STUDY_POINTS = [[1, 57], [2, 57], [3, 66], [5, 73], [6, 76], [7, 88], [8, 89], [9, 93]];

export default [
  {
    id: 'b-ratio-basics',
    kind: 'basics',
    section: 'math',
    domain: 'Problem-Solving and Data Analysis',
    skill: 'Ratios, rates, proportional relationships, and units',
    title: 'Ratios, rates and converting units',
    idea: 'A ratio compares two amounts, and a rate compares amounts measured in different units. After this lesson you can find a unit rate, set up and solve a proportion, and convert units by multiplying by fractions that make the old units cancel.',
    sections: [
      {
        heading: 'A ratio compares two amounts',
        body: [
          'A ratio compares two amounts by division. If a class has 12 girls and 8 boys, the ratio of girls to boys is 12 to 8, written 12 : 8 or as the fraction $\\frac{12}{8}$. Order matters: the ratio of boys to girls is 8 to 12.',
          'Like a fraction, a ratio can be simplified by dividing both numbers by the same number. Dividing 12 and 8 by 4 gives 3 : 2, so there are 3 girls for every 2 boys. A ratio can also compare a part with the whole: girls to all students is 12 to 20, or 3 to 5.',
        ],
      },
      {
        heading: 'Rates and unit rates',
        body: [
          'A rate is a ratio of two amounts measured in different units, such as 150 miles in 3 hours. The word per means "for each," and in math it becomes a fraction bar: 150 miles per 3 hours is $\\frac{150 \\text{ miles}}{3 \\text{ hours}}$.',
          'A unit rate is the rate for exactly 1 of the second unit. Divide to find it: $150 \\div 3 = 50$, so the car travels 50 miles per hour. Prices work the same way: 4 pounds of apples for \\$6 cost $6 \\div 4 = 1.5$, or \\$1.50 per pound.',
        ],
      },
      {
        heading: 'Proportions and cross-multiplying',
        body: [
          'Two quantities are proportional when their ratio never changes: if one doubles, so does the other. If 3 cups of flour make 8 muffins, then 6 cups make 16 muffins and 9 cups make 24.',
          'A proportion is an equation saying that two ratios are equal, such as $\\frac{3}{8} = \\frac{x}{20}$, where $x$ is the unknown number of cups for 20 muffins. Keep matching units in matching places: cups on top in both fractions, muffins on the bottom in both.',
          'To solve, cross-multiply: multiply the top of each fraction by the bottom of the other, and set the two products equal. Here that gives $8x = 3 \\times 20 = 60$. Then solve as in the last unit, dividing both sides by 8: $x = \\frac{60}{8} = 7.5$ cups.',
          'Two mistakes are common. One is flipping a fraction, as in $\\frac{3}{8} = \\frac{20}{x}$, which puts cups on top on one side and muffins on top on the other. The other is adding instead of multiplying: 20 muffins is 12 more than 8, but that does not mean 12 more cups. Proportional amounts are multiplied by the same number; they do not go up by the same number.',
        ],
      },
      {
        heading: 'Converting units',
        body: [
          'A conversion factor is a fraction whose top and bottom are the same amount written in different units, such as $\\frac{60 \\text{ minutes}}{1 \\text{ hour}}$. Its top equals its bottom, so it equals 1, and multiplying by it changes the units without changing the amount.',
          'Units cancel the way numbers do: a unit on top cancels the same unit on the bottom. So write each factor with the unit you want to remove on the opposite side. To change 3 hours to minutes, put hours on the bottom: $3 \\text{ hours} \\times \\frac{60 \\text{ minutes}}{1 \\text{ hour}} = 180 \\text{ minutes}$. If the unit you want to remove does not cancel, the factor is upside down.',
          'A rate has two units, so it may need two factors, one for each unit. Multiply all the tops, multiply all the bottoms, then divide.',
          'Area is measured in square units: a square centimeter is a square 1 centimeter on each side. Volume is measured in cubic units: a cubic centimeter is a block 1 centimeter long, 1 centimeter wide and 1 centimeter high. A box holds $\\text{length} \\times \\text{width} \\times \\text{height}$ of them. Because 1 meter is 100 centimeters, a square meter is $100 \\times 100 = 10{,}000$ square centimeters, and a cubic meter is $100 \\times 100 \\times 100 = 1{,}000{,}000$ cubic centimeters. So convert an area with the length factor twice, and a volume with it three times. Density is one more rate: mass (how heavy something is) per volume, such as 8 grams per cubic centimeter.',
        ],
      },
    ],
    terms: [
      { term: 'ratio', meaning: 'A comparison of two amounts by division, such as 3 : 2 or $\\frac{3}{2}$.' },
      { term: 'rate', meaning: 'A ratio of amounts measured in different units, such as miles per hour.' },
      { term: 'unit rate', meaning: 'A rate for exactly 1 of the second unit, such as 50 miles per 1 hour.' },
      { term: 'proportional', meaning: 'Two quantities are proportional when their ratio stays the same: double one and the other doubles.' },
      { term: 'proportion', meaning: 'An equation saying two ratios are equal, such as $\\frac{3}{8} = \\frac{x}{20}$.' },
      { term: 'cross-multiply', meaning: 'In a proportion, multiply the top of each fraction by the bottom of the other and set the products equal.' },
      { term: 'conversion factor', meaning: 'A fraction equal to 1 that changes units, such as $\\frac{60 \\text{ minutes}}{1 \\text{ hour}}$.' },
      { term: 'density', meaning: 'Mass per volume, such as grams per cubic centimeter.' },
    ],
    examples: [
      {
        problem: 'A printer prints 45 pages in 3 minutes. At this rate, how many pages does it print in 8 minutes?',
        steps: [
          'Write the rate with pages on top: $\\frac{45 \\text{ pages}}{3 \\text{ minutes}}$.',
          'Set up a proportion with pages on top on both sides, where $x$ is the unknown number of pages: $\\frac{45}{3} = \\frac{x}{8}$.',
          'Cross-multiply: $3x = 45 \\times 8 = 360$.',
          'Divide both sides by 3: $x = 120$.',
          'Check with the unit rate: $45 \\div 3 = 15$ pages per minute, and $15 \\times 8 = 120$.',
        ],
        answer: '120 pages',
      },
      {
        problem: 'A person walks at 3 miles per hour. How many feet per minute is that? (1 mile = 5,280 feet)',
        steps: [
          'Write the rate as a fraction with its units: $\\frac{3 \\text{ miles}}{1 \\text{ hour}}$.',
          'Miles must become feet. Miles is on top, so use a factor with miles on the bottom: $\\frac{5280 \\text{ feet}}{1 \\text{ mile}}$.',
          'Hours must become minutes. Hours is on the bottom, so use a factor with hours on top: $\\frac{1 \\text{ hour}}{60 \\text{ minutes}}$.',
          'Multiply: $\\frac{3 \\text{ miles}}{1 \\text{ hour}} \\times \\frac{5280 \\text{ feet}}{1 \\text{ mile}} \\times \\frac{1 \\text{ hour}}{60 \\text{ minutes}}$. Miles cancel and hours cancel, leaving feet on top and minutes on the bottom.',
          'Multiply the tops and divide by the bottoms: $\\frac{3 \\times 5280}{60} = \\frac{15840}{60} = 264$.',
        ],
        answer: '264 feet per minute',
      },
      {
        problem: 'A rug covers 6 square meters. How many square centimeters is that? (1 meter = 100 centimeters)',
        steps: [
          'A square meter is a square 1 meter, or 100 centimeters, on each side.',
          'So 1 square meter holds $100 \\times 100 = 10{,}000$ square centimeters.',
          'Multiply: $6 \\times 10{,}000 = 60{,}000$.',
        ],
        answer: '60,000 square centimeters',
      },
    ],
    check: [
      {
        prompt: 'A recipe uses 2 cups of rice for every 5 cups of water. How many cups of water are needed for 6 cups of rice?',
        choices: ['9', '2.4', '15', '30'],
        answer: 2,
        why: 'Rice goes from 2 cups to 6, which is 3 times as much, so the water must be 3 times as much too: $5 \\times 3 = 15$. Cross-multiplying $\\frac{2}{5} = \\frac{6}{x}$ gives the same: $2x = 30$, so $x = 15$. Getting 9 adds the 4 extra cups instead of multiplying.',
      },
      {
        prompt: 'How many hours is 150 minutes?',
        choices: ['2.5', '1.5', '9,000', '2.3'],
        answer: 0,
        why: 'Multiply by $\\frac{1 \\text{ hour}}{60 \\text{ minutes}}$ so that minutes cancel: $150 \\div 60 = 2.5$ hours. 9,000 uses the factor upside down, multiplying by 60 instead of dividing, and 2.3 writes 2 hours 30 minutes as if it were a decimal.',
      },
      {
        prompt: 'A machine fills 4 bottles per second. How many bottles does it fill per hour? (1 hour = 60 minutes and 1 minute = 60 seconds)',
        choices: ['240', '3,600', '900', '14,400'],
        answer: 3,
        why: 'Seconds must become hours, which takes two factors: $4 \\times 60 \\times 60 = 14{,}400$ bottles per hour. 240 converts seconds to minutes and stops there; every unit has to be converted.',
      },
      {
        prompt: 'A floor has an area of 3 square meters. How many square centimeters is that? (1 meter = 100 centimeters)',
        choices: ['300', '30,000', '3,000,000', '0.03'],
        answer: 1,
        why: 'A square meter is 100 centimeters by 100 centimeters, which is $100 \\times 100 = 10{,}000$ square centimeters, so 3 square meters is 30,000 square centimeters. 300 uses the length factor only once, as if area were a length.',
      },
    ],
  },
  {
    id: 'b-pct-basics',
    kind: 'basics',
    section: 'math',
    domain: 'Problem-Solving and Data Analysis',
    skill: 'Percentages',
    title: 'Percents from scratch',
    idea: 'Percent means per hundred. After this lesson you can switch between percents, decimals and fractions, find a percent of a number, make a percent increase or decrease with one multiplication, and find a percent change.',
    sections: [
      {
        heading: 'Percent means per hundred',
        body: [
          'Percent means "per hundred," and the sign % stands for it. 35% means 35 out of every 100: the fraction $\\frac{35}{100}$, or the decimal 0.35. 100% is the whole amount, 50% is half of it, and more than 100% is more than the whole.',
          'To change a percent to a decimal, divide by 100, which moves the decimal point two places left: 35% = 0.35, 7% = 0.07 (not 0.7), 120% = 1.2 and 0.5% = 0.005. To change a decimal to a percent, multiply by 100: 0.6 = 60%.',
          'To change a fraction to a percent, divide its top by its bottom, then multiply by 100: $\\frac{3}{8} = 3 \\div 8 = 0.375$, which is 37.5%.',
        ],
      },
      {
        heading: 'Finding a percent of a number',
        body: [
          'Of means multiply. To find 30% of 80, write the percent as a decimal and multiply: $0.30 \\times 80 = 24$.',
          'To find what percent one number is of another, divide the part by the whole, then multiply by 100. "18 is what percent of 24?" gives $18 \\div 24 = 0.75$, which is 75%. The whole is the number after the word of.',
          'When the whole is the unknown, write an equation. "12 is 40% of what number?" becomes $0.40x = 12$, where $x$ is the number. Solve it as in the first algebra unit, dividing both sides by 0.40: $x = 30$.',
        ],
      },
      {
        heading: 'Increase or decrease in one step',
        body: [
          'A 20% increase keeps the whole amount (100%) and adds 20% more, which gives 120% of it. So you can multiply by 1.20 in one step: 50 increased by 20% is $50 \\times 1.20 = 60$.',
          'A 20% decrease leaves 100% minus 20%, which is 80%, so multiply by 0.80: 50 decreased by 20% is $50 \\times 0.80 = 40$. The number you multiply by is called the multiplier.',
        ],
        list: [
          'Up 20%: multiply by 1.20',
          'Down 20%: multiply by 0.80',
          'Up 5%: multiply by 1.05',
          'Down 35%: multiply by 0.65',
          'Up 100% (doubling): multiply by 2',
        ],
      },
      {
        heading: 'Two changes in a row, and working backward',
        body: [
          'Two changes in a row multiply. A price that goes up 10% and then down 10% ends at $1.10 \\times 0.90 = 0.99$ times the start: 99% of it, a 1% decrease overall. It does not come back to where it began, because the second 10% is taken from the new, larger price.',
          'To work backward from a final amount, call the original amount $x$. If a coat costs \\$40 after a 20% discount, then $0.80x = 40$, so $x = 40 \\div 0.80 = 50$: the coat cost \\$50 before the discount. Do not add 20% of \\$40 back on. That gives \\$48, which is wrong because the 20% was taken from the original price, not from \\$40.',
        ],
      },
      {
        heading: 'Percent change',
        body: [
          'Percent change measures a change against the starting amount, called the original value:',
          '$\\text{percent change} = \\frac{\\text{new value} - \\text{original value}}{\\text{original value}} \\times 100$',
          'A price that rises from \\$40 to \\$50 gives $\\frac{50 - 40}{40} = \\frac{10}{40} = 0.25$, and $0.25 \\times 100 = 25$: a 25% increase. A price that falls from \\$50 to \\$40 changes by the same \\$10, but gives $\\frac{40 - 50}{50} = \\frac{-10}{50} = -0.2$, and $-0.2 \\times 100 = -20$: a 20% decrease. A negative result means a decrease. Always divide by the original value, even when the amount goes down.',
        ],
      },
    ],
    terms: [
      { term: 'percent', meaning: 'Per hundred: 35% means 35 out of every 100, or 0.35.' },
      { term: 'multiplier', meaning: 'The number you multiply by to make a percent change in one step: 1.20 for up 20%, 0.80 for down 20%.' },
      { term: 'percent increase', meaning: 'A rise stated as a percent of the original value.' },
      { term: 'percent decrease', meaning: 'A drop stated as a percent of the original value.' },
      { term: 'percent change', meaning: 'The change divided by the original value, times 100. Negative means a decrease.' },
      { term: 'original value', meaning: 'The starting amount, before a change. Percent changes are measured against it.' },
    ],
    examples: [
      {
        problem: 'What percent of 60 is 45?',
        steps: [
          'The whole is the number after of: 60. The part is 45.',
          'Divide the part by the whole: $45 \\div 60 = 0.75$.',
          'Multiply by 100 to write it as a percent: 75%.',
        ],
        answer: '75%',
      },
      {
        problem: 'A jacket that costs \\$80 is marked down 15%. What is the sale price?',
        steps: [
          'A 15% decrease leaves 100% minus 15%, which is 85% of the price.',
          'Write 85% as a decimal: the multiplier is 0.85.',
          'Multiply: $80 \\times 0.85 = 68$.',
          'Check: 15% of 80 is $0.15 \\times 80 = 12$, and $80 - 12 = 68$.',
        ],
        answer: '\\$68',
      },
      {
        problem: 'A town grew from 2,400 people to 2,700 people. What was the percent increase?',
        steps: [
          'The original value is 2,400 and the new value is 2,700.',
          'Find the change: $2700 - 2400 = 300$.',
          'Divide by the original value: $300 \\div 2400 = 0.125$.',
          'Multiply by 100: 12.5%. The change is positive, so it is an increase.',
        ],
        answer: '12.5%',
      },
      {
        problem: 'After a 25% increase, a ticket costs \\$60. What did it cost before the increase?',
        steps: [
          'Let $x$ be the price before the increase. A 25% increase multiplies by 1.25.',
          'So $1.25x = 60$.',
          'Divide both sides by 1.25: $x = 60 \\div 1.25 = 48$.',
          'Check: $48 \\times 1.25 = 60$.',
        ],
        answer: '\\$48',
      },
    ],
    check: [
      {
        prompt: 'Which decimal is equal to 4%?',
        choices: ['0.4', '0.04', '4.0', '0.004'],
        answer: 1,
        why: 'Percent means per hundred, so 4% is $\\frac{4}{100} = 0.04$. 0.4 moves the decimal point only one place; it equals 40%.',
      },
      {
        prompt: 'A shirt costs \\$30. Its price goes up 10%, and then the new price goes down 10%. What is the final price?',
        choices: ['\\$30.00', '\\$27.00', '\\$33.00', '\\$29.70'],
        answer: 3,
        why: 'Up 10% multiplies by 1.10: $30 \\times 1.10 = 33$. Down 10% then multiplies the new price by 0.90: $33 \\times 0.90 = 29.70$. It does not return to \\$30, because the second 10% is taken from \\$33, a larger amount.',
      },
      {
        prompt: 'A club had 80 members last year and has 60 members this year. What is the percent decrease?',
        choices: ['25%', 'About 33%', '20%', '75%'],
        answer: 0,
        why: 'The club lost 20 members, and percent change divides by the original value: $\\frac{20}{80} = 0.25$, a 25% decrease. About 33% divides by the new value, 60, instead of the original 80.',
      },
      {
        prompt: 'After a 20% discount, a lamp costs \\$36. What was its price before the discount?',
        choices: ['\\$43.20', '\\$28.80', '\\$45.00', '\\$180.00'],
        answer: 2,
        why: 'The sale price is 80% of the original, so $0.80x = 36$ and $x = 36 \\div 0.80 = 45$. \\$43.20 adds 20% of the sale price back on, but the 20% was taken from the original price, not from \\$36.',
      },
    ],
  },
  {
    id: 'b-stats-center',
    kind: 'basics',
    section: 'math',
    domain: 'Problem-Solving and Data Analysis',
    skill: 'One-variable data: distributions and measures of center and spread',
    title: 'Mean, median, mode and spread',
    idea: 'A list of numbers can be summed up by its center and its spread. After this lesson you can find the mean, median, mode and range, say what a standard deviation measures, and predict how an outlier moves the mean and the median.',
    sections: [
      {
        heading: 'Data and the mean',
        body: [
          'Data are values collected by counting or measuring, and a data set is the whole list. Here is a data set: the minutes 5 students spent on homework last night were 20, 35, 25, 60 and 35.',
          'The mean, also called the average, is the total divided by the number of values: $\\frac{20 + 35 + 25 + 60 + 35}{5} = \\frac{175}{5} = 35$ minutes.',
          'Turned around, the same idea gives a tool the SAT uses often: $\\text{total} = \\text{mean} \\times \\text{number of values}$. If 4 tests have a mean score of 80, the 4 scores add up to $4 \\times 80 = 320$, whatever the scores were.',
        ],
      },
      {
        heading: 'The median and the mode',
        body: [
          'The median is the middle value once the list is sorted from least to greatest. Sorted, the homework times are 20, 25, 35, 35, 60, and the middle (3rd) value is 35. Always sort first: the middle of the unsorted list, 25, is not the median.',
          'With an even number of values there are two middle values, and the median is their mean. For 4, 7, 9, 15 the middle two are 7 and 9, so the median is $\\frac{7 + 9}{2} = 8$, a number that is not in the list. For 11 values the median is the 6th; for 12 values it is the mean of the 6th and 7th.',
          'The mode is the value that appears most often: 35 in the homework list. A list can have more than one mode, or none if no value repeats.',
        ],
      },
      {
        heading: 'Spread: range and standard deviation',
        body: [
          'Two data sets can share a center but differ in spread, which is how far apart their values are. The lists 48, 49, 50, 51, 52 and 10, 30, 50, 70, 90 both have mean 50 and median 50, but the second is far more spread out.',
          'The range is the greatest value minus the least. The first list has range $52 - 48 = 4$; the second has range $90 - 10 = 80$.',
          'The standard deviation measures how far the values typically are from the mean. Values bunched close to the mean give a small standard deviation; values far from it give a large one. If every value is the same, it is 0. The SAT does not ask you to calculate a standard deviation, only to compare them: look for the data set whose values sit farther from its center.',
          'A large standard deviation means spread-out values, not large values. Adding 100 to every value raises the mean by 100 but leaves the spread, and so the standard deviation, unchanged.',
        ],
      },
      {
        heading: 'Outliers pull the mean, not the median',
        body: [
          'An outlier is a value far from the rest of the data. Suppose the student who did 60 minutes of homework had done 160 instead: the list becomes 20, 25, 35, 35, 160.',
          'The total grows by 100, so the mean jumps from 35 to $\\frac{275}{5} = 55$. The median is still the middle value, 35, because the sorted order did not change. The range grows from 40 to 140, and the standard deviation grows too.',
          'So an outlier pulls the mean toward itself, while the median moves little or not at all. That is why the median often describes a typical value better than the mean when a data set has an outlier. Removing an outlier works in reverse: the mean moves a lot and the median hardly changes.',
        ],
      },
    ],
    terms: [
      { term: 'data set', meaning: 'A list of values collected by counting or measuring.' },
      { term: 'mean', meaning: 'The total of the values divided by how many values there are; also called the average.' },
      { term: 'median', meaning: 'The middle value of a sorted list, or the mean of the two middle values when the count is even.' },
      { term: 'mode', meaning: 'The value that appears most often.' },
      { term: 'spread', meaning: 'How far apart the values of a data set are.' },
      { term: 'range', meaning: 'The greatest value minus the least value.' },
      { term: 'standard deviation', meaning: 'A measure of spread: how far the values typically are from the mean.' },
      { term: 'outlier', meaning: 'A value far away from the rest of the data.' },
    ],
    examples: [
      {
        problem: 'Find the mean, median and range of 12, 7, 3, 10, 14, 2.',
        steps: [
          'Sort the list: 2, 3, 7, 10, 12, 14.',
          'Mean: add the values, $2 + 3 + 7 + 10 + 12 + 14 = 48$, and divide by the 6 values: $48 \\div 6 = 8$.',
          'Median: there are 6 values, an even number, so take the mean of the 3rd and 4th: $\\frac{7 + 10}{2} = 8.5$.',
          'Range: greatest minus least, $14 - 2 = 12$.',
        ],
        answer: 'Mean 8, median 8.5, range 12',
      },
      {
        problem: 'The mean of 5 numbers is 12. When a sixth number is added, the mean of all 6 becomes 13. What is the sixth number?',
        steps: [
          'Use total = mean times number of values. The first 5 numbers total $5 \\times 12 = 60$.',
          'All 6 numbers total $6 \\times 13 = 78$.',
          'The sixth number is the difference between the totals: $78 - 60 = 18$.',
          'Check: $\\frac{60 + 18}{6} = \\frac{78}{6} = 13$.',
        ],
        answer: '18',
      },
      {
        problem: 'Both lists have a mean of 10. Which has the greater standard deviation? List P: 8, 9, 10, 11, 12. List Q: 2, 6, 10, 14, 18.',
        steps: [
          'In list P every value is within 2 of the mean, 10.',
          'In list Q the values are as much as 8 away from 10.',
          'Values farther from the mean give a greater standard deviation.',
        ],
        answer: 'List Q',
      },
    ],
    check: [
      {
        prompt: 'What is the median of 9, 2, 7, 4, 12, 6?',
        choices: ['5.5', '7', 'About 6.7', '6.5'],
        answer: 3,
        why: 'Sort first: 2, 4, 6, 7, 9, 12. With 6 values the median is the mean of the 3rd and 4th: $\\frac{6 + 7}{2} = 6.5$. 5.5 takes the two middle values before sorting, 7 and 4.',
      },
      {
        prompt: "Ana's first 4 quiz scores have a mean of 80. What score does she need on her 5th quiz to make the mean of all 5 scores 82?",
        choices: ['84', '90', '82', '410'],
        answer: 1,
        why: 'Work with totals. Four scores with mean 80 total $4 \\times 80 = 320$, and five scores with mean 82 must total $5 \\times 82 = 410$, so she needs $410 - 320 = 90$. 84 averages the new score with 80 as if 80 were one score, but it stands for four.',
      },
      {
        prompt: 'In the list 30, 32, 35, 36, 38, the value 38 is replaced by 95. Which statement is true?',
        choices: [
          'The median increases, and the mean stays the same.',
          'The mean and the median both increase.',
          'The mean increases, and the median stays the same.',
          'The mean and the median both stay the same.',
        ],
        answer: 2,
        why: 'The total rises by 57, so the mean rises, from 34.2 to 45.6. The sorted list is 30, 32, 35, 36, 95, and its middle value is still 35. An outlier pulls the mean but not the median, so it is wrong to say both increase.',
      },
      {
        prompt: 'Which list has the greatest standard deviation?',
        choices: ['10, 30, 50, 70, 90', '96, 97, 98, 99, 100', '1, 2, 3, 4, 5', '20, 20, 20, 20, 20'],
        answer: 0,
        why: 'Standard deviation measures how far values typically sit from their mean. In 10, 30, 50, 70, 90 the values are as much as 40 away from the mean of 50. The list 96 to 100 has the largest values, but they sit within 2 of their mean of 98, so its spread is small.',
      },
    ],
  },
  {
    id: 'b-stats-displays',
    kind: 'basics',
    section: 'math',
    domain: 'Problem-Solving and Data Analysis',
    skill: 'One-variable data: distributions and measures of center and spread',
    title: 'Dot plots, frequency tables, histograms and box plots',
    idea: 'Data are often shown as a picture or a table instead of a list. After this lesson you can read dot plots, frequency tables, histograms and box plots, and find the mean or median of data given in a frequency table.',
    sections: [
      {
        heading: 'Dot plots',
        body: [
          'A dot plot draws one dot above a number line for each value in the data set. Dots stack up when a value repeats, so the tallest stack is the mode.',
          'The dot plot shows how many books each of 15 students read last month. Read it by counting dots: one student read 0 books, three read 1, five read 2, three read 3, two read 4 and one read 5. The mode is 2. With 15 values the median is the 8th; counting dots from the left, the 8th dot is in the stack over 2, so the median is 2.',
        ],
        figure: {
          type: 'dotplot',
          alt: 'Dot plot of books read last month by 15 students: one dot at 0, three at 1, five at 2, three at 3, two at 4 and one at 5.',
          min: 0,
          max: 5,
          step: 1,
          values: [0, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 4, 4, 5],
          title: 'Books read last month',
        },
      },
      {
        heading: 'Frequency tables',
        body: [
          'A frequency table lists each value once, with its frequency: the number of times it appears. Here is the books data as a frequency table, one row per value:',
        ],
        list: [
          '0 books: frequency 1',
          '1 book: frequency 3',
          '2 books: frequency 5',
          '3 books: frequency 3',
          '4 books: frequency 2',
          '5 books: frequency 1',
        ],
      },
      {
        heading: 'Mean and median from a frequency table',
        body: [
          'The number of data values is the sum of the frequencies, not the number of rows: $1 + 3 + 5 + 3 + 2 + 1 = 15$ students.',
          'Mean: multiply each value by its frequency, add the products, and divide by the number of values. $0(1) + 1(3) + 2(5) + 3(3) + 4(2) + 5(1) = 35$ books, and $35 \\div 15 \\approx 2.33$ books per student.',
          'Median: find the middle position, then count through the frequencies until you reach it. The middle of 15 values is the 8th. The 0 fills position 1, the 1s fill positions 2 to 4 and the 2s fill positions 5 to 9, so the 8th value is 2.',
          'The usual mistakes treat the frequencies as the data: taking the median of the frequency column, or dividing the total by the 6 rows instead of by the 15 values.',
        ],
      },
      {
        heading: 'Histograms',
        body: [
          'A histogram groups the values into intervals of equal width, called bins, and draws one bar for each bin. The height of a bar is the number of values in that bin. The bars touch because the bins follow one another with no gaps.',
          "The histogram shows the commute times of 30 workers. It hides the exact values, so you can't find the exact mean or median from it, but you can find which bin holds the median. With 30 values the median is the mean of the 15th and 16th. The first two bins hold $4 + 9 = 13$ values and the third holds the 14th through the 24th, so the median is between 20 and 30 minutes.",
          'The tallest bar shows the most common bin, which does not always hold the median. And when a few large values make a long tail on the right, they pull the mean up, so the mean is usually greater than the median.',
        ],
        figure: {
          type: 'bars',
          alt: 'Histogram of commute times for 30 workers: 4 took 0 to 10 minutes, 9 took 10 to 20, 11 took 20 to 30, 4 took 30 to 40 and 2 took 40 to 50.',
          categories: ['0-10', '10-20', '20-30', '30-40', '40-50'],
          values: [4, 9, 11, 4, 2],
          histogram: true,
          edges: [0, 10, 20, 30, 40, 50],
          x: { title: 'Commute time (minutes)' },
          y: { title: 'Number of workers', step: 2 },
        },
      },
      {
        heading: 'Box plots',
        body: [
          'A box plot shows five numbers that split the sorted data into four parts with about the same number of values in each: the minimum (least value), the first quartile, the median, the third quartile and the maximum (greatest value). The first quartile (Q1) is the median of the lower half of the data, and the third quartile (Q3) is the median of the upper half.',
          'The box runs from Q1 to Q3, with a line inside it at the median. Lines called whiskers run out to the minimum and the maximum. So the middle half of the data lies inside the box.',
          "In this box plot of 40 people's puzzle times, the minimum is 12 minutes, Q1 is 18, the median is 24, Q3 is 30 and the maximum is 46. The interquartile range is Q3 minus Q1, $30 - 18 = 12$ minutes: the spread of the middle half. The range is $46 - 12 = 34$ minutes.",
          'A long whisker or a wide part of the box means the values there are spread out, not that there are more of them: each of the four parts holds about a quarter of the data. A box plot shows the median, but not the mean.',
        ],
        figure: boxPlot(12, 18, 24, 30, 46,
          { min: 6, max: 50, step: 2, every: 5, title: 'Time to finish the puzzle (minutes)' },
          'Box plot of the times 40 people took to finish a puzzle: minimum 12, first quartile 18, median 24, third quartile 30 and maximum 46 minutes.'),
      },
    ],
    terms: [
      { term: 'dot plot', meaning: 'A number line with one dot above it for each data value; repeated values stack.' },
      { term: 'frequency', meaning: 'The number of times a value appears in a data set.' },
      { term: 'frequency table', meaning: 'A table listing each value once with its frequency.' },
      { term: 'histogram', meaning: 'A bar graph of data grouped into equal-width intervals called bins; each bar height is a count.' },
      { term: 'box plot', meaning: 'A picture of five numbers: the minimum, first quartile, median, third quartile and maximum.' },
      { term: 'quartiles', meaning: 'Q1 is the median of the lower half of the data; Q3 is the median of the upper half.' },
      { term: 'interquartile range', meaning: 'Q3 minus Q1: the spread of the middle half of the data.' },
    ],
    examples: [
      {
        problem: 'A frequency table shows the number of pets in each of 20 homes: 0 pets, frequency 6; 1 pet, frequency 7; 2 pets, frequency 4; 3 pets, frequency 3. Find the median and the mean number of pets.',
        steps: [
          'Add the frequencies to count the homes: $6 + 7 + 4 + 3 = 20$.',
          '20 is even, so the median is the mean of the 10th and 11th values.',
          'The 0s fill positions 1 to 6 and the 1s fill positions 7 to 13, so the 10th and 11th values are both 1. The median is 1.',
          'For the mean, multiply each value by its frequency and add: $0(6) + 1(7) + 2(4) + 3(3) = 24$.',
          'Divide by the 20 homes: $24 \\div 20 = 1.2$.',
        ],
        answer: 'Median 1 pet, mean 1.2 pets',
      },
      {
        problem: 'The box plot summarizes the test scores of 40 students. Find the median, the interquartile range and the range. About how many students scored between Q1 and Q3?',
        figure: boxPlot(52, 68, 76, 84, 98,
          { min: 46, max: 100, step: 2, every: 5, title: 'Test score' },
          'Box plot of 40 test scores: minimum 52, first quartile 68, median 76, third quartile 84 and maximum 98.'),
        steps: [
          'Read the five numbers: minimum 52, Q1 68, median 76, Q3 84, maximum 98.',
          'The median is the line inside the box: 76.',
          'Interquartile range: $84 - 68 = 16$.',
          'Range: $98 - 52 = 46$.',
          'The box holds the middle half of the data: about half of 40, or 20 students.',
        ],
        answer: 'Median 76, interquartile range 16, range 46, about 20 students',
      },
    ],
    check: [
      {
        prompt: 'The dot plot shows the number of goals a soccer team scored in each of its 12 games. What is the median number of goals per game?',
        figure: {
          type: 'dotplot',
          alt: 'Dot plot of goals scored in 12 games: two dots at 0, four at 1, three at 2, two at 3, none at 4 and one at 5.',
          min: 0,
          max: 5,
          step: 1,
          values: [0, 0, 1, 1, 1, 1, 2, 2, 2, 3, 3, 5],
          title: 'Goals scored in a game',
        },
        choices: ['1.5', '1', '1.75', '2.5'],
        answer: 0,
        why: 'Count the 12 dots from the left. The 6th dot is the last one over 1 and the 7th is the first over 2, so the median is $\\frac{1 + 2}{2} = 1.5$. 1 is the mode, the tallest stack, which is a different measure.',
      },
      {
        prompt: 'A frequency table shows the quiz scores in a class: score 6, frequency 2; score 8, frequency 5; score 10, frequency 3. What is the mean score?',
        choices: ['8', 'About 27.3', '8.2', 'About 3.3'],
        answer: 2,
        why: 'Multiply each score by its frequency and add: $6(2) + 8(5) + 10(3) = 82$. There are $2 + 5 + 3 = 10$ scores, so the mean is $82 \\div 10 = 8.2$. 8 averages the three scores as if each appeared only once.',
      },
      {
        prompt: 'The box plot summarizes the weights of 40 apples. What is the interquartile range of the weights?',
        figure: boxPlot(120, 150, 170, 190, 240,
          { min: 90, max: 260, step: 10, every: 2, title: 'Weight (grams)' },
          'Box plot of the weights of 40 apples: minimum 120, first quartile 150, median 170, third quartile 190 and maximum 240 grams.'),
        choices: ['120 grams', '40 grams', '170 grams', '20 grams'],
        answer: 1,
        why: 'The interquartile range is the width of the box: Q3 minus Q1, $190 - 150 = 40$ grams. 120 grams is the range, maximum minus minimum, which measures the spread of all the data rather than the middle half.',
      },
      {
        prompt: 'The histogram shows the heights of 25 plants. Which interval contains the median height?',
        figure: {
          type: 'bars',
          alt: 'Histogram of the heights of 25 plants: 2 from 0 to 10 centimeters, 10 from 10 to 20, 6 from 20 to 30 and 7 from 30 to 40.',
          categories: ['0-10', '10-20', '20-30', '30-40'],
          values: [2, 10, 6, 7],
          histogram: true,
          edges: [0, 10, 20, 30, 40],
          x: { title: 'Height (centimeters)' },
          y: { title: 'Number of plants', step: 2 },
        },
        choices: ['10 to 20 centimeters', '0 to 10 centimeters', '30 to 40 centimeters', '20 to 30 centimeters'],
        answer: 3,
        why: 'With 25 heights the median is the 13th in order. The first two bars hold $2 + 10 = 12$ plants, so the 13th is in the next bar, 20 to 30 centimeters. The tallest bar, 10 to 20, holds the most plants, which makes it the most common interval, not the middle one.',
      },
    ],
  },
  {
    id: 'b-scatter-basics',
    kind: 'basics',
    section: 'math',
    domain: 'Problem-Solving and Data Analysis',
    skill: 'Two-variable data: models and scatterplots',
    title: 'Scatterplots and lines of best fit',
    idea: 'A scatterplot shows how two quantities change together. After this lesson you can describe an association, use a line of best fit to make a prediction, compare an actual value with a predicted one, and tell a linear pattern from an exponential one.',
    sections: [
      {
        heading: 'What a scatterplot shows',
        body: [
          'Some data come in pairs, such as each student\'s hours of study and test score. In statistics each measured quantity is called a variable. A scatterplot draws one point for each pair, with the first value on the horizontal $x$-axis and the second on the vertical $y$-axis.',
          'An association is a pattern linking the two variables. In a positive association, $y$ tends to increase as $x$ increases, so the points rise from left to right. In a negative association, $y$ tends to decrease as $x$ increases, so the points fall. With no association, the points show no rising or falling trend.',
          '"Tends to" is the key phrase. An association describes the overall trend, and some points go against it. It also does not show that one variable causes the other: two things can rise together for some other reason.',
        ],
      },
      {
        heading: 'The line of best fit',
        body: [
          'A line of best fit, or trend line, is a straight line drawn through the middle of the points to model the trend, meaning to describe it with an equation. The points above it balance the points below it. A line drawn by eye, like the one in the scatterplot below, comes close to the exact line a calculator would find. It is written $y = mx + b$, as in the linear units: the slope $m$ is how much $y$ changes when $x$ goes up by 1, and the $y$-intercept $b$ is the value of $y$ when $x$ is 0.',
          'In the scatterplot, the line $y = 5x + 50$ models the test score $y$ after $x$ hours of study. To predict a value, substitute the $x$-value: after 6 hours the predicted score is $5(6) + 50 = 80$.',
          'The slope says each extra hour of study adds about 5 points to the predicted score, and the intercept says a student who studies 0 hours is predicted to score about 50. Say predicted: the line is a model, and real students score above or below it. Predictions far outside the data are unreliable: the line predicts $5(20) + 50 = 150$ points for 20 hours, which is impossible on a 100-point test.',
        ],
        figure: {
          type: 'graph',
          alt: 'Scatterplot of test score against hours studied for 9 students, with a line of best fit, y = 5x + 50, rising from left to right through the middle of the points.',
          x: { min: 0, max: 10, step: 1, title: 'Hours studied' },
          y: { min: 40, max: 100, step: 10, title: 'Test score' },
          scatter: [...STUDY_POINTS, [4, 76]],
          lines: [{ m: 5, b: 50 }],
        },
      },
      {
        heading: 'Actual versus predicted',
        body: [
          'Each data point has an actual $y$-value, the one that was measured. The line gives a predicted $y$-value at the same $x$. The difference, actual minus predicted, is called the residual.',
          'One student studied 4 hours and scored 76. The line predicts $5(4) + 50 = 70$, so the residual is $76 - 70 = 6$: the student scored 6 points more than predicted, and the point sits 6 units above the line. A point below the line has a negative residual. Always subtract in that order, actual minus predicted.',
        ],
        figure: {
          type: 'graph',
          alt: 'The same scatterplot with the point for 4 hours and a score of 76 marked as actual 76; a dashed segment joins it to the line, marked predicted 70 at 4 hours.',
          x: { min: 0, max: 10, step: 1, title: 'Hours studied' },
          y: { min: 40, max: 100, step: 10, title: 'Test score' },
          scatter: STUDY_POINTS,
          lines: [{ m: 5, b: 50 }],
          segments: [{ from: [4, 70], to: [4, 76], dashed: true }],
          points: [
            { at: [4, 76], label: 'actual 76', dir: [-1, 1] },
            { at: [4, 70], label: 'predicted 70', open: true, dir: [1, -1] },
          ],
        },
      },
      {
        heading: 'Linear or exponential?',
        body: [
          'A linear pattern changes by the same amount at each step: adding 6 each time gives 2, 8, 14, 20, 26. Its points lie along a straight line.',
          'An exponential pattern changes by the same percent at each step, which means multiplying by the same number each time. Doubling gives 1, 2, 4, 8, 16, 32, and growing 10% a year multiplies by 1.10 each year. Its points bend into a curve that gets steeper and steeper. When the multiplier is less than 1, as in a 10% drop each year, the curve falls fast at first and then levels off.',
          'To tell them apart in a table whose $x$-values go up evenly, compare each $y$-value with the one before it. Equal differences (subtract) mean linear. Equal ratios (divide) mean exponential.',
        ],
        figure: {
          type: 'graph',
          alt: 'Two graphs from x = 0 to x = 5: a straight line that adds 6 at each step, and an exponential curve that doubles at each step, starting lower and bending upward until both reach 32 at x = 5.',
          x: { min: 0, max: 5, step: 1, title: 'x' },
          y: { min: 0, max: 35, step: 5, title: 'y' },
          curves: [
            { fn: '6x+2', label: 'linear: adds 6', labelX: 1.5, dir: [-1, 1] },
            { fn: '2^x', label: 'exponential: doubles', tone: 2, labelX: 3.6, dir: [1, -1] },
          ],
        },
      },
    ],
    terms: [
      { term: 'scatterplot', meaning: 'A graph with one point for each pair of values in a data set.' },
      { term: 'association', meaning: 'A pattern linking two variables: positive if they tend to rise together, negative if one tends to fall as the other rises.' },
      { term: 'line of best fit', meaning: 'A straight line through the middle of a scatterplot that models its trend.' },
      { term: 'predicted value', meaning: 'The $y$-value a model gives for a particular $x$-value.' },
      { term: 'residual', meaning: 'Actual $y$-value minus predicted $y$-value. Positive means the point is above the line.' },
      { term: 'linear pattern', meaning: 'A pattern that changes by the same amount at each step.' },
      { term: 'exponential pattern', meaning: 'A pattern that is multiplied by the same number, or changes by the same percent, at each step.' },
    ],
    examples: [
      {
        problem: 'A café models daily hot chocolate sales with $y = -4x + 120$, where $y$ is the number of cups sold on a day whose high temperature is $x$ degrees Celsius. On a day with a high of 15 degrees, the café sold 70 cups. Find the predicted sales and the residual for that day.',
        steps: [
          'Substitute 15 for $x$: $y = -4(15) + 120$.',
          'Multiply first, then add: $-60 + 120 = 60$ cups predicted.',
          'Residual = actual minus predicted: $70 - 60 = 10$.',
          'The residual is positive, so the café sold 10 more cups than the model predicted, and the point lies above the line.',
          'The slope, $-4$, says predicted sales drop by 4 cups for each degree warmer: a negative association.',
        ],
        answer: '60 cups predicted; residual 10 cups',
      },
      {
        problem: 'For $x$ = 0, 1, 2, 3, 4, which list of $y$-values is linear and which is exponential? List A: 5, 8, 11, 14, 17. List B: 5, 10, 20, 40, 80.',
        steps: [
          'List A differences: $8 - 5 = 3$, $11 - 8 = 3$, and so on. The same amount is added each time.',
          'List B differences are 5, 10, 20 and 40, which are not equal. Check the ratios instead: $10 \\div 5 = 2$, $20 \\div 10 = 2$, and so on.',
          'Equal differences mean linear; equal ratios mean exponential.',
        ],
        answer: 'List A is linear (it adds 3); list B is exponential (it doubles)',
      },
    ],
    check: [
      {
        prompt: 'The scatterplot shows the age and the price of 10 used cars of the same model. Which statement best describes the data?',
        figure: {
          type: 'graph',
          alt: 'Scatterplot of price, in thousands of dollars, against age, in years, for 10 used cars; the points fall from left to right, though the 3-year-old car costs a little more than the 2-year-old car.',
          x: { min: 0, max: 11, step: 1, title: 'Age (years)' },
          y: { min: 0, max: 30, step: 5, title: 'Price (thousands of dollars)' },
          scatter: [[1, 24], [2, 22], [3, 23], [4, 18], [5, 17], [6, 16], [7, 12], [8, 13], [9, 9], [10, 8]],
        },
        choices: [
          'There is a positive association: older cars tend to cost more.',
          'There is no association between age and price.',
          'There is a negative association: older cars tend to cost less.',
          'Without exception, each extra year of age lowers the price.',
        ],
        answer: 2,
        why: 'The points fall from left to right, so price tends to decrease as age increases: a negative association. It is only a tendency, though. The 3-year-old car costs more than the 2-year-old one, so the claim that every extra year lowers the price goes too far.',
      },
      {
        prompt: 'The line of best fit $y = 1.5x + 20$ models the height $y$, in centimeters, of a tree seedling $x$ weeks after planting. What height does the model predict 12 weeks after planting?',
        choices: ['18 centimeters', '241.5 centimeters', '33.5 centimeters', '38 centimeters'],
        answer: 3,
        why: 'Substitute 12 for $x$ and multiply first: $1.5(12) + 20 = 18 + 20 = 38$. 18 leaves out the intercept, 20, which belongs in every prediction because it is the predicted height at 0 weeks.',
      },
      {
        prompt: 'A line of best fit is $y = 4x + 15$. One data point has $x = 10$ and an actual $y$-value of 52. What is the residual for this point?',
        choices: ['$-3$', '3', '55', '37'],
        answer: 0,
        why: 'The line predicts $4(10) + 15 = 55$. The residual is actual minus predicted: $52 - 55 = -3$, so the point is 3 units below the line. 3 subtracts in the wrong order, which flips the sign.',
      },
      {
        prompt: 'For $x$ = 0, 1, 2, 3, 4, which list of $y$-values follows an exponential pattern?',
        choices: ['4, 8, 12, 16, 20', '4, 8, 16, 32, 64', '4, 7, 12, 19, 28', '64, 48, 32, 16, 0'],
        answer: 1,
        why: 'In 4, 8, 16, 32, 64 each value is 2 times the one before: equal ratios, the mark of an exponential pattern. The list 4, 8, 12, 16, 20 also goes from 4 to 8 at first, but it adds 4 at every step, so it is linear.',
      },
    ],
  },
  {
    id: 'b-prob-basics',
    kind: 'basics',
    section: 'math',
    domain: 'Problem-Solving and Data Analysis',
    skill: 'Probability and conditional probability',
    title: 'Probability and two-way tables',
    idea: 'Probability measures how likely something is, on a scale from 0 to 1. After this lesson you can find a probability by counting, use 1 minus a probability for the "not" case, read a two-way table and its totals, and find a probability within one group.',
    sections: [
      {
        heading: 'Favorable over total',
        body: [
          'An outcome is one possible result, such as which marble you pull from a bag. An event is what you are asking about, such as "the marble is blue," and its favorable outcomes are the ones that fit it. When one item is chosen at random, every item has the same chance of being picked, so',
          '$\\text{probability} = \\frac{\\text{number of favorable outcomes}}{\\text{total number of outcomes}}$',
          'A bag holds 5 red, 3 blue and 2 green marbles, 10 in all. The probability of pulling a blue marble is $\\frac{3}{10}$, which is 0.3, or 30%. It is often written P(blue).',
        ],
      },
      {
        heading: 'From 0 to 1',
        body: [
          'A probability is always from 0 to 1. A probability of 0 means the event cannot happen, such as pulling a yellow marble from that bag. A probability of 1 means it is certain, such as pulling a marble that is red, blue or green. The closer to 1, the more likely the event.',
          'An answer above 1 or below 0 means a mistake, such as putting the total on top of the fraction instead of on the bottom.',
        ],
      },
      {
        heading: 'The not case',
        body: [
          'Every outcome either fits an event or does not, so the two probabilities add up to 1. For any event $A$:',
          '$P(\\text{not } A) = 1 - P(A)$',
          'The probability of not pulling a blue marble is $1 - \\frac{3}{10} = \\frac{7}{10}$. Check by counting: the 5 red and 2 green marbles, 7 in all, are not blue. The usual mistake is to count only one of the other groups, such as only the red marbles, when "not blue" includes every marble that is not blue.',
        ],
      },
      {
        heading: 'Reading a two-way table',
        body: [
          'A two-way table sorts one group of people by two questions at once. Each row is one answer to the first question, each column is one answer to the second, and each cell counts the people who fit both. A Total row and a Total column add up the cells.',
          'Here a school asked 100 students their grade and whether they play a sport. Read across each row of the table:',
        ],
        list: [
          'Grade 9: 18 play a sport, 42 do not, 60 in total',
          'Grade 10: 27 play a sport, 13 do not, 40 in total',
          'Total: 45 play a sport, 55 do not, 100 students in all',
        ],
      },
      {
        heading: 'Given that: one row or one column',
        body: [
          'A conditional probability is a probability within one group only. Words such as "given that," "of the" or "if one of the ... is chosen" name that group, and its total becomes the denominator, the bottom of the fraction.',
          'If one of the 10th graders is chosen at random, the probability that the student plays a sport uses only the 40 tenth graders, 27 of whom play: $\\frac{27}{40}$.',
          'Turn it around: if one of the sport players is chosen, the probability that the student is in grade 10 uses only the 45 sport players: $\\frac{27}{45} = \\frac{3}{5}$. The same cell, 27, sits over a different total.',
          'When no group is named, the denominator is everyone. The probability that a student chosen from all 100 is a 10th grader who plays a sport is $\\frac{27}{100}$.',
        ],
      },
    ],
    terms: [
      { term: 'outcome', meaning: 'One possible result, such as which marble is pulled.' },
      { term: 'event', meaning: 'What you are asking about, such as "the marble is blue." Its favorable outcomes are the ones that fit it.' },
      { term: 'at random', meaning: 'Chosen so that every item has the same chance of being picked.' },
      { term: 'probability', meaning: 'Favorable outcomes divided by total outcomes when every outcome is equally likely; always from 0 to 1.' },
      { term: 'two-way table', meaning: 'A table that counts one group by two questions at once, with row and column totals.' },
      { term: 'conditional probability', meaning: "A probability found within one group only; that group's total is the denominator." },
    ],
    examples: [
      {
        problem: 'A box holds 4 chocolate, 6 vanilla and 10 strawberry granola bars. One bar is taken at random. Find the probability that it is vanilla, and the probability that it is not strawberry.',
        steps: [
          'Total: $4 + 6 + 10 = 20$ bars.',
          'Vanilla: $\\frac{6}{20} = \\frac{3}{10}$.',
          'Strawberry: $\\frac{10}{20} = \\frac{1}{2}$, so not strawberry is $1 - \\frac{1}{2} = \\frac{1}{2}$.',
          'Check by counting: the 4 chocolate and 6 vanilla bars, 10 in all, are not strawberry, and $\\frac{10}{20} = \\frac{1}{2}$.',
        ],
        answer: 'Vanilla: $\\frac{3}{10}$; not strawberry: $\\frac{1}{2}$',
      },
      {
        problem: 'A survey asked 80 people whether they prefer print books or e-books. Of the 50 adults, 30 prefer print and 20 prefer e-books. Of the 30 teenagers, 12 prefer print and 18 prefer e-books. If one of the teenagers is chosen at random, what is the probability that the teenager prefers e-books? If one of the people who prefer print is chosen at random, what is the probability that the person is a teenager?',
        steps: [
          'Find the totals: $30 + 12 = 42$ people prefer print and $20 + 18 = 38$ prefer e-books, 80 in all.',
          '"One of the teenagers" limits you to the 30 teenagers. 18 of them prefer e-books: $\\frac{18}{30} = \\frac{3}{5}$.',
          '"One of the people who prefer print" limits you to those 42 people. 12 of them are teenagers: $\\frac{12}{42} = \\frac{2}{7}$.',
        ],
        answer: '$\\frac{3}{5}$ and $\\frac{2}{7}$',
      },
    ],
    check: [
      {
        prompt: 'A drawer has 7 black socks, 5 white socks and 3 gray socks. One sock is taken at random. What is the probability that it is not white?',
        choices: ['$\\frac{1}{3}$', '$\\frac{2}{3}$', '$\\frac{7}{15}$', '$\\frac{1}{2}$'],
        answer: 1,
        why: 'Not white means black or gray: $7 + 3 = 10$ of the 15 socks, so the probability is $\\frac{10}{15} = \\frac{2}{3}$, the same as $1 - \\frac{5}{15}$. $\\frac{7}{15}$ counts only the black socks, but the gray socks are not white either.',
      },
      {
        prompt: 'Four students each answered a different probability question. Which answer must contain a mistake?',
        choices: ['$\\frac{9}{7}$', '0', '0.05', '1'],
        answer: 0,
        why: 'A probability is always from 0 to 1, and $\\frac{9}{7}$ is greater than 1: it would mean more favorable outcomes than outcomes in all. 0 and 1 are allowed; they mean the event is impossible or certain.',
      },
      {
        prompt: 'A café counted 120 customers one morning. Of the 70 adults, 30 bought a snack and 40 did not. Of the 50 children, 25 bought a snack and 25 did not. In all, 55 bought a snack and 65 did not. If one of the children is chosen at random, what is the probability that the child bought a snack?',
        choices: ['$\\frac{25}{120}$', '$\\frac{25}{55}$', '$\\frac{50}{120}$', '$\\frac{25}{50}$'],
        answer: 3,
        why: '"One of the children" limits you to the 50 children, so 50 is the denominator, and 25 of them bought a snack: $\\frac{25}{50}$. $\\frac{25}{55}$ divides by the snack buyers instead, which answers a different question: what fraction of the snack buyers were children.',
      },
      {
        prompt: 'A café counted 120 customers: 70 adults (30 bought a snack, 40 did not) and 50 children (25 bought a snack, 25 did not). One of the 120 customers is chosen at random. What is the probability that the customer is an adult who did not buy a snack?',
        choices: ['$\\frac{40}{70}$', '$\\frac{40}{65}$', '$\\frac{40}{120}$', '$\\frac{70}{120}$'],
        answer: 2,
        why: 'No group is named, so the denominator is all 120 customers, and 40 of them are adults who did not buy a snack: $\\frac{40}{120}$. $\\frac{40}{70}$ would be right only if the customer were chosen from the adults alone.',
      },
    ],
  },
  {
    id: 'b-infer-samples',
    kind: 'basics',
    section: 'math',
    domain: 'Problem-Solving and Data Analysis',
    skill: 'Inference from sample statistics and margin of error',
    title: 'Samples, estimates and margin of error',
    idea: 'A survey of some people is used to estimate something about everyone. After this lesson you can tell a population from a sample, explain why samples should be random, turn an estimate and a margin of error into a range of plausible values, and avoid the usual misreadings.',
    sections: [
      {
        heading: 'Population and sample',
        body: [
          'The population is the whole group you want to learn about, such as all 2,000 students at a school. Asking everyone is often impossible, so researchers study a sample: a smaller group taken from the population, such as 100 of those students.',
          'A random sample is chosen so that every member of the population has the same chance of being picked, like drawing names from a hat. Random sampling tends to give a sample that looks like the population. A sample chosen another way can be biased, meaning it leans one way: surveying only the fans at a basketball game about their favorite sport would overcount basketball fans.',
        ],
      },
      {
        heading: 'A sample statistic estimates a population value',
        body: [
          'A number that describes a sample, such as the percent of the sample who said yes or the mean of the sample, is a sample statistic. The matching number for the whole population is usually unknown, and the sample statistic is used as an estimate of it.',
          'Say 62 of 100 randomly chosen students want a longer lunch. The sample percent, 62%, is known exactly. It estimates the percent of all 2,000 students who want a longer lunch. Another random sample would give a slightly different number, such as 58% or 65%, just by chance.',
        ],
      },
      {
        heading: 'Margin of error: a range of plausible values',
        body: [
          'Because an estimate can be off, surveys report a margin of error. It gives the plausible values for the population, meaning the values that are reasonable to believe. They run from the estimate minus the margin to the estimate plus the margin, written estimate $\\pm$ margin.',
          'If the margin of error is 4 percentage points, then $62 - 4 = 58$ and $62 + 4 = 66$: it is plausible that between 58% and 66% of all the students want a longer lunch. Percentage points measure the gap between two percents: 62% to 66% is 4 percentage points.',
          'A margin of error comes with a confidence level, usually 95%. It means the method gives a range that contains the true population value for about 95% of all possible random samples. The SAT does not ask you to calculate a margin of error or a confidence level, and when a question compares two surveys, it usually says they use the same confidence level.',
        ],
        figure: {
          type: 'numberline',
          alt: 'Number line from 54 to 70 with a bold segment from 58 to 66 and the estimate, 62, marked in its middle.',
          min: 54,
          max: 70,
          step: 2,
          segments: [{ from: 58, to: 66 }],
          marks: [{ at: 58 }, { at: 62, label: 'estimate' }, { at: 66 }],
        },
      },
      {
        heading: 'Bigger samples, smaller margins',
        body: [
          'A larger random sample gives a more precise estimate, so its margin of error is smaller. But it shrinks more slowly than the sample grows: the margin of error is divided by about the square root of the number of times larger the sample is. Recall that the square root of a number is the number that times itself gives it: $\\sqrt{4} = 2$ and $\\sqrt{9} = 3$. So a sample 4 times as large has about half the margin of error, and one 9 times as large has about a third.',
          'Size only helps a random sample. A huge sample chosen in a biased way gives a biased estimate, and making it bigger does not fix that.',
        ],
      },
      {
        heading: 'What a margin of error does not mean',
        body: [
          'Read a margin of error carefully. It does not say any of these things:',
        ],
        list: [
          'That the population value is certainly in the range. "Plausible" is right; "certain" and "exactly" are not.',
          'That the range describes the sample. The sample percent is known exactly; the range is about the population.',
          'That individuals fall in the range. A mean height of 170 centimeters $\\pm$ 3 centimeters is about the mean of the population, not about each person: many people are shorter than 167 or taller than 173 centimeters.',
          'That the result covers a different population. It is about the population the sample was drawn from.',
          'That a badly chosen sample is accurate. The margin of error covers only the chance differences between random samples, not bias.',
        ],
      },
    ],
    terms: [
      { term: 'population', meaning: 'The whole group you want to learn about.' },
      { term: 'sample', meaning: 'A smaller group taken from the population and studied.' },
      { term: 'random sample', meaning: 'A sample in which every member of the population had the same chance of being chosen.' },
      { term: 'biased', meaning: 'Leaning one way: a biased sample tends to overcount or undercount part of the population.' },
      { term: 'sample statistic', meaning: 'A number that describes a sample, such as its percent or mean; it estimates the population value.' },
      { term: 'margin of error', meaning: 'How far the population value may plausibly be from the estimate; the plausible range is estimate $\\pm$ margin.' },
      { term: 'percentage point', meaning: 'The unit for the gap between two percents: 58% to 62% is 4 percentage points.' },
      { term: 'confidence level', meaning: 'How often the method captures the true value, usually in 95% of all possible samples.' },
    ],
    examples: [
      {
        problem: "A random sample of 400 voters in a city finds that 54% support building a new park, with a margin of error of 5 percentage points. What range of values is plausible for the percent of all the city's voters who support it? Can you conclude that more than half of them do?",
        steps: [
          'Subtract and add the margin of error: $54 - 5 = 49$ and $54 + 5 = 59$.',
          "So it is plausible that between 49% and 59% of all the city's voters support the park.",
          'More than half means more than 50%. The plausible range includes values below 50%, such as 49%.',
          'So the survey does not let you conclude that more than half of the voters support the park, even though 54% of the sample did.',
        ],
        answer: 'From 49% to 59%; no, more than half is not established',
      },
      {
        problem: 'A random sample of 100 shoppers gives a margin of error of 10 percentage points. About what margin of error would a random sample of 400 shoppers from the same population give, at the same confidence level?',
        steps: [
          'The new sample is $400 \\div 100 = 4$ times as large.',
          'The margin of error is divided by the square root of that number: $\\sqrt{4} = 2$.',
          'So the new margin of error is about $10 \\div 2 = 5$.',
        ],
        answer: 'About 5 percentage points',
      },
    ],
    check: [
      {
        prompt: 'A random sample of 250 households in a town finds that 30% have a dog, with a margin of error of 6 percentage points. Which conclusion is best?',
        choices: [
          'Exactly 30% of the households in the town have a dog.',
          'Between 24% and 36% of the 250 households in the sample have a dog.',
          'It is certain that between 24% and 36% of the households in the town have a dog.',
          'It is plausible that between 24% and 36% of the households in the town have a dog.',
        ],
        answer: 3,
        why: 'Estimate $\\pm$ margin gives $30 - 6 = 24$ to $30 + 6 = 36$, a range of plausible values for all the households in the town. The range is not about the sample, whose percent is known exactly (30%), and "certain" claims more than a margin of error can give.',
      },
      {
        prompt: 'Two random samples are taken from the same population with the same method and confidence level: one of 200 people and one of 1,800 people. Which statement is true?',
        choices: [
          'The sample of 200 has the smaller margin of error.',
          'Both samples have the same margin of error.',
          'The sample of 1,800 has the smaller margin of error.',
          'The sample of 1,800 has a margin of error one-ninth as large.',
        ],
        answer: 2,
        why: 'A larger random sample gives a more precise estimate, so the sample of 1,800 has the smaller margin of error. It is not one-ninth as large, though: 9 times as many people divides the margin of error by about $\\sqrt{9} = 3$, not by 9.',
      },
      {
        prompt: 'A random sample of 500 adults in a state finds a mean commute time of 26 minutes, with a margin of error of 2 minutes. Which statement is best supported?',
        choices: [
          'Most adults in the state have commutes between 24 and 28 minutes long.',
          'It is plausible that the mean commute time of all adults in the state is between 24 and 28 minutes.',
          'The mean commute time of all adults in the state is exactly 26 minutes.',
          'It is plausible that the mean commute time of all adults in the country is between 24 and 28 minutes.',
        ],
        answer: 1,
        why: 'The range $26 \\pm 2$, from 24 to 28 minutes, is a plausible range for the mean of the population the sample came from: all adults in the state. It says nothing about how long most single commutes are, and many people commute far less or far more.',
      },
      {
        prompt: 'To estimate how many hours a week the adults in a city exercise, a researcher surveys 300 people at a gym. Why is the estimate likely to be off?',
        choices: [
          "People at a gym probably exercise more than the city's adults overall, so the sample is biased.",
          '300 people are too few to estimate anything about a city.',
          'The researcher should have asked the same question at a second gym.',
          'A sample can never tell you anything about a population.',
        ],
        answer: 0,
        why: "The people were not chosen at random from the city's adults: people at a gym tend to exercise more than others, so the estimate leans high. A larger sample taken at gyms would lean the same way; the problem is how the sample was chosen, not its size.",
      },
    ],
  },
  {
    id: 'b-claims-studies',
    kind: 'basics',
    section: 'math',
    domain: 'Problem-Solving and Data Analysis',
    skill: 'Evaluating statistical claims: observational studies and experiments',
    title: 'Experiments, observational studies and what they show',
    idea: 'How a study chooses and groups its subjects decides what it can conclude. After this lesson you can tell an experiment from an observational study, say when a result supports cause and effect, and name the population a result can be generalized to.',
    sections: [
      {
        heading: 'Two kinds of study',
        body: [
          'The subjects of a study are the people, animals or things being studied. In an observational study, researchers only observe and record: they might ask students how much they sleep and look up their grades. Nobody is told what to do.',
          'In an experiment, researchers give the subjects a treatment, something done to them, and compare groups. For example, they might give one group of plants a new fertilizer and another group none. The group that gets no treatment, or the usual one, is the control group.',
        ],
      },
      {
        heading: 'Random assignment and cause and effect',
        body: [
          'Random assignment means using chance, such as a coin flip, to decide which subjects get which treatment. It tends to make the groups alike, on average, in every other way: age, health, habits and the rest. So if the groups end up different, the treatment is the likely cause.',
          'An experiment with random assignment that finds a clear difference supports a cause-and-effect conclusion: the treatment caused the difference. Studies call a difference significant when it is large enough that chance alone is an unlikely explanation.',
          'Without random assignment you can claim only an association: the two things tend to go together. Students who sleep more might have higher grades, but they may also differ in other ways, such as how much they study. An observational study cannot show that one thing causes another.',
        ],
      },
      {
        heading: 'Random selection and generalizing',
        body: [
          'Random selection is a separate step: it is how the subjects are chosen from a population, the whole group you want to learn about, as in the last unit. To generalize a result is to say it holds for a larger group than the subjects studied.',
          "If the subjects are randomly selected from a population, the result can be generalized to that population, and only to it. A random sample of a town's library members speaks for that town's library members. It does not speak for every adult in the town, or for the members of another town's library, because those people could never have been selected.",
          'If the subjects were not randomly selected, the result applies only to the subjects in the study.',
        ],
      },
      {
        heading: 'Volunteers',
        body: [
          'A volunteer sample is made of people who chose to take part, such as people who answer an online poll or sign up for a study. Volunteers often differ from everyone else: they may care more about the topic or have stronger opinions. So a volunteer sample cannot be generalized to a larger population, however many people volunteer.',
        ],
      },
      {
        heading: 'Two questions for any study',
        body: [
          'Ask two separate questions and answer each on its own. A study can pass both, one or neither. The usual mistake is mixing them up: random selection does not show cause and effect, and random assignment does not let you generalize beyond the subjects.',
        ],
        list: [
          'Were the subjects randomly selected from a population? If yes, the result can be generalized to that population. If no, it covers only the subjects studied.',
          'Were the subjects randomly assigned to treatments? If yes, the study can support cause and effect. If no, it can show only an association.',
        ],
      },
    ],
    terms: [
      { term: 'observational study', meaning: 'A study that observes and records without assigning any treatment.' },
      { term: 'experiment', meaning: 'A study in which researchers give subjects a treatment and compare groups.' },
      { term: 'treatment', meaning: 'Something researchers do to subjects, such as giving them a new fertilizer.' },
      { term: 'control group', meaning: 'The group in an experiment that gets no treatment, or the usual one.' },
      { term: 'random assignment', meaning: 'Using chance to decide which subjects get which treatment. It supports cause-and-effect conclusions.' },
      { term: 'association', meaning: 'Two things tend to go together. This alone does not show that one causes the other.' },
      { term: 'random selection', meaning: 'Using chance to choose the subjects from a population. It lets results be generalized to that population.' },
      { term: 'generalize', meaning: 'To say a result holds for a larger group than the subjects studied.' },
      { term: 'volunteer sample', meaning: 'People who chose to take part; their results cannot be generalized to a larger population.' },
    ],
    examples: [
      {
        problem: 'Researchers randomly selected 200 adults from all the adults living in a city. They randomly assigned each one to drink either green tea or water every day for 8 weeks. Blood pressure dropped significantly more in the tea group. What can be concluded?',
        steps: [
          'Were the subjects randomly selected? Yes, from all the adults in the city, so the result can be generalized to the adults in that city.',
          'Were they randomly assigned to treatments? Yes, so the study supports cause and effect.',
          'Put the two answers together.',
        ],
        answer: 'Drinking green tea caused the larger drop in blood pressure, and the conclusion applies to the adults in that city.',
      },
      {
        problem: 'A website asked its visitors to report how many hours of video games they play each week and their school grades. Visitors who reported more gaming had lower grades. What can be concluded?',
        steps: [
          'Were the subjects randomly selected? No. They are volunteers who chose to answer, so the result covers only the people who responded.',
          'Were they randomly assigned to play more or less? No. This is an observational study, so it shows only an association.',
          'Something else could explain the pattern, such as how much time each student spends on homework.',
        ],
        answer: 'Among the people who answered, more gaming went with lower grades. That does not show gaming causes lower grades, and it does not apply to students in general.',
      },
    ],
    check: [
      {
        prompt: 'Researchers surveyed 500 randomly selected adults in a country about how much coffee they drink and how much they sleep. On average, those who drank more coffee slept less. Which conclusion is best supported?',
        choices: [
          'Among adults in the country, drinking more coffee is associated with sleeping less.',
          'Drinking more coffee causes adults in the country to sleep less.',
          'Drinking more coffee causes people everywhere to sleep less.',
          'Coffee and sleep are not related among adults in the country.',
        ],
        answer: 0,
        why: 'No one was assigned to drink more or less coffee, so this observational study shows only an association; people who sleep little might drink coffee to stay awake, rather than the other way around. Because the 500 adults were randomly selected, the association can be generalized to adults in that country.',
      },
      {
        prompt: 'A teacher randomly assigns her 60 students to two groups: 30 use a vocabulary app and 30 do not. After a month, the app group scores significantly higher on a vocabulary test. Which conclusion is best supported?',
        choices: [
          'The app causes higher scores for students across the country.',
          'The app caused higher scores among the 60 students, but the result cannot be generalized to a larger population.',
          'The app is associated with higher scores, but the study cannot show that it caused them.',
          'The result can be generalized to all students at the school, but cause and effect cannot be concluded.',
        ],
        answer: 1,
        why: 'Random assignment to the app or no app supports cause and effect. But the 60 students are simply her class, not a random sample of a larger population, so the conclusion stays with the students in the study. Calling it only an association ignores the random assignment.',
      },
      {
        prompt: 'A random sample of 400 students was selected from all the students at Ridgeview High School, and most of them said they want a longer lunch break. To which group can this result be generalized?',
        choices: [
          'All high school students in the state',
          'Only the 400 students who were surveyed',
          'All students at Ridgeview High School',
          'All students and teachers at Ridgeview High School',
        ],
        answer: 2,
        why: 'A random sample speaks for the population it was drawn from: all students at Ridgeview High School. Students at other schools, and the teachers, could never have been selected, so the result does not cover them. It is not limited to the 400 either, because they were chosen at random.',
      },
      {
        prompt: "A radio host asks listeners to call in and say whether they support a new stadium. Of the 1,000 people who call, 80% oppose it. Why can't this result be generalized to all of the station's listeners?",
        choices: [
          '1,000 callers are too few people.',
          'An 80% majority is not large enough.',
          'The study had no control group.',
          'The callers chose themselves, and people with strong opinions are more likely to call.',
        ],
        answer: 3,
        why: 'This is a volunteer sample: listeners decided for themselves whether to call, and people who feel strongly are the most likely to. More callers would not fix that, because the problem is how the sample was chosen, not its size.',
      },
    ],
  },
];
