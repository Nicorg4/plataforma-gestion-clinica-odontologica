# Acceso, sesión y ayuda

Flujos FLOW-01 a FLOW-06. Índice general en [README.md](README.md).

```mermaid
flowchart TB
  S0([Abrir la app]) --> S1{GET /api/setup/status — ¿needsSetup?}
  S1 -- Sí --> S2[Asistente de instalación — 3 pasos] --> S3{¿Código válido?}
  S3 -- No --> S2
  S3 -- Sí --> S4[Organización, sede y admin — creados en una transacción] --> HOME
  S1 -- No --> L1[Iniciar sesión]
  L1 --> L2{¿Credenciales válidas?}
  L2 -- No --> L3[Mensaje genérico — mismo tiempo de respuesta] --> L4{¿Superó el límite — de intentos?}
  L4 -- Sí --> L5[429: esperar] --> L1
  L4 -- No --> L1
  L2 -- Sí --> L6{¿Clave temporal?}
  L6 -- Sí --> L7[Cambiar contraseña — la API rechaza todo lo demás] --> HOME
  L6 -- No --> HOME[Pantalla de inicio — elegida en preferencias]
  HOME --> T1{¿Primer ingreso?}
  T1 -- Sí --> T2[Recorrido de bienvenida] --> T3
  T1 -- No --> T3{¿Recorrido de esta — pantalla ya visto?}
  T3 -- No --> T4[Recorrido de la pantalla]
  T3 -- Sí --> USE[Uso normal]
  T4 --> USE
  USE --> O1{Salir, inactividad — o vencimiento}
  O1 --> L1
```

## FLOW-01 Instalación inicial

| Campo | Detalle |
|---|---|
| Objetivo | Dejar el sistema listo para usar: organización, primera sede y primer administrador. |
| Actor y permisos | Persona que instala, sin sesión. Solo funciona mientras no exista ninguna organización. |
| Entrada y precondiciones | Base migrada y vacía. El backend imprime en su log un código de un solo uso (`docker compose logs backend`, campo `codigo`). |
| Pantalla y controles | `/setup`. Paso **Organización**: «Código de instalación», «Nombre de la organización». Paso **Primera sede**: «Nombre de la sede», «Dirección (opcional)», «Teléfono (opcional)». Paso **Administrador**: «Nombre y apellido», «Usuario», «Contraseña», «Repetir contraseña». Botones **Siguiente**, **Atrás** y **Finalizar**. |
| Pasos y decisiones | 1) `/` consulta el estado y redirige a `/setup`. 2) Se completan los tres pasos. 3) Si el código no coincide, el backend rechaza y no crea nada. 4) Con éxito, la API devuelve la sesión del nuevo admin. |
| Endpoints y autorización | `GET /api/setup/status` (público). `POST /api/setup` (público, exige el código). |
| Entidades | Crea `Organization` (zona horaria `America/Argentina/Buenos_Aires`), `Branch`, `User` con rol `ADMIN`, `Session` y la entrada de auditoría `SETUP_COMPLETED`. |
| Estados | Instalación: sin configurar → configurada (irreversible). |
| Resultado | El admin queda logueado y entra al inicio con el recorrido de bienvenida (FLOW-04). Después, `/setup` redirige a `/login`. |
| Errores y restricciones | Código inválido o vencido; contraseña que no cumple la política (mínimo 10 caracteres, sin el usuario ni claves comunes); dos instalaciones simultáneas: solo una gana (índice único de organización). |
| Código y pruebas | `backend/src/modules/organizations/setup.*`, `frontend/src/app/setup/page.tsx`; `backend/test/integration/setup.test.ts`; E2E `01-usuarios-y-sesiones.spec.ts`. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-02 Ingreso y límite de intentos

