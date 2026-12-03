import { execFile } from 'node:child_process'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { promisify } from 'node:util'
import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { buildApp, PASSWORD, resetDb, SETUP_TOKEN, testDb } from '../helpers.js'

const execute = promisify(execFile)
const db = testDb()
let server: ReturnType<typeof createServer>
let origin: string

async function runSeed(overrides: NodeJS.ProcessEnv = {}, day = '2026-11-30', target = origin) {
  return execute(process.execPath, ['--import', 'tsx', 'prisma/demo/minimal.ts', '--origin', target, '--day', day], {
    env: { ...process.env, NODE_ENV: 'test', DEMO_ADMIN_PASSWORD: PASSWORD, DEMO_ALLOW_WRITE: 'isolated-fixtures', ...overrides },
    timeout: 30_000,
  })
}

beforeEach(async () => {
  await resetDb(db)
  server = createServer()
  await new Promise<void>((resolve) => { server.listen(0, '127.0.0.1', resolve) })
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Sin puerto local para demo')
  origin = `http://127.0.0.1:${address.port}`
  server.on('request', buildApp(db, { appOrigin: origin }))
  await request(server).post('/api/setup').set('Origin', origin).send({
    setupToken: SETUP_TOKEN,
    organization: { name: 'Consultorio Demo Sonrisas' },
    branch: { name: 'Sede Centro' },
    admin: { username: 'admin.demo', displayName: 'Ana Torres', password: PASSWORD },
  }).expect(201)
})

afterEach(async () => {
  server.closeAllConnections()
  await new Promise<void>((resolve, reject) => { server.close((error) => error ? reject(error) : resolve()) })
})

describe('demo mínima por API sobre PostgreSQL', () => {
  it('carga datos ficticios conciliados y rechaza la repetición sin duplicar negocio', async () => {
    await runSeed()
    expect(await db.user.count()).toBe(5)
    expect(await db.practice.count()).toBe(5)
    expect(await db.patient.count()).toBe(5)
    expect(await db.appointment.count()).toBe(6)
    expect(await db.performedService.count()).toBe(2)
    expect(await db.payment.count()).toBe(1)
    expect(await db.clinicalEntry.count()).toBe(0)
    expect(await db.user.count({ where: { mustChangePassword: true } })).toBe(1)
    const services = await db.performedService.findMany({ include: { patient: true } })
    expect(services.find((s) => s.patient.documentNumber === '99000002')?.price.toFixed(2)).toBe('10000.00')
    const covered = services.find((s) => s.patient.documentNumber === '99000003')
    expect(covered?.price.toFixed(2)).toBe('3000.00')
    expect(covered?.coverageAmount.toFixed(2)).toBe('7000.00')
    const payment = await db.payment.findFirstOrThrow({ include: { allocations: true } })
    expect(payment.amount.toFixed(2)).toBe('3000.00')
    expect(payment.allocations[0]?.serviceId).toBe(covered?.id)
    expect((await db.organization.findFirstOrThrow()).coveragesEnabled).toBe(true)
    await expect(runSeed()).rejects.toThrow('La base ya tiene pacientes')
    expect(await db.user.count()).toBe(5)
    expect(await db.patient.count()).toBe(5)
    expect(await db.payment.count()).toBe(1)
    const cookieLogin = await request(server).post('/api/auth/login').set('Origin', origin).send({ username: 'admin.demo', password: PASSWORD }).expect(200)
    const csrf = (cookieLogin.body as { csrfToken: string }).csrfToken
    const cookie = (cookieLogin.headers['set-cookie'] as unknown as string[]).map((c) => c.split(';')[0]).join('; ')
    const preview = await request(server).post('/api/patient-imports/preview').set('Origin', origin).set('Cookie', cookie).set('X-CSRF-Token', csrf).send({ csv: await readFile('../docs/demo/fixtures/pacientes-demo.csv', 'utf8') }).expect(200)
    expect(preview.body).toMatchObject({ valid: 2, invalid: 2 })
  })

  it('rechaza una preparación parcial anterior al primer paciente', async () => {
    const org = await db.organization.findFirstOrThrow()
    await db.practice.create({ data: { organizationId: org.id, code: 'CON', name: 'Consulta', basePrice: '10000', defaultDurationMinutes: 30 } })
    await expect(runSeed()).rejects.toThrow('parcialmente cargada')
    expect(await db.user.count()).toBe(1)
    expect(await db.patient.count()).toBe(0)
    expect(await db.practice.count()).toBe(1)
  })

  it.each(['https://example.com', 'file:///tmp/demo', 'http://admin:secret@localhost', 'http://localhost/path', 'http://localhost?target=external'])('rechaza el origen %s antes del login', async (target) => {
    await expect(runSeed({}, '2026-11-30', target)).rejects.toThrow('origen local')
    expect(await db.session.count()).toBe(1)
  })

  it('no sigue una redirección del login ni reenvía credenciales', async () => {
    let requests = 0
    server.removeAllListeners('request')
    server.on('request', (_req, res) => {
      requests += 1
      res.writeHead(307, { Location: `${origin}/capture` }).end()
    })
    await expect(runSeed()).rejects.toThrow('fetch failed')
    expect(requests).toBe(1)
    expect(await db.user.count()).toBe(1)
  })

  it.each([
    [{ NODE_ENV: 'production' }, '2026-11-30', 'production'],
    [{ DEMO_ALLOW_WRITE: '' }, '2026-11-30', 'DEMO_ALLOW_WRITE'],
    [{ NODE_TLS_REJECT_UNAUTHORIZED: '0' }, '2026-11-30', 'No desactives TLS'],
    [{}, '2026-11-31', 'fecha válida'],
    [{}, '2026-12-05', 'lunes a viernes'],
  ])('rechaza configuración insegura o fecha inválida antes de escribir (%j, %s)', async (env, day, message) => {
    await expect(runSeed(env, day)).rejects.toThrow(message)
    expect(await db.session.count()).toBe(1)
    expect(await db.patient.count()).toBe(0)
  })
})
