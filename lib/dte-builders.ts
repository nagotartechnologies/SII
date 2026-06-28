// Builders del payload SimpleFactura.
// Schema PascalCase del SII. Dos schemas distintos segun tipo:
//   - DTE_v10.xsd "Documento": Factura 33, NC 61, ND 56, Guia 52 -> RznSoc/GiroEmis/GiroRecep
//   - BoletaElectronica "DocumentoBoleta": Boleta 39 -> RznSocEmisor/GiroEmisor, sin GiroRecep,
//     IdDoc admite IndMntNeto/PeriodoDesde/MedioPago en vez de FmaPago
// La diferencia entre Factura y Guia es solo el IdDoc: Guia usa IndTraslado/TipoDespacho.

import { TIPO_DTE } from "./simplefactura";

export type Item = { nombre: string; cantidad: number; precio: number; exento?: boolean };

export type ReceptorInput = {
  rut: string;
  razonSocial: string;
  giro?: string;
  direccion?: string;
  comuna?: string;
  ciudad?: string;
  correoElectronico?: string;
};

export type BuildOpts = {
  tipo: "factura" | "boleta" | "guia";
  folio?: number;
  fechaEmision: string;
  receptor: ReceptorInput;
  items: Item[];
  tipoTraslado?: number;
  tipoDespacho?: number;
  observaciones?: string;
  tipoPago?: string;
};

function emisorFactura() {
  return {
    RUTEmisor: process.env.EMISOR_RUT,
    RznSoc: process.env.EMISOR_RAZON_SOCIAL,
    GiroEmis: process.env.EMISOR_GIRO,
    Telefono: ["999999999"],
    CorreoEmisor: process.env.SF_EMAIL,
    Acteco: [Number(process.env.EMISOR_ACTECO ?? 620200)],
    DirOrigen: process.env.EMISOR_DIRECCION,
    CmnaOrigen: process.env.EMISOR_COMUNA,
    CiudadOrigen: process.env.EMISOR_CIUDAD,
  };
}

function emisorBoleta() {
  return {
    RUTEmisor: process.env.EMISOR_RUT,
    RznSocEmisor: process.env.EMISOR_RAZON_SOCIAL,
    GiroEmisor: (process.env.EMISOR_GIRO ?? "").slice(0, 80),
    // Sin Acteco/Telefono/CorreoEmisor: el XSD de boleta no los permite aqui
    DirOrigen: process.env.EMISOR_DIRECCION,
    CmnaOrigen: process.env.EMISOR_COMUNA,
    CiudadOrigen: process.env.EMISOR_CIUDAD,
  };
}

function receptorFactura(r: ReceptorInput) {
  return {
    RUTRecep: r.rut,
    RznSocRecep: r.razonSocial,
    GiroRecep: r.giro ?? "Particular",
    CorreoRecep: r.correoElectronico,
    DirRecep: r.direccion ?? "",
    CmnaRecep: r.comuna ?? "",
    CiudadRecep: r.ciudad ?? "",
  };
}

function receptorBoleta(r: ReceptorInput) {
  return {
    RUTRecep: r.rut,
    RznSocRecep: r.razonSocial,
    CorreoRecep: r.correoElectronico,
    DirRecep: r.direccion ?? "",
    CmnaRecep: r.comuna ?? "",
    CiudadRecep: r.ciudad ?? "",
  };
}

function detalle(items: Item[]) {
  return items.map((it, idx) => ({
    NroLinDet: idx + 1,
    NmbItem: it.nombre,
    QtyItem: it.cantidad,
    UnmdItem: "un",
    PrcItem: it.precio,
    MontoItem: Math.round(it.cantidad * it.precio),
    ...(it.exento ? { IndExe: 1 } : {}),
  }));
}

function totales(items: Item[]) {
  const neto = items.reduce((s, i) => s + (i.exento ? 0 : i.cantidad * i.precio), 0);
  const exento = items.reduce((s, i) => s + (i.exento ? i.cantidad * i.precio : 0), 0);
  const IVA = Math.round(neto * 0.19);
  const MntTotal = Math.round(neto + exento + IVA);
  return {
    MntNeto: neto,
    ...(exento ? { MntExe: exento } : {}),
    TasaIVA: 19,
    IVA,
    MntTotal,
  };
}

export function buildRequestDTE(o: BuildOpts) {
  const TipoDTE = TIPO_DTE[o.tipo];

  // === FACTURA / NC / ND ===
  if (o.tipo === "factura") {
    return {
      Documento: {
        Encabezado: {
          IdDoc: {
            TipoDTE,
            ...(o.folio ? { Folio: o.folio } : {}),
            FchEmis: o.fechaEmision,
            FmaPago: 1,
          },
          Emisor: emisorFactura(),
          Receptor: receptorFactura(o.receptor),
          Totales: totales(o.items),
        },
        Detalle: detalle(o.items),
      },
      ...(o.observaciones ? { Observaciones: o.observaciones } : {}),
      ...(o.tipoPago ? { TipoPago: o.tipoPago } : {}),
    };
  }

  // === BOLETA ELECTRONICA (39) ===
  if (o.tipo === "boleta") {
    return {
      Documento: {
        Encabezado: {
          IdDoc: {
            TipoDTE,
            ...(o.folio ? { Folio: o.folio } : {}),
            FchEmis: o.fechaEmision,
            // sin FmaPago en boleta
          },
          Emisor: emisorBoleta(),
          Receptor: receptorBoleta(o.receptor),
          Totales: totales(o.items),
        },
        Detalle: detalle(o.items),
      },
    };
  }

  // === GUIA DE DESPACHO (52) ===
  // Mismo schema "Documento" que factura, solo cambia el IdDoc.
  return {
    Documento: {
      Encabezado: {
        IdDoc: {
          TipoDTE,
          ...(o.folio ? { Folio: o.folio } : {}),
          FchEmis: o.fechaEmision,
          TipoDespacho: o.tipoDespacho ?? 1, // 1=del emisor al cliente, 2=del emisor a otra direccion, 3=del cliente al cliente
          IndTraslado: o.tipoTraslado ?? 1,  // 1=venta, 2=ventas por efectuar, 3=consignaciones, 4=entrega gratuita, 5=traslado interno, 6,7,8,9
        },
        Emisor: emisorFactura(),       // mismo que factura
        Receptor: receptorFactura(o.receptor),
        Totales: totales(o.items),
      },
      Detalle: detalle(o.items),
    },
  };
}
