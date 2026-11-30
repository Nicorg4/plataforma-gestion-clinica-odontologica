# Demo reproducible con datos ficticios

Adaptado de [52c593bc30c9284bcc1e85e86f38572c0e935abc](https://github.com/waterzone1/sistema-gestion-odontologica/commit/52c593bc30c9284bcc1e85e86f38572c0e935abc), de Baltasar Turanza, para las funciones del destino en `93f0ddb00085f49c19bd2d9280ea661d16765f79`. Ver [datos e importes](data-plan.md), [guion](recording-script.md), [plan manual](manual-test-plan.md) y [flujos](../flows/README.md).

La demo no acredita instalación en Ubuntu nuevo, revisión humana ni validación para release. No se heredan las mediciones o PASS del original. Documentos y teléfonos son valores sintéticos: no enviar WhatsApp ni llamar a esos números. Para comunicaciones reales usar un destino propio autorizado.

## Preparar un entorno aislado

Requisitos: Node >=22.12, `npm ci` en backend; PostgreSQL 16 para desarrollo, o Docker con Compose y Buildx para el stack completo. No usar datos reales. El seed exige organización **Consultorio Demo Sonrisas**, zona `America/Argentina/Buenos_Aires`, solo el administrador inicial, una sede activa, ningún paciente (incluidos archivados) y catálogo vacío. El nombre de la organización no garantiza por sí solo el aislamiento.

Ejemplo de Compose desde la raíz, con entorno privado y proyecto propio. Verificar que no exista ya ese proyecto y que los puertos estén libres; no reutilizar volúmenes ajenos:

```bash
umask 077
DEMO_ENV=$(mktemp /tmp/sgo-demo-env.XXXXXX)
node --input-type=module - "$DEMO_ENV" <<'JS'
import { randomBytes } from 'node:crypto'
import { writeFileSync } from 'node:fs'
writeFileSync(process.argv[2], [
  'POSTGRES_USER=sgo', 'POSTGRES_DB=sgo',
  `POSTGRES_PASSWORD=${randomBytes(24).toString('hex')}`,
  'POSTGRES_PORT=56432', 'HTTP_PORT=8081', 'HTTPS_PORT=9443',
  'SITE_ADDRESS=localhost', 'PUBLIC_ORIGIN=https://localhost:9443',
].join('\n') + '\n', { mode: 0o600 })
JS
docker compose --env-file "$DEMO_ENV" -p sgo-demo-b5 up -d --build --wait
docker compose --env-file "$DEMO_ENV" -p sgo-demo-b5 logs backend
```

Comprobar que el shell no tenga variables exportadas de otro stack: tienen prioridad sobre `DEMO_ENV`. Conservar ese archivo privado mientras se use el proyecto. No publicar códigos de setup ni secretos del log.

Abrir `https://localhost:9443`, completar el asistente con organización **Consultorio Demo Sonrisas**, sede **Sede Centro**, admin `admin.demo` y una clave nueva de al menos 10 caracteres, sin el usuario. Confiar la CA en el navegador según [deployment.md](../deployment.md) y copiarla para Node, sin desactivar TLS:

```bash
docker compose --env-file "$DEMO_ENV" -p sgo-demo-b5 cp proxy:/data/caddy/pki/authorities/local/root.crt /tmp/sgo-demo-root.crt
```

Alternativamente usar API de desarrollo HTTP enlazada solo a `127.0.0.1`, con su propia base migrada y carpetas de archivos/backups vacías. `APP_ORIGIN` debe coincidir exactamente con `--origin`. Esta alternativa no comprueba proxy, HTTPS ni instalador.

## Cargar el mínimo

Desde `backend/`, elegir un día hábil D válido. No cambiar el reloj. El comando no lee `.env` ni conecta directamente a PostgreSQL: escribe por API con permisos, validaciones y auditoría reales.

```bash
read -r -s -p 'Clave de admin.demo: ' DEMO_ADMIN_PASSWORD
export DEMO_ADMIN_PASSWORD
DEMO_ALLOW_WRITE=isolated-fixtures NODE_EXTRA_CA_CERTS=/tmp/sgo-demo-root.crt npm run demo:minimal -- --origin https://localhost:9443 --day 2026-11-30
unset DEMO_ADMIN_PASSWORD
```

Rechaza `NODE_ENV=production` en el proceso del seed, falta de confirmación `DEMO_ALLOW_WRITE=isolated-fixtures`, origen externo o con credenciales/ruta/query, redirecciones HTTP y `NODE_TLS_REJECT_UNAUTHORIZED=0`. No puede detectar si un servidor local apunta a datos reales: preparar antes el aislamiento.

Crea 4 usuarios, 5 prácticas, 5 pacientes, 6 turnos, 2 prestaciones, un cobro de coseguro y un mensaje interno; activa coberturas y carga convenio/cotización. No precarga la historia principal clínica. Imprime claves aleatorias al terminar: conservarlas fuera del repositorio y de grabaciones. Una queda temporal; las otras tres se cambian por API.

**No es idempotente ni atómico entre endpoints.** Repetir tras el éxito se rechaza antes de crear datos de negocio adicionales (el login sí genera sesión/auditoría). Un fallo puede dejar carga parcial. El control de usuarios/catálogo detecta preparaciones anteriores al primer paciente. Conservar el error y preparar otra instalación ficticia vacía; no reintentar a ciegas ni ejecutar dos seeds simultáneos. No hay limpieza automática destructiva.

## Comprobar y recorrer

| Control | Resultado esperado |
|---|---|
| `/api/health` | `status: ok`, `db: up` |
| Recepción: pacientes | 5; Julián debe 10.000; Martina y Sofía sin deuda |
| Agenda D | Martina 10:00, Sofía 11:00 con Dra. Méndez |
| Agenda D+1 hábil | Tomás con Dr. Ortiz, Valentina con Dra. Méndez |
| Cobertura de Sofía | Consulta: 3.000 pagados, 7.000 a liquidar |
| Usuarios | `nuevo.demo` debe cambiar clave; admin puro/recepción sin clínica |

Usar un perfil de navegador por cuenta. Búsqueda global y acciones rápidas conviven; Próximo paciente depende de la hora actual y descarta turnos terminados. En recordatorios elegir D+1 hábil: la anticipación configurada suma días calendario y puede proponer otro día.

Seguir el guion y la [conciliación de importes](data-plan.md). CSV: dos filas válidas y dos inválidas/duplicadas; adjuntos: PNG/PDF válidos y TXT rechazado. Abrir WhatsApp no acredita entrega; envío y confirmación se registran a mano.

## Repetir y recuperar

Preferir otra instalación ficticia vacía con proyecto, puertos y volúmenes exclusivos. Una instantánea mediante backup después del seed permite repetir parte del recorrido; incluye sesiones, preferencias y archivos. Las sesiones posteriores al backup dejan de valer al restaurar.

Restaurar al final, con **una sola instancia de backend**. Si falla, el mantenimiento persiste al reiniciar: seguir [backup-recovery.md](../backup-recovery.md) y reintentar el mismo paquete sin borrar el control. Los backups viven por defecto en el mismo disco; para protección física hacen falta otro medio y copia externa protegida.
