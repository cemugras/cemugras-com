"use client";

import { useEffect, useRef, useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { GuessMap, ResultMap } from "@/components/where-am-i/maps";
import {
  fieldClass,
  formatTimeLimit,
  primaryButton,
  secondaryButton,
} from "@/components/where-am-i/setup";
import { StreetViewer } from "@/components/where-am-i/street-viewer";
import type { Session } from "@/components/where-am-i/where-am-i";
import {
  MAX_PLAYERS,
  ROUND_OPTIONS,
  TIME_OPTIONS,
  type GameState,
  type Player,
  type Settings,
} from "@/lib/where-am-i/game";
import { isMapId, mapIds, maps, type LatLng } from "@/lib/where-am-i/maps";
import { MAX_SCORE, formatDistance, formatScore } from "@/lib/where-am-i/scoring";

export type HostControls = {
  start: () => void;
  nextRound: () => void;
  endRound: () => void;
  backToLobby: () => void;
  updateSettings: (patch: Partial<Settings>) => void;
};

type Props = {
  session: Session;
  game: GameState;
  token: string;
  clockOffset: number;
  host: HostControls | null;
  onGuess: (position: LatLng) => void;
  onLeave: () => void;
};

export function GameView({ session, game, token, clockOffset, host, onGuess, onLeave }: Props) {
  const me = game.players.find((p) => p.id === session.myId);
  const map = maps[game.settings.mapId];
  const roundNumber = game.round
    ? game.round.index + 1
    : Math.max(game.results.length, 1);

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-muted">
          <span>
            {session.role === "solo" ? "Solo" : session.role === "host" ? "Your room" : "Room"}
          </span>
          <span>{map.label}</span>
          {game.phase !== "lobby" && game.phase !== "finished" && (
            <span className="text-foreground">
              Round {roundNumber} / {game.settings.rounds}
            </span>
          )}
          {game.phase === "guessing" && game.round?.endsAt && (
            <Countdown endsAt={game.round.endsAt} clockOffset={clockOffset} />
          )}
        </div>
        <button type="button" onClick={onLeave} className={`${secondaryButton} h-8 px-3 text-xs`}>
          {session.role === "host" ? "Close room" : "Leave"}
        </button>
      </div>

      {game.phase !== "lobby" && session.role !== "solo" && (
        <Scoreboard game={game} myId={session.myId} />
      )}

      {game.error && (
        <p className="mt-4 rounded-lg border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-200" role="alert">
          {game.error}
        </p>
      )}

      <div className="mt-4">
        {game.phase === "lobby" && <Lobby session={session} game={game} host={host} />}
        {game.phase === "loading" && <Loading />}
        {game.phase === "guessing" && game.round && (
          <div className="grid gap-3 lg:grid-cols-[1fr_22rem]">
            <div className="h-[55vh] overflow-hidden rounded-xl border border-line lg:h-[68vh]">
              <StreetViewer key={game.round.imageId} imageId={game.round.imageId} token={token} />
            </div>
            <GuessPanel
              key={game.round.index}
              center={map.center}
              zoom={map.zoom}
              color={me?.color ?? "#7ee0b5"}
              guessed={game.guessed.includes(session.myId)}
              waiting={
                game.players.filter((p) => p.connected && !game.guessed.includes(p.id)).length
              }
              endsAt={game.round.endsAt}
              clockOffset={clockOffset}
              onGuess={onGuess}
              onEndRound={session.role === "host" ? host?.endRound : undefined}
            />
          </div>
        )}
        {game.phase === "reveal" && (
          <Reveal game={game} myId={session.myId} host={host} />
        )}
        {game.phase === "finished" && (
          <Finished session={session} game={game} host={host} onLeave={onLeave} />
        )}
      </div>
    </div>
  );
}

function useNow(active: boolean) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    const first = setTimeout(() => setNow(Date.now()), 0);
    return () => {
      clearInterval(id);
      clearTimeout(first);
    };
  }, [active]);
  return now;
}

