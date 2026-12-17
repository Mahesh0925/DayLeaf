import 'dotenv/config'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import express from 'express'
import { MongoClient } from 'mongodb'
import { createApp } from './app.js'

const dev = process.argv.includes('--dev')
const port = Number(process.env.PORT || 3000)
// Zero-configuration development uses a real mongod with a persistent local data folder.
let local
if (dev && !process.env.MONGODB_URI) {
  const { MongoMemoryServer } = await import('mongodb-memory-server-core')
  const dbPath = resolve('.data')
  await mkdir(dbPath, { recursive: true })
  local = await MongoMemoryServer.create({
    instance: {
      dbPath,
      storageEngine: 'wiredTiger',
      args: process.platform === 'win32' ? [] : ['--nounixsocket'],
    },
  })
}
const uri = process.env.MONGODB_URI || local?.getUri('dayleaf') || 'mongodb://127.0.0.1:27017/dayleaf'
const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 })
try {
  await client.connect()
  const app = await createApp(client.db(), { dev, secure: process.env.COOKIE_SECURE === 'true' })
  if (dev) {
    const { createServer } = await import('vite')
    const { fileAccess } = await import('../vite.config.js')
    const vite = await createServer({
      server: { middlewareMode: true, fs: fileAccess, hmr: false },
      configFile: false,
    })
    app.use(vite.middlewares)
  } else if (!process.argv.includes('--api')) {
    app.use(express.static('dist'))
  }
  const server = app.listen(port, dev ? '127.0.0.1' : undefined, () =>
    console.log('Dayleaf running at http://127.0.0.1:' + port),
  )
  const shutdown = () =>
    server.close(async () => {
      await client.close()
      await local?.stop({ doCleanup: false })
      process.exit(0)
    })
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
} catch (error) {
  console.error('Startup failed. Check MongoDB, MONGODB_URI and the port.', error.name, error.code)
  await client.close()
  process.exit(1)
}
