import "./globals.css";
import type { Metadata } from "next";
import { Receipt } from "lucide-react";
import NavLink from "@/components/NavLink";

export const metadata: Metadata = {
  title: "SII · Emisor de DTE",
  description: "Emision de DTE (Facturas, Boletas, Guias) con Next.js + SimpleFactura",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const ambiente = process.env.SF_AMBIENTE === "1" ? "produccion" : "certificacion";
  const isProd = ambiente === "produccion";
  return (
    <html lang="es">
      <body className="min-h-dvh">
        <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-[var(--color-primary)] focus:px-3 focus:py-2 focus:text-white">
          Saltar al contenido
        </a>
        <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[var(--color-card)]/85 backdrop-blur supports-[backdrop-filter]:bg-[var(--color-card)]/70">
          <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <NavLink href="/" className="flex items-center gap-2 font-semibold tracking-tight" exact>
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-[var(--color-primary)] text-[var(--color-primary-fg)]">
                <Receipt className="h-4 w-4" aria-hidden />
              </span>
              <span>SII Emisor</span>
            </NavLink>
            <ul className="hidden items-center gap-1 sm:flex">
              <li><NavLink href="/factura">Factura 33</NavLink></li>
              <li><NavLink href="/boleta">Boleta 39</NavLink></li>
              <li><NavLink href="/guia">Guia 52</NavLink></li>
            </ul>
            <span
              className={isProd ? "badge-warning" : "badge-success"}
              title={`Ambiente SII: ${ambiente}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${isProd ? "bg-[var(--color-warning)]" : "bg-[var(--color-success)]"} animate-pulse`} aria-hidden />
              {isProd ? "Produccion" : "Certificacion"}
            </span>
          </nav>
          <ul className="mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-4 pb-2 sm:hidden">
            <li><NavLink href="/factura">Factura 33</NavLink></li>
            <li><NavLink href="/boleta">Boleta 39</NavLink></li>
            <li><NavLink href="/guia">Guia 52</NavLink></li>
          </ul>
        </header>
        <main id="contenido" className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 pb-10 pt-2 text-xs text-[var(--color-muted-fg)] sm:px-6">
          Integrado con SimpleFactura · Emisor {process.env.EMISOR_RUT ?? "—"}
        </footer>
      </body>
    </html>
  );
}
