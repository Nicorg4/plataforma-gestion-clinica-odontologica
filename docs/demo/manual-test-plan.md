# Plan de pruebas manuales

Casos vinculados a los flujos de [../flows/README.md](../flows/README.md). Datos de [data-plan.md](data-plan.md), escenario cargado según [README.md](README.md).

## Criterio de estado

| Estado | Significa |
|---|---|
| PASS | Ejecutado y el resultado observado coincide con el esperado. La columna «Observado» dice cuándo, cómo y sobre qué versión. |
| FAIL | Ejecutado y no coincide. |
| BLOCKED | No se pudo ejecutar por una condición externa (se explica). |
| NOT RUN | Todavía no se ejecutó. Que exista una prueba automatizada no cambia este estado. |

No se trasladan PASS, tiempos ni observaciones del repositorio original. Este plan es una plantilla pendiente de ejecución humana en el destino; la evidencia automatizada del seed se registra por separado. Anotar SHA, entorno, fecha real y resultado al ejecutar cada caso.

## Historia principal

| ID | FLOW | Prioridad | Datos | Pasos | Resultado esperado | Observado | Estado | Evidencia |
|---|---|---|---|---|---|---|---|---|
| T-01 | FLOW-01 | Alta | Stack vacío | Instalación con el código del log | 201 y sesión del admin | — | NOT RUN | — |
| T-02 | FLOW-21 | Alta | P1, turno D 10:00 | Confirmar como RECEP | `CONFIRMED` | — | NOT RUN | — |
| T-03 | FLOW-25 | Alta | P1 | Nota vinculada al turno y corrección | Nota y corrección listadas; la original sin cambios | — | NOT RUN | — |
| T-04 | FLOW-27 | Media | P1 | Caries 16 O-D | Estado actual con 16 | — | NOT RUN | — |
| T-05 | FLOW-29 | Alta | P1 | Plan, ítem OBT 16, precio 30.000, aceptación | Plan `ACCEPTED` | — | NOT RUN | — |
| T-06 | FLOW-30, FLOW-24 | Alta | P1 | Marcar realizado y atendido | 1 turno sin cerrar y 1 ítem sin prestación en pendientes | — | NOT RUN | — |
| T-07 | FLOW-31 | Alta | P1 | Prestación del ítem | Saldo 30.000 | — | NOT RUN | — |
| T-08 | FLOW-32 | Alta | P1 | Pagos 10.000 y 25.000 | Saldo 20.000, luego 0 con 5.000 a favor | — | NOT RUN | — |
| T-09 | FLOW-24, FLOW-31 | Alta | P1 | Prestación RXP 12.000 con el turno | Saldo 12.000 | — | NOT RUN | — |
| T-10 | FLOW-32 | Alta | P1 | Uso de 5.000 de saldo a favor y pago de 7.000 | 7.000 y luego 0; a favor 0 | — | NOT RUN | — |
| T-11 | FLOW-36 | Alta | P3 | Limpieza con cobertura | Paciente 6.000, cobertura 14.000 | — | NOT RUN | — |
| T-12 | FLOW-37 | Alta | Obra Social Demo, D-5 a D | Armar, presentar, aprobar CON, debitar LIM a 12.000, pagar 19.000 | Reclamado 21.000; aprobado 19.000; debitado 2.000; `PAID` | — | NOT RUN | — |
| T-13 | FLOW-32, FLOW-33 | Media | P2 | US$ 10 a 1.000 | Saldo de P2 en 0 | — | NOT RUN | — |
| T-14 | FLOW-33 | Alta | Día D | Caja | Total 58.000; saldo a favor aplicado 5.000; efectivo 16.000, transferencia 25.000, tarjeta 7.000, US$ 10 | — | NOT RUN | — |
| T-15 | FLOW-39 | Media | D-5 a D | Reportes de cobranzas y prestaciones | Cobranzas 61.000; prestaciones paciente 61.000 y cobertura 21.000 | — | NOT RUN | — |
| T-16 | FLOW-41, FLOW-42 | Alta | Escenario después de T-15 | Backup, paciente marcador, PDF nuevo, restaurar | Backup `SUCCEEDED`; restauración 200; marcador ausente; archivos vuelven de 5 a 4; 1 evento de auditoría | — | NOT RUN | — |

## Interfaz y recorridos

