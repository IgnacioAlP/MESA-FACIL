# Mesa Fácil by Bravium

MVP de pedidos por QR para salón, panel de comandas y alertas de atención. El cliente no necesita registrarse ni instalar la aplicación.

## Requisitos

- Node.js 20.9 o posterior y npm
- PostgreSQL 14 o posterior

## Instalación y ejecución

1. Instala las dependencias:

   ```bash
   npm install
   ```

2. Crea una base de datos PostgreSQL llamada `bravium_mesa` y copia `.env.example` a `.env`. Ajusta `DATABASE_URL` a tus credenciales y, si necesitas forzar una URL pública local, configura `APP_URL` (por ejemplo, `http://localhost:3000`). En Vercel no es necesario exponerla al navegador.

3. Genera el cliente Prisma y aplica la migración inicial:

   ```bash
   npx prisma generate
   npx prisma migrate dev --name init
   ```

4. Carga datos de demostración (4 categorías, 10 productos y 6 mesas):

   ```bash
   npm run db:seed
   ```

5. Inicia el servidor:

   ```bash
   npm run dev
   ```

Abre `http://localhost:3000`; la raíz es el inicio de sesión del tenant demo. Usa `admin@mesafacil.local` con la contraseña de `DEMO_ADMIN_PASSWORD`. Después de autenticarte entrarás a `/mesa-facil/admin`, desde donde puedes descargar el QR de una mesa, abrir su enlace `/mesa-facil/mesa/1`, agregar productos y enviar el pedido; en `/mesa-facil/cocina` activa el sonido desde el botón para oír nuevos pedidos/alertas. El tablero consulta pedidos y alertas cada 3 segundos.

## Vistas y API

- `/mesa/[tableNumber]`: menú mobile-first, cantidades/notas, carrito, pedidos y solicitudes de atención/cuenta.
- `/cocina`: tablero de comandas por estado y alertas activas; las comandas se pueden avanzar de pendientes a preparación y listas.
- `/admin`: generación/descarga/impresión de QR, alta de mesas y gestión rápida de menú.
- `/api/menu`, `/api/menu/items`, `/api/menu/categories`
- `/api/tables`, `/api/orders`, `/api/orders/[id]/status`
- `/api/alerts`, `/api/alerts/[id]/resolve`, `/api/qr/[tableNumber]`

Los payloads de escritura se validan con Zod. El servidor obtiene precios vigentes desde PostgreSQL y calcula el total; nunca usa importes enviados por el navegador. La eliminación de productos del menú es lógica para conservar el historial de comandas. Prisma mantiene el esquema PostgreSQL en `prisma/schema.prisma` y el seed repetible en `prisma/seed.ts`.

## Estructura principal

```text
prisma/
  schema.prisma
  seed.ts
public/
  bravium-icon.svg
  service-worker.js
src/
  app/                 Rutas App Router y Route Handlers
  components/          Experiencias de cliente, cocina y administración
  lib/                 Prisma, validación y utilidades
```

## Modelo multitenant

El proyecto ahora separa datos por restaurante mediante `tenantId`. Las URLs públicas y operativas usan un slug:

- `/[tenantSlug]/mesa/[tableNumber]`
- `/[tenantSlug]/cocina`
- `/[tenantSlug]/admin`
- `/[tenantSlug]/login`

El seed crea el tenant demo `mesa-facil`, los datos iniciales y el usuario `admin@mesafacil.local`. La contraseña se toma de `DEMO_ADMIN_PASSWORD` (por defecto solo para desarrollo: `MesaFacil2026!`); cámbiala antes de desplegar.

Los endpoints públicos requieren `tenant` en la URL o el encabezado `x-tenant-slug`. Las consultas y escrituras de pedidos, mesas, menú y alertas filtran por tenant. Las mutaciones administrativas exigen una sesión firmada en una cookie HTTP-only y verifican que el usuario pertenezca al tenant.

### Usuarios y roles

Un administrador puede crear usuarios desde **Usuarios del restaurante** en `/[tenantSlug]/admin`. Los roles disponibles son:

- `ADMIN`: administra usuarios, mesas, menú y operaciones de cocina/mozo.
- `MANAGER`: operación de mesas, menú y cocina; no gestiona usuarios.
- `KITCHEN`: accede al KDS y puede cambiar estados de pedidos. No modifica menú/mesas ni gestiona usuarios.
- `WAITER`: accede al KDS para ver pedidos y cuentas, resolver alertas y consultar totales. No cambia estados de pedidos ni modifica configuración.

El seed demo crea además `cocina@mesafacil.local` y `mozo@mesafacil.local`. Sus contraseñas se toman obligatoriamente de `DEMO_KITCHEN_PASSWORD` y `DEMO_WAITER_PASSWORD`; configura valores únicos antes de ejecutar el seed. Los usuarios pueden desactivarse desde el panel y una cuenta no puede desactivar su propia sesión.

## Crear tenants como propietario de la plataforma

La cuenta propietaria se configura mediante `PLATFORM_ADMIN_EMAIL` y `PLATFORM_ADMIN_PASSWORD` y se crea con `npm run db:seed`. Esta cuenta no pertenece a ningún tenant.

- Inicia sesión en `/platform/login`.
- Desde `/platform`, crea el tenant indicando nombre, slug, correo y contraseña inicial del administrador.
- El tenant y su usuario administrador se crean en una transacción: si falla cualquiera de los dos, no queda una creación parcial.
- El administrador creado inicia sesión en `/<slug>/login` y accede a `/<slug>/admin`.
- Las credenciales de plataforma no deben exponerse al frontend ni reutilizarse como cuentas de restaurante.

Al solicitar la cuenta, la alerta activa de esa mesa incluye sus pedidos no cancelados y el total acumulado. El endpoint protegido `/api/bills/[tableNumber]?tenant=[tenantSlug]` devuelve el detalle de cada pedido y el total a cobrar para una mesa. El resumen se vuelve a calcular desde PostgreSQL en cada consulta; no se confía en un total enviado por el cliente.

Antes de aceptar restaurantes reales: aplica la migración `20261229000000_add_tenants`, configura HTTPS, rota las credenciales demo y añade políticas RLS/defensa a nivel PostgreSQL si varias aplicaciones acceden directamente a la base. No reutilices la sesión ni un tenant arbitrario enviado por el cliente como autoridad.

## Vercel y preparación para multitenancy

La aplicación es desplegable en Vercel como un Next.js App Router. Configura `DATABASE_URL` en las variables cifradas del proyecto de Vercel; usa una conexión PostgreSQL con pool para las funciones serverless. El endpoint QR usa primero el host recibido por Vercel y, como respaldo, `APP_URL` si está definida. `APP_URL` debe ser exactamente el dominio público sin barra final (por ejemplo, `https://mesa-facil-zeta.vercel.app`) y no debe usar el prefijo `NEXT_PUBLIC_`. Después de cambiarla en Vercel, crea un nuevo despliegue y vuelve a descargar los QR, porque los PNG anteriores siguen conteniendo la URL antigua.

Antes de operar varios restaurantes reales, añade y prueba también aislamiento a nivel de base de datos (RLS), dominios personalizados si los necesitas y una invitación/onboarding de usuarios por tenant. El polling de 3 segundos sirve para un MVP pequeño; al crecer la cantidad de cocinas/clientes, conviene mover eventos a un servicio de tiempo real/pub-sub en lugar de aumentar el sondeo a la base de datos.
