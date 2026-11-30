# Operación: auditoría, backups y conexión

Flujos FLOW-40 a FLOW-44. Índice general en [README.md](README.md).

## Estados del backup

```mermaid
stateDiagram-v2
  direction LR
  [*] --> RUNNING: Generar ahora — o programador
  RUNNING --> SUCCEEDED: pg_dump + archivos + — manifest con SHA-256
  RUNNING --> FAILED: error o reinicio — del backend
  SUCCEEDED --> [*]: retención lo elimina — cuando sobra
```

```mermaid
flowchart TB
  P([Programador del backend — cada 5 minutos]) --> Q{¿Pausado o — BACKUP_SCHEDULE=off?}
  Q -- Sí --> Z[No hace nada]
  Q -- No --> R[Calcula el último horario — según frecuencia, hora y día]
  R --> S{¿Hay éxito o tres intentos — en el horario actual?}
  S -- Sí --> Z
  S -- No --> T[Genera el backup] --> U[Aplica la retención — diarios, semanales, manuales]
  A([Admin: Generar backup ahora]) --> T
  A2([Admin: Restaurar]) --> V{¿Escribió RESTAURAR, — checksum y versión de — esquema coinciden?}
  V -- No --> W[Rechazado]
  V -- Sí --> X[Mantenimiento: el resto — de los pedidos recibe 503]
  X --> Y[pg_restore en una transacción, — reemplazo de archivos, — verificación de conteos]
  Y --> Y2{¿Conteos y archivos correctos?}
  Y2 -- Sí --> OK[Reinserta sesión del admin y reabre]
  Y2 -- No --> FAIL[Mantenimiento persistente y reintento del mismo paquete]
```

## FLOW-40 Auditoría

| Campo | Detalle |
|---|---|
| Objetivo | Saber quién hizo qué, a quién y cuándo. |
| Actor | `audit:read` (admin). |
| Controles | `/admin/audit`: «Desde», «Hasta», «Acción», **Filtrar**, lista paginada de a 50. Cada fila muestra la acción, a quién o a qué afectó en palabras (paciente, turno con fecha, práctica, usuario, cobertura), los detalles traducidos, el autor y la fecha. |
| Reglas | La tabla es de solo agregado: un trigger rechaza `UPDATE` y `DELETE`. No guarda contraseñas, tokens ni contenido clínico; el sujeto se resuelve al leer, por identificador. Para los eventos clínicos, el admin ve sobre qué paciente fue (por ejemplo, «Historia clínica de …») pero nunca el contenido. |
| Endpoint | `GET /api/audit?from=&to=&action=&page=&pageSize=`. |
| Entidades | `AuditLog` (lectura) y las entidades referidas para describir el sujeto. |
| Código y pruebas | `backend/src/modules/audit/*` (`audit.query.ts`), `frontend/src/lib/audit.ts`; `audit.test.ts`, `auditLog.test.ts` («cada evento dice en palabras a quien afecta…»), `frontend/test/coverage-audit.test.ts`, E2E 11. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-41 Backups manuales y automáticos

| Campo | Detalle |
|---|---|
| Objetivo | Tener copias completas y recuperables de la base y de los archivos clínicos. |
| Actores | `backups:manage` (admin) y el programador dentro del proceso del backend (`setTimeout` y `setInterval`, sin dependencias externas). |
| Controles | `/admin/backups`: **Generar backup ahora**; tarjeta **Backup automático** (FLOW-12); cifras «Último backup completo», «Próximo automático», «Estado»; lista con **Descargar** y **Restaurar**. La lista se actualiza sola mientras hay un backup en curso. |
| Contenido | Un `.tar` con `pg_dump` en formato custom, `files.tar` con los archivos clínicos y `manifest.json` con conteos, versión del esquema y SHA-256; más un registro `.json` en `BACKUP_DIR` (volumen `backups`, distinto del de datos). El historial vive en ese volumen para sobrevivir a una restauración. |
| Reglas | Se niega a generar si el cliente de PostgreSQL no es la misma versión mayor que el servidor (`PG_VERSION_MISMATCH`). Retención configurable (por defecto 7 diarios, 4 semanales y 10 manuales), aplicada después de cada backup exitoso. Un solo backup o restauración a la vez (409 `BACKUP_BUSY`). El programador revisa cada 5 minutos si el último horario ya tiene su backup; admite como máximo tres intentos totales por horario, contando fallos de preparación, y después espera al siguiente. La retención conserva los registros del horario actual para impedir intentos extra, incluso tras un backup manual. |
| Endpoints | `GET /api/backups`, `GET /api/backups/status`, `POST /api/backups`, `GET /api/backups/{id}/download`. |
| Entidades | Archivos en `BACKUP_DIR`; auditoría `BACKUP_STARTED`, `BACKUP_COMPLETED`, `BACKUP_FAILED`. |
| Código y pruebas | `backend/src/modules/backups/*` (`backups.scheduler.ts`, `domain/retention.ts`, `domain/schedule.ts`), `organizations/domain/settings.ts` (`backupSlots`); `unit/backupRetention.test.ts`, `unit/backupSchedule.test.ts`, `unit/reminderMessage.test.ts` (horarios), `backups.test.ts`, E2E 11. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-42 Restauración y modo mantenimiento