| Campo | Detalle |
|---|---|
| Objetivo | Abrir una sesión con usuario y contraseña. |
| Actor y permisos | Cualquier usuario activo. |
| Entrada | `/login` (o cualquier ruta protegida sin sesión, que redirige ahí). |
| Pantalla y controles | «Usuario», «Contraseña», botón **Ingresar**. |
| Pasos y decisiones | 1) La API valida usuario (sin distinguir mayúsculas ni espacios al borde) y contraseña Argon2id. 2) Si falla, responde el mismo mensaje exista o no el usuario. 3) Superado el límite por usuario e IP (10 intentos cada 15 minutos por defecto) responde 429 sin bloquear la cuenta. 4) Con éxito crea la sesión y la cookie `sid`. |
| Endpoints y autorización | `POST /api/auth/login` (público, con límite de intentos). `GET /api/auth/me` devuelve usuario, permisos efectivos, módulos y token CSRF. |
| Entidades | `Session` (solo el hash del token), auditoría `LOGIN_SUCCESS` o `LOGIN_FAILED`. |
| Resultado | Redirige a `/cambiar-clave` si la clave es temporal (FLOW-03) o a la pantalla de inicio elegida (FLOW-06). |
| Errores | 401 credenciales inválidas o usuario dado de baja; 429 por intentos. |
| Código y pruebas | `backend/src/modules/auth/*`, `backend/src/middleware/rateLimit.ts`, `frontend/src/app/login/page.tsx`; `auth.test.ts`, `csrf.test.ts`, `frontend/test/login.test.tsx`, E2E 01. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-03 Clave temporal y cambio obligatorio

| Campo | Detalle |
|---|---|
| Objetivo | Que el usuario reemplace la clave que le dio un administrador antes de operar. |
| Actor | Usuario creado (FLOW-07) o con clave restablecida. |
| Entrada | Login exitoso con `mustChangePassword = true`. |
| Pantalla y controles | `/cambiar-clave`: «Contraseña actual», «Nueva contraseña», «Repetir nueva contraseña», botón **Guardar contraseña**; **Salir**. |
| Pasos | 1) El frontend redirige a `/cambiar-clave`. 2) Cualquier otro pedido a la API responde 403 `PASSWORD_CHANGE_REQUIRED`. 3) Al guardar, se cierran las demás sesiones del usuario. |
| Endpoints | `POST /api/auth/change-password` (sesión, permitido aun con cambio pendiente). |
| Entidades | `User.passwordHash`, `User.mustChangePassword`, `Session` (revoca las otras), auditoría `PASSWORD_CHANGED`. |
| Resultado | Pantalla de inicio y recorrido de bienvenida si es el primer ingreso. |
| Errores | Clave actual incorrecta; nueva clave débil o igual al usuario; no coinciden. Tras 10 intentos fallidos en 15 minutos, 429 `TOO_MANY_ATTEMPTS` (el mismo límite que el ingreso, contado por usuario), para que una sesión robada no sirva para adivinar la clave actual. |
| Código y pruebas | `frontend/src/app/cambiar-clave/page.tsx`, `auth.service.ts`; `users.test.ts` («la clave temporal permite entrar pero obliga a cambiarla»), E2E 01. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-04 Recorridos guiados y ayuda

