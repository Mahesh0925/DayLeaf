import { Router } from 'express'
import { ObjectId } from 'mongodb'
import { z } from 'zod'

const details = z.strictObject({
  title: z.string().trim().min(1, 'Enter a task title.').max(120),
  description: z.string().trim().max(2000),
  dueAt: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
  priority: z.enum(['high', 'medium', 'low']),
})
const changes = details
  .extend({ completed: z.boolean() })
  .partial()
  .refine((data) => Object.keys(data).length > 0, 'Choose at least one field to update.')

export function tasks(db) {
  const collection = db.collection('tasks')
  const router = Router()
  const missing = (res) => res.status(404).json({ error: 'Task not found.' })
  router.get('/', async (req, res) => {
    const items = await collection.find({ ownerId: req.user._id }).sort({ createdAt: -1 }).toArray()
    res.json(items)
  })
  router.post('/', async (req, res) => {
    const data = details.parse(req.body)
    const task = { ...data, ownerId: req.user._id, completed: false, createdAt: new Date() }
    const result = await collection.insertOne(task)
    res.status(201).json({ ...task, _id: result.insertedId })
  })
  // Match both keys in MongoDB itself, including on writes. An inaccessible ID
  // returns exactly the same response as an ID that does not exist.
  router.param('id', (req, res, next, id) => {
    if (!ObjectId.isValid(id)) return missing(res)
    req.taskFilter = { _id: new ObjectId(id), ownerId: req.user._id }
    next()
  })
  router.get('/:id', async (req, res) => {
    const item = await collection.findOne(req.taskFilter)
    return item ? res.json(item) : missing(res)
  })
  router.patch('/:id', async (req, res) => {
    const fields = changes.parse(req.body)
    const item = await collection.findOneAndUpdate(
      req.taskFilter,
      { $set: { ...fields, updatedAt: new Date() } },
      { returnDocument: 'after' },
    )
    return item ? res.json(item) : missing(res)
  })
  router.delete('/:id', async (req, res) => {
    const result = await collection.deleteOne(req.taskFilter)
    return result.deletedCount ? res.sendStatus(204) : missing(res)
  })
  return router
}
