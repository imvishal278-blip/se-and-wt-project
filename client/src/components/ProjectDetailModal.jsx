import { X, GitBranch, ExternalLink, Clock, Download } from 'lucide-react';
import { SdgBadge, StatusBadge } from './StatusBadge.jsx';
import RubricScorecard from './RubricScorecard.jsx';
import QrBadge from './QrBadge.jsx';
import { downloadProjectPdf } from '../utils/pdfExport.js';

export default function ProjectDetailModal({ project, onClose }) {
  if (!project) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" data-testid="project-detail-modal">
      <div className="modal-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, marginBottom: 14 }}>
          <div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
              {project.sdgTags?.map((tag) => (
                <SdgBadge key={tag} tag={tag} />
              ))}
              <StatusBadge status={project.status} />
              <span className="chip mono">v{project.currentVersion || 1}</span>
              <span className="chip mono">UUID: {project.projectUuid || project.id}</span>
            </div>
            <h2 style={{ fontSize: '1.45rem' }}>{project.title}</h2>
            <p style={{ margin: '4px 0 0', color: 'var(--ink-secondary)' }}>{project.tagline}</p>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <QrBadge uuid={project.projectUuid || project.id} size={68} />
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onClose}
              aria-label="Close modal"
              data-testid="close-modal-btn"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gap: 14, marginBottom: 20 }}>
          <div style={{ background: 'var(--surface-muted)', padding: 14, borderRadius: 12 }}>
            <strong style={{ fontSize: '0.84rem', display: 'block', marginBottom: 4 }}>Abstract &amp; Engineering Overview</strong>
            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>{project.abstract}</p>
            {project.sdgImpactNote && (
              <p style={{ margin: '8px 0 0', fontSize: '0.84rem', color: 'var(--ink)' }}>
                <strong>SDG Impact:</strong> {project.sdgImpactNote}
              </p>
            )}
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
              <strong>Team:</strong> {project.teamMembers?.join(', ') || project.author?.name}
            </span>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => downloadProjectPdf(project)}
              data-testid="modal-download-pdf-btn"
            >
              <Download size={13} /> Download PDF Showcase Card
            </button>
            {project.repoUrl && (
              <a href={project.repoUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                <ExternalLink size={13} /> Source Repository
              </a>
            )}
            {project.demoUrl && (
              <a href={project.demoUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                <ExternalLink size={13} /> Live Demo
              </a>
            )}
          </div>
        </div>

        <h3 style={{ fontSize: '1.05rem', marginBottom: 10 }}>Rubric-Based Peer Evaluations</h3>
        <RubricScorecard reviews={project.reviews || []} />

        {project.revisions?.length > 0 && (
          <div style={{ marginTop: 22 }} data-testid="revision-history-section">
            <h3 style={{ fontSize: '1.05rem', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
              <GitBranch size={16} /> Revision History
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[...project.revisions].reverse().map((rev) => (
                <div key={rev._id || rev.version} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                    <strong>v{rev.version} — {rev.summary}</strong>
                    <span style={{ color: 'var(--ink-muted)', fontSize: '0.78rem' }}>
                      {new Date(rev.submittedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                    {rev.changesMade}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {project.timeline?.length > 0 && (
          <div style={{ marginTop: 22 }}>
            <h3 style={{ fontSize: '1.05rem', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Clock size={16} /> Workflow Audit Timeline
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {project.timeline.map((evt, idx) => (
                <div key={idx} style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                  <strong>{evt.action}</strong> by {evt.actorName} ({evt.actorRole}) — {evt.note}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
