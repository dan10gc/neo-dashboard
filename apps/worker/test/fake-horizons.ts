import passes from "./fixtures/jpl/jpl-cad-2026-12-26.json";
import recorded from "./fixtures/jpl/jpl-horizons-response-2026-YP.json";
import { type RecordedRow, recordedWeek } from "./recorded-paths.ts";

const DAY_MINUTES = 24 * 60;
const RECORDED_FROM = Date.parse("2026-12-26");

const [header, afterHeader] = recorded.result.split("$$SOE\n");
const footer = afterHeader.slice(afterHeader.indexOf("$$EOE"));

const julianDate = (minute: number) =>
  (RECORDED_FROM / 86_400_000 + 2_440_587.5 + minute / DAY_MINUTES).toFixed(9);

function line([minute, ...values]: RecordedRow) {
  const cells = [
    ...values.slice(0, 6).map((value) => value?.toExponential(15)),
    ...values.slice(6).map((value) => value?.toExponential(8) ?? "n.a."),
    // The uncertainty of the velocity, which the Worker doesn't use
    ...values.slice(6).map((value) => (value === null ? "n.a." : "1.0E-06")),
  ].map((cell) => ` ${String(cell).toUpperCase().replace("N.A.", "n.a.").padStart(22)}`);
  return `${julianDate(Number(minute))}, A.D. 2026-Dec-26 00:00:00.0000,${cells.join(",")},`;
}

/** The orbit in JPL's list. The Moon and the Sun aren't in it */
function listedOrbit(command: string) {
  const designation = command.replace(/^DES=|;$/g, "");
  const row = passes.data.find(([des]) => des === designation);
  return row?.[passes.fields.indexOf("orbit_id")];
}

/** A response in the format of the complete one saved for 2026 YP */
export function horizonsResponse(
  command: string,
  {
    name = recordedWeek[command].name,
    rows = recordedWeek[command].rows,
    orbit = listedOrbit(command),
  }: { name?: string; rows?: RecordedRow[]; orbit?: string | null } = {},
) {
  // Horizons mixes debug lines like this one into its output
  const lines = rows.map(
    (row) => `Calling TDBMUT with LBND,LMJD= 0.8E+09  0.6E+05\n${line(row)}\n`,
  );
  const source = orbit ? `JPL#${orbit}` : "DE441";
  const target = header.replace("(2026 YP)", name).replace("JPL#3", source);
  return Response.json({
    signature: recorded.signature,
    result: `${target}$$SOE\n${lines.join("")}${footer}`,
  });
}

/** Horizons answers an unknown name with status 200 and no error field */
export const noMatches = () =>
  Response.json({
    signature: recorded.signature,
    result: "\n No matches found.\n",
  });

/**
 * Answers with the recorded week, moved to start on the requested day. The
 * points are hourly, whichever step is requested, so check `STEP_SIZE` on the
 * request.
 */
export function answerHorizons(url: URL) {
  const param = (name: string) =>
    (url.searchParams.get(name) ?? "").replace(/^'|'$/g, "");
  const minute = (name: string) =>
    (Date.parse(`${param(name).replace(" ", "T")}Z`) - RECORDED_FROM) / 60_000;

  const target = recordedWeek[param("COMMAND")];
  if (!target) return noMatches();
  const from = minute("START_TIME");
  const to = minute("STOP_TIME");
  return horizonsResponse(param("COMMAND"), {
    rows: target.rows
      .filter(([at]) => Number(at) <= to - from)
      .map(([at, ...values]) => [Number(at) + from, ...values]),
  });
}
