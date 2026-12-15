import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RESTAURANT } from '../lib/format.js';

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

const W = 1080;
const H = 1440;

async function buildStandee(url, tableNo = '') {
  const QRCode = (await import('qrcode')).default;
  const qrData = await QRCode.toDataURL(url, {
    errorCorrectionLevel: 'H',
    margin: 1,
    width: 900,
    color: { dark: '#1C1C1C', light: '#FFFFFF' },
  });

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // golden background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#16A34A');
  bg.addColorStop(0.55, '#15803D');
  bg.addColorStop(1, '#F59E0B');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // sleek diagonal geometric band at the top (no stock photos)
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#FFFFFF';
  for (let i = -280; i < W + 400; i += 120) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 58, 0);
    ctx.lineTo(i + 58 - 240, 660);
    ctx.lineTo(i - 240, 660);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // top dark scrim for legibility
  const scrim = ctx.createLinearGradient(0, 0, 0, 660);
  scrim.addColorStop(0, 'rgba(0,0,0,0.45)');
  scrim.addColorStop(1, 'rgba(0,0,0,0.05)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, W, 660);

  // white card
  const cardX = 90;
  const cardY = 210;
  const cardW = W - cardX * 2;
  const cardH = H - cardY - 150;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.28)';
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, cardX, cardY, cardW, cardH, 52);
  ctx.fill();
  ctx.restore();

  ctx.textAlign = 'center';

  // brand
  ctx.fillStyle = '#15803D';
  ctx.font = '800 62px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(RESTAURANT.name, W / 2, cardY + 150);

  ctx.fillStyle = '#1C1C1C';
  ctx.font = '700 40px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Scan  •  Order  •  Enjoy', W / 2, cardY + 214);

  ctx.fillStyle = '#6B6B6B';
  ctx.font = '500 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('🌿 100% Pure Veg • Rurka Kalan, Near YFC', W / 2, cardY + 266);

  if (tableNo) {
    ctx.save();
    ctx.fillStyle = '#14100A';
    roundRect(ctx, W / 2 - 270, cardY + 282, 540, 84, 42);
    ctx.fill();
    ctx.strokeStyle = '#F5C542';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = '#F5C542';
    ctx.font = '900 46px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('🪑 TABLE #' + tableNo, W / 2, cardY + 340);
    ctx.restore();
  }

  // QR panel
  const qrSize = tableNo ? 375 : 430;
  const qrX = (W - qrSize) / 2;
  const qrY = cardY + (tableNo ? 390 : 330);
  ctx.fillStyle = '#FAFAFA';
  roundRect(ctx, qrX - 28, qrY - 28, qrSize + 56, qrSize + 56, 36);
  ctx.fill();
  ctx.strokeStyle = '#F0E6D2';
  ctx.lineWidth = 4;
  ctx.stroke();

  const qrImg = await loadImage(qrData);
  ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

  // CTA
  ctx.fillStyle = '#15803D';
  ctx.font = '800 52px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('POINT. SCAN. ORDER.', W / 2, qrY + qrSize + 82);

  ctx.fillStyle = '#1C1C1C';
  ctx.font = '600 34px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('No app needed • Ready in 15–20 mins', W / 2, qrY + qrSize + 132);

  // footer phone pill
  ctx.fillStyle = '#1C1C1C';
  roundRect(ctx, W / 2 - 250, cardY + cardH - 115, 500, 86, 43);
  ctx.fill();
  ctx.fillStyle = '#F59E0B';
  ctx.font = '800 40px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('📞 ' + RESTAURANT.phoneDisplay, W / 2, cardY + cardH - 58);

  // bottom brand strip
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, H - 78, W, 78);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 28px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('THE ITALIAN HUB • Rurka Kalan, Distt. Jalandhar', W / 2, H - 30);

  return canvas.toDataURL('image/png');
}

