import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Edit3, Eye, GitBranch, PlusCircle, Send } from 'lucide-react';
import { apiFetch } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { SdgBadge, StatusBadge } from '../components/StatusBadge.jsx';
import ProjectDetailModal from '../components/ProjectDetailModal.jsx';
import { downloadProjectPdf } from '../utils/pdfExport.js';

export default function DashboardPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Revision state
  const [activeRevisionId, setActiveRevisionId] = useState(null);
  const [revSummary, setRevSummary] = useState('');
  const [revChanges, setRevChanges] = useState('');
  const [revRepoUrl, setRevRepoUrl] = useState('');

  // Edit project state
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editTagline, setEditTagline] = useState('');
  const [editAbstract, setEditAbstract] = useState('');
  const [editNote, setEditNote] = useState('');

  const [selectedProject, setSelectedProject] = useState(null);

  async function loadProjects() {
    setLoading(true);
    try {
      const res = await apiFetch('/projects');
      setProjects(res.projects || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (user) loadProjects();
  }, [user]);

  if (!user) {
    return (
      <div className="container page">
        <div className="alert alert-error">Please sign in to view your submissions.</div>
      </div>
    );
  }

  async function handleSubmitDraft(projectId) {
    setError('');
    setMessage('');
    try {
      await apiFetch(`/projects/${projectId}/submit`, { method: 'PATCH' });
      setMessage('Draft submitted for admin reviewer assignment.');
      await loadProjects();
    } catch (err) {
      setError(err.message);
    }
  }

  function startEdit(proj) {
    setActiveRevisionId(null);
    setEditingId(editingId === proj.id ? null : proj.id);
    setEditTitle(proj.title);
    setEditTagline(proj.tagline);
    setEditAbstract(proj.abstract);
    setEditNote('');
  }

  async function handleSaveEdit(e, projectId) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await apiFetch(`/projects/${projectId}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: editTitle,
          tagline: editTagline,
          abstract: editAbstract,
          editNote: editNote || 'Updated project details and documentation.',
        }),
      });
      setEditingId(null);
      setMessage('Project updated and logged in Revision History.');
      await loadProjects();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSubmitRevision(e, projectId) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await apiFetch(`/projects/${projectId}/revisions`, {
        method: 'POST',
        body: JSON.stringify({
          summary: revSummary,
          changesMade: revChanges,
          repoUrl: revRepoUrl || undefined,
        }),
      });
      setActiveRevisionId(null);
      setRevSummary('');
      setRevChanges('');
      setRevRepoUrl('');
      setMessage('Revision uploaded and sent back for peer re-evaluation.');
      await loadProjects();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="container page">
      <div className="toolbar">
        <div>
          <h1 style={{ fontSize: '1.65rem' }}>My Project Submissions</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--ink-secondary)', fontSize: '0.92rem' }}>
            Edit projects, inspect revision history &amp; rubric feedback, download PDF cards, and submit revisions.
          </p>
        </div>
        <Link to="/submit" className="btn btn-primary" data-testid="dashboard-new-project-btn">
          <PlusCircle size={16} /> New Submission
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success" data-testid="dashboard-success-msg">{message}</div>}

      {loading ? (
        <div className="card card-pad">Loading your submissions...</div>
      ) : projects.length === 0 ? (
        <div className="card card-pad">You have not submitted any projects yet.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {projects.map((proj) => (
            <div
              key={proj.id}
              className="card card-pad"
              data-testid="student-project-row"
              data-project-title={proj.title}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, flexWrap: 'wrap' }}>
                <div style={{ maxWidth: 660 }}>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                    {proj.sdgTags?.map((tag) => (
                      <SdgBadge key={tag} tag={tag} />
                    ))}
                    <StatusBadge status={proj.status} />
                    <span className="chip mono" data-testid="project-version-chip">
                      v{proj.currentVersion || 1}
                    </span>
                    {proj.averageScore !== null && proj.averageScore !== undefined && (
                      <span className="score-badge">Score: {proj.averageScore}/100</span>
                    )}
                  </div>

                  <h3 style={{ fontSize: '1.2rem', marginBottom: 4 }}>{proj.title}</h3>
                  <p style={{ margin: 0, color: 'var(--ink-secondary)', fontSize: '0.9rem' }}>
                    {proj.tagline}
                  </p>
                  <div style={{ marginTop: 8, fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                    <strong>UUID:</strong> <span className="mono">{proj.projectUuid}</span> ·{' '}
                    <strong>Assigned Reviewers:</strong>{' '}
                    {proj.assignedReviewers?.length
                      ? proj.assignedReviewers.map((r) => r.name).join(', ')
                      : 'Awaiting admin assignment'}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => downloadProjectPdf(proj)}
                  >
                    <Download size={14} /> PDF
                  </button>

                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setSelectedProject(proj)}
                    data-testid="inspect-student-project-btn"
                  >
                    <Eye size={14} /> Feedback &amp; History
                  </button>

                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => startEdit(proj)}
                    data-testid="edit-project-btn"
                  >
                    <Edit3 size={14} /> Edit
                  </button>

                  {proj.status === 'Draft' && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleSubmitDraft(proj.id)}
                      data-testid="submit-draft-btn"
                    >
                      <Send size={14} /> Finalize &amp; Submit
                    </button>
                  )}

                  {proj.status !== 'Draft' && (
                    <button
                      type="button"
                      className="btn btn-warning btn-sm"
                      onClick={() => {
                        setEditingId(null);
                        setActiveRevisionId(activeRevisionId === proj.id ? null : proj.id);
                        setRevRepoUrl(proj.repoUrl || '');
                      }}
                      data-testid="open-revision-btn"
                    >
                      <GitBranch size={14} /> Submit Revision
                    </button>
                  )}
                </div>
              </div>

              {proj.reviews?.length > 0 && (
                <div style={{ marginTop: 14, padding: 12, borderRadius: 10, background: 'var(--surface-muted)', fontSize: '0.86rem' }}>
                  <strong>Latest Peer Review ({proj.reviews[0].decision} · {proj.reviews[0].weightedTotal}/100):</strong>{' '}
                  {proj.reviews[0].overallFeedback}
                  {proj.reviews[0].actionableImprovements && (
                    <div style={{ marginTop: 4, color: 'var(--warning)' }}>
                      <strong>Requested Changes:</strong> {proj.reviews[0].actionableImprovements}
                    </div>
                  )}
                </div>
              )}

              {editingId === proj.id && (
                <form
                  onSubmit={(e) => handleSaveEdit(e, proj.id)}
                  style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--border)' }}
                  data-testid="edit-project-form"
                >
                  <h4 style={{ fontSize: '0.98rem', marginBottom: 10 }}>Edit Project Details</h4>
                  <div className="field">
                    <label>Project Title</label>
                    <input className="input" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} required />
                  </div>
                  <div className="field">
                    <label>Tagline</label>
                    <input className="input" value={editTagline} onChange={(e) => setEditTagline(e.target.value)} required />
                  </div>
                  <div className="field">
                    <label>Abstract</label>
                    <textarea className="textarea" rows={3} value={editAbstract} onChange={(e) => setEditAbstract(e.target.value)} required />
                  </div>
                  <div className="field">
                    <label>Edit Summary (logged in Revision History)</label>
                    <input className="input" value={editNote} onChange={(e) => setEditNote(e.target.value)} placeholder="e.g. Clarified architecture diagram description" />
                  </div>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button type="submit" className="btn btn-primary btn-sm" data-testid="save-edit-btn">Save Changes</button>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditingId(null)}>Cancel</button>
                  </div>
                </form>
              )}

              {activeRevisionId === proj.id && (
                <form
                  onSubmit={(e) => handleSubmitRevision(e, proj.id)}
                  style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--border)' }}
                  data-testid="revision-form"
                >
                  <h4 style={{ fontSize: '0.98rem', marginBottom: 10 }}>
                    Upload Revision v{(proj.currentVersion || 1) + 1}
                  </h4>
                  <div className="field">
                    <label>Revision Summary *</label>
                    <input
                      className="input"
                      value={revSummary}
                      onChange={(e) => setRevSummary(e.target.value)}
                      placeholder="e.g. Added automated unit tests and accessible contrast mode"
                      required
                      data-testid="revision-summary-input"
                    />
                  </div>
                  <div className="field">
                    <label>Changes Made Against Reviewer Feedback *</label>
                    <textarea
                      className="textarea"
                      rows={3}
                      value={revChanges}
                      onChange={(e) => setRevChanges(e.target.value)}
                      placeholder="Detail how each rubric point was addressed..."
                      required
                      data-testid="revision-changes-input"
                    />
                  </div>
                  <div className="field">
                    <label>Updated Repository URL (optional)</label>
                    <input
                      className="input"
                      value={revRepoUrl}
                      onChange={(e) => setRevRepoUrl(e.target.value)}
                      data-testid="revision-repo-input"
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button type="submit" className="btn btn-primary btn-sm" data-testid="submit-revision-btn">
                      Publish Revision v{(proj.currentVersion || 1) + 1}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setActiveRevisionId(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          ))}
        </div>
      )}

      <ProjectDetailModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </div>
  );
}
