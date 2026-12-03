import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getVisitorInfo } from "@/lib/visitor";
import { PingTest } from "@/components/ping-test";

export const metadata: Metadata = {
  title: "Game Server Ping",
  description:
    "Test your ping to game server regions in Europe, the Middle East, America and Asia, right from your browser.",
};

export default function GamePingPage() {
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
        See your latency to the data center regions where most online games
        host their servers, and find the closest one to you.
      </p>

      <Suspense
        fallback={
          <div className="mt-10 h-32 animate-pulse rounded-xl border border-line bg-surface/60" />
        }
      >
        <WithLocation />
      </Suspense>
    </div>
  );
}

async function WithLocation() {
  const info = await getVisitorInfo();
  const from = info.isLocal
    ? null
    : [info.city, info.countryCode].filter(Boolean).join(", ") || null;

  return <PingTest from={from} />;
}
