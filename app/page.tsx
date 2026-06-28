import Link from "next/link";
import { ArrowRight, FileText, ScrollText, Truck } from "lucide-react";

const cards = [
  {
    href: "/factura",
    title: "Factura Electronica",
    code: 33,
    desc: "Operaciones afectas a IVA entre contribuyentes con derecho a credito fiscal.",
    Icon: FileText,
  },
  {
    href: "/boleta",
    title: "Boleta Electronica",
    code: 39,
    desc: "Ventas y servicios a consumidor final, sin detalle tributario al receptor.",
    Icon: ScrollText,
  },
  {
    href: "/guia",
    title: "Guia de Despacho",
    code: 52,
    desc: "Traslado de bienes con o sin venta asociada, requiere tipo de despacho.",
    Icon: Truck,
  },
];

export default function Home() {
  return (
    <div className="space-y-10">
      <section className="space-y-3">
        <span className="badge">Sistema de facturacion electronica</span>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Emite documentos tributarios al SII en segundos.
        </h1>
        <p className="max-w-2xl text-base text-[var(--color-muted-fg)]">
          Genera facturas, boletas y guias de despacho conectadas a SimpleFactura.
          Validacion de schema, calculo de IVA y descarga de PDF (carta o termico 80mm).
        </p>
      </section>

      <section aria-label="Tipos de documento" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map(({ href, title, code, desc, Icon }) => (
          <Link
            key={href}
            href={href}
            className="card group relative flex flex-col gap-4 p-6 transition hover:border-[var(--color-primary)] hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-bg)]"
          >
            <div className="flex items-center justify-between">
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-[var(--color-muted)] text-[var(--color-primary)] transition group-hover:bg-[var(--color-primary)] group-hover:text-[var(--color-primary-fg)]">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="badge tabular">DTE {code}</span>
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
              <p className="text-sm leading-relaxed text-[var(--color-muted-fg)]">{desc}</p>
            </div>
            <span className="mt-auto inline-flex items-center gap-1 text-sm font-medium text-[var(--color-primary)]">
              Emitir
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden />
            </span>
          </Link>
        ))}
      </section>
    </div>
  );
}
