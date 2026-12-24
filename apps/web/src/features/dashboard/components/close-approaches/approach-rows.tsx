import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { CloseApproach } from "@/lib/transformers/transformers";
import { type UnitSystem, formatAu, formatSize, formatSpeed } from "@/lib/units";

import { formatPassDate, formatPassStatus } from "./format";
import { ObjectChip } from "./object-chip";

interface ApproachesProps {
  approaches: CloseApproach[];
  now: number;
  unitSystem: UnitSystem;
}

/** An object can pass more than once in a week */
const passKey = ({ id, time }: CloseApproach) => `${id}-${time}`;

const Distance = ({ approach }: { approach: CloseApproach }) => {
  const distance = `${approach.lunarDistances.toFixed(1)} LD`;
  if (!approach.isClosestPha) return <div>{distance}</div>;

  return (
    <div className="font-semibold text-pha">
      <span>{distance}</span>
      <span className="sr-only">, the closest PHA this week</span>
    </div>
  );
};

/** The desktop layout */
export const ApproachTable = ({
  approaches,
  now,
  unitSystem,
}: ApproachesProps) => (
  <Table aria-label="Close approaches">
    <TableHeader>
      <TableRow className="hover:bg-transparent">
        <TableHead className="pl-6">Object</TableHead>
        <TableHead>Type</TableHead>
        <TableHead>
          Closest approach{" "}
          <span className="text-[10px] font-medium">UTC</span>
        </TableHead>
        <TableHead className="text-right">Distance</TableHead>
        <TableHead className="text-right">Diameter</TableHead>
        <TableHead className="pr-6 text-right">Speed</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody className="[&_td]:py-0 [&_th]:py-0">
      {approaches.map((approach) => (
        <TableRow key={passKey(approach)} className="h-16">
          <TableHead
            scope="row"
            className="pl-6 text-sm font-medium tracking-normal text-foreground normal-case"
          >
            {approach.name}
          </TableHead>
          <TableCell>
            <ObjectChip isPha={approach.isPha} />
          </TableCell>
          <TableCell>
            <div>{formatPassDate(approach.time)}</div>
            <div className="text-xs text-subtle">
              {formatPassStatus(approach.time, now)}
            </div>
          </TableCell>
          <TableCell className="text-right">
            <Distance approach={approach} />
            <div className="text-xs text-subtle">
              {formatAu(approach.au)}
            </div>
          </TableCell>
          <TableCell className="text-right">
            {formatSize(approach.diameter, unitSystem)}
          </TableCell>
          <TableCell className="pr-6 text-right">
            {formatSpeed(approach.kmPerSecond, unitSystem)}
          </TableCell>
        </TableRow>
      ))}
    </TableBody>
  </Table>
);

/** The mobile layout */
export const ApproachList = ({
  approaches,
  now,
  unitSystem,
}: ApproachesProps) => (
  <ul className="divide-y divide-border">
    {approaches.map((approach) => (
      <li
        key={passKey(approach)}
        className="flex h-26 items-center justify-between gap-3 px-4"
      >
        <div className="min-w-0 space-y-1">
          <div className="truncate font-mono font-medium">{approach.name}</div>
          <div className="font-mono text-xs leading-5 whitespace-nowrap text-muted-foreground">
            {formatPassDate(approach.time)} ·{" "}
            {formatPassStatus(approach.time, now)}
          </div>
          <div className="font-mono text-sm text-subtle">
            {formatSize(approach.diameter, unitSystem)} ·{" "}
            {formatSpeed(approach.kmPerSecond, unitSystem)}
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2 font-mono text-sm">
          <ObjectChip isPha={approach.isPha} />
          <Distance approach={approach} />
        </div>
      </li>
    ))}
  </ul>
);
