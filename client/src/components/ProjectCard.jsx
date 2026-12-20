import { Award, Download, ExternalLink, GitBranch, Layers } from 'lucide-react';
import { SdgBadge, StatusBadge } from './StatusBadge.jsx';
import QrBadge from './QrBadge.jsx';
import { downloadProjectPdf } from '../utils/pdfExport.js';

export default function ProjectCard({ project, onInspect, showStatus = false }) {
  return (
    <article className="card project-card" data-testid="project-card" data-project-title={project.title}>
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
              {project.sdgTags?.map((tag) => (
                <SdgBadge key={tag} tag={tag} />
              ))}
              {project.averageScore !== null && project.averageScore !== undefined && (
                <span className="score-badge" data-testid="project-avg-score">
                  <Award size={14} />
                  {project.averageScore}/100
                </span>
              )}
              {showStatus && <StatusBadge status={project.status} />}
            </div>

            <h3 style={{ fontSize: '1.14rem', marginBottom: 6 }}>{project.title}</h3>
            <p style={{ margin: '0 0 12px', color: 'var(--ink-secondary)', fontSize: '0.9rem' }}>
              {project.tagline}
            </p>
          </div>

          <QrBadge uuid={project.projectUuid || project.id} size={64} />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
          {project.techStack?.slice(0, 5).map((tech) => (
            <span key={tech} className="chip">
              {tech}
            </span>
          ))}
        </div>
      </div>

      <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <span>By <strong style={{ color: 'var(--ink)' }}>{project.author?.name || 'Student Team'}</strong></span>
          <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <GitBranch size={13} /> v{project.currentVersion || 1}
          </span>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => downloadProjectPdf(project)}
            data-testid="download-pdf-btn"
          >
            <Download size={13} />
            PDF
          </button>
          {project.repoUrl && (
            <a
              href={project.repoUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary btn-sm"
            >
              <ExternalLink size={13} />
              Repo
            </a>
          )}
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onInspect(project)}
            data-testid="inspect-project-btn"
          >
            <Layers size={13} />
            Rubric &amp; Details
          </button>
        </div>
      </div>
    </article>
  );
}