export default function QRPoster() {
  const [selectedTable, setSelectedTable] = useState('');
  const [url, setUrl] = useState(() => {
    try {
      return typeof window !== 'undefined' ? (window.location.origin + (selectedTable ? `?table=${selectedTable}` : '')) + '/' : '';
    } catch {
      return '';
    }
  });
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const busyRef = useRef(false);

  const generate = useCallback(async (target, tbl = selectedTable) => {
    // allow latest table switch immediately
    const link = (target || '').trim();
    if (!link) {
      setErr('Enter the order link (the website address).');
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setErr('');
    try {
      const dataUrl = await buildStandee(link, tbl);
      setPreview(dataUrl);
    } catch (e) {
      console.error('[qr]', e);
      setErr('Could not generate the QR poster. Please try again.');
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [selectedTable]);

  useEffect(() => {
    generate(url);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const download = () => {
    if (!preview) return;
    const a = document.createElement('a');
    a.href = preview;
    a.download = selectedTable ? `italian-hub-table-${selectedTable}-qr.png` : 'italian-hub-counter-qr.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const print = () => {
    if (!preview) return;
    const w = window.open('', '_blank');
    if (!w) {
      setErr('Please allow pop-ups to print.');
      return;
    }
    w.document.write(
      `<!doctype html><html><head><title>THE ITALIAN HUB ${selectedTable ? 'Table #' + selectedTable : 'Counter'} QR</title>` +
        `<style>@page{size:A4 portrait;margin:0}html,body{margin:0;padding:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:#fff}img{width:170mm;max-width:92%;height:auto;display:block}</style>` +
        `</head><body><img src="${preview}" onload="setTimeout(()=>window.print(),150)" /></body></html>`
    );
    w.document.close();
  };

  return (
    <main className="qr-wrap">
      <section className="panel">
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', justifyContent: 'center', marginBottom: '12px' }}>
        {['', '1', '2', '3', '4', '5', '6', '7', '8'].map((t) => (
          <button
            key={t || 'main'}
            type="button"
            onClick={() => {
              setSelectedTable(t);
              const nextUrl = window.location.origin + '/' + (t ? `?table=${t}` : '');
              setUrl(nextUrl);
              generate(nextUrl, t);
            }}
            style={{
              padding: '6px 12px',
              borderRadius: '999px',
              border: selectedTable === t ? '1.5px solid #F5C542' : '1px solid #3a3122',
              background: selectedTable === t ? '#F5C542' : '#1b1610',
              color: selectedTable === t ? '#14100A' : '#FAF6EE',
              fontWeight: 700,
              fontSize: '12px',
              cursor: 'pointer',
            }}
          >
            {t ? `🪑 Table #${t}` : '🏪 Main Counter'}
          </button>
        ))}
      </div>
      {selectedTable && (
        <div style={{ textAlign: 'center', color: '#F5C542', fontWeight: 900, fontSize: '18px', marginBottom: '8px' }}>
          🪑 TABLE #{selectedTable}
        </div>
      )}
        <h3 className="panel-title">🖨️ Print QR Poster</h3>
        <p className="panel-sub">
          Your The Italian Hub QR standee — download or print it and place it on every table.
        </p>

        <label className="field">
          <span className="field-label">Order link (where the QR points)</span>
          <input
            className="text-input"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://your-site.com/"
          />
        </label>

        {err && <p className="error-note">{err}</p>}

        <div className="qr-actions">
          <button type="button" className="btn btn-gold" onClick={() => generate(url)} disabled={busy}>
            {busy ? <span className="spinner" aria-hidden="true" /> : '↻ Generate'}
          </button>
          <button type="button" className="btn btn-counter" onClick={download} disabled={!preview || busy}>
            ⬇ Download PNG
          </button>
          <button type="button" className="btn btn-upi" onClick={print} disabled={!preview || busy}>
            🖨 Print
          </button>
        </div>
      </section>

      <section className="panel qr-preview-panel">
        {preview ? (
          <img className="qr-preview" src={preview} alt="The Italian Hub QR standee preview" />
        ) : (
          <div className="qr-loading">
            <span className="spinner dark" aria-hidden="true" />
            <p>Generating your QR poster…</p>
          </div>
        )}
      </section>
    </main>
  );
}
