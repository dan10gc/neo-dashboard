import { type PointerEvent, useRef, useState } from "react";

/** How far down closes the sheet, or a shorter flick at this speed */
const CLOSE_DISTANCE_PX = 120;
const FLICK_DISTANCE_PX = 24;
const FLICK_PX_PER_MS = 0.5;

/**
 * Lets a sheet be pulled down by its bar to close it. Only the bar listens, so
 * the gesture never competes with scrolling the content.
 */
export const useSheetDrag = ({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) => {
  const start = useRef<{ y: number; time: number } | null>(null);
  const [offset, setOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  // It can open again while it's still sliding away from where it was let go
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) setOffset(0);
  }

  const stop = () => {
    start.current = null;
    setIsDragging(false);
  };

  const barProps = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      const isButton = (event.target as Element).closest("button");
      if (!event.isPrimary || event.button !== 0 || isButton) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      start.current = { y: event.clientY, time: event.timeStamp };
      setIsDragging(true);
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (!start.current) return;
      setOffset(Math.max(0, event.clientY - start.current.y));
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      if (!start.current) return;
      const distance = event.clientY - start.current.y;
      const speed = distance / Math.max(1, event.timeStamp - start.current.time);
      stop();

      if (
        distance >= CLOSE_DISTANCE_PX ||
        (distance >= FLICK_DISTANCE_PX && speed >= FLICK_PX_PER_MS)
      ) {
        // Keeps its offset, so it slides away from where it was let go
        onClose();
      } else {
        setOffset(0);
      }
    },
    onPointerCancel: () => {
      stop();
      setOffset(0);
    },
  };

  return { barProps, offset, isDragging };
};
