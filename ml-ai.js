const fs = require('fs');
const path = require('path');

class MLChessAI {
    constructor() {
        this.qTable = new Map();
        this.learningRate = 0.15; // Tăng learning rate
        this.discountFactor = 0.95; // Tăng discount factor
        this.epsilon = 0.05; // Giảm exploration
        this.trainingData = [];
        this.modelPath = './ai-model.json';
        
        // Cập nhật piece values với quân mới
        this.pieceValues = {
            'xe': 60,
            'xe-dich': 36, // Xe địch
            'phao': 45,
            'tuong': 35,
            'tuong-dich': 100, // Tướng địch
            'si': 25,
            'ma': 25, // Quân mã
            'tot': 15
        };
        
        this.loadModel();
    }

    // Lưu model đã train
    saveModel() {
        const modelData = {
            qTable: Object.fromEntries(this.qTable),
            trainingData: this.trainingData,
            timestamp: new Date().toISOString()
        };
        
        try {
            fs.writeFileSync(this.modelPath, JSON.stringify(modelData, null, 2));
            console.log('✅ Model đã được lưu');
        } catch (error) {
            console.error('❌ Lỗi lưu model:', error);
        }
    }

    // Load model đã train
    loadModel() {
        try {
            if (fs.existsSync(this.modelPath)) {
                const modelData = JSON.parse(fs.readFileSync(this.modelPath, 'utf8'));
                this.qTable = new Map(Object.entries(modelData.qTable));
                this.trainingData = modelData.trainingData || [];
                console.log('✅ Model đã được load');
            }
        } catch (error) {
            console.log('⚠️ Không tìm thấy model, bắt đầu train mới');
        }
    }

    // Chuyển đổi trạng thái game thành key
    getStateKey(gameState) {
        const { board, playerXe, enemyPieces } = gameState;
        
        // Tạo fingerprint của bàn cờ
        let boardState = '';
        for (let row = 0; row < 9; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = board[row][col];
                if (piece) {
                    boardState += `${row}${col}${piece.type}${piece.isEnemy ? 'E' : 'P'}`;
                }
            }
        }
        
        // Thêm vị trí xe player
        if (playerXe) {
            boardState += `X${playerXe.row}${playerXe.col}`;
        }
        
