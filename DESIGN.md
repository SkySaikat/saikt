# Clear sight

## The story

In his portrait, Saikat wears black acetate glasses. The site is about that object.

1. **On his face.** The glasses are where you expect them. Scroll, and they lift off. Without them everything goes soft, except what the lenses pass over.
2. **Through the lens.** One lens swallows the screen. The next world is inside it.
3. **The blur.** A statement set like an eye chart. The glasses read it out, line by line. Move the mouse and you hold them.
4. **The person.** They settle in front of a photo of him, smiling.
5. **The work.** They fly ahead of each project, changing sides. In the full index, projects appear inside the lenses.
6. **The parts.** They come apart into six pieces, one for each skill. Hinges are automation: they let separate pieces move as one. Rivets are design: the small details people notice.
7. **The clients.** Two lenses, two testimonials. You look through the client's eyes.
8. **The questions.** Folded and put down for a moment.
9. **You.** They turn round and settle on the visitor. The page that began on his face ends on yours.

## The philosophy

- **One object, many jobs.** Nothing decorative is added to the scene. If something needs emphasis, the glasses do it.
- **Motion must mean something.** Lifting off, focusing, taking apart, putting on. Each move explains the section it belongs to.
- **Change happens through the lens.** Every world change opens inside the lenses, then bursts past the frame. There is only one kind of transition.
- **One dark object, flat colour.** The black pair, and the clear ones you can swap it for, need strong colour behind them, so the worlds are flat and saturated.
- **The still version is a real version.** Same words, same order, no motion.

## The system

| World | Colour | Used for |
| --- | --- | --- |
| Marigold | `#ffb21a` | Opening, skills, contact |
| Ice | `#cfe7ed` | Focus, about, questions |
| River | `#0b4a43` | Work |
| Dusk | `#2a1745` | Kind words |

Text is ink `#1c1030` or paper `#f1fbfa`. Signal red `#ff4f38` marks the selected part of the glasses and nothing else.

**Type.** Anybody, whose squared curves match the lens shape, for headings. Instrument Sans for reading.

**Shape.** Corners follow the lens outline (a superellipse) where the browser supports it.

## Where things live

- `src/world/glasses.js`: the 3D model, built in code
- `src/world/score.js`: the choreography, as a list of positions per section
- `src/world/shaders.js`: focus, world change and project panes
- `src/world/world.js`: performs the score
- `src/site.css`: the still version first, then `.live` rules for the 3D version
- `tools/art.html`: renders the project illustrations

## Images

The hero uses two photographs of the same moment, one with glasses and one without, aligned to each other. The 3D pair replaces the real one; the still version shows the photo with glasses. The 3D frame follows the proportions of the real pair. The projects without a screenshot use illustrations rendered from clear acetate; they are labelled as illustrations in their alt text.

## Loading
The loading moment is an eye test. The lenses fill with the opening's marigold as files arrive, the score sharpens from 20/200 to 20/20, and the page opens through one lens. It takes about two and a half seconds on a first visit and less on a return visit. It is skipped for reduced motion, very short screens and direct project links, and it never waits more than nine seconds before showing the still version.

## The opening

One statement in display type, his role under it, and the two ways on as a pair of lenses: a filled one to start a project, an open one to see the work, as in the logo. Pointing at a lens fills or empties it.

## The opening on phones

The portrait and the name stand directly on the introduction, which is plain dark type on the marigold: no panel. The height of the introduction and the menu are measured in `layout()` in `src/world/world.js`, so the name is never covered, whatever toolbars the browser shows. On scroll he settles down and pushes the words out.


## Day and night

At night each world's day colour moves into its type, and the glasses become the lamp: once they have left his face, a warm light follows them (never behind the portrait, where it looked like a halo), which also keeps the black frame visible on dark grounds. It dims when they come close, so words inside the lenses stay readable. The lamp is amber everywhere except Kind words, where it is violet, so that world stays its own room. The skill cards keep their six hues, deeper.

The switch opens from the point you clicked, as a lens with a black rim (`src/theme.js`, using a view transition). Browsers without view transitions, and visitors who prefer less motion, get an instant change. The site follows the device until the visitor chooses, then remembers the choice.

Colours live in two places that must match: `src/theme.css` for the page and `THEMES` in `src/world/world.js` for the 3D scene.
