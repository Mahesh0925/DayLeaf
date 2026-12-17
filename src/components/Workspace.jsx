import React, { useState, useEffect } from 'react'
import {
  CalendarDays,
  Check,
  CheckCheck,
  CircleCheck,
  CircleDashed,
  Clock3,
  Flag,
  Layers,
  ListChecks,
  LogOut,
  Menu,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
  X,
  ChevronDown,
  ListFilter,
  CalendarClock,
  ArrowDownWideNarrow,
} from 'lucide-react'
import { api } from '../api'
import { priorities, views, inView, dueLabel, selectTasks } from '../tasks'
import Scenery, { Brand } from './Scenery'
import TaskDialog from './TaskDialog'

const icons = [Layers, CircleDashed, CalendarClock, Clock3, CircleCheck]
const initial = { view: views[0], priority: '', query: '', sort: 'Due date' }

function TaskRow({ task, now, open, toggle }) {
  const overdue = inView(task, 'Overdue', now)
  const [busy, setBusy] = useState(false)
  return (
    <li className={'row' + (task.completed ? ' done' : '')}>
      <button
        className="check"
        role="checkbox"
        aria-checked={task.completed}
        aria-label={(task.completed ? 'Reopen ' : 'Complete ') + task.title}
        disabled={busy}
        onClick={async () => {
          setBusy(true)
          await toggle(task)
          setBusy(false)
        }}
      >
        <Check size={16} strokeWidth={3} />
      </button>
      <button className="taskBody" onClick={() => open('Edit task', task)}>
        <strong>{task.title}</strong>
        {task.description && <span>{task.description}</span>}
      </button>
      <span className={'badge ' + task.priority}>
        <Flag size={13} fill="currentColor" />
        {task.priority}
      </span>
      <time
        dateTime={task.dueAt}
        className={overdue ? 'late' : ''}
        title={new Date(task.dueAt).toLocaleString()}
      >
        {overdue ? <Clock3 size={16} /> : <CalendarDays size={16} />}
        {dueLabel(task.dueAt, now)}
      </time>
      <div className="rowActions">
        <button
          className="icon"
          aria-label={'Edit ' + task.title}
          title="Edit task"
          onClick={() => open('Edit task', task)}
        >
          <Pencil />
        </button>
        <button
          className="icon remove"
          aria-label={'Delete ' + task.title}
          title="Delete task"
          onClick={() => open('Delete task', task)}
        >
          <Trash2 />
        </button>
      </div>
    </li>
  )
}

