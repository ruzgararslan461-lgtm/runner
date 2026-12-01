
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

let lane = 1;
const lanes = [150, 250, 350];
const playerY = 590;

let coins = 0;
let coinList = [];
let obstacles = [];

let speed = 220;
let lastTime = 0;
let spawnTimer = 0;
let obstacleTimer = 0;
let gameOver = false;
let score = 0;

let jumpTimer = 0;
let slideTimer = 0;
let runPhase = 0;

// Yolu çiz
function drawRoad() {
    ctx.fillStyle = "#101b2b";
    ctx.fillRect(0, 0, 500, 700);

    ctx.fillStyle = "#303b4d";
    ctx.beginPath();
    ctx.moveTo(100, 150);
    ctx.lineTo(400, 150);
    ctx.lineTo(500, 700);
    ctx.lineTo(0, 700);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#718096";
    ctx.lineWidth = 3;
    ctx.setLineDash([20, 20]);

    ctx.beginPath();
    ctx.moveTo(200, 150);
    ctx.lineTo(165, 700);
    ctx.moveTo(300, 150);
    ctx.lineTo(335, 700);
    ctx.stroke();

    ctx.setLineDash([]);
}

// Karakteri çiz
function drawPlayer() {
    const x = lanes[lane];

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

    // Kolları gövdenin arkasında çiz
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - 14, y - 39);
    ctx.lineTo(x - 23 - stride * 8, y - 25);
    ctx.lineTo(x - 18 - stride * 12, y - 12);
    ctx.moveTo(x + 14, y - 39);
    ctx.lineTo(x + 23 + stride * 8, y - 25);
    ctx.lineTo(x + 18 + stride * 12, y - 12);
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
        ctx.fillStyle = "#ffd700";
        ctx.beginPath();
        ctx.arc(lanes[coin.lane], coin.y, 13, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "#fff2a6";
        ctx.lineWidth = 3;
        ctx.stroke();
    }
}

// Engelleri çiz
function drawObstacles() {
    for (const obstacle of obstacles) {
        const x = lanes[obstacle.lane];
        const y = obstacle.y;

        if (obstacle.type === "jump") {
            // Üzerinden atlanacak engel
            ctx.fillStyle = "#ff3d5a";
            ctx.fillRect(x - 25, y - 30, 50, 40);

            ctx.fillStyle = "#ffb1bf";
            ctx.fillRect(x - 20, y - 24, 40, 5);
        }

        if (obstacle.type === "slide") {
            // Altından kayılacak engel
            ctx.fillStyle = "#ff9c32";
            ctx.fillRect(x - 32, y - 60, 64, 18);
            ctx.fillRect(x - 32, y - 60, 9, 65);
            ctx.fillRect(x + 23, y - 60, 9, 65);
        }
    }
}

// Coin üret
function spawnCoin() {
    coinList.push({
        lane: Math.floor(Math.random() * 3),
        y: -20
    });
}

// Engel üret
function spawnObstacle() {
    obstacles.push({
        lane: Math.floor(Math.random() * 3),
        y: -40,
        type: Math.random() < 0.5 ? "jump" : "slide",
        passed: false
    });
}

// Skor
function drawScore() {
    ctx.fillStyle = "white";
    ctx.font = "bold 22px Arial";
    ctx.fillText("COIN: " + coins, 20, 40);

    ctx.fillStyle = "#00e5ff";
    ctx.fillText("SKOR: " + Math.floor(score), 20, 75);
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

    coinList = [];
    obstacles = [];

    spawnTimer = 0;
    obstacleTimer = 0;
    jumpTimer = 0;
    slideTimer = 0;
    runPhase = 0;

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

    jumpTimer = Math.max(0, jumpTimer - delta);
    slideTimer = Math.max(0, slideTimer - delta);

    if (jumpTimer <= 0 && slideTimer <= 0) {
        runPhase = (runPhase + delta * 12) % (Math.PI * 2);
    }

    spawnTimer += delta;
    obstacleTimer += delta;

    if (spawnTimer > 1) {
        spawnCoin();
        spawnTimer = 0;
    }

    if (obstacleTimer > 1.8) {
        spawnObstacle();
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

    // Coin toplama
    coinList = coinList.filter(coin => {
        if (coin.lane === lane && coin.y > 540 && coin.y < 620) {
            coins++;
            return false;
        }
        return coin.y < 720;
    });

    // Engel kontrolü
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

    obstacles = obstacles.filter(obstacle => obstacle.y < 720);

    // Çizim
    drawRoad();
    drawCoins();
    drawObstacles();
    drawPlayer();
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
