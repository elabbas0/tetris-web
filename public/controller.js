const canvas = document.getElementById('tetris');
const ctx = canvas.getContext('2d');

// DOM elements
const scoreElement = document.getElementById('score');
const levelElement = document.getElementById('level');
const linesElement = document.getElementById('lines');

// audio
const AudioManager = {
    muted: false,
    sounds: {
        music: new Audio('./assets/korobeiniki.mp3'),
        wall: new Audio('./assets/border.mp3'),
        gameOver: new Audio('./assets/gameover.mp3'),
        move: new Audio('./assets/move.mp3'),
        explosion: new Audio('./assets/explosion.mp3'),
        land: new Audio('./assets/land.mp3'),
        levelup: new Audio('./assets/levelup.mp3'),
        rotate: new Audio('./assets/rotate.mp3')
    },
    init() {
        this.sounds.music.loop = true;
        this.sounds.music.volume = 0.4;
        this.sounds.explosion.volume = 0.5;
        this.sounds.move.volume = 0.3;
        this.sounds.rotate.volume = 0.3;
    },
    play(name) {
        if (this.muted || !this.sounds[name]) return;
        const sound = this.sounds[name];
        sound.currentTime = 0;
        sound.play().catch(() => { });
    },
    playMusic() {
        if (!this.muted) {
            this.sounds.music.play().catch(() => { });
        }
    },
    stopMusic() {
        this.sounds.music.pause();
        this.sounds.music.currentTime = 0;
    }
};

AudioManager.init();

// define const
const COLS = 10;
const ROWS = 40;
const VISIBLE_ROWS = 20;
const BLOCK_SIZE = 30;
let nextPiece = null;
let holdPiece = null;
let holdUsedThisTurn = false;

const SHAPES = {
    I: [[[0, 0], [0, 1], [0, 2], [0, 3]], [[0, 2], [1, 2], [2, 2], [3, 2]], [[2, 0], [2, 1], [2, 2], [2, 3]], [[0, 1], [1, 1], [2, 1], [3, 1]]],
    O: [[[0, 1], [0, 2], [1, 1], [1, 2]], [[0, 1], [0, 2], [1, 1], [1, 2]], [[0, 1], [0, 2], [1, 1], [1, 2]], [[0, 1], [0, 2], [1, 1], [1, 2]]],
    T: [[[0, 1], [1, 0], [1, 1], [1, 2]], [[0, 1], [1, 1], [1, 2], [2, 1]], [[1, 0], [1, 1], [1, 2], [2, 1]], [[0, 1], [1, 0], [1, 1], [2, 1]]],
    S: [[[0, 1], [0, 2], [1, 0], [1, 1]], [[0, 1], [1, 1], [1, 2], [2, 2]], [[1, 1], [1, 2], [2, 0], [2, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]]],
    Z: [[[0, 0], [0, 1], [1, 1], [1, 2]], [[0, 2], [1, 1], [1, 2], [2, 1]], [[1, 0], [1, 1], [2, 1], [2, 2]], [[0, 1], [1, 0], [1, 1], [2, 0]]],
    J: [[[0, 0], [1, 0], [1, 1], [1, 2]], [[0, 1], [0, 2], [1, 1], [2, 1]], [[1, 0], [1, 1], [1, 2], [2, 2]], [[0, 1], [1, 1], [2, 0], [2, 1]]],
    L: [[[0, 2], [1, 0], [1, 1], [1, 2]], [[0, 1], [1, 1], [2, 1], [2, 2]], [[1, 0], [1, 1], [1, 2], [2, 0]], [[0, 0], [0, 1], [1, 1], [2, 1]]]
};

const SHAPE_COLORS = {
    I: 1, O: 2, T: 3, S: 4, Z: 5, J: 6, L: 7
};

canvas.width = COLS * BLOCK_SIZE;
canvas.height = VISIBLE_ROWS * BLOCK_SIZE;