        return boardState;
    }

    // Chuyển đổi action thành key
    getActionKey(action) {
        return `${action.row}-${action.col}`;
    }

    // Lấy Q-value cho state-action pair
    getQValue(stateKey, actionKey) {
        const key = `${stateKey}|${actionKey}`;
        return this.qTable.get(key) || 0;
    }

    // Cập nhật Q-value
    updateQValue(stateKey, actionKey, newValue) {
        const key = `${stateKey}|${actionKey}`;
        this.qTable.set(key, newValue);
    }

    // Chọn action dựa trên epsilon-greedy
    selectAction(gameState, validMoves) {
        const stateKey = this.getStateKey(gameState);
        
        // Epsilon-greedy: có epsilon% khả năng chọn random
        if (Math.random() < this.epsilon) {
            return validMoves[Math.floor(Math.random() * validMoves.length)];
        }
        
        // Chọn action có Q-value cao nhất
        let bestAction = validMoves[0];
        let bestQValue = this.getQValue(stateKey, this.getActionKey(bestAction));
        
        for (let move of validMoves) {
            const qValue = this.getQValue(stateKey, this.getActionKey(move));
            if (qValue > bestQValue) {
                bestQValue = qValue;
                bestAction = move;
            }
        }
        
        return bestAction;
    }

    // Train Q-Learning
    train(gameState, action, reward, nextGameState, nextValidMoves) {
        const stateKey = this.getStateKey(gameState);
        const actionKey = this.getActionKey(action);
        
        // Lấy Q-value hiện tại
        const currentQValue = this.getQValue(stateKey, actionKey);
        
        // Tính max Q-value cho next state
        let maxNextQValue = 0;
        if (nextValidMoves && nextValidMoves.length > 0) {
            for (let move of nextValidMoves) {
                const nextActionKey = this.getActionKey(move);
                const nextQValue = this.getQValue(this.getStateKey(nextGameState), nextActionKey);
                maxNextQValue = Math.max(maxNextQValue, nextQValue);
            }
        }
        
        // Cập nhật Q-value theo công thức Q-Learning
        const newQValue = currentQValue + this.learningRate * (
            reward + this.discountFactor * maxNextQValue - currentQValue
        );
        
        this.updateQValue(stateKey, actionKey, newQValue);
        
        // Lưu training data
        this.trainingData.push({
            state: gameState,
            action: action,
            reward: reward,
            nextState: nextGameState,
            timestamp: new Date().toISOString()
        });
    }

    // Tính reward cho một action - Cải thiện để đạt 4000+ điểm
    calculateReward(gameState, action, nextGameState) {
        let reward = 0;
        
        // Capture opportunity - Ưu tiên cao nhất
        const targetPiece = gameState.board[action.row][action.col];
        if (targetPiece && targetPiece.isEnemy) {
            const pieceValue = this.pieceValues[targetPiece.type] || 10;
            reward += pieceValue * 100; // Tăng mạnh reward cho việc ăn quân
            console.log(`🎯 Cơ hội ăn ${targetPiece.type} (${pieceValue} điểm) - Reward: ${reward}`);
        }
        
        // Safety check - Chỉ penalty nếu thực sự nguy hiểm
        if (this.isPositionUnderAttack(action.row, action.col, nextGameState.enemyPieces, nextGameState.board)) {
            const dangerLevel = this.calculateDangerLevel(action.row, action.col, nextGameState);
            if (dangerLevel > 0.8) { // Chỉ tránh nếu rất nguy hiểm
                reward -= 500; // Giảm penalty
                console.log(`⚠️ Vị trí nguy hiểm (${dangerLevel.toFixed(2)}) - Reward: ${reward}`);
            } else {
                // Nếu nguy hiểm thấp, vẫn có thể chấp nhận để tấn công
                reward += 25;
            }
        } else {
            reward += 50; // Tăng reward cho an toàn
        }
        
        // Strategic positioning - Tăng reward cho vị trí tấn công
        reward += this.evaluatePosition(action.row, action.col, nextGameState) * 2;
        
        // Escape routes - Quan trọng nhưng không quá cao
        const escapeRoutes = this.countEscapeRoutes(action.row, action.col, nextGameState.board);
        reward += escapeRoutes * 50; // Giảm reward
        
        // Distance from enemies - Giảm penalty, cho phép tiếp cận
        const minEnemyDistance = this.getMinEnemyDistance(action.row, action.col, nextGameState.enemyPieces);
        if (minEnemyDistance >= 1) { // Giảm yêu cầu khoảng cách
            reward += minEnemyDistance * 25; // Giảm reward
        }
        
        // Check for checkmate opportunity - Tăng mạnh reward
        if (this.canCheckmateFromPosition(action.row, action.col, nextGameState)) {
            reward += 3000; // Tăng reward cho cơ hội chiếu
            console.log(`♟️ Cơ hội chiếu! - Reward: ${reward}`);
        }
        
        // Center control - Tăng reward cho kiểm soát trung tâm
        const centerRow = 4, centerCol = 3.5;
        const distanceToCenter = Math.abs(action.row - centerRow) + Math.abs(action.col - centerCol);
        if (distanceToCenter <= 2) { // Tăng range
            reward += 200; // Tăng reward cho trung tâm
        }
        
        // Attack bonus - Thêm reward cho việc tấn công
        const attackOpportunities = this.countAttackOpportunities(action.row, action.col, nextGameState);
        reward += attackOpportunities * 100;
        
        // Bonus for survival
        if (nextGameState.turnCount > 20) {
            reward += 500; // Bonus cho sống sót lâu
        }
        
        return reward;
    }

    // Thêm method mới để tính mức độ nguy hiểm
    calculateDangerLevel(row, col, gameState) {
        let dangerLevel = 0;
        let totalEnemies = gameState.enemyPieces.length;
        
        for (let enemy of gameState.enemyPieces) {
            const validMoves = this.getEnemyValidMoves(enemy.row, enemy.col, gameState.board);
            const canAttack = validMoves.some(move => move.row === row && move.col === col);
            
            if (canAttack) {
                const pieceValue = this.pieceValues[enemy.type] || 10;
                dangerLevel += pieceValue / 100; // Normalize danger level
            }
        }
        
        return Math.min(1, dangerLevel / totalEnemies);
    }

    // Thêm method để đếm cơ hội tấn công
    countAttackOpportunities(row, col, gameState) {
        let opportunities = 0;
        
        // Kiểm tra các hướng có thể tấn công
        const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        for (let [dr, dc] of directions) {
            let newRow = row + dr;
            let newCol = col + dc;
            
            while (this.isValidPosition(newRow, newCol, gameState.board)) {
                const targetPiece = gameState.board[newRow][newCol];
                if (targetPiece && targetPiece.isEnemy) {
                    opportunities++;
                }
                if (targetPiece) break;
                newRow += dr;
                newCol += dc;
            }
        }
        
        return opportunities;
    }

    // Cải thiện evaluatePosition
    evaluatePosition(row, col, gameState) {
        let score = 0;
        
        // Center control - Tăng trọng số
        const centerRow = 4;
        const centerCol = 3.5;
        const distanceToCenter = Math.abs(row - centerRow) + Math.abs(col - centerCol);
        if (distanceToCenter <= 1) {
            score += 100; // Tăng reward
        }
        
        // Avoid corners and edges - Tăng penalty
        if ((row === 0 || row === 8) && (col === 0 || col === 7)) {
            score -= 200; // Tăng penalty
        } else if (row === 0 || row === 8 || col === 0 || col === 7) {
            score -= 100; // Tăng penalty
        }
        
        // Bonus for strategic positions
        if (row >= 2 && row <= 6 && col >= 2 && col <= 5) {
            score += 50; // Bonus cho vị trí trung tâm
        }
        
        return score;
    }

    // Cải thiện countEscapeRoutes
    countEscapeRoutes(row, col, board) {
        const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        let escapeRoutes = 0;

        for (let [dr, dc] of directions) {
            let newRow = row + dr;
            let newCol = col + dc;
            let steps = 0;

            while (this.isValidPosition(newRow, newCol, board) && steps < 5) { // Tăng range
                const targetPiece = board[newRow][newCol];
                if (!targetPiece) {
                    escapeRoutes += 2; // Tăng reward cho lối thoát
                    break;
                } else if (targetPiece.isEnemy) {
                    break;
                }
                newRow += dr;
                newCol += dc;
                steps++;
            }
        }

        return escapeRoutes;
    }

    // Cải thiện getMinEnemyDistance
    getMinEnemyDistance(row, col, enemyPieces) {
        let minDistance = Infinity;

        for (let enemy of enemyPieces) {
            const distance = Math.abs(enemy.row - row) + Math.abs(enemy.col - col);
            if (distance < minDistance) {
                minDistance = distance;
            }
        }

        return minDistance === Infinity ? 10 : minDistance; // Tăng default distance
    }

    // Thêm canCheckmateFromPosition
    canCheckmateFromPosition(row, col, gameState) {
        const enemyPieces = gameState.enemyPieces;
        if (enemyPieces.length === 0) return false;
        
        // Check if we can attack multiple enemy pieces from this position
        let attackablePieces = 0;
        for (let enemy of enemyPieces) {
            const distance = Math.abs(enemy.row - row) + Math.abs(enemy.col - col);
            if (distance <= 2) { // Tăng range
                attackablePieces++;
            }
        }
        
        return attackablePieces >= 2; // Cần tấn công ít nhất 2 quân
    }

    // Các helper methods
    isPositionUnderAttack(row, col, enemyPieces, board) {
        for (let enemy of enemyPieces) {
            const validMoves = this.getEnemyValidMoves(enemy.row, enemy.col, board);
            for (let move of validMoves) {
                if (move.row === row && move.col === col) {
                    return true;
                }
            }
        }
        return false;
    }

    getEnemyValidMoves(row, col, board) {
        const piece = board[row][col];
        if (!piece || !piece.isEnemy) return [];

        const moves = [];
        
        switch (piece.type) {
            case 'tot':
                // Pawn: 1 step horizontal/vertical
                const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
                for (let [dr, dc] of directions) {
                    const newRow = row + dr;
                    const newCol = col + dc;
                    if (this.isValidPosition(newRow, newCol, board)) {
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
                    const newRow = row + dr;
                    const newCol = col + dc;
                    if (this.isValidPosition(newRow, newCol, board)) {
                        // Check if path is blocked
                        const midRow = row + Math.sign(dr) * Math.min(Math.abs(dr), 1);
                        const midCol = col + Math.sign(dc) * Math.min(Math.abs(dc), 1);
                        if (!board[midRow][midCol]) {
                            moves.push({ row: newRow, col: newCol });
                        }
                    }
                }
                break;
                
            case 'xe-dich':
            case 'xe':
                // Rook: unlimited horizontal/vertical
                for (let [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
                    let newRow = row + dr;
                    let newCol = col + dc;
                    while (this.isValidPosition(newRow, newCol, board)) {
                        moves.push({ row: newRow, col: newCol });
                        if (board[newRow][newCol]) break;
                        newRow += dr;
                        newCol += dc;
                    }
                }
                break;
                
            case 'tuong-dich':
                // General: 1 step in any direction
                for (let [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]]) {
                    const newRow = row + dr;
                    const newCol = col + dc;
                    if (this.isValidPosition(newRow, newCol, board)) {
                        moves.push({ row: newRow, col: newCol });
                    }
                }
                break;
                
            case 'si':
                // Advisor: 1 step diagonal
                const diagonalDirections = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
                for (let [dr, dc] of diagonalDirections) {
                    const newRow = row + dr;
                    const newCol = col + dc;
                    if (this.isValidPosition(newRow, newCol, board)) {
                        moves.push({ row: newRow, col: newCol });
                    }
                }
                break;
                
            case 'tuong':
                // Elephant: 2 steps diagonal, can't jump over pieces
                for (let [dr, dc] of diagonalDirections) {
                    const newRow = row + dr * 2;
                    const newCol = col + dc * 2;
                    const midRow = row + dr;
                    const midCol = col + dc;
                    if (this.isValidPosition(newRow, newCol, board) && 
                        this.isValidPosition(midRow, midCol, board) && 
                        !board[midRow][midCol]) {
                        moves.push({ row: newRow, col: newCol });
                    }
                }
                break;
                
            case 'phao':
                // Cannon: unlimited horizontal/vertical, must jump over one piece to capture
                for (let [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
                    let newRow = row + dr;
                    let newCol = col + dc;
                    let jumpedOver = false;
                    
                    while (this.isValidPosition(newRow, newCol, board)) {
                        const targetPiece = board[newRow][newCol];
                        if (!targetPiece) {
                            if (!jumpedOver) {
                                moves.push({ row: newRow, col: newCol });
                            }
                        } else if (!jumpedOver) {
                            jumpedOver = true;
                        } else {
                            if (targetPiece.isEnemy) {
                                moves.push({ row: newRow, col: newCol });
                            }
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

    isValidPosition(row, col, board) {
        return row >= 0 && row < 9 && col >= 0 && col < 8;
    }

    // Phân tích game state và đưa ra gợi ý
    analyzeGameState(gameState) {
        const { validMoves } = gameState;
        
        if (!validMoves || validMoves.length === 0) {
            return {
                bestMove: null,
                reason: 'Không có nước đi hợp lệ',
                confidence: 0
            };
        }

        // Chọn action tốt nhất
        const bestAction = this.selectAction(gameState, validMoves);
        
        // Tính confidence dựa trên Q-value
        const stateKey = this.getStateKey(gameState);
        const actionKey = this.getActionKey(bestAction);
        const qValue = this.getQValue(stateKey, actionKey);
        const confidence = Math.min(100, Math.max(0, (qValue + 200) / 4)); // Cải thiện confidence calculation
        
        return {
            bestMove: {
                row: bestAction.row,
                col: bestAction.col
            },
            reason: this.getMoveReason(bestAction, gameState),
            confidence: Math.round(confidence),
            alternatives: validMoves.slice(0, 2).map(move => ({
                row: move.row,
                col: move.col,
                reason: this.getMoveReason(move, gameState)
            }))
        };
    }

    getMoveReason(move, gameState) {
        const reasons = [];
        
        // Safety
        if (!this.isPositionUnderAttack(move.row, move.col, gameState.enemyPieces, gameState.board)) {
            reasons.push('An toàn');
        }
        
        // Capture
        const targetPiece = gameState.board[move.row][move.col];
        if (targetPiece && targetPiece.isEnemy) {
            reasons.push(`Ăn ${targetPiece.type} (${this.pieceValues[targetPiece.type] || 0} điểm)`);
        }
        
        // Center control
        const centerRow = 4, centerCol = 3.5;
        const distanceToCenter = Math.abs(move.row - centerRow) + Math.abs(move.col - centerCol);
        if (distanceToCenter <= 1) {
            reasons.push('Kiểm soát trung tâm');
        }
        
        // Escape routes
        const escapeRoutes = this.countEscapeRoutes(move.row, move.col, gameState.board);
        if (escapeRoutes > 1) {
            reasons.push(`${escapeRoutes} lối thoát`);
        }
        
        // Checkmate opportunity
        if (this.canCheckmateFromPosition(move.row, move.col, gameState)) {
            reasons.push('Cơ hội chiếu');
        }
        
        return reasons.join(', ') || 'Nước đi tốt';
    }

    // Train từ game data
    trainFromGameData(gameHistory) {
        console.log('🧠 Bắt đầu train từ game data...');
        
        for (let i = 0; i < gameHistory.length - 1; i++) {
            const currentState = gameHistory[i];
            const nextState = gameHistory[i + 1];
            
            if (currentState.action && nextState) {
                const reward = this.calculateReward(currentState, currentState.action, nextState);
                this.train(currentState, currentState.action, reward, nextState, nextState.validMoves);
            }
        }
        
        this.saveModel();
        console.log('✅ Training hoàn thành');
    }

    // Tự train bằng self-play với nhiều episodes hơn
    async selfPlayTraining(episodes = 200) { // Tăng episodes
        console.log(`🎮 Bắt đầu self-play training với ${episodes} episodes...`);
        
        for (let episode = 0; episode < episodes; episode++) {
            // Simulate a game
            const gameHistory = this.simulateGame();
            
            // Train từ game history
            this.trainFromGameData(gameHistory);
            
            if (episode % 100 === 0) { // Giảm logging frequency cho episodes cao hơn
                console.log(`📊 Episode ${episode}/${episodes} completed`);
            }
        }
        
        console.log('🎉 Self-play training hoàn thành!');
    }

    // Simulate một game để train
    simulateGame() {
        const gameHistory = [];
        let gameState = this.createInitialGameState();
        
        for (let turn = 0; turn < 100; turn++) { // Tăng max turns
            const validMoves = this.getValidMoves(gameState);
            
            if (validMoves.length === 0) break;
            
            const action = this.selectAction(gameState, validMoves);
            const nextState = this.simulateMove(gameState, action);
            
            gameHistory.push({
                ...gameState,
                action: action
            });
            
            gameState = nextState;
        }
        
        return gameHistory;
    }

    createInitialGameState() {
        // Tạo game state với nhiều quân địch hơn
        return {
            board: Array(9).fill().map(() => Array(8).fill(null)),
            playerXe: { row: 4, col: 3, type: 'xe', isEnemy: false },
            enemyPieces: [
                { row: 2, col: 2, type: 'tot', isEnemy: true },
                { row: 2, col: 5, type: 'phao', isEnemy: true },
                { row: 1, col: 3, type: 'ma', isEnemy: true },
                { row: 6, col: 4, type: 'xe-dich', isEnemy: true },
                { row: 0, col: 4, type: 'tuong-dich', isEnemy: true }
            ],
            validMoves: [],
            dangerZones: [],
            turnCount: 0,
            score: 0
        };
    }

    getValidMoves(gameState) {
        if (!gameState.playerXe) return [];
        
        const moves = [];
        const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        
        for (let [dr, dc] of directions) {
            let newRow = gameState.playerXe.row + dr;
            let newCol = gameState.playerXe.col + dc;
            
            while (this.isValidPosition(newRow, newCol, gameState.board)) {
                moves.push({ row: newRow, col: newCol });
                
                if (gameState.board[newRow][newCol]) break;
                
                newRow += dr;
                newCol += dc;
            }
        }
        
        return moves;
    }

    simulateMove(gameState, action) {
        const newState = JSON.parse(JSON.stringify(gameState));
        
        if (newState.playerXe) {
            newState.playerXe.row = action.row;
            newState.playerXe.col = action.col;
        }
        
        newState.turnCount++;
        return newState;
    }
}

module.exports = MLChessAI; 