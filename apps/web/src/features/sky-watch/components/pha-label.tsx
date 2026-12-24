/** Marks a potentially hazardous asteroid by shape and text as well as colour */
export function PhaLabel() {
  return (
    <span className="font-mono text-xs font-semibold tracking-wider whitespace-nowrap text-pha">
      <span aria-hidden>◆</span> PHA
    </span>
  );
}
