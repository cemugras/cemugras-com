"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  pingQuality,
  pingRegions,
  pingUrl,
  qualityOf,
  regionGroups,
  type PingRegion,
} from "@/lib/ping-regions";

type Result =
  | { state: "idle" }
  | { state: "testing"; samples: number[] }
  | { state: "done"; ping: number; jitter: number }
  | { state: "failed" };

const SAMPLES = 5;
const CONCURRENCY = 4;
const TIMEOUT = 4000;

async function measure(url: string) {
  const start = performance.now();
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

const idleResults = () =>
  Object.fromEntries(
    pingRegions.map((r) => [r.id, { state: "idle" } as Result]),
  );

export function PingTest({ from }: { from: string | null }) {
  const [results, setResults] = useState<Record<string, Result>>(idleResults);
  const [running, setRunning] = useState(false);
  const [sortBy, setSortBy] = useState<"region" | "ping">("region");
  const runId = useRef(0);

  // Bumping the run id makes any test still in progress stop updating
  const cancel = useCallback(() => {
    runId.current += 1;
  }, []);

  const run = useCallback(async () => {
    const id = ++runId.current;
    setRunning(true);
    setResults(idleResults());

    const update = (regionId: string, result: Result) => {
      if (runId.current === id) {
        setResults((prev) => ({ ...prev, [regionId]: result }));
      }
    };

    const testRegion = async (region: PingRegion) => {
      const url = pingUrl(region.id);
      try {
        update(region.id, { state: "testing", samples: [] });
        // The first request includes DNS and TLS setup, so it is not counted
        await measure(url);
        const samples: number[] = [];
        for (let i = 0; i < SAMPLES; i++) {
          if (runId.current !== id) return;
          samples.push(await measure(url));
          update(region.id, { state: "testing", samples: [...samples] });
        }
        update(region.id, {
          state: "done",
          ping: Math.round(median(samples)),
          jitter: Math.round(jitterOf(samples)),
        });
      } catch {
        update(region.id, { state: "failed" });
      }
    };

    const queue = [...pingRegions];
    await Promise.all(
      Array.from({ length: CONCURRENCY }, async () => {
        while (queue.length > 0 && runId.current === id) {
          await testRegion(queue.shift()!);
        }
      }),
    );

    if (runId.current === id) setRunning(false);
  }, []);

  useEffect(() => {
    // Start the first test automatically once the page has loaded
    const timer = setTimeout(run, 300);
    return () => {
      clearTimeout(timer);
      cancel();
    };
  }, [run, cancel]);

  const done = pingRegions.filter((r) => results[r.id].state === "done");
  const best = done.reduce<PingRegion | null>((min, r) => {
    const ping = (results[r.id] as { ping: number }).ping;
    return !min || ping < (results[min.id] as { ping: number }).ping ? r : min;
  }, null);
  const bestPing = best ? (results[best.id] as { ping: number }).ping : null;

  const sorted = useMemo(() => {
    const value = (r: PingRegion) => {
      const result = results[r.id];
      if (result.state === "done") return result.ping;
      if (result.state === "testing" && result.samples.length)
        return median(result.samples);
      return result.state === "failed" ? Infinity : 1e9;
    };
    return [...pingRegions].sort((a, b) => value(a) - value(b));
  }, [results]);

  return (
    <div className="mt-10 space-y-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <div className="rounded-xl border border-line bg-surface/60 p-5">
          <p className="font-mono text-xs uppercase tracking-wider text-muted">
            Best region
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
                {best.city} · {best.id}
              </span>
            </p>
          ) : (
            <p className="mt-3 h-9 w-48 animate-pulse rounded-md bg-line/60" />
          )}
          <p className="mt-2 text-xs text-muted">
            {running
              ? `Testing ${done.length} / ${pingRegions.length} regions…`
              : `${done.length} regions tested`}
            {from && <> · from {from}</>}
          </p>
        </div>

        <div className="flex items-center gap-3 sm:flex-col sm:items-stretch sm:justify-center">
          <button
            type="button"
            onClick={run}
            disabled={running}
            className="inline-flex h-10 flex-1 items-center justify-center rounded-lg bg-accent px-5 text-sm font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-50 sm:flex-none"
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
          {regionGroups.map((group) => (
            <RegionList
              key={group}
              title={group}
              regions={pingRegions.filter((r) => r.group === group)}
              results={results}
            />
          ))}
        </div>
      ) : (
        <RegionList title="Fastest first" regions={sorted} results={results} />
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

      <p className="text-xs leading-5 text-muted">
        Ping is measured from your browser to Amazon Web Services data centers,
        where many online games run their servers. Each region gets one warm up
        request and {SAMPLES} measured requests, and the median is shown. Browser
        measurements include a little HTTP overhead, so in-game ping is usually
        a few milliseconds lower.
      </p>
    </div>
  );
}

function RegionList({
  title,
  regions,
  results,
}: {
  title: string;
  regions: PingRegion[];
  results: Record<string, Result>;
}) {
  return (
    <section className="rounded-xl border border-line bg-surface/60">
      <h2 className="border-b border-line px-4 py-3 font-mono text-xs uppercase tracking-wider text-muted">
        {title}
      </h2>
      <ul className="divide-y divide-line/70">
        {regions.map((region) => (
          <RegionRow key={region.id} region={region} result={results[region.id]} />
        ))}
      </ul>
    </section>
  );
}

function RegionRow({ region, result }: { region: PingRegion; result: Result }) {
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
          {region.city}{" "}
          <span className="font-mono text-xs text-muted">{region.country}</span>
        </p>
        <p className="font-mono text-xs text-muted">{region.id}</p>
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
