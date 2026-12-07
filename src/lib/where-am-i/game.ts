import { findRandomImage } from "./mapillary";
import { maps, type LatLng, type MapId } from "./maps";
import { distanceKm, roundScore } from "./scoring";

export const MAX_PLAYERS = 6;

export const PLAYER_COLORS = [
  "#7ee0b5",
  "#f4a261",
  "#60a5fa",
  "#f472b6",
  "#facc15",
  "#a78bfa",
];

export const ROUND_OPTIONS = [3, 5, 10] as const;
/** Seconds per round, 0 means no limit */
export const TIME_OPTIONS = [0, 60, 120, 180, 300] as const;

export type Settings = {
  mapId: MapId;
  rounds: number;
  timeLimit: number;
};

export const defaultSettings: Settings = {
  mapId: "world",
  rounds: 5,
  timeLimit: 120,
};

export type Player = {
  id: string;
  name: string;
  color: string;
  total: number;
  connected: boolean;
};

export type Guess = {
  playerId: string;
  /** null when the player ran out of time */
  position: LatLng | null;
  distanceKm: number | null;
  score: number;
};

export type RoundResult = {
  imageId: string;
  location: LatLng;
  guesses: Guess[];
};

export type Phase = "lobby" | "loading" | "guessing" | "reveal" | "finished";

/** Everything every player sees. The answer of the current round is not part of it. */
export type GameState = {
  phase: Phase;
  hostId: string;
  settings: Settings;
  players: Player[];
  round: {
    index: number;
    imageId: string;
    /** Host clock, ms */
    endsAt: number | null;
  } | null;
  /** Players who already guessed in the current round */
  guessed: string[];
  results: RoundResult[];
  error: string | null;
};

// Messages between the host and the other players
export type ClientMessage =
  | { type: "hello"; name: string }
  | { type: "guess"; lat: number; lng: number };

export type HostMessage =
  | { type: "welcome"; playerId: string }
  | { type: "reject"; reason: "full" | "started" }
  | { type: "state"; state: GameState; hostNow: number };

export function cleanName(value: unknown) {
  const name = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
  return name.slice(0, 20) || "Player";
}

function isLatLng(lat: unknown, lng: unknown) {
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90
  );
}

/** Keeps longitudes from a wrapped map inside -180..180 */
function wrapLng(lng: number) {
  return ((((lng + 180) % 360) + 360) % 360) - 180;
}

/**
 * The game runs in the host's browser. It picks the locations, keeps the
 * guesses and scores, and hands out a fresh state after every change, which
 * the host shows and sends to the other players.
 */
export class HostEngine {
  private state: GameState;
  private answer: LatLng | null = null;
  private guesses = new Map<string, LatLng>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private search: AbortController | null = null;

  constructor(
    host: { id: string; name: string },
    settings: Settings,
    private readonly token: string,
    private readonly onChange: (state: GameState) => void,
  ) {
    this.state = {
      phase: "lobby",
      hostId: host.id,
      settings,
      players: [
        {
          id: host.id,
          name: cleanName(host.name),
          color: PLAYER_COLORS[0],
          total: 0,
          connected: true,
        },
      ],
      round: null,
      guessed: [],
      results: [],
      error: null,
    };
  }

  get snapshot() {
    return this.state;
  }

  private update(patch: Partial<GameState>) {
    this.state = { ...this.state, ...patch };
    this.onChange(this.state);
  }

  addPlayer(id: string, name: string): "ok" | "full" | "started" {
    const known = this.state.players.find((p) => p.id === id);
    if (known) {
      this.update({
        players: this.state.players.map((p) =>
          p.id === id ? { ...p, connected: true } : p,
        ),
      });
      return "ok";
    }
    if (this.state.phase !== "lobby") return "started";

    const present = this.state.players.filter((p) => p.connected);
    if (present.length >= MAX_PLAYERS) return "full";

    const used = new Set(present.map((p) => p.color));
    const color = PLAYER_COLORS.find((c) => !used.has(c)) ?? PLAYER_COLORS[0];
    this.update({
      players: [
        ...present,
        { id, name: cleanName(name), color, total: 0, connected: true },
      ],
    });
    return "ok";
  }

