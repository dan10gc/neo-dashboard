# The scene uses a compressed scale, with true scale for one asteroid

The 3D scene stretches the space near Earth. A distance of `d` LD is drawn at `log2(1 + d) / log2(91)`, so 90 LD is the edge of the scene. Direction doesn't change. Rings at 1, 5, 20 and 60 times the Moon's distance show how to read it.

At true scale, with every asteroid in view, the Moon would be about 4.5 px from Earth, and the closest passes would be hidden behind it.

The cost is that paths look more curved than they are. The scene always says so: "Distances compressed. Paths look more curved than they are." The real shape of a path is in a separate **true scale** view of one asteroid, which opens from its details ([#193](https://github.com/dan10gc/neo-dashboard/issues/193)).

## Considered Options

- **Compressed scale only**: rejected because nobody could see the real shape of a path.
- **True scale only**: rejected because close passes couldn't be told apart.
- **True scale as soon as an asteroid is selected**: rejected because the scale would change without being asked.

## Consequences

- Calculate a position in km on JPL's curve first, and then scale it. A point between two scaled points isn't on the path.
- Earth, the Moon and asteroids are drawn much larger than life at both scales, so a marker's size says nothing about an asteroid's size.
- Earth's disc reaches out to about 0.3 LD, so it can hide an asteroid or a path that is closer than that. The markers of the closest and the selected asteroid are always drawn on top of Earth, even when they are behind it. So a marker over Earth doesn't always mean that the asteroid is on the near side.
- The interface says "compressed", not "logarithmic".

Decided in [#159](https://github.com/dan10gc/neo-dashboard/issues/159).
