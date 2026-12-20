import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, FileCheck2 } from 'lucide-react';
import { apiFetch } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { SdgBadge } from '../components/StatusBadge.jsx';
import QrBadge from '../components/QrBadge.jsx';

const CATEGORIES = [
  'EdTech & Inclusive Learning',
  'Accessible Infrastructure',
  'AI & Adaptive Tutoring',
  'Open Research & Labs',
  'Sustainable Campus Tech',
];

export default function SubmitProjectPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [rubric, setRubric] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    tagline: '',
    category: CATEGORIES[0],
    sdgTags: ['SDG 4'],
    sdgImpactNote: '',
    abstract: '',
    problemStatement: '',
    techStack: 'React, Node.js, MongoDB',
    teamMembers: user?.name || '',
    repoUrl: '',
    demoUrl: '',
  });

  useEffect(() => {
    apiFetch('/rubrics')
      .then((res) => {
        const list = res.rubrics || [];
        setRubric(list.find((r) => r.isDefault) || list[0] || null);
      })
      .catch(() => {});
  }, []);

  if (!user) {
    return (
      <div className="container page">
        <div className="alert alert-error">Please sign in to submit a student project.</div>
      </div>
    );
  }

  function toggleSdg(tag) {
    setForm((prev) => {
      const exists = prev.sdgTags.includes(tag);
      const next = exists ? prev.sdgTags.filter((t) => t !== tag) : [...prev.sdgTags, tag];
      return { ...prev, sdgTags: next };
    });
  }

  function handleNext() {
    setError('');
    if (step === 1) {
      if (!form.title.trim() || !form.tagline.trim() || form.sdgTags.length === 0) {
        setError('Please enter a project title, tagline, and select at least one SDG tag.');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (!form.abstract.trim() || !form.repoUrl.trim()) {
        setError('Please provide the project abstract and GitHub/repository URL.');
        return;
      }
      setStep(3);
    }
  }

  async function handleSubmit(saveAsDraft = false) {
    setError('');
    setSubmitting(true);
    try {
      await apiFetch('/projects', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          rubricId: rubric?._id,
          saveAsDraft,
        }),
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const previewChips = form.techStack
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 5);

  return (
    <div className="container page">
      <h1 style={{ fontSize: '1.65rem', marginBottom: 6 }}>Submit Project &amp; Live Showcase Preview</h1>
      <p style={{ margin: '0 0 22px', color: 'var(--ink-secondary)' }}>
        Complete the 3-step workflow on the left while previewing your live UUID &amp; QR showcase card on the right.
      </p>

      <div className="stepper">
        {[
          { num: 1, label: 'Identity & SDG Alignment' },
          { num: 2, label: 'Technical Architecture & Links' },
          { num: 3, label: 'Rubric Preview & Confirm' },
        ].map((item) => (
          <div
            key={item.num}
            className={`step-item ${step === item.num ? 'active' : step > item.num ? 'done' : ''}`}
            data-testid={`wizard-step-${item.num}`}
          >
            <span className="step-num">{step > item.num ? '✓' : item.num}</span>
            <span>{item.label}</span>
          </div>
        ))}
      </div>

      {error && (
        <div className="alert alert-error" data-testid="submit-error">
          {error}
        </div>
      )}

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card card-pad">
          {step === 1 && (
            <div>
              <div className="field">
                <label htmlFor="proj-title">Project Title *</label>
                <input
                  id="proj-title"
                  className="input"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. OpenQuiz Studio — Accessible Adaptive Assessment"
                  data-testid="input-project-title"
                />
              </div>

              <div className="field">
                <label htmlFor="proj-tagline">One-Line Tagline *</label>
                <input
                  id="proj-tagline"
                  className="input"
                  value={form.tagline}
                  onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                  placeholder="Concise summary of the educational or infrastructure outcome"
                  data-testid="input-project-tagline"
                />
              </div>

              <div className="grid-2" style={{ gap: 12 }}>
                <div className="field">
                  <label htmlFor="proj-category">Category</label>
                  <select
                    id="proj-category"
                    className="select"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    data-testid="select-project-category"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label>SDG Alignment Tags *</label>
                  <div style={{ display: 'flex', gap: 10, paddingTop: 6 }}>
                    {['SDG 4', 'SDG 9'].map((tag) => (
                      <label
                        key={tag}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '7px 12px',
                          borderRadius: 8,
                          border: '1px solid var(--border-strong)',
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={form.sdgTags.includes(tag)}
                          onChange={() => toggleSdg(tag)}
                          data-testid={`checkbox-${tag.toLowerCase().replace(/\s+/g, '')}`}
                        />
                        <span>{tag}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="field">
                <label htmlFor="proj-impact">SDG Impact Note</label>
                <textarea
                  id="proj-impact"
                  className="textarea"
                  rows={2}
                  value={form.sdgImpactNote}
                  onChange={(e) => setForm({ ...form, sdgImpactNote: e.target.value })}
                  placeholder="Explain how your project advances SDG 4 / SDG 9 targets."
                  data-testid="input-sdg-impact"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleNext}
                  data-testid="wizard-next-1"
                >
                  Next: Technical Details <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <div className="field">
                <label htmlFor="proj-abstract">Technical Abstract *</label>
                <textarea
                  id="proj-abstract"
                  className="textarea"
                  rows={4}
                  value={form.abstract}
                  onChange={(e) => setForm({ ...form, abstract: e.target.value })}
                  placeholder="Describe system architecture, algorithms, and user workflow."
                  data-testid="input-project-abstract"
                />
              </div>

              <div className="grid-2" style={{ gap: 12 }}>
                <div className="field">
                  <label htmlFor="proj-stack">Tech Stack (comma-separated)</label>
                  <input
                    id="proj-stack"
                    className="input"
                    value={form.techStack}
                    onChange={(e) => setForm({ ...form, techStack: e.target.value })}
                    data-testid="input-project-techstack"
                  />
                </div>

                <div className="field">
                  <label htmlFor="proj-team">Team Members</label>
                  <input
                    id="proj-team"
                    className="input"
                    value={form.teamMembers}
                    onChange={(e) => setForm({ ...form, teamMembers: e.target.value })}
                    data-testid="input-project-team"
                  />
                </div>
              </div>

              <div className="grid-2" style={{ gap: 12 }}>
                <div className="field">
                  <label htmlFor="proj-repo">GitHub / Repository URL *</label>
                  <input
                    id="proj-repo"
                    className="input"
                    value={form.repoUrl}
                    onChange={(e) => setForm({ ...form, repoUrl: e.target.value })}
                    placeholder="https://github.com/kle-msscet/project"
                    data-testid="input-project-repo"
                  />
                </div>

                <div className="field">
                  <label htmlFor="proj-demo">Live Demo URL (optional)</label>
                  <input
                    id="proj-demo"
                    className="input"
                    value={form.demoUrl}
                    onChange={(e) => setForm({ ...form, demoUrl: e.target.value })}
                    placeholder="https://demo.kletech.ac.in"
                    data-testid="input-project-demo"
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setStep(1)}>
                  <ArrowLeft size={16} /> Back
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleNext}
                  data-testid="wizard-next-2"
                >
                  Next: Review Rubric <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <div style={{ marginBottom: 18 }}>
                <h3 style={{ fontSize: '1.1rem', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <FileCheck2 size={18} /> Attached Evaluation Rubric
                </h3>
                <p style={{ margin: '0 0 12px', fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
                  {rubric ? `${rubric.title} — ${rubric.description}` : 'Standard Capstone Rubric'}
                </p>

                {rubric?.criteria?.map((c) => (
                  <div
                    key={c.key}
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 10,
                      padding: 12,
                      marginBottom: 8,
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: '0.9rem' }}>{c.label}</strong>
                      <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>{c.description}</div>
                    </div>
                    <span className="chip mono" style={{ alignSelf: 'center', fontWeight: 700 }}>
                      {c.weight}%
                    </span>
                  </div>
                ))}
              </div>

              <div className="alert alert-info">
                Submitting will generate a unique Project UUID &amp; QR code and place{' '}
                <strong>{form.title}</strong> into the Admin assignment queue.
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setStep(2)}>
                  <ArrowLeft size={16} /> Back
                </button>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={submitting}
                    onClick={() => handleSubmit(true)}
                    data-testid="save-draft-btn"
                  >
                    Save as Draft
                  </button>
                  <button
                    type="button"
                    className="btn btn-success"
                    disabled={submitting}
                    onClick={() => handleSubmit(false)}
                    data-testid="submit-project-final-btn"
                  >
                    <CheckCircle2 size={16} />
                    {submitting ? 'Submitting...' : 'Submit for Peer Review'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Live Real-Time Project Card Preview */}
        <div className="card card-pad" style={{ position: 'sticky', top: 88 }} data-testid="live-project-preview">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, color: 'var(--primary)', fontSize: '0.84rem', fontWeight: 700 }}>
            <Eye size={16} /> REAL-TIME SHOWCASE CARD PREVIEW
          </div>

          <div style={{ border: '1px solid var(--border)', borderRadius: 14, padding: 18, background: '#fcfdff' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                  {form.sdgTags.map((tag) => (
                    <SdgBadge key={tag} tag={tag} />
                  ))}
                  <span className="chip">{form.category}</span>
                </div>
                <h3 style={{ fontSize: '1.15rem', marginBottom: 6 }} data-testid="preview-title">
                  {form.title.trim() || 'Your Project Title Appears Here'}
                </h3>
                <p style={{ margin: '0 0 12px', color: 'var(--ink-secondary)', fontSize: '0.88rem' }}>
                  {form.tagline.trim() || 'Your one-line project outcome summary updates live as you type.'}
                </p>
              </div>
              <QrBadge uuid="kle-live-preview" size={64} />
            </div>

            {form.abstract.trim() && (
              <p style={{ margin: '0 0 12px', fontSize: '0.83rem', color: 'var(--ink-muted)' }}>
                {form.abstract.slice(0, 180)}
                {form.abstract.length > 180 ? '...' : ''}
              </p>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
              {previewChips.map((tech) => (
                <span key={tech} className="chip">{tech}</span>
              ))}
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10, fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
              Team: <strong style={{ color: 'var(--ink)' }}>{form.teamMembers || user.name}</strong> · KLE Dr. MSSCET
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
