# Word Town toy workshop

Make a toy a child could pick out of a basket at arm’s length. Start with the friendly square proportions of the cube critters. Soften the edges, let one part lean, and give the eye a single delightful place to land. A cherry stem, a crooked fringe or one mitten mid-wave can do it.

## Plan the picture

1. Read the word’s entry in tools/designs. Look up its nearest neighbours too. Decide what clue separates them before drawing. For example, **boil** needs an open bubbling pot, **boiling** a kettle with a plume at the spout.
2. Sketch the outline in three masses. Give the subject about three quarters of the picture. Keep the prop big enough to name. Omit bases unless they explain the action or support a thin object.
3. Give a child a head about half the total height. An adult gets longer legs. For two figures scale each to about .8, stagger their feet in depth and join their hands. For crowds use simple heads, dot eyes, coats and feet.
4. Pose from the shoulders. Keep a gap under a waving arm. Bend a tube at the elbow, sink its ends into the sleeve and mitten. Balance a lifted foot with a tilted head or opposite arm. Use short arcs for movement.
5. Turn a thin object upright. Give it .6–1.4 of depth, a darker edge and a raised clue. The coin has a thick rim and an embossed star. The letter has a folded pocket with a note projecting above it.
6. Check the tiny silhouette. A spring needs daylight between turns. Give a handle a real hole. Use a sloping roof, taper a bowl and round a wheel. Avoid stair-step diagonals, stacks of slabs, floating pupils, ruler-straight limbs and confetti on every surface.
7. Keep the picture safe and original. No writing, letters, digits, logos, borrowed characters or frightening detail. Use abstract lines on paper. Emoji belongs in metadata only.

## Colour and light

- Choose one main colour, one supporting colour and one small bright accent. Allow cream, skin and ink as neutrals. Echo the accent once, for example red shoes and red hair ties.
- Sunlit toys use YELLOW, GOLD, ORANGE, RED, DARKRED, PINK and BLUSH. Try gold against teal, pink against navy, or coral RED against mint.
- Cool toys use SKY, BLUE, DARKBLUE, MINT, TEAL, PURPLE, LIME, GREEN and DARKGREEN. Keep pale silhouettes clear against white clouds.
- Wood and faces use TAN, BROWN, DARKBROWN, PEACH, CARAMEL and COCOA. Vary skin, hair and clothes independently. Choose INK for pupils, PLUM for mouths, CREAM for cloth and WHITE for tiny highlights.
- GREY and DARKGREY separate metal surfaces. LIGHT is warm window glass. Use a final 1 on box for lamps and lit windows. Avoid glowing whole toys.
- Geometry supplies shading. Put applique .08–.2 proud of a surface. Overlap joins slightly. Coplanar patches flicker. Check that accents sit on the curved surface from the side too.

## Coordinates and parts

Import from './kit' in your set file. Keep the existing SET export and reference entries. Each value has kind, emoji, optional yaw and boxes. Spread helpers that return arrays. Use still for props, plant for sway, animal for hopping, flyer for flight and vehicle for wheels.

Ten units span the tile. +x goes right, +y up, +z toward the child. Stay within ±5 in x and z. Lowest vertex at 0, top at 5–14. Dimensions are full widths. Unless marked centre, x and z are centred and y is the bottom before rotation. All angles are radians. Picture yaw .35 is straight on, 0 shows some right side, -.25 shows more. Keep clues facing +z.

