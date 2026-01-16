const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const msgEl = document.getElementById('msg');

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

let score = 0;
let gameActive = false;
let godMode = false;
let autoFireInterval = null;
let enemySpeed = 4; // Shuruati speed

// --- STYLISH USER SYSTEM ---
let currentUser = localStorage.getItem('playerName') || null;

function checkUser() {
    const modal = document.getElementById('login-modal');
    const input = document.getElementById('player-name-input');
    const btn = document.getElementById('start-game-btn');

    if (currentUser) {
        modal.style.display = 'none';
        showStartScreen();
    } else {
        modal.style.display = 'flex';
    }

    btn.onclick = () => {
        let name = input.value.trim();
        if (name !== "") {
            currentUser = name;
            localStorage.setItem('playerName', currentUser);
            modal.style.display = 'none';
            showStartScreen();
        } else {
            alert("Please enter your name!");
        }
    };
}

let fireRate = 250; 
let bulletWidth = 6;
let fireLevel = 1;

const userImg = new Image();
userImg.src = 'zaryab.jpg'; 

let player = { x: canvas.width / 2 - 30, y: canvas.height - 150, w: 60, h: 60 };
let bullets = [];
let enemies = [];

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playSound(freq, type, duration, vol = 0.1) {
    if (audioCtx.state === 'suspended') return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}

const sounds = {
    fire: () => playSound(400, 'square', 0.1, 0.05),
    hit: () => playSound(150, 'sawtooth', 0.2, 0.1),
    powerUp: () => {
        playSound(500, 'sine', 0.3, 0.2);
        setTimeout(() => playSound(800, 'sine', 0.4, 0.2), 100);
    },
    gameOver: () => playSound(100, 'triangle', 1, 0.3)
};

function updateHighScores(currentScore) {
    let storageKey = `topScores_${currentUser}`;
    let scores = JSON.parse(localStorage.getItem(storageKey)) || [];
    scores.push(currentScore);
    scores.sort((a, b) => b - a);
    scores = scores.slice(0, 5); 
    localStorage.setItem(storageKey, JSON.stringify(scores));
}

function showStartScreen() {
    if (!currentUser) return;
    let storageKey = `topScores_${currentUser}`;
    let scores = JSON.parse(localStorage.getItem(storageKey)) || [];
    let scoreList = scores.length > 0 ? scores.map((s, i) => `${i+1}. ${s}`).join('<br>') : "No Records Yet";
    
    msgEl.style.position = "absolute";
    msgEl.style.top = "50%";
    msgEl.style.left = "50%";
    msgEl.style.transform = "translate(-50%, -50%)";
    msgEl.style.textAlign = "center";
    msgEl.innerHTML = `
        <h1 style="color: #00ffcc; margin: 0; font-size: 2.5rem;">SPACE SHOOTER</h1>
        <p style="color: #fff;">Player: <span style="color:yellow">${currentUser}</span></p>
        <div style="background: rgba(255,255,255,0.1); padding: 15px; border-radius: 15px; border: 1px solid #444;">
            <h3 style="color: yellow; margin:0 0 10px 0;">🏆 YOUR TOP 5</h3>
            <p style="font-family: monospace; font-size: 1.3rem; color: #fff;">${scoreList}</p>
        </div>
        <p style="margin-top: 20px; color: #00ffcc; font-weight: bold; animation: blink 1s infinite;">TAP TO START</p>
        <button onclick="localStorage.clear(); location.reload();" style="margin-top:10px; background:none; border:1px solid gray; color:gray; font-size:12px; cursor:pointer;">Change Name</button>
    `;
    msgEl.style.display = 'block';
}

function fire() {
    if (!gameActive) return;
    sounds.fire();
    if (fireLevel === 1) {
        bullets.push({ x: player.x + player.w / 2 - (bulletWidth/2), y: player.y, w: bulletWidth, h: 15 });
    } else if (fireLevel === 2) {
        bullets.push({ x: player.x + 10, y: player.y, w: bulletWidth, h: 15 });
        bullets.push({ x: player.x + player.w - 10 - bulletWidth, y: player.y, w: bulletWidth, h: 15 });
    } else {
        bullets.push({ x: player.x + player.w / 2 - (bulletWidth/2), y: player.y, w: bulletWidth, h: 15 });
        bullets.push({ x: player.x - 5, y: player.y + 10, w: bulletWidth, h: 15 });
        bullets.push({ x: player.x + player.w + 5 - bulletWidth, y: player.y + 10, w: bulletWidth, h: 15 });
    }
}

