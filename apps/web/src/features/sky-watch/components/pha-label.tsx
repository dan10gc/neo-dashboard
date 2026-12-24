/** Marks a potentially hazardous asteroid by shape and text as well as colour */
export function PhaLabel() {
  return (
    <span className="rounded-[3px] border border-pha/50 bg-pha/10 px-2 py-0.5 font-mono text-xs font-semibold tracking-wider whitespace-nowrap text-pha">
      <span aria-hidden>◆</span> PHA
    </span>
  );
}