  removePlayer(id: string) {
    const players =
      this.state.phase === "lobby"
        ? this.state.players.filter((p) => p.id !== id)
        : this.state.players.map((p) =>
            p.id === id ? { ...p, connected: false } : p,
          );
    this.update({ players });
    if (this.state.phase === "guessing") this.endIfEveryoneGuessed();
  }

  updateSettings(patch: Partial<Settings>) {
    if (this.state.phase !== "lobby") return;
    this.update({ settings: { ...this.state.settings, ...patch }, error: null });
  }

  /** Starts a new game with the players who are still here */
  start() {
    if (this.state.phase === "loading" || this.state.phase === "guessing") return;
    this.update({
      players: this.state.players
        .filter((p) => p.connected)
        .map((p) => ({ ...p, total: 0 })),
      results: [],
      error: null,
    });
    void this.nextRound();
  }

  async nextRound() {
    const { phase, results, settings } = this.state;
    if (phase === "loading" || phase === "guessing") return;
    if (results.length >= settings.rounds) {
      this.update({ phase: "finished", round: null });
      return;
    }

    const failedPhase: Phase = results.length === 0 ? "lobby" : "reveal";
    this.update({ phase: "loading", round: null, guessed: [], error: null });

    this.search?.abort();
    const search = new AbortController();
    this.search = search;

    let image;
    try {
      image = await findRandomImage(
        maps[settings.mapId],
        this.token,
        search.signal,
      );
    } catch (error) {
      if (search.signal.aborted) return;
      this.update({
        phase: failedPhase,
        error: error instanceof Error ? error.message : "Something went wrong.",
      });
      return;
    }
    if (search.signal.aborted) return;

    this.answer = { lat: image.lat, lng: image.lng };
    this.guesses.clear();
    const limit = settings.timeLimit;
    this.update({
      phase: "guessing",
      round: {
        index: results.length,
        imageId: image.imageId,
        endsAt: limit ? Date.now() + limit * 1000 : null,
      },
      guessed: [],
    });

    if (limit) {
      // A little grace so guesses sent in the last second still arrive
      this.timer = setTimeout(() => this.endRound(), limit * 1000 + 750);
    }
  }

  submitGuess(playerId: string, lat: number, lng: number) {
    if (this.state.phase !== "guessing" || this.guesses.has(playerId)) return;
    if (!this.state.players.some((p) => p.id === playerId && p.connected)) return;
    if (!isLatLng(lat, lng)) return;

    this.guesses.set(playerId, { lat, lng: wrapLng(lng) });
    this.update({ guessed: [...this.state.guessed, playerId] });
    this.endIfEveryoneGuessed();
  }

  private endIfEveryoneGuessed() {
    const waiting = this.state.players.filter(
      (p) => p.connected && !this.guesses.has(p.id),
    );
    if (waiting.length === 0) this.endRound();
  }

  endRound() {
    const { phase, round, settings, players } = this.state;
    if (phase !== "guessing" || !round || !this.answer) return;
    this.clearTimer();

    const answer = this.answer;
    const scaleKm = maps[settings.mapId].scaleKm;
    const guesses: Guess[] = players
      .filter((p) => p.connected || this.guesses.has(p.id))
      .map((p) => {
        const position = this.guesses.get(p.id) ?? null;
        if (!position) return { playerId: p.id, position, distanceKm: null, score: 0 };
        const distance = distanceKm(position, answer);
        return {
          playerId: p.id,
          position,
          distanceKm: distance,
          score: roundScore(distance, scaleKm),
        };
      });

    const earned = new Map(guesses.map((g) => [g.playerId, g.score]));
    this.update({
      phase: "reveal",
      players: players.map((p) => ({ ...p, total: p.total + (earned.get(p.id) ?? 0) })),
      results: [
        ...this.state.results,
        { imageId: round.imageId, location: answer, guesses },
      ],
    });
  }

  /** Back to the lobby so the host can change the settings */
  backToLobby() {
    this.search?.abort();
    this.clearTimer();
    this.update({
      phase: "lobby",
      round: null,
      guessed: [],
      results: [],
      error: null,
      players: this.state.players
        .filter((p) => p.connected)
        .map((p) => ({ ...p, total: 0 })),
    });
  }

  private clearTimer() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  dispose() {
    this.search?.abort();
    this.clearTimer();
  }
}
