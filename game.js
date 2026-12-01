
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

let lane = 1;
const lanes = [150, 250, 350];
const roadTopY = 150;
const roadBottomY = 700;
const roadTopLeft = 100;
const roadTopRight = 400;
const playerY = 590;

let coins = 0;
let coinList = [];
let obstacles = [];
let trains = [];
let fireworks = [];
let fireworksTriggered = false;
const highScoreKey = "neonRunnerHighScore";
const storedHighScore = Number(localStorage.getItem(highScoreKey));
let highScore = Number.isFinite(storedHighScore) ? Math.max(0, Math.floor(storedHighScore)) : 0;

let speed = 220;
let roadOffset = 0;
let lastTime = 0;
let spawnTimer = 0;
let obstacleTimer = 0;
let trainTimer = 0;
let gameOver = false;
let score = 0;

let jumpTimer = 0;
let slideTimer = 0;
let runPhase = 0;

function getRoadProgress(y) {
    return Math.max(0, Math.min(1, (y - roadTopY) / (roadBottomY - roadTopY)));
}

function getLaneX(laneIndex, y) {
    const progress = getRoadProgress(y);
    const roadLeft = roadTopLeft * (1 - progress);
    const roadRight = roadTopRight * (1 - progress) + 500 * progress;
    return roadLeft + (roadRight - roadLeft) * (laneIndex + 0.5) / 3;
}

function getLaneWidth(y) {
    const progress = getRoadProgress(y);
    const roadWidth = (roadTopRight - roadTopLeft) * (1 - progress) + 500 * progress;
    return roadWidth / 3;
}

function getObjectScale(y) {
    const progress = Math.max(0, Math.min(1, (y - roadTopY) / (playerY - roadTopY)));
    return 0.3 + progress * 0.7;
}