| Campo | Detalle |
|---|---|
| Objetivo | Explicar cada pantalla resaltando sus elementos, sin manual aparte. |
| Actor | Cualquier usuario; los pasos dependen de sus permisos. |
| Entrada | Automática: el recorrido de bienvenida en el primer ingreso y el de cada pantalla la primera vez que se entra a ella. Manual: entrada **Ayuda** del menú lateral (o del menú del celular) › **Recorrido de esta pantalla** o **Recorrido general**. |
| Pantalla y controles | Cuadro con título, texto y **Anterior**, **Siguiente**, **Listo** o **Saltear**; tecla Escape para cerrar. Los pasos cuyo elemento no está visible se saltean. |
| Pasos | Bienvenida: menú, búsqueda global, accesos rápidos, usuario, indicador de conexión y Ayuda. Por pantalla: inicio, agenda, pacientes, ficha, caja, recordatorios, reportes, coberturas, liquidaciones, profesionales, configuración, usuarios, auditoría y backups (`frontend/src/lib/tours.ts`). |
| Endpoints | `POST /api/auth/onboarding/complete` al terminar la bienvenida; `PUT /api/auth/preferences` con `toursSeen` al terminar un recorrido de pantalla. |
| Entidades | `User.onboardingCompleted`, `User.preferences.toursSeen`. |
| Resultado | El recorrido no vuelve a aparecer solo para ese usuario, en ningún equipo. |
| Errores | Si falla el guardado, el recorrido permanece abierto con error y permite reintentar; no se marca como visto. |
| Código y pruebas | `frontend/src/components/layout/tour-host.tsx`, `guided-tour.tsx`, `lib/tours.ts`; `frontend/test/csv.test.ts y frontend/test/guided-tour.test.tsx`, E2E 01 (pasos «Bienvenido/a», «Menú», «Accesos rápidos»). |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-05 Sesión vencida, inactividad y salida

| Campo | Detalle |
|---|---|
| Objetivo | Cerrar sesiones que ya no deben seguir abiertas. |
| Actor | Cualquier usuario. |
| Reglas | Inactividad: lo configurado en Configuración › Consultorio: archivos y sesiones (por defecto 8 horas; FLOW-12). Vencimiento absoluto: 7 días. Baja del usuario, cambio de clave o «Cerrar sesiones» desde Usuarios: revocación inmediata. Cuenta como actividad cualquier pedido con la sesión, salvo la consulta de estado del servidor (`/api/health`) que el indicador de conexión hace cada 15 segundos. Al iniciar sesión, el frontend descarta los datos que hubieran quedado en memoria de una sesión anterior. |
| Controles | Botón **Salir** del encabezado. Si el servidor no confirma la salida, la sesión local se conserva y se muestra «No se pudo cerrar la sesión. Reintentá.» |
| Endpoints | `POST /api/auth/logout`. Cualquier pedido con sesión vencida responde 401. |
| Entidades | `Session.revokedAt`, `Session.lastSeenAt`, auditoría `LOGOUT`. |
| Resultado | El frontend vuelve a `/login`. |
| Código y pruebas | `backend/src/modules/auth/domain/session.ts`, `session.service.ts`, `frontend/src/hooks/use-session.ts`; `auth.test.ts`, `unit/session.test.ts`, `organizationSettings.test.ts` («una sesion inactiva mas que lo configurado se cierra», «el indicador de conexion no cuenta como actividad…»), `frontend/test/login.test.tsx`. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |

## FLOW-06 Preferencias del usuario

| Campo | Detalle |
|---|---|
| Objetivo | Adaptar la interfaz a cada persona, en cualquier equipo. |
| Actor | Cualquier usuario. |
| Pantalla y controles | `/settings`: **Tema** (sistema, claro, oscuro); **Menú y pantalla de inicio** (flechas «Subir …» y «Bajar …» dentro de cada sección del menú, «Pantalla al entrar», **Restablecer el orden**); **Agenda** («Vista inicial», «Desde», «Hasta», «Intervalo de la grilla», «Fines de semana»). |
| Decisiones | Cada sección del menú se ordena por separado: no se puede mover un ítem de Administración a la sección principal. No se pueden ocultar los sábados o domingos si algún profesional atiende ese día. |
| Endpoints | `PUT /api/auth/preferences` (sesión). |
| Entidades | `User.theme`, `User.preferences` (merge atómico en jsonb). |
| Resultado | Cambio inmediato en el menú y la agenda. |
| Errores | 422 `WEEKEND_IN_USE`, 422 `INVALID_AGENDA_HOURS`. |
| Código y pruebas | `frontend/src/app/(app)/settings/page.tsx`, `lib/nav.ts`; `auth.test.ts`, `frontend/test/nav.test.ts`, E2E 10. |
| Evidencia | Descrito por código; cobertura automatizada indicada arriba. Revisión humana pendiente. |
