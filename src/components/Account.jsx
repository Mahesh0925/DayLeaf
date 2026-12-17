import React, { useState } from 'react'
import { Eye, EyeOff, Mail, LockKeyhole, UserRound } from 'lucide-react'
import { api } from '../api'
import Scenery, { Brand } from './Scenery'

function Field({ label, name, type = 'text', autoComplete, value, placeholder }) {
  const [visible, setVisible] = useState(false)
  const secret = type === 'password'
  const Icon = secret ? LockKeyhole : type === 'email' ? Mail : UserRound
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <div className="inputBox">
        <Icon size={18} />
        <input
          id={name}
          name={name}
          type={visible ? 'text' : type}
          autoComplete={autoComplete}
          defaultValue={value}
          required
          minLength={secret ? 8 : 1}
          maxLength={secret ? 128 : type === 'email' ? 254 : 60}
          placeholder={placeholder}
        />
        {secret && (
          <button
            type="button"
            className="icon"
            aria-label={(visible ? 'Hide ' : 'Show ') + label.toLowerCase()}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff /> : <Eye />}
          </button>
        )}
      </div>
    </div>
  )
}

export function AccountForm({ user, onUser, onSaved }) {
  const [mode, setMode] = useState(user ? 'profile' : 'login')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const password = mode === 'password'
  const register = mode === 'register'
  const login = mode === 'login'
  const titles = {
    register: 'Create account',
    login: 'Sign in',
    profile: 'Save changes',
    password: 'Change password',
  }

  function changeMode(next) {
    setError('')
    setMode(next)
  }

  async function submit(e) {
    e.preventDefault()
    const fields = Object.fromEntries(new FormData(e.currentTarget))
    if (password && fields.newPassword !== fields.confirm) return setError('The passwords do not match.')
    delete fields.confirm
    setError('')
    setBusy(true)
    try {
      const path = user ? (password ? '/me/password' : '/me') : '/auth/' + mode
      onUser(await api(path, user ? 'PATCH' : 'POST', fields, user?.id))
      onSaved?.(password ? 'Password changed' : 'Profile updated')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {user ? (
        <div className="switch">
          <button disabled={busy} aria-pressed={!password} onClick={() => changeMode('profile')}>
            Personal details
          </button>
          <button disabled={busy} aria-pressed={password} onClick={() => changeMode('password')}>
            Password
          </button>
        </div>
      ) : (
        <>
          <h1>{register ? 'Create your account' : 'Welcome back'}</h1>
          <p>
            {register ? 'Start planning your day with Dayleaf.' : 'Sign in to your Dayleaf account.'}
          </p>
        </>
      )}
      <form key={mode} onSubmit={submit}>
        {!password && !login && (
          <Field
            name="name"
            label="Full name"
            autoComplete="name"
            value={user?.name}
            placeholder="Your full name"
          />
        )}
        {!password && (
          <Field
            name="email"
            type="email"
            label="Email address"
            autoComplete="email"
            value={user?.email}
            placeholder="you@example.com"
          />
        )}
        {(register || login) && (
          <Field
            name="password"
            type="password"
            label="Password"
            autoComplete={login ? 'current-password' : 'new-password'}
            placeholder={login ? 'Enter your password' : 'At least 8 characters'}
          />
        )}
        {password && (
          <>
            <Field
              name="currentPassword"
              type="password"
              label="Current password"
              autoComplete="current-password"
            />
            <Field
              name="newPassword"
              type="password"
              label="New password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
            />
            <Field
              name="confirm"
              type="password"
              label="Confirm new password"
              autoComplete="new-password"
            />
          </>
        )}
        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}
        <button className="primary full" disabled={busy}>
          {busy ? 'Please wait…' : titles[mode]}
        </button>
      </form>
      {!user && (
        <div className="alternate">
          {login ? 'New to Dayleaf? ' : 'Already have an account? '}
          <button
            className="link"
            disabled={busy}
            onClick={() => changeMode(login ? 'register' : 'login')}
          >
            {login ? 'Create an account' : 'Sign in'}
          </button>
        </div>
      )}
    </>
  )
}

export function Auth({ onUser }) {
  return (
    <main className="auth">
      <section className="cover">
        <Brand />
        <h2>
          Your day,
          <br />
          <em>in focus.</em>
        </h2>
        <Scenery />
      </section>
      <section className="entry">
        <div>
          <AccountForm onUser={onUser} />
        </div>
      </section>
    </main>
  )
}
