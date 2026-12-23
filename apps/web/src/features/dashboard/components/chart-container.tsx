import { Fragment, type ReactNode, useState } from "react";
import { ResponsiveContainer } from "recharts";

interface ChartContainerProps {
  height: number;
  /** One Recharts chart. It is redrawn on resize, so turn its animation off. */
  children: ReactNode;
}

/**
 * Fits a chart to its card's width. Recharts leaves a tooltip where it was when
 * the chart gets narrower, even a hidden one, and the page then scrolls
 * sideways. A new chart for each width starts without a tooltip.
 */
export const ChartContainer = ({ height, children }: ChartContainerProps) => {
  const [width, setWidth] = useState(0);

  return (
    <ResponsiveContainer
      width="100%"
      height={height}
      onResize={(newWidth) => setWidth(Math.round(newWidth))}
    >
      <Fragment key={width}>{children}</Fragment>
    </ResponsiveContainer>
  );
};
