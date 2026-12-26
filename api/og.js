'use strict';
const png=require('./_lib/og-png');
module.exports=(req,res)=>{
 res.setHeader('Content-Type','image/png');
 res.setHeader('Cache-Control','public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400');
 if(req.method&&req.method!=='GET'&&req.method!=='HEAD'){res.setHeader('Allow','GET, HEAD');return res.status(405).end();}
 const buf=Buffer.from(png,'base64'); res.setHeader('Content-Length',buf.length);
 if(req.method==='HEAD')return res.status(200).end();
 return res.status(200).send(buf);
};
