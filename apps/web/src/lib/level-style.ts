import type { CSSProperties } from "react";

import type { AlertLevel } from "./transformers";

/** Sets `--level` to the level's colour, for classes such as `text-(--level)` */
export const levelStyle = (score: AlertLevel["score"]) =>
  ({ "--level": `var(--level-${score})` }) as CSSProperties;
