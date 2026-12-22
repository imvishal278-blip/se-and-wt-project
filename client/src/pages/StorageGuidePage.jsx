import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Database,
  FileCode2,
  HardDrive,
  Layers,
  RefreshCw,
  Server,
  ShieldCheck,
} from 'lucide-react';
import { apiFetch } from '../api/client.js';
import { StatusBadge } from '../components/StatusBadge.jsx';

export default function StorageGuidePage() {
  const [data, setData] = useState(null);
  const [health, setHealth] = useState(null);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  async function loadStorage(isRefresh = false) {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const [storageRes, healthRes] = await Promise.all([
        apiFetch('/system/storage'),
        apiFetch('/health'),
      ]);
      setData(storageRes);
      setHealth(healthRes);
      if (storageRes.liveDocuments?.length > 0) {
        setSelectedDocId((prev) =>
          storageRes.liveDocuments.some((d) => d._id === prev)
            ? prev
            : storageRes.liveDocuments[0]._id
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadStorage(false);
  }, []);

  const selectedDoc =
    data?.liveDocuments?.find((d) => d._id === selectedDocId) || data?.liveDocuments?.[0] || null;

  return (
    <div className="container page" data-testid="storage-guide-page">
      <div className="toolbar">
        <div>
          <h1 style={{ fontSize: '1.65rem', display: 'flex', alignItems: 'center', gap: 10 }}>
            <Database size={24} /> Backend &amp; MongoDB Storage Architecture
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--ink-secondary)' }}>
            Live backend inspection showing how the Express API validates, connects, and stores
            projects, users, rubrics, and peer reviews in MongoDB.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link to="/showcase" className="btn btn-secondary btn-sm">
            <Award size={14} /> Public Showcase
          </Link>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => loadStorage(true)}
            disabled={refreshing}
            data-testid="refresh-storage-btn"
          >
            <RefreshCw size={14} />
            {refreshing ? 'Refreshing...' : 'Refresh Live DB Snapshot'}
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="card card-pad">Inspecting backend &amp; MongoDB storage...</div>
      ) : data ? (
        <>
          {/* Live Connection & Totals KPI Strip */}
          <div className="grid-4" style={{ marginBottom: 22 }}>
            <div className="card card-pad">
              <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>Database Engine</span>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                <CheckCircle2 size={18} color="var(--success)" />
                {data.database.engine} ({data.database.odm})
              </div>
              <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', marginTop: 4 }}>
                mode: {data.database.mode}
              </div>
            </div>

            <div className="card card-pad">
              <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>Storage Target</span>
              <div style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: 4 }}>
                {data.database.databaseName}
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)', marginTop: 4 }}>
                {data.database.hostType}
              </div>
            </div>

            <div className="card card-pad">
              <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>Stored Documents</span>
              <div style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--primary)' }} data-testid="storage-total-docs">
                {data.totals.totalDocuments}
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                {data.totals.projects} projects · {data.totals.users} users · {data.totals.reviews} reviews
              </div>
            </div>

            <div className="card card-pad">
              <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>API Health Check</span>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--success)', marginTop: 4 }}>
                {health?.status === 'ok' ? 'Online (200 OK)' : 'Checking...'}
              </div>
              <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--ink-muted)', marginTop: 4 }}>
                GET /api/health
              </div>
            </div>
          </div>

          {/* 4-Step Persistence Architecture Flow */}
          <div className="card card-pad" style={{ marginBottom: 22 }}>
            <h2 style={{ fontSize: '1.15rem', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={18} /> How Data Flows From Browser to MongoDB Storage
            </h2>
            <div className="grid-4" style={{ gap: 12 }}>
              {[
                {
                  step: '1. React UI',
                  icon: FileCode2,
                  detail: 'User submits form or score; client.js sends JSON over HTTPS to /api/* with Bearer JWT.',
                },
                {
                  step: '2. Express + Auth',
                  icon: ShieldCheck,
                  detail: 'requireAuth verifies JWT signature; requireRole checks student, reviewer, or admin access.',
                },
                {
                  step: '3. Mongoose ODM',
                  icon: Server,
                  detail: 'Schemas enforce types, enums, weights, bcrypt hashing, and UUID generation before write.',
                },
                {
                  step: '4. MongoDB Disk',
                  icon: HardDrive,
                  detail: 'Collections (users, projects, rubrics, reviews) persist on mounted MongoDB volume.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 12,
                      padding: 14,
                      background: 'var(--surface-muted)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 6 }}>
                      <Icon size={16} color="var(--primary)" />
                      <span>{item.step}</span>
                      <ArrowRight size={14} style={{ marginLeft: 'auto', opacity: 0.45 }} />
                    </div>
                    <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                      {item.detail}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* MongoDB Collections & Live Counts */}
          <div className="grid-2" style={{ marginBottom: 22 }}>
            {data.collections.map((col) => (
              <div key={col.name} className="card card-pad" data-testid={`collection-card-${col.name}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div>
                    <span className="mono" style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--primary)' }}>
                      {col.name}
                    </span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginLeft: 8 }}>
                      Mongoose Model: <strong>{col.model}</strong>
                    </span>
                  </div>
                  <span className="score-badge">{col.count} docs</span>
                </div>

                <p style={{ margin: '0 0 10px', fontSize: '0.85rem', color: 'var(--ink-secondary)' }}>
                  {col.howStored}
                </p>

                <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginBottom: 8 }}>
                  <strong>Key Index:</strong> <span className="mono">{col.primaryKey}</span>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {col.schemaFields.map((field) => (
                    <span key={field} className="chip mono" style={{ fontSize: '0.73rem' }}>
                      {field}
                    </span>
                  ))}
                </div>

                {col.name === 'projects' && (
                  <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border)', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {Object.entries(data.statusBreakdown).map(([status, count]) => (
                      <span key={status} className="chip" style={{ fontSize: '0.75rem' }}>
                        {status}: <strong>{count}</strong>
                      </span>
                    ))}
                  </div>
                )}

                {col.name === 'users' && (
                  <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border)', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {Object.entries(data.roleBreakdown).map(([role, count]) => (
                      <span key={role} className={`role-chip ${role}`}>
                        {role}: {count}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Backend API Storage Routes Table */}
          <div className="card card-pad" style={{ marginBottom: 22 }}>
            <h2 style={{ fontSize: '1.15rem', marginBottom: 12 }}>Backend REST API Routes &amp; Storage Operations</h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Method</th>
                    <th>Endpoint</th>
                    <th>Access Guard</th>
                    <th>Collections</th>
                    <th>What Gets Stored / Queried</th>
                  </tr>
                </thead>
                <tbody>
                  {data.apiRoutes.map((route) => (
                    <tr key={`${route.method}-${route.path}`}>
                      <td><span className="chip mono" style={{ fontWeight: 700 }}>{route.method}</span></td>
                      <td className="mono" style={{ fontSize: '0.82rem' }}>{route.path}</td>
                      <td>{route.guard}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                          {route.collections.map((c) => (
                            <span key={c} className="chip mono" style={{ fontSize: '0.72rem' }}>{c}</span>
                          ))}
                        </div>
                      </td>
                      <td style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>{route.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Live MongoDB Document Inspector */}
          <div className="card card-pad">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
              <div>
                <h2 style={{ fontSize: '1.15rem' }}>Live Stored Project Document Inspector (MongoDB)</h2>
                <p style={{ margin: '2px 0 0', fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                  Select any live record from the <code className="mono">projects</code> collection to inspect its stored JSON, embedded <code className="mono">revisions[]</code>, and <code className="mono">timeline[]</code>.
                </p>
              </div>
              <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                Snapshot: {new Date(data.inspectedAt).toLocaleString()}
              </span>
            </div>

            <div className="grid-2" style={{ alignItems: 'start' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {data.liveDocuments.map((doc) => {
                  const isSelected = selectedDoc?._id === doc._id;
                  return (
                    <button
                      key={doc._id}
                      type="button"
                      onClick={() => setSelectedDocId(doc._id)}
                      style={{
                        textAlign: 'left',
                        padding: 12,
                        borderRadius: 10,
                        border: isSelected ? '2px solid var(--primary)' : '1px solid var(--border)',
                        background: isSelected ? 'var(--primary-soft)' : '#fff',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <strong style={{ fontSize: '0.92rem', color: 'var(--ink)' }}>{doc.title}</strong>
                        <StatusBadge status={doc.status} />
                      </div>
                      <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                        uuid: {doc.projectUuid} · v{doc.currentVersion} · {doc.revisions.length} revisions
                      </div>
                    </button>
                  );
                })}
              </div>

              <div
                style={{
                  background: '#0f172a',
                  color: '#e2e8f0',
                  borderRadius: 12,
                  padding: 14,
                  overflowX: 'auto',
                  maxHeight: 460,
                  fontSize: '0.78rem',
                }}
              >
                <div className="mono" style={{ color: '#94a3b8', marginBottom: 8 }}>
                  // Sanitized MongoDB Document (projects collection)
                </div>
                <pre className="mono" style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }} data-testid="live-json-inspector">
                  {selectedDoc ? JSON.stringify(selectedDoc, null, 2) : 'No documents found.'}
                </pre>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
