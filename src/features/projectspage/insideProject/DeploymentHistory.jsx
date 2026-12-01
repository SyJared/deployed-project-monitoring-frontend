import { useEffect, useState } from 'react'
import { getDeploymentHistory } from '../../../api/deployments.js'

function formatDate(value) {
  if (!value) return 'N/A'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}

const styles = {
  section: { padding: '1.5rem', borderRadius: '16px', background: 'linear-gradient(145deg, #fff 0%, #f8fafc 100%)', border: '1px solid #e2e8f0', boxShadow: '0 8px 24px rgba(15, 23, 42, 0.05)' },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.25rem' },
  eyebrow: { margin: '0 0 0.25rem', color: '#64748b', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' },
  title: { margin: 0, color: '#0f172a', fontSize: '1.35rem', fontWeight: 700 },
  count: { display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.45rem 0.75rem', borderRadius: '999px', background: '#eff6ff', color: '#1d4ed8', fontSize: '0.82rem', fontWeight: 700 },
  list: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 310px), 1fr))', gap: '1rem', padding: 0, margin: 0, listStyle: 'none' },
  card: { padding: '1.1rem 1.15rem', borderRadius: '12px', background: '#fff', border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(15, 23, 42, 0.035)' },
  cardTop: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', paddingBottom: '0.85rem', marginBottom: '0.9rem', borderBottom: '1px solid #f1f5f9' },
  version: { margin: 0, color: '#0f172a', fontSize: '1.05rem', fontWeight: 700 },
  environment: { padding: '0.3rem 0.6rem', borderRadius: '6px', background: '#ecfdf5', color: '#047857', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' },
  details: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.85rem 1rem' },
  label: { display: 'block', marginBottom: '0.25rem', color: '#64748b', fontSize: '0.72rem', fontWeight: 600 },
  value: { display: 'block', color: '#1e293b', fontSize: '0.86rem', fontWeight: 600, overflowWrap: 'anywhere' },
  code: { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '0.8rem' },
  message: { margin: 0, padding: '1.25rem', borderRadius: '10px', background: '#f8fafc', color: '#64748b', textAlign: 'center' },
}

function Detail({ label, value, code = false }) {
  return <div><span style={styles.label}>{label}</span><span style={{ ...styles.value, ...(code ? styles.code : {}) }}>{value || 'N/A'}</span></div>
}

function DeploymentHistory({ projectId }) {
  const [deployments, setDeployments] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isCurrentRequest = true

    async function loadDeployments() {
      setIsLoading(true)
      setError('')

      try {
        const result = await getDeploymentHistory(projectId)
        const records = Array.isArray(result) ? result : result.deployments
        if (!Array.isArray(records)) {
          throw new Error('The server returned an invalid deployment history.')
        }
        if (isCurrentRequest) setDeployments(records)
      } catch (requestError) {
        if (isCurrentRequest) {
          setError(requestError instanceof TypeError
            ? 'Could not reach the server. Make sure the backend is running.'
            : requestError.message || 'Unable to fetch deployment history.')
        }
      } finally {
        if (isCurrentRequest) setIsLoading(false)
      }
    }

    if (projectId) loadDeployments()
    else {
      setError('A project is required to show deployment history.')
      setIsLoading(false)
    }

    return () => { isCurrentRequest = false }
  }, [projectId])

  return (
    <section className="project-detail-section" aria-labelledby="deployment-history-heading" style={styles.section}>
      <div style={styles.header}>
        <div><p style={styles.eyebrow}>Release activity</p><h2 id="deployment-history-heading" style={styles.title}>Deployment history</h2></div>
        {!isLoading && !error && <span style={styles.count} aria-label={`${deployments.length} deployments`}><span aria-hidden="true">↗</span> {deployments.length} {deployments.length === 1 ? 'deployment' : 'deployments'}</span>}
      </div>
      {isLoading ? (
        <p aria-live="polite" style={styles.message}>Loading deployment history…</p>
      ) : error ? (
        <p role="status" style={styles.message}>{error}</p>
      ) : deployments.length === 0 ? (
        <p className="project-detail-empty" style={styles.message}>No deployments recorded for this project yet.</p>
      ) : (
        <ul style={styles.list}>
          {deployments.map((deployment, index) => (
            <li className="project-detail-history-item" style={styles.card} key={deployment.id ?? `${deployment.created_at ?? deployment.deployed_at ?? 'deployment'}-${index}`}>
              <div style={styles.cardTop}>
                <p style={styles.version}>{deployment.version || 'Unversioned release'}</p>
                <span style={styles.environment}>{deployment.environment || 'Unknown env'}</span>
              </div>
              <div style={styles.details}>
                <Detail label="Deployment ID" value={deployment.deployment_id} code />
                <Detail label="Commit" value={deployment.commit_hash} code />
                <Detail label="Deployed" value={formatDate(deployment.deployed_at)} />
                <Detail label="Received" value={formatDate(deployment.received_at)} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default DeploymentHistory