let board = Array(ROWS).fill(null).map(() => Array(COLS).fill(0));
let bag = [];
let gameRunning = false;
let score = 0;
let level = 1;
let totalLinesCleared = 0;
let goalProgress = 0;
let dropCounter = 0;
let dropInterval = 1000;
let lastTime = 0;

let currentPiece = {
    shape: null,
    rotation: 0,
    row: 0,
    col: 0,
    color: 0,
    lastActionRotation: false
};

// logic
function renderUI() {
    scoreElement.textContent = score;
    levelElement.textContent = level;
    linesElement.textContent = totalLinesCleared;
}

function spawnPiece() {
    if (bag.length === 0) {
        const pieces = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
        for (let i = pieces.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [pieces[i], pieces[j]] = [pieces[j], pieces[i]];
        }
        bag = pieces;
    }

    if (!nextPiece) {
        nextPiece = bag.pop();
    }

    const shapeName = nextPiece;
    nextPiece = bag.pop();
    drawNextPiece();

    currentPiece.shape = shapeName;
    currentPiece.rotation = 0;
    currentPiece.color = SHAPE_COLORS[shapeName];
    currentPiece.col = 3;
    currentPiece.row = 19;
    currentPiece.lastActionRotation = false;

    if (!isValidPosition()) {
        gameOver();
        return;
    }

    if (isValidPosition(currentPiece.row + 1)) currentPiece.row++;
}

function isValidPosition(testRow = currentPiece.row, testCol = currentPiece.col, testRotation = currentPiece.rotation) {
    const shape = SHAPES[currentPiece.shape][testRotation];
    for (let [rOff, cOff] of shape) {
        const nr = testRow + rOff;
        const nc = testCol + cOff;
        if (nc < 0 || nc >= COLS || nr >= ROWS) return false;
        if (nr >= 0 && board[nr][nc] !== 0) return false;
    }
    return true;
}

function checkTSpin() {
    if (currentPiece.shape !== 'T' || !currentPiece.lastActionRotation) return false;

    const centerR = currentPiece.row + 1;
    const centerC = currentPiece.col + 1;
    let cornersOccupied = 0;
    const corners = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

    for (let [rOff, cOff] of corners) {
        const nr = centerR + rOff;
        const nc = centerC + cOff;
        if (nc < 0 || nc >= COLS || nr >= ROWS || (nr >= 0 && board[nr][nc] !== 0)) {
            cornersOccupied++;
        }
    }

    return cornersOccupied >= 3;
}
function holdCurrentPiece() {
    if (holdUsedThisTurn) return;

    AudioManager.play('rotate');

    const temp = holdPiece;
    holdPiece = currentPiece.shape;
    holdUsedThisTurn = true;

    if (temp) {
        currentPiece.shape = temp;
        currentPiece.rotation = 0;
        currentPiece.color = SHAPE_COLORS[temp];
        currentPiece.col = 3;
        currentPiece.row = 19;

        if (!isValidPosition()) {
            gameOver();
            return;
        }

        if (isValidPosition(currentPiece.row + 1)) {
            currentPiece.row++;
        }
    } else {
        spawnPiece();
    }

    drawHoldPiece();
}

function clearLines() {
    let linesFound = 0;
    const isTSpin = checkTSpin();

    for (let r = ROWS - 1; r >= 0; r--) {
        if (board[r].every(cell => cell !== 0)) {
            board.splice(r, 1);
            board.unshift(Array(COLS).fill(0));
            linesFound++;
            r++;
        }
    }

    if (linesFound > 0 || isTSpin) {
        totalLinesCleared += linesFound;
        calculateScore(linesFound, isTSpin);
        AudioManager.play('explosion');
    }
}

