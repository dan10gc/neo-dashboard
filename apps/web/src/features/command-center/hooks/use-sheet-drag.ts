import { type PointerEvent, useRef, useState } from "react";

/** How far moves the sheet to its next height, or a shorter flick at this speed */
const PULL_DISTANCE_PX = 120;
const FLICK_DISTANCE_PX = 24;
const FLICK_PX_PER_MS = 0.5;

interface SheetDragOptions {
  isOpen: boolean;
  isHalfHeight: boolean;
  /** Whether it can be pulled between half and full height */
  canResize: boolean;
  onResize: (height: "half" | "full") => void;
  onClose: () => void;
}

/**
 * Lets a sheet be pulled by its bar: up to full height, and down to half height
 * or to close it. Only the bar listens, so the gesture never competes with
 * scrolling the content.
 */
export const useSheetDrag = ({
  isOpen,
  isHalfHeight,
  canResize,
  onResize,
  onClose,
}: SheetDragOptions) => {
  const start = useRef<{ y: number; time: number } | null>(null);
  /** How far it has been pulled down, or up when negative */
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

  const release = (distance: number, speed: number) => {
    const isPulled =
      Math.abs(distance) >= PULL_DISTANCE_PX ||
      (Math.abs(distance) >= FLICK_DISTANCE_PX && speed >= FLICK_PX_PER_MS);
    const canShrink = canResize && !isHalfHeight;
    const isPastHalf = distance >= window.innerHeight / 2 + PULL_DISTANCE_PX;

    if (isPulled && distance > 0 && (!canShrink || isPastHalf)) {
      // Keeps its offset, so it slides away from where it was let go
      return onClose();
    }
    setOffset(0);
    if (!isPulled) return;
    if (distance > 0) onResize("half");
    else if (isHalfHeight) onResize("full");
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
      const distance = event.clientY - start.current.y;
      // At full height there is nowhere to go but down
      setOffset(isHalfHeight ? distance : Math.max(0, distance));
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      if (!start.current) return;
      const distance = event.clientY - start.current.y;
      const duration = Math.max(1, event.timeStamp - start.current.time);
      stop();
      release(distance, Math.abs(distance) / duration);
    },
    onPointerCancel: () => {
      stop();
      setOffset(0);
    },
  };

  return { barProps, offset, isDragging };
};
