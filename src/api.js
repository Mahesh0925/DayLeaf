export async function api(path, method = 'GET', body = {}, accountId) {
  const response = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(accountId && { 'X-Account': accountId }) },
    body: method === 'GET' ? undefined : JSON.stringify(body),
  })
  if (response.status === 204) return null
  const data = await response.json()
  if (!response.ok) {
    if (response.status === 401 && accountId) window.dispatchEvent(new Event('session-expired'))
    throw Object.assign(new Error(data.error || 'Request failed.'), { status: response.status })
  }
  return data
}
