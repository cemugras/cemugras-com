import Link from "next/link";
import { site } from "@/lib/site";
import { PromptIcon } from "@/components/icons";

const nav = [
  { href: "/#tools", label: "Tools" },
  { href: "/#about", label: "About" },
  { href: "/#contact", label: "Contact" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line/60 bg-background/70 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 font-mono text-sm font-semibold tracking-tight"
        >
          <PromptIcon className="size-7 shrink-0" />
          <span className="hidden items-center sm:flex">
            {site.name.toLowerCase().replace(" ", "")}
            <span aria-hidden="true" className="cursor-blink ml-0.5 h-4 w-2 bg-accent" />
          </span>
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-md px-3 py-1.5 text-muted transition-colors hover:bg-surface hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
