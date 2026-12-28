const canvas = document.querySelector('#board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.querySelector('#next');
const nextCtx = nextCanvas.getContext('2d');
const scoreEl = document.querySelector('#score');
const linesEl = document.querySelector('#lines');
const levelEl = document.querySelector('#level');
const statusEl = document.querySelector('#status');
const startBtn = document.querySelector('#start');
const COLS = 10, ROWS = 20, CELL = 30;
const COLORS = ['#4dff98','#38d9ff','#d98cff','#ffe36b','#ff9b58','#6f8cff','#ff668d'];
const SHAPES = [
  [[1,1,1,1]], [[1,1],[1,1]], [[0,1,0],[1,1,1]],
  [[1,0,0],[1,1,1]], [[0,0,1],[1,1,1]], [[0,1,1],[1,1,0]], [[1,1,0],[0,1,1]]
];
let bag=[];
const freshBoard = () => Array.from({length:ROWS}, () => Array(COLS).fill(0));
let board=freshBoard(), current, next, score=0, lines=0, level=1, running=false, paused=false, over=false, last=0, dropTimer=0;
function refillBag() { bag = [...Array(7).keys()].sort(() => Math.random() - .5); }
function randomPiece() { if (!bag.length) refillBag(); const type=bag.pop(); return {type, shape:SHAPES[type].map(r=>[...r]), x:Math.floor((COLS-SHAPES[type][0].length)/2), y:0}; }
function reset() { board=freshBoard(); score=0; lines=0; level=1; bag=[]; current=randomPiece(); next=randomPiece(); running=true; paused=false; over=false; dropTimer=0; last=performance.now(); statusEl.textContent='RUNNING'; startBtn.textContent='RESTART'; updateStats(); draw(); }
function rotate(shape) { return shape[0].map((_,i)=>shape.map(row=>row[i]).reverse()); }
function collides(piece, dx=0, dy=0, shape=piece.shape) { return shape.some((row,y)=>row.some((v,x)=>v && (piece.x+x+dx<0 || piece.x+x+dx>=COLS || piece.y+y+dy>=ROWS || (piece.y+y+dy>=0 && board[piece.y+y+dy][piece.x+x+dx])))); }
function move(dx,dy) { if (!running || paused || over) return false; if (!collides(current,dx,dy)) { current.x+=dx; current.y+=dy; return true; } return false; }
function turn() { if (!running || paused || over) return; const rotated=rotate(current.shape); for (const kick of [0,-1,1,-2,2]) if (!collides(current,kick,0,rotated)) { current.x+=kick; current.shape=rotated; break; } }
function lock() { current.shape.forEach((row,y)=>row.forEach((v,x)=>{ if(v && current.y+y>=0) board[current.y+y][current.x+x]=current.type+1; })); clearLines(); current=next; next=randomPiece(); if (collides(current)) { over=true; running=false; statusEl.textContent='GAME OVER'; if(score>Number(localStorage.tetrisHigh||0)) localStorage.tetrisHigh=score; } }
function clearLines() { let count=0; board=board.filter(row=>{ if(row.every(Boolean)){count++;return false;} return true;}); while(board.length<ROWS) board.unshift(Array(COLS).fill(0)); if(count){ lines+=count; score += [0,100,300,500,800][count]*level; level=1+Math.floor(lines/10); updateStats(); } }
function hardDrop() { if (!running || paused || over) return; let d=0; while(move(0,1)) d++; score+=d*2; lock(); updateStats(); }
function updateStats() { scoreEl.textContent=String(score).padStart(6,'0'); linesEl.textContent=String(lines).padStart(3,'0'); levelEl.textContent=String(level).padStart(2,'0'); document.querySelector('#high').textContent=String(Math.max(score,Number(localStorage.tetrisHigh||0))).padStart(6,'0'); }
function moveToColumn(column) {
  if (!running || paused || over || !current) return;
  const maxX = COLS - current.shape[0].length;
  const target = Math.max(0, Math.min(maxX, Math.round(column - current.shape[0].length / 2)));
  const step = target > current.x ? 1 : -1;
  while (current.x !== target && !collides(current, step, 0)) current.x += step;
}
function cell(c,x,y,color,alpha=1) { c.globalAlpha=alpha; c.fillStyle=color; c.fillRect(x*CELL+1,y*CELL+1,CELL-2,CELL-2); c.strokeStyle='#142b20'; c.strokeRect(x*CELL+1,y*CELL+1,CELL-2,CELL-2); c.globalAlpha=1; }
function draw() { if(!board) board=freshBoard(); ctx.fillStyle='#030806';ctx.fillRect(0,0,canvas.width,canvas.height); board.forEach((row,y)=>row.forEach((v,x)=>v&&cell(ctx,x,y,COLORS[v-1]))); if(current) current.shape.forEach((row,y)=>row.forEach((v,x)=>v&&cell(ctx,current.x+x,current.y+y,COLORS[current.type],.9))); if(next) drawNext(); }
function drawNext() { nextCtx.fillStyle='#030806';nextCtx.fillRect(0,0,nextCanvas.width,nextCanvas.height); const p=next.shape, ox=(4-p[0].length/2), oy=(3-p.length/2); p.forEach((r,y)=>r.forEach((v,x)=>v&&cellScaled(nextCtx,ox+x,oy+y,COLORS[next.type]))); }
function cellScaled(c,x,y,color) { const s=24;c.fillStyle=color;c.fillRect(x*s+1,y*s+1,s-2,s-2);c.strokeStyle='#142b20';c.strokeRect(x*s+1,y*s+1,s-2,s-2); }
function loop(t=0) { const dt=t-last;last=t;if(running&&!paused&&!over){dropTimer+=dt;if(dropTimer>Math.max(90,700-(level-1)*55)){if(!move(0,1))lock();dropTimer=0;updateStats();}}draw();requestAnimationFrame(loop); }
document.addEventListener('keydown',e=>{ if(['ArrowLeft','ArrowRight','ArrowDown','ArrowUp',' ','Space'].includes(e.key)) e.preventDefault(); if(e.key.toLowerCase()==='p'&&running&&!over){paused=!paused;statusEl.textContent=paused?'PAUSED':'RUNNING';return;} if(e.key.toLowerCase()==='r'){reset();return;} if(e.key==='ArrowLeft')move(-1,0);else if(e.key==='ArrowRight')move(1,0);else if(e.key==='ArrowDown'){if(move(0,1))score++;}else if(e.key==='ArrowUp')turn();else if(e.key===' '||e.code==='Space')hardDrop();updateStats();});
document.querySelectorAll('[data-key]').forEach(btn=>btn.addEventListener('click',()=>{const k=btn.dataset.key;if(k==='ArrowLeft')move(-1,0);else if(k==='ArrowRight')move(1,0);else if(k==='ArrowDown')move(0,1);else if(k==='ArrowUp')turn();else if(k==='Space')hardDrop();}));
let pointerStart=null, pointerMoved=false;
canvas.addEventListener('pointerdown', event=>{
  if (!running || paused || over) return;
  canvas.setPointerCapture(event.pointerId);
  pointerStart={id:event.pointerId,x:event.clientX,y:event.clientY};
  pointerMoved=false;
});
canvas.addEventListener('pointermove', event=>{
  if (!pointerStart || event.pointerId!==pointerStart.id || !current) return;
  const rect=canvas.getBoundingClientRect();
  const scaleX=COLS/rect.width;
  const column=(event.clientX-rect.left)*scaleX;
  if (Math.abs(event.clientX-pointerStart.x)>5 || Math.abs(event.clientY-pointerStart.y)>5) pointerMoved=true;
  moveToColumn(column);
  updateStats();
});
canvas.addEventListener('pointerup', event=>{
  if (!pointerStart || event.pointerId!==pointerStart.id) return;
  if (!pointerMoved) turn();
  pointerStart=null;
  draw();
});
canvas.addEventListener('pointercancel',()=>{ pointerStart=null; });
startBtn.addEventListener('click',reset); current=randomPiece(); next=randomPiece(); document.querySelector('#high').textContent=String(Number(localStorage.tetrisHigh||0)).padStart(6,'0'); draw(); requestAnimationFrame(loop);
