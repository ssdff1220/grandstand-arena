import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('./dist/',import.meta.url));
const clients=new Map(), counts=new Map();
function broadcast(event,data){for(const res of clients.values())res.write('event: '+event+'\ndata: '+JSON.stringify(data)+'\n\n')}
const server=http.createServer(async(req,res)=>{
const url=new URL(req.url,'http://localhost');
if(url.pathname==='/arena-mode'){res.end('shared');return}
if(url.pathname==='/arena-events'){
res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store'});const key=Symbol();clients.set(key,res);broadcast('audience',clients.size);
const timer=setInterval(()=>res.write(': heartbeat\n\n'),20000);
res.on('close',()=>{clearInterval(timer);clients.delete(key);broadcast('audience',clients.size)});return}
if(['/arena-react','/arena-chat'].includes(url.pathname)&&req.method==='POST'){
if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host){res.writeHead(403).end();return}
if(url.pathname==='/arena-chat'){const message=(url.searchParams.get('message')||'').trim().slice(0,120);if(message)broadcast('chat',{message,voice:url.searchParams.get('voice')==='1'?'1':'0',id:url.searchParams.get('id')?.slice(0,64)});res.writeHead(204).end();return}
const type=url.searchParams.get('type');if(!['cheer','oooh','clap','nooo','flare','smoke','betel'].includes(type)){res.writeHead(400).end();return}
const ip=req.socket.remoteAddress;if(!counts.has(ip)){counts.set(ip,true);setTimeout(()=>counts.delete(ip),300);broadcast('reaction',{type,team:(url.searchParams.get('team')||'').slice(0,40),faction:url.searchParams.get('faction')==='t'?'t':'ct',jersey:/^#[0-9a-f]{6}$/i.test(url.searchParams.get('jersey'))?url.searchParams.get('jersey'):null,seat:Math.min(47,Math.max(0,Number(url.searchParams.get('seat'))||0)),id:url.searchParams.get('id')?.slice(0,64)})}res.writeHead(204).end();return}
try{const file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));if(!file.startsWith(root))throw Error();const data=await readFile(file);const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.mjs':'text/javascript','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.png':'image/png','.jpg':'image/jpeg','.json':'application/json'};res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'}).end(data)}catch{res.writeHead(404).end()}
});server.listen(Number(process.env.PORT)||4173,'0.0.0.0',()=>console.log('Arena running on port '+server.address().port));
