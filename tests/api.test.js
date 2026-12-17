import 'dotenv/config'
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { MongoClient } from 'mongodb'
import { MongoMemoryServer } from 'mongodb-memory-server-core'
import request from 'supertest'
import { createApp } from '../server/app.js'

let mongo, client, db, app
const account = { name: 'Riya Rao', email: 'riya@example.test', password: randomUUID() }
const task = {
  title: 'Write notes',
  description: 'Chapter 3',
  priority: 'medium',
  dueAt: '2026-12-23T12:30:00.000Z',
}

before(async () => {
  if (!process.env.TEST_MONGODB_URI) {
    mongo = await MongoMemoryServer.create({
      instance: { args: process.platform === 'win32' ? [] : ['--nounixsocket'] },
    })
  }
  client = new MongoClient(process.env.TEST_MONGODB_URI || mongo.getUri())
  await client.connect()
  db = client.db('test_dayleaf_' + randomUUID())
  app = await createApp(db)
})
after(async () => {
  await db?.dropDatabase()
  await client?.close()
  await mongo?.stop()
})

async function register(email) {
  const agent = request.agent(app)
  const result = await agent
    .post('/api/auth/register')
    .send({ ...account, email })
    .expect(201)
  assert.deepEqual(Object.keys(result.body).sort(), ['email', 'id', 'name'])
  assert.match(result.headers['set-cookie'][0], /HttpOnly/)
  return agent
}

test('unauthenticated requests are blocked', async () => {
  await request(app).get('/api/tasks').expect(401)
  await request(app).post('/api/tasks').send(task).expect(401)
  await request(app).get('/api/me').expect(401)
})

test('ownership is enforced for every task operation, including forged payloads', async () => {
  const a = await register('first@example.test')
  const b = await register('second@example.test')
  const { body: me } = await a.get('/api/me')
  const { body: item } = await a.post('/api/tasks').send(task).expect(201)
  const path = '/api/tasks/' + item._id
  assert.equal(item.ownerId, me.id)
  await b.get('/api/tasks').expect(200, [])
  await b.get(path).expect(404)
  await b.patch(path).send({ title: 'Different' }).expect(404)
  await b.patch(path).send({ completed: true }).expect(404)
  await b.delete(path).send({}).expect(404)
  await b
    .post('/api/tasks')
    .send({ ...task, ownerId: me.id })
    .expect(400)
  await b.get('/api/tasks').set('X-Account', me.id).expect(401)
  await a.patch(path).send({ ownerId: null }).expect(400)
  await a.get(path).expect(200, item)
  await a.get('/api/tasks').expect(200, [item])
  await a.patch(path).send({ title: 'Changed', completed: true }).expect(200)
  const reopened = await a.patch(path).send({ completed: false }).expect(200)
  assert.equal(reopened.body.completed, false)
  assert.equal(reopened.body.title, 'Changed')
  await a.delete(path).send({}).expect(204)
  await a.get(path).expect(404)
})

test('reject invalid dates, blank titles, query objects and malformed IDs', async () => {
  const agent = await register('third@example.test')
  for (const change of [
    { dueAt: 'oops' },
    { title: '   ' },
    { title: { $gt: '' } },
    { priority: 'urgent' },
  ]) {
    await agent
      .post('/api/tasks')
      .send({ ...task, ...change })
      .expect(400)
  }
  await agent.get('/api/tasks/invalid').expect(404)
  await agent.get('/api/tasks').expect(200, [])
})

test('profile updates, unique email, password rotation, session revocation and logout', async () => {
  const agent = await register(account.email)
  const other = request.agent(app)
  await other
    .post('/api/auth/register')
    .send({ ...account, email: account.email.toUpperCase() })
    .expect(409)
  const login = { email: account.email, password: account.password }
  await other.post('/api/auth/login').send(login).expect(200)
  const updated = { name: 'Riya', email: 'updated@example.test' }
  await agent.patch('/api/me').send(updated).expect(200)
  assert.equal((await agent.get('/api/me')).body.email, updated.email)
  const newPassword = randomUUID()
  await agent.patch('/api/me/password').send({ currentPassword: randomUUID(), newPassword }).expect(400)
  await agent
    .patch('/api/me/password')
    .send({ currentPassword: account.password, newPassword })
    .expect(200)
  await other.get('/api/me').expect(401)
  await agent.get('/api/me').expect(200)
  await agent.post('/api/auth/logout').send({}).expect(204)
  await agent.get('/api/me').expect(401)
  await agent
    .post('/api/auth/login')
    .send({ ...login, email: updated.email })
    .expect(401)
  await agent.post('/api/auth/login').send({ email: updated.email, password: newPassword }).expect(200)
})
