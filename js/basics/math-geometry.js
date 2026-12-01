/**
 * Basics for Geometry and Trigonometry: area and volume; lines, angles and
 * triangles; right triangles and trigonometry; circles. See js/basics/index.js
 * and docs/BASICS.md for the format.
 */

export default [
  {
    id: 'b-area-shapes',
    kind: 'basics',
    section: 'math',
    domain: 'Geometry and Trigonometry',
    skill: 'Area and volume',
    title: 'Perimeter and area of flat shapes',
    idea: 'Area is the number of unit squares that cover a flat shape. After this lesson you can find the area of a rectangle, triangle, parallelogram, trapezoid and circle, find the distance around a circle, and find the area of a shape with a piece added or cut out.',
    sections: [
      {
        heading: 'Perimeter goes around, area covers',
        body: [
          'A flat shape has two different sizes you can measure. Its perimeter is the distance all the way around its edge. Its area is the amount of surface inside it.',
          'Take a rectangle 5 centimeters (cm) long and 3 cm wide. Walk around it and you travel $5 + 3 + 5 + 3 = 16$ cm, so the perimeter is 16 cm. Now cover it with squares that are 1 cm on each side. Three rows of 5 squares fill it, so the area is $3 \\times 5 = 15$ square centimeters.',
          'Area is always counted in square units, such as square inches or square meters. A square unit is a square 1 unit on each side. A small raised number, called an exponent, also shows up in area: $5^2$ means $5 \\times 5 = 25$ and is read "5 squared."',
        ],
        figure: {
          type: 'geom',
          alt: 'A rectangle 5 centimeters long and 3 centimeters wide, divided by dashed lines into 3 rows of 5 unit squares.',
          points: {
            _a: [0, 0],
            _b: [5, 0],
            _c: [5, 3],
            _d: [0, 3],
            _v1: [1, 0],
            _w1: [1, 3],
            _v2: [2, 0],
            _w2: [2, 3],
            _v3: [3, 0],
            _w3: [3, 3],
            _v4: [4, 0],
            _w4: [4, 3],
            _h1: [0, 1],
            _k1: [5, 1],
            _h2: [0, 2],
            _k2: [5, 2],
          },
          polygons: [['_a', '_b', '_c', '_d']],
          segments: [
            { from: '_a', to: '_b', label: '5 cm' },
            { from: '_a', to: '_d', label: '3 cm' },
            { from: '_v1', to: '_w1', dashed: true },
            { from: '_v2', to: '_w2', dashed: true },
            { from: '_v3', to: '_w3', dashed: true },
            { from: '_v4', to: '_w4', dashed: true },
            { from: '_h1', to: '_k1', dashed: true },
            { from: '_h2', to: '_k2', dashed: true },
          ],
        },
      },
      {
        heading: 'Rectangles, triangles and their relatives',
        body: [
          'On the SAT you get a reference sheet: a page of area and volume formulas and triangle facts you can open at any time.',
          'The area of a rectangle is length times width: a rectangle 7 meters by 2 meters covers $7 \\times 2 = 14$ square meters. The reference sheet writes this as A = ℓw, with A for area, ℓ (a curly l) for length and w for width. Letters side by side are multiplied.',
          'A triangle covers half of a rectangle with the same base and height, so its area is $A = \\frac{1}{2}bh$. The base $b$ is the side it stands on. The height $h$ is the straight-up distance from the base to the opposite corner. It must be perpendicular to the base: it meets the base at a square corner, called a right angle, which pictures mark with a small square. The height is often a dashed segment (a straight path between two points), not one of the sides.',
          'Lines are parallel when they run in the same direction and never meet. A parallelogram is a four-sided shape whose opposite sides are parallel. Cut a triangle off one end and slide it to the other, and it becomes a rectangle, so its area is $A = bh$.',
          'A trapezoid has exactly one pair of parallel sides, its bases $b_1$ and $b_2$ (read "b one" and "b two"). Its area is the average of the bases times the height: $A = \\frac{1}{2}(b_1 + b_2)h$. These last two formulas are not on the reference sheet.',
        ],
        figure: {
          type: 'geom',
          alt: 'A parallelogram with its bottom side labeled base and a dashed height drawn straight down from a top corner to the base, meeting it at a right angle.',
          points: { _a: [0, 0], _b: [6, 0], _c: [8, 3], _d: [2, 3], _f: [2, 0] },
          polygons: [['_a', '_b', '_c', '_d']],
          segments: [
            { from: '_a', to: '_b', label: 'base' },
            { from: '_d', to: '_f', dashed: true, label: 'height', side: 'in' },
          ],
          angles: [{ at: '_f', from: '_b', to: '_d', right: true }],
        },
      },
      {
        heading: 'Circles and the number pi',
        body: [
          'A circle is all the points that are the same distance from one point, its center. That distance is the radius, $r$. A diameter is a segment straight across the circle through the center. It is two radii (the plural of radius) long, so $d = 2r$.',
          'The distance around a circle is its circumference, $C$. In every circle, the circumference divided by the diameter is the same number, called pi and written $\\pi$. It is about 3.14. The reference sheet gives both circle formulas: $C = 2\\pi r$ and $A = \\pi r^2$.',
          'For radius 5: $C = 2 \\times \\pi \\times 5 = 10\\pi$, and $A = \\pi \\times 5^2 = 25\\pi$. The SAT often leaves answers "in terms of $\\pi$," like $25\\pi$, which means 25 times $\\pi$ (about 78.5).',
          'Two common slips: using the diameter where the formula needs the radius, and squaring the $\\pi$ too. In $\\pi r^2$ only the $r$ is squared.',
        ],
        figure: {
          type: 'geom',
          alt: 'A circle with its center marked, a radius drawn from the center to the circle, and a diameter drawn straight across through the center.',
          points: { _o: [0, 0], _p: [-1, 0], _q: [1, 0], _r: [0.5, 0.866] },
          circles: [{ center: '_o', r: 1 }],
          segments: [
            { from: '_p', to: '_q', label: 'diameter', side: 'in' },
            { from: '_o', to: '_r', label: 'radius' },
          ],
          dots: ['_o'],
        },
      },
      {
        heading: 'Shapes made of pieces',
        body: [
          'To find the area of a shape built from simpler ones, split it into rectangles, triangles or circles, find each area, and add them.',
          'The L-shaped floor in the picture splits along the dashed line into a bottom rectangle 8 meters by 3 meters and a top square 3 by 3. The top piece is 3 tall because the left side is 6 and the bottom piece uses 3 of it. The area is $24 + 9 = 33$ square meters.',
          'When a piece is cut out of a shape, subtract instead: the area of the whole shape minus the area of the hole.',
        ],
        figure: {
          type: 'geom',
          alt: 'An L-shaped floor 8 meters along the bottom and 6 meters up the left side, with a 3 meter top edge and a 3 meter right edge, split by a dashed line into two rectangles.',
          points: {
            _a: [0, 0],
            _b: [8, 0],
            _c: [8, 3],
            _d: [3, 3],
            _e: [3, 6],
            _f: [0, 6],
            _g: [0, 3],
          },
          polygons: [['_a', '_b', '_c', '_d', '_e', '_f']],
          segments: [
            { from: '_a', to: '_b', label: '8' },
            { from: '_b', to: '_c', label: '3' },
            { from: '_e', to: '_f', label: '3' },
            { from: '_a', to: '_f', label: '6' },
            { from: '_g', to: '_d', dashed: true },
          ],
        },
      },
    ],
    terms: [
      { term: 'perimeter', meaning: 'The distance all the way around a flat shape.' },
      {
        term: 'area',
        meaning: 'The amount of surface inside a flat shape, counted in square units.',
      },
      {
        term: 'square unit',
        meaning: 'A square 1 unit on each side, such as a square centimeter.',
      },
      {
        term: 'reference sheet',
        meaning: 'The page of formulas the SAT gives you, with area and volume formulas and triangle facts.',
      },
      {
        term: 'height',
        meaning: 'The straight distance from a base to the opposite corner or side, measured perpendicular to the base.',
      },
      {
        term: 'perpendicular',
        meaning: 'Meeting at a right angle, a square corner of $90^\\circ$.',
      },
      { term: 'parallel', meaning: 'Running in the same direction and never meeting.' },
      { term: 'radius', meaning: 'The distance from the center of a circle to the circle, $r$.' },
      {
        term: 'diameter',
        meaning: 'A segment across a circle through its center; it is twice the radius.',
      },
      {
        term: 'circumference',
        meaning: 'The distance around a circle: $C = 2\\pi r$, where $\\pi$ is about 3.14.',
      },
    ],
    examples: [
      {
        problem: 'Find the area of the triangle.',
        figure: {
          type: 'geom',
          alt: 'A triangle with a base of 10 and a slanted side of 5, with a dashed height of 4 drawn from the top corner straight down to the base, where it makes a right angle.',
          points: { _a: [0, 0], _b: [10, 0], _c: [7, 4], _f: [7, 0] },
          polygons: [['_a', '_b', '_c']],
          segments: [
            { from: '_a', to: '_b', label: '10' },
            { from: '_b', to: '_c', label: '5' },
            { from: '_c', to: '_f', dashed: true, label: '4', side: 'in' },
          ],
          angles: [{ at: '_f', from: '_b', to: '_c', right: true }],
        },
        steps: [
          'The base is the bottom side, 10.',
          'The height is the dashed segment, 4, because it meets the base at a right angle.',
          'The side marked 5 is slanted, so it is not the height.',
          '$A = \\frac{1}{2} \\times 10 \\times 4 = 20$.',
        ],
        answer: '20 square units',
      },
      {
        problem: 'A circle has a diameter of 12 inches. Find its area and its circumference.',
        steps: [
          'The formulas use the radius, so halve the diameter: $r = 12 \\div 2 = 6$.',
          'Area: $A = \\pi r^2 = \\pi \\times 6^2 = 36\\pi$.',
          'Circumference: $C = 2\\pi r = 2 \\times \\pi \\times 6 = 12\\pi$.',
          'Using 12 as the radius would give an area of $144\\pi$, four times too big.',
        ],
        answer: 'Area $36\\pi$ square inches (about 113); circumference $12\\pi$ inches (about 37.7)',
      },
      {
        problem: 'A square sheet of metal is 10 cm on each side. A circle with a radius of 2 cm is cut out of it. How much metal is left?',
        steps: [
          'The whole square: $10 \\times 10 = 100$ square cm.',
          'The hole: $\\pi \\times 2^2 = 4\\pi$ square cm.',
          'Whole minus hole: $100 - 4\\pi$ square cm.',
          '$4\\pi$ is about 12.57, so this is about 87.4 square cm.',
        ],
        answer: '$100 - 4\\pi$ square cm, about 87.4',
      },
    ],
    check: [
      {
        prompt: 'A rectangular rug is 9 feet long and 4 feet wide. What is its area?',
        choices: ['13 square feet', '18 square feet', '26 square feet', '36 square feet'],
        answer: 3,
        why: 'The area of a rectangle is length times width: $9 \\times 4 = 36$ square feet. 26 is the perimeter, $9 + 4 + 9 + 4$, which measures the distance around the rug, not the surface it covers.',
      },
      {
        prompt: 'What is the area of the triangle shown?',
        figure: {
          type: 'geom',
          alt: 'A triangle with a base of 6 and a slanted side of 5, with a dashed height of 4 drawn from the top corner straight down to the base, where it makes a right angle.',
          points: { _a: [0, 0], _b: [6, 0], _c: [3, 4], _f: [3, 0] },
          polygons: [['_a', '_b', '_c']],
          segments: [
            { from: '_a', to: '_b', label: '6' },
            { from: '_b', to: '_c', label: '5' },
            { from: '_c', to: '_f', dashed: true, label: '4', side: 'in' },
          ],
          angles: [{ at: '_f', from: '_b', to: '_c', right: true }],
        },
        choices: ['12', '15', '24', '30'],
        answer: 0,
        why: 'The height is the dashed segment, 4, because it meets the base at a right angle: $\\frac{1}{2} \\times 6 \\times 4 = 12$. Using the slanted side 5 as the height gives 15, and forgetting the one half gives 24.',
      },
      {
        prompt: 'A circle has a diameter of 6. What is its area?',
        choices: ['$6\\pi$', '$9\\pi$', '$12\\pi$', '$36\\pi$'],
        answer: 1,
        why: 'The radius is half the diameter, 3, so $A = \\pi \\times 3^2 = 9\\pi$. $36\\pi$ squares the diameter instead of the radius, and $6\\pi$ is the circumference, not the area.',
      },
      {
        prompt: 'A square tile is 6 inches on each side. A rectangular hole 2 inches by 3 inches is cut out of it. What is the area of the tile that is left?',
        choices: ['31 square inches', '42 square inches', '30 square inches', '24 square inches'],
        answer: 2,
        why: 'Subtract the hole from the whole: $6 \\times 6 = 36$ and $2 \\times 3 = 6$, so $36 - 6 = 30$. Taking away $2 + 3 = 5$ gives 31, which subtracts the hole\'s side lengths instead of its area.',
      },
    ],
  },
  {
    id: 'b-volume-solids',
    kind: 'basics',
    section: 'math',
    domain: 'Geometry and Trigonometry',
    skill: 'Area and volume',
    title: 'Volume of boxes, cylinders, cones and spheres',
    idea: 'Volume is the number of unit cubes that fill a solid. After this lesson you can find the volume of a box, cylinder, cone, pyramid or sphere with the reference sheet, and say how area and volume change when every length is multiplied by the same number.',
    sections: [
      {
        heading: 'Volume counts cubes',
        body: [
          'A solid is a shape with length, width and height, like a box or a can. Its volume is the amount of space inside it. A cube is a box whose length, width and height are all equal. Volume is counted in cubic units, such as cubic centimeters: a cubic centimeter is a cube 1 cm on each side.',
          'Fill a box 4 cm long, 3 cm wide and 2 cm tall with these cubes. The bottom layer holds $4 \\times 3 = 12$ of them, and there are 2 layers, so the volume is $12 \\times 2 = 24$ cubic centimeters. That is the rule for a box: length times width times height. The reference sheet writes it as V = ℓwh, with V for volume and ℓ, the curly l, for length.',
          'Each flat side of a box is a face, and each line where two faces meet is an edge. If each edge of a cube is $s$, its volume is $s \\times s \\times s$, written $s^3$ and read "s cubed." A cube with edges of 2 has volume $2^3 = 8$.',
        ],
        figure: {
          type: 'solid',
          shape: 'box',
          dims: { l: 4, w: 3, h: 2 },
          labels: { l: '4', w: '3', h: '2' },
          alt: 'A box 4 centimeters long, 3 centimeters wide and 2 centimeters tall.',
        },
      },
      {
        heading: 'Prisms and cylinders: base area times height',
        body: [
          'A prism is a solid with two flat ends of the same size and shape that face each other, called bases, joined by flat sides. A box is a prism. A cylinder, shaped like a can, is built the same way with circles for its bases.',
          'For any prism or cylinder, volume = area of the base times the height. Each layer has the area of the base, and the height counts the layers. For a box, the base area is length times width.',
          'A cylinder\'s base is a circle, with area $\\pi r^2$ (recall that $r$ is the radius). Times the height $h$, that gives $V = \\pi r^2 h$. A can with radius 3 cm and height 5 cm holds $\\pi \\times 3^2 \\times 5 = 45\\pi$ cubic centimeters, about 141.',
        ],
        figure: {
          type: 'solid',
          shape: 'cylinder',
          dims: { r: 3, h: 5 },
          labels: { r: '3', h: '5' },
          alt: 'A cylinder with a radius of 3 centimeters drawn on its circular top and a height of 5 centimeters.',
        },
      },
      {
        heading: 'Solids that come to a point, and spheres',
        body: [
          'A cone has a circle for a base and narrows to a point. A pyramid has a flat base with straight edges, such as a rectangle, and also narrows to a point. Each holds exactly one third as much as the cylinder or box with the same base and height. So a cone has $V = \\frac{1}{3}\\pi r^2 h$, and a pyramid on a rectangle has volume $\\frac{1}{3}$ times length times width times height.',
          'The height of a cone or pyramid is measured straight from the point down to the base, meeting it at a right angle. It is not the slanted side.',
          'A sphere is a perfectly round ball: every point on its surface is the same distance, the radius, from its center. Its volume is $V = \\frac{4}{3}\\pi r^3$. With radius 3, that is $\\frac{4}{3} \\times \\pi \\times 27 = 36\\pi$.',
        ],
        figure: {
          type: 'solid',
          shape: 'sphere',
          dims: { r: 3 },
          labels: { r: '3' },
          alt: 'A sphere with a radius of 3 drawn from its center to its surface.',
        },
      },
      {
        heading: 'Let the reference sheet do the remembering',
        body: [
          'You do not have to memorize these. The reference sheet lists every volume formula in this lesson, each with a labeled picture. Your job is to recognize the solid, match each letter to a length, and put the numbers in.',
          'Watch for a diameter: these formulas use the radius, so a diameter of 8 means $r = 4$. Keep $\\pi$ in the answer unless the question asks for a decimal.',
        ],
        list: [
          'Box: length times width times height.',
          'Cylinder: $V = \\pi r^2 h$.',
          'Cone: $V = \\frac{1}{3}\\pi r^2 h$.',
          'Pyramid: $\\frac{1}{3}$ times length times width times height.',
          'Sphere: $V = \\frac{4}{3}\\pi r^3$.',
        ],
      },
      {
        heading: 'When every length is multiplied',
        body: [
          'If you multiply every length of a shape by the same number $k$, the shape keeps its form but changes size. Area is multiplied by $k^2$, because area multiplies two lengths. Volume is multiplied by $k^3$, because volume multiplies three lengths.',
          'Double every length ($k = 2$): each area becomes $2^2 = 4$ times as large, and the volume becomes $2^3 = 8$ times as large. Triple every length ($k = 3$): areas are multiplied by 9 and the volume by 27. The usual mistake is to double the volume when the lengths double.',
        ],
      },
    ],
    terms: [
      { term: 'solid', meaning: 'A shape with length, width and height, such as a box or a ball.' },
      { term: 'volume', meaning: 'The amount of space inside a solid, counted in cubic units.' },
      { term: 'cubic unit', meaning: 'A cube 1 unit long, 1 unit wide and 1 unit tall.' },
      { term: 'edge', meaning: 'A line where two flat faces of a solid meet.' },
      {
        term: 'cube',
        meaning: 'A box whose edges are all the same length $s$; its volume is $s^3$.',
      },
      {
        term: 'prism',
        meaning: 'A solid with two matching ends (bases) joined by flat sides; its volume is base area times height.',
      },
      { term: 'cylinder', meaning: 'A can shape with two circles for bases: $V = \\pi r^2 h$.' },
      {
        term: 'cone',
        meaning: 'A solid with a circle for a base that narrows to a point: $V = \\frac{1}{3}\\pi r^2 h$.',
      },
      {
        term: 'pyramid',
        meaning: 'A solid with a flat, straight-edged base that narrows to a point; one third of the matching prism.',
      },
      {
        term: 'sphere',
        meaning: 'A round ball, every surface point at distance $r$ from the center: $V = \\frac{4}{3}\\pi r^3$.',
      },
    ],
    examples: [
      {
        problem: 'A cylindrical tank has a diameter of 8 feet and a height of 10 feet. What is its volume?',
        steps: [
          'The formula needs the radius: $r = 8 \\div 2 = 4$.',
          'Base area: $\\pi \\times 4^2 = 16\\pi$ square feet.',
          'Times the height: $16\\pi \\times 10 = 160\\pi$.',
          '$160\\pi$ is about 502.7.',
        ],
        answer: '$160\\pi$ cubic feet, about 502.7',
      },
      {
        problem: 'A cone has a radius of 3 cm and a height of 5 cm. Find its volume.',
        figure: {
          type: 'solid',
          shape: 'cone',
          dims: { r: 3, h: 5 },
          labels: { r: '3', h: '5' },
          alt: 'A cone with a radius of 3 centimeters on its circular base and a height of 5 centimeters from the tip straight down to the center of the base.',
        },
        steps: [
          'Find the cone on the reference sheet: $V = \\frac{1}{3}\\pi r^2 h$.',
          'Square the radius: $3^2 = 9$. Then $\\pi \\times 9 \\times 5 = 45\\pi$, the cylinder with the same base and height.',
          'Take one third: $45\\pi \\div 3 = 15\\pi$.',
        ],
        answer: '$15\\pi$ cubic centimeters, about 47.1',
      },
      {
        problem: 'A box is 2 cm by 3 cm by 4 cm. Every edge is doubled. How does the volume change?',
        steps: [
          'Before: $2 \\times 3 \\times 4 = 24$ cubic cm.',
          'After, the edges are 4, 6 and 8: $4 \\times 6 \\times 8 = 192$ cubic cm.',
          '$192 \\div 24 = 8$, which is $2^3$.',
        ],
        answer: 'The volume becomes 192 cubic cm, 8 times as much (not 2 times)',
      },
    ],
    check: [
      {
        prompt: 'A box is 5 inches long, 4 inches wide and 3 inches tall. What is its volume?',
        choices: ['12 cubic inches', '20 cubic inches', '60 cubic inches', '94 cubic inches'],
        answer: 2,
        why: 'Multiply all three edges: $5 \\times 4 \\times 3 = 60$ cubic inches. 20 uses only the bottom layer, $5 \\times 4$, and forgets the height; 12 adds the edges instead of multiplying them.',
      },
      {
        prompt: 'A cylinder has a radius of 2 and a height of 10. What is its volume?',
        choices: ['$40\\pi$', '$20\\pi$', '$160\\pi$', '$\\frac{40}{3}\\pi$'],
        answer: 0,
        why: '$V = \\pi r^2 h = \\pi \\times 2^2 \\times 10 = 40\\pi$. $20\\pi$ forgets to square the radius, and $\\frac{40}{3}\\pi$ uses the cone formula, which is only for solids that narrow to a point.',
      },
      {
        prompt: 'A cone has a diameter of 6 and a height of 4. What is its volume?',
        choices: ['$36\\pi$', '$48\\pi$', '$4\\pi$', '$12\\pi$'],
        answer: 3,
        why: 'The radius is half of 6, so $r = 3$ and $V = \\frac{1}{3} \\times \\pi \\times 9 \\times 4 = 12\\pi$. $48\\pi$ uses the diameter as the radius, and $36\\pi$ forgets the $\\frac{1}{3}$.',
      },
      {
        prompt: 'A cube has a volume of 10 cubic centimeters. Every edge is doubled. What is the new volume?',
        choices: [
          '20 cubic centimeters',
          '80 cubic centimeters',
          '40 cubic centimeters',
          '12 cubic centimeters',
        ],
        answer: 1,
        why: 'Doubling every length multiplies the volume by $2^3 = 8$, so $10 \\times 8 = 80$. 20 just doubles the volume, and 40 multiplies by $2^2 = 4$, which is how area grows, not volume.',
      },
    ],
  },
  {
    id: 'b-angles-basics',
    kind: 'basics',
    section: 'math',
    domain: 'Geometry and Trigonometry',
    skill: 'Lines, angles, and triangles',
    title: 'Angles, parallel lines and triangle angles',
    idea: 'Angles are measured in degrees. After this lesson you can find unknown angles where two lines cross, where a line cuts across two parallel lines, and inside or outside a triangle, using two facts: a straight line makes $180^\\circ$, and so do the three angles of a triangle.',
    sections: [
      {
        heading: 'Measuring angles in degrees',
        body: [
          'A point is an exact spot, named with a capital letter. A line is perfectly straight and goes on forever in both directions. A line segment is the piece of a line between two points, such as segment AB. A ray starts at one point and goes on forever in one direction.',
          'An angle is made by two rays that start at the same point, called the vertex. Its size is how far you turn from one ray to the other, measured in degrees. A full turn is $360^\\circ$. An angle is named by its vertex, as angle B, or by three points with the vertex in the middle, as angle ABC, also written $\\angle ABC$.',
        ],
        list: [
          'A right angle is exactly $90^\\circ$, a quarter turn. Pictures mark it with a small square. Lines that meet at a right angle are perpendicular.',
          'A straight angle is $180^\\circ$, a half turn: its two rays form a straight line.',
          'An acute angle is less than $90^\\circ$.',
          'An obtuse angle is more than $90^\\circ$ but less than $180^\\circ$.',
        ],
      },
      {
        heading: 'Where two lines cross',
        body: [
          'In pictures, a letter in an angle, such as $a^\\circ$, stands for its unknown size in degrees. Angles that sit side by side along a straight line add up to $180^\\circ$, because together they make a half turn. In the picture, the $70^\\circ$ angle and angle $a$ share a straight line, so $a = 180 - 70 = 110$.',
          'Two crossing lines make four angles. The angles directly across from each other are called vertical angles, and vertical angles are equal. So $b = 70$, because it is across from the $70^\\circ$ angle, and $c = a = 110$. Check: $70 + 110 + 70 + 110 = 360$, a full turn.',
        ],
        figure: {
          type: 'geom',
          alt: 'Two straight lines crossing at a point, making four angles: one marked 70 degrees, and the others marked a, b and c degrees going around.',
          points: { _o: [0, 0], _a: [-1, 0], _b: [1, 0], _c: [0.342, 0.94], _d: [-0.342, -0.94] },
          lines: [{ through: ['_a', '_b'] }, { through: ['_d', '_c'] }],
          texts: [
            { at: [0.259, 0.182], text: '70°' },
            { at: [-0.065, 0.28], text: 'a°' },
            { at: [-0.243, -0.17], text: 'b°' },
            { at: [0.065, -0.28], text: 'c°' },
          ],
        },
      },
      {
        heading: 'Parallel lines cut by a transversal',
        body: [
          'Recall from the area unit that parallel lines run in the same direction and never meet. A transversal is a line that crosses two or more other lines. When it crosses two parallel lines, it crosses both at the same slant, so the four angles at one crossing match the four at the other.',
          'Corresponding angles sit in the same position at the two crossings, such as above the line and right of the transversal; they are equal. Alternate interior angles sit between the parallel lines, on opposite sides of the transversal; they are equal too. Same-side interior angles sit between the parallel lines on the same side of the transversal; they add up to $180^\\circ$.',
          'A shortcut: there are only two sizes of angle, a small one and a large one, and the two add up to $180^\\circ$. Know one angle and you know all eight. This holds only when the lines are parallel, so check that the question says so.',
        ],
        figure: {
          type: 'geom',
          alt: 'Two horizontal parallel lines cut by a slanted transversal; at each crossing the four angles measure 60, 120, 60 and 120 degrees going around.',
          points: {
            _P: [0, 0],
            _Q: [0.577, 1],
            _p1: [1, 0],
            _p0: [-1, 0],
            _q1: [1.577, 1],
            _q0: [-0.423, 1],
            _tu: [0.837, 1.45],
            _td: [-0.26, -0.45],
            _lo: [-1.1, -0.5],
            _hi: [1.677, 1.5],
          },
          lines: [
            { through: ['_P', '_p1'] },
            { through: ['_Q', '_q1'] },
            { through: ['_P', '_Q'] },
          ],
          texts: [
            { at: [0.371, 0.214], text: '60°' },
            { at: [-0.104, 0.319], text: '120°' },
            { at: [-0.371, -0.214], text: '60°' },
            { at: [0.104, -0.319], text: '120°' },
            { at: [0.948, 1.214], text: '60°' },
            { at: [0.473, 1.319], text: '120°' },
            { at: [0.206, 0.786], text: '60°' },
            { at: [0.681, 0.681], text: '120°' },
          ],
        },
      },
      {
        heading: 'The angles of a triangle',
        body: [
          'A triangle has three straight sides and three angles, and its three angles always add up to $180^\\circ$. This fact is on the reference sheet. If two angles are $50^\\circ$ and $60^\\circ$, the third is $180 - 50 - 60 = 70$ degrees. In a right triangle one angle is $90^\\circ$, so the other two add up to $90^\\circ$.',
          'An isosceles triangle has two equal sides, marked in pictures with matching tick marks. The two angles across from the equal sides, called the base angles, are equal. In the picture, the angle between the equal sides is $40^\\circ$, so the base angles share $180 - 40 = 140$ degrees equally: $70^\\circ$ each.',
          'An equilateral triangle has all three sides equal, so its three angles are equal too: $180 \\div 3 = 60$ degrees each.',
        ],
        figure: {
          type: 'geom',
          alt: 'Isosceles triangle ABC with sides AB and AC marked equal; the base angles at B and C are each 70 degrees and the angle at A is 40 degrees.',
          points: { A: [0.5, 1.374], B: [0, 0], C: [1, 0] },
          polygons: [['A', 'B', 'C']],
          segments: [{ from: 'A', to: 'B', ticks: 1 }, { from: 'A', to: 'C', ticks: 1 }],
          angles: [
            { at: 'B', from: 'C', to: 'A' },
            { at: 'C', from: 'A', to: 'B' },
            { at: 'A', from: 'B', to: 'C' },
          ],
          texts: [
            { at: [0.19, 0.133], text: '70°' },
            { at: [0.81, 0.133], text: '70°' },
            { at: [0.5, 1.027], text: '40°' },
          ],
        },
      },
      {
        heading: 'The angle outside a triangle',
        body: [
          'Extend one side of a triangle past a corner and you make an exterior angle: the angle outside the triangle between the extended side and the next side. The exterior angle and the triangle\'s own angle at that corner lie along a straight line, so together they make $180^\\circ$.',
          'That gives a shortcut. The exterior angle equals the sum of the triangle\'s angles at the other two corners, called the remote interior angles. Why: the exterior angle and the sum of those two angles each make $180^\\circ$ with the corner\'s own angle, so they are equal.',
        ],
      },
    ],
    terms: [
      {
        term: 'vertex',
        meaning: 'The point where the two sides of an angle meet; also a corner of a triangle.',
      },
      { term: 'degree', meaning: 'The unit for measuring angles; a full turn is $360^\\circ$.' },
      {
        term: 'right angle',
        meaning: 'An angle of exactly $90^\\circ$, marked with a small square.',
      },
      { term: 'acute angle', meaning: 'An angle less than $90^\\circ$.' },
      {
        term: 'obtuse angle',
        meaning: 'An angle more than $90^\\circ$ and less than $180^\\circ$.',
      },
      {
        term: 'vertical angles',
        meaning: 'The angles directly across from each other where two lines cross. They are equal.',
      },
      { term: 'transversal', meaning: 'A line that crosses two or more other lines.' },
      {
        term: 'corresponding angles',
        meaning: 'Angles in the same position where a transversal crosses two lines. Equal when the lines are parallel.',
      },
      {
        term: 'isosceles triangle',
        meaning: 'A triangle with two equal sides; the angles across from them are equal.',
      },
      {
        term: 'exterior angle',
        meaning: 'The angle outside a triangle made by extending one side. It equals the sum of the two remote interior angles.',
      },
    ],
    examples: [
      {
        problem: 'The two horizontal lines are parallel. Find $a$, $b$ and $c$.',
        figure: {
          type: 'geom',
          alt: 'Two horizontal parallel lines cut by a slanted transversal. At the lower crossing, the angle above the line and left of the transversal is marked 115 degrees. At the upper crossing, the angle above the line and left of the transversal is a degrees, the angle below the line and right of the transversal is b degrees, and the angle below the line and left of the transversal is c degrees.',
          points: {
            _P: [0, 0],
            _Q: [0.466, 1],
            _p1: [1, 0],
            _p0: [-1, 0],
            _q1: [1.466, 1],
            _q0: [-0.534, 1],
            _tu: [0.676, 1.45],
            _td: [-0.21, -0.45],
            _lo: [-1.1, -0.5],
            _hi: [1.566, 1.5],
          },
          lines: [
            { through: ['_P', '_p1'] },
            { through: ['_Q', '_q1'] },
            { through: ['_P', '_Q'] },
          ],
          angles: [
            { at: '_P', from: '_Q', to: '_p0' },
            { at: '_Q', from: '_tu', to: '_q0' },
            { at: '_Q', from: '_P', to: '_q1' },
            { at: '_Q', from: '_q0', to: '_P' },
          ],
          texts: [
            { at: [-0.115, 0.301], text: '115°' },
            { at: [0.381, 1.311], text: 'a°' },
            { at: [0.551, 0.689], text: 'b°' },
            { at: [0.127, 0.834], text: 'c°' },
          ],
        },
        steps: [
          'Angle $a$ is in the same position at the top crossing as the $115^\\circ$ angle is at the bottom one: above its line, left of the transversal. Corresponding angles are equal, so $a = 115$.',
          'Angle $b$ is directly across from $a$, so they are vertical angles: $b = 115$.',
          'Angle $c$ sits next to $a$ along the top line, so $c = 180 - 115 = 65$.',
          'Check with the shortcut: every angle here is $115^\\circ$ or $65^\\circ$, and $115 + 65 = 180$.',
        ],
        answer: '$a = 115$, $b = 115$, $c = 65$',
      },
      {
        problem: 'Side AC of triangle ABC is extended past C. Find $x$.',
        figure: {
          type: 'geom',
          alt: 'Triangle ABC with side AC extended past C; angle A is marked 40 degrees, angle B is marked 75 degrees, and the angle outside the triangle at C is marked x degrees.',
          points: { A: [0, 0], B: [1, 0], C: [0.816, 0.685], _D: [1.138, 0.955] },
          polygons: [['A', 'B', 'C']],
          segments: [['C', '_D']],
          angles: [
            { at: 'A', from: 'B', to: 'C' },
            { at: 'B', from: 'C', to: 'A' },
            { at: 'C', from: '_D', to: 'B' },
          ],
          texts: [
            { at: [0.208, 0.06], text: '40°' },
            { at: [0.872, 0.098], text: '75°' },
            { at: [0.949, 0.657], text: 'x°' },
          ],
        },
        steps: [
          'The triangle\'s own angle at C is $180 - 40 - 75 = 65$ degrees.',
          'Angle $x$ and that $65^\\circ$ angle lie along a straight line, so $x = 180 - 65 = 115$.',
          'Shortcut: the exterior angle equals the two remote interior angles added, $40 + 75 = 115$.',
        ],
        answer: '$x = 115$',
      },
    ],
    check: [
      {
        prompt: 'Two angles sit side by side along a straight line. One measures $48^\\circ$. What does the other measure?',
        choices: ['$42^\\circ$', '$132^\\circ$', '$48^\\circ$', '$312^\\circ$'],
        answer: 1,
        why: 'Angles along a straight line add up to $180^\\circ$, so the other is $180 - 48 = 132$ degrees. $42^\\circ$ subtracts from 90 instead of 180, which is the rule for two angles that make a right angle.',
      },
      {
        prompt: 'In the figure, the two horizontal lines are parallel. What is the value of $x$?',
        figure: {
          type: 'geom',
          alt: 'Two horizontal parallel lines cut by a slanted transversal. At the lower crossing, the angle above the line and right of the transversal is marked 72 degrees; at the upper crossing, the angle below the line and right of the transversal is marked x degrees.',
          points: {
            _P: [0, 0],
            _Q: [0.325, 1],
            _p1: [1, 0],
            _p0: [-1, 0],
            _q1: [1.325, 1],
            _q0: [-0.675, 1],
            _tu: [0.471, 1.45],
            _td: [-0.146, -0.45],
            _lo: [-1.1, -0.5],
            _hi: [1.425, 1.5],
          },
          lines: [
            { through: ['_P', '_p1'] },
            { through: ['_Q', '_q1'] },
            { through: ['_P', '_Q'] },
          ],
          angles: [{ at: '_P', from: '_p1', to: '_Q' }, { at: '_Q', from: '_P', to: '_q1' }],
          texts: [{ at: [0.273, 0.198], text: '72°' }, { at: [0.401, 0.704], text: 'x°' }],
        },
        choices: ['72', '18', '288', '108'],
        answer: 3,
        why: 'The $72^\\circ$ angle and $x$ are both between the parallel lines on the same side of the transversal, so they add up to $180^\\circ$: $x = 180 - 72 = 108$. Choosing 72 treats them as equal, but $x$ is the large, obtuse angle.',
      },
      {
        prompt: 'In an isosceles triangle, the angle between the two equal sides measures $50^\\circ$. What does each of the other two angles measure?',
        choices: ['$65^\\circ$', '$130^\\circ$', '$50^\\circ$', '$80^\\circ$'],
        answer: 0,
        why: 'The other two angles are equal and share $180 - 50 = 130$ degrees, so each is $130 \\div 2 = 65$ degrees. 130 forgets to split the total between the two angles.',
      },
      {
        prompt: 'In the figure, side AC of triangle ABC is extended past C. What is the value of $x$?',
        figure: {
          type: 'geom',
          alt: 'Triangle ABC with side AC extended past C; angle A is marked 55 degrees, angle B is marked 65 degrees, and the angle outside the triangle at C is marked x degrees.',
          points: { A: [0, 0], B: [1, 0], C: [0.6, 0.857], _D: [0.841, 1.201] },
          polygons: [['A', 'B', 'C']],
          segments: [['C', '_D']],
          angles: [
            { at: 'A', from: 'B', to: 'C' },
            { at: 'B', from: 'C', to: 'A' },
            { at: 'C', from: '_D', to: 'B' },
          ],
          texts: [
            { at: [0.215, 0.075], text: '55°' },
            { at: [0.785, 0.076], text: '65°' },
            { at: [0.77, 0.842], text: 'x°' },
          ],
        },
        choices: ['60', '125', '120', '10'],
        answer: 2,
        why: 'An exterior angle equals the sum of the two remote interior angles: $x = 55 + 65 = 120$. 60 is the triangle\'s own angle at C, $180 - 55 - 65$, not the angle outside it.',
      },
    ],
  },
  {
    id: 'b-similar-triangles',
    kind: 'basics',
    section: 'math',
    domain: 'Geometry and Trigonometry',
    skill: 'Lines, angles, and triangles',
    title: 'Similar triangles: same shape, different size',
    idea: 'Similar triangles have the same angles, and all their sides grow by the same multiplier. After this lesson you can match corresponding sides from the order of the letters, set up a proportion, and solve it for a missing side.',
    sections: [
      {
        heading: 'Same shape, different size',
        body: [
          'Two shapes are similar when one is an enlarged or shrunken copy of the other, like a photo and its enlargement. Nothing is stretched out of shape.',
          'For triangles, similar means two things at once. The matching angles are equal. And every side is multiplied by the same number, called the scale factor: if one side doubles, every side doubles.',
          'You only need two pairs of matching angles to know triangles are similar. The third pair must match too, because each triangle\'s angles add up to $180^\\circ$. Triangles with the same shape and the same size, a scale factor of 1, are called congruent.',
        ],
      },
      {
        heading: 'Reading the letter order',
        body: [
          'Corresponding parts are the parts that match: the angle or side in the same place in each triangle. "Triangle ABC is similar to triangle DEF" tells you the match by the order of the letters. The first letters match, the second letters match, and the third letters match. You may also see this written with the symbol ~, as ABC ~ DEF.',
          'Sides match the same way. Side AB is made of the first two letters, so it matches DE, the first two letters of the other name. Two letters together, like AB, also stand for the length of that side.',
          'Match by the letters, not by how the triangles look on the page. A triangle can be flipped or turned, so a side that looks like the bottom of one triangle may match a slanted side of the other.',
        ],
        list: [
          'Angle A matches angle D, B matches E, and C matches F.',
          'Side AB matches DE, BC matches EF, and AC matches DF.',
        ],
      },
      {
        heading: 'Setting up the proportion',
        body: [
          'Recall from the ratios unit: a ratio compares two numbers by dividing, and a proportion says two ratios are equal, such as $\\frac{2}{3} = \\frac{8}{12}$. To solve a proportion with a missing number, cross-multiply: multiply each top by the other bottom, set the two products equal, and divide.',
          'In similar triangles, each side of the big triangle divided by its matching side in the small one gives the same number, the scale factor. In the picture, triangle ABC is similar to DEF, with AB = 4, BC = 6 and DE = 10. So $\\frac{DE}{AB} = \\frac{EF}{BC}$, which is $\\frac{10}{4} = \\frac{EF}{6}$.',
          'Cross-multiply: $4 \\times EF = 10 \\times 6 = 60$, so $EF = 60 \\div 4 = 15$. Check with the scale factor: $10 \\div 4 = 2.5$, and $6 \\times 2.5 = 15$.',
          'The common mistake is to add instead of multiply. DE is 6 more than AB, but EF is not $6 + 6 = 12$. Similar shapes grow by multiplying.',
        ],
        figure: {
          type: 'geom',
          alt: 'Triangle ABC with AB = 4 and BC = 6, and the larger similar triangle DEF with DE = 10.',
          points: {
            A: [1.368, 3.759],
            B: [0, 0],
            C: [6, 0],
            D: [15.3, 9.397],
            E: [11.88, 0],
            F: [26.88, 0],
          },
          polygons: [['A', 'B', 'C'], ['D', 'E', 'F']],
          texts: [
            { at: [0.684, 1.88], text: '4', dir: [-0.94, 0.342], gap: 4 },
            { at: [3, 0], text: '6', dir: [0, -1], gap: 4 },
            { at: [13.59, 4.699], text: '10', dir: [-0.94, 0.342], gap: 4 },
          ],
        },
      },
      {
        heading: 'A line parallel to one side',
        body: [
          'Draw a segment DE across triangle ABC, with D on side AB, E on side AC, and DE parallel to BC. It cuts off a small triangle, ADE, that is similar to the whole triangle ABC.',
          'Here is why. The two triangles share angle A. And side AB is a transversal crossing the parallel segments DE and BC, so angle ADE and angle ABC are corresponding angles, which are equal. Two pairs of equal angles are enough.',
          'The trap is in which lengths you compare. The small triangle\'s side AD matches the big triangle\'s whole side AB, not the leftover piece DB. Add the pieces first: AB = AD + DB.',
        ],
        figure: {
          type: 'geom',
          alt: 'Triangle ABC with point D on side AB and point E on side AC, and segment DE drawn parallel to side BC.',
          points: { A: [3, 6], B: [0, 0], C: [9, 0], D: [2, 4], E: [5, 4] },
          polygons: [['A', 'B', 'C']],
          segments: [['D', 'E']],
        },
      },
    ],
    terms: [
      {
        term: 'similar',
        meaning: 'Same shape, possibly a different size: equal angles, and sides all multiplied by one number.',
      },
      {
        term: 'scale factor',
        meaning: 'The number every length is multiplied by to get from one similar shape to the other.',
      },
      { term: 'congruent', meaning: 'Same shape and same size; similar with a scale factor of 1.' },
      {
        term: 'corresponding parts',
        meaning: 'Matching angles or sides of two similar shapes, given by the letter order.',
      },
      {
        term: 'ratio',
        meaning: 'A comparison of two numbers by division, such as $\\frac{4}{10}$.',
      },
      { term: 'proportion', meaning: 'An equation saying two ratios are equal.' },
      {
        term: 'cross-multiply',
        meaning: 'In $\\frac{a}{b} = \\frac{c}{d}$, multiply each top by the other bottom: $a \\times d = b \\times c$.',
      },
    ],
    examples: [
      {
        problem: 'Triangle PQR is similar to triangle STU. PQ = 6, QR = 8 and ST = 9. Find TU.',
        steps: [
          'Match by letter order: PQ matches ST, and QR matches TU.',
          'The scale factor from the small triangle to the big one is $9 \\div 6 = 1.5$.',
          'So $TU = 8 \\times 1.5 = 12$.',
          'Or as a proportion: $\\frac{9}{6} = \\frac{TU}{8}$. Cross-multiply: $6 \\times TU = 72$, so $TU = 12$.',
        ],
        answer: 'TU = 12',
      },
      {
        problem: 'In triangle ABC, DE is parallel to BC, AD = 3, DB = 6 and DE = 4. Find BC.',
        figure: {
          type: 'geom',
          alt: 'Triangle ABC with D on side AB and E on side AC, and DE parallel to BC; AD is 3, DB is 6 and DE is 4.',
          points: {
            A: [3.804, 8.157],
            B: [0, 0],
            C: [12, 0],
            D: [2.536, 5.438],
            E: [6.536, 5.438],
          },
          polygons: [['A', 'B', 'C']],
          segments: [['D', 'E']],
          texts: [
            { at: [2.651, 7.04], text: '3' },
            { at: [0.749, 2.961], text: '6' },
            { at: [4.536, 4.855], text: '4' },
          ],
        },
        steps: [
          'DE is parallel to BC, so triangle ADE is similar to triangle ABC: A matches A, D matches B, and E matches C.',
          'Find the whole side: AB = AD + DB = 3 + 6 = 9.',
          'AD matches AB, so the scale factor is $9 \\div 3 = 3$.',
          'DE matches BC, so $BC = 4 \\times 3 = 12$.',
          'Comparing with DB = 6 instead of AB would give $4 \\times 2 = 8$, which is wrong.',
        ],
        answer: 'BC = 12',
      },
    ],
    check: [
      {
        prompt: 'Triangle PQR is similar to triangle XYZ. Which statement must be true?',
        choices: [
          '$\\frac{XY}{PQ} = \\frac{YZ}{QR}$',
          '$\\frac{XY}{PQ} = \\frac{XZ}{QR}$',
          '$XY - PQ = YZ - QR$',
          '$\\frac{XY}{QR} = \\frac{YZ}{PQ}$',
        ],
        answer: 0,
        why: 'By letter order, PQ matches XY and QR matches YZ, and matching sides share one scale factor, so $\\frac{XY}{PQ} = \\frac{YZ}{QR}$. The statement with subtraction treats similar triangles as growing by adding a fixed amount, but they grow by multiplying.',
      },
      {
        prompt: 'Triangle ABC is similar to triangle DEF. AB = 5, BC = 7 and DE = 15. What is EF?',
        choices: ['17', '21', '$\\frac{7}{3}$', '3'],
        answer: 1,
        why: 'AB matches DE, so the scale factor is $15 \\div 5 = 3$, and BC matches EF: $EF = 7 \\times 3 = 21$. 17 adds the difference $15 - 5 = 10$ to 7, but similar sides grow by multiplying, not adding.',
      },
      {
        prompt: 'In the figure, DE is parallel to BC. What is the length of DE?',
        figure: {
          type: 'geom',
          alt: 'Triangle ABC with D on side AB and E on side AC, and DE parallel to BC; AD is 4, DB is 8 and BC is 15.',
          points: {
            A: [5.634, 10.595],
            B: [0, 0],
            C: [15, 0],
            D: [3.756, 7.063],
            E: [8.756, 7.063],
          },
          polygons: [['A', 'B', 'C']],
          segments: [['D', 'E']],
          texts: [
            { at: [4.049, 9.172], text: '4' },
            { at: [1.232, 3.876], text: '8' },
            { at: [7.5, -0.729], text: '15' },
          ],
        },
        choices: ['7.5', '10', '5', '11'],
        answer: 2,
        why: 'Triangle ADE is similar to triangle ABC, and AD matches the whole side AB = 4 + 8 = 12. The scale factor is $\\frac{4}{12} = \\frac{1}{3}$, so $DE = 15 \\times \\frac{1}{3} = 5$. 7.5 compares AD with the piece DB instead of the whole side AB.',
      },
      {
        prompt: 'Triangle JKL is similar to triangle MNP. Angle K measures $45^\\circ$ and angle L measures $75^\\circ$. What does angle M measure?',
        choices: ['$45^\\circ$', '$75^\\circ$', '$120^\\circ$', '$60^\\circ$'],
        answer: 3,
        why: 'By letter order, M matches J, and matching angles are equal. Angle J is $180 - 45 - 75 = 60$ degrees, so angle M is $60^\\circ$ too. $45^\\circ$ matches M with K, but K matches N.',
      },
    ],
  },
  {
    id: 'b-trig-pythagorean',
    kind: 'basics',
    section: 'math',
    domain: 'Geometry and Trigonometry',
    skill: 'Right triangles and trigonometry',
    title: 'Right triangles and the Pythagorean theorem',
    idea: 'The three sides of a right triangle are linked by $a^2 + b^2 = c^2$. After this lesson you can find a missing side, spot common side lengths, and use the two special right triangles on the reference sheet.',
    sections: [
      {
        heading: 'Legs and hypotenuse',
        body: [
          'A right triangle has one right angle, a $90^\\circ$ square corner. The two sides that form the right angle are the legs. The side across from the right angle is the hypotenuse, and it is always the longest side.',
          'Recall that a triangle\'s angles add up to $180^\\circ$. One of them is $90^\\circ$, so the other two add up to $90^\\circ$, and both are acute (less than $90^\\circ$).',
        ],
        figure: {
          type: 'geom',
          alt: 'A right triangle with the right angle marked; the two sides that form the right angle are labeled leg a and leg b, and the side across from the right angle is labeled hypotenuse c.',
          points: { _c: [0, 0], _b: [4, 0], _a: [0, 3] },
          polygons: [['_c', '_b', '_a']],
          segments: [
            { from: '_c', to: '_a', label: 'leg a' },
            { from: '_c', to: '_b', label: 'leg b' },
            { from: '_a', to: '_b', label: 'hypotenuse c' },
          ],
          angles: [{ at: '_c', from: '_b', to: '_a', right: true }],
        },
      },
      {
        heading: 'The Pythagorean theorem',
        body: [
          'In every right triangle with legs $a$ and $b$ and hypotenuse $c$, $a^2 + b^2 = c^2$. In words: square each leg and add, and you get the square of the hypotenuse. This is the Pythagorean theorem. The reference sheet writes it as $c^2 = a^2 + b^2$, the same equation turned around.',
          'Try legs 3 and 4: $3^2 + 4^2 = 9 + 16 = 25$, so $c^2 = 25$. To undo squaring, take the square root. The square root of 25, written $\\sqrt{25}$, is the positive number whose square is 25, which is 5. So the hypotenuse is 5.',
          'The theorem works only for right triangles, and $c$ must be the hypotenuse, the side across from the right angle, wherever it sits in the picture.',
        ],
      },
      {
        heading: 'Finding a missing side',
        body: [
          'Missing the hypotenuse: square the legs, add, then take the square root. Missing a leg: square the hypotenuse, subtract the square of the known leg, then take the square root. With hypotenuse 10 and one leg 6: $10^2 - 6^2 = 100 - 36 = 64$, and $\\sqrt{64} = 8$.',
          'The answer is often not a whole number. Legs 1 and 2 give $c^2 = 1 + 4 = 5$, so $c = \\sqrt{5}$, about 2.24. The SAT usually leaves it as $\\sqrt{5}$.',
          'Two common slips: adding the legs ($3 + 4 = 7$) instead of their squares, and stopping at $c^2$ (answering 25) without taking the square root.',
        ],
      },
      {
        heading: 'Side lengths worth knowing',
        body: [
          'Some right triangles have whole-number sides. These sets are called Pythagorean triples, and spotting one saves time. Any multiple of a triple is a triple too: 6, 8, 10 is 3, 4, 5 doubled, and 30, 40, 50 is 3, 4, 5 times ten. The largest number is always the hypotenuse.',
        ],
        list: ['3, 4, 5', '5, 12, 13', '8, 15, 17', '7, 24, 25'],
      },
      {
        heading: 'The two special right triangles',
        body: [
          'The reference sheet shows two right triangles whose sides always follow a fixed pattern. Each is named by its angles. Here $x\\sqrt{3}$ means $x \\times \\sqrt{3}$.',
          'The 45-45-90 triangle has two equal legs. If each leg is $s$, the hypotenuse is $s\\sqrt{2}$, where $\\sqrt{2}$ is about 1.41. This comes from the theorem: legs of 1 give $1^2 + 1^2 = 2$, so the hypotenuse is $\\sqrt{2}$.',
          'The 30-60-90 triangle has a short leg $x$, across from the $30^\\circ$ angle. The hypotenuse is twice that, $2x$. The long leg, across from the $60^\\circ$ angle, is $x\\sqrt{3}$, where $\\sqrt{3}$ is about 1.73. Find the short leg first, then multiply.',
        ],
        figure: {
          type: 'geom',
          alt: 'A 30-60-90 right triangle: the short leg x is across from the 30 degree angle, the long leg x√3 is across from the 60 degree angle, and the hypotenuse 2x is across from the right angle.',
          points: { _c: [0, 0], _b: [1.732, 0], _a: [0, 1] },
          polygons: [['_c', '_b', '_a']],
          segments: [
            { from: '_c', to: '_a', label: 'x' },
            { from: '_c', to: '_b', label: 'x√3' },
            { from: '_a', to: '_b', label: '2x' },
          ],
          angles: [
            { at: '_c', from: '_b', to: '_a', right: true },
            { at: '_b', from: '_a', to: '_c' },
            { at: '_a', from: '_c', to: '_b' },
          ],
          texts: [{ at: [1.339, 0.094], text: '30°' }, { at: [0.115, 0.775], text: '60°' }],
        },
      },
    ],
    terms: [
      { term: 'right triangle', meaning: 'A triangle with one $90^\\circ$ angle.' },
      {
        term: 'leg',
        meaning: 'Either of the two sides that form the right angle of a right triangle.',
      },
      { term: 'hypotenuse', meaning: 'The side across from the right angle; the longest side.' },
      {
        term: 'Pythagorean theorem',
        meaning: 'In a right triangle, $a^2 + b^2 = c^2$, where $c$ is the hypotenuse.',
      },
      {
        term: 'square root',
        meaning: 'The positive number that, squared, gives the number: $\\sqrt{25} = 5$.',
      },
      {
        term: 'Pythagorean triple',
        meaning: 'Three whole numbers that fit $a^2 + b^2 = c^2$, such as 3, 4, 5.',
      },
      {
        term: '45-45-90 triangle',
        meaning: 'A right triangle with equal legs $s$ and hypotenuse $s\\sqrt{2}$.',
      },
      {
        term: '30-60-90 triangle',
        meaning: 'A right triangle with sides $x$, $x\\sqrt{3}$ and $2x$, across from the $30^\\circ$, $60^\\circ$ and $90^\\circ$ angles.',
      },
    ],
    examples: [
      {
        problem: 'A right triangle has legs 6 and 8. How long is the hypotenuse?',
        steps: [
          'Square the legs and add: $6^2 + 8^2 = 36 + 64 = 100$.',
          'The hypotenuse squared is 100, so the hypotenuse is $\\sqrt{100} = 10$.',
          'Or notice that 6, 8, 10 is the 3, 4, 5 triple doubled.',
        ],
        answer: '10',
      },
      {
        problem: 'A 13-foot ladder leans against a wall, with its foot 5 feet from the wall. How high up the wall does it reach?',
        figure: {
          type: 'geom',
          alt: 'A 13-foot ladder leaning against a vertical wall with its foot 5 feet from the wall; the height h it reaches up the wall is marked, and the wall meets the ground at a right angle.',
          points: { _g: [0, 0], _t: [0, 12], _f: [5, 0] },
          polygons: [['_g', '_f', '_t']],
          segments: [
            { from: '_f', to: '_t', label: '13' },
            { from: '_g', to: '_f', label: '5' },
            { from: '_g', to: '_t', label: 'h' },
          ],
          angles: [{ at: '_g', from: '_f', to: '_t', right: true }],
        },
        steps: [
          'The wall meets the ground at a right angle, so the wall, the ground and the ladder make a right triangle.',
          'The ladder is across from the right angle, so it is the hypotenuse: $c = 13$. The legs are 5 and the height $h$.',
          'Missing a leg, so subtract: $h^2 = 13^2 - 5^2 = 169 - 25 = 144$.',
          '$h = \\sqrt{144} = 12$. Check: 5, 12, 13 is a triple.',
        ],
        answer: '12 feet',
      },
      {
        problem: 'A 30-60-90 triangle has a hypotenuse of 10. Find the other two sides.',
        steps: [
          'The hypotenuse is $2x$, so $2x = 10$ and $x = 5$. That is the short leg, across from the $30^\\circ$ angle.',
          'The long leg is $x\\sqrt{3} = 5\\sqrt{3}$, about 8.66.',
          'Check with the theorem, using $\\sqrt{3} \\times \\sqrt{3} = 3$: $5^2 + (5\\sqrt{3})^2 = 25 + 75 = 100 = 10^2$.',
        ],
        answer: 'Short leg 5, long leg $5\\sqrt{3}$',
      },
    ],
    check: [
      {
        prompt: 'A right triangle has legs 9 and 12. How long is the hypotenuse?',
        choices: ['21', '225', '15', '$\\sqrt{63}$'],
        answer: 2,
        why: '$9^2 + 12^2 = 81 + 144 = 225$, and $\\sqrt{225} = 15$. 225 is $c^2$, so stopping there forgets the square root, and 21 adds the legs without squaring them.',
      },
      {
        prompt: 'What is the value of $x$ in the right triangle shown?',
        figure: {
          type: 'geom',
          alt: 'A right triangle with the right angle marked; the vertical leg is 8, the horizontal leg is x, and the side across from the right angle is 17.',
          points: { _c: [0, 0], _b: [15, 0], _a: [0, 8] },
          polygons: [['_c', '_b', '_a']],
          segments: [
            { from: '_c', to: '_a', label: '8' },
            { from: '_c', to: '_b', label: 'x' },
            { from: '_a', to: '_b', label: '17' },
          ],
          angles: [{ at: '_c', from: '_b', to: '_a', right: true }],
        },
        choices: ['$\\sqrt{353}$', '15', '9', '25'],
        answer: 1,
        why: '17 is across from the right angle, so it is the hypotenuse: $x^2 = 17^2 - 8^2 = 289 - 64 = 225$, and $x = 15$. $\\sqrt{353}$ adds the squares, which treats 17 as a leg.',
      },
      {
        prompt: 'A 45-45-90 triangle has legs of length 7. How long is its hypotenuse?',
        choices: ['14', '$7\\sqrt{3}$', '7', '$7\\sqrt{2}$'],
        answer: 3,
        why: 'In a 45-45-90 triangle the hypotenuse is a leg times $\\sqrt{2}$: $7\\sqrt{2}$, about 9.9. $7\\sqrt{3}$ borrows the long-leg pattern of the 30-60-90 triangle, and 14 doubles the leg, which is the 30-60-90 rule for the hypotenuse.',
      },
      {
        prompt: 'In a 30-60-90 triangle, the shortest side is 6. How long is the side across from the $60^\\circ$ angle?',
        choices: ['$6\\sqrt{3}$', '12', '$6\\sqrt{2}$', '$3\\sqrt{3}$'],
        answer: 0,
        why: 'The shortest side is $x = 6$, across from the $30^\\circ$ angle, and the side across from $60^\\circ$ is $x\\sqrt{3} = 6\\sqrt{3}$. 12 is $2x$, the hypotenuse, which is across from the right angle.',
      },
    ],
  },
  {
    id: 'b-trig-sohcahtoa',
    kind: 'basics',
    section: 'math',
    domain: 'Geometry and Trigonometry',
    skill: 'Right triangles and trigonometry',
    title: 'Sine, cosine and tangent',
    idea: 'Sine, cosine and tangent are ratios of the sides of a right triangle, seen from one of its acute angles. After this lesson you can name the opposite and adjacent sides, write any of the three ratios from the side lengths, and use the fact that $\\sin A = \\cos B$ when $A + B = 90^\\circ$.',
    sections: [
      {
        heading: 'Naming the sides from an angle',
        body: [
          'Recall that the side across from the right angle of a right triangle is the hypotenuse. Now pick one of the two acute angles (the angles less than $90^\\circ$) and call it angle A. The other two sides get names that depend on that choice.',
          'The opposite side is across from angle A: it does not touch A. The adjacent side touches angle A and is not the hypotenuse. ("Adjacent" means next to.)',
          'Switch to the other acute angle, B, and the two names swap: the side opposite A is adjacent to B, and the side adjacent to A is opposite B. The hypotenuse stays the hypotenuse. So always decide which angle you are looking from before you name a side.',
        ],
        figure: {
          type: 'geom',
          alt: 'Right triangle ABC with the right angle at C and angle A marked; from angle A, side BC is labeled opposite, side AC is labeled adjacent, and side AB is labeled hypotenuse.',
          points: { A: [0, 0], C: [4, 0], B: [4, 3] },
          polygons: [['A', 'C', 'B']],
          segments: [
            { from: 'A', to: 'C', label: 'adjacent' },
            { from: 'C', to: 'B', label: 'opposite' },
            { from: 'A', to: 'B', label: 'hypotenuse' },
          ],
          angles: [{ at: 'C', from: 'B', to: 'A', right: true }, { at: 'A', from: 'C', to: 'B' }],
        },
      },
      {
        heading: 'Three ratios: SOH CAH TOA',
        body: [
          'Recall that a ratio compares two numbers by dividing. For an acute angle A of a right triangle, three ratios of the sides have names: sine, cosine and tangent. Each is written as a short word in front of the angle, such as $\\sin A$, read "sine of A."',
          'The made-up word SOH CAH TOA holds all three: Sine is Opposite over Hypotenuse, Cosine is Adjacent over Hypotenuse, and Tangent is Opposite over Adjacent. These are not on the reference sheet, so learn the word.',
        ],
        list: [
          '$\\sin A = \\frac{\\text{opposite}}{\\text{hypotenuse}}$',
          '$\\cos A = \\frac{\\text{adjacent}}{\\text{hypotenuse}}$',
          '$\\tan A = \\frac{\\text{opposite}}{\\text{adjacent}}$',
        ],
      },
      {
        heading: 'Finding a ratio from the sides',
        body: [
          'Take right triangle ABC with the right angle at C, AC = 4, BC = 3 and hypotenuse AB = 5. From angle A, BC is opposite and AC is adjacent. So $\\sin A = \\frac{3}{5}$, $\\cos A = \\frac{4}{5}$ and $\\tan A = \\frac{3}{4}$. From angle B the names swap, so $\\sin B = \\frac{4}{5}$, $\\cos B = \\frac{3}{5}$ and $\\tan B = \\frac{4}{3}$.',
          'If a side is missing, find it first with the Pythagorean theorem. The usual mistakes are naming opposite and adjacent from the wrong angle and writing a ratio upside down. For the acute angles of a right triangle, sine and cosine are always less than 1, because the hypotenuse is the longest side.',
          'The ratios depend only on the angle, not on the size of the triangle. Right triangles with the same acute angle have matching angles, so they are similar (recall: same shape, sides multiplied by one scale factor), and their ratios are the same. The sine of $30^\\circ$ is $\\frac{1}{2}$ in every right triangle that has a $30^\\circ$ angle. You will also see the Greek letter $\\theta$ ("theta") used as the name of an angle, as in $\\sin \\theta$.',
        ],
      },
      {
        heading: 'Sine of one angle, cosine of the other',
        body: [
          'The two acute angles of a right triangle add up to $90^\\circ$. Two angles that add up to $90^\\circ$ are called complementary.',
          'Look back at the 3, 4, 5 triangle: $\\sin A = \\frac{3}{5}$ and $\\cos B = \\frac{3}{5}$. That is no accident. The side opposite A is the side adjacent to B, so $\\sin A = \\cos B$ whenever $A + B = 90^\\circ$. For example, $\\sin 30^\\circ = \\cos 60^\\circ$, and if $\\sin 20^\\circ = \\cos x^\\circ$, then $x = 70$.',
          'The trap is setting the two angles equal. $\\sin A = \\cos B$ tells you that A and B add up to $90^\\circ$, not that they are the same angle.',
        ],
      },
    ],
    terms: [
      {
        term: 'opposite side',
        meaning: 'For a chosen acute angle, the side across from it, which does not touch it.',
      },
      {
        term: 'adjacent side',
        meaning: 'For a chosen acute angle, the side that touches it and is not the hypotenuse.',
      },
      {
        term: 'sine',
        meaning: 'Opposite over hypotenuse: $\\sin A = \\frac{\\text{opposite}}{\\text{hypotenuse}}$.',
      },
      {
        term: 'cosine',
        meaning: 'Adjacent over hypotenuse: $\\cos A = \\frac{\\text{adjacent}}{\\text{hypotenuse}}$.',
      },
      {
        term: 'tangent',
        meaning: 'Opposite over adjacent: $\\tan A = \\frac{\\text{opposite}}{\\text{adjacent}}$.',
      },
      {
        term: 'SOH CAH TOA',
        meaning: 'A memory word for the three ratios: Sine Opposite Hypotenuse, Cosine Adjacent Hypotenuse, Tangent Opposite Adjacent.',
      },
      {
        term: 'complementary angles',
        meaning: 'Two angles that add up to $90^\\circ$, like the two acute angles of a right triangle.',
      },
      { term: 'theta', meaning: 'The Greek letter $\\theta$, often used as the name of an angle.' },
    ],
    examples: [
      {
        problem: 'In right triangle ABC, the right angle is at C, AC = 12 and BC = 5. Find $\\sin A$, $\\cos A$ and $\\tan A$.',
        figure: {
          type: 'geom',
          alt: 'Right triangle ABC with the right angle at C; side AC is 12 and side BC is 5.',
          points: { A: [0, 0], C: [12, 0], B: [12, 5] },
          polygons: [['A', 'C', 'B']],
          segments: [{ from: 'A', to: 'C', label: '12' }, { from: 'C', to: 'B', label: '5' }],
          angles: [{ at: 'C', from: 'B', to: 'A', right: true }, { at: 'A', from: 'C', to: 'B' }],
        },
        steps: [
          'AB is the hypotenuse, so find it first: $AB^2 = 12^2 + 5^2 = 144 + 25 = 169$, and $AB = 13$.',
          'From angle A: BC = 5 is opposite, AC = 12 is adjacent, and AB = 13 is the hypotenuse.',
          'SOH: $\\sin A = \\frac{5}{13}$. CAH: $\\cos A = \\frac{12}{13}$. TOA: $\\tan A = \\frac{5}{12}$.',
        ],
        answer: '$\\sin A = \\frac{5}{13}$, $\\cos A = \\frac{12}{13}$, $\\tan A = \\frac{5}{12}$',
      },
      {
        problem: 'In the same triangle, find $\\sin B$ and compare it with $\\cos A$.',
        steps: [
          'From angle B, the opposite side is AC = 12 and the hypotenuse is AB = 13, so $\\sin B = \\frac{12}{13}$.',
          'That equals $\\cos A = \\frac{12}{13}$, because angles A and B add up to $90^\\circ$.',
        ],
        answer: '$\\sin B = \\frac{12}{13}$, the same as $\\cos A$',
      },
      {
        problem: 'A calculator shows that $\\sin 40^\\circ$ is about 0.643. What is $\\cos 50^\\circ$?',
        steps: [
          '$40 + 50 = 90$, so the two angles are complementary.',
          'The sine of one equals the cosine of the other: $\\cos 50^\\circ = \\sin 40^\\circ$.',
        ],
        answer: 'About 0.643',
      },
    ],
    check: [
      {
        prompt: 'In the right triangle shown, what is $\\cos A$?',
        figure: {
          type: 'geom',
          alt: 'Right triangle ABC with the right angle at C; side AC is 8, side BC is 15 and side AB is 17.',
          points: { C: [0, 0], A: [0, 8], B: [15, 0] },
          polygons: [['C', 'B', 'A']],
          segments: [
            { from: 'C', to: 'A', label: '8' },
            { from: 'C', to: 'B', label: '15' },
            { from: 'A', to: 'B', label: '17' },
          ],
          angles: [{ at: 'C', from: 'B', to: 'A', right: true }, { at: 'A', from: 'C', to: 'B' }],
        },
        choices: ['$\\frac{15}{17}$', '$\\frac{8}{15}$', '$\\frac{17}{8}$', '$\\frac{8}{17}$'],
        answer: 3,
        why: 'From angle A, the adjacent side is AC = 8 and the hypotenuse is AB = 17, so $\\cos A = \\frac{8}{17}$. $\\frac{15}{17}$ is $\\sin A$: it uses BC, the side opposite A.',
      },
      {
        prompt: 'Right triangle PQR has its right angle at R, with PR = 7, QR = 24 and PQ = 25. What is $\\tan P$?',
        choices: ['$\\frac{7}{24}$', '$\\frac{24}{25}$', '$\\frac{24}{7}$', '$\\frac{7}{25}$'],
        answer: 2,
        why: 'From angle P, the opposite side is QR = 24 (it does not touch P) and the adjacent side is PR = 7, so $\\tan P = \\frac{24}{7}$. $\\frac{7}{24}$ names the sides from angle Q instead, which swaps opposite and adjacent.',
      },
      {
        prompt: 'In right triangle ABC, angle C is the right angle and $\\sin A = 0.6$. What is $\\cos B$?',
        choices: ['0.6', '0.4', '0.8', '$\\frac{5}{3}$'],
        answer: 0,
        why: 'Angles A and B add up to $90^\\circ$, and the side opposite A is the side adjacent to B, so $\\cos B = \\sin A = 0.6$. 0.4 subtracts 0.6 from 1, which is not a rule for sine and cosine.',
      },
      {
        prompt: 'If $\\sin 25^\\circ = \\cos x^\\circ$ and $x$ is between 0 and 90, what is the value of $x$?',
        choices: ['25', '65', '155', '115'],
        answer: 1,
        why: 'The sine of an angle equals the cosine of the angle that adds with it to $90^\\circ$: $x = 90 - 25 = 65$. 25 sets the two angles equal, but $\\sin A = \\cos B$ means $A + B = 90^\\circ$.',
      },
    ],
  },
  {
    id: 'b-circle-parts',
    kind: 'basics',
    section: 'math',
    domain: 'Geometry and Trigonometry',
    skill: 'Circles',
    title: 'Parts of a circle, arcs and radians',
    idea: 'A circle has a few named parts that the SAT uses all the time. After this lesson you can name them, use the right angle between a tangent and a radius, find the length of an arc and the area of a sector, and convert between degrees and radians.',
    sections: [
      {
        heading: 'The parts of a circle',
        body: [
          'Recall from the area unit: a circle is every point at the same distance from its center. That distance is the radius $r$, and every radius of a circle has the same length. The diameter is twice the radius, $d = 2r$. The circumference, the distance around, is $C = 2\\pi r$, and the area is $A = \\pi r^2$. Both formulas are on the reference sheet.',
          'A chord is a segment that joins two points on the circle. A diameter is the longest chord, the one through the center.',
          'A tangent is a line that touches the circle at exactly one point, called the point of tangency, without crossing inside. The radius drawn to that point is always perpendicular to the tangent: they meet at a right angle. So the radius, the tangent and a segment from the center make a right triangle, and you can use the Pythagorean theorem (recall: $a^2 + b^2 = c^2$, with $c$ the hypotenuse).',
        ],
        figure: {
          type: 'geom',
          alt: 'A circle with center O: chord AB joins two points on the circle, radius OP runs to point P, and a tangent line touches the circle at P, making a right angle with OP.',
          points: {
            O: [0, 0],
            A: [-0.906, -0.423],
            B: [0.643, -0.766],
            P: [1, 0],
            _q: [1, 0.8],
            _e: [1.55, 0],
          },
          circles: [{ center: 'O', r: 1 }],
          segments: [
            { from: 'A', to: 'B', label: 'chord' },
            { from: 'O', to: 'P', label: 'radius' },
          ],
          lines: [{ through: ['P', '_q'], label: 'tangent' }],
          angles: [{ at: 'P', from: '_q', to: 'O', right: true }],
          dots: ['O'],
        },
      },
      {
        heading: 'Arcs and sectors',
        body: [
          'A central angle has its vertex at the center of the circle, with its sides along two radii. The part of the circle between those radii is an arc, and the pie slice between them is a sector.',
          'A full turn around the center is $360^\\circ$, a fact on the reference sheet. A central angle of $\\theta$ degrees ($\\theta$ is the Greek letter theta) is the fraction $\\frac{\\theta}{360}$ of the whole circle. So its arc is that fraction of the circumference, and its sector is that fraction of the area.',
          'For radius 6 and a $60^\\circ$ angle, the fraction is $\\frac{60}{360} = \\frac{1}{6}$. The circumference is $12\\pi$, so the arc is $2\\pi$. The area is $36\\pi$, so the sector is $6\\pi$.',
        ],
        list: [
          'Arc length $= \\frac{\\theta}{360} \\times 2\\pi r$',
          'Sector area $= \\frac{\\theta}{360} \\times \\pi r^2$',
        ],
        figure: {
          type: 'geom',
          alt: 'A circle with a shaded sector between two radii; the central angle is 60 degrees and the radius is 6.',
          points: { _O: [0, 0], _P: [0.866, -0.5], _Q: [0.866, 0.5] },
          circles: [{ center: '_O', r: 1 }],
          arcs: [{ center: '_O', from: '_P', to: '_Q', shade: true }],
          segments: [{ from: '_O', to: '_P', label: '6' }, ['_O', '_Q']],
          angles: [{ at: '_O', from: '_P', to: '_Q' }],
          dots: ['_O'],
          texts: [{ at: [0.368, 0], text: '60°' }],
        },
      },
      {
        heading: 'Radians: another way to measure angles',
        body: [
          'Degrees are not the only unit for angles. Radians measure an angle by the arc it cuts off: one radian is the central angle whose arc is exactly one radius long.',
          'A full turn cuts off the whole circumference, $2\\pi r$, which is $2\\pi$ radii. So a full turn is $2\\pi$ radians, and a half turn is $\\pi$ radians: $180^\\circ = \\pi$ radians. That one fact gives both conversions. An angle in radians usually has $\\pi$ in it and no degree sign.',
        ],
        list: [
          'Degrees to radians: multiply by $\\frac{\\pi}{180}$. For example, $90 \\times \\frac{\\pi}{180} = \\frac{\\pi}{2}$.',
          'Radians to degrees: multiply by $\\frac{180}{\\pi}$. For example, $\\frac{\\pi}{3} \\times \\frac{180}{\\pi} = 60$, so $\\frac{\\pi}{3}$ radians is $60^\\circ$.',
          'Worth knowing: $30^\\circ = \\frac{\\pi}{6}$, $45^\\circ = \\frac{\\pi}{4}$, $60^\\circ = \\frac{\\pi}{3}$, $90^\\circ = \\frac{\\pi}{2}$, $180^\\circ = \\pi$ and $360^\\circ = 2\\pi$.',
        ],
      },
    ],
    terms: [
      {
        term: 'chord',
        meaning: 'A segment joining two points on a circle. A diameter is the longest chord.',
      },
      {
        term: 'tangent line',
        meaning: 'A line that touches a circle at exactly one point. It is perpendicular to the radius drawn to that point.',
      },
      {
        term: 'point of tangency',
        meaning: 'The one point where a tangent line touches the circle.',
      },
      { term: 'central angle', meaning: 'An angle with its vertex at the center of a circle.' },
      { term: 'arc', meaning: 'A piece of a circle between two points on it.' },
      { term: 'sector', meaning: 'A pie-slice region between two radii and their arc.' },
      {
        term: 'radian',
        meaning: 'A unit for angles: the central angle whose arc is one radius long. $\\pi$ radians $= 180^\\circ$.',
      },
    ],
    examples: [
      {
        problem: 'A circle has a radius of 10. A central angle of $36^\\circ$ cuts off an arc and a sector. Find the arc length and the sector area.',
        steps: [
          'The fraction of the circle: $\\frac{36}{360} = \\frac{1}{10}$.',
          'Whole circumference: $2\\pi \\times 10 = 20\\pi$, so the arc is $\\frac{1}{10} \\times 20\\pi = 2\\pi$.',
          'Whole area: $\\pi \\times 10^2 = 100\\pi$, so the sector is $\\frac{1}{10} \\times 100\\pi = 10\\pi$.',
        ],
        answer: 'Arc length $2\\pi$, sector area $10\\pi$',
      },
      {
        problem: 'Convert $150^\\circ$ to radians, and $\\frac{5\\pi}{4}$ radians to degrees.',
        steps: [
          'Degrees to radians: $150 \\times \\frac{\\pi}{180} = \\frac{150\\pi}{180}$.',
          'Divide the top and bottom by 30: $\\frac{5\\pi}{6}$.',
          'Radians to degrees: $\\frac{5\\pi}{4} \\times \\frac{180}{\\pi}$. The $\\pi$ on top and the $\\pi$ on the bottom cancel, leaving $\\frac{5 \\times 180}{4} = \\frac{900}{4} = 225$.',
        ],
        answer: '$150^\\circ = \\frac{5\\pi}{6}$ radians, and $\\frac{5\\pi}{4}$ radians $= 225^\\circ$',
      },
      {
        problem: 'Line PQ is tangent to the circle at P, and O is the center. OP = 5 and PQ = 12. How long is OQ?',
        figure: {
          type: 'geom',
          alt: 'A circle with center O and radius OP of 5; line PQ is tangent to the circle at P, PQ is 12, and segment OQ is drawn.',
          points: { O: [0, 0], P: [0, 5], Q: [12, 5], _x: [15.6, 5] },
          circles: [{ center: 'O', r: 5 }],
          lines: [{ through: ['P', 'Q'] }],
          segments: [['O', 'P'], ['O', 'Q']],
          angles: [{ at: 'P', from: 'O', to: 'Q', right: true }],
          texts: [
            { at: [0, 2.5], text: '5', dir: [-1, 0], gap: 4 },
            { at: [6, 5], text: '12', dir: [0, 1], gap: 4 },
          ],
          dots: ['O'],
        },
        steps: [
          'A tangent is perpendicular to the radius at the point of tangency, so angle OPQ is a right angle.',
          'OQ is across from that right angle, so it is the hypotenuse: $OQ^2 = 5^2 + 12^2 = 25 + 144 = 169$.',
          '$OQ = \\sqrt{169} = 13$.',
        ],
        answer: 'OQ = 13',
      },
    ],
    check: [
      {
        prompt: 'A circle has a radius of 6. What is the length of the arc cut off by a central angle of $90^\\circ$?',
        choices: ['$9\\pi$', '$3\\pi$', '$12\\pi$', '$6\\pi$'],
        answer: 1,
        why: 'A $90^\\circ$ angle is $\\frac{90}{360} = \\frac{1}{4}$ of the circle, and the whole circumference is $2\\pi \\times 6 = 12\\pi$, so the arc is $3\\pi$. $9\\pi$ is a quarter of the area, which is the sector, not the arc.',
      },
      {
        prompt: 'What is $135^\\circ$ in radians?',
        choices: ['$\\frac{4\\pi}{3}$', '$135\\pi$', '$\\frac{3\\pi}{8}$', '$\\frac{3\\pi}{4}$'],
        answer: 3,
        why: 'Multiply by $\\frac{\\pi}{180}$ to get $\\frac{135\\pi}{180}$, then divide the top and bottom by 45 to get $\\frac{3\\pi}{4}$. $\\frac{4\\pi}{3}$ flips the fraction upside down, and $\\frac{3\\pi}{8}$ divides by 360 instead of 180.',
      },
      {
        prompt: 'In the figure, line TP is tangent to the circle at T, and O is the center. What is the length of TP?',
        figure: {
          type: 'geom',
          alt: 'A circle with center O and radius OT of 6; line TP is tangent to the circle at T, and segment OP, of length 10, is drawn.',
          points: { O: [0, 0], T: [0, 6], P: [8, 6], _x: [10.4, 6] },
          circles: [{ center: 'O', r: 6 }],
          lines: [{ through: ['T', 'P'] }],
          segments: [['O', 'T'], ['O', 'P']],
          angles: [{ at: 'T', from: 'O', to: 'P', right: true }],
          texts: [
            { at: [0, 3], text: '6', dir: [-1, 0], gap: 4 },
            { at: [4, 3], text: '10', dir: [0.6, -0.8], gap: 4 },
          ],
          dots: ['O'],
        },
        choices: ['8', '$\\sqrt{136}$', '4', '16'],
        answer: 0,
        why: 'The radius OT is perpendicular to the tangent, so OTP is a right triangle with hypotenuse OP = 10: $TP^2 = 10^2 - 6^2 = 64$, so $TP = 8$. $\\sqrt{136}$ adds the squares, treating OP as a leg, but OP is across from the right angle.',
      },
      {
        prompt: 'A circle has a radius of 3. What is the area of a sector with a central angle of $120^\\circ$?',
        choices: ['$2\\pi$', '$9\\pi$', '$3\\pi$', '$6\\pi$'],
        answer: 2,
        why: 'A $120^\\circ$ angle is $\\frac{120}{360} = \\frac{1}{3}$ of the circle, and the whole area is $\\pi \\times 3^2 = 9\\pi$, so the sector is $3\\pi$. $2\\pi$ is a third of the circumference, which is the arc length, not the area.',
      },
    ],
  },
  {
    id: 'b-circle-equation',
    kind: 'basics',
    section: 'math',
    domain: 'Geometry and Trigonometry',
    skill: 'Circles',
    title: 'The equation of a circle',
    idea: 'A circle on the coordinate plane has an equation built from its center and radius. After this lesson you can read the center and radius from an equation such as $(x - 3)^2 + (y + 1)^2 = 16$, and write the equation of a circle from its center and radius.',
    sections: [
      {
        heading: 'A circle on the coordinate plane',
        body: [
          'Recall from the algebra units: the coordinate plane is a grid with two number lines, called axes, that cross at the origin, $(0, 0)$. Every point has an address $(x, y)$. The first number says how far right of the origin the point is (negative means left), and the second says how far up it is (negative means down).',
          'A circle is every point at the same distance, the radius, from its center. Take the circle with center $(2, 1)$ and radius 5. Go 5 units right, left, up or down from the center and you land on the circle: $(7, 1)$, $(-3, 1)$, $(2, 6)$ and $(2, -4)$.',
          'Points in between are on it too. The point $(5, 5)$ is 3 to the right of the center and 4 up. Those two moves are the legs of a right triangle, and the slanted side from the center to $(5, 5)$ is its hypotenuse: $3^2 + 4^2 = 25 = 5^2$, so that distance is 5. The Pythagorean theorem measures slanted distances on the plane.',
        ],
        figure: {
          type: 'graph',
          alt: 'A circle on the coordinate plane with center (2, 1) and radius 5, passing through (5, 5); a right triangle with legs 3 and 4 joins the center to (5, 5).',
          x: { min: -4, max: 8, step: 1 },
          y: { min: -5, max: 7, step: 1 },
          curves: [
            { fn: '1 + sqrt(25 - (x - 2)^2)', domain: [-3, 7] },
            { fn: '1 - sqrt(25 - (x - 2)^2)', domain: [-3, 7] },
          ],
          segments: [
            { from: [2, 1], to: [5, 1], dashed: true },
            { from: [5, 1], to: [5, 5], dashed: true },
            { from: [2, 1], to: [5, 5] },
          ],
          points: [
            { at: [2, 1], label: '(2, 1)', dir: [-1, 1] },
            { at: [5, 5], label: '(5, 5)', dir: [1, 1] },
          ],
          texts: [
            { at: [3.5, 1], text: '3', dir: [0, -1] },
            { at: [5, 3], text: '4', dir: [1, 0] },
            { at: [3.5, 3], text: '5', dir: [-1, 1] },
          ],
        },
      },
      {
        heading: 'Where the equation comes from',
        body: [
          'Let $(x, y)$ be any point on a circle with center $(h, k)$ and radius $r$. Here $h$ and $k$ are letters for the center\'s two numbers. Going from the center to the point, you move $x - h$ across and $y - k$ up or down. Those moves are the legs of a right triangle whose hypotenuse is the radius. The Pythagorean theorem then gives the standard equation of a circle:',
          '$(x - h)^2 + (y - k)^2 = r^2$',
          'A point is on the circle exactly when its $x$ and $y$ make this equation true. For the circle above, with center $(2, 1)$ and radius 5, the equation is $(x - 2)^2 + (y - 1)^2 = 25$. Here $(x - 2)^2$ means $(x - 2) \\times (x - 2)$: the whole difference is squared.',
        ],
      },
      {
        heading: 'Reading the center and radius',
        body: [
          'To read a circle\'s equation, compare it with $(x - h)^2 + (y - k)^2 = r^2$. Two things trip people up.',
        ],
        list: [
          'The signs flip. The center\'s numbers are subtracted, so $(x - 3)^2$ means $h = 3$. A plus sign means a negative number is being subtracted: $(x + 3)^2$ is $(x - (-3))^2$, so $h = -3$.',
          'The right side is $r^2$, not $r$. Take its square root: $= 16$ means $r = 4$, and $= 7$ means $r = \\sqrt{7}$.',
          'A plain $x^2$ is $(x - 0)^2$, so that part of the center is 0. The circle $x^2 + y^2 = 9$ has center $(0, 0)$ and radius 3.',
        ],
      },
      {
        heading: 'Writing the equation',
        body: [
          'Going the other way, put the center\'s numbers in for $h$ and $k$ and square the radius. A circle with center $(5, -2)$ and radius 3 is $(x - 5)^2 + (y - (-2))^2 = 3^2$, which tidies up to $(x - 5)^2 + (y + 2)^2 = 9$.',
          'Two slips to avoid: writing the radius, 3, on the right side instead of its square, 9, and copying the center\'s signs into the equation instead of flipping them.',
        ],
      },
    ],
    terms: [
      {
        term: 'coordinate plane',
        meaning: 'A flat grid where each point has an address $(x, y)$: across, then up.',
      },
      { term: 'origin', meaning: 'The point $(0, 0)$, where the two axes cross.' },
      {
        term: 'center',
        meaning: 'The point every point of a circle is the same distance from; $(h, k)$ in the equation.',
      },
      {
        term: 'standard equation of a circle',
        meaning: '$(x - h)^2 + (y - k)^2 = r^2$, for center $(h, k)$ and radius $r$.',
      },
    ],
    examples: [
      {
        problem: 'Find the center and radius of the circle $(x + 1)^2 + (y - 4)^2 = 9$.',
        steps: [
          'Write $x + 1$ as $x - (-1)$, so $h = -1$.',
          '$y - 4$ already has the subtraction, so $k = 4$.',
          'The right side is $r^2 = 9$, so $r = \\sqrt{9} = 3$.',
        ],
        answer: 'Center $(-1, 4)$, radius 3',
      },
      {
        problem: 'Write an equation of the circle with center $(-3, 0)$ and radius 6.',
        steps: [
          '$h = -3$, so the first part is $(x - (-3))^2$, which is $(x + 3)^2$.',
          '$k = 0$, so the second part is $(y - 0)^2$, which is just $y^2$.',
          'Square the radius: $6^2 = 36$.',
        ],
        answer: '$(x + 3)^2 + y^2 = 36$',
      },
      {
        problem: 'Is the point $(4, 2)$ on the circle $(x - 1)^2 + (y + 2)^2 = 25$?',
        steps: [
          'Put in $x = 4$ and $y = 2$: $(4 - 1)^2 + (2 + 2)^2$.',
          'That is $3^2 + 4^2 = 9 + 16 = 25$.',
          'It matches the right side, 25, so the equation is true for this point.',
        ],
        answer: 'Yes, $(4, 2)$ is on the circle',
      },
    ],
    check: [
      {
        prompt: 'What is the center of the circle $(x - 6)^2 + (y + 2)^2 = 49$?',
        choices: ['$(-6, 2)$', '$(6, 2)$', '$(-6, -2)$', '$(6, -2)$'],
        answer: 3,
        why: 'The center\'s numbers appear with flipped signs: $x - 6$ gives 6, and $y + 2$, which is $y - (-2)$, gives $-2$. $(-6, 2)$ copies the signs as written instead of flipping them.',
      },
      {
        prompt: 'What is the radius of the circle $(x + 5)^2 + (y - 1)^2 = 36$?',
        choices: ['36', '18', '6', '12'],
        answer: 2,
        why: 'The right side is the radius squared: $r^2 = 36$, so $r = \\sqrt{36} = 6$. 36 is $r^2$ itself, and 18 halves 36 instead of taking its square root.',
      },
      {
        prompt: 'Which equation describes the circle with center $(-4, 3)$ and radius 5?',
        choices: [
          '$(x + 4)^2 + (y - 3)^2 = 25$',
          '$(x - 4)^2 + (y + 3)^2 = 25$',
          '$(x + 4)^2 + (y - 3)^2 = 5$',
          '$(x - 4)^2 + (y - 3)^2 = 25$',
        ],
        answer: 0,
        why: 'Subtract each center number, $x - (-4) = x + 4$ and $y - 3$, and square the radius, $5^2 = 25$. The equation ending in $= 5$ forgets that the right side is $r^2$, and $(x - 4)^2 + (y + 3)^2$ copies the center\'s signs instead of flipping them.',
      },
      {
        prompt: 'A circle has its center at $(1, 2)$ and passes through the point $(4, 6)$. What is its radius?',
        choices: ['7', '5', '25', '4'],
        answer: 1,
        why: 'From the center, the point is 3 to the right and 4 up, so the radius is the hypotenuse of a right triangle: $\\sqrt{3^2 + 4^2} = \\sqrt{25} = 5$. 7 adds the two moves, but the slanted distance is shorter than going across and then up.',
      },
    ],
  },
];
