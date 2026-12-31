import {env} from 'cloudflare:workers';
export const dynamic='force-dynamic';
export async function GET(req:Request){
 const q=new URL(req.url).searchParams,id=q.get('id'),n=Number(q.get('n'));
 const absent=()=>new Response('Not found',{status:404});
 if(!id||!Number.isInteger(n)||n<0||n>2)return absent();
 const ok=await env.DB!.prepare('SELECT id FROM reports WHERE id=? AND hidden=0 AND photos>?').bind(id,n).first();
 if(!ok)return absent();
 const image=await env.BUCKET!.get(id+'/'+n);if(!image)return absent();
 return new Response(image.body,{headers:{'Content-Type':'image/jpeg','X-Content-Type-Options':'nosniff','Cache-Control':'private,no-store','Content-Security-Policy':"default-src 'none'; sandbox",'Cross-Origin-Resource-Policy':'same-origin'}})
}
