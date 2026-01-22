// colors
const COLORS = {
    0: '#000000',
    1: '#00FFFF',
    2: '#FFFF00',
    3: '#800080',
    4: '#00FF00',
    5: '#FF0000',
    6: '#0000FF',
    7: '#FFA500'
};
function drawHoldPiece() {
    const holdContainer = document.getElementById('hold-piece');
    holdContainer.innerHTML = '';

    if (!holdPiece) return;

    const holdCanvas = document.createElement('canvas');
    holdCanvas.width = 120;
    holdCanvas.height = 120;
    const holdCtx = holdCanvas.getContext('2d');

    holdCtx.fillStyle = '#111';
    holdCtx.fillRect(0, 0, holdCanvas.width, holdCanvas.height);

    const shape = SHAPES[holdPiece][0];
    const color = SHAPE_COLORS[holdPiece];

    let minR = 4, maxR = 0, minC = 4, maxC = 0;
    shape.forEach(([r, c]) => {
        minR = Math.min(minR, r);
        maxR = Math.max(maxR, r);
        minC = Math.min(minC, c);
        maxC = Math.max(maxC, c);
    });

    const pieceWidth = (maxC - minC + 1) * BLOCK_SIZE;
    const pieceHeight = (maxR - minR + 1) * BLOCK_SIZE;
    const offsetX = (holdCanvas.width - pieceWidth) / 2;
    const offsetY = (holdCanvas.height - pieceHeight) / 2;

    shape.forEach(([r, c]) => {
        const x = offsetX + (c - minC) * BLOCK_SIZE;
        const y = offsetY + (r - minR) * BLOCK_SIZE;

        holdCtx.fillStyle = COLORS[color];
        holdCtx.fillRect(x, y, BLOCK_SIZE, BLOCK_SIZE);
        holdCtx.strokeStyle = 'rgba(0,0,0,0.5)';
        holdCtx.strokeRect(x, y, BLOCK_SIZE, BLOCK_SIZE);
    });

    holdContainer.appendChild(holdCanvas);
}

// next piece
function drawNextPiece() {
    const nextContainer = document.getElementById('next-piece');
    nextContainer.innerHTML = '';
    
    if (!nextPiece) return;
    
    const nextCanvas = document.createElement('canvas');
    nextCanvas.width = 120;
    nextCanvas.height = 120;
    const nextCtx = nextCanvas.getContext('2d');
    
    nextCtx.fillStyle = '#111';
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
    
    const shape = SHAPES[nextPiece][0];
    const color = SHAPE_COLORS[nextPiece];
    
    let minR = 4, maxR = 0, minC = 4, maxC = 0;
    shape.forEach(([r, c]) => {
        minR = Math.min(minR, r);
        maxR = Math.max(maxR, r);
        minC = Math.min(minC, c);
        maxC = Math.max(maxC, c);
    });
    
    const pieceWidth = (maxC - minC + 1) * BLOCK_SIZE;
    const pieceHeight = (maxR - minR + 1) * BLOCK_SIZE;
    const offsetX = (nextCanvas.width - pieceWidth) / 2;
    const offsetY = (nextCanvas.height - pieceHeight) / 2;
    
    shape.forEach(([r, c]) => {
        const x = offsetX + (c - minC) * BLOCK_SIZE;
        const y = offsetY + (r - minR) * BLOCK_SIZE;
        
        nextCtx.fillStyle = COLORS[color];
        nextCtx.fillRect(x, y, BLOCK_SIZE, BLOCK_SIZE);
        nextCtx.strokeStyle = 'rgba(0,0,0,0.5)';
        nextCtx.strokeRect(x, y, BLOCK_SIZE, BLOCK_SIZE);
    });
    
    nextContainer.appendChild(nextCanvas);
}

// DRAWING
function drawBlock(x, y, colorIdx, isGhost = false) {
    ctx.fillStyle = COLORS[colorIdx];
    if (isGhost) ctx.globalAlpha = 0.2;
    ctx.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
    ctx.strokeStyle = isGhost ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.5)';
    ctx.strokeRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
    ctx.globalAlpha = 1;
}

function draw() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    for (let r = ROWS - VISIBLE_ROWS; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            if (board[r][c] !== 0) drawBlock(c, r - (ROWS - VISIBLE_ROWS), board[r][c]);
        }
    }
    
    let ghostR = currentPiece.row;
    while (isValidPosition(ghostR + 1)) ghostR++;
    
    SHAPES[currentPiece.shape][currentPiece.rotation].forEach(([rO, cO]) => {
        const r = ghostR + rO;
        if (r >= ROWS - VISIBLE_ROWS) drawBlock(currentPiece.col + cO, r - (ROWS - VISIBLE_ROWS), currentPiece.color, true);
    });
    
    SHAPES[currentPiece.shape][currentPiece.rotation].forEach(([rO, cO]) => {
        const r = currentPiece.row + rO;
        if (r >= ROWS - VISIBLE_ROWS) drawBlock(currentPiece.col + cO, r - (ROWS - VISIBLE_ROWS), currentPiece.color);
    });
}