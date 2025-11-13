// --- Game Parameters ---
const LEVELS = {
  easy:   {rows:9,  cols:9,  mines:10},
  medium: {rows:16, cols:16, mines:40},
  hard:   {rows:24, cols:24, mines:99},
};

let rows, cols, mines;
let grid = [];
let started = false;
let timer = 0, timerInterval;
let gameOver = false;
let remainingFlags;

// --- Elements ---
const boardEl = document.getElementById('board');
const resetBtn = document.getElementById('reset-btn');
const mineCountEl = document.getElementById('mine-count');
const timerEl = document.getElementById('timer');
const explosionOverlay = document.getElementById('explosion-overlay');
const winOverlay = document.getElementById('win-overlay');
const smiley = document.getElementById('smiley-dance');
const levelSelect = document.getElementById('level-select');
const newGameBtn = document.getElementById('new-game');
const restartBtn = document.getElementById('restart');
const fireworksCanvas = document.getElementById('fireworks-canvas');

// --- INIT ---
initGame('easy');

newGameBtn.onclick = () => initGame(levelSelect.value);
restartBtn.onclick = () => restartGame();
resetBtn.onclick = () => restartGame();

function initGame(level){
  const lv = LEVELS[level];
  rows = lv.rows; cols = lv.cols; mines = lv.mines;
  createBoard();
  resetDisplay();
}

function restartGame(){
  initGame(levelSelect.value);
}

// --- BOARD CREATION ---
function createBoard(){
  grid = [];
  boardEl.innerHTML = '';
  boardEl.style.gridTemplateColumns = `repeat(${cols}, var(--cell-size))`;
  boardEl.style.gridTemplateRows = `repeat(${rows}, var(--cell-size))`;

  for (let r=0; r<rows; r++){
    const row = [];
    for (let c=0; c<cols; c++){
      const cell = {r,c,mine:false,open:false,flagged:false,number:0};
      const el = document.createElement('div');
      el.className = 'cell';
      el.dataset.r = r;
      el.dataset.c = c;
      el.addEventListener('click', handleLeftClick);
      el.addEventListener('contextmenu', handleRightClick);
      boardEl.appendChild(el);
      cell.el = el;
      row.push(cell);
    }
    grid.push(row);
  }
  started = false;
  gameOver = false;
  remainingFlags = mines;
  mineCountEl.textContent = String(mines).padStart(3,'0');
  timerEl.textContent = '000';
}

function resetDisplay(){
  explosionOverlay.classList.add('hidden');
  winOverlay.classList.add('hidden');
  resetBtn.textContent = '🙂';
  stopTimer();
  timer = 0;
}

// --- MINES & NUMBERS ---
function placeMines(excludeR, excludeC){
  let placed = 0;
  while (placed < mines){
    const r = Math.floor(Math.random()*rows);
    const c = Math.floor(Math.random()*cols);
    if ((r===excludeR && c===excludeC) || grid[r][c].mine) continue;
    grid[r][c].mine = true;
    placed++;
  }
  for (let r=0;r<rows;r++){
    for (let c=0;c<cols;c++){
      if (grid[r][c].mine) continue;
      let count=0;
      for (let dr=-1;dr<=1;dr++)
        for (let dc=-1;dc<=1;dc++){
          const nr=r+dr, nc=c+dc;
          if (nr>=0&&nr<rows&&nc>=0&&nc<cols&&grid[nr][nc].mine) count++;
        }
      grid[r][c].number = count;
    }
  }
}

// --- CLICK HANDLERS ---
function handleLeftClick(e){
  if (gameOver) return;
  const r = +this.dataset.r, c = +this.dataset.c;
  const cell = grid[r][c];

  if (!started){
    placeMines(r,c);
    startTimer();
    started = true;
  }
  if (cell.flagged || cell.open) return;

  if (cell.mine){ lose(r,c); return; }

  openCell(r,c);
  checkWin();
}

function handleRightClick(e){
  e.preventDefault();
  if (gameOver) return;
  const r = +this.dataset.r, c = +this.dataset.c;
  const cell = grid[r][c];
  if (cell.open) return;
  cell.flagged = !cell.flagged;
  cell.el.textContent = cell.flagged ? '🚩' : '';
  cell.el.classList.toggle('flag', cell.flagged);
  remainingFlags += cell.flagged ? -1 : 1;
  mineCountEl.textContent = String(Math.max(remainingFlags,0)).padStart(3,'0');
  checkWin();
}