| ID | FLOW | Prioridad | Pasos | Esperado | Observado | Estado | Evidencia |
|---|---|---|---|---|---|---|---|
| U-01 | FLOW-04 | Media | Primer ingreso de `nuevo.demo` y recorridos | Bienvenida con accesos rápidos; recorridos por pantalla una vez | — | NOT RUN | Cobertura automatizada por revisar |
| U-02 | FLOW-04 | Media | Ayuda en el menú lateral | Menú con «Recorrido de esta pantalla» y «Recorrido general» | — | NOT RUN | Cobertura automatizada por revisar |
| U-03 | FLOW-04 | Alta | Accesos rápidos según rol | Recepción: Nuevo turno y Nuevo paciente; odontólogo: Próximo | — | NOT RUN | Cobertura automatizada por revisar |
| U-04 | FLOW-06 | Media | Ordenar el menú | Flechas solo dentro de cada sección | — | NOT RUN | Cobertura automatizada por revisar |
| U-05 | FLOW-17 | Baja | Mensajes del equipo con más de 3 | Paginación de a 3 | — | NOT RUN | Cobertura automatizada por revisar |
| U-06 | FLOW-12 | Alta | Ajustes del consultorio: frecuencia y retención del backup | «Próximo automático» según la frecuencia | — | NOT RUN | Cobertura automatizada por revisar |
| U-07 | FLOW-12 | Media | Recordatorios a 2 días con mensaje propio | La bandeja abre en hoy + 2 y el aviso usa el texto | — | NOT RUN | Cobertura automatizada por revisar |
| U-08 | FLOW-38 | Alta | Paciente sin WhatsApp | «Llamar» y «Marcar avisado»; nunca «Reenviar» | — | NOT RUN | Cobertura automatizada por revisar |
| U-09 | FLOW-22 | Alta | Cambiar de profesional sobre un ausente oculto y arrastrar con práctica no habilitada | Lo permite; sin aviso de práctica | — | NOT RUN | Cobertura automatizada por revisar |
| U-10 | FLOW-14 | Media | Fecha de nacimiento: editar a mano y con calendario | El cursor no salta; selector de mes y año | — | NOT RUN | Cobertura automatizada por revisar |
| U-11 | FLOW-40 | Media | Auditoría legible | Sujeto en palabras, sin IDs | — | NOT RUN | Cobertura automatizada por revisar |
| U-12 | FLOW-41/42 | Alta | Backup, descarga y restauración desde la interfaz | Mantenimiento y datos restaurados | — | NOT RUN | Cobertura automatizada por revisar |
| U-13 | FLOW-19 | Media | Importar `pacientes-demo.csv` | 2 importados, 2 con error | — | NOT RUN | Cobertura automatizada por revisar |
| U-14 | FLOW-43 | Baja | Cortar el backend | Indicador rojo y recuperación | — | NOT RUN | Cobertura automatizada por revisar |
| U-15 | — | Media | Navegación en celular | Sin scroll horizontal | — | NOT RUN | Cobertura automatizada por revisar |
| U-16 | FLOW-20 | Alta | En «Nuevo turno», abrir el calendario de la fecha y apretar Escape | Se cierra solo el calendario; el formulario sigue abierto con lo cargado | — | NOT RUN | Cobertura automatizada por revisar |
| U-17 | FLOW-28 | Media | Bajar el máximo de archivo a 5 MB en Configuración y elegir un PDF de 6 MB | El formulario muestra «PDF, JPG o PNG de hasta 5 MB» y avisa antes de subir | — | NOT RUN | Cobertura automatizada por revisar |
| U-18 | FLOW-05 | Alta | Fijar la inactividad en 15 minutos, dejar la pestaña abierta sin tocarla 16 minutos y hacer clic en cualquier pantalla | Vuelve al ingreso | — | NOT RUN | Cobertura automatizada por revisar |
| U-19 | FLOW-05 | Baja | Con la sesión vencida, ingresar con otro usuario en la misma pestaña | No se ve ningún dato del usuario anterior | — | NOT RUN | Cobertura automatizada por revisar |
| U-20 | FLOW-16 | Baja | Ver «Alta en el sistema» y «Últimas prestaciones» de algo cargado después de las 21 h | Muestra el día local, no el siguiente | — | NOT RUN | Cobertura automatizada por revisar |
| U-21 | FLOW-12 | Baja | Editar el mensaje de recordatorios, guardar los datos del consultorio sin guardar el mensaje | El mensaje editado no se pierde | — | NOT RUN | Cobertura automatizada por revisar |
| U-22 | FLOW-37 | Baja | Liquidación con una sola prestación | Dice «1 prestación» | — | NOT RUN | Cobertura automatizada por revisar |

## Accesos negativos por API

Para ejecutarlos: iniciar sesión con `POST /api/auth/login` (cuerpo `{"username","password"}`, encabezado `Origin: https://localhost:9443`), tomar la cookie `sid` y el `csrfToken` de la respuesta y enviarlos en cada pedido (`Cookie` y `X-CSRF-Token`). No pegar cookies ni tokens en documentos ni capturas.

