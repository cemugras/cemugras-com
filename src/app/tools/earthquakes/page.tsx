import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getEarthquakes, isSource, type Source } from "@/lib/earthquakes";
import { EarthquakeExplorer } from "@/components/earthquake-explorer";

export const metadata: Metadata = {
  title: "Earthquakes",
  description:
    "Latest earthquakes in Turkey and nearby on a live map and list, with data from AFAD and Kandilli Observatory.",
};

export default function EarthquakesPage({
  searchParams,
}: PageProps<"/tools/earthquakes">) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 pb-20 sm:px-6 sm:pt-14">
      <Link
        href="/#tools"
        className="font-mono text-xs text-muted transition-colors hover:text-foreground"
      >
        ← Back to tools
      </Link>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
        Earthquakes
      </h1>
      <p className="mt-3 max-w-xl text-muted">
        Latest earthquakes in Turkey and nearby regions. Tap a row or a circle
        to see the details.
      </p>

      <Suspense fallback={<Skeleton />}>
        <Feed searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Feed({
  searchParams,
}: Pick<PageProps<"/tools/earthquakes">, "searchParams">) {
  const { source } = await searchParams;
  const requested: Source = isSource(source) ? source : "afad";
  const fallback: Source = requested === "afad" ? "kandilli" : "afad";

  const feed =
    (await getEarthquakes(requested)) ?? (await getEarthquakes(fallback));

  if (!feed) {
    return (
      <div className="mt-10 rounded-xl border border-line bg-surface/60 p-6 text-sm text-muted">
        Earthquake data is not available right now. Please try again in a few
        minutes.
      </div>
    );
  }

  return <EarthquakeExplorer initial={feed} />;
}

function Skeleton() {
  return (
    <div className="mt-10 space-y-4" aria-busy="true">
      <div className="h-9 w-80 max-w-full animate-pulse rounded-lg bg-surface/60" />
      <div className="grid grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-20 animate-pulse rounded-xl border border-line bg-surface/60"
          />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="h-[26rem] animate-pulse rounded-xl border border-line bg-surface/60 sm:h-[34rem]" />
        <div className="h-[30rem] animate-pulse rounded-xl border border-line bg-surface/60 sm:h-[34rem]" />
      </div>
    </div>
  );
}
