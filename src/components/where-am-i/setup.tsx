"use client";

import { useEffect, useRef, type FormEvent } from "react";
import type { Status } from "@/components/where-am-i/where-am-i";
import {
  MAX_PLAYERS,
  ROUND_OPTIONS,
  TIME_OPTIONS,
  cleanName,
  defaultSettings,
  type Settings,
} from "@/lib/where-am-i/game";
import { isMapId, mapIds, maps } from "@/lib/where-am-i/maps";

export type SetupChoice = { name: string; settings: Settings };

const NAME_KEY = "where-am-i:name";

type Props = {
  roomCode: string | null;
  status: Status;
  hasToken: boolean;
  onSolo: (choice: SetupChoice) => void;
  onCreate: (choice: SetupChoice) => void;
  onJoin: (choice: SetupChoice) => void;
  onForgetRoom: () => void;
};

export function formatTimeLimit(seconds: number) {
  if (!seconds) return "No limit";
  return seconds < 60 ? `${seconds} s` : `${seconds / 60} min`;
}

export const fieldClass =
  "h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-foreground outline-none transition-colors focus:border-accent/70 disabled:opacity-60";

export function Setup({
  roomCode,
  status,
  hasToken,
  onSolo,
  onCreate,
  onJoin,
  onForgetRoom,
}: Props) {
  const nameRef = useRef<HTMLInputElement>(null);
  const busy = status.kind === "busy";
  const joining = roomCode !== null;

  useEffect(() => {
    const input = nameRef.current;
    if (!input || input.value) return;
    try {
      input.value = localStorage.getItem(NAME_KEY) ?? "";
    } catch {
      // Storage can be unavailable, for example in private windows
    }
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = cleanName(form.get("name"));
    try {
      localStorage.setItem(NAME_KEY, name);
    } catch {
      // Not critical
    }

    const mapId = form.get("map");
    const choice: SetupChoice = {
      name,
      settings: {
        mapId: isMapId(mapId) ? mapId : defaultSettings.mapId,
        rounds: Number(form.get("rounds")) || defaultSettings.rounds,
        timeLimit: Number(form.get("time")) || 0,
      },
    };

    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const intent = submitter?.getAttribute("value");
    if (joining) onJoin(choice);
    else if (intent === "room") onCreate(choice);
    else onSolo(choice);
  }

  return (
    <form
      onSubmit={submit}
      className="mt-10 max-w-xl rounded-xl border border-line bg-surface/60 p-5 sm:p-6"
    >
      {!hasToken && (
        <p className="mb-5 rounded-lg border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-200">
          Street imagery isn&apos;t configured yet. Set{" "}
          <code className="font-mono text-xs">NEXT_PUBLIC_MAPILLARY_TOKEN</code> to a
          Mapillary client token.
        </p>
      )}

      {joining && (
        <div className="mb-5">
          <p className="font-mono text-xs text-accent">Invitation</p>
          <h2 className="mt-1 text-lg font-medium">
            Join room <span className="font-mono">{roomCode}</span>
          </h2>
          <p className="mt-1 text-sm text-muted">
            Enter your name to join. The host picks the map and starts the game.
          </p>
        </div>
      )}

      <label className="block">
        <span className="mb-1.5 block text-sm text-muted">Your name</span>
        <input
          ref={nameRef}
          name="name"
          required
          maxLength={20}
          autoComplete="nickname"
          placeholder="e.g. Cem"
          disabled={busy}
          className={fieldClass}
        />
      </label>

      {!joining && (
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <label className="block">
            <span className="mb-1.5 block text-sm text-muted">Map</span>
            <select name="map" defaultValue={defaultSettings.mapId} disabled={busy} className={fieldClass}>
              {mapIds.map((id) => (
                <option key={id} value={id}>
                  {maps[id].label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm text-muted">Rounds</span>
            <select name="rounds" defaultValue={defaultSettings.rounds} disabled={busy} className={fieldClass}>
              {ROUND_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm text-muted">Time per round</span>
            <select name="time" defaultValue={defaultSettings.timeLimit} disabled={busy} className={fieldClass}>
              {TIME_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {formatTimeLimit(s)}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        {joining ? (
          <>
            <button type="submit" disabled={busy || !hasToken} className={primaryButton}>
              Join room
            </button>
            <button type="button" onClick={onForgetRoom} disabled={busy} className={secondaryButton}>
              Start my own game instead
            </button>
          </>
        ) : (
          <>
            <button type="submit" value="solo" disabled={busy || !hasToken} className={primaryButton}>
              Play solo
            </button>
            <button type="submit" value="room" disabled={busy || !hasToken} className={secondaryButton}>
              Create a room
            </button>
          </>
        )}
      </div>

      {!joining && (
        <p className="mt-4 text-xs leading-5 text-muted">
          A room lets up to {MAX_PLAYERS} people play together. Your browser hosts the
          game and the others connect to it directly, so keep this tab open while you play.
        </p>
      )}

      {status.kind === "busy" && (
        <p className="mt-4 animate-pulse text-sm text-muted" role="status">
          {status.message}
        </p>
      )}
      {status.kind === "error" && (
        <p className="mt-4 text-sm text-rose-300" role="alert">
          {status.message}
        </p>
      )}
    </form>
  );
}

export const primaryButton =
  "inline-flex h-10 items-center justify-center whitespace-nowrap rounded-lg bg-accent px-4 text-sm font-medium text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";

export const secondaryButton =
  "inline-flex h-10 items-center justify-center whitespace-nowrap rounded-lg border border-line bg-surface/60 px-4 text-sm transition-colors hover:border-muted/60 disabled:cursor-not-allowed disabled:opacity-50";