function Countdown({ endsAt, clockOffset }: { endsAt: number; clockOffset: number }) {
  const now = useNow(true);
  if (!now) return null;
  const left = Math.max(0, Math.ceil((endsAt - clockOffset - now) / 1000));
  const minutes = Math.floor(left / 60);
  const seconds = String(left % 60).padStart(2, "0");
  return (
    <span
      className={`rounded-md border px-2 py-0.5 text-sm tabular-nums ${
        left <= 10 ? "border-rose-400/40 text-rose-300" : "border-line text-foreground"
      }`}
      aria-label={`${left} seconds left`}
    >
      {minutes}:{seconds}
    </span>
  );
}

function PlayerDot({ color }: { color: string }) {
  return <span className="size-2.5 shrink-0 rounded-full" style={{ background: color }} />;
}

function Scoreboard({ game, myId }: { game: GameState; myId: string }) {
  const players = [...game.players].sort((a, b) => b.total - a.total);
  return (
    <ul className="mt-3 flex flex-wrap gap-2">
      {players.map((p) => {
        const done = game.phase === "guessing" && game.guessed.includes(p.id);
        return (
          <li
            key={p.id}
            className={`flex items-center gap-2 rounded-full border border-line bg-surface/60 px-3 py-1 text-xs ${
              p.connected ? "" : "opacity-40"
            }`}
          >
            <PlayerDot color={p.color} />
            <span className={p.id === myId ? "font-semibold" : ""}>{p.name}</span>
            <span className="font-mono text-muted">{formatScore(p.total)}</span>
            {done && <span className="text-accent" aria-label="guessed">✓</span>}
          </li>
        );
      })}
    </ul>
  );
}

