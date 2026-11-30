# Guía C4 del Sistema de Gestión Odontológica

Cómo crear, leer y mantener los diagramas C4 de esta aplicación a partir del código. Los fuentes son PlantUML con la biblioteca C4-PlantUML; identificadores en inglés, textos en español.

Adaptado de [52c593b](https://github.com/waterzone1/sistema-gestion-odontologica/commit/52c593bc30c9284bcc1e85e86f38572c0e935abc), de Baltasar Turanza. Describe el conjunto de aplicación `93f0ddb00085f49c19bd2d9280ea661d16765f79` del repositorio destino y las adaptaciones de esta rama. Las observaciones históricas del original no acreditan pruebas de esta versión.

Los cinco fuentes `.puml` y sus SVG se importan como pareja desde esa fuente. No se afirma una nueva generación ni revisión visual de los SVG en este entorno. Las responsabilidades de recuperación y los límites operativos del destino se precisan aquí y en [backup-recovery.md](../backup-recovery.md).

La API se ejecuta como **una sola instancia**: la coordinación de mantenimiento, reserva de operaciones y recuperación persistente no admite múltiples réplicas. Los fallos de restauración conservan el control en disco y bloquean el uso hasta reintentar y verificar el mismo paquete. El scheduler cuenta hasta tres intentos totales por horario, incluidos fallos de preparación; la retención protege sus registros actuales.

El diagrama de despliegue representa la configuración prevista de Compose, no una instalación Ubuntu certificada. Esa prueba completa sigue pendiente.

## C4, flujogramas y ERD

| Vista | Responde | Dónde |
|---|---|---|
| C4 | Qué piezas de software hay, qué responsabilidad tiene cada una y cómo se comunican | Esta carpeta |
| Flujogramas y estados | Qué hace una persona paso a paso y cómo cambian las entidades | [../flows/](../flows/README.md) |
| ERD | Qué datos se guardan y cómo se relacionan | [../erd.md](../erd.md) |

Un flujo puede atravesar varios contenedores; un contenedor participa de muchos flujos. No conviene mezclar las tres vistas en un mismo dibujo.

## Nivel 1: contexto

| Aspecto | En esta app |
|---|---|
| Objetivo | Mostrar el sistema como una caja, quién lo usa y con qué sistemas externos se relaciona. |
| Audiencia | Cualquiera: tribunal de tesis, dueños del consultorio, equipo. |
| Alcance | Un solo sistema: el Sistema de Gestión Odontológica. |
| Elementos | Personas: Administrador, Odontólogo, Recepción y el Paciente (externo, no usa el sistema). Sistema externo: WhatsApp, abierto por el navegador de recepción. |
| Fuera | Tecnologías, protocolos internos, servidores y volúmenes (van en contenedores y despliegue). Mercado Pago, ARCA y WireGuard: no están implementados (ver «Evolución propuesta»). El destino de backups no es un sistema externo: es un volumen del mismo servidor. |
| Evidencia | Roles en `backend/src/modules/users/domain/permissions.ts`; enlace de WhatsApp en `backend/src/modules/reminders/domain/message.ts` y `frontend/src/app/(app)/reminders/page.tsx`. |

## Nivel 2: contenedores

Un contenedor C4 es una aplicación o un almacén de datos que se ejecuta o guarda información por separado. No equivale a un contenedor de Docker: la interfaz que corre en el navegador es un contenedor C4 y no es un servicio de Compose; los volúmenes de archivos y backups son almacenes y tampoco son servicios.

| Elemento | Responsabilidad | Evidencia en el repositorio |
|---|---|---|
| Interfaz web (navegador) | Pantallas por rol, recorridos, agenda; llama a la API con cookie `sid` y `X-CSRF-Token` | `frontend/src/app`, `frontend/src/lib/api.ts` |
| Servidor web | Entrega páginas y recursos de Next.js | `frontend/Dockerfile` (`node server.js`, puerto 3000) |
| Proxy HTTPS | TLS, un solo origen, `/api/*` al backend y el resto al frontend | `infra/caddy/Caddyfile` |
| API y procesos | Reglas, autorización, sesiones, auditoría, archivos, programador de backups, restauración | `backend/src/app.ts`, `backend/src/server.ts`, `backend/src/modules` |
| Base de datos | Datos, sesiones, auditoría, ajustes, restricciones de integridad | `docker-compose.yml` (`postgres:16-bookworm`), `backend/prisma/schema.prisma`, `backend/prisma/migrations` |
| Archivos clínicos | PDF, JPG y PNG fuera de lo público | `FILES_DIR`, `backend/src/modules/files/files.storage.ts`, volumen `clinical_files` |
| Backups | Paquetes y su historial | `BACKUP_DIR`, `backend/src/modules/backups/backups.archive.ts`, volumen `backups` |

### Relaciones

| Origen → destino | Propósito | Mecanismo |
|---|---|---|
| Personal → Interfaz web | Usar la aplicación | Navegador |
| Interfaz web → Proxy | Páginas y API | HTTPS (443), JSON |
| Proxy → Servidor web | Páginas | HTTP interno `frontend:3000` |
| Proxy → API | `/api/*` | HTTP interno `backend:4000` |
| API → Base de datos | Lectura y escritura | SQL con Prisma (adaptador `pg`), `postgres:5432` |
| API → Archivos clínicos | Guardar y servir tras autorizar | Sistema de archivos `/app/data/files` |
| API → Backups | Escribir, listar y restaurar | `pg_dump`, `pg_restore`, `tar`, `/app/backups` |
| Interfaz web → WhatsApp | Abrir el chat con el mensaje | Enlace `wa.me`; el servidor no se comunica con WhatsApp |

En producción no hay un salto Next → Express: Caddy envía `/api/*` directo al backend. El `rewrite` de `frontend/next.config.ts` solo se usa en desarrollo (`npm run dev`) para conservar el mismo origen.

## Nivel 3: componentes de la API

| Aspecto | En esta app |
|---|---|
| Objetivo | Mostrar cómo se reparte la API por dentro, en una agrupación legible. |
| Audiencia | Desarrolladores y quien evalúe el diseño. |
| Alcance | Solo el contenedor «API y procesos». |
| Agrupación | Los 22 módulos de `backend/src/modules` se agrupan por dominio (identidad, agenda, pacientes, clínica, dinero, consultas, backups) más tres piezas transversales (canal HTTP, control de acceso, auditoría) y el acceso a datos. |
| Fuera | Una caja por función o por archivo; el detalle de cada endpoint (está en OpenAPI); las pantallas. |

| Componente | Responsabilidad | Evidencia |
|---|---|---|
| Canal HTTP | Logs con request ID, Helmet, JSON, mantenimiento, sesión, CSRF, errores | `app.ts` (orden de `app.use`), `middleware/*` |
| Control de acceso | Política por ruta (`publicRoute`, `requireAuth`, `requirePermission`), módulos activos (`requireModule`), permisos por unión de roles (`withModules`) | `middleware/access.ts`, `modules/users/domain/permissions.ts`, `test/integration/rbac.test.ts` |
| Identidad y organización | Instalación, login, sesiones, usuarios, sedes, ajustes, módulos | `modules/auth`, `users`, `organizations`, `branches` |
| Agenda | Profesionales, disponibilidad, prácticas, turnos, cierre | `modules/professionals`, `availability`, `practices`, `appointments` |
| Pacientes | Pacientes, mensajes, importación, recordatorios | `modules/patients`, `reminders` |
| Clínica | Historia, perfil, odontograma, archivos, tratamiento | `modules/clinical`, `odontogram`, `files`, `treatment` |
| Dinero | Prestaciones, cobros, saldo, caja, cotización, coberturas, liquidaciones | `modules/billing`, `cash`, `coverages`, `liquidations` |
| Consultas | Reportes y lectura de auditoría | `modules/reports`, `audit/audit.query.ts` |
| Registro de auditoría | Escritura de solo agregado en la misma transacción | `modules/audit/audit.service.ts`, trigger en la migración de M1 |
| Backups | Generar, retener, restaurar y programar con `setTimeout`/`setInterval` | `modules/backups/*`, `organizations/domain/settings.ts` (`backupSlots`) |
| Acceso a datos | Prisma Client generado en `src/generated/prisma` | `shared/db.ts` |

### Cómo están organizados los módulos

La estructura real no es un MVC completo. Casi todos los módulos tienen `*.routes.ts` (rutas con el handler en línea), `*.service.ts` (reglas y acceso a Prisma), `*.schemas.ts` (Zod y OpenAPI), `*.docs.ts` y, cuando hay reglas puras, `domain/`. Solo `auth`, `health` y `users` tienen `*.controller.ts`, y solo `users` tiene `*.repository.ts`. Por eso el L3 no dibuja controladores ni repositorios por módulo.

## Despliegue: instalación en la LAN

| Nodo | Qué corre | Puertos y datos |
|---|---|---|
| Puesto de trabajo | Navegador con la interfaz web | Accede por HTTPS a la IP o nombre del servidor en la LAN |
| Servidor del consultorio (Ubuntu Server, Docker Engine y Compose v2) | Proyecto Compose `sgo` | — |
| Servicio `proxy` (`caddy:2`) | Proxy HTTPS | Publica 80 y 443 (`HTTP_PORT`, `HTTPS_PORT`); volúmenes `caddy_data`, `caddy_config` |
| Servicio `frontend` | Servidor web Next.js | 3000 solo dentro de la red de Compose |
| Servicio `backend` | API y procesos; aplica `prisma migrate deploy` al arrancar | 4000 solo dentro de la red; volúmenes `clinical_files` y `backups` |
| Servicio `postgres` (`postgres:16-bookworm`) | Base de datos | 5432 publicado solo en `127.0.0.1`; volumen `pgdata` |

El volumen `backups` vive por defecto en el mismo disco que los datos: separa los backups de la base y de los archivos, pero no protege contra la pérdida del disco o del servidor. Para eso hay que montarlo en otro disco o NAS (documentado en [../deployment.md](../deployment.md)) o copiar los paquetes descargados a otro lugar. Eso no está automatizado.

Fuente: [deployment-lan.puml](deployment-lan.puml). Evidencia: `docker-compose.yml`, `infra/caddy/Caddyfile`, `backend/Dockerfile`, `frontend/Dockerfile`, `infra/deploy/install.sh`.

## Recorrido de una solicitud

Fuente dinámica: [dynamic-payment.puml](dynamic-payment.puml). Registrar un cobro desde la cuenta del paciente:

1. Recepción completa **Registrar pago**. La interfaz envía `POST /api/patients/{id}/payments` con la cookie `sid` y el encabezado `X-CSRF-Token` que recibió en `GET /api/auth/me`.
2. Caddy recibe el pedido por HTTPS y lo reenvía a `backend:4000` por pertenecer a `/api/*`.
3. En Express, el canal HTTP registra el pedido, revisa que no haya mantenimiento, resuelve la sesión en PostgreSQL (hash del token, inactividad configurada, usuario activo) y calcula los permisos efectivos con los módulos activos.
4. El middleware de CSRF verifica que `Origin` sea el de la aplicación y que el token coincida con el de la sesión.
5. La ruta exige `payments:create`; si falta, responde 403 sin llegar al servicio.
6. El servicio valida el cuerpo con Zod, abre una transacción, bloquea la fila del paciente, registra `Payment` y `PaymentAllocation` (y `CreditApplication` si usa saldo a favor) y escribe `PAYMENT_RECORDED` en la auditoría dentro de la misma transacción.
7. La respuesta devuelve la cuenta con el saldo derivado; la interfaz actualiza la pestaña Cuenta.

La secuencia de la atención completa (recepción, odontólogo y cobro) está en [../flows/billing.md](../flows/billing.md#secuencia-atención-y-cobro).

## Nivel 4

No se agrega: el código ya muestra la estructura de cada módulo y un diagrama de clases de toda la app no aporta a la tesis. Si hiciera falta, el candidato es `backend/src/modules/billing/domain/balance.ts` (cálculo del saldo).

## Arquitectura implementada y evolución propuesta

| Tema | Implementado | Propuesto, sin implementar |
|---|---|---|
| Mercado Pago | Medio de pago con referencia opcional cargada a mano | Integración sandbox detrás de un adaptador |
| Facturación electrónica | No | ARCA en homologación, aislado en un adaptador |
| Acceso remoto | No | WireGuard hacia la LAN |
| Recordatorios | Enlace `wa.me` y registro manual | Envío automático con un proveedor y confirmación por webhook |
| Backups fuera del servidor | Descarga manual del paquete | Volumen en NAS o copia programada a otro destino |

Los diagramas de esta carpeta muestran solo la columna «Implementado».

## Desvíos detectados entre la documentación y el código

| Documento | Dice | Código | Acción |
|---|---|---|---|
| L1 anterior | Mercado Pago y ARCA como sistemas externos conectados | No hay integración | Quitados de L1 |
| L2 anterior | Acceso remoto por WireGuard | No implementado | Quitado |
| L3 anterior | Backups con `node-cron` | `setTimeout` y `setInterval` en `backups.scheduler.ts` | Corregido |
| L3 anterior | Sin reportes, importación, recordatorios ni caja | Existen | Agregados en sus grupos |
| L2 anterior | Destino de backups como sistema externo | Volumen del mismo servidor | Modelado como almacén |
| `docs/architecture.md` | `route → controller → service → repository (Prisma)` en cada módulo | Ver «Cómo están organizados los módulos» | Corregido en arquitectura; no se cambió el código |

## Generar los SVG

Requisitos: Java 11 o superior y `plantuml.jar` 1.2023 o posterior, que incluye la biblioteca estándar `<C4/...>` usada en los `!include`, por lo que no hace falta Internet al renderizar.

Desde `docs/c4`, con el jar descargado de la página oficial de PlantUML. El nombre de cada SVG sale del `@startuml`, así que después hay que renombrarlo como su fuente (`l1-contexto.svg`, `l2-contenedores.svg`, `l3-componentes-backend.svg`, `deployment-lan.svg`, `dynamic-payment.svg`):

```bash
java -jar plantuml.jar -tsvg *.puml
```

Para revisar la sintaxis sin generar imágenes:

```bash
java -jar plantuml.jar -checkonly *.puml
```

Después de generar, abrir cada SVG y revisar que no haya textos superpuestos; si el L3 queda ancho, cambiar `LAYOUT_TOP_DOWN()` por `LAYOUT_LEFT_RIGHT()`. Commitear los SVG junto con sus fuentes para que nunca queden de versiones distintas.

## Lista de comprobación

- [ ] Cada persona, sistema y contenedor del dibujo tiene evidencia en el repositorio.
- [ ] Ningún sistema externo figura como conectado si solo existe un campo manual.
- [ ] Los nombres coinciden entre niveles: «Interfaz web», «Servidor web», «Proxy HTTPS», «API y procesos», «Base de datos», «Archivos clínicos», «Backups».
- [ ] Cada relación indica dirección, propósito y mecanismo.
- [ ] El despliegue tiene los mismos puertos, servicios y volúmenes que `docker-compose.yml`.
- [ ] Los SVG se regeneraron con los fuentes del mismo commit.

## Al agregar un módulo

1. Ubicarlo en uno de los grupos del L3 según su dominio; crear un grupo nuevo solo si no encaja en ninguno.
2. Si agrega un almacén (por ejemplo, otra carpeta) o una integración real, sumarlo al L2 y, si la integración sale del servidor, al L1.
3. Si cambia puertos, servicios o volúmenes, actualizar el diagrama de despliegue.
4. Agregar sus flujos al inventario de [../flows/README.md](../flows/README.md).
5. Regenerar los SVG y revisar esta lista.
