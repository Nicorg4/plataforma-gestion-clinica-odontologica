import { randomBytes } from 'node:crypto'

const ORGANIZATION = 'Consultorio Demo Sonrisas'
const ZONE = 'America/Argentina/Buenos_Aires'

interface Options {
  origin: string
  adminUser: string
  adminPassword: string
  day: string
}

function options(): Options {
  const read = (flag: string) => {
    const index = process.argv.indexOf(flag)
    return index >= 0 ? process.argv[index + 1] : undefined
  }
  const origin = read('--origin') ?? process.env['DEMO_ORIGIN'] ?? 'https://localhost:9443'
  const adminUser = process.env['DEMO_ADMIN_USER'] ?? 'admin.demo'
  const adminPassword = process.env['DEMO_ADMIN_PASSWORD']
  const day = read('--day') ?? process.env['DEMO_DAY']
  if (!adminPassword) throw new Error('Falta DEMO_ADMIN_PASSWORD: la clave del administrador creado en la instalación inicial')
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error('Indicá el día de grabación con --day AAAA-MM-DD')
  const date = new Date(`${day}T12:00:00Z`)
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== day) throw new Error('El día no es una fecha válida')
  const weekday = date.getUTCDay()
  if (weekday === 0 || weekday === 6) throw new Error('El día de grabación tiene que ser de lunes a viernes')
  return { origin, adminUser, adminPassword, day }
}

function guardEnvironment(origin: string) {
  if (process.env['NODE_ENV'] === 'production') throw new Error('La demo no se carga con NODE_ENV=production')
  if (process.env['DEMO_ALLOW_WRITE'] !== 'isolated-fixtures') throw new Error('Falta DEMO_ALLOW_WRITE=isolated-fixtures: confirmá una instalación aislada sin datos reales')
  const url = new URL(origin)
  if (!['http:', 'https:'].includes(url.protocol) || !['localhost', '127.0.0.1'].includes(url.hostname) || url.username || url.password || url.origin !== origin) {
    throw new Error('La demo exige un origen local HTTP(S) sin credenciales, ruta ni query')
  }
  if (process.env['NODE_TLS_REJECT_UNAUTHORIZED'] === '0') throw new Error('No desactives TLS: usá NODE_EXTRA_CA_CERTS para la CA local')
}

type Call = <T>(method: string, path: string, body?: unknown) => Promise<T>

async function session(origin: string, username: string, password: string): Promise<Call> {
  const login = await fetch(`${origin}/api/auth/login`, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(15_000),
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })
  if (!login.ok) throw new Error(`No se pudo ingresar como ${username} (${login.status})`)
  const cookie = login.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ')
  const { csrfToken } = (await login.json()) as { csrfToken: string }
  return async <T>(method: string, path: string, body?: unknown): Promise<T> => {
    const res = await fetch(`${origin}${path}`, {
      method,
      redirect: 'error',
      signal: AbortSignal.timeout(15_000),
      headers: { Origin: origin, 'Content-Type': 'application/json', Cookie: cookie, 'X-CSRF-Token': csrfToken },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })
    if (!res.ok) throw new Error(`${method} ${path.split('?')[0]} respondió ${res.status}; la carga puede ser parcial, no la repitas sobre esa base`)
    const text = await res.text()
    return (text ? JSON.parse(text) : null) as T
  }
}

const at = (day: string, time: string) => new Date(`${day}T${time}:00-03:00`).toISOString()
const plusMinutes = (iso: string, minutes: number) => new Date(new Date(iso).getTime() + minutes * 60_000).toISOString()

function shiftBusinessDays(day: string, offset: number): string {
  const date = new Date(`${day}T12:00:00Z`)
  let moved = 0
  const step = offset < 0 ? -1 : 1
  while (moved < Math.abs(offset)) {
    date.setUTCDate(date.getUTCDate() + step)
    if (date.getUTCDay() !== 0 && date.getUTCDay() !== 6) moved++
  }
  return date.toISOString().slice(0, 10)
}

const password = () => `Demo-${randomBytes(9).toString('base64url')}`

