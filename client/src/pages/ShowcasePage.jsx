import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Cpu, PlusCircle, Search } from 'lucide-react';
import { apiFetch } from '../api/client.js';
import ProjectCard from '../components/ProjectCard.jsx';
import ProjectDetailModal from '../components/ProjectDetailModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const CATEGORIES = [
  'All',
  'EdTech & Inclusive Learning',
  'Accessible Infrastructure',
  'AI & Adaptive Tutoring',
  'Open Research & Labs',
  'Sustainable Campus Tech',
];

export default function ShowcasePage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [stats, setStats] = useState({ approvedCount: 0, sdg4Count: 0, sdg9Count: 0 });
  const [sdgFilter, setSdgFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedProject, setSelectedProject] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (sdgFilter !== 'All') params.set('sdg', sdgFilter);
    if (categoryFilter !== 'All') params.set('category', categoryFilter);
    if (searchQuery.trim()) params.set('q', searchQuery.trim());

    apiFetch(`/projects/showcase?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        setProjects(res.projects || []);
        setStats(res.stats || { approvedCount: 0, sdg4Count: 0, sdg9Count: 0 });
      })
      .catch(() => {
        if (active) setProjects([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [sdgFilter, categoryFilter, searchQuery]);

  return (
    <div className="container page">
      <section className="hero">
        <div>
          <span className="hero-eyebrow">
            <BookOpen size={14} /> UN SDG 4 &amp; SDG 9 Academic Showcase
          </span>
          <h1>Student Projects Built for Quality Education &amp; Resilient Innovation</h1>
          <p>
            Every showcased project passes structured multi-criterion rubric evaluation and peer
            revision cycles before publication.
          </p>
          <div style={{ display: 'flex', gap: 10, marginTop: 20, flexWrap: 'wrap' }}>
            <Link
              to={user ? '/submit' : '/login'}
              className="btn btn-primary"
              data-testid="hero-cta-btn"
            >
              <PlusCircle size={16} />
              {user ? 'Submit Your Project' : 'Sign In to Participate'}
            </Link>
            <a href="#gallery" className="btn btn-secondary">
              <Cpu size={16} />
              Explore Peer-Reviewed Work
            </a>
          </div>
        </div>

        <div className="hero-stats">
          <div className="stat-box">
            <span className="stat-value" data-testid="stat-approved-count">{stats.approvedCount}</span>
            <span className="stat-label">Showcased Projects</span>
          </div>
          <div className="stat-box">
            <span className="stat-value" data-testid="stat-sdg4-count">{stats.sdg4Count}</span>
            <span className="stat-label">SDG 4 Aligned</span>
          </div>
          <div className="stat-box">
            <span className="stat-value" data-testid="stat-sdg9-count">{stats.sdg9Count}</span>
            <span className="stat-label">SDG 9 Aligned</span>
          </div>
        </div>
      </section>

      <section id="gallery">
        <div className="toolbar">
          <div className="filter-pills" role="group" aria-label="Filter by SDG alignment">
            {['All', 'SDG 4', 'SDG 9'].map((sdg) => (
              <button
                key={sdg}
                type="button"
                className={`pill-btn ${sdgFilter === sdg ? 'active' : ''}`}
                onClick={() => setSdgFilter(sdg)}
                data-testid={`filter-sdg-${sdg.toLowerCase().replace(/\s+/g, '')}`}
              >
                {sdg === 'All' ? 'All SDGs' : sdg}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', flex: '1 1 320px', justifyContent: 'flex-end' }}>
            <div style={{ position: 'relative', minWidth: 220 }}>
              <Search
                size={15}
                style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }}
              />
              <input
                type="search"
                className="input"
                style={{ paddingLeft: 32 }}
                placeholder="Search projects or tech stack..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="showcase-search"
              />
            </div>

            <select
              className="select"
              style={{ width: 'auto', minWidth: 200 }}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              data-testid="showcase-category-select"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="card card-pad">Loading peer-reviewed projects...</div>
        ) : projects.length === 0 ? (
          <div className="card card-pad" data-testid="showcase-empty">
            No approved projects match your current filters.
          </div>
        ) : (
          <div className="grid-2" data-testid="showcase-grid">
            {projects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onInspect={(proj) => setSelectedProject(proj)}
              />
            ))}
          </div>
        )}
      </section>

      <ProjectDetailModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </div>
  );
}
