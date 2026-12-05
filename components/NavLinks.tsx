"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** Header navigation with the current section highlighted. */
export default function NavLinks({ base, items }: { base: string; items: { href: string; label: string }[] }) {
  const path = usePathname() || `${base}/`;
  const isActive = (href: string) => {
    const full = `${base}${href}`;
    if (href === "/") return path === full || path === base || path.startsWith(`${base}/date/`);
    return path.startsWith(full);
  };
  return (
    <nav className="nav">
      {items.map((it) => (
        <Link key={it.href} href={`${base}${it.href}`} className={isActive(it.href) ? "active" : ""}>
          {it.label}
        </Link>
      ))}
    </nav>
  );
}
