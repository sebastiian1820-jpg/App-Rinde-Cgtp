# Rinde 1.1 — implementación previa a compilación

## Cambios incorporados al código fuente

- Se mantiene el paquete `com.rinde.app`, el origen WebView `https://appassets.androidplatform.net/` y la clave de datos histórica `rinde`.
- Los módulos nuevos guardan sus preferencias en `rinde_extras_v2`; al migrar por primera vez, la cuenta `Personal` toma una copia del estado histórico, sin reiniciar la clave original.
- Cuentas: creación y cambio de cuenta con almacenamiento separado por cuenta. La vista general suma ingresos, gastos, cuotas y disponible del mes sin trasladar movimientos entre cuentas.
- Importación: selector Android para múltiples PDF/fotos. PDF.js lee PDF con texto; los PDF escaneados y las imágenes pasan por OCR Tesseract.js en el dispositivo. Los candidatos se revisan y se confirman manualmente; se omiten duplicados exactos por fecha, importe y descripción.
- Inversiones: alta/baja de posiciones y cotización de Bitcoin, Ethereum y Solana mediante CoinGecko cuando la API está disponible. Acciones y ETF se pueden registrar, pero todavía no tienen proveedor de cotizaciones conectado.
- Promociones: enlaces a páginas oficiales de Naranja X, Banco Macro y Mercado Pago. Se agregó recordatorio local semanal mediante notificación Android; no es una alerta automática por cada promoción nueva.
- Apariencia: tema claro/oscuro/violeta, orden de pestañas e Inicio anclado.
- Android: permiso de Internet, selector de archivos y puente JavaScript para programar/cancelar recordatorios semanales.

## Límites conocidos antes de dar por terminada la versión

1. El lector OCR propone movimientos; la precisión depende de la calidad del documento y siempre requiere validación humana.
2. La lectura PDF/OCR carga PDF.js y Tesseract.js desde CDN HTTPS. Sin conexión, la importación automática no funciona; la carga manual sí.
3. Los beneficios se abren desde sitios oficiales. No hay una API común de promociones de esos proveedores, por lo que no se presenta una lista de descuentos no verificada.
4. Las notificaciones actuales son recordatorios semanales para revisar promociones, no detección de nuevas ofertas.
5. Cotizaciones en vivo: criptomonedas BTC/ETH/SOL. Acciones, S&P 500 y ETF requieren seleccionar e integrar un proveedor de datos bursátiles antes de mostrar precios.
6. El consolidado actual es del mes en curso. Los movimientos permanecen aislados en cada cuenta.

## Datos y actualización de la APK

- `applicationId` sigue siendo `com.rinde.app`.
- El origen WebView sigue siendo `https://appassets.androidplatform.net/`, requisito para conservar el `localStorage` al actualizar sobre la instalación existente.
- La APK entregada por el usuario está firmada con un certificado propio (CN=Rinde). El ZIP de fuentes no contiene el archivo de clave privada ni `keystore.properties`. Sin la misma clave privada no se puede firmar una actualización que Android acepte encima de esa instalación.
- Alternativa si no se recupera la clave original: crear una copia desde Ajustes > Crear copia en la app anterior; desinstalarla; instalar la nueva APK firmada con otra clave; y restaurar el texto de respaldo. No desinstalar la app anterior antes de comprobar que la copia se guardó fuera de ella.

## Verificaciones realizadas

- `node --check` sobre `funciones_nuevas.js` y `ui.js`: correcto.
- `node tests/logica.test.js`: 7 pruebas aprobadas.
- No se compiló APK en esta etapa: se respeta la aprobación visual pendiente y falta resolver la clave de firma para una actualización conservando datos automáticamente.
