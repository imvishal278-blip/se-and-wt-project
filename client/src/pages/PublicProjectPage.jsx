import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, ExternalLink, GitBranch } from 'lucide-react';
import { apiFetch } from '../api/client.js';
import { SdgBadge, StatusBadge } from '../components/StatusBadge.jsx';
import RubricScorecard from '../components/RubricScorecard.jsx';
import QrBadge from '../components/QrBadge.jsx';
import { downloadProjectPdf } from '../utils/pdfExport.js';

export default function PublicProjectPage() {
  const { uuid } = useParams();
  const [project, setProject] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch(`/projects/code/${uuid}`)
      .then((res) => setProject(res.project))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [uuid]);

  if (loading) return <div className="container page">Loading project showcase card...</div>;
  if (error || !project) {
    return (
      <div className="container page">
        <div className="alert alert-error">{error || 'Project not found.'}</div>
        <Link to="/" className="btn btn-secondary">Back to Portal</Link>
      </div>
    );
  }

  return (
    <div className="container page" style={{ maxWidth: 920 }}>
      <Link to="/showcase" className="btn btn-secondary btn-sm" style={{ marginBottom: 16 }}>
        <ArrowLeft size={14} /> Back to Showcase
      </Link>

      <div className="card card-pad">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, marginBottom: 18 }}>
          <div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
              {project.sdgTags?.map((tag) => <SdgBadge key={tag} tag={tag} />)}
              <StatusBadge status={project.status} />
              <span className="chip mono">v{project.currentVersion}</span>
            </div>
            <h1 style={{ fontSize: '1.75rem', marginBottom: 6 }}>{project.title}</h1>
            <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>{project.tagline}</p>
          </div>
          <QrBadge uuid={project.projectUuid} size={84} />
        </div>

        <p style={{ fontSize: '0.95rem', color: 'var(--ink-secondary)', marginBottom: 16 }}>
          {project.abstract}
        </p>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 22 }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => downloadProjectPdf(project)}>
            <Download size={14} /> Download PDF Card
          </button>
          {project.repoUrl && (
            <a href={project.repoUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
              <ExternalLink size={14} /> Repository
            </a>
          )}
        </div>

        <h3 style={{ fontSize: '1.1rem', marginBottom: 10 }}>Rubric Evaluations</h3>
        <RubricScorecard reviews={project.reviews || []} />

        {project.revisions?.length > 0 && (
          <div style={{ marginTop: 22 }}>
            <h3 style={{ fontSize: '1.05rem', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
              <GitBranch size={16} /> Revision History
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[...project.revisions].reverse().map((rev) => (
                <div key={rev._id || rev.version} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 12 }}>
                  <strong>v{rev.version} — {rev.summary}</strong>
                  <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>{rev.changesMade}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
