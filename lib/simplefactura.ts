// Cliente SimpleFactura.
// Auth: POST /api/Authentication/login -> JWT -> Bearer.
// Endpoint factura: POST /invoiceV2/{sucursalNombre}  (JSON, schema PascalCase SII)
// Endpoint boleta:  POST /api/Boleta/emitir           (multipart con UUIDs)
// Endpoint guia:    POST /api/GuiaDespacho/emitir     (multipart con UUIDs)

const BASE = process.env.SF_BASE ?? "https://api.simplefactura.cl";

let cached: { token: string; exp: number } | null = null;

export async function getToken(): Promise<string> {
  if (cached && cached.exp > Date.now()) return cached.token;

  const res = await fetch(`${BASE}/api/Authentication/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      identifiers: { email: process.env.SF_EMAIL },
      password: process.env.SF_PASSWORD,
    }),
    cache: "no-store",
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Login fallido (${res.status}): ${text.slice(0, 200)}`);
  const data = JSON.parse(text) as { token?: string };
  if (!data.token) throw new Error("No se recibio token");

  cached = { token: data.token, exp: Date.now() + 50 * 60 * 1000 };
  console.log(`[SF] Login OK, token cacheado 50 min`);
  return data.token;
}

async function postJson(path: string, body: unknown) {
  const token = await getToken();
  const url = `${BASE}${path}`;
  console.log(`[SF] POST ${url}`);
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const text = await res.text();
  console.log(`[SF] ${res.status} - ${text.slice(0, 600)}`);
  let data: unknown = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { ok: res.ok, status: res.status, data };
}

async function postMultipart(path: string, fields: Record<string, string>) {
  const token = await getToken();
  const url = `${BASE}${path}`;
  console.log(`[SF] POST ${url} (multipart)`);
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: fd,
    cache: "no-store",
  });
  const text = await res.text();
  console.log(`[SF] ${res.status} - ${text.slice(0, 600)}`);
  let data: unknown = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { ok: res.ok, status: res.status, data };
}

// /invoiceV2/{sucursal} acepta los 3 tipos. TipoDTE va en RequestDTE.Documento.Encabezado.IdDoc
export function emitirDTE(requestDTE: unknown) {
  const sucursal = process.env.SF_SUCURSAL_NOMBRE ?? "Casa Matriz";
  return postJson(`/invoiceV2/${encodeURIComponent(sucursal)}`, requestDTE);
}

// Aliases por claridad en el route
export const emitirFactura = emitirDTE;
export const emitirBoleta = emitirDTE;
export const emitirGuia = emitirDTE;

// POST /dte/pdf -> binary PDF
// Body: { credenciales: { rutEmisor, nombreSucursal }, dteReferenciadoExterno: { folio, codigoTipoDte, ambiente } }
export async function obtenerPdf(folio: number, tipoDte: number): Promise<{ ok: boolean; status: number; pdf: Buffer | null; error?: string }> {
  const token = await getToken();
  const ambiente = Number(process.env.SF_AMBIENTE ?? 0); // 0=cert, 1=prod
  const body = {
    credenciales: {
      rutEmisor: process.env.EMISOR_RUT,
      nombreSucursal: process.env.SF_SUCURSAL_NOMBRE ?? "Casa Matriz",
    },
    dteReferenciadoExterno: {
      folio,
      codigoTipoDte: tipoDte,
      ambiente,
    },
  };
  const url = `${BASE}/dte/pdf`;
  console.log(`[SF] POST ${url}  folio=${folio} tipo=${tipoDte}`);
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/pdf, application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text();
    console.log(`[SF] PDF ${res.status} - ${text.slice(0, 400)}`);
    return { ok: false, status: res.status, pdf: null, error: text.slice(0, 500) };
  }
  const buf = Buffer.from(await res.arrayBuffer());
  console.log(`[SF] PDF OK  ${buf.byteLength} bytes`);
  return { ok: true, status: 200, pdf: buf };
}

export const TIPO_DTE = { factura: 33, boleta: 39, guia: 52 } as const;
