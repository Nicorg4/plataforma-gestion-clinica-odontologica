import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { beforeEach, expect, it } from 'vitest'
import { resetDb, seedInstall, seedUser, testDb } from '../helpers.js'

const execute = promisify(execFile)
const db = testDb()
const runSeed = (environment = 'test') => execute(process.execPath, ['--import', 'tsx', 'prisma/demo/seed.ts'], {
  env: { ...process.env, NODE_ENV: environment, DATABASE_URL: process.env['TEST_DATABASE_URL'] },
  timeout: 20_000,
})

beforeEach(async () => {
  await resetDb(db)
  const seed = await seedInstall(db)
  await db.organization.update({ where: { id: seed.organizationId }, data: { coveragesEnabled: false } })
  await seedUser(db, seed, { username: 'admin', roles: ['ADMIN'] })
})

it('carga la demo ampliada con coberturas, planes y pagos conciliados', async () => {
  await runSeed()
  expect(await db.patient.count()).toBe(30)
  expect(await db.patient.count({ where: { birthDate: { not: null } } })).toBe(30)
  expect(await db.patientCoverage.count()).toBe(10)
  expect(await db.patientNote.count()).toBe(3)
  expect(await db.treatmentPlan.count()).toBe(3)
  expect(await db.treatmentItem.count()).toBe(6)
  expect(await db.toothFinding.count()).toBe(6)
  expect((await db.organization.findFirstOrThrow()).coveragesEnabled).toBe(true)
  expect((await db.exchangeRate.findFirstOrThrow()).rate.toFixed(2)).toBe('1250.00')
  const covered = await db.performedService.findMany({ where: { patientCoverageId: { not: null } }, include: { practice: true } })
  expect(covered.length).toBeGreaterThan(0)
  const prices: Record<string, [string, string]> = { CON: ['4000.00', '8000.00'], LIM: ['7000.00', '18000.00'], OBT: ['10000.00', '28000.00'] }
  for (const service of covered) expect([service.price.toFixed(2), service.coverageAmount.toFixed(2)]).toEqual(prices[service.practice.code])
  const liquidation = await db.liquidation.findFirstOrThrow({ include: { items: true } })
  expect(liquidation.items).toHaveLength(covered.length)
  for (const item of liquidation.items) expect(item.claimedAmount.toFixed(2)).toBe(covered.find((s) => s.id === item.serviceId)?.coverageAmount.toFixed(2))
  for (const payment of await db.payment.findMany({ include: { allocations: true } })) {
    expect(payment.allocations.reduce((total, allocation) => total + Number(allocation.amount), 0)).toBe(Number(payment.amount))
  }
  const accepted = await db.treatmentPlan.findFirstOrThrow({ where: { status: 'ACCEPTED' }, include: { items: true } })
  expect(accepted.acceptedAt).not.toBeNull()
  expect(accepted.items.every((item) => item.agreedPrice !== null)).toBe(true)
  await expect(runSeed()).rejects.toThrow('La base ya tiene pacientes')
  expect(await db.user.count()).toBe(4)
  expect(await db.patient.count()).toBe(30)
})

it('rechaza producción antes de escribir datos', async () => {
  await expect(runSeed('production')).rejects.toThrow('NODE_ENV=production')
  expect(await db.patient.count()).toBe(0)
  expect(await db.user.count()).toBe(1)
  expect(await db.practice.count()).toBe(0)
  expect((await db.organization.findFirstOrThrow()).coveragesEnabled).toBe(false)
})
