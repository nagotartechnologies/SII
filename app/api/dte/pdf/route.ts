import { NextRequest, NextResponse } from "next/server";
import { obtenerPdf, TIPO_DTE } from "@/lib/simplefactura";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const tipo = sp.get("tipo") as keyof typeof TIPO_DTE | null;
  const folio = Number(sp.get("folio"));
  if (!tipo || !TIPO_DTE[tipo] || !folio) {
    return NextResponse.json({ error: "params: tipo (factura|boleta|guia) y folio" }, { status: 400 });
  }
  const r = await obtenerPdf(folio, TIPO_DTE[tipo]);
  if (!r.ok || !r.pdf) {
    return NextResponse.json({ error: "Error obteniendo PDF", detalle: r.error }, { status: r.status || 502 });
  }
  return new NextResponse(r.pdf as unknown as BodyInit, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${tipo}-${folio}.pdf"`,
    },
  });
}
