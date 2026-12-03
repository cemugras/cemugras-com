"use client";

import { useEffect, useState } from "react";
import { CopyButton } from "@/components/copy-button";

type Family = "IPv4" | "IPv6";

type Lookup =
  | { state: "loading" }
  | { state: "found"; ip: string }
  | { state: "unavailable" };

const endpoints: Record<Family, string> = {
  IPv4: "https://ipv4.icanhazip.com",
  IPv6: "https://ipv6.icanhazip.com",
};

const ipv4Pattern = /^(\d{1,3}\.){3}\d{1,3}$/;

function familyOf(ip: string): Family {
  return ip.includes(":") ? "IPv6" : "IPv4";
}

function isValid(family: Family, ip: string) {
  return family === "IPv4" ? ipv4Pattern.test(ip) : /^[0-9a-f:.]+$/i.test(ip) && ip.includes(":");
}

async function lookup(family: Family): Promise<Lookup> {
  try {
    const res = await fetch(endpoints[family], {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return { state: "unavailable" };
    const ip = (await res.text()).trim();
    return isValid(family, ip) ? { state: "found", ip } : { state: "unavailable" };
  } catch {
    return { state: "unavailable" };
  }
}

type Props = {
  connectionIp: string;
  isLocal: boolean;
};

export function IpAddresses({ connectionIp, isLocal }: Props) {
  const connectionFamily = familyOf(connectionIp);

  const [results, setResults] = useState<Record<Family, Lookup>>(() => ({
    IPv4:
      !isLocal && connectionFamily === "IPv4"
        ? { state: "found", ip: connectionIp }
        : { state: "loading" },
    IPv6:
      !isLocal && connectionFamily === "IPv6"
        ? { state: "found", ip: connectionIp }
        : { state: "loading" },
  }));

  useEffect(() => {
    let active = true;
    (["IPv4", "IPv6"] as const).forEach((family) => {
      if (!isLocal && family === connectionFamily) return;
      lookup(family).then((result) => {
        if (active) setResults((prev) => ({ ...prev, [family]: result }));
      });
    });
    return () => {
      active = false;
    };
  }, [connectionFamily, isLocal]);

  return (
    <section className="divide-y divide-line/70 rounded-xl border border-line bg-surface/60">
      {(["IPv4", "IPv6"] as const).map((family) => {
        const result = results[family];
        const isConnection =
          !isLocal && result.state === "found" && result.ip === connectionIp;

        return (
          <div
            key={family}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 p-5 sm:p-6"
          >
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 font-mono text-xs uppercase tracking-wider text-muted">
                Your {family} address
                {isConnection && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-2 py-0.5 text-[10px] normal-case tracking-normal text-accent">
                    <span className="size-1.5 rounded-full bg-accent" />
                    Used to reach this site
                  </span>
                )}
              </p>
              {result.state === "loading" && (
                <p className="mt-3 h-8 w-56 max-w-full animate-pulse rounded-md bg-line/60 sm:h-10" />
              )}
              {result.state === "found" && (
                <p
                  className={`mt-2 break-all font-mono text-xl font-semibold sm:text-3xl ${
                    isConnection || isLocal ? "text-accent" : "text-foreground"
                  }`}
                >
                  {result.ip}
                </p>
              )}
              {result.state === "unavailable" && (
                <p className="mt-2 text-sm text-muted">
                  Not available. Your connection doesn&apos;t seem to support{" "}
                  {family}.
                </p>
              )}
            </div>
            {result.state === "found" && <CopyButton value={result.ip} />}
          </div>
        );
      })}
    </section>
  );
}
