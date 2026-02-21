// === Инициализация ===
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreSpan = document.getElementById('score');

// Параметры игры
const GRID_SIZE = 15;            // 15x15 клеток
let cellSize;                    // будет вычисляться динамически

let snake = [];
let direction = 'right';
let nextDirection = 'right';
let food = {};
let score = 0;
let gameActive = false;
let gameInterval = null;

// Предотвращаем обратное движение
const opposite = {
    'up': 'down',
    'down': 'up',
    'left': 'right',
    'right': 'left'
};

// === Инициализация игры ===
function resetGame() {
    snake = [
        {x: 7, y: 7},
        {x: 6, y: 7},
        {x: 5, y: 7}
    ];
    direction = 'right';
    nextDirection = 'right';
    score = 0;
    updateScore();
    generateFood();
    gameActive = true;
    draw();
}

// Генерация еды в свободной клетке
function generateFood() {
    const freeCells = [];
    // Перебираем все клетки
    for (let i = 0; i < GRID_SIZE; i++) {
        for (let j = 0; j < GRID_SIZE; j++) {
            if (!snake.some(segment => segment.x === i && segment.y === j)) {
                freeCells.push({x: i, y: j});
            }
        }
    }
    if (freeCells.length === 0) {
        // Победа! (заполнили всё поле) - но для простоты перезапустим
        gameActive = false;
        alert('Вы выиграли! Начните новую игру.');
        return;
    }
    const rand = Math.floor(Math.random() * freeCells.length);
    food = freeCells[rand];
}

// Обновление счёта
function updateScore() {
    scoreSpan.textContent = score;
}

// === Отрисовка ===
function draw() {
    // Устанавливаем размер canvas в соответствии с контейнером
    const containerWidth = canvas.parentElement.clientWidth;
    canvas.width = containerWidth;
    canvas.height = containerWidth;
    cellSize = containerWidth / GRID_SIZE;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Рисуем сетку (необязательно, но наглядно)
    ctx.strokeStyle = '#2e4a5c';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= GRID_SIZE; i++) {
        ctx.beginPath();
        ctx.moveTo(i * cellSize, 0);
        ctx.lineTo(i * cellSize, canvas.height);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * cellSize);
        ctx.lineTo(canvas.width, i * cellSize);
        ctx.stroke();
    }

    // Рисуем еду
    ctx.fillStyle = '#ff6666';
    ctx.shadowColor = '#ff4444';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(food.x * cellSize + cellSize/2, food.y * cellSize + cellSize/2, cellSize/2.5, 0, 2 * Math.PI);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Рисуем змейку
    snake.forEach((segment, index) => {
        const isHead = index === 0;
        ctx.fillStyle = isHead ? '#7ec850' : '#5fa83d';
        ctx.shadowColor = '#2d5a1a';
        ctx.shadowBlur = isHead ? 8 : 4;
        ctx.beginPath();
        ctx.roundRect(segment.x * cellSize + 2, segment.y * cellSize + 2, cellSize - 4, cellSize - 4, 5);
        ctx.fill();
    });
    ctx.shadowBlur = 0;
}

// Вспомогательная функция для скруглённых прямоугольников
CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    if (w < 2 * r) r = w / 2;
    if (h < 2 * r) r = h / 2;
    this.moveTo(x + r, y);
    this.lineTo(x + w - r, y);
    this.quadraticCurveTo(x + w, y, x + w, y + r);
    this.lineTo(x + w, y + h - r);
    this.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    this.lineTo(x + r, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - r);
    this.lineTo(x, y + r);
    this.quadraticCurveTo(x, y, x + r, y);
    this.closePath();
    return this;
};

// === Движение змейки ===
function moveSnake() {
    if (!gameActive) return;

    // Применяем новое направление, если оно не противоположно текущему
    if (nextDirection && opposite[nextDirection] !== direction) {
        direction = nextDirection;
    }

    // Вычисляем новую голову
    let newHead = { ...snake[0] };
    switch (direction) {
        case 'right': newHead.x++; break;
        case 'left':  newHead.x--; break;
        case 'down':  newHead.y++; break;
        case 'up':    newHead.y--; break;
    }

    // Проверка на столкновение с границами
    if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
        gameOver();
        return;
    }

    // Проверка на еду
    const isEating = (newHead.x === food.x && newHead.y === food.y);

    // Вставляем новую голову
    snake.unshift(newHead);
    if (!isEating) {
        snake.pop(); // удаляем хвост
    } else {
        score++;
        updateScore();
        generateFood();
    }

    // Проверка на столкновение с собой (голова не должна совпадать с остальными)
    const head = snake[0];
    for (let i = 1; i < snake.length; i++) {
        if (snake[i].x === head.x && snake[i].y === head.y) {
            gameOver();
            return;
        }
    }

    draw();
}

// Game Over
function gameOver() {
    gameActive = false;
    clearInterval(gameInterval);
    gameInterval = null;
    // Рисуем поверх затемнение
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Игра окончена', canvas.width/2, canvas.height/2);
}

// === Управление ===
function setDirection(newDir) {
    if (!gameActive) return;
    // Нельзя разворачиваться, если длина > 1
    if (opposite[newDir] !== direction || snake.length === 1) {
        nextDirection = newDir;
    }
}

// Кнопки
document.querySelectorAll('.control-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        e.preventDefault();
        const dir = btn.getAttribute('data-dir');
        if (dir) setDirection(dir);
    });
    // Для мобильных touch-события
    btn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        const dir = btn.getAttribute('data-dir');
        if (dir) setDirection(dir);
    });
});

// Свайпы
let touchStartX = 0, touchStartY = 0;
canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
    e.preventDefault();
    if (!gameActive || touchStartX === 0) return;

    const diffX = e.changedTouches[0].clientX - touchStartX;
    const diffY = e.changedTouches[0].clientY - touchStartY;
    const minDist = 20; // минимальная длина свайпа

    if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > minDist) {
        // горизонтальный свайп
        setDirection(diffX > 0 ? 'right' : 'left');
    } else if (Math.abs(diffY) > minDist) {
        // вертикальный свайп
        setDirection(diffY > 0 ? 'down' : 'up');
    }

    touchStartX = 0; // сброс
}, { passive: false });

// Предотвращаем контекстное меню на canvas
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// Рестарт
document.getElementById('restart-btn').addEventListener('click', (e) => {
    e.preventDefault();
    if (gameInterval) {
        clearInterval(gameInterval);
        gameInterval = null;
    }
    resetGame();
    if (!gameInterval) {
        gameInterval = setInterval(moveSnake, 150);
    }
});
document.getElementById('restart-btn').addEventListener('touchstart', (e) => e.preventDefault());

// Обработка изменения размера окна
window.addEventListener('resize', () => {
    if (gameActive) draw();
});

// Старт игры
resetGame();
gameInterval = setInterval(moveSnake, 150);