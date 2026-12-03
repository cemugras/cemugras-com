import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getVisitorInfo } from "@/lib/visitor";
import { PingTest } from "@/components/ping-test";

export const metadata: Metadata = {
  title: "Game Server Ping",
  description:
    "Test your ping to CS2, Valorant, League of Legends and PUBG servers, or to game server regions around the world, right from your browser.",
};

export default function GamePingPage({
  searchParams,
}: PageProps<"/tools/game-ping">) {
  return (
    <div className="mx-auto max-w-5xl px-4 pt-10 pb-20 sm:px-6 sm:pt-14">
      <Link
        href="/#tools"
        className="font-mono text-xs text-muted transition-colors hover:text-foreground"
      >
        ← Back to tools
      </Link>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
        Game Server Ping
      </h1>
      <p className="mt-3 max-w-xl text-muted">
        Pick a game to see your latency to its servers, or check the general
        data center regions where most online games are hosted.
      </p>

      <Suspense
        fallback={
          <div className="mt-10 h-32 animate-pulse rounded-xl border border-line bg-surface/60" />
        }
      >
        <WithLocation searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function WithLocation({
  searchParams,
}: Pick<PageProps<"/tools/game-ping">, "searchParams">) {
  const [info, { game }] = await Promise.all([getVisitorInfo(), searchParams]);
  const from = info.isLocal
    ? null
    : [info.city, info.countryCode].filter(Boolean).join(", ") || null;

  return (
    <PingTest
      from={from}
      initialGame={typeof game === "string" ? game : "general"}
    />
  );
}
