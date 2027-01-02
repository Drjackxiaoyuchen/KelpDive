import {POST as buddy} from './api/buddy';
// Loopback development adapter. No production identity, database IDs or keys.
import { sea } from './marine/index.mjs';
import { GET, POST } from './api/reports';
import { GET as photo } from './api/photo';
export default {
  async fetch(request: Request, env: {DB: D1Database, ASSETS: { fetch(req: Request): Promise<Response> }}, ctx:ExecutionContext) {
    const url=new URL(request.url);
    if(!['127.0.0.1','localhost'].includes(url.hostname))return new Response("Local development only",{status:403});
    if(request.method!=='GET'&&request.headers.get('origin')!==url.origin)return new Response('Local requests only',{status:403});
    if(url.pathname==='/api/reports')return request.method==='POST'?POST(request):GET(request);
    if(url.pathname==='/api/buddy'&&request.method==='POST')return buddy(request);
    if(url.pathname==='/api/photo')return photo(request);
    return sea(request,url.pathname,env.DB,ctx)||env.ASSETS.fetch(request);
  }
};
