import * as Dialog from "@radix-ui/react-dialog";
import { ChevronDown, ChevronUp, Minus, XIcon } from "lucide-react";
import {
  type ComponentProps,
  type ReactNode,
  type Ref,
  useEffect,
  useRef,
  useState,
} from "react";

import { SIDEWAYS_QUERY, useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/utils";

import { useSheetDrag } from "../hooks/use-sheet-drag";

interface PanelProps {
  isOpen: boolean;
  /** A drawer on the right on desktop, or a sheet over the page */
  isWide: boolean;
  title: string;
  /** What the title is about, such as an asteroid's name. Only read aloud */
  subject?: string;
  /** Buttons in the title bar, before Close */
  actions?: ReactNode;
  /**
   * The sheet opens at half height, and can be pulled up to full. On a phone held
   * sideways it opens at full height, and can shrink to half
   */
  opensAtHalfHeight?: boolean;
  /** A new number shrinks that sheet to half height */
  shrinkRequest?: number;
  /**
   * For a sheet that shrinks to a bar on the page. It gets a button for it, and
   * pulling the sheet down does the same instead of closing it
   */
  onMinimize?: () => void;
  /** Changes with the content, so that new content starts at the top */
  contentKey?: string;
  /** The element that scrolls */
  scrollRef?: Ref<HTMLDivElement>;
  onClose: () => void;
  /** Called when the panel has closed and the focus was inside it */
  onReturnFocus?: () => void;
  children: ReactNode;
}

/**
 * Shows one thing over the scene. The drawer leaves the rest of the page usable,
 * so clicking outside doesn't close it. The sheet covers the page, and dims it
 * unless it's at half height.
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

const FULL_HEIGHT = "100dvh - 1.5rem";
// use-covered.ts has this height and the drawer's width too, for the scene
const HALF_HEIGHT = "50dvh";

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

function Drawer({
  title,
  subject,
  actions,
  contentKey,
  scrollRef,
  onReturnFocus,
  children,
}: ContentProps) {
  return (
    <Dialog.Content
      aria-describedby={undefined}
      {...focusProps(onReturnFocus)}
      onInteractOutside={(event) => event.preventDefault()}
      className={cn(
        contentClass,
        "absolute inset-y-0 right-0 z-10 w-110 border-l data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right"
      )}
    >
      <div className="flex shrink-0 items-center border-b border-border py-2 pr-2 pl-6">
        <Title key={title} subject={subject}>
          {title}
        </Title>
        {actions}
        <CloseButton />
      </div>
      <Body key={contentKey} ref={scrollRef}>
        {children}
      </Body>
    </Dialog.Content>
  );
}

function Sheet({
  isOpen,
  title,
  subject,
  actions,
  opensAtHalfHeight = false,
  shrinkRequest = 0,
  onMinimize,
  contentKey,
  scrollRef,
  onClose,
  onReturnFocus,
  children,
}: ContentProps & Pick<PanelProps, "isOpen">) {
  const isSideways = useMediaQuery(SIDEWAYS_QUERY);
  const [isExpanded, setIsExpanded] = useState(isSideways);
  const isHalfHeight = opensAtHalfHeight && !isExpanded;

  // Back to its first height each time it opens, when it had other content, or when
  // the phone turns. To half height on request
  const [previous, setPrevious] = useState({
    isOpen,
    opensAtHalfHeight,
    isSideways,
    shrinkRequest,
  });
  const isShrinkAsked = previous.shrinkRequest !== shrinkRequest;
  if (
    previous.isOpen !== isOpen ||
    previous.opensAtHalfHeight !== opensAtHalfHeight ||
    previous.isSideways !== isSideways ||
    isShrinkAsked
  ) {
    setPrevious({ isOpen, opensAtHalfHeight, isSideways, shrinkRequest });
    if (isOpen) setIsExpanded(isSideways && !isShrinkAsked);
  }

  const { barProps, offset, isDragging } = useSheetDrag({
    isOpen,
    isHalfHeight,
    canResize: opensAtHalfHeight,
    onResize: (height) => setIsExpanded(height === "full"),
    onClose: onMinimize ?? onClose,
  });

  return (
    // The portal must hold the overlay and content themselves, not a component
    // around them, or Radix removes them before they have slid away
    <Dialog.Portal>
      <Dialog.Overlay
        data-testid="sheet-backdrop"
        className={cn(
          "fixed inset-0 z-50 transition-colors duration-300 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0",
          isHalfHeight ? "bg-black/0" : "bg-black/80"
        )}
      />
      <Dialog.Content
        aria-describedby={undefined}
        {...focusProps(onReturnFocus)}
        style={{
          // Pulled up it grows, and pulled down it moves
          height: `calc(${isHalfHeight ? HALF_HEIGHT : FULL_HEIGHT} + ${Math.max(0, -offset)}px)`,
          maxHeight: `calc(${FULL_HEIGHT})`,
          transform: offset > 0 ? `translateY(${offset}px)` : undefined,
        }}
        className={cn(
          contentClass,
          "fixed inset-x-0 bottom-0 z-50 mx-auto max-w-[640px] rounded-t-xl border-t data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom",
          !isDragging && "transition-[height,transform]"
        )}
      >
        <div
          {...barProps}
          data-testid="sheet-bar"
          className="shrink-0 cursor-grab touch-none border-b border-border pt-2 select-none active:cursor-grabbing"
        >
          <div aria-hidden className="mx-auto h-1 w-10 rounded-full bg-input" />
          <div className="flex items-center py-1 pr-2 pl-4">
            <Title key={title} subject={subject}>
              {title}
            </Title>
            {onMinimize && (
              <PanelBarButton aria-label="Minimize" onClick={onMinimize}>
                <Minus aria-hidden className="size-5" />
              </PanelBarButton>
            )}
            {opensAtHalfHeight && (
              <PanelBarButton
                aria-label={isExpanded ? "Shrink" : "Expand"}
                onClick={() => setIsExpanded(!isExpanded)}
              >
                {isExpanded ? (
                  <ChevronDown aria-hidden className="size-5" />
                ) : (
                  <ChevronUp aria-hidden className="size-5" />
                )}
              </PanelBarButton>
            )}
            {actions}
            <CloseButton />
          </div>
        </div>
        <Body key={contentKey} ref={scrollRef}>
          {children}
        </Body>
      </Dialog.Content>
    </Dialog.Portal>
  );
}

/** Takes the focus when a panel opens, or when another one takes its place */
function Title({ subject, children }: { subject?: string; children: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);

  return (
    <Dialog.Title
      ref={ref}
      tabIndex={-1}
      className="section-title flex-1 outline-none"
    >
      {children}
      {/* The focus stays on a button that changes it, so it's announced */}
      {subject && (
        <span aria-live="polite" className="sr-only">
          {" "}
          {subject}
        </span>
      )}
    </Dialog.Title>
  );
}

function CloseButton() {
  return (
    <Dialog.Close asChild>
      <PanelBarButton aria-label="Close">
        <XIcon aria-hidden className="size-5" />
      </PanelBarButton>
    </Dialog.Close>
  );
}

/** An icon in the title bar. It needs an `aria-label` */
export function PanelBarButton(
  props: Omit<ComponentProps<"button">, "className">
) {
  return (
    <button
      type="button"
      className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-disabled:cursor-default aria-disabled:text-muted-foreground/40"
      {...props}
    />
  );
}

/** The only part of the page that scrolls. It can be focused, to scroll by keyboard */
function Body(props: Pick<ComponentProps<"div">, "ref" | "children">) {
  return (
    <div
      {...props}
      role="group"
      aria-label="Content"
      // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex -- It scrolls, so the keyboard must reach it
      tabIndex={0}
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-8 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset wide:px-6"
    />
  );
}
