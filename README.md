# Zenith

**Español** · [English](https://github.com/Ubiufboeuf/zenith/blob/main/README.en.md)

Zenith es una aplicación de gestión comercial, punto de venta (POS) e inventario, diseñada para ofrecer una experiencia de trabajo rápida, cómoda y consistente.

Forma parte de una arquitectura desacoplada en la que [Aegis](https://github.com/Ubiufboeuf/aegis) centraliza la lógica de negocio y la persistencia de datos, mientras Zenith se encarga de la interfaz y la interacción con el usuario.

El proyecto se encuentra en desarrollo activo.

## Funcionalidades

- Consulta y búsqueda de productos, códigos, precios y existencias.
- Registro y consulta de ventas con soporte para múltiples monedas (UYU, USD y EUR), IVA, descuentos y pagos mixtos.
- Gestión de borradores de venta con persistencia local, recuperación y sincronización entre pestañas.
- Recuperación de operaciones de venta ante fallos de comunicación mediante idempotencia.
- Panel principal con indicadores comerciales y componentes de interfaz reutilizables.

## Stack tecnológico

- **Framework:** Astro y Preact
- **Lenguaje:** TypeScript
- **Estilos:** Tailwind CSS y DaisyUI
- **Gestión de estado:** Zustand
- **Persistencia local:** IndexedDB
- **Comunicación y coordinación entre pestañas:** BroadcastChannel y Web Locks
- **Backend:** [Aegis](https://github.com/Ubiufboeuf/aegis) (API REST)

## Desarrollo local

### 1. Clonar e instalar dependencias

Requiere Bun y una instancia de Aegis configurada. Si se utiliza Node.js para las herramientas del frontend, se requiere la versión 22.12 o superior.

```sh
git clone --depth 1 https://github.com/Ubiufboeuf/zenith
cd zenith
bun install
```

Para configurar el servidor, sigue las instrucciones del [repositorio de Aegis](https://github.com/Ubiufboeuf/aegis#readme).

### 2. Configurar el entorno

Crea un archivo `.env` en la raíz de Zenith:

```dotenv
PUBLIC_API_URL=http://localhost:8080
```

Asegúrate de que Aegis esté en ejecución y permita el origen del frontend mediante `ENV_ORIGINS`.

### 3. Iniciar el frontend

```sh
bun run dev --port 5173
```

Abre `http://localhost:5173` en el navegador.

### 4. Pruebas y comprobaciones

```sh
bun test
bunx astro check
bunx eslint src tests
```

## Despliegue

Zenith utiliza el modo servidor de Astro con el adaptador oficial de Vercel. Aegis se despliega de forma independiente y expone la API utilizada por el frontend.

- [Zenith en Vercel](https://zenith-delta-dusky.vercel.app)
- [Repositorio de Aegis](https://github.com/Ubiufboeuf/aegis)

## Licencia

Este proyecto está bajo la licencia [MIT](https://github.com/Ubiufboeuf/zenith/blob/main/LICENSE.md).

### Zenith Sync

La copia local incremental usa IndexedDB y se consulta desde las páginas de productos y ventas, Lake y Thunder. El indicador del header permite ver la última sincronización y actualizar. Aegis debe tener aplicada la migración `bun run sync:migrate`. La copia local no confirma ventas ni sustituye los servicios SSR o de impresión; las operaciones pendientes conservan sus flujos idempotentes originales.

Zenith Sync recibe revisiones por Socket.IO y recupera deltas únicamente cuando falta información. Si el socket falla, mantiene una consulta HTTP periódica de respaldo y conserva la copia local. Las listas protegen la posición de navegación frente a incorporaciones y cambios de orden.
