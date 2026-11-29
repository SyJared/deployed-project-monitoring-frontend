import { authFetch } from '../jwt/http'

async function request(url, options, fallbackMessage) {
  const response = await authFetch(url, options)
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.message || fallbackMessage)
  }
  return data
}

const githubUrl = (projectId) => `/api/projects/${encodeURIComponent(projectId)}/github`

export function getGitHubConnection(projectId) {
  return request(githubUrl(projectId), { method: 'GET' }, 'Unable to load the GitHub connection.')
}

export function connectGitHub(projectId, repository) {
  return request(
    githubUrl(projectId),
    { method: 'PUT', body: JSON.stringify({ repository }) },
    'Unable to connect this repository.'
  )
}

export function disconnectGitHub(projectId) {
  return request(githubUrl(projectId), { method: 'DELETE' }, 'Unable to disconnect this repository.')
}