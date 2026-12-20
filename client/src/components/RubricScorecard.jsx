export default function RubricScorecard({ reviews = [] }) {
  if (!reviews.length) {
    return (
      <div className="alert alert-info">
        No peer rubric evaluations submitted yet.
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {reviews.map((review) => (
        <div
          key={review._id}
          style={{
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: 16,
            background: '#fcfdff',
          }}
          data-testid="review-card"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div>
              <strong>{review.reviewer?.name || 'Peer Reviewer'}</strong>
              <span style={{ color: 'var(--ink-muted)', fontSize: '0.8rem', marginLeft: 8 }}>
                v{review.projectVersion} · {review.reviewer?.department || 'Faculty'}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="score-badge" data-testid="review-weighted-total">
                {review.weightedTotal}/100
              </span>
              <span
                className={`status-pill ${
                  review.decision === 'Approve' ? 'approved' : 'revisions-requested'
                }`}
                data-testid="review-decision-badge"
              >
                {review.decision}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 12 }}>
            {review.scores.map((item) => {
              const pct = Math.round((item.score / (item.maxScore || 5)) * 100);
              return (
                <div key={item.criterionKey}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 4 }}>
                    <span>
                      <strong>{item.criterionLabel}</strong>{' '}
                      <span style={{ color: 'var(--ink-muted)' }}>({item.weight}% weight)</span>
                    </span>
                    <span className="mono">
                      {item.score}/{item.maxScore || 5}
                    </span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                  {item.comment && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)', marginTop: 3 }}>
                      “{item.comment}”
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <p style={{ margin: '8px 0 4px', fontSize: '0.88rem' }}>
            <strong>Overall Feedback:</strong> {review.overallFeedback}
          </p>
          {review.strengths && (
            <p style={{ margin: '4px 0', fontSize: '0.84rem', color: 'var(--success)' }}>
              <strong>Strengths:</strong> {review.strengths}
            </p>
          )}
          {review.actionableImprovements && (
            <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--warning)' }}>
              <strong>Actionable Improvements:</strong> {review.actionableImprovements}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
