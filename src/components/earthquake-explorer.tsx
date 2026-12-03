"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { EarthquakeFeed } from "@/lib/earthquakes";
import { magnitudeColor, magnitudeScale } from "@/lib/magnitude";
import { formatDate, timeAgo } from "@/lib/format";
import { EarthquakeMap } from "@/components/earthquake-map";

const periods = [
  { value: 1, label: "24 hours" },
  { value: 7, label: "7 days" },
] as const;

const minMagnitudes = [
  { value: 0, label: "All" },
  { value: 2, label: "2+" },
  { value: 3, label: "3+" },
  { value: 4, label: "4+" },
] as const;

const REFRESH_INTERVAL = 120_000;

export function EarthquakeExplorer({ initial }: { initial: EarthquakeFeed }) {
  const [feed, setFeed] = useState(initial);
  const [days, setDays] = useState<number>(1);
  const [minMagnitude, setMinMagnitude] = useState<number>(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const mapRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const id = setInterval(async () => {
      try {
        const res = await fetch("/api/earthquakes", { cache: "no-store" });
        if (res.ok) setFeed(await res.json());
      } catch {
        // Keep showing the last data
      }
    }, REFRESH_INTERVAL);
    return () => clearInterval(id);
  }, []);

  const events = useMemo(() => {
    const since = Date.parse(feed.updatedAt) - days * 86_400_000;
    return feed.events.filter(
      (e) => e.magnitude >= minMagnitude && Date.parse(e.date) >= since,
    );
  }, [feed, days, minMagnitude]);

  const largest = useMemo(
    () =>
      events.reduce<(typeof events)[number] | null>(
        (max, e) => (!max || e.magnitude > max.magnitude ? e : max),
        null,
      ),
    [events],
  );

  const selectFromMap = useCallback((id: string) => {
    setSelectedId(id);
    const list = listRef.current;
    const item = list?.querySelector<HTMLElement>(`[data-id="${id}"]`);
    if (list && item) {
      list.scrollTo({
        top: item.offsetTop - list.clientHeight / 2 + item.clientHeight / 2,
        behavior: "smooth",
      });
    }
  }, []);

  const selectFromList = (id: string) => {
    setSelectedId(id);
    // On small screens the map sits above the list, bring it into view
    if (window.matchMedia("(max-width: 1023px)").matches) {
      mapRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const latest = events[0];

  return (
    <div className="mt-10 space-y-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Segmented
          label="Period"
          options={periods}
          value={days}
          onChange={setDays}
        />
        <Segmented
          label="Magnitude"
          options={minMagnitudes}
          value={minMagnitude}
          onChange={setMinMagnitude}
        />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Stat label="Earthquakes" value={events.length.toString()} />
        <Stat
          label="Largest"
          value={largest ? `M ${largest.magnitude.toFixed(1)}` : "—"}
          hint={largest?.location}
          color={largest ? magnitudeColor(largest.magnitude) : undefined}
        />
        <Stat
          label="Latest"
          value={
            latest ? (now ? timeAgo(latest.date, now) : formatDate(latest.date)) : "—"
          }
          hint={latest?.location}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <section
          ref={mapRef}
          className="relative h-[26rem] overflow-hidden rounded-xl border border-line bg-surface/60 sm:h-[34rem]">
          <EarthquakeMap
            events={events}
            selectedId={selectedId}
            onSelect={selectFromMap}
          />
          <Legend />
        </section>

        <section className="flex h-[30rem] flex-col overflow-hidden rounded-xl border border-line bg-surface/60 sm:h-[34rem]">
          <div className="flex items-center justify-between border-b border-line px-4 py-3 font-mono text-xs uppercase tracking-wider text-muted">
            <span>Latest first</span>
            <span>Turkey time</span>
          </div>
          {events.length === 0 ? (
            <p className="grid flex-1 place-items-center p-6 text-center text-sm text-muted">
              No earthquakes match these filters.
            </p>
          ) : (
            <ol
              ref={listRef}
              className="relative flex-1 divide-y divide-line/70 overflow-y-auto overscroll-contain"
            >
              {events.map((e) => (
                <li key={e.id} data-id={e.id}>
                  <button
                    type="button"
                    onClick={() => selectFromList(e.id)}
                    aria-current={selectedId === e.id}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-line/30 aria-[current=true]:bg-line/50"
                  >
                    <span
                      className="grid h-9 w-12 shrink-0 place-items-center rounded-md border font-mono text-sm font-semibold"
                      style={{
                        color: magnitudeColor(e.magnitude),
                        borderColor: `${magnitudeColor(e.magnitude)}55`,
                        background: `${magnitudeColor(e.magnitude)}14`,
                      }}
                    >
                      {e.magnitude.toFixed(1)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{e.location}</span>
                      <span className="mt-0.5 block font-mono text-xs text-muted">
                        {formatDate(e.date)}
                        {now && <> · {timeAgo(e.date, now)}</>} ·{" "}
                        {e.depth.toFixed(1)} km
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <p className="text-xs leading-5 text-muted">
        Data from {feed.source === "AFAD" ? "AFAD (Disaster and Emergency Management Authority)" : "Kandilli Observatory"},
        refreshed every few minutes. Last update {formatDate(feed.updatedAt)}.
      </p>
    </div>
  );
}

type SegmentedProps<T extends number> = {
  label: string;
  options: readonly { value: T; label: string }[];
  value: number;
  onChange: (value: T) => void;
};

function Segmented<T extends number>({
  label,
  options,
  value,
  onChange,
}: SegmentedProps<T>) {
  return (
    <div className="flex items-center gap-3">
      <span className="font-mono text-xs uppercase tracking-wider text-muted">
        {label}
      </span>
      <div
        role="radiogroup"
        aria-label={label}
        className="inline-flex rounded-lg border border-line bg-surface/60 p-0.5"
      >
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={value === option.value}
            onClick={() => onChange(option.value)}
            className="rounded-md px-2.5 py-1 text-sm text-muted transition-colors hover:text-foreground aria-checked:bg-line aria-checked:text-foreground"
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  hint,
  color,
}: {
  label: string;
  value: string;
  hint?: string;
  color?: string;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-line bg-surface/60 p-3 sm:p-4">
      <p className="font-mono text-[10px] uppercase tracking-wider text-muted sm:text-xs">
        {label}
      </p>
      <p
        className="mt-1 truncate text-lg font-semibold sm:text-2xl"
        style={color ? { color } : undefined}
      >
        {value}
      </p>
      {hint && (
        <p className="mt-0.5 hidden truncate text-xs text-muted sm:block">
          {hint}
        </p>
      )}
    </div>
  );
}

function Legend() {
  return (
    <div className="pointer-events-none absolute bottom-6 left-2 z-[400] flex flex-col gap-1 rounded-lg border border-line bg-background/80 px-2.5 py-2 font-mono text-[10px] text-muted backdrop-blur">
      {magnitudeScale.map((step) => (
        <span key={step.label} className="flex items-center gap-2">
          <span
            className="size-2 rounded-full"
            style={{ background: step.color }}
          />
          {step.label}
        </span>
      ))}
    </div>
  );
}
