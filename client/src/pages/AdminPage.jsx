import { useEffect, useState } from 'react';
import { Eye, Plus, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { apiFetch } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { SdgBadge, StatusBadge } from '../components/StatusBadge.jsx';
import ProjectDetailModal from '../components/ProjectDetailModal.jsx';

export default function AdminPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('assignments');
  const [projects, setProjects] = useState([]);
  const [reviewers, setReviewers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [rubrics, setRubrics] = useState([]);
  const [selectedReviewers, setSelectedReviewers] = useState({});
  const [selectedRubric, setSelectedRubric] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [inspectedProject, setInspectedProject] = useState(null);

  // Rubric builder state
  const [rubricTitle, setRubricTitle] = useState('');
  const [rubricDesc, setRubricDesc] = useState('');
  const [criteria, setCriteria] = useState([
    { key: 'innovation', label: 'Innovation & SDG Impact', description: 'Alignment with SDG 4/9.', weight: 50, maxScore: 5 },
    { key: 'engineering', label: 'Engineering Rigor & QA', description: 'Code quality and testing.', weight: 50, maxScore: 5 },
  ]);

  async function loadAll() {
    setLoading(true);
    try {
      const [projRes, revRes, usersRes, rubRes] = await Promise.all([
        apiFetch('/projects'),
        apiFetch('/auth/reviewers'),
        apiFetch('/auth/users'),
        apiFetch('/rubrics'),
      ]);
      const loadedProjects = projRes.projects || [];
      setProjects(loadedProjects);
      setReviewers(revRes.reviewers || []);
      setAllUsers(usersRes.users || []);
      setRubrics(rubRes.rubrics || []);

      const revMap = {};
      const rubMap = {};
      for (const p of loadedProjects) {
        revMap[p.id] = (p.assignedReviewers || []).map((r) => r._id || r.id);
        rubMap[p.id] = p.rubric?._id || '';
      }
      setSelectedReviewers(revMap);
      setSelectedRubric(rubMap);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAll();
    } else {
      setLoading(false);
    }
  }, [user]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="container page">
        <div className="alert alert-error" data-testid="admin-forbidden">
          Access denied. Admin Portal privileges are required to manage users, reviewer assignments, and rubrics.
        </div>
      </div>
    );
  }

  function toggleReviewer(projectId, reviewerId) {
    setSelectedReviewers((prev) => {
      const current = prev[projectId] || [];
      const exists = current.includes(reviewerId);
      return {
        ...prev,
        [projectId]: exists ? current.filter((id) => id !== reviewerId) : [...current, reviewerId],
      };
    });
  }

  async function handleAssign(projectId) {
    setError('');
    setMessage('');
    try {
      const reviewerIds = selectedReviewers[projectId] || [];
      const rubricId = selectedRubric[projectId] || undefined;
      await apiFetch(`/projects/${projectId}/assign`, {
        method: 'PATCH',
        body: JSON.stringify({ reviewerIds, rubricId }),
      });
      setMessage('Reviewers assigned by Admin and project moved to Under Review.');
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateRubric(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await apiFetch('/rubrics', {
        method: 'POST',
        body: JSON.stringify({
          title: rubricTitle,
          description: rubricDesc,
          criteria,
        }),
      });
      setRubricTitle('');
      setRubricDesc('');
      setMessage('Custom weighted rubric created.');
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  const pendingCount = projects.filter((p) => p.status === 'Submitted').length;
  const approvedCount = projects.filter((p) => p.status === 'Approved').length;

  return (
    <div className="container page">
      <div className="toolbar">
        <div>
          <h1 style={{ fontSize: '1.65rem', display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShieldCheck size={24} /> Admin Dashboard &amp; Governance Portal
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--ink-secondary)' }}>
            Manage registered users, assign peer reviewers, inspect project details, and configure rubrics.
          </p>
        </div>

        <div className="filter-pills">
          <button
            type="button"
            className={`pill-btn ${tab === 'assignments' ? 'active' : ''}`}
            onClick={() => setTab('assignments')}
            data-testid="tab-assignments"
          >
            Reviewer Assignments ({projects.length})
          </button>
          <button
            type="button"
            className={`pill-btn ${tab === 'users' ? 'active' : ''}`}
            onClick={() => setTab('users')}
            data-testid="tab-users"
          >
            Users Directory ({allUsers.length})
          </button>
          <button
            type="button"
            className={`pill-btn ${tab === 'rubrics' ? 'active' : ''}`}
            onClick={() => setTab('rubrics')}
            data-testid="tab-rubrics"
          >
            Rubric Builder ({rubrics.length})
          </button>
        </div>
      </div>

      {/* Admin KPI Strip */}
      <div className="grid-4" style={{ marginBottom: 22 }}>
        <div className="card card-pad">
          <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>Total Projects</span>
          <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{projects.length}</div>
        </div>
        <div className="card card-pad">
          <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>Awaiting Assignment</span>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--primary)' }}>{pendingCount}</div>
        </div>
        <div className="card card-pad">
          <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>Approved in Showcase</span>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--success)' }}>{approvedCount}</div>
        </div>
        <div className="card card-pad">
          <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>Registered Users</span>
          <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{allUsers.length}</div>
        </div>
      </div>

      {error && <div className="alert alert-error" data-testid="admin-error">{error}</div>}
      {message && <div className="alert alert-success" data-testid="admin-success">{message}</div>}

      {loading ? (
        <div className="card card-pad">Loading Admin Portal...</div>
      ) : tab === 'assignments' ? (
        <>
          <div className="grid-2" style={{ marginBottom: 22 }}>
            {reviewers.map((rev) => (
              <div key={rev.id} className="card card-pad" data-testid="reviewer-workload-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong>{rev.name}</strong>
                    <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>{rev.department}</div>
                  </div>
                  <span className="chip mono" data-testid="reviewer-load-count">
                    {rev.activeAssignments} active
                  </span>
                </div>
                <div style={{ marginTop: 8, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {rev.expertise?.map((ex) => (
                    <span key={ex} className="chip">{ex}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {projects.map((proj) => (
              <div
                key={proj.id}
                className="card card-pad"
                data-testid="admin-project-row"
                data-project-title={proj.title}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                      {proj.sdgTags?.map((tag) => (
                        <SdgBadge key={tag} tag={tag} />
                      ))}
                      <StatusBadge status={proj.status} />
                      <span className="chip mono">v{proj.currentVersion || 1}</span>
                    </div>
                    <h3 style={{ fontSize: '1.14rem' }}>{proj.title}</h3>
                    <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)', marginBottom: 8 }}>
                      Author: <strong>{proj.author?.name}</strong> · Category: {proj.category} ·{' '}
                      <span className="mono">{proj.projectUuid}</span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setInspectedProject(proj)}
                    >
                      <Eye size={13} /> View Project Details &amp; Revisions
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 320 }}>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {reviewers.map((r) => {
                        const checked = (selectedReviewers[proj.id] || []).includes(r.id);
                        return (
                          <label
                            key={r.id}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '6px 10px',
                              borderRadius: 8,
                              border: '1px solid var(--border-strong)',
                              background: checked ? 'var(--primary-soft)' : '#fff',
                              fontSize: '0.82rem',
                              cursor: 'pointer',
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleReviewer(proj.id, r.id)}
                              data-testid="assign-reviewer-checkbox"
                              data-reviewer-username={r.username}
                              data-reviewer-email={r.email}
                            />
                            <span>{r.name}</span>
                          </label>
                        );
                      })}
                    </div>

                    <div style={{ display: 'flex', gap: 8 }}>
                      <select
                        className="select"
                        value={selectedRubric[proj.id] || ''}
                        onChange={(e) => setSelectedRubric({ ...selectedRubric, [proj.id]: e.target.value })}
                      >
                        {rubrics.map((rub) => (
                          <option key={rub._id} value={rub._id}>{rub.title}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        style={{ whiteSpace: 'nowrap' }}
                        onClick={() => handleAssign(proj.id)}
                        data-testid="assign-reviewers-btn"
                      >
                        <UserPlus size={14} /> Assign
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : tab === 'users' ? (
        <div className="card card-pad" data-testid="admin-users-table">
          <h3 style={{ fontSize: '1.1rem', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Users size={18} /> Registered Portal Users
          </h3>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Username</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Activity</th>
                </tr>
              </thead>
              <tbody>
                {allUsers.map((u) => (
                  <tr key={u.id}>
                    <td><strong>{u.name}</strong></td>
                    <td className="mono">{u.username}</td>
                    <td>{u.email}</td>
                    <td><span className={`role-chip ${u.role}`}>{u.role}</span></td>
                    <td>{u.department}</td>
                    <td>
                      {u.role === 'student'
                        ? `${u.submittedProjects} submitted`
                        : u.role === 'reviewer'
                        ? `${u.completedReviews} reviews`
                        : 'System Admin'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {rubrics.map((rub) => (
              <div key={rub._id} className="card card-pad">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <strong>{rub.title}</strong>
                  {rub.isDefault && <span className="status-pill approved">Default</span>}
                </div>
                <p style={{ margin: '0 0 10px', fontSize: '0.85rem', color: 'var(--ink-secondary)' }}>
                  {rub.description}
                </p>
                {rub.criteria.map((c) => (
                  <div key={c.key} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', padding: '5px 0', borderTop: '1px solid var(--border)' }}>
                    <span>{c.label}</span>
                    <span className="mono">{c.weight}%</span>
                  </div>
                ))}
              </div>
            ))}
          </div>

          <form className="card card-pad" onSubmit={handleCreateRubric}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: 12 }}>Create Custom Rubric</h3>
            <div className="field">
              <label>Rubric Title *</label>
              <input
                className="input"
                value={rubricTitle}
                onChange={(e) => setRubricTitle(e.target.value)}
                placeholder="e.g. SDG 9 Hardware Prototype Rubric"
                required
              />
            </div>
            <div className="field">
              <label>Description</label>
              <input
                className="input"
                value={rubricDesc}
                onChange={(e) => setRubricDesc(e.target.value)}
                placeholder="Evaluation focus"
              />
            </div>
            {criteria.map((c, idx) => (
              <div key={idx} className="grid-2" style={{ gap: 10, marginBottom: 10 }}>
                <input
                  className="input"
                  value={c.label}
                  onChange={(e) => {
                    const copy = [...criteria];
                    copy[idx].label = e.target.value;
                    setCriteria(copy);
                  }}
                  placeholder="Criterion label"
                />
                <input
                  type="number"
                  className="input"
                  value={c.weight}
                  onChange={(e) => {
                    const copy = [...criteria];
                    copy[idx].weight = Number(e.target.value);
                    setCriteria(copy);
                  }}
                  placeholder="Weight %"
                />
              </div>
            ))}
            <button type="submit" className="btn btn-primary btn-sm">
              <Plus size={14} /> Save Rubric
            </button>
          </form>
        </div>
      )}

      <ProjectDetailModal
        project={inspectedProject}
        onClose={() => setInspectedProject(null)}
      />
    </div>
  );
}
