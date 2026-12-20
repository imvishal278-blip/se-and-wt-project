import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export default function QrBadge({ uuid, size = 76 }) {
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    const targetUrl = `${window.location.origin}/project/${uuid || 'preview'}`;
    QRCode.toDataURL(targetUrl, {
      width: size * 2,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then(setDataUrl)
      .catch(() => setDataUrl(''));
  }, [uuid, size]);

  if (!dataUrl) return null;

  return (
    <div
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: 6,
        borderRadius: 10,
        border: '1px solid var(--border)',
        background: '#fff',
      }}
      data-testid="project-qr-badge"
    >
      <img
        src={dataUrl}
        alt={`QR code for project ${uuid}`}
        width={size}
        height={size}
        style={{ display: 'block', borderRadius: 4 }}
      />
      <span className="mono" style={{ fontSize: '0.62rem', color: 'var(--ink-muted)', marginTop: 3 }}>
        {String(uuid || 'PREVIEW').slice(0, 14)}
      </span>
    </div>
  );
}
