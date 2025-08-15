// Game Cờ Tướng - Chiến Đấu
class XiangqiGame {
    constructor() {
        this.board = Array(9).fill().map(() => Array(8).fill(null));
        this.playerXe = null;
        this.enemyPieces = [];
        this.gameMode = 'setup'; // 'setup' hoặc 'play'
        this.currentTurn = 'player'; // 'player' hoặc 'enemy'
        this.turnCount = 0;
        this.score = 0;
        this.selectedPiece = null;
        this.gameStarted = false;
        this.aiProvider = 'local'; // Chỉ sử dụng local AI
        this.enemyTurnMode = 'move'; // 'add' hoặc 'move' - mặc định là move
        this.enemyActionsThisTurn = 0; // Đếm số actions trong lượt địch
        
        // Fire Mode - special ability after capturing enemy general
        this.fireMode = false; // Flag để activate fire mode cho lượt sau
        this.fireModeActive = false; // Fire mode đang active trong lượt hiện tại
        
        this.pieceValues = {
            'xe': 60,
            'xe-dich': 36,
            'phao': 45,
            'tuong': 35,
            'tuong-dich': 100,
            'si': 25,
            'ma': 25,
            'tot': 15
        };
        
        this.initBoard();
        this.bindEvents();
        this.updateUI();
    }

    initBoard() {
        const board = document.getElementById('chessBoard');
        board.innerHTML = '';
        
        // Tạo các điểm giao nhau
        for (let row = 0; row < 9; row++) {
            for (let col = 0; col < 8; col++) {
                const intersection = document.createElement('div');
                intersection.className = 'intersection';
                intersection.dataset.row = row;
                intersection.dataset.col = col;
                intersection.style.left = `${col * 12.5}%`;
                intersection.style.top = `${row * 11.11}%`;
                
                // Thêm event listener
                intersection.addEventListener('click', (e) => this.handleIntersectionClick(e));
                intersection.addEventListener('mouseenter', (e) => this.handleIntersectionHover(e));
                intersection.addEventListener('mouseleave', (e) => this.handleIntersectionLeave(e));
                
                board.appendChild(intersection);
            }
        }
    }

