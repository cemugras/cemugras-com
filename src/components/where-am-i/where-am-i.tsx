"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DataConnection, Peer } from "peerjs";
import { GameView } from "@/components/where-am-i/game-view";
import { Setup, type SetupChoice } from "@/components/where-am-i/setup";
import {
  HostEngine,
  type ClientMessage,
  type GameState,
  type HostMessage,
} from "@/lib/where-am-i/game";
import type { LatLng } from "@/lib/where-am-i/maps";
import { errorType, openPeer, openRoomPeer, peerIdForRoom } from "@/lib/where-am-i/peer";

const TOKEN = process.env.NEXT_PUBLIC_MAPILLARY_TOKEN ?? "";
const CONNECT_TIMEOUT = 15_000;
const SOLO_ID = "me";

export type Role = "solo" | "host" | "guest";

export type Session = {
  role: Role;
  myId: string;
  inviteUrl: string | null;
};

export type Status =
  | { kind: "idle" }
  | { kind: "busy"; message: string }
  | { kind: "error"; message: string };

function send(conn: DataConnection, message: HostMessage | ClientMessage) {
  if (conn.open) conn.send(message);
}

function roomUrl(code: string) {
  return `${window.location.origin}${window.location.pathname}?room=${code}`;
}

function peerErrorMessage(error: unknown) {
  switch (errorType(error)) {
    case "peer-unavailable":
      return "Room not found. It may have been closed by the host.";
    case "browser-incompatible":
      return "This browser doesn't support peer-to-peer connections.";
    case "network":
    case "server-error":
    case "socket-error":
    case "socket-closed":
      return "Couldn't reach the connection service. Check your connection and try again.";
    default:
      return error instanceof Error && error.message === "timeout"
        ? "Connecting took too long. Your network may be blocking peer-to-peer connections."
        : "Something went wrong while connecting. Please try again.";
  }
}

