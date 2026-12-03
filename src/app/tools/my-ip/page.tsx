import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getVisitorInfo } from "@/lib/visitor";
import { LocationMap } from "@/components/location-map";
import { CopyButton } from "@/components/copy-button";

export const metadata: Metadata = {
  title: "What is my IP",
  description:
    "See your public IP address, internet service provider and approximate location on a map.",
};

export default function MyIpPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 pt-10 pb-20 sm:px-6 sm:pt-14">
      <Link
        href="/#tools"
        className="font-mono text-xs text-muted transition-colors hover:text-foreground"
      >
        ← Tools
      </Link>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
        What is my IP
      </h1>
      <p className="mt-3 max-w-xl text-muted">
        Your public IP address, provider and approximate location, as seen by
        this site.
      </p>

      <Suspense fallback={<IpSkeleton />}>
        <IpDetails />
      </Suspense>
    </div>
  );
}

async function IpDetails() {
  const info = await getVisitorInfo();

  const place = [info.city, info.region, info.country]
    .filter(Boolean)
    .join(", ");

  const rows: { label: string; value: string | null }[] = [
    { label: "Provider", value: info.isp },
    { label: "ASN", value: info.asn ? `AS${info.asn}` : null },
    { label: "City", value: info.city },
    { label: "Region", value: info.region },
    {
      label: "Country",
      value: info.country
        ? `${info.country}${info.countryCode ? ` (${info.countryCode})` : ""}`
        : null,
    },
    { label: "Postal code", value: info.postalCode },
    { label: "Time zone", value: info.timezone },
    {
      label: "Coordinates",
      value:
        info.latitude !== null && info.longitude !== null
          ? `${info.latitude.toFixed(4)}, ${info.longitude.toFixed(4)}`
          : null,
    },
  ];

  const hasLocation = info.latitude !== null && info.longitude !== null;

  return (
    <div className="mt-10 space-y-4">
      {info.isLocal && (
        <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          Running locally. The address above is a loopback address; your real
          public IP appears once the site is served through Cloudflare.
        </p>
      )}

      <section className="rounded-xl border border-line bg-surface/60 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-xs uppercase tracking-wider text-muted">
              Your {info.version} address
            </p>
            <p className="mt-2 break-all font-mono text-2xl font-semibold text-accent sm:text-4xl">
              {info.ip}
            </p>
          </div>
          <CopyButton value={info.ip} />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <section className="rounded-xl border border-line bg-surface/60 p-5 sm:p-6">
          <dl className="divide-y divide-line/70">
            {rows.map((row) => (
              <div
                key={row.label}
                className="flex items-baseline justify-between gap-4 py-2.5 text-sm first:pt-0 last:pb-0"
              >
                <dt className="shrink-0 text-muted">{row.label}</dt>
                <dd className="text-right font-medium">{row.value ?? "—"}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="overflow-hidden rounded-xl border border-line bg-surface/60">
          {hasLocation ? (
            <LocationMap
              latitude={info.latitude!}
              longitude={info.longitude!}
              label={place || "Approximate location"}
            />
          ) : (
            <div className="grid h-full min-h-72 place-items-center p-6 text-center text-sm text-muted">
              Location is not available for this connection.
            </div>
          )}
        </section>
      </div>

      <p className="text-xs leading-5 text-muted">
        Location is estimated from your IP address and usually points to your
        provider&apos;s nearest hub, not your exact address. Nothing is stored.
        {info.colo && <> Served from Cloudflare {info.colo}.</>}
      </p>
    </div>
  );
}

function IpSkeleton() {
  return (
    <div className="mt-10 space-y-4" aria-busy="true">
      <div className="h-28 animate-pulse rounded-xl border border-line bg-surface/60" />
      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <div className="h-80 animate-pulse rounded-xl border border-line bg-surface/60" />
        <div className="h-80 animate-pulse rounded-xl border border-line bg-surface/60" />
      </div>
    </div>
  );
}
