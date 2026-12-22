# No red or green on asteroid data

Feedback was that red PHAs read as alarmist, and green implied a "safe" verdict that the data can't support. In the approaches table and both charts, PHAs are amber and every other object is teal-grey. Shape and text always carry the same meaning as the colour (◆ PHA, ● Other). Red is kept for app errors, and green for live status and the primary button.

## Considered Options

- **Red PHAs**: rejected as alarmist.
- **Violet PHAs**, and **colour by distance**: considered, and amber was chosen.

## Consequences

- The alert card is separate: it is tinted by alert level, not by PHA status. Its level 3 colour is currently the same amber as PHAs, and its level 5 colour is a coral close to red. Both were kept for the redesign, to be revisited afterwards.
