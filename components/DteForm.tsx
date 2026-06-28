"use client";

import { useEffect, useMemo, useState } from "react";
import type { BuildOpts, Item } from "@/lib/dte-builders";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  Plus,
  Send,
  Trash2,
} from "lucide-react";

type Tipo = BuildOpts["tipo"];

const TIPO_META: Record<Tipo, { code: number; subtitulo: string }> = {
  factura: { code: 33, subtitulo: "Documento afecto a IVA con detalle al receptor." },
  boleta: { code: 39, subtitulo: "Venta a consumidor final. RUT generico permitido." },
  guia: { code: 52, subtitulo: "Traslado de bienes. Requiere tipo de traslado." },
};

const fmt = (n: number) =>
  new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 }).format(n);

export default function DteForm({ tipo, titulo }: { tipo: Tipo; titulo: string }) {
  const [folio, setFolio] = useState(0);
  const [fecha, setFecha] = useState("");
  useEffect(() => { setFecha(new Date().toISOString().slice(0, 10)); }, []);
  const [rut, setRut] = useState(tipo === "boleta" ? "66666666-6" : "77777777-7");
  const [razon, setRazon] = useState(tipo === "boleta" ? "Consumidor Final" : "Cliente Demo SpA");
  const [giro, setGiro] = useState("Particular");
  const [direccion, setDireccion] = useState("Calle 1 123");
  const [comuna, setComuna] = useState("Santiago");
  const [tipoTraslado, setTipoTraslado] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [items, setItems] = useState<Item[]>([{ nombre: "Producto demo", cantidad: 1, precio: 10000 }]);
  const [loading, setLoading] = useState(false);
  const [resp, setResp] = useState<RespShape | null>(null);

  const updateItem = (i: number, p: Partial<Item>) =>
    setItems((arr) => arr.map((it, idx) => (idx === i ? { ...it, ...p } : it)));

  async function emitir() {
    setLoading(true); setResp(null);
    const body: BuildOpts = {
      tipo, fechaEmision: fecha,
      ...(folio > 0 ? { folio } : {}),
      receptor: { rut, razonSocial: razon, giro, direccion, comuna },
      items,
      ...(tipo === "guia" ? { tipoTraslado } : {}),
    };
    try {
      const r = await fetch("/api/dte", { method: "POST", body: JSON.stringify(body) });
      const data = (await r.json()) as RespShape;
      setResp(data);
    } catch (e) {
      setResp({ ok: false, error: (e as Error).message });
    } finally {
      setLoading(false);
    }
  }

  const { neto, exento, iva, total } = useMemo(() => {
    const neto = items.reduce((s, i) => s + (i.exento ? 0 : i.cantidad * i.precio), 0);
    const exento = items.reduce((s, i) => s + (i.exento ? i.cantidad * i.precio : 0), 0);
    const iva = Math.round(neto * 0.19);
    return { neto, exento, iva, total: neto + exento + iva };
  }, [items]);

  const meta = TIPO_META[tipo];
  const folioEmitido = resp?.response?.data?.folio ?? resp?.response?.data?.folioSii;
  const errorMsg = !resp?.ok ? extractError(resp) : null;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <span className="badge tabular">DTE {meta.code}</span>
          <h1 className="text-3xl font-bold tracking-tight">{titulo}</h1>
          <p className="max-w-xl text-sm text-[var(--color-muted-fg)]">{meta.subtitulo}</p>
        </div>
      </header>

      {/* Receptor */}
      <section className="card p-6 space-y-5" aria-labelledby="sec-receptor">
        <div className="flex items-center justify-between">
          <h2 id="sec-receptor" className="text-base font-semibold">Datos del receptor</h2>
          <span className="text-xs text-[var(--color-muted-fg)]">Folio 0 = asignacion automatica</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Folio" hint="0 = SF asigna del CAF">
            <input type="number" className="input tabular" value={folio} min={0} onChange={(e) => setFolio(Number(e.target.value))} />
          </Field>
          <Field label="Fecha emision">
            <input type="date" className="input" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </Field>
          <Field label="RUT receptor" hint={tipo === "boleta" ? "66666666-6 para consumidor final" : undefined}>
            <input className="input" value={rut} onChange={(e) => setRut(e.target.value)} inputMode="text" autoComplete="off" />
          </Field>
          <Field label="Razon social"><input className="input" value={razon} onChange={(e) => setRazon(e.target.value)} /></Field>
          <Field label="Giro"><input className="input" value={giro} onChange={(e) => setGiro(e.target.value)} /></Field>
          <Field label="Direccion"><input className="input" value={direccion} onChange={(e) => setDireccion(e.target.value)} /></Field>
          <Field label="Comuna"><input className="input" value={comuna} onChange={(e) => setComuna(e.target.value)} /></Field>
          {tipo === "guia" && (
            <Field label="Tipo de traslado" className="sm:col-span-2">
              <select className="input" value={tipoTraslado} onChange={(e) => setTipoTraslado(Number(e.target.value) as 1|2|3|4|5)}>
                <option value={1}>1 — Operacion constituye venta</option>
                <option value={2}>2 — Ventas por efectuar</option>
                <option value={3}>3 — Consignaciones</option>
                <option value={4}>4 — Entrega gratuita</option>
                <option value={5}>5 — Traslado interno</option>
              </select>
            </Field>
          )}
        </div>
      </section>

      {/* Detalle */}
      <section className="card p-6 space-y-4" aria-labelledby="sec-detalle">
        <div className="flex items-center justify-between">
          <h2 id="sec-detalle" className="text-base font-semibold">Detalle</h2>
          <button
            type="button"
            className="btn-outline h-9 px-3 text-xs"
            onClick={() => setItems((a) => [...a, { nombre: "", cantidad: 1, precio: 0 }])}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden />
            Agregar item
          </button>
        </div>

        {/* Desktop table */}
        <div className="hidden overflow-hidden rounded-lg border border-[var(--color-border)] sm:block">
          <table className="w-full text-sm">
            <thead className="bg-[var(--color-muted)] text-left text-xs uppercase tracking-wide text-[var(--color-muted-fg)]">
              <tr>
                <th className="px-3 py-2 font-medium">Nombre</th>
                <th className="w-24 px-3 py-2 font-medium">Cant.</th>
                <th className="w-32 px-3 py-2 font-medium">Precio</th>
                <th className="w-20 px-3 py-2 text-center font-medium">Exento</th>
                <th className="w-36 px-3 py-2 text-right font-medium">Subtotal</th>
                <th className="w-12 px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {items.map((it, i) => (
                <tr key={i} className="border-t border-[var(--color-border)]">
                  <td className="p-2"><input className="input" value={it.nombre} onChange={(e) => updateItem(i, { nombre: e.target.value })} placeholder="Descripcion" /></td>
                  <td className="p-2"><input type="number" min={1} className="input tabular text-right" value={it.cantidad} onChange={(e) => updateItem(i, { cantidad: Number(e.target.value) })} /></td>
                  <td className="p-2"><input type="number" min={0} className="input tabular text-right" value={it.precio} onChange={(e) => updateItem(i, { precio: Number(e.target.value) })} /></td>
                  <td className="p-2 text-center">
                    <input type="checkbox" className="h-4 w-4 cursor-pointer accent-[var(--color-primary)]" checked={!!it.exento} onChange={(e) => updateItem(i, { exento: e.target.checked })} aria-label="Item exento de IVA" />
                  </td>
                  <td className="px-3 py-2 text-right tabular font-medium">{fmt(it.cantidad * it.precio)}</td>
                  <td className="p-2 text-center">
                    <button
                      type="button"
                      onClick={() => setItems((a) => a.filter((_, idx) => idx !== i))}
                      disabled={items.length === 1}
                      className="grid h-8 w-8 place-items-center rounded-md text-[var(--color-muted-fg)] transition hover:bg-[var(--color-danger-bg)] hover:text-[var(--color-danger)] disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[var(--color-muted-fg)]"
                      aria-label={`Eliminar item ${i + 1}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile cards */}
        <div className="space-y-3 sm:hidden">
          {items.map((it, i) => (
            <div key={i} className="rounded-lg border border-[var(--color-border)] p-3 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted-fg)]">Item {i + 1}</span>
                <button
                  type="button"
                  onClick={() => setItems((a) => a.filter((_, idx) => idx !== i))}
                  disabled={items.length === 1}
                  className="grid h-8 w-8 place-items-center rounded-md text-[var(--color-muted-fg)] hover:text-[var(--color-danger)] disabled:opacity-30"
                  aria-label={`Eliminar item ${i + 1}`}
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </div>
              <Field label="Nombre"><input className="input" value={it.nombre} onChange={(e) => updateItem(i, { nombre: e.target.value })} /></Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Cantidad"><input type="number" className="input tabular" value={it.cantidad} onChange={(e) => updateItem(i, { cantidad: Number(e.target.value) })} /></Field>
                <Field label="Precio"><input type="number" className="input tabular" value={it.precio} onChange={(e) => updateItem(i, { precio: Number(e.target.value) })} /></Field>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 cursor-pointer accent-[var(--color-primary)]" checked={!!it.exento} onChange={(e) => updateItem(i, { exento: e.target.checked })} />
                Exento de IVA
              </label>
              <div className="flex items-center justify-between border-t border-[var(--color-border)] pt-2 text-sm">
                <span className="text-[var(--color-muted-fg)]">Subtotal</span>
                <span className="tabular font-semibold">{fmt(it.cantidad * it.precio)}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Totales */}
        <div className="rounded-lg bg-[var(--color-muted)] p-4">
          <dl className="grid gap-2 text-sm sm:grid-cols-4">
            <Total label="Neto" value={neto} />
            <Total label="Exento" value={exento} dim={exento === 0} />
            <Total label={`IVA (19%)`} value={iva} />
            <Total label="Total" value={total} highlight />
          </dl>
        </div>
      </section>

      {/* Submit */}
      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-end">
        <p className="text-xs text-[var(--color-muted-fg)] sm:mr-auto">
          Al emitir, el documento se enviara al SII via SimpleFactura.
        </p>
        <button onClick={emitir} disabled={loading || total <= 0} className="btn-primary min-w-48">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
          {loading ? "Enviando al SII..." : "Emitir y enviar al SII"}
        </button>
      </div>

      {/* Resultado */}
      {resp && (
        <section
          aria-live="polite"
          className={`card overflow-hidden ${resp.ok ? "border-[var(--color-success)]/40" : "border-[var(--color-danger)]/40"}`}
        >
          <div className={`flex items-start gap-3 p-5 ${resp.ok ? "bg-[var(--color-success-bg)]" : "bg-[var(--color-danger-bg)]"}`}>
            {resp.ok ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-success)]" aria-hidden />
            ) : (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-danger)]" aria-hidden />
            )}
            <div className="flex-1 space-y-1">
              <p className={`font-semibold ${resp.ok ? "text-[var(--color-success)]" : "text-[var(--color-danger)]"}`}>
                {resp.ok ? `Emitido correctamente · folio ${folioEmitido ?? "—"}` : "No se pudo emitir"}
              </p>
              {!resp.ok && errorMsg && (
                <p className="text-sm text-[var(--color-fg)]/80">{errorMsg}</p>
              )}
              {resp.ok && (
                <p className="text-sm text-[var(--color-fg)]/80">
                  El DTE quedo registrado en el SII. Descarga el PDF para entregarlo al receptor.
                </p>
              )}
            </div>
          </div>

          {resp.ok && folioEmitido && (
            <div className="flex flex-wrap gap-2 border-t border-[var(--color-border)] p-4">
              <a
                href={`/api/dte/pdf?tipo=${tipo}&folio=${folioEmitido}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-accent"
              >
                <Download className="h-4 w-4" aria-hidden />
                Descargar PDF carta
              </a>
              <a
                href={`/api/dte/pdf?tipo=${tipo}&folio=${folioEmitido}&papel=80`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline"
              >
                <FileText className="h-4 w-4" aria-hidden />
                PDF termico 80mm
              </a>
            </div>
          )}

          <details className="border-t border-[var(--color-border)]">
            <summary className="cursor-pointer select-none px-5 py-3 text-xs font-medium text-[var(--color-muted-fg)] hover:text-[var(--color-fg)]">
              Ver respuesta completa (debug)
            </summary>
            <pre className="overflow-auto bg-[#0F172A] p-4 text-xs leading-relaxed text-zinc-100 max-h-[60vh]">
{JSON.stringify(resp, null, 2)}
            </pre>
          </details>
        </section>
      )}
    </div>
  );
}

function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-[var(--color-muted-fg)]">{hint}</span>}
    </label>
  );
}

function Total({ label, value, dim, highlight }: { label: string; value: number; dim?: boolean; highlight?: boolean }) {
  return (
    <div className={`flex flex-col gap-0.5 ${dim ? "opacity-50" : ""}`}>
      <dt className="text-xs uppercase tracking-wide text-[var(--color-muted-fg)]">{label}</dt>
      <dd className={`tabular ${highlight ? "text-lg font-bold text-[var(--color-fg)]" : "text-sm font-semibold text-[var(--color-fg)]"}`}>
        {fmt(value)}
      </dd>
    </div>
  );
}

type RespShape = {
  ok?: boolean;
  error?: string;
  response?: {
    data?: { folio?: number; folioSii?: number };
    message?: string;
    errors?: string[];
  };
};

function extractError(r: RespShape | null): string | null {
  if (!r) return null;
  if (r.error) return r.error;
  const errs = r.response?.errors;
  if (Array.isArray(errs) && errs.length > 0) return errs.join(" · ");
  return r.response?.message ?? null;
}