| ID | FLOW | Cuenta | Pedido | Esperado (contrato) | Observado | Estado |
|---|---|---|---|---|---|---|
| X-01 | FLOW-02 | — | `POST /api/auth/login` con clave errónea | 401 `INVALID_CREDENTIALS` | — | NOT RUN |
| X-02 | FLOW-14 | RECEP | `POST /api/patients` con DNI 99000001 | 409 `DUPLICATE_PATIENT` | — | NOT RUN |
| X-03 | FLOW-20 | RECEP | `POST /api/appointments` sobre el turno de Valentina | 409 `APPOINTMENT_CONFLICT` con el horario | — | NOT RUN |
| X-04 | FLOW-20 | RECEP | Turno a DR a las 15:00 | 422 `SCHEDULE_WARNINGS` | — | NOT RUN |
| X-05 | FLOW-14 | RECEP | `POST /api/patients` sin apellido | 400 `VALIDATION_ERROR` | — | NOT RUN |
| X-06 | FLOW-25, FLOW-44 | RECEP | `GET /api/patients/{P1}/clinical` | 403 `FORBIDDEN` | — | NOT RUN |
| X-07 | FLOW-25, FLOW-44 | ADMIN (puro) | `GET /api/patients/{P1}/clinical` | 403 `FORBIDDEN` | — | NOT RUN |
| X-08 | FLOW-28, FLOW-44 | ADMIN (puro) | `GET /api/patients/{P1}/files` | 403 `FORBIDDEN` | — | NOT RUN |
| X-09 | FLOW-05 | RECEP | `GET /api/auth/me` con la sesión inactiva 9 h (forzado en la base del stack de demo) | 401 `UNAUTHENTICATED` | — | NOT RUN |
| X-10 | FLOW-03 | NUEVO | `GET /api/patients` con clave temporal | 403 `PASSWORD_CHANGE_REQUIRED` | — | NOT RUN |
| X-11 | FLOW-31, FLOW-37 | RECEP | Anular la limpieza liquidada de P3 | 422 `IN_LIQUIDATION` | — | NOT RUN |
| X-12 | FLOW-31 | DRA | Anular una prestación | 403 `FORBIDDEN` | — | NOT RUN |
| X-13 | FLOW-32 | DRA | Registrar un cobro | 403 `FORBIDDEN` | — | NOT RUN |
| X-14 | FLOW-19 | RECEP | Vista previa de un CSV con dos columnas | 422 `INVALID_IMPORT_HEADER` | — | NOT RUN |
| X-15 | FLOW-28 | DRA | Subir `archivo-invalido.txt` | 415 `UNSUPPORTED_FILE` | — | NOT RUN |
| X-16 | FLOW-44 | — | `GET /api/patients` sin sesión | 401 | — | NOT RUN |
| X-17 | FLOW-44 | — | `POST /api/patients` sin `Origin` ni CSRF | 403 | — | NOT RUN |
| X-18 | FLOW-31 | RECEP | Anular una prestación registrada otro día | 403 `VOID_WINDOW_CLOSED` (solo el admin puede) | — | NOT RUN |
| X-19 | FLOW-21 | RECEP | `GET /api/appointments?branchId=<otra sede>` | Lista vacía | — | NOT RUN |
| X-20 | FLOW-13 | RECEP | `GET /api/coverages` con el módulo apagado | 403 `MODULE_DISABLED` | — | NOT RUN |
| X-21 | FLOW-20 | RECEP | 6 pares de `POST /api/appointments` simultáneos, cada par al mismo horario | 201 y 409 `APPOINTMENT_CONFLICT` en cada par | — | NOT RUN |
| X-22 | FLOW-38 | RECEP de otra sede | Generar, listar y marcar enviado un aviso de un turno de Sede Centro | Lista vacía, ningún aviso generado, 404 al marcar | — | NOT RUN |
| X-23 | FLOW-08 | ADMIN | `PATCH /api/branches/{centro}` con `active: false` teniendo turnos pendientes | 409 `BRANCH_HAS_APPOINTMENTS` | — | NOT RUN |
| X-24 | FLOW-32 | RECEP | Pagar de más, usar el saldo a favor en otra prestación y anular el primer pago | 409 `CREDIT_IN_USE` | — | NOT RUN |
| X-25 | FLOW-05 | RECEP | Con la última actividad hace 5 min, `GET /api/health` con la cookie y después `GET /api/auth/me` | La consulta de estado no renueva la actividad; la otra sí | — | NOT RUN |
| X-26 | FLOW-03 | DR | 11 `POST /api/auth/change-password` con la clave actual errónea | 10 × 422 y después 429 `TOO_MANY_ATTEMPTS` | — | NOT RUN |
| X-27 | FLOW-07 | ADMIN y un segundo admin | Cada uno le quita el rol al otro al mismo tiempo | Uno 200, el otro 409 `LAST_ADMIN`; queda 1 administrador | — | NOT RUN |
| X-28 | FLOW-19 | RECEP | Vista previa de un CSV de 2.000 filas (172 KB) | 200 con 2.000 filas válidas | — | NOT RUN |
| X-29 | FLOW-44 | — | Cabeceras de una pantalla y de la API | Pantallas: `X-Frame-Options: DENY` y `frame-ancestors 'none'`; API: las de helmet | — | NOT RUN |

## Control de instalación pendiente

Probar el instalador en Ubuntu Server nuevo y aislado: Docker/Compose/Buildx, permisos 600 del entorno, servicios saludables, migraciones, HTTPS confiable desde un cliente, setup, login y recuperación ficticia con backup/restauración. No sustituir este control por la demo local ni por CI.
