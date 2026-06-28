---
description: Integrar SimpleFactura (SII Chile) en un proyecto. Emite Factura 33, Boleta 39 y Guia 52, descarga PDF (carta o termico 80mm).
---

# Integrar SimpleFactura en un proyecto

Esto debe usarse cuando el usuario pide "integrar SII", "facturacion electronica chile", "emitir DTE", "boleta electronica", "guia de despacho", "SimpleFactura", o quiere copiar la integracion a un sistema nuevo (POS, ferreteria, etc.).

## Conocimiento fijo (NO investigar de nuevo)

- **Base URL**: `https://api.simplefactura.cl`
- **Auth**: `POST /api/Authentication/login` con `{ identifiers: { email }, password }` -> devuelve `{ token }`. Usar Bearer JWT en headers. Cachear 50 min.
- **Emision**: `POST /invoiceV2/{sucursalNombre}` (JSON, mismo endpoint para los 3 tipos). El `TipoDTE` va en `Documento.Encabezado.IdDoc.TipoDTE`.
- **PDF**: `POST /dte/pdf` con `{ credenciales: { rutEmisor, nombreSucursal }, dteReferenciadoExterno: { folio, codigoTipoDte, ambiente, tipoPapel } }`. Devuelve binario.
- **Sucursal**: usar el nombre exacto con espacios (ej `Casa Matriz`), URL-encodearlo en la ruta. NO usar guion bajo.
- **Ambiente**: `0` = certificacion, `1` = produccion.
- **TipoPapel**: `0` Carta, `1` Termico80, `2` Termico57.

## Schemas SII por tipo (CRITICO)

Hay dos schemas XSD distintos:

| Tipo | Schema | Emisor | Receptor | IdDoc extra |
|---|---|---|---|---|
| Factura 33 / NC 61 / ND 56 | `Documento` | `RznSoc`, `GiroEmis`, `Acteco`, `Telefono`, `CorreoEmisor` | con `GiroRecep` | `FmaPago` |
| Boleta 39 | `DocumentoBoleta` | `RznSocEmisor`, `GiroEmisor` (sin Acteco/Telefono/Correo) | sin `GiroRecep` | sin `FmaPago` |
| Guia 52 | `Documento` (igual factura) | igual factura | igual factura | `TipoDespacho` + `IndTraslado` |

`Totales` siempre lleva `MntNeto`, `IVA`, `MntTotal`, `TasaIVA: 19`. `MntExe` solo si hay items exentos. SF rechaza si neto y exento son 0.

## Catalogos SII utiles

- **TipoDTE**: 33 Factura, 34 Factura Exenta, 39 Boleta, 41 Boleta Exenta, 52 Guia, 56 Nota Debito, 61 Nota Credito.
- **FmaPago**: 1 Contado, 2 Credito, 3 Sin costo.
- **IndTraslado** (guia): 1 Venta, 2 Ventas por efectuar, 3 Consignaciones, 4 Entrega gratuita, 5 Traslado interno, 6 Otros traslados no venta, 7 Guia devolucion, 8 Traslado consignaciones, 9 Traslado por importacion.
- **TipoDespacho** (guia): 1 emisor->cliente, 2 emisor->otra direccion, 3 cliente->cliente.

## Pasos a ejecutar

### 1. Variables de entorno (`.env.local`)

Plantilla completa con valores de la cuenta demo oficial de SimpleFactura (sirve para probar sin credenciales reales). Crear archivo `.env.local.example` con este contenido y `.env.local` (gitignored) con los valores reales:

```env
# Credenciales de tu cuenta en https://app.simplefactura.cl
# Demo oficial:
SF_BASE=https://api.simplefactura.cl
SF_EMAIL=demo@chilesystems.com
SF_PASSWORD=Rv8Il4eV

# Nombre de la sucursal (no es UUID, es el nombre).
# La API espera el nombre EXACTO con espacios al hacer login/PDF,
# y URL-encodeado en la ruta /invoiceV2/{nombre} (espacios -> %20).
# NO usar guion bajo, aunque la doc vieja lo sugiera — falla con
# "No existe ninguna sucursal activa con el nombre Casa_Matriz".
# Demo: sucursal "Casa Matriz"
SF_SUCURSAL_NOMBRE=Casa Matriz

# Ambiente SII: 0 = certificacion, 1 = produccion
SF_AMBIENTE=0

# IDs (se usan para boletas/guias que requieren multipart con UUID
# en algunos endpoints alternos). Cuenta demo:
SF_USUARIO_ID=ba0af23a-15f3-4496-a5f5-bf743531f837
SF_SUCURSAL_ID=2bca9c51-5025-45a3-9c46-a5a8d9476c13
SF_EMISOR_ID=aa1458ba-7aee-491e-b0cf-70ef3245e8af

# Datos del emisor (referencia, se inyectan en el JSON SII)
EMISOR_RUT=78181331-1
EMISOR_RAZON_SOCIAL=CHILESYSTEMS SPA
EMISOR_GIRO=Desarrollo de software
EMISOR_DIRECCION=LA CAPITANIA 80 OF 108
EMISOR_COMUNA=LAS CONDES
EMISOR_CIUDAD=Santiago
EMISOR_ACTECO=620200
```

