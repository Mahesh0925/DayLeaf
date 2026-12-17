import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto'
import { promisify } from 'node:util'
import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { z } from 'zod'

const derive = promisify(scrypt)
const randomToken = () => randomBytes(32).toString('hex')
const digest = (token) => createHash('sha256').update(token).digest('hex')
const lifetime = 7 * 24 * 60 * 60 * 1000
const profile = z.strictObject({
  name: z.string().trim().min(1, 'Enter your name.').max(60),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email('Enter a valid email address.')),
})
const password = z.string().min(8, 'Use at least 8 characters.').max(128)
const credentials = profile.pick({ email: true }).extend({ password })

async function hash(password, salt = randomToken()) {
  const key = await derive(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 })
  return { salt, key: key.toString('hex') }
}

async function matches(password, user) {
  const candidate = await hash(password, user?.secret.salt)
  return user && timingSafeEqual(Buffer.from(candidate.key, 'hex'), Buffer.from(user.secret.key, 'hex'))
}

function publicUser({ _id, name, email }) {
  return { id: _id, name, email }
}

export function accounts(db, secure) {
  const users = db.collection('users')
  const sessions = db.collection('sessions')
  const router = Router()
  const cookie = { httpOnly: true, sameSite: 'lax', secure, path: '/' }
  const throttle = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many attempts. Try again in 15 minutes.' },
  })

  async function signIn(req, res, user) {
    const token = randomToken()
    const expiresAt = new Date(Date.now() + lifetime)
    await sessions.insertOne({ _id: digest(token), userId: user._id, version: user.version, expiresAt })
    if (typeof req.cookies.sid === 'string') await sessions.deleteOne({ _id: digest(req.cookies.sid) })
    res.cookie('sid', token, { ...cookie, maxAge: lifetime })
    res.json(publicUser(user))
  }

  router.post('/auth/register', throttle, async (req, res) => {
    const { password, ...details } = credentials.extend({ name: profile.shape.name }).parse(req.body)
    const user = { ...details, secret: await hash(password), version: 1 }
    const result = await users.insertOne(user)
    await signIn(req, res.status(201), { ...user, _id: result.insertedId })
  })

  router.post('/auth/login', throttle, async (req, res) => {
    const { email, password } = credentials.parse(req.body)
    const user = await users.findOne({ email })
    if (!(await matches(password, user)))
      return res.status(401).json({ error: 'Incorrect email or password.' })
    await signIn(req, res, user)
  })

  router.post('/auth/logout', async (req, res) => {
    if (typeof req.cookies.sid === 'string') await sessions.deleteOne({ _id: digest(req.cookies.sid) })
    res.clearCookie('sid', cookie).sendStatus(204)
  })

  // Every remaining account and task route passes through this middleware.
  router.use(async (req, res, next) => {
    const token = req.cookies.sid
    const session =
      typeof token === 'string' &&
      (await sessions.findOne({ _id: digest(token), expiresAt: { $gt: new Date() } }))
    const user = session && (await users.findOne({ _id: session.userId, version: session.version }))
    if (!user) return res.status(401).json({ error: 'Please sign in again.' })
    const expected = req.get('X-Account')
    if (expected && expected !== user._id.toString()) {
      return res.status(401).json({ error: 'Account changed. Sign in again.' })
    }
    req.user = user
    next()
  })

  router.get('/me', (req, res) => res.json(publicUser(req.user)))
  router.patch('/me', async (req, res) => {
    const fields = profile.parse(req.body)
    await users.updateOne({ _id: req.user._id }, { $set: fields })
    res.json(publicUser({ ...req.user, ...fields }))
  })

  router.patch('/me/password', throttle, async (req, res) => {
    const fields = z.strictObject({ currentPassword: password, newPassword: password }).parse(req.body)
    if (!(await matches(fields.currentPassword, req.user))) {
      return res.status(400).json({ error: 'Current password is incorrect.' })
    }
    if (fields.newPassword === fields.currentPassword) {
      return res.status(400).json({ error: 'Choose a different password.' })
    }
    // Incrementing the version invalidates every older session in the same write.
    const user = await users.findOneAndUpdate(
      { _id: req.user._id, version: req.user.version },
      { $set: { secret: await hash(fields.newPassword) }, $inc: { version: 1 } },
      { returnDocument: 'after' },
    )
    if (!user) return res.status(401).json({ error: 'Please sign in again.' })
    await signIn(req, res, user)
  })
  return router
}
