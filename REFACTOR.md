# Refactor de Zenith — guía de edición visual

Corte de partida: `zenith(20261221-004452).zip`.

Se ha separado la presentación de la lógica de los flujos principales, manteniendo sus rutas, contratos de API, dependencias y estilos existentes. No es un rediseño: las clases, textos, tamaños, controles y distribución existentes constituyen el punto de partida para que puedas recuperar la identidad visual de Zenith. Los cambios se concentran en los flujos grandes, no en reescribir componentes que ya estaban suficientemente separados.

## Dónde editar

Las rutas de la columna Presentación son relativas a `src/components/`; las de Lógica, a `src/hooks/`.

| Zona | Presentación | Lógica |
| --- | --- | --- |
| Escáner | `ui/BarcodeScanner.tsx`, `ui/scanner/`, `ui/ScannerControls.tsx`, `ui/Scanner.css` | `scanner/useBarcodeScanner.ts` |
| Lens | `products/ProductLens.tsx`, `products/lens/` | `lens/useProductLens.ts` |
| Link | `link/ZenithLinkUI.tsx`, `HostPanel.tsx`, `GuestPanel.tsx`, `LinkedPanel.tsx`, `LinkPresence.tsx`, `LinkRequest.tsx` | `link/` |
| Venta remota | `link/RemoteSale.tsx`, `link/remote/`, `link/SaleMirror.tsx`, `link/ProductPicker.tsx`, `link/PhotoSender.tsx` | `link/useRemoteSale.ts`, `useRemoteProductScanner.ts`, `useSaleLink.ts`, `usePhotoSender.ts` |
| Venta local | `sales/new/NewSaleWorkspace.tsx`, `NewSaleContent.tsx`, `ListView.tsx`, `list/SaleLines.tsx`, `list/SaleCatalogSearch.tsx`, `SaleScanner.tsx` | `sales/useNewSaleWorkspace.ts`, `useSaleList.ts`, `useSaleScanner.ts` |
| Cobro | `sales/new/CheckoutModal.tsx`, `sales/new/checkout/`, `responsive/MobileCheckout.tsx` | `sales/useCheckoutModal.ts` |
| Alta de productos | `products/new/ProductCreation.tsx`, `products/new/creation/`, `ProductImagesEditor.tsx`, `ImagePreview.tsx`, `IncomingProductPhoto.tsx` | `products/useProductCreation.ts`, `useProductImagesEditor.ts` |
| Catálogo y galería | `products/ProductsView.tsx`, `products/details/ProductGallery.tsx` | `products/useProductsView.ts`, `useProductGallery.ts` |
| Thunder | `ui/header/GlobalSearch.tsx`, `ui/header/thunder/ThunderResults.tsx`, `SalePriceFormulaView.tsx` | `thunder/useGlobalSearch.ts` |
| Filtros | `products/FilterProductsModal.tsx`, `ui/modal/ListFiltersModal.tsx`, `ui/modal/filters/FilterFields.tsx` | `filters/useProductFilters.ts`, `useListFiltersModal.ts` |

Cuando se omite un directorio en una celda, se refiere al mismo directorio del archivo anterior de esa celda.

## Escáner y Lens

- `ScannerHeader.tsx`: título, modo y navegación.
- `ScannerViewport.tsx`: cámara, encuadre, indicadores y capas.
- `ScannerTools.tsx` y `ScannerControls.tsx`: acciones, iconos e interacciones visuales.
- `Scanner.css`: geometría y estilos del escáner. Las variables de colores están declaradas al comienzo; conservan los valores originales.
- `LensLiveResults.tsx`, `LensPhotoResults.tsx`, `LensResult.tsx` y `LensTeachProduct.tsx`: resultados en directo, reconocimiento desde foto, tarjetas y enseñanza.
- `useBarcodeScanner.ts` y `useProductLens.ts`: coordinación de cámara, captura, lectura y búsqueda, sin marcado visual.
- `src/lib/scanner/frame.ts`, `reading.ts`, `src/lib/lens/` y `src/types/lensTypes.ts`: utilidades y tipos que se pueden mantener al modificar la interfaz.

## Link y otros flujos

Los componentes que reciben un controlador tipado consumen el estado y las acciones del hook del flujo; no necesitan duplicar las suscripciones ni volver a implementar el transporte.

Los nombres `.link-hub`, `.link-assistant` y `.link-products` intervienen en selectores del layout de `ZenithLinkUI.tsx`. Tenlos en cuenta si renombras o sustituyes las clases.

En ventas, los tipos de datos compartidos se encuentran en `src/types/sales/listedItemTypes.ts` (se conserva la exportación anterior por compatibilidad). Los filtros separan asimismo la lectura y conversión de valores en `src/lib/filters/`.

Las páginas Astro y los componentes originalmente pequeños se mantienen; puedes seguir usando sus composiciones y los componentes UI compartidos de Zenith. No se añaden librerías visuales ni dependencias.

## Comprobaciones

- Bun 1.4.4 y lockfile congelado.
- Antes: 181 pruebas correctas. Después: 188 pruebas correctas, 0 fallos, 517 aserciones.
- Astro Check: 355 archivos, 0 errores, 0 advertencias, 15 hints.
- Compilación de producción correcta con URL de API de prueba.
- TypeScript y ESLint para archivos modificados: correctos.
- Chromium: catálogo, Lens en vivo y captura, filtros, alta individual, Thunder, agregado a venta, apertura de cobro, generación y renovación de QR de Link y catálogo/Lens a 360×780. Sin errores JavaScript detectados en esos recorridos.
- Las comprobaciones con cámara simulada y API de prueba no sustituyen las pruebas con Aegis real, cámara física y dos dispositivos conectados.

## Aplicación

El ZIP contiene el código fuente, las pruebas y la configuración del proyecto. No contiene dependencias instaladas, artefactos generados, credenciales ni certificados locales. Conserva tus archivos `.env` y `.cert`.

Si aplicas como overlay en vez de sustituir los archivos versionados, elimina también `src/components/products/ProductLens.css`, que no se usa en este corte.

Revisa el diff antes de confirmar. Recomendación: aplica el refactor en un commit separado de tus modificaciones visuales, así podrás distinguir cambios estructurales de los de diseño.
