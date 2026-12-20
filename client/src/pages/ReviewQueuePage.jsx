import { useEffect, useState } from 'react';
import { ClipboardCheck, CheckCircle2, RotateCcw, Eye } from 'lucide-react';
import { apiFetch } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { SdgBadge, StatusBadge } from '../components/StatusBadge.jsx';
import ProjectDetailModal from '../components/ProjectDetailModal.jsx';

export default function ReviewQueuePage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeProjectId, setActiveProjectId] = useState(null);
  const [scoresMap, setScoresMap] = useState({});
  const [commentsMap, setCommentsMap] = useState({});
  const [overallFeedback, setOverallFeedback] = useState('');
  const [strengths, setStrengths] = useState('');
  const [actionableImprovements, setActionableImprovements] = useState('');
  const [decision, setDecision] = useState('Approve');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [inspectedProject, setInspectedProject] = useState(null);

  async function loadAssigned() {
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
    if (user) loadAssigned();
  }, [user]);

  if (!user || (user.role !== 'reviewer' && user.role !== 'admin')) {
    return (
      <div className="container page">
        <div className="alert alert-error" data-testid="reviewer-forbidden">
          Access denied. Peer Reviewer / Viewer privileges required.
        </div>
      </div>
    );
  }

  function openEvaluation(project) {
    const criteria = project.rubric?.criteria || [];
    const initialScores = {};
    const initialComments = {};
    criteria.forEach((c) => {
      initialScores[c.key] = 4;
      initialComments[c.key] = '';
    });
    setScoresMap(initialScores);
    setCommentsMap(initialComments);
    setOverallFeedback('');
    setStrengths('');
    setActionableImprovements('');
    setDecision('Approve');
    setError('');
    setMessage('');
    setActiveProjectId(project.id);
  }

  function computeLiveTotal(project) {
    const criteria = project.rubric?.criteria || [];
    return Math.round(
      criteria.reduce((sum, c) => {
        const val = Number(scoresMap[c.key] || 0);
        return sum + (val / (c.maxScore || 5)) * c.weight;
      }, 0)
    );
  }

  async function handleSubmitReview(e, project) {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      const criteria = project.rubric?.criteria || [];
      const payload = {
        projectId: project.id,
        scores: criteria.map((c) => ({
          criterionKey: c.key,
          score: Number(scoresMap[c.key]),
          comment: commentsMap[c.key] || '',
        })),
        overallFeedback,
        strengths,
        actionableImprovements,
        decision,
      };
      const res = await apiFetch('/reviews', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setMessage(
        `Evaluation submitted (${res.review.weightedTotal}/100 · ${res.review.decision}). Project status is now "${res.projectStatus}".`
      );
      setActiveProjectId(null);
      await loadAssigned();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container page">
      <div style={{ marginBottom: 22 }}>
        <h1 style={{ fontSize: '1.65rem' }}>Reviewer Dashboard &amp; Assignments</h1>
        <p style={{ margin: '4px 0 0', color: 'var(--ink-secondary)' }}>
          Evaluate assigned student projects against weighted SDG 4 &amp; SDG 9 rubric criteria.
        </p>
      </div>

      {error && <div className="alert alert-error" data-testid="review-error">{error}</div>}
      {message && <div className="alert alert-success" data-testid="review-success">{message}</div>}

      {loading ? (
        <div className="card card-pad">Loading assigned review queue...</div>
      ) : projects.length === 0 ? (
        <div className="card card-pad">No projects are currently assigned to you.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {projects.map((proj) => {
            const isOpen = activeProjectId === proj.id;
            const liveTotal = isOpen ? computeLiveTotal(proj) : null;
            return (
              <div
                key={proj.id}
                className="card card-pad"
                data-testid="review-queue-row"
                data-project-title={proj.title}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ maxWidth: 660 }}>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                      {proj.sdgTags?.map((tag) => (
                        <SdgBadge key={tag} tag={tag} />
                      ))}
                      <StatusBadge status={proj.status} />
                      <span className="chip mono">v{proj.currentVersion || 1}</span>
                      {proj.averageScore !== null && proj.averageScore !== undefined && (
                        <span className="score-badge">Current Avg: {proj.averageScore}/100</span>
                      )}
                    </div>
                    <h3 style={{ fontSize: '1.18rem', marginBottom: 4 }}>{proj.title}</h3>
                    <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
                      {proj.tagline} — <strong>Author:</strong> {proj.author?.name}
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setInspectedProject(proj)}
                    >
                      <Eye size={14} /> Project &amp; History
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => (isOpen ? setActiveProjectId(null) : openEvaluation(proj))}
                      data-testid="open-review-btn"
                    >
                      <ClipboardCheck size={15} />
                      {isOpen ? 'Close Rubric' : 'Evaluate with Rubric'}
                    </button>
                  </div>
                </div>

                {proj.revisions?.length > 1 && (
                  <div style={{ marginTop: 10, padding: 10, borderRadius: 8, background: '#f8fafc', border: '1px solid var(--border)', fontSize: '0.84rem' }}>
                    <strong>Latest Revision (v{proj.currentVersion}):</strong>{' '}
                    {proj.revisions[proj.revisions.length - 1].summary} —{' '}
                    {proj.revisions[proj.revisions.length - 1].changesMade}
                  </div>
                )}

                {isOpen && (
                  <form
                    onSubmit={(e) => handleSubmitReview(e, proj)}
                    style={{ marginTop: 18, paddingTop: 18, borderTop: '1px solid var(--border)' }}
                    data-testid="rubric-evaluation-form"
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                      <h4 style={{ fontSize: '1.05rem' }}>
                        {proj.rubric?.title || 'Evaluation Rubric'}
                      </h4>
                      <span className="score-badge" data-testid="live-weighted-score">
                        Live Weighted Total: {liveTotal}/100
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 16 }}>
                      {proj.rubric?.criteria?.map((c) => (
                        <div
                          key={c.key}
                          style={{
                            border: '1px solid var(--border)',
                            borderRadius: 10,
                            padding: 14,
                            background: '#fcfdff',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                            <strong>{c.label}</strong>
                            <span className="chip mono">Weight: {c.weight}%</span>
                          </div>
                          <p style={{ margin: '4px 0 8px', fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                            {c.description}
                          </p>

                          <div className="score-grid" role="group" aria-label={`Score for ${c.label}`}>
                            {[1, 2, 3, 4, 5].map((val) => (
                              <button
                                key={val}
                                type="button"
                                className={`score-btn ${scoresMap[c.key] === val ? 'selected' : ''}`}
                                onClick={() => setScoresMap({ ...scoresMap, [c.key]: val })}
                                data-testid={`score-${c.key}-${val}`}
                              >
                                {val}
                              </button>
                            ))}
                          </div>

                          <input
                            className="input"
                            style={{ marginTop: 6 }}
                            placeholder={`Criterion comment for ${c.label}...`}
                            value={commentsMap[c.key] || ''}
                            onChange={(e) => setCommentsMap({ ...commentsMap, [c.key]: e.target.value })}
                            data-testid={`comment-${c.key}`}
                          />
                        </div>
                      ))}
                    </div>

                    <div className="field">
                      <label>Overall Peer Feedback *</label>
                      <textarea
                        className="textarea"
                        rows={3}
                        required
                        value={overallFeedback}
                        onChange={(e) => setOverallFeedback(e.target.value)}
                        placeholder="Summarize technical merits and SDG alignment..."
                        data-testid="review-overall-feedback"
                      />
                    </div>

                    <div className="grid-2" style={{ gap: 14 }}>
                      <div className="field">
                        <label>Key Strengths</label>
                        <input
                          className="input"
                          value={strengths}
                          onChange={(e) => setStrengths(e.target.value)}
                          placeholder="What stood out positively?"
                          data-testid="review-strengths"
                        />
                      </div>
                      <div className="field">
                        <label>Actionable Improvements</label>
                        <input
                          className="input"
                          value={actionableImprovements}
                          onChange={(e) => setActionableImprovements(e.target.value)}
                          placeholder="Specific changes needed if requesting revisions"
                          data-testid="review-improvements"
                        />
                      </div>
                    </div>

                    <div className="field">
                      <label>Final Review Decision *</label>
                      <div style={{ display: 'flex', gap: 10 }}>
                        <button
                          type="button"
                          className={`btn ${decision === 'Approve' ? 'btn-success' : 'btn-secondary'}`}
                          onClick={() => setDecision('Approve')}
                          data-testid="decision-approve"
                        >
                          <CheckCircle2 size={15} /> Approve for Showcase
                        </button>
                        <button
                          type="button"
                          className={`btn ${decision === 'Request Revisions' ? 'btn-warning' : 'btn-secondary'}`}
                          onClick={() => setDecision('Request Revisions')}
                          data-testid="decision-revisions"
                        >
                          <RotateCcw size={15} /> Request Revisions
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={submitting}
                      data-testid="submit-review-btn"
                    >
                      {submitting ? 'Submitting Evaluation...' : 'Submit Rubric Evaluation'}
                    </button>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ProjectDetailModal
        project={inspectedProject}
        onClose={() => setInspectedProject(null)}
      />
    </div>
  );
}
