import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inView, selectTasks, localDateTime, dueLabel } from '../src/tasks.js'

const now = new Date(2026, 11, 17, 12, 0).getTime()
const basic = { title: 'Study', description: 'React notes', completed: false, priority: 'medium' }
const early = { ...basic, dueAt: new Date(now - 1000).toISOString() }
const late = {
  ...basic,
  title: 'Read',
  description: 'Book',
  dueAt: new Date(now + 86400000).toISOString(),
  priority: 'high',
}
const done = { ...early, completed: true }
const all = [done, late, early]
test('overdue and upcoming partition pending tasks, excluding completed ones', () => {
  const included = (view) => all.filter((t) => inView(t, view, now))
  assert.deepEqual(included('Pending'), [late, early])
  assert.deepEqual(included('Overdue'), [early])
  assert.deepEqual(included('Completed'), [done])
  assert.deepEqual(included('Upcoming'), [late])
  assert.equal(inView(late, 'Overdue', Date.parse(late.dueAt)), true)
})
test('search combines with priority and status, sorting leaves the source intact', () => {
  const filter = { view: 'All tasks', query: '' }
  assert.deepEqual(selectTasks(all, filter, now), [early, late, done])
  assert.deepEqual(selectTasks(all, { ...filter, sort: 'Priority' }, now), [late, early, done])
  assert.deepEqual(selectTasks(all, { query: ' REACT ', priority: 'medium', view: 'Pending' }, now), [
    early,
  ])
  assert.deepEqual(selectTasks(all, { ...filter, query: 'Read', priority: 'low' }, now), [])
  assert.equal(all[0], done)
})
test('date input uses local clock time and local calendar days', () => {
  assert.equal(localDateTime(new Date(now)), '2026-12-17T12:00')
  assert.match(dueLabel(early.dueAt, now), /^Today/)
  assert.match(dueLabel(late.dueAt, now), /^Tomorrow/)
})
