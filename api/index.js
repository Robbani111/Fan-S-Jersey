let cachedAppPromise = null;

export default async function handler(req, res) {
  try {
    const rawUrl = req.url || '/';
    const parsed = new URL(rawUrl, 'http://localhost');

    // Restore original /api/... path when Vercel rewrites /api/:path* -> /api/index?__path=:path*
    const rewrittenPath = parsed.searchParams.get('__path');
    if (rewrittenPath !== null) {
      parsed.searchParams.delete('__path');
      const qs = parsed.searchParams.toString();
      req.url = `/api/${rewrittenPath.replace(/^\/+/, '')}${qs ? `?${qs}` : ''}`;
    }

    if (!cachedAppPromise) {
      cachedAppPromise = import('./_app.mjs').then((mod) => mod.createApp());
    }
    const app = await cachedAppPromise;

    await new Promise((resolve, reject) => {
      res.once('finish', resolve);
      res.once('close', resolve);
      res.once('error', reject);
      try {
        app(req, res, (err) => {
          if (err) reject(err);
          else resolve();
        });
      } catch (err) {
        reject(err);
      }
    });
  } catch (err) {
    cachedAppPromise = null;
    console.error('Vercel serverless handler error:', err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          error: 'ব্যাকএন্ড চালু করতে সমস্যা হয়েছে।',
          code: err && typeof err === 'object' && 'code' in err ? String(err.code) : null,
          detail: err instanceof Error ? err.message : String(err),
        }),
      );
    }
  }
}