export function WhereAmI({ roomCode: initialRoom }: { roomCode: string | null }) {
  const [roomCode, setRoomCode] = useState(initialRoom);
  const [session, setSession] = useState<Session | null>(null);
  const [game, setGame] = useState<GameState | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  /** Host clock minus local clock, used for the round timer */
  const [clockOffset, setClockOffset] = useState(0);

  const engineRef = useRef<HostEngine | null>(null);
  const peerRef = useRef<Peer | null>(null);
  const guestsRef = useRef(new Map<string, DataConnection>());
  const hostConnRef = useRef<DataConnection | null>(null);

  const teardown = useCallback(() => {
    engineRef.current?.dispose();
    engineRef.current = null;
    hostConnRef.current = null;
    guestsRef.current.clear();
    const peer = peerRef.current;
    peerRef.current = null;
    peer?.destroy();
  }, []);

  useEffect(() => {
    const onUnload = () => peerRef.current?.destroy();
    window.addEventListener("beforeunload", onUnload);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      teardown();
    };
  }, [teardown]);

  function playSolo(choice: SetupChoice) {
    teardown();
    const engine = new HostEngine(
      { id: SOLO_ID, name: choice.name },
      choice.settings,
      TOKEN,
      setGame,
    );
    engineRef.current = engine;
    setClockOffset(0);
    setSession({ role: "solo", myId: SOLO_ID, inviteUrl: null });
    setGame(engine.snapshot);
    setStatus({ kind: "idle" });
    engine.start();
  }

  async function createRoom(choice: SetupChoice) {
    teardown();
    setStatus({ kind: "busy", message: "Creating your room…" });

    let opened: Awaited<ReturnType<typeof openRoomPeer>>;
    try {
      opened = await openRoomPeer();
    } catch (error) {
      setStatus({ kind: "error", message: peerErrorMessage(error) });
      return;
    }
    const { peer, code } = opened;
    peerRef.current = peer;

    const guests = guestsRef.current;
    const engine = new HostEngine(
      { id: peer.id, name: choice.name },
      choice.settings,
      TOKEN,
      (state) => {
        setGame(state);
        const message: HostMessage = { type: "state", state, hostNow: Date.now() };
        for (const conn of guests.values()) send(conn, message);
      },
    );
    engineRef.current = engine;

    peer.on("connection", (conn) => {
      let accepted = false;

      conn.on("data", (raw: unknown) => {
        const message = raw as ClientMessage | null;
        if (engineRef.current !== engine || !message || typeof message !== "object") return;

        if (message.type === "hello" && !accepted) {
          const result = engine.addPlayer(conn.peer, message.name);
          if (result !== "ok") {
            send(conn, { type: "reject", reason: result });
            setTimeout(() => conn.close(), 1000);
            return;
          }
          accepted = true;
          guests.set(conn.peer, conn);
          send(conn, { type: "welcome", playerId: conn.peer });
          send(conn, { type: "state", state: engine.snapshot, hostNow: Date.now() });
        } else if (message.type === "guess" && accepted) {
          engine.submitGuess(conn.peer, message.lat, message.lng);
        }
      });

      const drop = () => {
        if (!accepted) return;
        accepted = false;
        guests.delete(conn.peer);
        if (engineRef.current === engine) engine.removePlayer(conn.peer);
      };
      conn.on("close", drop);
      conn.on("error", drop);
    });

    // Losing the broker only stops new players from joining; reconnect quietly
    peer.on("disconnected", () => {
      if (peerRef.current === peer && !peer.destroyed) peer.reconnect();
    });
    peer.on("error", (error) => console.warn("Room connection error", error));

    setClockOffset(0);
    setSession({ role: "host", myId: peer.id, inviteUrl: roomUrl(code) });
    setGame(engine.snapshot);
    setStatus({ kind: "idle" });
  }

  async function joinRoom(choice: SetupChoice, code: string) {
    teardown();
    setStatus({ kind: "busy", message: "Connecting to the room…" });

    let peer: Peer;
    try {
      peer = await openPeer();
    } catch (error) {
      setStatus({ kind: "error", message: peerErrorMessage(error) });
      return;
    }
    peerRef.current = peer;

    const conn = peer.connect(peerIdForRoom(code), {
      reliable: true,
      serialization: "json",
    });
    hostConnRef.current = conn;

    const fail = (message: string) => {
      if (hostConnRef.current !== conn) return;
      teardown();
      setSession(null);
      setGame(null);
      setStatus({ kind: "error", message });
    };

    const timer = setTimeout(
      () =>
        fail(
          "Couldn't connect to the room. The host may have left, or a network is blocking peer-to-peer connections.",
        ),
      CONNECT_TIMEOUT,
    );

    // Once in the room, game data no longer needs the broker, so later
    // broker errors are ignored
    let joined = false;
    peer.on("error", (error) => {
      if (joined) return;
      clearTimeout(timer);
      fail(peerErrorMessage(error));
    });

    conn.on("open", () => send(conn, { type: "hello", name: choice.name }));

    conn.on("data", (raw: unknown) => {
      if (hostConnRef.current !== conn) return;
      const message = raw as HostMessage | null;
      if (!message || typeof message !== "object") return;

      switch (message.type) {
        case "welcome":
          joined = true;
          clearTimeout(timer);
          setSession({ role: "guest", myId: message.playerId, inviteUrl: roomUrl(code) });
          setStatus({ kind: "idle" });
          break;
        case "reject":
          clearTimeout(timer);
          fail(
            message.reason === "full"
              ? "This room is full."
              : "This game has already started. Ask the host to send the link again when it's over.",
          );
          break;
        case "state":
          setClockOffset(message.hostNow - Date.now());
          setGame(message.state);
          break;
      }
    });

    conn.on("close", () => {
      clearTimeout(timer);
      fail("The host left, so the room is closed.");
    });
  }

  function leave() {
    teardown();
    setSession(null);
    setGame(null);
    setStatus({ kind: "idle" });
    if (roomCode) {
      setRoomCode(null);
      window.history.replaceState(null, "", window.location.pathname);
    }
  }

  function guess(position: LatLng) {
    if (!session) return;
    if (session.role === "guest") {
      const conn = hostConnRef.current;
      if (conn) send(conn, { type: "guess", lat: position.lat, lng: position.lng });
    } else {
      engineRef.current?.submitGuess(session.myId, position.lat, position.lng);
    }
  }

  if (!session || !game) {
    return (
      <Setup
        roomCode={roomCode}
        status={status}
        hasToken={TOKEN !== ""}
        onSolo={playSolo}
        onCreate={createRoom}
        onJoin={(choice) => roomCode && joinRoom(choice, roomCode)}
        onForgetRoom={leave}
      />
    );
  }

  const isHost = session.role !== "guest";
  return (
    <GameView
      session={session}
      game={game}
      token={TOKEN}
      clockOffset={clockOffset}
      onGuess={guess}
      onLeave={leave}
      host={
        isHost
          ? {
              start: () => engineRef.current?.start(),
              nextRound: () => void engineRef.current?.nextRound(),
              endRound: () => engineRef.current?.endRound(),
              backToLobby: () => engineRef.current?.backToLobby(),
              updateSettings: (patch) => engineRef.current?.updateSettings(patch),
            }
          : null
      }
    />
  );
}
