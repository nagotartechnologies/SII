import { NextRequest, NextResponse } from "next/server";
import { emitirDTE } from "@/lib/simplefactura";
import { buildRequestDTE, type BuildOpts } from "@/lib/dte-builders";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as BuildOpts;
    if (!["factura","boleta","guia"].includes(body.tipo)) {
      return NextResponse.json({ error: "tipo invalido" }, { status: 400 });
    }
    const payload = buildRequestDTE(body);
    const r = await emitirDTE(payload);
    return NextResponse.json({ ok: r.ok, payload, response: r.data }, { status: r.ok ? 200 : 502 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