async function main() {
  const opts = options()
  guardEnvironment(opts.origin)
  const admin = await session(opts.origin, opts.adminUser, opts.adminPassword)

  const organization = await admin<{ name: string; timezone: string }>('GET', '/api/organization')
  if (organization.name !== ORGANIZATION) throw new Error(`La organización se llama «${organization.name}»: la demo solo se carga en «${ORGANIZATION}»`)
  if (organization.timezone !== ZONE) throw new Error(`La zona horaria tiene que ser ${ZONE}`)
  const patients = await admin<{ total: number }>('GET', '/api/patients?status=all&page=1')
  if (patients.total > 0) throw new Error('La base ya tiene pacientes: la demo mínima solo se carga sobre una instalación recién configurada')

  const users = await admin<{ username: string }[]>('GET', '/api/users')
  const catalog = await admin<unknown[]>('GET', '/api/practices?status=all')
  const branches = await admin<{ id: string; name: string; active: boolean }[]>('GET', '/api/branches')
  const [branch] = branches
  if (users.length !== 1 || users[0]?.username !== opts.adminUser || catalog.length !== 0 || branches.length !== 1 || !branch?.active) {
    throw new Error('La demo exige solo el administrador inicial, una sede activa y ningún catálogo: la base puede estar parcialmente cargada')
  }
  const dayBefore = shiftBusinessDays(opts.day, -2)
  const weekBefore = shiftBusinessDays(opts.day, -5)
  const dayAfter = shiftBusinessDays(opts.day, 1)

  await admin('PUT', '/api/organization/modules', { coverages: true })
  await admin('POST', '/api/exchange-rates', { rate: '1000' })

  const practices: Record<string, { id: string }> = {}
  for (const [code, name, minutes, price] of [
    ['CON', 'Consulta', 30, '10000'],
    ['LIM', 'Limpieza dental', 30, '20000'],
    ['OBT', 'Obturación simple', 45, '30000'],
    ['RXP', 'Radiografía periapical', 15, '12000'],
    ['END', 'Endodoncia', 60, '60000'],
  ] as const) {
    practices[code] = await admin('POST', '/api/practices', { code, name, defaultDurationMinutes: minutes, basePrice: price })
  }

  const credentials: [string, string, string][] = []
  const createUser = async (username: string, displayName: string, roles: string[], finalPassword: string | null) => {
    const temporary = password()
    const user = await admin<{ id: string }>('POST', '/api/users', { username, displayName, password: temporary, roles, branchIds: [branch.id] })
    if (finalPassword) {
      const own = await session(opts.origin, username, temporary)
      await own('POST', '/api/auth/change-password', { currentPassword: temporary, newPassword: finalPassword })
      credentials.push([username, finalPassword, 'definitiva'])
    } else {
      credentials.push([username, temporary, 'temporal: se cambia en el primer ingreso'])
    }
    return user
  }
  await createUser('recepcion.demo', 'Rosa Ramírez', ['RECEPTIONIST'], password())
  const laura = await createUser('dra.mendez', 'Dra. Laura Méndez', ['DENTIST'], password())
  const pablo = await createUser('dr.ortiz', 'Dr. Pablo Ortiz', ['DENTIST'], password())
  await createUser('nuevo.demo', 'Nicolás Vera', ['RECEPTIONIST'], null)

  const profiles = await admin<{ id: string; userId: string }[]>('GET', '/api/professionals')
  const profileOf = async (userId: string, license: string) => {
    await admin('PUT', `/api/professionals/${userId}`, { licenseNumber: license, color: userId === laura.id ? 'teal' : 'violet' })
    const all = await admin<{ id: string; userId: string }[]>('GET', '/api/professionals')
    const found = all.find((p) => p.userId === userId) ?? profiles.find((p) => p.userId === userId)
    if (!found) throw new Error('No se encontró el perfil profesional')
    return found.id
  }
  const lauraProfile = await profileOf(laura.id, 'MP-1001')
  const pabloProfile = await profileOf(pablo.id, 'MP-1002')
  const weekdays = [1, 2, 3, 4, 5]
  await admin('PUT', `/api/professionals/${lauraProfile}/availability/rules`, {
    rules: weekdays.map((weekday) => ({ branchId: branch.id, weekday, start: '09:00', end: '18:00' })),
  })
  await admin('PUT', `/api/professionals/${pabloProfile}/availability/rules`, {
    rules: weekdays.map((weekday) => ({ branchId: branch.id, weekday, start: '09:00', end: '13:00' })),
  })

  const providers = await admin<{ id: string; plans: { id: string; name: string }[] }>('POST', '/api/coverages/providers', {
    name: 'Obra Social Demo',
    kind: 'OBRA_SOCIAL',
  })
  const withPlan = await admin<{ plans: { id: string; name: string }[] }>('POST', `/api/coverages/providers/${providers.id}/plans`, { name: 'Plan 100', code: '100' })
  const plan = withPlan.plans.find((p) => p.name === 'Plan 100')
  if (!plan) throw new Error('No se creó el plan')
  await admin('POST', `/api/coverages/plans/${plan.id}/agreements`, {
    validFrom: weekBefore,
    notes: 'Convenio sintético para la demo',
    items: [
      { practiceId: practices['CON']?.id, insurerAmount: '7000', patientCopay: '3000', requiresAuthorization: false },
      { practiceId: practices['LIM']?.id, insurerAmount: '14000', patientCopay: '6000', requiresAuthorization: false },
      { practiceId: practices['END']?.id, insurerAmount: '50000', patientCopay: '10000', requiresAuthorization: true },
    ],
  })

  const reception = await session(opts.origin, 'recepcion.demo', credentials[0]?.[1] ?? '')
  const patient = (firstName: string, lastName: string, documentNumber: string, birthDate: string, phone: string, phoneHasWhatsapp: boolean, email: string | null) =>
    reception<{ id: string }>('POST', '/api/patients', { firstName, lastName, documentType: 'DNI', documentNumber, birthDate, phone, phoneHasWhatsapp, email, address: null })
  const martina = await patient('Martina', 'Quiroga', '99000001', '1990-04-12', '11 5555-0101', true, 'martina.quiroga@example.com')
  const julian = await patient('Julián', 'Benítez', '99000002', '1985-09-03', '11 5555-0102', true, null)
  const sofia = await patient('Sofía', 'Ledesma', '99000003', '1978-01-25', '11 5555-0103', true, 'sofia.ledesma@example.com')
  const tomas = await patient('Tomás', 'Aguirre', '99000004', '1962-11-30', '11 4000-0404', false, null)
  const valentina = await patient('Valentina', 'Sosa', '99000005', '2001-06-18', '11 5555-0105', true, null)

  await reception('POST', `/api/patients/${sofia.id}/coverages`, { planId: plan.id, affiliateNumber: 'DEMO-0003', validFrom: weekBefore, primary: true })

  const appointment = (patientId: string, professionalId: string, practice: string, day: string, time: string, minutes: number) =>
    reception<{ id: string }>('POST', '/api/appointments', {
      patientId,
      professionalId,
      branchId: branch.id,
      practiceId: practices[practice]?.id,
      startsAt: at(day, time),
      endsAt: plusMinutes(at(day, time), minutes),
    })

  const julianPast = await appointment(julian.id, lauraProfile, 'CON', weekBefore, '10:00', 30)
  const sofiaPast = await appointment(sofia.id, lauraProfile, 'CON', dayBefore, '10:00', 30)
  const lauraSession = await session(opts.origin, 'dra.mendez', credentials[1]?.[1] ?? '')
  for (const id of [julianPast.id, sofiaPast.id]) await lauraSession('POST', `/api/appointments/${id}/status`, { status: 'ATTENDED' })
  await reception('POST', `/api/patients/${julian.id}/services`, {
    practiceId: practices['CON']?.id,
    professionalId: lauraProfile,
    appointmentId: julianPast.id,
    performedAt: at(weekBefore, '10:30'),
  })
  await reception('POST', `/api/patients/${sofia.id}/services`, {
    practiceId: practices['CON']?.id,
    professionalId: lauraProfile,
    appointmentId: sofiaPast.id,
    performedAt: at(dayBefore, '10:30'),
  })
  await reception('POST', `/api/patients/${sofia.id}/payments`, { lines: [{ amount: '3000', method: 'CASH' }], receivedAt: at(dayBefore, '10:40') })

  await appointment(martina.id, lauraProfile, 'CON', opts.day, '10:00', 30)
  await appointment(sofia.id, lauraProfile, 'LIM', opts.day, '11:00', 30)
  await appointment(tomas.id, pabloProfile, 'CON', dayAfter, '09:30', 30)
  await appointment(valentina.id, lauraProfile, 'LIM', dayAfter, '10:00', 30)
  await reception('POST', `/api/patients/${julian.id}/notes`, { content: 'Debe la consulta de la semana pasada: recordarle al llegar.' })

  console.log('')
  console.log(`Demo mínima cargada en ${opts.origin} para el día D = ${opts.day} (D-2 = ${dayBefore}, D-5 = ${weekBefore}, D+1 = ${dayAfter}).`)
  console.log('Claves de los usuarios (guardalas fuera del repositorio y no las muestres en la grabación):')
  for (const [username, secret, kind] of credentials) console.log(`  ${username}: ${secret} (${kind})`)
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : 'Falló la carga de demostración')
  process.exit(1)
})
