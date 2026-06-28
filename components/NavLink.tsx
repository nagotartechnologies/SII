"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function NavLink({
  href,
  children,
  className,
  exact = false,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
  exact?: boolean;
}) {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");

  if (className) {
    return (
      <Link href={href} className={className} aria-current={active ? "page" : undefined}>
        {children}
      </Link>
    );
  }

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={[
        "inline-flex h-9 items-center rounded-lg px-3 text-sm font-medium transition",
        active
          ? "bg-[var(--color-muted)] text-[var(--color-fg)]"
          : "text-[var(--color-muted-fg)] hover:bg-[var(--color-muted)] hover:text-[var(--color-fg)]",
      ].join(" ")}
    >
      {children}
    </Link>
  );
}
