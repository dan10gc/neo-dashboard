# No red or green on asteroid data

Feedback was that red PHAs read as alarmist, and green implied a "safe" verdict that the data can't support. In the approaches table and both charts, PHAs are amber and every other object is teal-grey. Shape and text always carry the same meaning as the colour (◆ PHA, ● Other). Red is kept for app errors, and green for the primary button.

## Considered Options

- **Red PHAs**: rejected as alarmist.
- **Violet PHAs**, and **colour by distance**: considered, and amber was chosen.

## Consequences

- In the 3D scene, the closest and the selected asteroid are marked in white, by shape and text: brackets and "Closest this week" for the closest, a circle and a name for the selected. Each keeps its own amber or teal-grey.
- The alert card is separate: it is tinted by alert level, not by PHA status. Its level 3 colour is currently the same amber as PHAs, and its level 5 colour is a coral close to red. Both were kept for the redesign, to be revisited afterwards.
