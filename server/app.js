import express from 'express'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { ZodError } from 'zod'
import { accounts } from './accounts.js'
import { tasks } from './tasks.js'

export async function createApp(db, { secure = false, dev = false } = {}) {
  await Promise.all([
    db.collection('users').createIndex({ email: 1 }, { unique: true }),
    db.collection('tasks').createIndex({ ownerId: 1, createdAt: -1 }),
    db.collection('sessions').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ])
  const app = express()
  app.use(
    helmet({
      strictTransportSecurity: secure,
      contentSecurityPolicy: dev
        ? false
        : { directives: { 'upgrade-insecure-requests': secure ? [] : null } },
    }),
  )
  app.use(
    '/api',
    (req, res, next) => {
      res.set('Cache-Control', 'no-store')
      if (!['GET', 'HEAD'].includes(req.method) && req.is('application/json') === false) {
        return res.status(415).json({ error: 'Send JSON requests only.' })
      }
      next()
    },
    express.json({ limit: '24kb' }),
    cookieParser(),
    accounts(db, secure),
  )
  app.use('/api/tasks', tasks(db))
  app.use('/api', (req, res) => res.status(404).json({ error: 'Route not found.' }))
  app.use((err, req, res, next) => {
    if (err instanceof ZodError) return res.status(400).json({ error: err.issues[0].message })
    if (err.code === 11000) return res.status(409).json({ error: 'This email is already registered.' })
    if (err.status === 400 || err.status === 413)
      return res.status(err.status).json({ error: 'Invalid request body.' })
    console.error('Request failed', err.name, err.code)
    res.status(500).json({ error: 'Could not complete your request. Please try again.' })
  })
  return app
}
