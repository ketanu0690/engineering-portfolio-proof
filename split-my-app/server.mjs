import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const files = new Map([
  ['/', ['index.html','text/html; charset=utf-8']],
  ['/index.html', ['index.html','text/html; charset=utf-8']],
  ['/styles.css', ['styles.css','text/css; charset=utf-8']],
  ['/app.js', ['app.js','text/javascript; charset=utf-8']],
  ['/art.jpg', ['art.jpg','image/jpeg']],
]);
const imageTypes = new Map([
  ['image/png',(b)=>b.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))],
  ['image/jpeg',(b)=>b[0]===0xff&&b[1]===0xd8&&b[2]===0xff],
  ['image/webp',(b)=>b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'],
]);
const limit=5*1024*1024;
let reading=false;
function json(response,status,value) {
  response.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  response.end(JSON.stringify(value));
}
function readText(buffer) {
  return new Promise((resolve,reject)=>{
    const process=spawn('tesseract',['stdin','stdout','-l','eng','--psm','6'],{stdio:['pipe','pipe','ignore']});
    const timer=setTimeout(()=>{process.kill();reject(new Error('Receipt reading took too long. Try a clear, cropped photo.'));},12000);
    let text='';
    process.stdout.setEncoding('utf8');
    process.stdout.on('data',chunk=>{
      if(text.length+chunk.length>32000){process.kill();return;}
      text+=chunk;
    });
    process.stdin.on('error',()=>{});
    process.on('error',error=>{
      clearTimeout(timer);
      reject(new Error(error.code==='ENOENT'?'Install Tesseract with its English language pack to read receipts.':'Receipt reading is unavailable.'));
    });
    process.on('close',code=>{
      clearTimeout(timer);
      if(code!==0||!text.trim())reject(new Error('No readable text was found. Try a clear, cropped photo.'));
      else resolve(text.trim());
    });
    process.stdin.end(buffer);
  });
}
function receiptTotal(text) {
  const lines=text.split(/\r?\n/);
  const match=lines.map(line=>line.match(/^\s*(?:grand\s+total|total|amount\s+paid|total\s+due|net\s+payable)\s*[:=-]?\s*(?:₹|INR|RS\.?\s*)?\s*([\d,]+(?:\.\d\d)?)\s*$/i)).filter(Boolean).at(-1);
  if(!match)return null;
  const amount=Number(match[1].replace(/,/g,''));
  return amount>0&&amount<=999999999?Math.round(amount*100):null;
}
async function readReceipt(request,response) {
  const valid=imageTypes.get(request.headers['content-type']);
  if(!valid){request.resume();return json(response,415,{error:'Choose a JPG, PNG, or WebP photo.'});}
  if(reading){request.resume();return json(response,429,{error:'A receipt is already being read. Try again in a moment.'});}
  reading=true;
  try {
    let size=0;
    const chunks=[];
    for await(const chunk of request.iterator({destroyOnReturn:false})){
      size+=chunk.length;
      if(size>limit){request.resume();return json(response,413,{error:'Choose an image up to 5 MB.'});}
      chunks.push(chunk);
    }
    const image=Buffer.concat(chunks);
    if(!valid(image))return json(response,415,{error:'This file does not match the selected image type.'});
    const text=await readText(image);
    return json(response,200,{text,amount:receiptTotal(text)});
  } catch(error) {
    if(!response.destroyed)json(response,422,{error:error.message});
  } finally {reading=false;}
}
const port=Number(process.env.SPLIT_MY_APP_PORT||5178);
const server=createServer(async(request,response)=>{
  const path=request.url?.split('?')[0];
  if(path==='/api/receipt'&&request.method==='POST')return readReceipt(request,response);
  const spec=files.get(path);
  if(!spec||request.method!=='GET'){response.writeHead(404).end('Not found');return;}
  try{
    const [name,type]=spec;
    const body=await readFile(fileURLToPath(new URL('./public/'+name,import.meta.url)));
    response.writeHead(200,{'Content-Type':type,'X-Content-Type-Options':'nosniff'}).end(body);
  }catch{response.writeHead(500).end('App file is unavailable.');}
});
server.listen(port,'127.0.0.1',()=>{
  const address=server.address();
  console.log('Split My App is running at http://127.0.0.1:'+address.port);
});