### 2. Crear `lib/simplefactura.ts`

Cliente con: `getToken()` (cachea JWT 50 min), `emitirDTE(requestDTE)` que postea a `/invoiceV2/{sucursal}`, `obtenerPdf(folio, tipoDte, tipoPapel=0)` que postea a `/dte/pdf` y devuelve `Buffer`. Incluir constante `TIPO_DTE = { factura: 33, boleta: 39, guia: 52 }`.

Plantilla disponible en `~/Desktop/SII/lib/simplefactura.ts` — copiar y adaptar imports.

### 3. Crear `lib/dte-builders.ts`

Funcion `buildRequestDTE(opts)` que ramifica por `tipo` y construye el JSON SII PascalCase respetando los schemas de la tabla de arriba. Inputs: `{ tipo, folio?, fechaEmision, receptor, items, tipoTraslado?, tipoDespacho? }`. Si `folio` viene 0 o undefined, omitirlo (SF asigna del CAF automaticamente).

Plantilla en `~/Desktop/SII/lib/dte-builders.ts`.

### 4. API routes Next (si aplica)

- `POST /api/dte` -> recibe `BuildOpts`, llama builder + `emitirDTE`, devuelve JSON con `{ ok, payload, response }`.
- `GET /api/dte/pdf?tipo=...&folio=...&papel=80` -> stream PDF.

### 5. Manejo de errores tipicos

- `"No existe un archivo de folios CAF"` -> el emisor no tiene CAF cargado para ese tipo. Pedir al usuario que suba CAF en `app.simplefactura.cl`.
- `"Emisor sin plantillas activas del tipo de documento"` -> falta plantilla en el dashboard SF.
- `"El monto neto y exento no pueden ser cero"` -> revisar items y `MntNeto` calculado.
- `"Formato incorrecto. Errores: The element 'X' has invalid child 'Y'"` -> schema XSD del SII no coincide. Revisar tabla de schemas.
- `"No existe ninguna sucursal activa con el nombre X"` -> revisar `SF_SUCURSAL_NOMBRE` (sin guiones bajos, con espacios).
- `401 WWW-Authenticate: Bearer` -> token expirado o credenciales malas.

### 6. Para llevar a produccion

1. Comprar certificado digital tributario (.pfx).
2. Postular emisor en `sii.cl` con cert -> autoriza tipos DTE.
3. Pasar set de pruebas SII (lo guia SF en su dashboard).
4. SII entrega numero de resolucion -> cargarlo en SF.
5. Solicitar CAFs de produccion en SII y subirlos a SF.
6. Cambiar `SF_AMBIENTE=1` y credenciales SF a la cuenta real.
7. Codigo NO cambia.

### 7. Buenas practicas para POS / sistemas de venta

- Guardar `folio` y `xml` retornados por SF en BD — son la prueba legal.
- Job de reintento para DTE en estado `pendiente` (caida temporal SII).
- `FchEmis` con timezone Chile — sincronizar reloj con NTP.
- Stock se descuenta al emitir, no al carrito.
- Para impresoras termicas 80mm: `obtenerPdf(folio, tipo, 1)` (TipoPapel=1).
- Validar RUT receptor para facturas (no para boletas — RUT generico 66666666-6).
- Backup XML offline ademas del que guarda SF.

## Cuando ejecutar este workflow

1. Leer las variables del `.env.local` actual del proyecto.
2. Copiar `lib/simplefactura.ts` y `lib/dte-builders.ts` (o adaptarlos al stack del proyecto: Express, Nest, etc.).
3. Verificar que `process.env.EMISOR_RUT` etc. existan; si no, crear `.env.local.example` y pedirlos al usuario.
4. Crear endpoints/services segun framework del proyecto.
5. Probar con la cuenta demo `demo@chilesystems.com` / `Rv8Il4eV` (sucursal `Casa Matriz`) antes de pedir credenciales reales.
6. Reportar al usuario los pasos pendientes para produccion (lista en seccion 6).