// --- OPEN CELL ---
function openCell(r,c){
  const cell = grid[r][c];
  if (cell.open || cell.flagged) return;
  cell.open = true;
  cell.el.classList.add('open');
  if (cell.number>0){
    cell.el.textContent = cell.number;
    cell.el.classList.add('num'+cell.number);
  } else {
    for (let dr=-1;dr<=1;dr++)
      for (let dc=-1;dc<=1;dc++){
        const nr=r+dr,nc=c+dc;
        if (nr>=0&&nr<rows&&nc>=0&&nc<cols)
          openCell(nr,nc);
      }
  }
}

// --- TIMER ---
function startTimer(){
  stopTimer();
  timerInterval = setInterval(()=>{
    timer++;
    timerEl.textContent = String(timer).padStart(3,'0');
  },1000);
}
function stopTimer(){ clearInterval(timerInterval); }

// --- LOSE / WIN ---
function lose(r,c){
  gameOver = true;
  stopTimer();
  resetBtn.textContent = '😵';
  grid[r][c].el.classList.add('bomb');
  grid[r][c].el.textContent = '💣';
  for (let row of grid)
    for (let cell of row)
      if (cell.mine && !cell.open) {
        cell.el.classList.add('bomb');
        cell.el.textContent = '💣';
      }

  explosionOverlay.classList.remove('hidden');
  document.body.animate(
    [{transform:'translate(0)'},{transform:'translate(-8px)'},{transform:'translate(8px)'},{transform:'translate(0)'}],
    {duration:700,iterations:1}
  );
  setTimeout(()=> explosionOverlay.classList.add('hidden'), 1000);
}

function checkWin(){
  const total = rows*cols;
  let opened=0;
  for (let r=0;r<rows;r++)
    for (let c=0;c<cols;c++)
      if (grid[r][c].open && !grid[r][c].mine) opened++;
  const nonMines = total - mines;
  if (opened === nonMines){
    win();
  }
}

function win(){
  gameOver = true;
  stopTimer();
  resetBtn.textContent = '😎';
  winOverlay.classList.remove('hidden');
  smiley.classList.add('dance');
  startFireworks();
  setTimeout(()=>{
    smiley.classList.remove('dance');
    stopFireworks();
    winOverlay.classList.add('hidden');
  }, 6000);
}

// --- FIREWORKS ---
let fwCtx, fwW, fwH, fwRunning=false, particles=[], spawnInterval;
function startFireworks(){
  fireworksCanvas.width = window.innerWidth;
  fireworksCanvas.height = window.innerHeight;
  fwCtx = fireworksCanvas.getContext('2d');
  fwW = fireworksCanvas.width;
  fwH = fireworksCanvas.height;
  fwRunning = true;
  particles = [];
  loopFireworks();
  spawnInterval = setInterval(()=> spawnBurst(Math.random()*fwW, Math.random()*fwH*0.5), 500);
}
function stopFireworks(){
  fwRunning = false;
  clearInterval(spawnInterval);
}
function spawnBurst(x,y){
  const count = 40+Math.random()*40;
  const hue = Math.random()*360;
  for (let i=0;i<count;i++){
    const angle = Math.random()*Math.PI*2;
    const speed = 2+Math.random()*4;
    particles.push({
      x,y,
      vx:Math.cos(angle)*speed,
      vy:Math.sin(angle)*speed,
      life:60+Math.random()*40,
      age:0,
      hue
    });
  }
}
function loopFireworks(){
  if (!fwRunning) return;
  requestAnimationFrame(loopFireworks);
  fwCtx.fillStyle='rgba(0,0,0,0.15)';
  fwCtx.fillRect(0,0,fwW,fwH);
  fwCtx.globalCompositeOperation='lighter';
  for (let i=particles.length-1;i>=0;i--){
    const p=particles[i];
    p.age++;
    if(p.age>p.life){particles.splice(i,1);continue;}
    p.vy+=0.02;
    p.x+=p.vx;p.y+=p.vy;
    const alpha=1-p.age/p.life;
    fwCtx.beginPath();
    fwCtx.fillStyle=`hsla(${p.hue},100%,60%,${alpha})`;
    fwCtx.arc(p.x,p.y,2,0,Math.PI*2);
    fwCtx.fill();
  }
}
