'use strict';
const { fetchLabourNews } = require('./_lib/labour-news');
module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=900, stale-while-revalidate=3600');
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).json({ stories: [] });
  }
  const stories = (await fetchLabourNews()).slice(0, 52).map(s => ({
    slug: s.slug, title: s.title, category: s.category, summary: s.summary,
    author: s.author, publishedAt: s.publishedAt, updatedAt: s.updatedAt,
    heroImage: s.heroImage, chart: s.chart, graphCaption: s.graphCaption,
    sources: s.sources, hashtags: s.hashtags
  }));
  if (req.method === 'HEAD') return res.status(200).end();
  return res.status(200).json({ stories });
};