    bindEvents() {
        // Game mode change
        document.getElementById('gameMode').addEventListener('change', (e) => {
            this.gameMode = e.target.value;
            this.updateUI();
        });

        // Start game
        document.getElementById('startGame').addEventListener('click', () => {
            this.startGame();
        });

        // Reset board
        document.getElementById('resetBoard').addEventListener('click', () => {
            this.resetBoard();
        });

        // Clear board
        document.getElementById('clearBoard').addEventListener('click', () => {
            this.clearBoard();
        });

        // Enhanced AI hint
        document.getElementById('aiHint').addEventListener('click', () => {
            this.getAIHint();
        });

        // Original AI hint (for comparison)
        document.getElementById('originalAIHint').addEventListener('click', () => {
            this.getOriginalAIHint();
        });

        // Continue game
        document.getElementById('continueGame').addEventListener('click', () => {
            this.continueGame();
        });

        // Cancel selection
        document.getElementById('cancelSelection').addEventListener('click', () => {
            this.cancelSelection();
        });

        // AI config
        document.getElementById('configAI').addEventListener('click', () => {
            this.showAIConfig();
        });

        // Save AI config
        document.getElementById('saveAIConfig').addEventListener('click', () => {
            this.saveAIConfig();
        });

        // Enemy mode toggle listeners
        document.querySelectorAll('input[name="enemyMode"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                this.enemyTurnMode = e.target.value;
                this.showMessage(`Chế độ địch: ${e.target.value === 'add' ? 'Thêm quân' : 'Di chuyển quân'}`, 'info');
                this.updateUI();
            });
        });
    }

    handleIntersectionClick(e) {
        const row = parseInt(e.target.dataset.row);
        const col = parseInt(e.target.dataset.col);
        
        if (this.gameMode === 'setup') {
            this.handleSetupClick(row, col);
        } else if (this.gameMode === 'play') {
            this.handlePlayClick(row, col);
        }
        
        this.updateUI();
    }

    handleSetupClick(row, col) {
        const selectedPieceType = document.querySelector('input[name="enemyPiece"]:checked').value;
        
        if (selectedPieceType === 'xe') {
            // Đặt xe của player
            if (this.playerXe) {
                this.removePiece(this.playerXe.row, this.playerXe.col);
            }
            this.playerXe = { row, col, type: 'xe', isEnemy: false };
            this.placePiece(row, col, 'xe', false);
        } else {
            // Đặt quân địch
            this.placePiece(row, col, selectedPieceType, true);
            this.enemyPieces.push({ row, col, type: selectedPieceType, isEnemy: true });
        }
    }

    handlePlayClick(row, col) {
        if (!this.gameStarted) return;
        
        if (this.currentTurn === 'player') {
            this.handlePlayerMove(row, col);
        } else if (this.currentTurn === 'enemy') {
            this.handleEnemyMove(row, col);
        }
    }

    handlePlayerMove(row, col) {
        if (!this.playerXe) return;
        
        const validMoves = this.getValidMoves(this.playerXe);
        const isValidMove = validMoves.some(move => move.row === row && move.col === col);
        
        if (isValidMove) {
            // CRITICAL: Check target piece BEFORE moving!
            const targetPiece = this.board[row][col];
            console.log('🔍 Target piece at destination BEFORE move:', targetPiece);
            
            // Thực hiện move
            this.removePiece(this.playerXe.row, this.playerXe.col);
            this.playerXe.row = row;
            this.playerXe.col = col;
            this.placePiece(row, col, 'xe', false);
            
            if (targetPiece && targetPiece.isEnemy) {
                console.log('🎯 Capturing enemy piece:', targetPiece.type);
                this.score += this.pieceValues[targetPiece.type] || 10;
                
                // FIRE MODE: Special ability when capturing enemy general
                if (targetPiece.type === 'tuong-dich') {
                    this.fireMode = true;
                    console.log('🔥🔥🔥 ENEMY GENERAL CAPTURED! Fire Mode will activate on NEXT move! 🔥🔥🔥');
                    console.log('🔥 fireMode flag set to:', this.fireMode);
                    this.showFireModeMessage();
                    
                    // Immediate visual feedback
                    alert('🔥 FIRE MODE ACTIVATED! Your next move will trigger FIRE BLAST!');
                }
                
                this.removeEnemyPiece(row, col);
            } else {
                console.log('🔍 No enemy piece to capture at destination');
            }
            
            // Check if this is the fire blast move (after capturing general last turn)
            console.log('🔍 Fire Mode Check:', {
                fireMode: this.fireMode,
                targetPieceType: targetPiece?.type || 'none',
                isNotCapturingGeneral: !targetPiece || targetPiece.type !== 'tuong-dich',
                condition: this.fireMode && (!targetPiece || targetPiece.type !== 'tuong-dich')
            });
            
            // Trigger fire blast if fire mode is active and we're NOT capturing another general
            if (this.fireMode && (!targetPiece || targetPiece.type !== 'tuong-dich')) {
                console.log('🔥🔥🔥 FIRE MODE TRIGGERED! Executing Fire Blast! 🔥🔥🔥');
                alert('💥 FIRE BLAST ACTIVATED!');
                
                // Execute fire blast after the move is complete
                setTimeout(() => {
                    this.executeFireBlast();
                    this.fireMode = false;
                }, 100);
            } else if (this.fireMode) {
                console.log('🔥 Fire Mode active but capturing another general - delaying fire blast');
            }
            
            this.turnCount++;
            this.currentTurn = 'enemy';
            this.checkGameOver();
            this.updateUI();
            

        }
    }

    handleEnemyMove(row, col) {
        if (this.enemyTurnMode === 'move') {
            // Di chuyển quân địch
            this.handleEnemyPieceMove(row, col);
        } else if (this.enemyTurnMode === 'add') {
            // Thêm quân địch mới
            const selectedPieceType = document.querySelector('input[name="enemyPiece"]:checked').value;
            this.handleAddEnemyPiece(row, col, selectedPieceType);
        }
    }

    handleEnemyPieceMove(row, col) {
        // Kiểm tra xem có quân địch nào được chọn không
        if (!this.selectedPiece) {
            // Chọn quân địch để di chuyển
            const enemyPiece = this.enemyPieces.find(piece => piece.row === row && piece.col === col);
            if (enemyPiece) {
                this.selectedPiece = enemyPiece;
                // Highlight quân được chọn
                const intersection = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
                if (intersection) {
                    intersection.classList.add('selected');
                }
                this.showMessage(`Đã chọn quân ${enemyPiece.type} để di chuyển`, 'info');
            } else {
                this.showMessage('Chọn quân địch để di chuyển', 'warning');
            }
        } else {
            // Di chuyển quân đã chọn
            const validMoves = this.getEnemyValidMoves(this.selectedPiece);
            const isValidMove = validMoves.some(move => move.row === row && move.col === col);
            
            if (isValidMove) {
                // Xóa highlight cũ
                const oldIntersection = document.querySelector(`[data-row="${this.selectedPiece.row}"][data-col="${this.selectedPiece.col}"]`);
                if (oldIntersection) {
                    oldIntersection.classList.remove('selected');
                }
                
                // Thực hiện di chuyển
                this.removePiece(this.selectedPiece.row, this.selectedPiece.col);
                this.selectedPiece.row = row;
                this.selectedPiece.col = col;
                this.placePiece(row, col, this.selectedPiece.type, true);
                
                this.selectedPiece = null;
                this.enemyActionsThisTurn++;
                this.showMessage(`Đã di chuyển quân địch (${this.enemyActionsThisTurn} actions)`, 'success');
                
                // Không tự động kết thúc lượt - cho phép multiple actions
                this.updateUI();
            } else {
                this.showMessage('Nước đi không hợp lệ', 'warning');
            }
        }
    }

    handleAddEnemyPiece(row, col, pieceType) {
        // Kiểm tra xem ô có trống không
        if (this.board[row][col]) {
            this.showMessage('Ô này đã có quân!', 'warning');
            return;
        }
        
        // Thêm quân địch mới
        this.placePiece(row, col, pieceType, true);
        this.enemyPieces.push({ row, col, type: pieceType, isEnemy: true });
        
        this.enemyActionsThisTurn++;
        this.showMessage(`Đã thêm quân ${pieceType} (${this.enemyActionsThisTurn} actions)`, 'success');
        
        // Không tự động kết thúc lượt - cho phép multiple actions
        this.updateUI();
    }

    getValidMoves(piece) {
        if (!piece) return [];
        
        const moves = [];
        const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        
        for (let [dr, dc] of directions) {
            let newRow = piece.row + dr;
            let newCol = piece.col + dc;
            
            while (this.isValidPosition(newRow, newCol)) {
                const targetPiece = this.board[newRow][newCol];
                if (!targetPiece || targetPiece.isEnemy) {
                    moves.push({ row: newRow, col: newCol });
                }
                if (targetPiece) break; // Dừng khi gặp quân cờ
                newRow += dr;
                newCol += dc;
            }
        }
        
        return moves;
    }

    getEnemyValidMoves(piece) {
        if (!piece) return [];
        
        const moves = [];
        const diagonalDirections = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
        
        switch (piece.type) {
            case 'tot':
                // Pawn: 1 step horizontal/vertical
                const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
                for (let [dr, dc] of directions) {
                    const newRow = piece.row + dr;
                    const newCol = piece.col + dc;
                    if (this.isValidPosition(newRow, newCol)) {
                        moves.push({ row: newRow, col: newCol });
                    }
                }
                break;
                
            case 'ma':
                // Horse: L-shaped movement  
                const horseMoves = [
                    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
                    [1, -2], [1, 2], [2, -1], [2, 1]
                ];
                for (let [dr, dc] of horseMoves) {
                    const newRow = piece.row + dr;
                    const newCol = piece.col + dc;
                    if (this.isValidPosition(newRow, newCol)) {
                        // Check if horse leg is blocked (chân mã)
                        let midRow, midCol;
                        
                        if (Math.abs(dr) === 2) {
                            // Di chuyển 2 hàng, 1 cột -> check chân theo hàng
                            midRow = piece.row + Math.sign(dr);
                            midCol = piece.col;
                        } else {
                            // Di chuyển 1 hàng, 2 cột -> check chân theo cột  
                            midRow = piece.row;
                            midCol = piece.col + Math.sign(dc);
                        }
                        
                        if (!this.board[midRow][midCol]) {
                            moves.push({ row: newRow, col: newCol });
                        }
                    }
                }
                break;
                
            case 'xe-dich':
            case 'xe':
                // Rook: unlimited horizontal/vertical
                for (let [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
                    let newRow = piece.row + dr;
                    let newCol = piece.col + dc;
                    while (this.isValidPosition(newRow, newCol)) {
                        moves.push({ row: newRow, col: newCol });
                        if (this.board[newRow][newCol]) break;
                        newRow += dr;
                        newCol += dc;
                    }
                }
                break;
                
            case 'tuong-dich':
                // General: 1 step in any direction
                for (let [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]]) {
                    const newRow = piece.row + dr;
                    const newCol = piece.col + dc;
                    if (this.isValidPosition(newRow, newCol)) {
                        moves.push({ row: newRow, col: newCol });
                    }
                }
                break;
                
            case 'si':
                // Advisor: 1 step diagonal
                for (let [dr, dc] of diagonalDirections) {
                    const newRow = piece.row + dr;
                    const newCol = piece.col + dc;
                    if (this.isValidPosition(newRow, newCol)) {
                        moves.push({ row: newRow, col: newCol });
                    }
                }
                break;
                
            case 'tuong':
                // Elephant: 2 steps diagonal, can't jump over pieces
                for (let [dr, dc] of diagonalDirections) {
                    const newRow = piece.row + dr * 2;
                    const newCol = piece.col + dc * 2;
                    const midRow = piece.row + dr;
                    const midCol = piece.col + dc;
                    if (this.isValidPosition(newRow, newCol) && 
                        this.isValidPosition(midRow, midCol) && 
                        !this.board[midRow][midCol]) {
                        moves.push({ row: newRow, col: newCol });
                    }
                }
                break;
                
            case 'phao':
                // Cannon: unlimited horizontal/vertical, must jump over one piece to capture
                for (let [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
                    let newRow = piece.row + dr;
                    let newCol = piece.col + dc;
                    let jumpedOver = false;
                    
                    while (this.isValidPosition(newRow, newCol)) {
                        const targetPiece = this.board[newRow][newCol];
                        if (!targetPiece) {
                            if (!jumpedOver) {
                                moves.push({ row: newRow, col: newCol });
                            }
                        } else if (!jumpedOver) {
                            jumpedOver = true;
                        } else {
                            // Phao dich co the an XE cua player (isEnemy: false)
                            // va cung co the an quan dich khac
                            moves.push({ row: newRow, col: newCol });
                            break;
                        }
                        newRow += dr;
                        newCol += dc;
                    }
                }
                break;
        }
        
        return moves;
    }

    isValidPosition(row, col) {
        return row >= 0 && row < 9 && col >= 0 && col < 8;
    }

    placePiece(row, col, type, isEnemy) {
        this.board[row][col] = { type, isEnemy };
        
        const intersection = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
        if (intersection) {
            intersection.className = `intersection piece ${type} ${isEnemy ? 'enemy' : 'player'}`;
            intersection.textContent = this.getPieceSymbol(type);
        }
    }

    removePiece(row, col) {
        this.board[row][col] = null;
        
        const intersection = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
        if (intersection) {
            intersection.className = 'intersection';
            intersection.textContent = '';
        }
    }

    removeEnemyPiece(row, col) {
        const index = this.enemyPieces.findIndex(piece => piece.row === row && piece.col === col);
        if (index !== -1) {
            this.enemyPieces.splice(index, 1);
        }
    }

    getPieceSymbol(type) {
        const symbols = {
            'xe': '車',
            'xe-dich': '車',
            'phao': '砲',
            'tuong': '象',
            'tuong-dich': '將',
            'si': '士',
            'ma': '馬',
            'tot': '卒'
        };
        return symbols[type] || '?';
    }

    startGame() {
        if (!this.playerXe) {
            alert('Vui lòng đặt quân xe của bạn trước!');
            return;
        }
        
        this.gameMode = 'play';
        this.gameStarted = true;
        this.currentTurn = 'player';
        this.turnCount = 0;
        this.score = 0;
        this.enemyActionsThisTurn = 0;
        
        // Đặt lại enemyTurnMode theo radio button hiện tại
        const selectedMode = document.querySelector('input[name="enemyMode"]:checked');
        if (selectedMode) {
            this.enemyTurnMode = selectedMode.value;
        }
        
        document.getElementById('gameMode').value = 'play';
        this.updateUI();
        
        console.log('🎮 Game đã bắt đầu!');
    }
    


    resetBoard() {
        this.board = Array(9).fill().map(() => Array(8).fill(null));
        this.playerXe = null;
        this.enemyPieces = [];
        this.gameMode = 'setup';
        this.gameStarted = false;
        this.turnCount = 0;
        this.score = 0;
        this.selectedPiece = null;
        this.enemyActionsThisTurn = 0;
        // Reset về 'move' khi reset board hoàn toàn
        this.enemyTurnMode = 'move';
        
        // Reset radio button về mặc định
        const moveRadio = document.getElementById('moveMode');
        if (moveRadio) {
            moveRadio.checked = true;
        }
        
        this.initBoard();
        this.updateUI();
    }

    clearBoard() {
        this.resetBoard();
    }

    async getAIHint() {
        if (!this.gameStarted || this.currentTurn !== 'player') {
            alert('Chỉ có thể gợi ý trong lượt của bạn!');
            return;
        }
        
        try {
            console.log('🎯 Đang gọi AI gợi ý...');
            const gameState = this.getGameState();
            console.log('Game state:', gameState);
            
            const response = await fetch('/api/ai-hint-enhanced', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(gameState)
            });
            
            console.log('Response status:', response.status);
            
            if (response.ok) {
                const result = await response.json();
                console.log('AI result:', result);
                this.showAIHint(result);
            } else {
                const errorText = await response.text();
                console.error('Lỗi khi gọi AI API:', errorText);
                this.showMessage('Lỗi khi gọi AI API', 'danger');
            }
        } catch (error) {
            console.error('Lỗi kết nối AI:', error);
            this.showMessage('Lỗi kết nối AI: ' + error.message, 'danger');
        }
    }

    async getOriginalAIHint() {
        if (!this.gameStarted || this.currentTurn !== 'player') {
            alert('Chỉ có thể gợi ý trong lượt của bạn!');
            return;
        }
        
        try {
            console.log('🎯 Đang gọi Original AI gợi ý (để so sánh)...');
            const gameState = this.getGameState();
            console.log('Game state:', gameState);
            
            const response = await fetch('/api/ai-hint', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(gameState)
            });
            
            console.log('Original AI Response status:', response.status);
            
            if (response.ok) {
                const result = await response.json();
                console.log('Original AI result:', result);
                
                // Show with different styling to indicate it's original AI
                if (result.bestMove || result.move) {
                    const move = result.bestMove || result.move;
                    this.showMessage(`🤖 Original AI gợi ý: (${move.row}, ${move.col})\n💭 Lý do: ${result.reasoning || 'Không có lý do'}`, 'warning');
                } else {
                    this.showMessage('Original AI không thể đưa ra gợi ý cho tình huống này.', 'warning');
                }
            } else {
                const errorText = await response.text();
                console.error('Lỗi khi gọi Original AI API:', errorText);
                this.showMessage('Lỗi khi gọi Original AI API', 'danger');
            }
        } catch (error) {
            console.error('Lỗi kết nối Original AI:', error);
            this.showMessage('Lỗi kết nối Original AI: ' + error.message, 'danger');
        }
    }

    showAIHint(hint) {
        // Support both formats: hint.bestMove (old) and hint.move (new)
        const move = hint.bestMove || hint.move;
        
        if (move && hint.success !== false) {
            // Highlight gợi ý
            const intersection = document.querySelector(`[data-row="${move.row}"][data-col="${move.col}"]`);
            if (intersection) {
                intersection.classList.add('ai-hint');
                setTimeout(() => {
                    intersection.classList.remove('ai-hint');
                }, 3000);
            }
            
            // Hiển thị thông tin
            const confidence = hint.confidence || 'medium';
            const reason = hint.reason || hint.breakdown || 'AI suggestion';
            const message = `🤖 Enhanced AI gợi ý: (${move.row},${move.col}) - ${reason} (${confidence})`;
            this.showMessage(message, 'info');
        } else {
            const errorMsg = hint.message || 'AI không tìm thấy nước đi tốt';
            this.showMessage(`⚠️ ${errorMsg}`, 'warning');
        }
    }

    continueGame() {
        if (this.currentTurn === 'enemy') {
            // Kết thúc lượt địch và chuyển sang lượt player
            const actionsCount = this.enemyActionsThisTurn;
            this.currentTurn = 'player';
            this.turnCount++;
            this.enemyActionsThisTurn = 0; // Reset enemy actions counter
            this.checkGameOver();
            this.updateUI();
            this.showMessage(`Lượt địch kết thúc. Đã thực hiện ${actionsCount} actions. Lượt của bạn!`, 'info');
            

        }
    }

    cancelSelection() {
        if (this.selectedPiece) {
            const intersection = document.querySelector(`[data-row="${this.selectedPiece.row}"][data-col="${this.selectedPiece.col}"]`);
            if (intersection) {
                intersection.classList.remove('selected');
            }
            this.selectedPiece = null;
            this.showMessage('Đã hủy chọn quân địch.', 'info');
        }
    }

    getGameState() {
        return {
            board: this.board,
            playerXe: this.playerXe,
            enemyPieces: this.enemyPieces,
            validMoves: this.getValidMoves(this.playerXe),
            dangerZones: this.getDangerZones(),
            turnCount: this.turnCount,
            score: this.score
        };
    }

    getDangerZones() {
        const dangerZones = [];
        for (let enemy of this.enemyPieces) {
            const validMoves = this.getEnemyValidMoves(enemy);
            dangerZones.push(...validMoves);
        }
        return dangerZones;
    }

    checkGameOver() {
        if (!this.playerXe) {
            this.endGame('Bạn đã thua! Quân xe đã bị ăn.', 'defeat');
            return;
        }
        
        if (this.turnCount >= 200) {
            this.endGame('Hòa! Đã đạt giới hạn lượt.', 'draw');
            return;
        }
        
        // Kiểm tra xe có bị chiếu không - CHỈ CẢNH BÁO, KHÔNG THUA
        const isInCheck = this.isPositionUnderAttack(this.playerXe.row, this.playerXe.col);
        if (isInCheck) {
            // Chỉ hiển thị cảnh báo, không thua
            this.showMessage('⚠️ Cảnh báo: Quân xe đang bị tấn công!', 'warning');
            
            // Kiểm tra xem có đường thoát không
            const validMoves = this.getValidMoves(this.playerXe);
            if (validMoves.length === 0) {
                // Nếu không có đường thoát và đang bị tấn công thì mới thua
                this.endGame('Bạn đã thua! Quân xe bị chiếu và không có đường thoát.', 'defeat');
                return;
            }
        }
    }

    isPositionUnderAttack(row, col) {
        for (let enemy of this.enemyPieces) {
            const validMoves = this.getEnemyValidMoves(enemy);
            for (let move of validMoves) {
                if (move.row === row && move.col === col) {
                    return true;
                }
            }
        }
        return false;
    }

    endGame(message, result) {
        this.gameStarted = false;
        
        const modal = new bootstrap.Modal(document.getElementById('gameOverModal'));
        document.getElementById('gameOverTitle').textContent = 'Kết thúc game';
        document.getElementById('gameOverMessage').textContent = message;
        
        const icon = document.getElementById('gameOverIcon');
        if (result === 'victory') {
            icon.textContent = '🏆';
            icon.className = 'display-1 mb-3 text-success';
        } else if (result === 'defeat') {
            icon.textContent = '💀';
            icon.className = 'display-1 mb-3 text-danger';
        } else {
            icon.textContent = '🤝';
            icon.className = 'display-1 mb-3 text-warning';
        }
        
        modal.show();
    }

    showMessage(message, type = 'info') {
        // Tạo toast notification
        const toast = document.createElement('div');
        toast.className = `toast align-items-center text-white bg-${type} border-0`;
        toast.setAttribute('role', 'alert');
        toast.innerHTML = `
            <div class="d-flex">
                <div class="toast-body">${message}</div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        `;
        
        const container = document.createElement('div');
        container.className = 'toast-container position-fixed top-0 end-0 p-3';
        container.appendChild(toast);
        document.body.appendChild(container);
        
        const bsToast = new bootstrap.Toast(toast);
        bsToast.show();
        
        // Tự động xóa sau 5 giây
        setTimeout(() => {
            if (container.parentNode) {
                container.parentNode.removeChild(container);
            }
        }, 5000);
    }

    showAIConfig() {
        const modal = new bootstrap.Modal(document.getElementById('aiConfigModal'));
        modal.show();
    }

    saveAIConfig() {
        const provider = document.getElementById('aiProvider').value;
        const apiKey = document.getElementById('apiKey').value;
        
        this.aiProvider = provider;
        localStorage.setItem('aiProvider', provider);
        if (apiKey) {
            localStorage.setItem('apiKey', apiKey);
        }
        
        const modal = bootstrap.Modal.getInstance(document.getElementById('aiConfigModal'));
        modal.hide();
        
        this.showMessage('Cấu hình AI đã được lưu!', 'success');
    }

    handleIntersectionHover(e) {
        const row = parseInt(e.target.dataset.row);
        const col = parseInt(e.target.dataset.col);
        
        // Hiển thị tọa độ
        document.getElementById('coordinates').textContent = `Hàng ${row + 1}, Cột ${col + 1}`;
        
        // Highlight valid moves và danger zones nếu đang chơi
        if (this.gameStarted && this.currentTurn === 'player' && this.playerXe) {
            const validMoves = this.getValidMoves(this.playerXe);
            const isValidMove = validMoves.some(move => move.row === row && move.col === col);
            
            if (isValidMove) {
                // Check if this position is under attack (dangerous)
                const isDangerous = this.isPositionUnderAttack(row, col);
                
                if (isDangerous) {
                    e.target.classList.add('danger-move');
                    // Show warning tooltip
                    e.target.title = '⚠️ VỊ TRÍ NGUY HIỂM! Sẽ bị quân địch ăn mất xe!';
                } else {
                    e.target.classList.add('valid-move');
                    // Show safe tooltip
                    const targetPiece = this.board[row][col];
                    if (targetPiece && targetPiece.isEnemy) {
                        e.target.title = `✅ An toàn - Ăn ${targetPiece.type} (+${this.pieceValues[targetPiece.type]}đ)`;
                    } else {
                        e.target.title = '✅ Vị trí an toàn';
                    }
                }
            }
        }
    }

    handleIntersectionLeave(e) {
        e.target.classList.remove('valid-move', 'danger-move');
        e.target.title = ''; // Clear tooltip
    }

    updateUI() {
        // Cập nhật thông tin game
        document.getElementById('turnCount').textContent = this.turnCount;
        document.getElementById('score').textContent = this.score;
        
        // Cập nhật trạng thái với hướng dẫn chi tiết
        let status = 'Đang đặt quân';
        let instructions = '';
        
        if (this.gameStarted) {
            if (this.currentTurn === 'player') {
                status = 'Lượt của bạn - Di chuyển xe';
                instructions = 'Click vào ô để di chuyển xe của bạn';
            } else {
                status = `Lượt địch (${this.enemyActionsThisTurn} actions)`;
                
                if (this.enemyTurnMode === 'move') {
                    if (this.selectedPiece) {
                        status = 'Lượt địch - Chọn điểm đến cho quân đã chọn';
                        instructions = `Đã chọn quân ${this.selectedPiece.type}, click vào điểm đến`;
                    } else {
                        status = 'Lượt địch - Chọn quân để di chuyển';
                        instructions = 'Click vào quân địch để chọn, sau đó click điểm đến';
                    }
                } else if (this.enemyTurnMode === 'add') {
                    const selectedPieceType = document.querySelector('input[name="enemyPiece"]:checked').value;
                    status = 'Lượt địch - Thêm quân mới';
                    instructions = `Click vào ô trống để thêm quân ${selectedPieceType}`;
                }
            }
        }
        
        document.getElementById('gameStatus').textContent = status;
        
        // Hiển thị hướng dẫn
        if (instructions) {
            this.showMessage(instructions, 'info');
        }
        
        // Cập nhật nút điều khiển
        const startBtn = document.getElementById('startGame');
        const continueBtn = document.getElementById('continueGame');
        const hintBtn = document.getElementById('aiHint');
        const cancelSelectionBtn = document.getElementById('cancelSelection');
        const enemyModeControls = document.getElementById('enemyModeControls');
        
        if (this.gameMode === 'setup') {
            startBtn.style.display = 'block';
            continueBtn.style.display = 'none';
            hintBtn.style.display = 'none';
            cancelSelectionBtn.style.display = 'none';
            enemyModeControls.style.display = 'none';
        } else {
            startBtn.style.display = 'none';
            continueBtn.style.display = this.currentTurn === 'enemy' ? 'block' : 'none';
            hintBtn.style.display = this.currentTurn === 'player' ? 'block' : 'none';
            cancelSelectionBtn.style.display = this.currentTurn === 'enemy' && this.selectedPiece ? 'block' : 'none';
            enemyModeControls.style.display = this.currentTurn === 'enemy' ? 'block' : 'none';
            
            // Update continue button text
            if (continueBtn.style.display === 'block') {
                continueBtn.textContent = `▶️ Kết thúc lượt địch (${this.enemyActionsThisTurn} actions)`;
            }
        }
        
        // Cập nhật piece selector
        const pieceSelector = document.getElementById('pieceSelector');
        pieceSelector.style.display = this.gameMode === 'setup' ? 'block' : 'block';
        
        // Highlight valid moves cho quân địch nếu đang chọn
        if (this.gameStarted && this.currentTurn === 'enemy' && this.selectedPiece) {
            this.highlightValidMoves(this.selectedPiece);
        }
    }

    highlightValidMoves(piece) {
        // Xóa highlight cũ
        document.querySelectorAll('.valid-move').forEach(el => {
            el.classList.remove('valid-move');
        });
        
        // Highlight moves hợp lệ
        const validMoves = this.getEnemyValidMoves(piece);
        validMoves.forEach(move => {
            const intersection = document.querySelector(`[data-row="${move.row}"][data-col="${move.col}"]`);
            if (intersection) {
                intersection.classList.add('valid-move');
            }
        });
    }

    // Fire Mode Methods
    showFireModeMessage() {
        const statusElement = document.getElementById('gameStatus');
        statusElement.textContent = '🔥 FIRE MODE ACTIVATED! Next move will unleash fire blast!';
        statusElement.style.color = '#ff4444';
        statusElement.style.fontWeight = 'bold';
        
        setTimeout(() => {
            statusElement.style.color = '';
            statusElement.style.fontWeight = '';
        }, 3000);
    }

    executeFireBlast() {
        console.log('💥💥💥 EXECUTING STRATEGIC FIRE BLAST FROM POSITION:', this.playerXe);
        
        // STRATEGIC FIRE BLAST - Calculate best positions to maximize enemy destruction
        const fireBlastAnalysis = this.analyzeFireBlastOpportunities();
        
        alert(`💥 FIRE BLAST! Strategic analysis: ${fireBlastAnalysis.totalEnemies} enemies in range!`);
        
        const burnedEnemies = [];
        const fireEffectPaths = [];
        
        // Fire blast directions: up, down, left, right (xe chỉ đi thẳng)
        const directions = [
            { dr: -1, dc: 0, name: 'UP' },      // Lên trên
            { dr: 1, dc: 0, name: 'DOWN' },     // Xuống dưới  
            { dr: 0, dc: -1, name: 'LEFT' },    // Sang trái
            { dr: 0, dc: 1, name: 'RIGHT' }     // Sang phải
        ];
        
        console.log('🔥 STRATEGIC Fire blast analysis:', fireBlastAnalysis);
        
        // Burn all enemies in each straight direction
        for (const direction of directions) {
            console.log(`🔥 === BURNING ${direction.name} DIRECTION ===`);
            
            let currentRow = this.playerXe.row + direction.dr;
            let currentCol = this.playerXe.col + direction.dc;
            
            // Continue in this direction until edge of board
            while (currentRow >= 0 && currentRow < 9 && currentCol >= 0 && currentCol < 8) {
                const piece = this.board[currentRow][currentCol];
                fireEffectPaths.push({ row: currentRow, col: currentCol });
                
                console.log(`🔍 Checking ${direction.name} (${currentRow}, ${currentCol}):`, piece);
                
                if (piece && piece.isEnemy) {
                    console.log(`🔥 BURNING ${piece.type} at (${currentRow}, ${currentCol})`);
                    
                    burnedEnemies.push({
                        type: piece.type,
                        row: currentRow,
                        col: currentCol,
                        value: this.pieceValues[piece.type] || 10
                    });
                    
                    // CRITICAL: Use proper removal methods to update both data AND UI
                    this.removePiece(currentRow, currentCol);        // Remove from board + DOM
                    this.removeEnemyPiece(currentRow, currentCol);   // Remove from enemy array
                    
                    // Add double score for fire blast
                    this.score += (this.pieceValues[piece.type] || 10) * 2;
                    
                    console.log(`✅ Successfully removed ${piece.type} from board and UI`);
                }
                
                // Move to next position in this direction
                currentRow += direction.dr;
                currentCol += direction.dc;
            }
        }
        
        // Visual fire effect on all paths
        this.showFireBlastEffect(fireEffectPaths);
        
        // Calculate fire blast effectiveness
        const totalValue = burnedEnemies.reduce((sum, enemy) => sum + enemy.value, 0);
        const fireBlastBonus = totalValue * 2; // Double score bonus
        
        console.log(`💥 FIRE BLAST COMPLETE! Burned ${burnedEnemies.length} enemies for ${totalValue} base points (${fireBlastBonus} with bonus)`);
        
        // Show strategic fire blast message
        const statusElement = document.getElementById('gameStatus');
        statusElement.textContent = `💥 STRATEGIC FIRE BLAST! Burned ${burnedEnemies.length} enemies (+${fireBlastBonus} points)!`;
        statusElement.style.color = '#ff6600';
        statusElement.style.fontWeight = 'bold';
        
        // Log fire blast effectiveness for AI learning
        this.logFireBlastEffectiveness(fireBlastAnalysis, burnedEnemies);
        
        // Update UI to reflect changes
        this.updateUI();
        
        setTimeout(() => {
            statusElement.style.color = '';
            statusElement.style.fontWeight = '';
        }, 3000);
    }

    // NEW: Analyze Fire Blast opportunities before execution
    analyzeFireBlastOpportunities() {
        const analysis = {
            directions: [],
            totalEnemies: 0,
            totalValue: 0,
            optimalPosition: null
        };
        
        const directions = [
            { dr: -1, dc: 0, name: 'UP' },
            { dr: 1, dc: 0, name: 'DOWN' },
            { dr: 0, dc: -1, name: 'LEFT' },
            { dr: 0, dc: 1, name: 'RIGHT' }
        ];
        
        for (const direction of directions) {
            const directionAnalysis = {
                name: direction.name,
                enemies: [],
                value: 0
            };
            
            let currentRow = this.playerXe.row + direction.dr;
            let currentCol = this.playerXe.col + direction.dc;
            
            while (currentRow >= 0 && currentRow < 9 && currentCol >= 0 && currentCol < 8) {
                const piece = this.board[currentRow][currentCol];
                
                if (piece && piece.isEnemy) {
                    const value = this.pieceValues[piece.type] || 10;
                    directionAnalysis.enemies.push({
                        type: piece.type,
                        position: `(${currentRow}, ${currentCol})`,
                        value: value
                    });
                    directionAnalysis.value += value;
                }
                
                currentRow += direction.dr;
                currentCol += direction.dc;
            }
            
            analysis.directions.push(directionAnalysis);
            analysis.totalEnemies += directionAnalysis.enemies.length;
            analysis.totalValue += directionAnalysis.value;
        }
        
        return analysis;
    }

    // NEW: Log fire blast effectiveness for AI improvement
    logFireBlastEffectiveness(analysis, actualBurned) {
        console.log('📊 FIRE BLAST ANALYTICS:');
        console.log('   Predicted enemies:', analysis.totalEnemies);
        console.log('   Actual burned:', actualBurned.length);
        console.log('   Predicted value:', analysis.totalValue);
        console.log('   Actual value:', actualBurned.reduce((sum, e) => sum + e.value, 0));
        console.log('   Effectiveness:', actualBurned.length / Math.max(1, analysis.totalEnemies) * 100 + '%');
    }

    showFireBlastEffect(paths) {
        // Add fire effect to all blast paths
        for (let path of paths) {
            const intersection = document.querySelector(`[data-row="${path.row}"][data-col="${path.col}"]`);
            if (intersection) {
                intersection.classList.add('fire-effect');
                setTimeout(() => {
                    intersection.classList.remove('fire-effect');
                }, 2000);
            }
        }
    }
}

// Khởi tạo game khi trang load
document.addEventListener('DOMContentLoaded', () => {
    window.game = new XiangqiGame();
}); 