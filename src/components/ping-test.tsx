"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  siCounterstrike,
  siLeagueoflegends,
  siPubg,
  siValorant,
} from "simple-icons";
import {
  games,
  pingQuality,
  qualityOf,
  type Game,
  type PingTarget,
} from "@/lib/ping-regions";

type Result =
  | { state: "idle" }
  | { state: "testing"; samples: number[] }
  | { state: "done"; ping: number; jitter: number }
  | { state: "failed" };

const SAMPLES = 5;
const CONCURRENCY = 3;
const TIMEOUT = 4000;

async function measure(url: string) {
  const start = performance.now();
  // CORS mode keeps the connection reused between requests, so only one
  // round trip is measured. Opaque no-cors requests give inflated results.
  const res = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT),
  });
  await res.text();
  return performance.now() - start;
}

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function jitterOf(values: number[]) {
  if (values.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < values.length; i++) {
    total += Math.abs(values[i] - values[i - 1]);
  }
  return total / (values.length - 1);
}

function pingOf(result: Result | undefined) {
  return result?.state === "done" ? result.ping : null;
}

export function PingTest({
  from,
  initialGame,
}: {
  from: string | null;
  initialGame: string;
}) {
  const [game, setGame] = useState<Game>(
    () => games.find((g) => g.id === initialGame) ?? games[0],
  );
  const [results, setResults] = useState<Record<string, Result>>({});
  const [running, setRunning] = useState(false);
  const [sortBy, setSortBy] = useState<"region" | "ping">("region");
  const runId = useRef(0);

  // Bumping the run id makes any test still in progress stop updating
  const cancel = useCallback(() => {
    runId.current += 1;
  }, []);

  const run = useCallback(async (targets: PingTarget[]) => {
    const id = ++runId.current;
    setRunning(true);
    setResults({});

    const update = (targetId: string, result: Result) => {
      if (runId.current === id) {
        setResults((prev) => ({ ...prev, [targetId]: result }));
      }
    };

    const testTarget = async (target: PingTarget) => {
      update(target.id, { state: "testing", samples: [] });

      // The first request includes DNS and TLS setup, so it is not counted.
      // A second quick request picks the fastest endpoint in the city.
      const candidates = await Promise.all(
        target.urls.map(async (candidate) => {
          try {
            await measure(candidate);
            return { url: candidate, time: await measure(candidate) };
          } catch {
            return null;
          }
        }),
      );
      const url =
        candidates
          .filter((c) => c !== null)
          .sort((a, b) => a.time - b.time)[0]?.url ?? null;
      if (!url) {
        update(target.id, { state: "failed" });
        return;
      }

      try {
        const samples: number[] = [];
        for (let i = 0; i < SAMPLES; i++) {
          if (runId.current !== id) return;
          samples.push(await measure(url));
          update(target.id, { state: "testing", samples: [...samples] });
        }
        update(target.id, {
          state: "done",
          ping: Math.round(median(samples)),
          jitter: Math.round(jitterOf(samples)),
        });
      } catch {
        update(target.id, { state: "failed" });
      }
    };

    const queue = [...targets];
    await Promise.all(
      Array.from({ length: CONCURRENCY }, async () => {
        while (queue.length > 0 && runId.current === id) {
          await testTarget(queue.shift()!);
        }
      }),
    );

    if (runId.current === id) setRunning(false);
  }, []);

  useEffect(() => {
    // Start the first test automatically once the page has loaded
    const timer = setTimeout(() => run(game.targets), 300);
    return () => {
      clearTimeout(timer);
      cancel();
    };
  }, [run, cancel, game]);

  const changeGame = (next: Game) => {
    if (next.id === game.id) return;
    const url = new URL(window.location.href);
    if (next.id === "general") url.searchParams.delete("game");
    else url.searchParams.set("game", next.id);
    window.history.replaceState(null, "", url);
    setGame(next);
  };

  const groups = useMemo(
    () => [...new Set(game.targets.map((t) => t.group))],
    [game],
  );

  const done = game.targets.filter((t) => pingOf(results[t.id]) !== null);
  const best = done.reduce<PingTarget | null>(
    (min, t) =>
      !min || pingOf(results[t.id])! < pingOf(results[min.id])! ? t : min,
    null,
  );
  const bestPing = best ? pingOf(results[best.id]) : null;

  const sorted = useMemo(() => {
    const value = (t: PingTarget) => {
      const result = results[t.id];
      if (result?.state === "done") return result.ping;
      if (result?.state === "testing" && result.samples.length)
        return median(result.samples);
      return result?.state === "failed" ? Infinity : 1e9;
    };
    return [...game.targets].sort((a, b) => value(a) - value(b));
  }, [results, game]);

  return (
    <div className="mt-10 space-y-4">
      <div
        role="radiogroup"
        aria-label="Game"
        className="flex gap-1 rounded-xl border border-line bg-surface/60 p-1 sm:inline-flex"
      >
        {games.map((g) => (
          <button
            key={g.id}
            type="button"
            role="radio"
            aria-checked={g.id === game.id}
            onClick={() => changeGame(g)}
            className="flex flex-1 flex-col items-center justify-center gap-1 rounded-lg px-2 py-2 text-xs whitespace-nowrap text-muted transition-colors hover:text-foreground aria-checked:bg-accent aria-checked:font-medium aria-checked:text-background sm:flex-none sm:flex-row sm:gap-2 sm:px-4 sm:text-sm"
          >
            <GameIcon id={g.id} />
            {g.name}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <div className="rounded-xl border border-line bg-surface/60 p-5">
          <p className="font-mono text-xs uppercase tracking-wider text-muted">
            {game.id === "general" ? "Best region" : `Best ${game.name} server`}
          </p>
          {best && bestPing !== null ? (
            <p className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span
                className="text-3xl font-semibold sm:text-4xl"
                style={{ color: qualityOf(bestPing).color }}
              >
                {bestPing} ms
              </span>
              <span className="text-muted">
                {best.name}
                {best.detail && <> · {best.detail}</>}
              </span>
            </p>
          ) : (
            <p className="mt-3 h-9 w-48 animate-pulse rounded-md bg-line/60" />
          )}
          <p className="mt-2 text-xs text-muted">
            {running
              ? `Testing ${done.length} / ${game.targets.length} servers…`
              : `${done.length} servers tested`}
            {from && <> · from {from}</>}
          </p>
        </div>

        <div className="flex items-center gap-3 sm:flex-col sm:items-stretch sm:justify-center">
          <button
            type="button"
            onClick={() => run(game.targets)}
            disabled={running}
            className="inline-flex h-10 flex-1 items-center justify-center rounded-lg border border-line bg-surface/60 px-5 text-sm font-medium transition-colors hover:border-muted/60 disabled:opacity-50 sm:flex-none"
          >
            {running ? "Testing…" : "Run again"}
          </button>
          <div
            role="radiogroup"
            aria-label="Sort by"
            className="inline-flex rounded-lg border border-line bg-surface/60 p-0.5"
          >
            {(["region", "ping"] as const).map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={sortBy === option}
                onClick={() => setSortBy(option)}
                className="flex-1 whitespace-nowrap rounded-md px-3 py-1 text-sm text-muted capitalize transition-colors hover:text-foreground aria-checked:bg-line aria-checked:text-foreground"
              >
                By {option}
              </button>
            ))}
          </div>
        </div>
      </div>

      {sortBy === "region" ? (
        <div className="gap-4 lg:columns-2 [&>*]:mb-4 [&>*]:break-inside-avoid">
          {groups.map((group) => (
            <TargetList
              key={group}
              title={group}
              targets={game.targets.filter((t) => t.group === group)}
              results={results}
            />
          ))}
        </div>
      ) : (
        <TargetList title="Fastest first" targets={sorted} results={results} />
      )}

      <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted">
        {pingQuality.map((q, i) => (
          <span key={q.label} className="flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ background: q.color }} />
            {q.label}
            <span className="font-mono">
              {i === 0
                ? `< ${q.max}`
                : q.max === Infinity
                  ? `${pingQuality[i - 1].max}+`
                  : `${pingQuality[i - 1].max}–${q.max}`}{" "}
              ms
            </span>
          </span>
        ))}
      </div>

      <div className="space-y-2 text-xs leading-5 text-muted">
        <p>{game.note}</p>
        <p>
          Browsers can&apos;t ping game servers directly, so latency is measured
          with small HTTPS requests. Each server gets one warm up request and{" "}
          {SAMPLES} measured requests, and the median is shown. In-game ping is
          usually a few milliseconds lower.
        </p>
      </div>
    </div>
  );
}

const gameIcons: Record<string, string> = {
  cs2: siCounterstrike.path,
  valorant: siValorant.path,
  lol: siLeagueoflegends.path,
  pubg: siPubg.path,
};

function GameIcon({ id }: { id: string }) {
  const path = gameIcons[id];

  if (!path) {
    // Globe for the general view
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        aria-hidden="true"
        className="size-4 shrink-0"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3Z" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className="size-4 shrink-0"
    >
      <path d={path} />
    </svg>
  );
}

function TargetList({
  title,
  targets,
  results,
}: {
  title: string;
  targets: PingTarget[];
  results: Record<string, Result>;
}) {
  return (
    <section className="rounded-xl border border-line bg-surface/60">
      <h2 className="border-b border-line px-4 py-3 font-mono text-xs uppercase tracking-wider text-muted">
        {title}
      </h2>
      <ul className="divide-y divide-line/70">
        {targets.map((target) => (
          <TargetRow
            key={target.id}
            target={target}
            result={results[target.id] ?? { state: "idle" }}
          />
        ))}
      </ul>
    </section>
  );
}

function TargetRow({ target, result }: { target: PingTarget; result: Result }) {
  const live =
    result.state === "done"
      ? result.ping
      : result.state === "testing" && result.samples.length
        ? Math.round(median(result.samples))
        : null;
  const quality = live !== null ? qualityOf(live) : null;
  // Bar is scaled so that 300 ms fills it
  const width = live !== null ? Math.min(100, Math.max(4, (live / 300) * 100)) : 0;

  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-3">
      <div className="min-w-0">
        <p className="truncate text-sm">
          {target.name}{" "}
          <span className="font-mono text-xs text-muted">{target.country}</span>
        </p>
        {target.detail && (
          <p className="font-mono text-xs text-muted">{target.detail}</p>
        )}
      </div>
      <div className="text-right font-mono text-sm">
        {result.state === "failed" ? (
          <span className="text-muted">Failed</span>
        ) : live !== null ? (
          <span style={{ color: quality!.color }}>
            {live} ms
            {result.state === "done" && (
              <span className="ml-2 text-xs text-muted">±{result.jitter}</span>
            )}
          </span>
        ) : (
          <span className="text-muted">{result.state === "testing" ? "…" : "—"}</span>
        )}
      </div>
      <div className="col-span-2 h-1 overflow-hidden rounded-full bg-line/60">
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${
            result.state === "testing" ? "opacity-60" : ""
          }`}
          style={{ width: `${width}%`, background: quality?.color }}
        />
      </div>
    </li>
  );
}