function calculateScore(lines, isTSpin) {
    let baseScore = 0;
    let goalPoints = 0;

    if (isTSpin) {
        if (lines === 0) baseScore = 400;
        else if (lines === 1) {
            baseScore = 800;
            goalPoints = 2;
        } else if (lines === 2) {
            baseScore = 1200;
            goalPoints = 4;
        } else if (lines === 3) {
            baseScore = 1600;
            goalPoints = 6;
        }
    } else {
        const lineScores = [0, 100, 300, 500, 800];
        const goalValues = [0, 1, 3, 5, 8];
        baseScore = lineScores[lines];
        goalPoints = goalValues[lines];
    }

    score += baseScore * level;
    goalProgress += goalPoints;

    if (goalProgress >= level * 5) {
        level++;
        AudioManager.play('levelup');
        goalProgress = 0;
        dropInterval = Math.max(100, 1000 - (level - 1) * 80);
    }

    renderUI();
}

function lockPiece() {
    const shape = SHAPES[currentPiece.shape][currentPiece.rotation];
    let fullyHidden = true;

    for (let [rOff, cOff] of shape) {
        const r = currentPiece.row + rOff;
        const c = currentPiece.col + cOff;
        if (r >= 0) {
            board[r][c] = currentPiece.color;
            if (r >= ROWS - VISIBLE_ROWS) fullyHidden = false;
        }
    }

    if (fullyHidden) return gameOver();

    clearLines();
    AudioManager.play('land');
    holdUsedThisTurn = false;
    spawnPiece();
}

// input handling
document.addEventListener('keydown', (e) => {
    if (!gameRunning) return;

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
    }

    switch (e.key) {
        case 'ArrowLeft':
            currentPiece.col--;
            if (!isValidPosition()) {
                currentPiece.col++;
                AudioManager.play('wall');
            } else {
                currentPiece.lastActionRotation = false;
                AudioManager.play('move');
            }
            break;
        case 'ArrowRight':
            currentPiece.col++;
            if (!isValidPosition()) {
                currentPiece.col--;
                AudioManager.play('wall');
            } else {
                currentPiece.lastActionRotation = false;
                AudioManager.play('move');
            }
            break;
        case 'ArrowDown':
            if (isValidPosition(currentPiece.row + 1)) {
                currentPiece.row++;
                score += 1;
                currentPiece.lastActionRotation = false;
                renderUI();
            }
            break;
        case 'ArrowUp':
        case 'x':
            const oldR = currentPiece.rotation;
            currentPiece.rotation = (currentPiece.rotation + 1) % 4;
            if (!isValidPosition()) currentPiece.rotation = oldR;
            else {
                currentPiece.lastActionRotation = true;
                AudioManager.play('rotate');
            }
            break;
        case 'z':
            const oldR2 = currentPiece.rotation;
            currentPiece.rotation = (currentPiece.rotation + 3) % 4;
            if (!isValidPosition()) currentPiece.rotation = oldR2;
            else {
                currentPiece.lastActionRotation = true;
                AudioManager.play('rotate');
            }
            break;
        case ' ':
            let dist = 0;
            while (isValidPosition(currentPiece.row + 1)) {
                currentPiece.row++;
                dist++;
            }
            score += dist * 2;
            renderUI();
            lockPiece();
            break;
        case 'c':
        case 'Shift':
            holdCurrentPiece();
            break;

    }

    draw();
});

// loop
function gameLoop(time = 0) {
    const dt = time - lastTime;
    lastTime = time;
    dropCounter += dt;

    if (dropCounter > dropInterval) {
        moveDown();
        dropCounter = 0;
    }

    draw();
    if (gameRunning) requestAnimationFrame(gameLoop);
}

function moveDown() {
    currentPiece.row++;
    if (!isValidPosition()) {
        currentPiece.row--;
        lockPiece();
    } else {
        currentPiece.lastActionRotation = false;
    }
}

function gameOver() {
    gameRunning = false;
    AudioManager.stopMusic();
    AudioManager.play('gameOver');
}

function startGame() {
    gameRunning = true;
    renderUI();
    spawnPiece();
    AudioManager.playMusic();
    gameLoop();
}

function handleStartClick() {
    document.getElementById('start-btn').style.display = 'none';
    startGame();
}