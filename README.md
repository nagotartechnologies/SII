# SimpleFactura · Demo Next.js

Emision de DTE con [SimpleFactura](https://www.simplefactura.cl) (API en `https://api.simplefactura.cl`).

## Endpoints reales (de Swagger)

- `POST /token` — login con email/password, devuelve JWT
- `POST /api/Facturacion/emitir` — emite Factura 33
- `POST /api/Boleta/emitir` — emite Boleta 39
- `POST /api/GuiaDespacho/emitir` — emite Guia 52

Las 3 emisiones reciben `multipart/form-data` con: `usuarioIdString`, `sucursalIdString`, `dteEmitidoEntString` (JSON del DTE serializado).

Auth: `Authorization: Bearer <jwt>`.

## Lo que necesitas

1. **Cuenta en SimpleFactura** (https://app.simplefactura.cl). Hay plan trial.
2. En la cuenta: certificado digital subido, CAFs cargados, sucursal configurada.
3. Tus IDs (`SF_USUARIO_ID`, `SF_SUCURSAL_ID`) — se ven en el dashboard.
4. Tu email y password.

## Correr

```bash
npm install
cp .env.local.example .env.local
# completa SF_EMAIL, SF_PASSWORD, SF_USUARIO_ID, SF_SUCURSAL_ID
npm run dev
```

Abre http://localhost:3000

## Estructura

- `lib/simplefactura.ts` — login + cache de token + helper `emitir(endpoint, dte)`
- `lib/dte-builders.ts` — arma el objeto que se serializa a `dteEmitidoEntString`
- `app/api/dte/route.ts` — endpoint generico para los 3 tipos
- `components/DteForm.tsx` — UI compartida
- `app/{factura,boleta,guia}/page.tsx`

## Notas importantes

- La forma exacta del objeto `dteEmitidoEnt` depende del schema interno de SimpleFactura. Lo que ves en `lib/dte-builders.ts` es la base camelCase derivada del schema SII; **probablemente requiera ajustes**. La coleccion Postman de tu cuenta en https://documentacion.simplefactura.cl tiene ejemplos exactos.
- Cuando emitas, mira la terminal: cada paso loguea `[SF] <status> - <body>`. Los errores 400 te diran que campos faltan/sobran.
- El token se cachea en memoria por 50 min.
