import { headers } from "next/headers";
import { getCloudflareContext } from "@opennextjs/cloudflare";

type CfProperties = {
  asn?: number;
  asOrganization?: string;
  city?: string;
  region?: string;
  regionCode?: string;
  country?: string;
  continent?: string;
  postalCode?: string;
  latitude?: string;
  longitude?: string;
  timezone?: string;
  colo?: string;
};

export type VisitorInfo = {
  ip: string;
  version: "IPv4" | "IPv6";
  isp: string | null;
  asn: number | null;
  city: string | null;
  region: string | null;
  country: string | null;
  countryCode: string | null;
  postalCode: string | null;
  timezone: string | null;
  latitude: number | null;
  longitude: number | null;
  colo: string | null;
  isLocal: boolean;
};

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

function countryName(code: string | null) {
  if (!code || code === "XX" || code === "T1") return null;
  try {
    return regionNames.of(code) ?? code;
  } catch {
    return code;
  }
}

function toNumber(value: string | undefined) {
  if (value === undefined) return null;
  const n = Number.parseFloat(value);
  return Number.isFinite(n) ? n : null;
}

function isLoopback(ip: string) {
  return ip === "::1" || ip === "127.0.0.1" || ip.startsWith("::ffff:127.");
}

async function getCf(): Promise<CfProperties> {
  try {
    const { cf } = await getCloudflareContext<CfProperties>({ async: true });
    return cf ?? {};
  } catch {
    return {};
  }
}

export async function getVisitorInfo(): Promise<VisitorInfo> {
  const h = await headers();
  const cf = await getCf();

  const ip =
    h.get("cf-connecting-ip") ??
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    h.get("x-real-ip") ??
    "::1";

  const countryCode = cf.country ?? h.get("cf-ipcountry");

  return {
    ip,
    version: ip.includes(":") ? "IPv6" : "IPv4",
    isp: cf.asOrganization ?? null,
    asn: cf.asn ?? null,
    city: cf.city ?? null,
    region: cf.region ?? null,
    country: countryName(countryCode),
    countryCode: countryCode ?? null,
    postalCode: cf.postalCode ?? null,
    timezone: cf.timezone ?? null,
    latitude: toNumber(cf.latitude),
    longitude: toNumber(cf.longitude),
    colo: cf.colo ?? null,
    isLocal: isLoopback(ip),
  };
}