function startFiring() {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    if (!autoFireInterval && gameActive) autoFireInterval = setInterval(fire, fireRate);
}

function stopFiring() { clearInterval(autoFireInterval); autoFireInterval = null; }

function startGame() {
    score = 0; fireRate = 250; bulletWidth = 6; fireLevel = 1; enemySpeed = 4; // Resetting speed
    scoreEl.innerText = score;
    bullets = []; enemies = [];
    gameActive = true;
    msgEl.style.display = 'none';
    animate();
}

// Controls
window.addEventListener('touchstart', (e) => { 
    if(e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT') return;
    e.preventDefault(); 
    if(!gameActive && currentUser) startGame(); 
    if(gameActive) startFiring(); 
}, {passive: false});

window.addEventListener('touchend', stopFiring);

window.addEventListener('mousedown', (e) => { 
    if(e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT') return;
    if(!gameActive && currentUser) startGame(); 
    if(gameActive) startFiring(); 
});
window.addEventListener('mouseup', stopFiring);

window.addEventListener('mousemove', (e) => {
    let clientX = e.clientX;
    player.x = Math.max(0, Math.min(canvas.width - player.w, clientX - player.w / 2));
});
window.addEventListener('touchmove', (e) => {
    let clientX = e.touches[0].clientX;
    player.x = Math.max(0, Math.min(canvas.width - player.w, clientX - player.w / 2));
}, {passive: false});

function animate() {
    if (!gameActive) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = godMode ? '#FFD700' : (fireLevel >= 2 ? '#FFD700' : '#00ffcc');
    ctx.beginPath();
    ctx.moveTo(player.x + player.w/2, player.y);
    ctx.lineTo(player.x, player.y + player.h);
    ctx.lineTo(player.x + player.w, player.y + player.h);
    ctx.fill();
    try { ctx.drawImage(userImg, player.x + 12, player.y + 22, 36, 36); } catch(e) {}

    for (let i = bullets.length - 1; i >= 0; i--) {
        bullets[i].y -= 12;
        ctx.fillStyle = fireLevel >= 3 ? '#ff00ff' : (fireLevel === 2 ? 'orange' : 'yellow');
        ctx.fillRect(bullets[i].x, bullets[i].y, bullets[i].w, bullets[i].h);
        if (bullets[i].y < 0) bullets.splice(i, 1);
    }

    if (Math.random() < 0.04) enemies.push({ x: Math.random() * (canvas.width - 40), y: -50, w: 40, h: 40 });

    for (let i = enemies.length - 1; i >= 0; i--) {
        let en = enemies[i];
        en.y += enemySpeed; // Using dynamic speed here
        ctx.fillStyle = '#ff4d4d';
        ctx.fillRect(en.x, en.y, en.w, en.h);

        if (!godMode && en.y + en.h > player.y && en.y < player.y + player.h &&
            en.x + en.w > player.x && en.x < player.x + player.w) {
            sounds.gameOver();
            gameActive = false;
            stopFiring();
            updateHighScores(score);
            location.reload();
            return;
        }

        for (let j = bullets.length - 1; j >= 0; j--) {
            let b = bullets[j];
            if (b.x < en.x + en.w && b.x + b.w > en.x && b.y < en.y + en.h) {
                sounds.hit();
                enemies.splice(i, 1);
                bullets.splice(j, 1);
                score += 10;
                scoreEl.innerText = score;

                // Level Up Fire logic (+300)
                if (score > 0 && score % 300 === 0) {
                    sounds.powerUp();
                    fireLevel++;
                    if (fireRate > 100) fireRate -= 40;
                    bulletWidth += 2;
                    stopFiring();
                    startFiring();
                }

                // Level Up Enemy Speed logic (+500)
                if (score > 0 && score % 500 === 0) {
                    enemySpeed += 1;
                }
                break;
            }
        }
        if (en.y > canvas.height) enemies.splice(i, 1);
    }
    requestAnimationFrame(animate);
}

checkUser();

