import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/dm-sans'
import './styles.css'
import { Auth } from './components/Account'
import Workspace from './components/Workspace'
import { api } from './api'

function App() {
  const [user, setUser] = useState(undefined)
  const [offline, setOffline] = useState(false)
  useEffect(() => {
    api('/me')
      .then(setUser)
      .catch((err) => (err.status === 401 ? setUser(null) : setOffline(true)))
    const expire = () => setUser(null)
    const sync = (event) => {
      if (event.key === 'dayleaf-session') location.reload()
    }
    window.addEventListener('session-expired', expire)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('session-expired', expire)
      window.removeEventListener('storage', sync)
    }
  }, [])
  function onUser(next) {
    setUser(next)
    // Signal other tabs without storing any credentials or profile data.
    try {
      localStorage.setItem('dayleaf-session', String(Date.now()))
    } catch {
      /* Storage may be disabled. */
    }
  }
  if (offline)
    return (
      <div className="empty">
        Could not reach the server.
        <button className="link" onClick={() => location.reload()}>
          Retry
        </button>
      </div>
    )
  if (user === undefined)
    return (
      <div className="empty" role="status">
        Opening Dayleaf…
      </div>
    )
  return user ? <Workspace key={user.id} user={user} onUser={onUser} /> : <Auth onUser={onUser} />
}

createRoot(document.getElementById('root')).render(<App />)