function Lobby({ session, game, host }: { session: Session; game: GameState; host: HostControls | null }) {
  const isHost = session.role === "host";
  const { settings } = game;

  return (
    <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
      <section className="rounded-xl border border-line bg-surface/60 p-5">
        {session.inviteUrl && (
          <>
            <h2 className="font-medium">Invite friends</h2>
            <p className="mt-1 text-sm text-muted">
              Share this link. Up to {MAX_PLAYERS - 1} friends can join
              {isHost ? ". Keep this tab open, your browser runs the game." : "."}
            </p>
            <div className="mt-3 flex gap-2">
              <input
                readOnly
                value={session.inviteUrl}
                onFocus={(e) => e.currentTarget.select()}
                className={`${fieldClass} font-mono text-xs`}
                aria-label="Invite link"
              />
              <CopyButton value={session.inviteUrl} />
            </div>
          </>
        )}

        <h2 className="mt-6 font-medium">
          Players{" "}
          <span className="font-mono text-xs text-muted">
            {game.players.length} / {MAX_PLAYERS}
          </span>
        </h2>
        <ul className="mt-3 space-y-2">
          {game.players.map((p) => (
            <li key={p.id} className="flex items-center gap-3 text-sm">
              <PlayerDot color={p.color} />
              <span>{p.name}</span>
              {p.id === game.hostId && <Tag>host</Tag>}
              {p.id === session.myId && <Tag>you</Tag>}
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl border border-line bg-surface/60 p-5">
        <h2 className="font-medium">Game settings</h2>
        {isHost && host ? (
          <div className="mt-3 space-y-3">
            <label className="block">
              <span className="mb-1.5 block text-sm text-muted">Map</span>
              <select
                value={settings.mapId}
                onChange={(e) => isMapId(e.target.value) && host.updateSettings({ mapId: e.target.value })}
                className={fieldClass}
              >
                {mapIds.map((id) => (
                  <option key={id} value={id}>
                    {maps[id].label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm text-muted">Rounds</span>
              <select
                value={settings.rounds}
                onChange={(e) => host.updateSettings({ rounds: Number(e.target.value) })}
                className={fieldClass}
              >
                {ROUND_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm text-muted">Time per round</span>
              <select
                value={settings.timeLimit}
                onChange={(e) => host.updateSettings({ timeLimit: Number(e.target.value) })}
                className={fieldClass}
              >
                {TIME_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {formatTimeLimit(s)}
                  </option>
                ))}
              </select>
            </label>
          </div>
        ) : (
          <dl className="mt-3 space-y-2 text-sm">
            <SettingRow label="Map" value={maps[settings.mapId].label} />
            <SettingRow label="Rounds" value={String(settings.rounds)} />
            <SettingRow label="Time per round" value={formatTimeLimit(settings.timeLimit)} />
          </dl>
        )}

        <div className="mt-5">
          {host ? (
            <button type="button" onClick={host.start} className={primaryButton}>
              {session.role === "solo" ? "Try again" : "Start game"}
            </button>
          ) : (
            <p className="animate-pulse text-sm text-muted">Waiting for the host to start…</p>
          )}
        </div>
      </section>
    </div>
  );
}

function Tag({ children }: { children: string }) {
  return (
    <span className="rounded-full border border-line px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted">
      {children}
    </span>
  );
}

function SettingRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function Loading() {
  return (
    <div className="flex h-[55vh] items-center justify-center rounded-xl border border-line bg-surface/60 lg:h-[68vh]">
      <p className="animate-pulse font-mono text-sm text-muted">Finding a place somewhere…</p>
    </div>
  );
}

type GuessPanelProps = {
  center: [number, number];
  zoom: number;
  color: string;
  guessed: boolean;
  waiting: number;
  endsAt: number | null;
  clockOffset: number;
  onGuess: (position: LatLng) => void;
  onEndRound?: () => void;
};

function GuessPanel({
  center,
  zoom,
  color,
  guessed,
  waiting,
  endsAt,
  clockOffset,
  onGuess,
  onEndRound,
}: GuessPanelProps) {
  const [pick, setPick] = useState<LatLng | null>(null);
  const [sent, setSent] = useState(false);
  const locked = guessed || sent;
  const latest = useRef({ pick, locked, onGuess });

  useEffect(() => {
    latest.current = { pick, locked, onGuess };
  }, [pick, locked, onGuess]);

  // When time runs out, a placed pin still counts as the guess
  useEffect(() => {
    if (!endsAt) return;
    const id = setTimeout(
      () => {
        const { pick, locked, onGuess } = latest.current;
        if (pick && !locked) onGuess(pick);
      },
      Math.max(0, endsAt - clockOffset - Date.now() - 300),
    );
    return () => clearTimeout(id);
  }, [endsAt, clockOffset]);

  function submit() {
    if (!pick || locked) return;
    setSent(true);
    onGuess(pick);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="h-[40vh] overflow-hidden rounded-xl border border-line lg:h-auto lg:flex-1">
        <GuessMap
          center={center}
          zoom={zoom}
          color={color}
          pick={pick}
          disabled={locked}
          onPick={setPick}
        />
      </div>
      {locked ? (
        <p className="rounded-lg border border-line bg-surface/60 p-3 text-sm text-muted">
          Guess locked in.{" "}
          {waiting > 0
            ? `Waiting for ${waiting} more player${waiting === 1 ? "" : "s"}…`
            : "Revealing…"}
        </p>
      ) : (
        <button type="button" onClick={submit} disabled={!pick} className={primaryButton}>
          {pick ? "Guess" : "Click the map to place your guess"}
        </button>
      )}
      {onEndRound && locked && waiting > 0 && (
        <button type="button" onClick={onEndRound} className={`${secondaryButton} h-9 text-xs`}>
          End round now
        </button>
      )}
    </div>
  );
}

function Reveal({ game, myId, host }: { game: GameState; myId: string; host: HostControls | null }) {
  const result = game.results[game.results.length - 1];
  if (!result) return null;
  const last = game.results.length >= game.settings.rounds;
  const rows = [...result.guesses].sort((a, b) => b.score - a.score);

  return (
    <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
      <div className="h-[50vh] overflow-hidden rounded-xl border border-line lg:h-[60vh]">
        <ResultMap result={result} players={game.players} />
      </div>
      <section className="flex flex-col rounded-xl border border-line bg-surface/60 p-5">
        <h2 className="font-medium">Round {game.results.length} results</h2>
        <ol className="mt-4 space-y-3">
          {rows.map((guess) => {
            const player = game.players.find((p) => p.id === guess.playerId);
            if (!player) return null;
            return (
              <li key={guess.playerId}>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <PlayerDot color={player.color} />
                    <span className={`truncate ${player.id === myId ? "font-semibold" : ""}`}>
                      {player.name}
                    </span>
                  </span>
                  <span className="font-mono">+{formatScore(guess.score)}</span>
                </div>
                <div className="mt-1 flex items-center gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${(guess.score / MAX_SCORE) * 100}%`, background: player.color }}
                    />
                  </div>
                  <span className="w-20 text-right font-mono text-xs text-muted">
                    {guess.distanceKm === null ? "no guess" : formatDistance(guess.distanceKm)}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>

        <a
          href={`https://www.mapillary.com/app/?pKey=${encodeURIComponent(result.imageId)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 font-mono text-xs text-muted underline-offset-4 hover:text-foreground hover:underline"
        >
          Open this place on Mapillary ↗
        </a>

        <div className="mt-auto pt-5">
          {host ? (
            <button type="button" onClick={host.nextRound} className={primaryButton}>
              {last ? "See final results" : "Next round"}
            </button>
          ) : (
            <p className="animate-pulse text-sm text-muted">Waiting for the host…</p>
          )}
        </div>
      </section>
    </div>
  );
}

function Finished({
  session,
  game,
  host,
  onLeave,
}: {
  session: Session;
  game: GameState;
  host: HostControls | null;
  onLeave: () => void;
}) {
  const standings = [...game.players].sort((a, b) => b.total - a.total);
  const best = game.settings.rounds * MAX_SCORE;
  const scoreFor = (player: Player, round: number) =>
    game.results[round]?.guesses.find((g) => g.playerId === player.id)?.score;

  return (
    <section className="rounded-xl border border-line bg-surface/60 p-5 sm:p-6">
      <h2 className="text-xl font-semibold tracking-tight">
        {session.role === "solo"
          ? `You scored ${formatScore(standings[0]?.total ?? 0)} / ${formatScore(best)}`
          : `${standings[0]?.name ?? "Nobody"} wins!`}
      </h2>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[28rem] text-sm">
          <thead>
            <tr className="text-left font-mono text-xs text-muted">
              <th className="py-2 pr-3 font-normal">#</th>
              <th className="py-2 pr-3 font-normal">Player</th>
              {game.results.map((_, i) => (
                <th key={i} className="py-2 pr-3 text-right font-normal">
                  R{i + 1}
                </th>
              ))}
              <th className="py-2 text-right font-normal">Total</th>
            </tr>
          </thead>
          <tbody>
            {standings.map((p, rank) => (
              <tr key={p.id} className="border-t border-line">
                <td className="py-2 pr-3 font-mono text-muted">{rank + 1}</td>
                <td className="py-2 pr-3">
                  <span className="flex items-center gap-2">
                    <PlayerDot color={p.color} />
                    <span className={p.id === session.myId ? "font-semibold" : ""}>{p.name}</span>
                  </span>
                </td>
                {game.results.map((_, i) => (
                  <td key={i} className="py-2 pr-3 text-right font-mono text-muted">
                    {formatScore(scoreFor(p, i) ?? 0)}
                  </td>
                ))}
                <td className="py-2 text-right font-mono">{formatScore(p.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        {host ? (
          <>
            <button type="button" onClick={host.start} className={primaryButton}>
              Play again
            </button>
            {session.role === "host" ? (
              <button type="button" onClick={host.backToLobby} className={secondaryButton}>
                Change settings
              </button>
            ) : (
              <button type="button" onClick={onLeave} className={secondaryButton}>
                New game
              </button>
            )}
          </>
        ) : (
          <p className="animate-pulse text-sm text-muted">Waiting for the host to start another game…</p>
        )}
      </div>
    </section>
  );
}