export default function Workspace({ user, onUser }) {
  const [tasks, setTasks] = useState([])
  const [filters, setFilters] = useState(initial)
  const [now, setNow] = useState(Date.now)
  const [loading, setLoading] = useState(true)
  const [failure, setFailure] = useState('')
  const [modal, setModal] = useState(null)
  const [drawer, setDrawer] = useState(false)
  const [notice, setNotice] = useState(null)
  const { view, priority, query, sort } = filters
  const visible = selectTasks(tasks, filters, now)
  const completed = tasks.filter((t) => t.completed).length
  const filter = (fields) => setFilters((prev) => ({ ...prev, ...fields }))
  const open = (type, task) => {
    setDrawer(false)
    setModal({ type, task })
  }
  const notify = (message) => setNotice({ message })
  const request = (path, method, body) => api(path, method, body, user.id)

  useEffect(() => {
    let active = true
    request('/tasks')
      .then((items) => {
        if (active) setTasks(items)
      })
      .catch((err) => {
        if (active) setFailure(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    const timer = setInterval(() => setNow(Date.now()), 15000)
    const escape = (e) => {
      if (e.key === 'Escape') setDrawer(false)
    }
    window.addEventListener('keydown', escape)
    return () => {
      active = false
      clearInterval(timer)
      window.removeEventListener('keydown', escape)
    }
  }, [user.id])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), 3000)
    return () => clearTimeout(timer)
  }, [notice])

  async function change(task, fields) {
    const updated = await request(
      task ? '/tasks/' + task._id : '/tasks',
      !task ? 'POST' : fields ? 'PATCH' : 'DELETE',
      fields || {},
    )
    setNow(Date.now())
    if (!task) {
      setTasks((list) => [updated, ...list])
      setFilters(initial)
      notify('Task created')
    } else if (!fields) {
      setTasks((list) => list.filter((t) => t._id !== task._id))
      notify('Task deleted')
    } else {
      setTasks((list) => list.map((t) => (t._id === updated._id ? updated : t)))
      notify(
        'completed' in fields
          ? updated.completed
            ? 'Task completed'
            : 'Task reopened'
          : 'Task updated',
      )
    }
  }
  async function toggle(task) {
    try {
      await change(task, { completed: !task.completed })
    } catch (err) {
      notify(err.message)
    }
  }
  async function logout() {
    try {
      await request('/auth/logout', 'POST')
      onUser(null)
    } catch (err) {
      notify(err.message)
    }
  }

  return (
    <div className="app">
      <header className="mobileBar">
        <Brand />
        <button className="icon" onClick={() => setDrawer(true)} aria-label="Open navigation">
          <Menu />
        </button>
      </header>
      {drawer && (
        <button className="scrim" aria-label="Close navigation" onClick={() => setDrawer(false)} />
      )}
      <aside className={drawer ? 'open' : ''}>
        <div className="sideHead">
          <Brand />
          <button className="icon mobile" onClick={() => setDrawer(false)} aria-label="Close menu">
            <X />
          </button>
        </div>
        <nav aria-label="Tasks">
          <h2>Workspace</h2>
          {views.map((v, i) => {
            const Icon = icons[i]
            return (
              <button
                key={v}
                aria-pressed={v === view}
                onClick={() => {
                  setFilters({ ...initial, view: v, sort })
                  setDrawer(false)
                }}
              >
                <Icon />
                {v}
                <span>{tasks.filter((t) => inView(t, v, now)).length}</span>
              </button>
            )
          })}
          <h2>Priority</h2>
          {priorities.map((p) => (
            <button
              key={p}
              aria-pressed={priority === p}
              onClick={() => {
                filter({ priority: priority === p ? '' : p })
                setDrawer(false)
              }}
            >
              <Flag className={p} fill="currentColor" />
              {p[0].toUpperCase() + p.slice(1)}
            </button>
          ))}
        </nav>
        <footer>
          <button className="profile" aria-label="My profile" onClick={() => open('My profile')}>
            <b>
              {user.name
                .split(/\s+/)
                .slice(0, 2)
                .map((n) => n[0])
                .join('')
                .toUpperCase()}
            </b>
            <span>
              <strong>{user.name}</strong>
              <small>{user.email}</small>
            </span>
            <Settings size={18} />
          </button>
          <button className="logout" onClick={logout}>
            <LogOut size={17} />
            Sign out
          </button>
        </footer>
      </aside>
      <main className="dashboard">
        <div className="topline">
          <span>
            <CalendarDays size={18} />
            {new Date(now).toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
              year: 'numeric',
            })}
          </span>
          <button className="primary" disabled={loading || !!failure} onClick={() => open('New task')}>
            <Plus size={20} />
            New task
          </button>
        </div>
        <section className="banner">
          <Scenery />
          <div className="summary">
            <h1>My tasks</h1>
            <p>
              {completed} of {tasks.length} tasks completed
            </p>
            <progress value={completed} max={tasks.length || 1} aria-label="Overall completion" />
          </div>
        </section>
        <div className="tools">
          <h2>
            {view}
            <span>{visible.length}</span>
          </h2>
          <div className="inputBox search">
            <Search size={18} />
            <input
              type="search"
              aria-label="Search tasks"
              value={query}
              placeholder="Search tasks…"
              onChange={(e) => filter({ query: e.target.value })}
            />
          </div>
          <label className="sort select">
            <ArrowDownWideNarrow size={18} />
            <select
              aria-label="Sort tasks by"
              value={sort}
              onChange={(e) => filter({ sort: e.target.value })}
            >
              <option>Due date</option>
              <option>Priority</option>
              <option>Newest</option>
            </select>
            <ChevronDown size={16} />
          </label>
        </div>
        {priority && (
          <button className="filter" onClick={() => filter({ priority: '' })}>
            <ListFilter size={16} />
            {priority} priority
            <X size={15} />
          </button>
        )}
        {loading ? (
          <p role="status">Loading tasks…</p>
        ) : failure ? (
          <div className="error">
            {failure}{' '}
            <button className="link" onClick={() => location.reload()}>
              Retry
            </button>
          </div>
        ) : visible.length ? (
          <ul className="tasks">
            {visible.map((task) => (
              <TaskRow key={task._id} {...{ task, now, open, toggle }} />
            ))}
          </ul>
        ) : (
          <div className="empty">
            {query ? <Search /> : view === 'Overdue' ? <CheckCheck /> : <ListChecks />}
            <h3>
              {query || priority
                ? 'No matching tasks'
                : view === views[0]
                  ? 'Your list is ready'
                  : 'No ' + view.toLowerCase() + ' tasks'}
            </h3>
            {query || priority || view !== views[0] ? (
              <button className="link" onClick={() => setFilters(initial)}>
                Show all tasks
              </button>
            ) : (
              <>
                <p>Add your first task to start planning your day.</p>
                <button className="secondary" onClick={() => open('New task')}>
                  <Plus size={18} />
                  Add a task
                </button>
              </>
            )}
          </div>
        )}
      </main>
      {modal && (
        <TaskDialog
          {...{ modal, user, onUser, change, priority }}
          close={() => setModal(null)}
          onSaved={(message) => {
            setModal(null)
            notify(message)
          }}
        />
      )}
      {notice && (
        <div role="status" className="toast">
          {notice.message}
        </div>
      )}
    </div>
  )
}
