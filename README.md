# Sistema de Gestión Odontológica

Prototipo funcional de un sistema de gestión para consultorios odontológicos pequeños y medianos de Argentina: pacientes, agenda, historia clínica, odontograma, cobros, coberturas, auditoría y backups.

Estado: en desarrollo. Hoy incluye la base técnica (backend, frontend, base de datos, proxy con TLS, CI y documentación de diseño).

## Requisitos

- Docker con Compose.
- Node.js 22 o superior (solo para desarrollo fuera de Docker).

## Levantar todo con Docker

```bash
cp .env.example .env
# cambiar POSTGRES_PASSWORD (y DATABASE_URL para que coincida)
docker compose up -d --build
```

Abrir <https://localhost>. El proxy usa una CA interna, por eso el navegador va a advertir el certificado hasta que se confíe en ella (ver [deployment](docs/deployment.md)).

En el primer ingreso se muestra el asistente de configuración inicial; el código que pide aparece en el registro del backend (`docker compose logs backend | grep codigo`).

- Estado del backend: <https://localhost/api/health>
- Documentación de la API: <https://localhost/api/docs>

## Desarrollo

Base de datos en Docker, backend y frontend en la máquina:

```bash
docker compose up -d postgres

cd backend
npm ci
npm run db:deploy
npm run dev            # http://localhost:4000

cd ../frontend
npm ci
npm run dev            # http://localhost:3000
```

En desarrollo, Next reenvía `/api` al backend.

Ver también la [demo mínima reproducible](docs/demo/README.md), los [flujos por rol](docs/flows/README.md) y la [guía C4](docs/c4/guide.md). La instalación completa en Ubuntu nuevo sigue pendiente de validación.

Para cargar la demo ampliada (30 pacientes con fecha de nacimiento, turnos, notas, prestaciones, pagos, coberturas y planes de tratamiento sintéticos) en una instalación recién configurada y vacía:

```bash
cd backend
npm run demo:seed
```

La demo activa el módulo de coberturas y carga convenios, afiliaciones, una liquidación en borrador, cotización USD, mensajes del equipo y hallazgos del odontograma. Es una carga alternativa a la demo mínima: cada una necesita su propia instalación vacía. Repetirla después de cargar pacientes se rechaza; un fallo intermedio puede dejar datos parciales y requiere revisar el error antes de preparar otro entorno ficticio. No ejecutar ambos seeds simultáneamente.

Los archivos clínicos se guardan en `FILES_DIR` (por defecto `backend/data/files` en desarrollo y un volumen de Docker en producción), con el menor límite entre Configuración y el tope `FILE_MAX_MB` del servidor.

Para instalar en un servidor Ubuntu del consultorio, ver [docs/deployment.md](docs/deployment.md) (incluye el script `infra/deploy/install.sh`).

Los backups van a `BACKUP_DIR` (en Docker, el volumen `backups`, separado de los datos). La frecuencia, la hora y la retención del automático se configuran mediante la API administrativa (`PUT /api/organization/settings`) (por defecto, diario a las 3); `BACKUP_SCHEDULE=off` lo apaga en todo el servidor. Generar y restaurar necesita `pg_dump` y `pg_restore` de PostgreSQL 16: la imagen de Docker los trae; fuera de Docker se indica la carpeta con `PG_BIN_DIR`.

El comando crea tres usuarios de demostración, imprime su clave al terminar y se niega a correr con `NODE_ENV=production`. La imagen de producción no incluye estos datos.

### Calidad

Desde `backend/` y `frontend/`:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Los tests de integración del backend crean y usan una base propia (`<nombre>_test`) en el mismo servidor de `DATABASE_URL`, por lo que no tocan los datos de desarrollo.

### Pruebas end-to-end

Desde `frontend/`, con Docker disponible:

```bash
npx playwright install chromium
npm run e2e
```

Levantan su propio stack de Compose (proyecto `sgo-e2e`, puertos 8443 y 8080, base descartable) y lo eliminan al terminar; no afectan al stack de desarrollo. Con `E2E_KEEP_STACK=1` se conserva para inspeccionarlo.

### API

- `npm run openapi:export` (backend) regenera `docs/openapi.yaml`.
- `npm run api:types` (frontend) regenera los tipos a partir de ese documento.

La CI verifica que ambos estén al día.

## Flujo de trabajo

Los cambios se revisan en PRs desde ramas de trabajo. Las ramas de frontend y documentación pueden apuntar a la rama de la que dependen hasta integrar sus APIs. Se conservan los autores y referencias de origen de los cambios importados. La integración y publicación requieren revisión del conjunto definitivo.

Antes de cada commit:

```bash
node infra/checks/review.mjs
```

Verifica que no haya comentarios, código muerto (`knip`), duplicación (`jscpd`), datos falsos ni salidas de depuración en `src`. Después, lint, typecheck, tests y build en `backend/` y `frontend/`.

El código no lleva comentarios: ni en fuentes ni en configuración. Los archivos generados se limpian solos:

- `npm run api:types` (frontend) ya quita los comentarios de los tipos.
- Las migraciones se crean con `npm run db:new` (en `backend/`), que genera el SQL sin aplicarlo y le quita los comentarios; después se aplica con `npm run db:migrate`.

Antes de integrar código que llega de otra persona se revisa el diff y se corre la suite completa.

## Estructura

```text
backend/    API REST (Node.js, Express, Prisma)
frontend/   interfaz web (Next.js)
infra/      configuración del proxy
docs/       arquitectura, C4, flujos, demo, modelo de datos, OpenAPI, deployment
```

## Licencia

MIT. Ver [LICENSE](LICENSE).
