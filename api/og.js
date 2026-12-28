'use strict';
const crypto = require('crypto');
const genericPng = require('./_lib/og-png');
const seo = require('./_lib/seo');
const { renderJobOg, renderJobOgJpeg } = require('./_lib/job-og');

module.exports = async (req, res) => {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).end();
  }
  const slug = String((req.query && req.query.slug) || '').replace(/\.(png|jpe?g)$/i, '');
  const wantJpeg = String((req.query && req.query.format) || '').toLowerCase() === 'jpg';
  let buf = null;
  if (slug) {
    try {
      const job = await seo.fetchJobBySlug(slug);
      if (job) {
        const card = { ...job, salaryDisplay: seo.ascii(job.salaryDisplay), deadlineText: job.deadline ? seo.nice(job.deadline) : '' };
        buf = wantJpeg ? renderJobOgJpeg(card) : renderJobOg(card);
      }
    } catch (e) { /* fall through to the generic share image */ }
  }
  const dynamic = Boolean(buf);
  if (!buf) buf = Buffer.from(genericPng, 'base64');
  const etag = '"' + crypto.createHash('sha256').update(buf).digest('hex').slice(0, 32) + '"';
  res.setHeader('Content-Type', wantJpeg && dynamic ? 'image/jpeg' : 'image/png');
  res.setHeader('Content-Disposition', 'inline; filename="' + (slug || 'worknaija') + (wantJpeg && dynamic ? '.jpg' : '.png') + '"');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('ETag', etag);
  // Job image URLs carry a content-hash version, so they can cache hard;
  // a changed title, pay, location or deadline produces a new URL.
  res.setHeader('Cache-Control', dynamic
    ? 'public, max-age=31536000, s-maxage=31536000, immutable'
    : 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400');
  if (req.headers && req.headers['if-none-match'] === etag) return res.status(304).end();
  res.setHeader('Content-Length', buf.length);
  if (req.method === 'HEAD') return res.status(200).end();
  return res.status(200).send(buf);
};
