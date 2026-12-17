import React, { useEffect, useRef, useState } from 'react'
import { X, ChevronDown } from 'lucide-react'
import { localDateTime, priorities } from '../tasks'
import { AccountForm } from './Account'

export default function TaskDialog({ modal, close, user, onUser, onSaved, change, priority }) {
  const ref = useRef(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { type, task } = modal
  const deleting = type === 'Delete task'
  const due = task ? new Date(task.dueAt) : new Date(Date.now() + 3600000)

  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    dialog.querySelector('input[name=title]')?.focus()
    return () => dialog.close()
  }, [])

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    try {
      if (deleting) await change(task, null)
      else {
        const fields = Object.fromEntries(new FormData(e.currentTarget))
        fields.dueAt = new Date(fields.dueAt).toISOString()
        await change(task, fields)
      }
      close()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) close()
      }}
      onClick={(e) => {
        if (e.target === ref.current && !busy) close()
      }}
    >
      <div className="modal">
        <div className="dialogHead">
          <h2 id="dialog-title">{type}</h2>
          <button className="icon" aria-label="Close" disabled={busy} onClick={close}>
            <X />
          </button>
        </div>
        {type === 'My profile' ? (
          <AccountForm user={user} onUser={onUser} onSaved={onSaved} />
        ) : (
          <form onSubmit={submit}>
            {deleting ? (
              <p>Delete “{task.title}”? This action is permanent.</p>
            ) : (
              <>
                <label>
                  Task title
                  <input
                    required
                    maxLength={120}
                    name="title"
                    defaultValue={task?.title}
                    placeholder="What needs to get done?"
                  />
                </label>
                <label>
                  Description
                  <textarea
                    name="description"
                    rows="4"
                    maxLength={2000}
                    defaultValue={task?.description}
                    placeholder="Add details (optional)"
                  />
                </label>
                <label>
                  Due date and time
                  <input
                    required
                    type="datetime-local"
                    name="dueAt"
                    min="1000-01-01T00:00"
                    max="9999-12-31T23:59"
                    defaultValue={localDateTime(due)}
                  />
                </label>
                <label>
                  Priority
                  <span className="select">
                    <select name="priority" defaultValue={task?.priority || priority || 'medium'}>
                      {priorities.map((p) => (
                        <option key={p} value={p}>
                          {p[0].toUpperCase() + p.slice(1)}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={17} />
                  </span>
                </label>
              </>
            )}
            {error && (
              <div className="error" role="alert">
                {error}
              </div>
            )}
            <div className="actions">
              <button type="button" className="secondary" disabled={busy} onClick={close}>
                Cancel
              </button>
              <button className={deleting ? 'danger' : 'primary'} disabled={busy}>
                {busy
                  ? 'Please wait…'
                  : deleting
                    ? 'Delete task'
                    : task
                      ? 'Save changes'
                      : 'Create task'}
              </button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  )
}
