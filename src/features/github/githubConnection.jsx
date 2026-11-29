import { useEffect, useRef, useState } from 'react'
import { connectGitHub, disconnectGitHub, getGitHubConnection } from '../../api/github'
import './githubConnection.css'

const NETWORK_MESSAGE = 'Could not reach the server. Make sure the backend is running.'

function describeError(error, fallback) {
  return error instanceof TypeError ? NETWORK_MESSAGE : error?.message || fallback
}

// Only ever link to github.com, whatever the server sent.
function safeGitHubUrl(url) {
  return typeof url === 'string' && url.startsWith('https://github.com/') ? url : null
}

function formatDate(value) {
  if (!value) return 'N/A'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'N/A' : date.toLocaleString()
}

function GitHubConnection({ projectId }) {
  const [connection, setConnection] = useState(null)
  const [isLoading, setIsLoading] = useState(Boolean(projectId))
  const [loadError, setLoadError] = useState('')
  const [reloadCount, setReloadCount] = useState(0)

  const [repository, setRepository] = useState('')
  const [formError, setFormError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isConfirmingDisconnect, setIsConfirmingDisconnect] = useState(false)
  const [disconnectError, setDisconnectError] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const isBusyRef = useRef(false)

  useEffect(() => {
    if (!projectId) return

    let isCurrentRequest = true

    async function load() {
      try {
        const result = await getGitHubConnection(projectId)
        if (!isCurrentRequest) return
        setConnection(result)
        setLoadError('')
      } catch (error) {
        if (isCurrentRequest) setLoadError(describeError(error, 'Unable to load the GitHub connection.'))
      } finally {
        if (isCurrentRequest) setIsLoading(false)
      }
    }

    load()
    return () => { isCurrentRequest = false }
  }, [projectId, reloadCount])

  function retryLoading() {
    setIsLoading(true)
    setLoadError('')
    setReloadCount((count) => count + 1)
  }

  async function handleConnect(event) {
    event.preventDefault()
    if (isBusyRef.current) return

    const value = repository.trim()
    if (!value) {
      setFormError('Enter a repository, like owner/name or https://github.com/owner/name.')
      return
    }

    isBusyRef.current = true
    setIsSaving(true)
    setFormError('')
    setStatusMessage('')

    try {
      const result = await connectGitHub(projectId, value)
      setConnection(result)
      setRepository('')
      setStatusMessage(`Connected to ${result.repository}.`)
    } catch (error) {
      setFormError(describeError(error, 'Unable to connect this repository.'))
    } finally {
      isBusyRef.current = false
      setIsSaving(false)
    }
  }

  async function handleDisconnect() {
    if (isBusyRef.current) return

    isBusyRef.current = true
    setIsSaving(true)
    setDisconnectError('')

    try {
      const result = await disconnectGitHub(projectId)
      setConnection(result)
      setIsConfirmingDisconnect(false)
      setStatusMessage('Repository disconnected.')
    } catch (error) {
      setDisconnectError(describeError(error, 'Unable to disconnect this repository.'))
    } finally {
      isBusyRef.current = false
      setIsSaving(false)
    }
  }

  const repositoryUrl = safeGitHubUrl(connection?.url)

  return (
    <section className="project-detail-section github-connection" aria-labelledby="github-heading">
      <h2 id="github-heading">GitHub repository</h2>

      {!projectId ? (
        <p role="status">A project is required to connect a repository.</p>
      ) : isLoading ? (
        <p aria-live="polite">Loading GitHub connection…</p>
      ) : loadError ? (
        <>
          <p className="project-detail-error" role="status">{loadError}</p>
          <button type="button" className="github-secondary-button" onClick={retryLoading}>Try again</button>
        </>
      ) : connection?.connected ? (
        <>
          <dl>
            <div>
              <dt>Repository</dt>
              <dd>
                {repositoryUrl ? (
                  <a className="github-repo-link" href={repositoryUrl} target="_blank" rel="noreferrer noopener">
                    {connection.repository} <span aria-hidden="true">↗</span>
                  </a>
                ) : (
                  connection.repository
                )}
              </dd>
            </div>
            <div>
              <dt>Default branch</dt>
              <dd>{connection.default_branch ?? 'N/A'}</dd>
            </div>
            <div>
              <dt>Connected</dt>
              <dd>{formatDate(connection.connected_at)}</dd>
            </div>
          </dl>

          <div className="github-actions">
            {isConfirmingDisconnect ? (
              <>
                <span className="github-confirm-text" id="github-confirm-text">Disconnect this repository?</span>
                <button
                  type="button"
                  className="github-danger-button"
                  aria-describedby="github-confirm-text"
                  onClick={handleDisconnect}
                  disabled={isSaving}
                >
                  {isSaving ? 'Disconnecting…' : 'Yes, disconnect'}
                </button>
                <button
                  type="button"
                  className="github-secondary-button"
                  onClick={() => { setIsConfirmingDisconnect(false); setDisconnectError('') }}
                  disabled={isSaving}
                >
                  Cancel
                </button>
              </>
            ) : (
              <button type="button" className="github-secondary-button" onClick={() => { setIsConfirmingDisconnect(true); setStatusMessage('') }}>
                Disconnect
              </button>
            )}
          </div>
          {disconnectError && <p className="project-detail-error github-message" role="alert">{disconnectError}</p>}
        </>
      ) : (
        <>
          <p>
            Link this project to its public GitHub repository. This is the first step toward showing
            real commit details for each deployment.
          </p>
          <form className="github-form" onSubmit={handleConnect} noValidate>
            <label htmlFor="github-repository">Repository</label>
            <div className="github-form-row">
              <input
                id="github-repository"
                type="text"
                value={repository}
                placeholder="owner/name or https://github.com/owner/name"
                autoComplete="off"
                spellCheck={false}
                disabled={isSaving}
                aria-describedby={formError ? 'github-help github-error' : 'github-help'}
                aria-invalid={formError ? 'true' : undefined}
                onChange={(event) => setRepository(event.target.value)}
              />
              <button type="submit" className="github-primary-button" disabled={isSaving}>
                {isSaving ? 'Connecting…' : 'Connect'}
              </button>
            </div>
            <p className="github-help" id="github-help">Public repositories only for now.</p>
            {formError && <p className="project-detail-error github-message" id="github-error" role="alert">{formError}</p>}
          </form>
        </>
      )}

      <p className="github-status" role="status" aria-live="polite">{statusMessage}</p>
    </section>
  )
}

export default GitHubConnection