| Campo | Detalle |
|---|---|
| Objetivo | Volver el sistema al estado de un backup. |
| Actor | `backups:manage`. |
| Controles | Lista › **Restaurar** › diálogo «Restaurar backup» con la advertencia «Esto reemplaza todos los datos actuales» y «Escribí RESTAURAR para confirmar». |
| Pasos | 1) Verifica checksum y versión del esquema. 2) Activa mantenimiento: todos los demás pedidos reciben 503 `MAINTENANCE`. 3) `pg_restore --single-transaction --clean`. 4) Reemplaza los archivos clínicos. 5) Compara conteos con el manifest. 6) Verifica además los adjuntos, reinserta la sesión del admin que restauró y registra `BACKUP_RESTORED`. Si falla, conserva el mantenimiento incluso después de reiniciar y permite reintentar el mismo paquete; no se elimina el control persistente para forzar la reapertura. Ver [recuperación](../backup-recovery.md). Solo se admite una instancia de backend. |
| Efectos | Las sesiones creadas después del backup quedan invalidadas; la sesión del administrador que restaura se preserva. Los ajustes del consultorio, incluidos los de backup, vuelven a los del momento del backup. |
| Endpoint | `POST /api/backups/{id}/restore`. |
| Errores | 422 si el backup es de otra versión del esquema o el checksum no coincide; 409 si hay otra operación en curso. |
| Código y pruebas | `backups.service.ts` (`restoreBackup`), `middleware/maintenance.ts`; `backups.test.ts` (restauración real en la CI con PostgreSQL 16; se omite localmente sin `pg_dump`), E2E 11 (genera, carga un paciente, restaura y verifica que desapareció). |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-43 Indicador de conexión y estado del servicio

| Campo | Detalle |
|---|---|
| Objetivo | Que el usuario sepa si puede trabajar. |
| Actor | Cualquier usuario. |
| Controles | Pie del menú lateral (y del menú del celular): punto verde «Conectado al servidor», gris «Verificando conexión…», rojo «Servidor sin base de datos» o «Sin conexión con el servidor». Consulta cada 15 segundos sin renovar la actividad de la sesión. |
| Endpoint | `GET /api/health` (público): 200 `{status: ok, db: up}` o 503 `{status: degraded, db: down}`. |
| Código y pruebas | `backend/src/modules/health/*`, `frontend/src/components/layout/connection-status.tsx`, `components/api-status.tsx`; `health.test.ts`, `frontend/test/api-status.test.tsx`. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-44 Rechazo de accesos no autorizados por API

| Campo | Detalle |
|---|---|
| Objetivo | Que ningún permiso dependa de que la interfaz esconda un botón. |
| Actores | Sin sesión, rol sin permiso, usuario de otra sede, sesión con clave temporal, pedido sin CSRF. |
| Reglas | Cada ruta declara su política (pública, autenticada o permiso) y un test falla si alguna no lo hace. Escrituras: `Origin` igual al de la app y `X-CSRF-Token` de la sesión. Sin sesión: 401. Sin permiso: 403 `FORBIDDEN`. Módulo apagado: 403 `MODULE_DISABLED`. Clave temporal: 403 `PASSWORD_CHANGE_REQUIRED`. Turno de otra sede: 404 o lista vacía. Clínica: 403 para admin puro y recepción. |
| Casos reproducibles | Ver [../demo/manual-test-plan.md](../demo/manual-test-plan.md), sección de accesos negativos. |
| Código y pruebas | `backend/src/middleware/access.ts`, `csrf.ts`; `rbac.test.ts` (matriz de cada ruta por 5 actores y «deny by default»), `csrf.test.ts`, `isolation.test.ts`, E2E 01 («recepción no accede a la administración ni por la interfaz ni por la API») y 05 (403 clínico). |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |
