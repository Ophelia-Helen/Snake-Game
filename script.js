/**
 * 贪吃蛇游戏核心逻辑
 */

// 游戏配置
const config = {
    gridSize: 20,       // 网格大小
    initialSpeed: 150,  // 初始速度（毫秒）
    speedIncrease: 5,   // 每次得分后速度增加（毫秒）
    minSpeed: 50,       // 最小速度限制
    // 速度级别配置 (1-10)
    speedLevels: {
        1: 300,  // 最慢
        2: 250,
        3: 200,
        4: 170,
        5: 150,  // 中等
        6: 130,
        7: 110,
        8: 90,
        9: 70,
        10: 50   // 最快
    }
};

// 游戏状态
let gameState = {
    snake: [],          // 蛇的身体部分
    food: {},           // 食物位置
    direction: '',      // 当前方向
    nextDirection: '',  // 下一个方向
    score: 0,           // 当前分数
    highScore: 0,       // 最高分
    gameInterval: null, // 游戏循环计时器
    isRunning: false,   // 游戏是否运行
    isPaused: false,    // 游戏是否暂停
    speed: config.initialSpeed // 当前游戏速度
};

// DOM元素
const elements = {
    canvas: document.getElementById('gameCanvas'),
    ctx: document.getElementById('gameCanvas').getContext('2d'),
    scoreElement: document.getElementById('score'),
    highScoreElement: document.getElementById('high-score'),
    startBtn: document.getElementById('startBtn'),
    pauseBtn: document.getElementById('pauseBtn'),
    resetBtn: document.getElementById('resetBtn'),
    // 触摸控制按钮
    upBtn: document.getElementById('upBtn'),
    downBtn: document.getElementById('downBtn'),
    leftBtn: document.getElementById('leftBtn'),
    rightBtn: document.getElementById('rightBtn'),
    // 速度控制元素
    speedSlider: document.getElementById('speedSlider'),
    speedValue: document.getElementById('speedValue')
};

// 初始化游戏
function initGame() {
    // 从localStorage加载最高分
    const savedHighScore = localStorage.getItem('snakeGameHighScore');
    gameState.highScore = savedHighScore ? parseInt(savedHighScore) : 0;
    updateHighScoreDisplay();
    
    // 初始化按钮事件监听
    elements.startBtn.addEventListener('click', startGame);
    elements.pauseBtn.addEventListener('click', togglePause);
    elements.resetBtn.addEventListener('click', resetGame);
    
    // 初始化键盘控制
    document.addEventListener('keydown', handleKeyPress);
    
    // 初始化触摸控制
    if (elements.upBtn && elements.downBtn && elements.leftBtn && elements.rightBtn) {
        elements.upBtn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (gameState.direction !== 'down') {
                gameState.nextDirection = 'up';
            }
        });
        
        elements.downBtn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (gameState.direction !== 'up') {
                gameState.nextDirection = 'down';
            }
        });
        
        elements.leftBtn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (gameState.direction !== 'right') {
                gameState.nextDirection = 'left';
            }
        });
        
        elements.rightBtn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (gameState.direction !== 'left') {
                gameState.nextDirection = 'right';
            }
        });
    }
    
    // 初始化速度控制
    if (elements.speedSlider && elements.speedValue) {
        // 初始化速度显示
        updateSpeedDisplay(elements.speedSlider.value);
        
        // 添加速度滑块事件监听
        elements.speedSlider.addEventListener('input', (e) => {
            const speedLevel = parseInt(e.target.value);
            updateSpeedDisplay(speedLevel);
            
            // 如果游戏正在运行，立即应用新速度
            if (gameState.isRunning && !gameState.isPaused) {
                applySpeedLevel(speedLevel);
            }
        });
    }
    
    // 渲染初始界面
    drawEmptyBoard();
}

// 根据速度级别更新显示文本
function updateSpeedDisplay(speedLevel) {
    if (!elements.speedValue) return;
    
    let speedText = '';
    switch (speedLevel) {
        case 1:
            speedText = '最慢';
            break;
        case 2:
        case 3:
            speedText = '慢速';
            break;
        case 4:
        case 5:
            speedText = '中等';
            break;
        case 6:
        case 7:
            speedText = '快速';
            break;
        case 8:
        case 9:
        case 10:
            speedText = '最快';
            break;
    }
    
    elements.speedValue.textContent = speedText;
}

// 应用速度级别
function applySpeedLevel(speedLevel) {
    gameState.speed = config.speedLevels[speedLevel];
    
    // 重新设置游戏循环计时器以应用新速度
    if (gameState.gameInterval) {
        clearInterval(gameState.gameInterval);
        gameState.gameInterval = setInterval(gameLoop, gameState.speed);
    }
}

