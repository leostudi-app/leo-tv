/* GET /api/qr?t=<pairing id> → an SVG QR code for this site's /pair?t=<id> page, shown on the TV.
   Only ever encodes our own pairing link, so it can't be used to make QR codes for anything else. */
const QRCode = require('./_qr/index.js');
const QRErrorCorrectLevel = require('./_qr/QRErrorCorrectLevel.js');
const { siteUrl } = require('./_stripe');

module.exports = (req, res) => {
  const t = new URL(req.url, 'http://x').searchParams.get('t') || '';
  if (!/^[A-Z2-9]{12}$/.test(t)) { res.statusCode = 400; return res.end('Bad pairing id'); }
  try {
    const qr = new QRCode(-1, QRErrorCorrectLevel.M);
    qr.addData(`${siteUrl(req)}/pair?t=${t}`);
    qr.make();
    const n = qr.getModuleCount(), q = 4, size = n + q * 2;
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + q} ${r + q}h1v1h-1z`;
    res.setHeader('Content-Type', 'image/svg+xml');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.end(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#fff"/><path d="${d}" fill="#2b2118"/></svg>`);
  } catch (e) {
    console.error('[qr]', e.message);
    res.statusCode = 500; return res.end('Could not make the QR code');
  }
};
