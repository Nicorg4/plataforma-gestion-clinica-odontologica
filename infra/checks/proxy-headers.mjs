import assert from 'node:assert/strict'
import https from 'node:https'

for (const route of ['/', '/api/health']) {
  const response = await new Promise((resolve, reject) => {
    const request = https.get(`https://localhost${route}`, { rejectUnauthorized: false, timeout: 10_000 }, resolve)
    request.on('error', reject)
    request.on('timeout', () => request.destroy(new Error('El proxy no respondió')))
  })
  response.resume()
  assert.ok(response.statusCode < 400, `${route}: HTTP ${response.statusCode}`)
  assert.equal(response.headers['x-frame-options'], route === '/' ? 'DENY' : 'SAMEORIGIN', route)
  assert.ok(response.headers['content-security-policy']?.includes(route === '/' ? "frame-ancestors 'none'" : "frame-ancestors 'self'"), route)
  assert.equal(response.headers['permissions-policy'], 'camera=(), microphone=(), geolocation=()', route)
}
console.log('Cabeceras del frontend y API verificadas a través de Caddy')
