export const priorities = ['high', 'medium', 'low']
export const views = ['All tasks', 'Pending', 'Upcoming', 'Overdue', 'Completed']

export function inView(task, view, now) {
  const due = Date.parse(task.dueAt)
  switch (view) {
    case 'Pending':
      return !task.completed
    case 'Upcoming':
      return !task.completed && due > now
    case 'Overdue':
      return !task.completed && due <= now
    case 'Completed':
      return task.completed
    default:
      return true
  }
}

export function selectTasks(tasks, { view, priority, query, sort }, now) {
  const term = query.trim().toLowerCase()
  return tasks
    .filter(
      (t) =>
        inView(t, view, now) &&
        (!priority || t.priority === priority) &&
        (t.title + ' ' + t.description).toLowerCase().includes(term),
    )
    .sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1
      if (sort === 'Priority' && a.priority !== b.priority) {
        return priorities.indexOf(a.priority) - priorities.indexOf(b.priority)
      }
      if (sort === 'Newest') return Date.parse(b.createdAt) - Date.parse(a.createdAt)
      return Date.parse(a.dueAt) - Date.parse(b.dueAt)
    })
}

export function localDateTime(date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export function dueLabel(iso, now) {
  const due = new Date(iso)
  const today = new Date(now)
  const tomorrow = new Date(now)
  tomorrow.setDate(today.getDate() + 1)
  const date =
    due.toDateString() === today.toDateString()
      ? 'Today'
      : due.toDateString() === tomorrow.toDateString()
        ? 'Tomorrow'
        : due.toLocaleDateString('en-US', {
            day: 'numeric',
            month: 'short',
            year: due.getFullYear() === today.getFullYear() ? undefined : 'numeric',
          })
  return date + ', ' + due.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}