~~~ts
box(0,0,0,6,3,4,TEAL)                       // small automatic bevel
soft(0,0,0,6,5,4,PINK,1)                   // explicit bevel radius, 0 for square
plush(0,0,0,6,5,5,PINK,1.35)               // rounder edges, for the friends' big heads (108 triangles)
...pair(2,0,0,1,3,1,TAN)                    // identical boxes at ±x
ball(0,0,0,4,RED,16)                         // diameter, optional segments
oval(0,0,0,6,4,5,CREAM)                      // ellipsoid, optional segments last
cyl(0,0,0,4,6,GOLD,2,16)                     // bottom diameter, height, colour, top diameter, sides
cyl(0,0,0,5,6,RED,0)                         // cone
disc(0,0,0,7,1,GOLD,32)                      // upright, diameter then depth
tube([[-2,1,0],[0,3,0],[2,3,1]],.6,BLUE,8)  // absolute centreline, diameter, sides
panel(0,4,0,[[-3,-2],[3,-2],[0,3]],1,RED)  // centre, local xy outline, depth
rot(box(0,2,0,1,5,1,TAN),0,0,-.4)           // centre pivot, x then y then z, replaces rotation
...shift(book(0,0,0),1,2,0)                 // move a group by dx,dy,dz
...scale(person(),.7)                         // scale around origin before shifting
...sides.map(s=>ball(s*2,0,0,1,RED))         // signs -1 and +1
star(0,5,1,2,YELLOW)                         // centre, outer radius, colour, optional point count
spark(2,7,1,.8,WHITE)                        // centre, four-point glint
heart(0,5,2,1.5,RED)                         // centre, half width
leaf(1,3,0,3,-.6,GREEN)                      // length, tilt, colour
...cloud(0,0,0,.8,WHITE)                     // scale and colour
...water(0)                                  // low oval puddle and reflection
...flame(0,1,0,.8)                           // layered flame with scale
...book(0,0,0,PURPLE)                        // 6 wide, 1.5 high, 4 deep
...wheel(2,2,2.4)                            // x,z,diameter at ground
...windows([-2,2],3,2.5,1.4,2)              // xs, bottom, front, width, height
...legs(1.5,2,2,BROWN,1.2)                   // four legs at ±x, ±z
...eyes(0,4,2,1,.8)                          // midpoint x, bottom, face front, half spacing, size
...face(0,4,2,1,'happy')                     // eye line, front, scale, mood
...head({skin:COCOA,hair:INK,cut:'bun'})    // chin at 0, front at 2
...person({child:true,arms:'wave',top:RED})  // whole figure, optional x,y,z
~~~

For panel walk counterclockwise as viewed from +z. The origin must see every edge from inside. Split a bent arrow or crescent into simpler panels. For tubes use distinct points, gentle bends and a ball at each exposed end for rounded tips. Rotate tubes around the origin. Use segment counts divisible by four for balls and ovals.

Hair cuts are short, long, bun, bald, bunches and curls. Arms are down, up, out, front and wave. Faces are happy, sad, oh, sleepy and angry. Set skin, hair, top, legs and shoes independently. Child shoulders sit near 4.36, adult shoulders near 6.4. Shift after scaling.

## Small studies

~~~ts
// A raised seal stays readable on a thick edge.
const seal = [disc(0,0,0,7,1,TEAL), disc(0,.4,.55,6.2,.3,MINT), heart(0,3.5,.85,2,RED)]
// A leaning stem breaks symmetry. The two leaves differ in height.
const shoot = [cyl(0,0,0,3,2,BROWN,4), tube([[0,2,0],[0,4,0],[1,6,0]],.45,DARKGREEN),
  leaf(-.8,3,0,2.6,.9), leaf(1.3,4,0,2.4,-.8,LIME)]
// A single warm accent connects the shoes and the badge.
const helper = [...person({top:TEAL,shoes:RED,arms:'wave'}), heart(0,5,1.4,.7,RED)]
~~~

## Before handing off

- Run `bun tools/check-models.ts set1` with your set number. Aim below 3,000 triangles, maximum 6,000. A bevel costs 44, an 8-segment ball 48, a 12-segment ball 120. Use 8 for beads and 16 for a hero curve. Scale does not reduce cost.
- Run `bun tools/model-sheet.ts /tmp/toys.png set1 0 24` and open the PNG. Repeat in batches. Compare related words on one sheet by passing their names instead of the set.
- Cover the label. Can you name it at thumbnail size? Is there one clear action? Are both eyes visible, feet grounded, fingers touching props and seams clean? Is the face warm?
- Turn the toy mentally. Finish the sides and back. Remove hidden detail and avoid paper-thin decoration. Re-render after every correction.
