# Command center rendering: Canvas 2D, Three.js or React Three Fiber

Checked 26 December 2026 for [#149](https://github.com/dan10gc/neo-dashboard/issues/149).

Labels: **[tested]** measured here, **[source]** from the linked docs or code, **[calculated]** from a simple gravity model, **[inferred]** judgement.

## Answer

**Use Canvas 2D for the first version**, loaded as its own chunk, with the math in plain TypeScript modules and the drawing behind one small interface.

- All three draw the same points, so trajectory accuracy doesn't depend on the renderer. It depends on the position data and the distance scale.
- All three have plenty of frame time to spare in our tests at 70 objects. Speed doesn't decide this.
- Canvas 2D adds about 2 KB gzipped. Three.js adds 136 KB and React Three Fiber 182-243 KB.
- Canvas 2D needs no WebGL, so there is no second "no 3D support" scene to build, and it draws in the Lighthouse browser.
- The prototype that set the direction is already Canvas 2D.

**What we give up:** real lighting, textures and automatic depth. If the design wants a realistic, close-up Earth, choose **plain Three.js**, not React Three Fiber.

**A problem no renderer fixes:** the prototype's compressed distance scale bends paths that are really almost straight. See [Accuracy](#accuracy-the-scale-matters-more-than-the-renderer).

## Comparison

| | Canvas 2D | Three.js | React Three Fiber |
|---|---|---|---|
| Scene chunk, gzipped **[tested]** | 1.8 KB | 136 KB | 243 KB, or 182 KB registering only the classes used |
| Main-thread time per frame, 70 objects, "6x" throttle **[tested]** | 2.0 ms | 1.0 ms | 1.0 ms |
| Without a GPU (software WebGL) **[tested]** | 60 fps | 7-12 fps | Not measured; it uses the same Three.js renderer |
| Without WebGL **[tested]** | Works | Throws | Throws, and an error boundary around it misses the error |
| Depth | We sort objects ourselves | Built in | Built in |
| Lit, textured Earth | Hard | Built in | Built in |
| We maintain | Projection, sorting, labels | GPU cleanup, labels, WebGL fallback | The same, plus React Three Fiber upgrades |

## How it was tested

One throwaway scene was built three ways with the same data and camera: 70 synthetic objects with 169 hourly points each, whole and elapsed paths, drop lines, 420 stars, four rings, an Earth with 1,300 dots, and 11 labels. Every frame rotated the camera and advanced the timeline, which is the worst case. Screenshots confirmed that the scenes matched, except that only Canvas drew the background glow.

Versions were the ones this repo installs: three 0.181.2, @react-three/fiber 9.4.0 and @react-three/drei 10.7.7, with React 19 and Vite 7.

**Limits**

- The machine was an M4 Pro laptop running headless Chromium 161. **No real phone was tested.** CPU throttling slows JavaScript, not the GPU, memory or heat.
- The "6x" setting made a long calculation 3-6 times slower, depending on the run.
- Path data was synthetic. No requests were made to JPL.

## Bundle size [tested]

Minified, scene chunk only, without React.

| Build | Raw | Gzip |
|---|---|---|
| Canvas 2D | 3.5 KB | 1.8 KB |
| Three.js | 528 KB | 136 KB |
| React Three Fiber, own root and selected classes | 671 KB | 182 KB |
| React Three Fiber, standard `<Canvas>` | 893 KB | 243 KB |
| The same, plus three drei helpers | 937 KB | 253 KB |

- The standard `<Canvas>` registers all of Three.js, which defeats tree-shaking ([source](https://github.com/pmndrs/react-three-fiber/blob/v9.4.0/packages/fiber/src/web/Canvas.tsx)). Using `createRoot` avoids that, but then we handle resizing ourselves ([docs](https://r3f.docs.pmnd.rs/api/canvas)).
- Newer releases (three 0.188.0, fiber 9.8.2) are 4-7% larger gzipped.
- Today's main bundle is 545 KB raw and 179 KB gzipped. That is the ticket's 533 KB, counted in units of 1,024 bytes.
- The table and chart chunks that may leave the page total about 122 KB gzipped, a little less than Three.js adds.
- `three`, `@react-three/fiber` and `@react-three/drei` are already in `apps/web/package.json`, but nothing in `apps/` imports them.

## Frame cost and battery

Main-thread time per frame, drawing back to back at phone size (390x844, pixel ratio capped at 2). Median of three runs. **[tested]**

| | 40 objects, no throttle | 40, "6x" | 70, no throttle | 70, "6x" |
|---|---|---|---|---|
| Canvas 2D | 0.36 ms | 1.33 ms | 0.49 ms | 2.04 ms |
| Three.js | 0.31 ms | 0.59 ms | 0.35 ms | 1.02 ms |
| React Three Fiber | 0.31 ms | 0.61 ms | 0.34 ms | 1.01 ms |

A 60 fps frame is 16.7 ms. This table leaves out the GPU process. With a real GPU, that process used a similar 0.6 ms of CPU time per frame for each version, and all of them held 60 fps.

**Battery:** drawing only when something changes matters more than the library. React Three Fiber's docs say a constant loop drains batteries most and offer on-demand frames ([docs](https://r3f.docs.pmnd.rs/advanced/scaling-performance)). The other two need a few lines for the same behavior. The prototype redraws all the time, so the build should stop drawing when nothing moves or the tab is hidden, and cap the pixel ratio at 2. **[inferred]**

## Accuracy: the scale matters more than the renderer

Paths were integrated with Earth's gravity and the Sun's tidal pull, then drawn with 60 lunar distances (LD) spanning 400 px. "Bend" is the largest gap between the path and a straight line joining its ends. **[calculated]**

| Pass | Bend at true scale | Bend at the prototype's log scale | Error between hourly points, joined by straight lines |
|---|---|---|---|
| 0.1 LD at 10 km/s | 5.4 px | 27 px | 358 km |
| 0.3 LD at 8 km/s | 2.2 px | 24 px | 48 km |
| 1.41 LD at 2.3 km/s | 0.8 px | 18 px | 2 km |
| 5 LD at 5 km/s | 0.1 px | 20 px | under 1 km |
| 20 LD at 8 km/s | under 0.1 px | 9 px | 1 km |
| 40 LD at 10 km/s | under 0.1 px | 5 px | 2 km |

- **Most real paths look straight over a week.** On the log scale they all curve, mainly because of the scale. This conflicts with the map's rule that a path looks straight only where the real one does.
- **True scale with zoom keeps the shapes honest.** Bends grow as you zoom in, so close passes visibly curve near Earth. Earth itself is about 0.1 px in radius at the full 60 LD view, so it needs an enlarged marker that is labelled as such.
- **Hourly points are enough** except very close to Earth. Using JPL's velocities for a smooth curve between points cut the 0.1 LD error from 358 km to 13 km. Finer steps would also work.

These are model results, not JPL positions. Check them against real data from the positions ticket.

## Lighthouse

`lighthouserc.json` warns below 0.8 for performance and fails below 0.9 for accessibility. It also applies the whole `lighthouse:recommended` preset, which treats many single audits as errors ([preset](https://github.com/GoogleChrome/lighthouse-ci/blob/v0.14.0/packages/utils/src/presets/recommended.js)). The workflow is manual only, disabled for a `NO_FCP` error, so nothing enforces this today.

Median of three runs with Lighthouse 12.1.0 and the repo's assertions. **[tested]**

| Page | Performance | Largest Contentful Paint |
|---|---|---|
| Today's app | 0.81 | 4.3 s |
| Plus path data only | 0.78 | 4.9 s |
| Plus path data and Three.js, loaded after the page | 0.74 | 5.8 s |
| Today's app, chart and table code blocked | 0.84 | 4.1 s |
| The same, plus path data and Three.js | 0.77 | 5.4 s |

The app ran without working API keys, so it showed error states. Compare the differences, not the absolute scores. "Path data only" stands in for Canvas 2D, which adds 2 KB of code but also some drawing work.

- **Three.js puts the page under the 0.8 warning** even when loaded late and with the charts gone. It costs about 4 points, and the uncompressed path data about 3.
- **Path data needs a compact format.** As plain JSON, 70 objects were 133 KB gzipped, as big as Three.js. Whole kilometers stored as changes between points came to 14 KB, or 8 KB for 40 objects.
- **Two single audits matter for Three.js.** `valid-source-maps` fails for any script of 500 KB or more without a source map ([source](https://github.com/GoogleChrome/lighthouse/blob/v12.1.0/core/audits/valid-source-maps.js)); today's main bundle already fails it. `errors-in-console` fails when WebGL can't start.
- **Default headless Chromium had no WebGL here**, so Lighthouse scored a Three.js page that never drew its scene. Three.js would need a GPU or a browser flag in CI to be measured at all.
- `unused-javascript` and three other audits failed even on a nearly empty page, so the assertion list needs a review whichever renderer we pick.

## Testing in Vitest browser mode [tested]

All three drew, and picked an object by screen position, in Vitest 4 with headless Chromium.

- Canvas took about 0.06 s for that test, and the WebGL versions 1.0-1.2 s.
- WebGL worked only because Playwright passes `--enable-unsafe-swiftshader`. Without the flag, the same browser had none. Chromium calls the automatic software fallback deprecated ([docs](https://chromium.googlesource.com/chromium/src/+/main/docs/gpu/swiftshader.md)).
- Linux CI was not tried.

Put projection, interpolation, picking and label placement in pure functions and test those directly. Test the scene through what people do: select an object, move the timeline, open the drawer. Avoid pixel comparisons. **[inferred]**

## Without WebGL, or when it's lost

- **Missing [tested]:** Canvas 2D kept working. Three.js threw, and with no error boundary the whole React page went blank. React Three Fiber threw outside React's error handling, so an error boundary around it didn't catch it. Its `fallback` prop goes inside the `<canvas>` element ([source](https://github.com/pmndrs/react-three-fiber/blob/v9.4.0/packages/fiber/src/web/Canvas.tsx)), where sighted users wouldn't see it. Check for WebGL before loading either one.
- **Lost and restored [tested]:** both WebGL versions resumed drawing after a simulated loss. Neither tells the user while the scene is frozen.
- **How common:** Web3D Survey reports WebGL 2 support at 97.7% overall, 98.4% on iOS and 99.2% on Android ([survey](https://web3dsurvey.com/webgl2)). It gave no date or sample size.

## Accessibility

The renderer makes no difference here: a canvas is only pixels to a screen reader. The HTML spec requires equivalent content and suggests one focusable element per interactive region ([spec](https://html.spec.whatwg.org/multipage/canvas.html)). In every option:

- The list of passes and the drawer carry the same information in real HTML, with buttons for selection.
- Dragging needs a non-drag alternative, such as rotate and zoom buttons ([WCAG 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging)).
- Motion that starts by itself and lasts over five seconds needs a pause control ([WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)). The prototype's idle rotation has no visible one.
- With reduced motion, don't rotate or animate the camera.

Lighthouse scored every test page 1.0 for accessibility, which says nothing about whether the scene is usable.

## Depth and visual quality

- Canvas 2D gives perspective, size by distance and drag to rotate. We sort objects back to front, and must split a path that passes behind Earth.
- Three.js adds correct overlap, lighting and a textured Earth with day and night. That is its real advantage.
- Three.js has costs too. Normal lines are always 1 px wide ([docs](https://threejs.org/docs/pages/LineBasicMaterial.html)), so thicker ones need its line add-on. In our screenshots, see-through thick lines showed dots where segments overlap.

## How to build it

1. Pure modules for positions over time, projection, picking and label placement, in real units with no drawing code.
2. One scene interface: set the data, time, selection and camera; report hover and select. React owns the state, the drawer, the list and the timeline.
3. A Canvas 2D version behind that interface, loaded with `import()` after the page's text and cards. That way Three.js can replace it later without touching the rest.
4. If Canvas 2D is confirmed, remove the three unused 3D packages.

## What would change this

Switch to plain Three.js if any of these happen:

- The design calls for a realistic Earth, a day and night side, or asteroid shapes up close.
- In the user test, people don't read the scene as 3D, or want to fly close to Earth.
- A real mid-range phone can't hold a smooth frame rate with Canvas 2D, and Three.js can.
- The scene grows to many hundreds of objects.

React Three Fiber becomes worth its size if the site gains several 3D scenes built from shared React parts.

## Not verified

- Real phones: frame rate, heat, battery and touch.
- Safari and Firefox.
- Linux CI, for both Vitest and Lighthouse.
- Real JPL trajectories.
- A finished Canvas 2D scene in the real app, with its API working.