// Yolu çiz
function drawRoad() {
    ctx.fillStyle = "#101b2b";
    ctx.fillRect(0, 0, 500, 700);

    ctx.fillStyle = "#303b4d";
    ctx.beginPath();
    ctx.moveTo(roadTopLeft, roadTopY);
    ctx.lineTo(roadTopRight, roadTopY);
    ctx.lineTo(500, roadBottomY);
    ctx.lineTo(0, roadBottomY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#718096";
    ctx.lineWidth = 3;
    ctx.setLineDash([20, 20]);
    ctx.lineDashOffset = -roadOffset;

    ctx.beginPath();
    ctx.moveTo(200, 150);
    ctx.lineTo(165, 700);
    ctx.moveTo(300, 150);
    ctx.lineTo(335, 700);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
}

// Karakteri çiz
function drawPlayer() {
    const x = getLaneX(lane, playerY);

    // Zıplama animasyonu
    const jumpHeight = jumpTimer > 0
        ? Math.sin((jumpTimer / 0.7) * Math.PI) * 130
        : 0;

    const y = playerY - jumpHeight;
    const sliding = slideTimer > 0;

    // Gölge
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(x, 620, 27, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Kayma görünümü
    if (sliding) {
        ctx.fillStyle = "#00e5ff";
        ctx.fillRect(x - 28, y - 25, 56, 30);

        ctx.fillStyle = "#ffcc99";
        ctx.beginPath();
        ctx.arc(x + 20, y - 18, 12, 0, Math.PI * 2);
        ctx.fill();

        return;
    }

    const stride = jumpTimer <= 0 ? Math.sin(runPhase) : 0;
    const leftLift = Math.max(0, -stride) * 7;
    const rightLift = Math.max(0, stride) * 7;
    const armSwing = -stride;
    const leftElbowY = y - 25 - armSwing * 3;
    const leftHandY = y - 12 - armSwing * 7;
    const rightElbowY = y - 25 + armSwing * 3;
    const rightHandY = y - 12 + armSwing * 7;

    // Kolları sabit yatay konumda tutup derinlik hissi için sırayla öne al
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - 14, y - 39);
    ctx.lineTo(x - 23, leftElbowY);
    ctx.lineTo(x - 18, leftHandY);
    ctx.moveTo(x + 14, y - 39);
    ctx.lineTo(x + 23, rightElbowY);
    ctx.lineTo(x + 18, rightHandY);
    ctx.stroke();

    // Gövde
    ctx.fillStyle = "#00e5ff";
    ctx.fillRect(x - 18, y - 50, 36, 50);

    // Kafa
    ctx.fillStyle = "#ffcc99";
    ctx.beginPath();
    ctx.arc(x, y - 65, 15, 0, Math.PI * 2);
    ctx.fill();

    // Saç
    ctx.fillStyle = "#26344a";
    ctx.beginPath();
    ctx.arc(x, y - 70, 15, Math.PI, 0);
    ctx.fill();

    const forwardAmount = Math.abs(armSwing);
    if (forwardAmount > 0) {
        ctx.globalAlpha = forwardAmount;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 6 + forwardAmount * 2;
        ctx.beginPath();
        if (armSwing > 0) {
            ctx.moveTo(x - 14, y - 39);
            ctx.lineTo(x - 23, leftElbowY);
            ctx.lineTo(x - 18, leftHandY);
        } else {
            ctx.moveTo(x + 14, y - 39);
            ctx.lineTo(x + 23, rightElbowY);
            ctx.lineTo(x + 18, rightHandY);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
    }

    // Koşu sırasında bacakları ve ayakları zıt yönlerde salla
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - 8, y);
    ctx.lineTo(x - 12 + stride * 5, y + 8 - leftLift * 0.4);
    ctx.lineTo(x - 12 + stride * 12, y + 18 - leftLift);
    ctx.moveTo(x + 8, y);
    ctx.lineTo(x + 12 - stride * 5, y + 8 - rightLift * 0.4);
    ctx.lineTo(x + 12 - stride * 12, y + 18 - rightLift);
    ctx.stroke();
}

// Coinleri çiz
function drawCoins() {
    for (const coin of coinList) {
        const x = getLaneX(coin.lane, coin.y);
        const scale = getObjectScale(coin.y);

        ctx.fillStyle = "rgba(0,0,0,0.25)";
        ctx.beginPath();
        ctx.ellipse(x, coin.y + 9 * scale, 11 * scale, 3 * scale, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ffd700";
        ctx.beginPath();
        ctx.arc(x, coin.y, 13 * scale, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "#fff2a6";
        ctx.lineWidth = 3 * scale;
        ctx.stroke();
    }
}

// Engelleri çiz
function drawObstacles() {
    for (const obstacle of obstacles) {
        const x = getLaneX(obstacle.lane, obstacle.y);
        const y = obstacle.y;
        const scale = getObjectScale(y);
        const obstacleBottom = y + 10 * scale;

        ctx.fillStyle = "rgba(0,0,0,0.3)";
        ctx.beginPath();
        ctx.ellipse(x, obstacleBottom + 3 * scale, 29 * scale, 7 * scale, 0, 0, Math.PI * 2);
        ctx.fill();

        if (obstacle.type === "jump") {
            // Üzerinden atlanacak engel
            ctx.fillStyle = "#ff3d5a";
            ctx.fillRect(x - 25 * scale, y - 30 * scale, 50 * scale, 40 * scale);

            ctx.fillStyle = "#ffb1bf";
            ctx.fillRect(x - 20 * scale, y - 24 * scale, 40 * scale, 5 * scale);
        }

        if (obstacle.type === "slide") {
            // Altından kayılacak engel
            ctx.fillStyle = "#ff9c32";
            ctx.fillRect(x - 32 * scale, y - 60 * scale, 64 * scale, 18 * scale);
            ctx.fillRect(x - 32 * scale, y - 60 * scale, 9 * scale, 65 * scale);
            ctx.fillRect(x + 23 * scale, y - 60 * scale, 9 * scale, 65 * scale);
        }
    }
}

function drawTrains() {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(roadTopLeft, roadTopY);
    ctx.lineTo(roadTopRight, roadTopY);
    ctx.lineTo(500, roadBottomY);
    ctx.lineTo(0, roadBottomY);
    ctx.closePath();
    ctx.clip();

    for (const train of trains) {
        const trainLane = train.lane;
            const carSpacing = 92 * getObjectScale(train.y);
            const backY = Math.max(roadTopY, train.y - carSpacing * 2 - 42 * getObjectScale(train.y));
            const frontY = Math.min(roadBottomY, train.y + 42 * getObjectScale(train.y));

            ctx.strokeStyle = "#aab6c5";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(getLaneX(trainLane, backY) - getLaneWidth(backY) * 0.4, backY);
            ctx.lineTo(getLaneX(trainLane, frontY) - getLaneWidth(frontY) * 0.4, frontY);
            ctx.moveTo(getLaneX(trainLane, backY) + getLaneWidth(backY) * 0.4, backY);
            ctx.lineTo(getLaneX(trainLane, frontY) + getLaneWidth(frontY) * 0.4, frontY);
            for (let tieY = backY; tieY < frontY; tieY += 22) {
                const tieX = getLaneX(trainLane, tieY);
                const tieHalfWidth = getLaneWidth(tieY) * 0.46;
                ctx.moveTo(tieX - tieHalfWidth, tieY);
                ctx.lineTo(tieX + tieHalfWidth, tieY);
            }
            ctx.stroke();

            for (let carIndex = 2; carIndex >= 0; carIndex--) {
                const y = train.y - carIndex * carSpacing;
                const scale = getObjectScale(y);
                const x = getLaneX(trainLane, y);
                const width = getLaneWidth(y) * 0.78;
                const halfWidth = width / 2;
                const carHeight = 84 * scale;
                const carTop = y - carHeight / 2;

                ctx.fillStyle = "rgba(0,0,0,0.32)";
                ctx.beginPath();
                ctx.ellipse(x, carTop + carHeight + 3 * scale, halfWidth * 0.8, 6 * scale, 0, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = carIndex === 0 ? "#334155" : "#1e293b";
                ctx.fillRect(x - halfWidth, carTop, width, carHeight);
                ctx.fillStyle = "#94a3b8";
                ctx.fillRect(x - halfWidth, carTop, width, 7 * scale);
                ctx.fillRect(x - halfWidth, carTop + carHeight - 7 * scale, width, 7 * scale);

                ctx.fillStyle = "#00d9ff";
                ctx.fillRect(x - halfWidth * 0.72, y - 25 * scale, width * 0.2, 20 * scale);
                ctx.fillRect(x - width * 0.1, y - 25 * scale, width * 0.2, 20 * scale);
                ctx.fillRect(x + halfWidth * 0.32, y - 25 * scale, width * 0.2, 20 * scale);

                ctx.fillStyle = "#111827";
                ctx.beginPath();
                ctx.arc(x - halfWidth * 0.62, y + carHeight * 0.36, 6 * scale, 0, Math.PI * 2);
                ctx.arc(x + halfWidth * 0.62, y + carHeight * 0.36, 6 * scale, 0, Math.PI * 2);
                ctx.fill();

                if (carIndex === 0) {
                    ctx.fillStyle = "#e2e8f0";
                    ctx.fillRect(x - halfWidth * 0.72, y + carHeight * 0.08, width * 0.72, 18 * scale);
                    ctx.fillStyle = "#ff4969";
                    ctx.fillRect(x - halfWidth * 0.62, y + carHeight * 0.13, 9 * scale, 8 * scale);
                    ctx.fillRect(x + halfWidth * 0.42, y + carHeight * 0.13, 9 * scale, 8 * scale);
                    ctx.fillStyle = "#fbbf24";
                    ctx.fillRect(x - 8 * scale, y + carHeight * 0.32, 16 * scale, 8 * scale);

                    if (!train.coinCollected) {
                        const coinY = carTop - 12 * scale;
                        ctx.fillStyle = "#ffd700";
                        ctx.beginPath();
                        ctx.arc(x, coinY, 11 * scale, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.strokeStyle = "#fff2a6";
                        ctx.lineWidth = 3 * scale;
                        ctx.stroke();
                    }
                }
            }
    }

    ctx.restore();
}

function spawnFireworks() {
    const bursts = [
        { x: 120, y: 210 },
        { x: 250, y: 140 },
        { x: 380, y: 210 }
    ];

    for (const burst of bursts) {
        for (let i = 0; i < 28; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 80 + Math.random() * 170;
            const life = 1.1 + Math.random() * 0.5;
            fireworks.push({
                x: burst.x,
                y: burst.y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life,
                maxLife: life,
                size: 2 + Math.random() * 2,
                color: `hsl(${Math.random() * 360}, 100%, 60%)`
            });
        }
    }
}

function updateFireworks(delta) {
    for (const particle of fireworks) {
        particle.x += particle.vx * delta;
        particle.y += particle.vy * delta;
        particle.vy += 180 * delta;
        particle.life -= delta;
    }

    fireworks = fireworks.filter(particle => particle.life > 0);
}

function drawFireworks() {
    for (const particle of fireworks) {
        ctx.globalAlpha = particle.life / particle.maxLife;
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.globalAlpha = 1;
}

// Coin üret
function spawnCoin() {
    coinList.push({
        lane: trains.length > 0
            ? trains[trains.length - 1].lane
            : Math.floor(Math.random() * 3),
        y: roadTopY
    });
}

// Engel üret
function spawnObstacle(obstacleLane = Math.floor(Math.random() * 3)) {
    obstacles.push({
        lane: obstacleLane,
        y: roadTopY,
        type: Math.random() < 0.5 ? "jump" : "slide",
        passed: false
    });
}

function spawnTrainWave() {
    trains.push({
        lane: Math.floor(Math.random() * lanes.length),
        y: roadTopY,
        coinCollected: false
    });
}

// Skor
function drawScore() {
    ctx.fillStyle = "white";
    ctx.font = "bold 22px Arial";
    ctx.fillText("COIN: " + coins, 20, 40);

    ctx.fillStyle = "#00e5ff";
    ctx.fillText("SKOR: " + Math.floor(score), 20, 75);

    ctx.fillStyle = "#ffd700";
    ctx.fillText("REKOR: " + highScore, 20, 110);
}

// Kontroller
document.addEventListener("keydown", function(event) {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(event.key)) {
        event.preventDefault();
    }

    if (gameOver && event.code === "Space") {
        restartGame();
        return;
    }

    if (gameOver) return;

    if (event.key === "ArrowLeft" || event.key === "a") {
        lane = Math.max(0, lane - 1);
    }

    if (event.key === "ArrowRight" || event.key === "d") {
        lane = Math.min(2, lane + 1);
    }

    if (event.key === "ArrowUp" || event.key === "w" || event.code === "Space") {
        if (jumpTimer <= 0 && slideTimer <= 0) {
            jumpTimer = 0.7;
        }
    }

    if (event.key === "ArrowDown" || event.key === "s") {
        if (slideTimer <= 0 && jumpTimer <= 0) {
            slideTimer = 0.6;
        }
    }
});

// Oyun bitti ekranı
function drawGameOver() {
    ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
    ctx.fillRect(0, 0, 500, 700);

    ctx.fillStyle = "#ff4969";
    ctx.font = "bold 42px Arial";
    ctx.textAlign = "center";
    ctx.fillText("OYUN BİTTİ", 250, 300);

    ctx.fillStyle = "white";
    ctx.font = "24px Arial";
    ctx.fillText("Skor: " + Math.floor(score), 250, 355);
    ctx.fillText("Coin: " + coins, 250, 395);

    ctx.fillStyle = "#00e5ff";
    ctx.font = "18px Arial";
    ctx.fillText("Tekrar oynamak için SPACE", 250, 460);

    ctx.textAlign = "left";
}

// Yeniden başlat
function restartGame() {
    lane = 1;
    coins = 0;
    score = 0;
    speed = 220;
    roadOffset = 0;

    coinList = [];
    obstacles = [];
    trains = [];
    fireworks = [];

    spawnTimer = 0;
    obstacleTimer = 0;
    trainTimer = 0;
    jumpTimer = 0;
    slideTimer = 0;
    runPhase = 0;
    fireworksTriggered = false;

    gameOver = false;
    lastTime = performance.now();

    requestAnimationFrame(gameLoop);
}

// Oyun döngüsü
function gameLoop(time) {
    if (gameOver) return;

    const delta = Math.min((time - lastTime) / 1000, 0.05);
    lastTime = time;

    score += delta * 10;
    speed += delta * 2;
    roadOffset = (roadOffset + speed * delta) % 40;

    jumpTimer = Math.max(0, jumpTimer - delta);
    slideTimer = Math.max(0, slideTimer - delta);

    if (jumpTimer <= 0 && slideTimer <= 0) {
        runPhase = (runPhase + delta * 12) % (Math.PI * 2);
    }

    spawnTimer += delta;
    obstacleTimer += delta;
    trainTimer += delta;

    if (spawnTimer > 1) {
        spawnCoin();
        spawnTimer = 0;
    }

    if (trainTimer > 6 && trains.length === 0) {
        spawnTrainWave();
        trainTimer = 0;
    }

    if (obstacleTimer > 1.8) {
        if (trains.length === 0) {
            spawnObstacle();
        }
        obstacleTimer = 0;
    }

    // Coin hareketi
    for (const coin of coinList) {
        coin.y += speed * delta;
    }

    // Engel hareketi
    for (const obstacle of obstacles) {
        obstacle.y += speed * delta;
    }

    for (const train of trains) {
        train.y += speed * delta;
    }

    // Coin toplama
    coinList = coinList.filter(coin => {
        if (coin.lane === lane && coin.y > 540 && coin.y < 620) {
            coins++;
            return false;
        }
        return coin.y < 720;
    });

    // Engel kontrolü
    for (const train of trains) {
        if (
            train.lane === lane &&
            train.y > 535 &&
            train.y < 645
        ) {
            if (jumpTimer <= 0) {
                gameOver = true;
            } else if (!train.coinCollected) {
                coins++;
                train.coinCollected = true;
            }
        }
    }

    for (const obstacle of obstacles) {
        if (
            obstacle.lane === lane &&
            obstacle.y > 550 &&
            obstacle.y < 620
        ) {
            // Kırmızı engel zıplanarak aşılır
            if (obstacle.type === "jump" && jumpTimer <= 0) {
                gameOver = true;
            }

            // Turuncu engel kayarak aşılır
            if (obstacle.type === "slide" && slideTimer <= 0) {
                gameOver = true;
            }
        }
    }

    const currentScore = Math.floor(score);
    if (currentScore > highScore) {
        highScore = currentScore;
        localStorage.setItem(highScoreKey, String(highScore));
    }

    if (coins >= 100 && !fireworksTriggered) {
        fireworksTriggered = true;
        spawnFireworks();
    }
    updateFireworks(delta);

    obstacles = obstacles.filter(obstacle => obstacle.y < 720);
    trains = trains.filter(train => train.y < 720);

    // Çizim
    drawRoad();
    drawCoins();
    drawTrains();
    drawObstacles();
    drawPlayer();
    drawFireworks();
    drawScore();

    if (gameOver) {
        drawGameOver();
        return;
    }

    requestAnimationFrame(gameLoop);
}

// Başlangıç
drawRoad();
drawPlayer();
drawScore();
lastTime = performance.now();
requestAnimationFrame(gameLoop);
