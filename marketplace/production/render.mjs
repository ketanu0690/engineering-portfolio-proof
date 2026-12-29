import { createCanvas, loadImage } from '@napi-rs/canvas';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { dirname,join,resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { films } from './films.mjs';

const base=dirname(fileURLToPath(import.meta.url));
const id=process.argv[2];
const name=process.argv[3];
if (!films[id]||!name) throw new Error('Usage: node render.mjs PROJECT OUTPUT.mp4');
const film=films[id], destination=resolve(name);
const width=720,height=1280,fps=30,duration=24;
const canvas=createCanvas(width,height);
const ctx=canvas.getContext('2d');
const art=await loadImage(join(base,'../assets',film.art));
const screens=await Promise.all(film.images.map((shot)=>loadImage(join(base,'../assets',shot+'.png'))));
const music=process.argv[4]||join(base,'../assets/slow-bed.mp3');
await mkdir(dirname(destination),{recursive:true});

function fill(color,x,y,w,h) {ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
function line(color,x,y,x2,y2,w=2) {
  ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();
}
function circle(x,y,r,color) {ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();}
function text(value,x,y,px,color='#fff1d9',family='sans-serif',weight=550) {
  ctx.font=weight+' '+px+'px '+family;
  ctx.textBaseline='top';ctx.fillStyle=color;ctx.fillText(value,x,y);
}
function wrap(value,x,y,max,px,color='#f8e9d3',family='sans-serif',weight=550) {
  ctx.font=weight+' '+px+'px '+family;
  let row='',cy=y;
  for (const word of value.split(' ')) {
    const candidate=(row?row+' ':'')+word;
    if (row&&ctx.measureText(candidate).width>max) {
      text(row,x,cy,px,color,family,weight);row=word;cy+=px*1.23;
    }else row=candidate;
  }
  if(row)text(row,x,cy,px,color,family,weight);
  return cy+px*1.23;
}
function cover(image,x,y,w,h,scale=1,dx=0,dy=0) {
  const zoom=Math.max(w/image.width,h/image.height)*scale;
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  ctx.drawImage(image,x+(w-image.width*zoom)/2+dx,y+(h-image.height*zoom)/2+dy,image.width*zoom,image.height*zoom);
  ctx.restore();
}
function paper(x,y,w,h,color='#121e1d') {
  ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,9);ctx.fill();
  ctx.lineWidth=1;ctx.strokeStyle=film.color;ctx.stroke();
}
function shade(top,bottom,alpha) {
  const grad=ctx.createLinearGradient(0,0,0,height);
  grad.addColorStop(0,top);grad.addColorStop(.48,alpha);grad.addColorStop(1,bottom);
  fill(grad,0,0,width,height);
}
function overlayHeader(chapter,beat) {
  fill('#162121',29,43,662,73);
  text(film.platform.toUpperCase(),48,54,20,film.color);
  text(chapter,48,82,24,'#fff3da');
  ctx.textAlign='right';text('INDEPENDENT DEMO',677,57,16,'#f8ebd0');ctx.textAlign='left';
  fill('#ede1c159',42,1199,636,4);
  fill(film.color,42,1199,636*(beat+1)/24,4);
}
function pointer(x,y,progress) {
  const r=7+22*progress;
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
  ctx.lineWidth=2+2*(1-progress);ctx.strokeStyle=film.color;ctx.stroke();
  circle(x,y,4,'#fff3d0');
}
function artMotion(beat,phase,high=false) {
  cover(art,0,0,width,height,1.02+(beat%4)*.065+.025*phase,((beat%3)-1)*19,((beat%4)-1.5)*20);
  if (high) shade('#15222274','#131b1bf7','#181d1c04');
  else shade('#19231cc2','#14201af8','#121917db');
}
function problem(beat,phase) {
  artMotion(beat,phase,true);
  const y=612;
  fill('#16201aed',36,y,648,528);
  fill(film.color,52,y+27,85+beat*29,4);
  film.problem.forEach((row,index)=>text(row,53,y+54+index*74,58,'#fff2d9','serif',650));
  wrap(film.problemNotes[beat],58,y+230,578,33,'#fff0d7');
  const dots=Array.from({length:5},(_,i)=>i);
  dots.forEach((i)=>circle(66+i*41,y+445, i===beat?12:6,i===beat?film.color:'#ffffff65'));
  text('PUBLIC BRIEF · PARAPHRASED',57,y+477,17,film.color);
  overlayHeader('01   THE PROBLEM',beat);
}
function linkFlow(beat,phase) {
  artMotion(beat,phase,false);
  const step=beat-5, active=Math.min(2,Math.floor(step*3/7));
  const nodes=[{x:128,y:587},{x:358,y:587},{x:588,y:587}];
  text(film.service,45,178,46,film.color,'serif',650);
  wrap(film.middle[step],45,285,630,43);
  line('#dcbea486',128,587,588,587,3);
  for (const [index,node] of nodes.entries()) {
    const activeNode=index===active;
    circle(node.x,node.y,activeNode?58+7*phase:48,activeNode?film.color:'#27423a');
    circle(node.x,node.y,activeNode?48:41,activeNode?'#294237':'#182f27');
    ctx.textAlign='center';text(String(index+1),node.x,node.y-27,44,activeNode?'#fff2d8':'#d2d4bd');
    text(film.flow[index],node.x,679,26,index===active?film.color:'#f8e8cf');
    ctx.textAlign='left';
  }
  const packet=Math.min(1,(step+phase)/7);
  circle(128+460*packet,587,10,film.color);
  pointer(nodes[active].x,nodes[active].y,phase);
  const width=539;
  for(let i=0;i<7;i++)fill(i<=step?film.color:'#eae4d03d',68+i*80,871,Math.min(width/7,61),11);
  text('BUILT IN THE PORTFOLIO DEMO',67,950,24,'#f4e8d0');
  overlayHeader('02   WHAT I BUILT',beat);
}
function proof(beat,phase) {
  artMotion(beat,phase,false);
  const step=beat-12,index=Math.min(2,Math.floor(step/3));
  const focus=step%3;
  const image=screens[index];
  wrap(film.proof[step],49,171,615,42);
  let imageScale=Math.min(604/image.width,470/image.height);
  let w=image.width*imageScale,h=image.height*imageScale;
  let x=(width-w)/2+(focus-1)*5,y=406+(470-h)/2+7*Math.sin(phase*Math.PI);
  paper(x-6,y-6,w+12,h+12,'#f1ead9');
  ctx.drawImage(image,x,y,w,h);
  const px=x+w*(.24+.22*focus),py=y+h*(focus===0?.27:focus===1?.56:.78);
  pointer(px,py,phase);
  paper(48,950,622,122,'#202d22');
  text(index===0?'INPUT':index===1?'RESULT':'CHECK',67,969,23,film.color, 'sans-serif',720);
  wrap(index>0?film.value:'Captured from the working demo',67,1004,564,29,'#fff4dc');
  overlayHeader('03   WATCH IT WORK',beat);
}
function close(beat,phase) {
  artMotion(beat,phase,true);
  fill('#102019ef',33,644,652,484);
  line(film.color,58,683,157+53*(beat-21),683,4);
  wrap(film.cta,56,716,612,55,'#fff3da','serif',630);
  text('KETAN UPADHYAY',56,948,28,film.color);
  text('contra.com/ketan_upadhyay_ti47htye',56,993,26,'#fff0d8');
  overlayHeader('04   SHARE ONE EXAMPLE',beat);
}
function frame(index) {
  const beat=Math.floor(index/fps), phase=(index%fps)/(fps-1);
  ctx.textAlign='left';
  if(beat<5)problem(beat,phase);
  else if(beat<12)linkFlow(beat,phase);
  else if(beat<21)proof(beat,phase);
  else close(beat,phase);
}
const args=['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',width+'x'+height,'-r',String(fps),'-i','pipe:0',
  '-i',music,'-map','0:v:0','-map','1:a:0','-c:v','libx264','-threads','2','-preset','veryfast',
  '-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-t','24','-movflags','+faststart',destination];
const encoder=spawn('ffmpeg',args,{stdio:['pipe','ignore','inherit']});
const done=once(encoder,'close');
try {
  for(let index=0;index<duration*fps;index++){
    frame(index);
    if(!encoder.stdin.write(canvas.data())) await once(encoder.stdin,'drain');
  }
  encoder.stdin.end();
  const [code]=await done;
  if(code!==0)throw new Error('FFmpeg exited '+code);
  console.log(id+' · 24 animated one-second beats');
} catch (error) {
  encoder.kill();
  throw error;
}
