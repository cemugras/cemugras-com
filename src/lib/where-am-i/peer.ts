import type { Peer } from "peerjs";

/**
 * Rooms use PeerJS's free public broker only to introduce the browsers to each
 * other. After that, game data flows directly between the players and the host.
 */
const PEER_PREFIX = "cemugras-where-am-i-";
const OPEN_TIMEOUT = 15_000;
const CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

export function randomRoomCode(length = 6) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
}

export function isRoomCode(value: unknown): value is string {
  return typeof value === "string" && /^[a-z0-9]{4,12}$/.test(value);
}

export function peerIdForRoom(code: string) {
  return PEER_PREFIX + code;
}

export function errorType(error: unknown) {
  return typeof error === "object" && error !== null && "type" in error
    ? String((error as { type: unknown }).type)
    : "";
}

/** Connects to the broker, with the given id or a random one */
export async function openPeer(id?: string): Promise<Peer> {
  const { Peer } = await import("peerjs");

  return new Promise((resolve, reject) => {
    const peer = id ? new Peer(id, { debug: 1 }) : new Peer({ debug: 1 });
    const timer = setTimeout(() => {
      peer.destroy();
      reject(new Error("timeout"));
    }, OPEN_TIMEOUT);

    peer.once("open", () => {
      clearTimeout(timer);
      resolve(peer);
    });
    peer.once("error", (error) => {
      clearTimeout(timer);
      peer.destroy();
      reject(error);
    });
  });
}

/** Opens a peer with a fresh room code, retrying if the code is taken */
export async function openRoomPeer(): Promise<{ peer: Peer; code: string }> {
  for (let attempt = 0; ; attempt++) {
    const code = randomRoomCode();
    try {
      return { peer: await openPeer(peerIdForRoom(code)), code };
    } catch (error) {
      if (errorType(error) !== "unavailable-id" || attempt >= 3) throw error;
    }
  }
}
