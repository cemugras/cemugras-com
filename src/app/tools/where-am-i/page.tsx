import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { WhereAmI } from "@/components/where-am-i/where-am-i";
import { isRoomCode } from "@/lib/where-am-i/peer";

export const metadata: Metadata = {
  title: "Where Am I?",
  description:
    "Look around a random street and guess where in the world it is. Play solo or with up to 5 friends in a room.",
};

export default function WhereAmIPage({
  searchParams,
}: PageProps<"/tools/where-am-i">) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 pb-20 sm:px-6 sm:pt-14">
      <Link
        href="/#tools"
        className="font-mono text-xs text-muted transition-colors hover:text-foreground"
      >
        ← Back to tools
      </Link>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
        Where Am I?
      </h1>
      <p className="mt-3 max-w-xl text-muted">
        Look around a random street, then place a pin where you think it is.
        The closer you are, the more points you get, up to 5,000 per round.
      </p>

      <Suspense
        fallback={
          <div className="mt-10 h-72 max-w-xl animate-pulse rounded-xl border border-line bg-surface/60" />
        }
      >
        <Game searchParams={searchParams} />
      </Suspense>

      <p className="mt-10 max-w-xl text-xs leading-5 text-muted">
        Street imagery from{" "}
        <a
          href="https://www.mapillary.com"
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-4 hover:text-foreground"
        >
          Mapillary
        </a>{" "}
        contributors. Rooms connect browsers directly with WebRTC, and nothing
        about a game is stored on this site.
      </p>
    </div>
  );
}

async function Game({
  searchParams,
}: Pick<PageProps<"/tools/where-am-i">, "searchParams">) {
  const { room } = await searchParams;
  return <WhereAmI roomCode={isRoomCode(room) ? room : null} />;
}