// 开始游戏
function startGame() {
    if (gameState.isRunning) return;
    
    // 重置游戏状态
    resetGameState();
    
    // 更新UI状态
    gameState.isRunning = true;
    gameState.isPaused = false;
    updateButtonStates();
    
    // 启动游戏循环
    gameState.gameInterval = setInterval(gameLoop, gameState.speed);
}

// 重置游戏状态
function resetGameState() {
    // 初始化蛇的位置（在画布中心）
    const centerX = Math.floor(elements.canvas.width / (2 * config.gridSize)) * config.gridSize;
    const centerY = Math.floor(elements.canvas.height / (2 * config.gridSize)) * config.gridSize;
    
    gameState.snake = [
        { x: centerX, y: centerY },
        { x: centerX - config.gridSize, y: centerY },
        { x: centerX - 2 * config.gridSize, y: centerY }
    ];
    
    // 初始方向向右
    gameState.direction = 'right';
    gameState.nextDirection = 'right';
    
    // 重置分数
    gameState.score = 0;
    
    // 应用用户设置的速度级别
    if (elements.speedSlider) {
        const speedLevel = parseInt(elements.speedSlider.value);
        applySpeedLevel(speedLevel);
    } else {
        gameState.speed = config.initialSpeed;
    }
    
    // 更新分数显示
    updateScoreDisplay();
    
    // 生成第一个食物
    generateFood();
}

// 生成食物
function generateFood() {
    let newFood;
    
    // 确保食物不会出现在蛇身上
    do {
        newFood = {
            x: Math.floor(Math.random() * (elements.canvas.width / config.gridSize)) * config.gridSize,
            y: Math.floor(Math.random() * (elements.canvas.height / config.gridSize)) * config.gridSize
        };
    } while (isSnakeAtPosition(newFood.x, newFood.y));
    
    gameState.food = newFood;
}

// 检查蛇是否在指定位置
function isSnakeAtPosition(x, y) {
    return gameState.snake.some(segment => segment.x === x && segment.y === y);
}

// 游戏主循环
function gameLoop() {
    if (gameState.isPaused) return;
    
    // 更新方向
    gameState.direction = gameState.nextDirection;
    
    // 移动蛇
    moveSnake();
    
    // 检查碰撞
    if (checkCollisions()) {
        endGame();
        return;
    }
    
    // 检查是否吃到食物
    checkFoodCollision();
    
    // 绘制游戏状态
    drawGame();
}

// 移动蛇
function moveSnake() {
    const head = { ...gameState.snake[0] };
    
    // 根据当前方向移动头部
    switch (gameState.direction) {
        case 'up':
            head.y -= config.gridSize;
            break;
        case 'down':
            head.y += config.gridSize;
            break;
        case 'left':
            head.x -= config.gridSize;
            break;
        case 'right':
            head.x += config.gridSize;
            break;
    }
    
    // 将新头部添加到蛇的前面
    gameState.snake.unshift(head);
}

// 检查碰撞
function checkCollisions() {
    const head = gameState.snake[0];
    
    // 检查边界碰撞
    if (
        head.x < 0 || 
        head.x >= elements.canvas.width || 
        head.y < 0 || 
        head.y >= elements.canvas.height
    ) {
        return true;
    }
    
    // 检查自身碰撞（从第四个段开始检查，避免与头部相邻的段误判）
    for (let i = 3; i < gameState.snake.length; i++) {
        if (head.x === gameState.snake[i].x && head.y === gameState.snake[i].y) {
            return true;
        }
    }
    
    return false;
}

// 检查是否吃到食物
function checkFoodCollision() {
    const head = gameState.snake[0];
    
    if (head.x === gameState.food.x && head.y === gameState.food.y) {
        // 增加分数
        gameState.score += 10;
        updateScoreDisplay();
        
        // 更新最高分
        if (gameState.score > gameState.highScore) {
            gameState.highScore = gameState.score;
            localStorage.setItem('snakeGameHighScore', gameState.highScore.toString());
            updateHighScoreDisplay();
        }
        
        // 生成新食物
        generateFood();
        
        // 增加游戏速度
        gameState.speed = Math.max(config.minSpeed, gameState.speed - config.speedIncrease);
        
        // 重新设置游戏循环计时器以应用新速度
        clearInterval(gameState.gameInterval);
        gameState.gameInterval = setInterval(gameLoop, gameState.speed);
    } else {
        // 如果没吃到食物，移除尾部
        gameState.snake.pop();
    }
}

// 绘制游戏
function drawGame() {
    // 清空画布
    elements.ctx.clearRect(0, 0, elements.canvas.width, elements.canvas.height);
    
    // 绘制网格背景（可选）
    drawGrid();
    
    // 绘制蛇
    drawSnake();
    
    // 绘制食物
    drawFood();
}

// 绘制空棋盘
function drawEmptyBoard() {
    elements.ctx.clearRect(0, 0, elements.canvas.width, elements.canvas.height);
    drawGrid();
}

// 绘制网格
function drawGrid() {
    elements.ctx.strokeStyle = '#e0e0e0';
    elements.ctx.lineWidth = 0.5;
    
    // 绘制垂直线
    for (let x = 0; x <= elements.canvas.width; x += config.gridSize) {
        elements.ctx.beginPath();
        elements.ctx.moveTo(x, 0);
        elements.ctx.lineTo(x, elements.canvas.height);
        elements.ctx.stroke();
    }
    
    // 绘制水平线
    for (let y = 0; y <= elements.canvas.height; y += config.gridSize) {
        elements.ctx.beginPath();
        elements.ctx.moveTo(0, y);
        elements.ctx.lineTo(elements.canvas.width, y);
        elements.ctx.stroke();
    }
}

// 绘制蛇
function drawSnake() {
    // 绘制蛇身
    for (let i = 1; i < gameState.snake.length; i++) {
        elements.ctx.fillStyle = `rgba(102, 126, 234, ${0.5 + (i / gameState.snake.length) * 0.5})`;
        elements.ctx.fillRect(
            gameState.snake[i].x, 
            gameState.snake[i].y, 
            config.gridSize, 
            config.gridSize
        );
        
        // 添加边框
        elements.ctx.strokeStyle = '#fff';
        elements.ctx.lineWidth = 1;
        elements.ctx.strokeRect(
            gameState.snake[i].x, 
            gameState.snake[i].y, 
            config.gridSize, 
            config.gridSize
        );
    }
    
    // 绘制蛇头（特殊样式）
    const head = gameState.snake[0];
    elements.ctx.fillStyle = '#667eea';
    elements.ctx.fillRect(head.x, head.y, config.gridSize, config.gridSize);
    
    // 蛇头边框
    elements.ctx.strokeStyle = '#fff';
    elements.ctx.lineWidth = 2;
    elements.ctx.strokeRect(head.x, head.y, config.gridSize, config.gridSize);
    
    // 绘制眼睛
    drawEyes(head);
}

// 绘制蛇的眼睛
function drawEyes(head) {
    const eyeSize = config.gridSize / 8;
    const eyeOffset = config.gridSize / 4;
    
    elements.ctx.fillStyle = '#fff';
    
    // 根据方向确定眼睛位置
    switch (gameState.direction) {
        case 'up':
            elements.ctx.beginPath();
            elements.ctx.arc(head.x + eyeOffset, head.y + eyeOffset, eyeSize, 0, Math.PI * 2);
            elements.ctx.arc(head.x + config.gridSize - eyeOffset, head.y + eyeOffset, eyeSize, 0, Math.PI * 2);
            elements.ctx.fill();
            break;
        case 'down':
            elements.ctx.beginPath();
            elements.ctx.arc(head.x + eyeOffset, head.y + config.gridSize - eyeOffset, eyeSize, 0, Math.PI * 2);
            elements.ctx.arc(head.x + config.gridSize - eyeOffset, head.y + config.gridSize - eyeOffset, eyeSize, 0, Math.PI * 2);
            elements.ctx.fill();
            break;
        case 'left':
            elements.ctx.beginPath();
            elements.ctx.arc(head.x + eyeOffset, head.y + eyeOffset, eyeSize, 0, Math.PI * 2);
            elements.ctx.arc(head.x + eyeOffset, head.y + config.gridSize - eyeOffset, eyeSize, 0, Math.PI * 2);
            elements.ctx.fill();
            break;
        case 'right':
            elements.ctx.beginPath();
            elements.ctx.arc(head.x + config.gridSize - eyeOffset, head.y + eyeOffset, eyeSize, 0, Math.PI * 2);
            elements.ctx.arc(head.x + config.gridSize - eyeOffset, head.y + config.gridSize - eyeOffset, eyeSize, 0, Math.PI * 2);
            elements.ctx.fill();
            break;
    }
}

// 绘制食物
function drawFood() {
    elements.ctx.fillStyle = '#f44336';
    
    // 绘制圆形食物
    elements.ctx.beginPath();
    elements.ctx.arc(
        gameState.food.x + config.gridSize / 2, 
        gameState.food.y + config.gridSize / 2, 
        config.gridSize / 2, 
        0, 
        Math.PI * 2
    );
    elements.ctx.fill();
    
    // 添加食物的光泽效果
    elements.ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    elements.ctx.beginPath();
    elements.ctx.arc(
        gameState.food.x + config.gridSize / 3, 
        gameState.food.y + config.gridSize / 3, 
        config.gridSize / 6, 
        0, 
        Math.PI * 2
    );
    elements.ctx.fill();
}

// 处理键盘按键
function handleKeyPress(e) {
    // 阻止按键导致页面滚动
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D'].includes(e.key)) {
        e.preventDefault();
    }
    
    // 方向控制
    switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
            // 防止直接反向移动（向上时不能直接向下）
            if (gameState.direction !== 'down') {
                gameState.nextDirection = 'up';
            }
            break;
        case 'ArrowDown':
        case 's':
        case 'S':
            if (gameState.direction !== 'up') {
                gameState.nextDirection = 'down';
            }
            break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
            if (gameState.direction !== 'right') {
                gameState.nextDirection = 'left';
            }
            break;
        case 'ArrowRight':
        case 'd':
        case 'D':
            if (gameState.direction !== 'left') {
                gameState.nextDirection = 'right';
            }
            break;
        case ' ': // 空格键暂停/继续
            if (gameState.isRunning) {
                togglePause();
            }
            break;
    }
}

// 暂停/继续游戏
function togglePause() {
    if (!gameState.isRunning) return;
    
    gameState.isPaused = !gameState.isPaused;
    updateButtonStates();
    
    if (!gameState.isPaused) {
        // 如果继续游戏，绘制当前状态
        drawGame();
    } else {
        // 如果暂停，显示暂停信息
        drawPauseMessage();
    }
}

// 绘制暂停信息
function drawPauseMessage() {
    // 半透明黑色背景
    elements.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    elements.ctx.fillRect(0, 0, elements.canvas.width, elements.canvas.height);
    
    // 绘制暂停文本
    elements.ctx.fillStyle = '#fff';
    elements.ctx.font = 'bold 24px Arial';
    elements.ctx.textAlign = 'center';
    elements.ctx.fillText('游戏暂停', elements.canvas.width / 2, elements.canvas.height / 2);
    elements.ctx.font = '16px Arial';
    elements.ctx.fillText('按空格键继续', elements.canvas.width / 2, elements.canvas.height / 2 + 30);
}

// 重置游戏
function resetGame() {
    // 清除游戏循环
    clearInterval(gameState.gameInterval);
    
    // 重置游戏状态
    gameState.isRunning = false;
    gameState.isPaused = false;
    
    // 更新UI状态
    updateButtonStates();
    
    // 绘制空棋盘
    drawEmptyBoard();
}

// 结束游戏
function endGame() {
    // 清除游戏循环
    clearInterval(gameState.gameInterval);
    
    // 更新游戏状态
    gameState.isRunning = false;
    
    // 更新UI状态
    updateButtonStates();
    
    // 显示游戏结束信息
    drawGameOverMessage();
}

// 绘制游戏结束信息
function drawGameOverMessage() {
    // 半透明黑色背景
    elements.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    elements.ctx.fillRect(0, 0, elements.canvas.width, elements.canvas.height);
    
    // 绘制游戏结束文本
    elements.ctx.fillStyle = '#f44336';
    elements.ctx.font = 'bold 32px Arial';
    elements.ctx.textAlign = 'center';
    elements.ctx.fillText('游戏结束', elements.canvas.width / 2, elements.canvas.height / 2 - 30);
    
    // 绘制最终得分
    elements.ctx.fillStyle = '#fff';
    elements.ctx.font = '24px Arial';
    elements.ctx.fillText(`最终得分: ${gameState.score}`, elements.canvas.width / 2, elements.canvas.height / 2 + 20);
    
    // 如果创造了新纪录
    if (gameState.score === gameState.highScore) {
        elements.ctx.fillStyle = '#ffeb3b';
        elements.ctx.font = 'italic 18px Arial';
        elements.ctx.fillText('新纪录！', elements.canvas.width / 2, elements.canvas.height / 2 + 50);
    }
}

// 更新分数显示
function updateScoreDisplay() {
    elements.scoreElement.textContent = gameState.score;
}

// 更新最高分显示
function updateHighScoreDisplay() {
    elements.highScoreElement.textContent = gameState.highScore;
}

// 更新按钮状态
function updateButtonStates() {
    elements.startBtn.disabled = gameState.isRunning;
    elements.pauseBtn.disabled = !gameState.isRunning;
    elements.resetBtn.disabled = !gameState.isRunning;
}

// 当页面加载完成时初始化游戏
window.addEventListener('load', initGame);