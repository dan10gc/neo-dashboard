import * as Dialog from "@radix-ui/react-dialog";
import { XIcon } from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

import { useSheetDrag } from "../hooks/use-sheet-drag";

interface PanelProps {
  isOpen: boolean;
  /** A drawer on the right on desktop, or a sheet over the page */
  isWide: boolean;
  title: string;
  onClose: () => void;
  /** Called when the panel has closed and the focus was inside it */
  onReturnFocus?: () => void;
  children: ReactNode;
}

/**
 * Shows one thing over the scene. The drawer leaves the rest of the page usable,
 * so clicking outside doesn't close it. The sheet covers the page.
 *
 * The drawer fills the height of its nearest positioned parent.
 */
export function Panel({ isOpen, isWide, ...content }: PanelProps) {
  return (
    <Dialog.Root
      // Radix can't change between modal and not while it's open
      key={isWide ? "drawer" : "sheet"}
      open={isOpen}
      onOpenChange={(open) => !open && content.onClose()}
      modal={!isWide}
    >
      {isWide ? (
        <Drawer {...content} />
      ) : (
        <Sheet isOpen={isOpen} {...content} />
      )}
    </Dialog.Root>
  );
}

type ContentProps = Omit<PanelProps, "isOpen" | "isWide">;

const contentClass =
  "flex flex-col border-border bg-card shadow-lg outline-none data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:duration-200 data-[state=open]:duration-300";

const focusProps = (onReturnFocus: ContentProps["onReturnFocus"]) => ({
  // The title takes the focus instead
  onOpenAutoFocus: (event: Event) => event.preventDefault(),
  onCloseAutoFocus: (event: Event) => {
    event.preventDefault();
    // Someone who has moved on to the rest of the page keeps their place
    if (document.activeElement === document.body) onReturnFocus?.();
  },
});

function Drawer({ title, onReturnFocus, children }: ContentProps) {
  return (
    <Dialog.Content
      aria-describedby={undefined}
      {...focusProps(onReturnFocus)}
      onInteractOutside={(event) => event.preventDefault()}
      className={cn(
        contentClass,
        "absolute inset-y-0 right-0 z-10 w-110 border-b border-l data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right"
      )}
    >
      <div className="flex shrink-0 items-center border-b border-border py-2 pr-2 pl-6">
        <Title key={title}>{title}</Title>
        <CloseButton />
      </div>
      <Body>{children}</Body>
    </Dialog.Content>
  );
}

function Sheet({
  isOpen,
  title,
  onClose,
  onReturnFocus,
  children,
}: ContentProps & Pick<PanelProps, "isOpen">) {
  const { barProps, offset, isDragging } = useSheetDrag({ isOpen, onClose });

  return (
    // The portal must hold the overlay and content themselves, not a component
    // around them, or Radix removes them before they have slid away
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-50 bg-black/80 duration-300 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
      <Dialog.Content
        aria-describedby={undefined}
        {...focusProps(onReturnFocus)}
        style={{ transform: offset ? `translateY(${offset}px)` : undefined }}
        className={cn(
          contentClass,
          "fixed inset-x-0 bottom-0 z-50 mx-auto h-[calc(100dvh-1.5rem)] max-w-[640px] rounded-t-xl border-t data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom",
          !isDragging && "transition-transform"
        )}
      >
        <div
          {...barProps}
          data-testid="sheet-bar"
          className="shrink-0 cursor-grab touch-none border-b border-border pt-2 select-none active:cursor-grabbing"
        >
          <div aria-hidden className="mx-auto h-1 w-10 rounded-full bg-input" />
          <div className="flex items-center py-1 pr-2 pl-4">
            <Title key={title}>{title}</Title>
            <CloseButton />
          </div>
        </div>
        <Body>{children}</Body>
      </Dialog.Content>
    </Dialog.Portal>
  );
}

/** Takes the focus when a panel opens, or when another one takes its place */
function Title({ children }: { children: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);

  return (
    <Dialog.Title
      ref={ref}
      tabIndex={-1}
      className="section-title flex-1 outline-none"
    >
      {children}
    </Dialog.Title>
  );
}

function CloseButton() {
  return (
    <Dialog.Close className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50">
      <XIcon aria-hidden className="size-5" />
      <span className="sr-only">Close</span>
    </Dialog.Close>
  );
}

/** The only part of the page that scrolls. It can be focused, to scroll by keyboard */
function Body({ children }: { children: ReactNode }) {
  return (
    <div
      role="group"
      aria-label="Content"
      tabIndex={0}
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-8 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset wide:px-6"
    >
      {children}
    </div>
  );
}
