import http from 'node:http';
import {compile} from './build.mjs';
const i=process.argv.indexOf('--port'),port=Number(i>0?process.argv[i+1]:process.env.PORT||5173);
http.createServer((req,res)=>{
 try{const html=compile();res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(html)}
 catch(e){res.writeHead(500);res.end(String(e.stack))}
}).listen(port,'127.0.0.1',()=>console.log('PressFit http://127.0.0.1:'+port));
