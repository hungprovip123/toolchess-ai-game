// Neural Network AI cho cờ tướng
// Cần cài đặt: npm install @tensorflow/tfjs-node

const tf = require('@tensorflow/tfjs-node');
const fs = require('fs');

class NeuralChessAI {
    constructor() {
        this.model = null;
        this.modelPath = './neural-model';
        this.inputSize = 72; // 9x8 board
        this.outputSize = 72; // 9x8 possible moves
        this.hiddenLayers = [128, 64, 32];
        
        this.learningRate = 0.001;
        this.batchSize = 32;
        this.epochs = 100;
        
        this.trainingData = [];
        this.loadModel();
    }

    // Tạo neural network
    createModel() {
        const model = tf.sequential();
        
        // Input layer
        model.add(tf.layers.dense({
            units: this.hiddenLayers[0],
            activation: 'relu',
            inputShape: [this.inputSize]
        }));
        
        // Hidden layers
        for (let i = 1; i < this.hiddenLayers.length; i++) {
            model.add(tf.layers.dense({
                units: this.hiddenLayers[i],
                activation: 'relu'
            }));
        }
        
        // Output layer
        model.add(tf.layers.dense({
            units: this.outputSize,
            activation: 'softmax'
        }));
        
        // Compile model
        model.compile({
            optimizer: tf.train.adam(this.learningRate),
            loss: 'categoricalCrossentropy',
            metrics: ['accuracy']
        });
        
        return model;
    }

    // Load model đã train
    async loadModel() {
        try {
            if (fs.existsSync(this.modelPath)) {
                this.model = await tf.loadLayersModel(`file://${this.modelPath}/model.json`);
                console.log('✅ Neural model đã được load');
            } else {
                this.model = this.createModel();
                console.log('🆕 Tạo neural model mới');
            }
        } catch (error) {
            console.log('⚠️ Lỗi load model, tạo mới:', error.message);
            this.model = this.createModel();
        }
    }

    // Lưu model
    async saveModel() {
        try {
            await this.model.save(`file://${this.modelPath}`);
            console.log('✅ Neural model đã được lưu');
        } catch (error) {
            console.error('❌ Lỗi lưu model:', error);
        }
    }

    // Chuyển đổi game state thành tensor input
    encodeGameState(gameState) {
        const { board, playerXe, enemyPieces } = gameState;
        const input = new Array(this.inputSize).fill(0);
        
        // Encode board state
        for (let row = 0; row < 9; row++) {
            for (let col = 0; col < 8; col++) {
                const index = row * 8 + col;
                const piece = board[row][col];
                
                if (piece) {
                    // Encode piece type and ownership
                    const pieceEncoding = this.encodePiece(piece);
                    input[index] = pieceEncoding;
                }
            }
        }
        
        return tf.tensor2d([input]);
    }

    // Encode piece thành số
    encodePiece(piece) {
        const pieceValues = {
            'xe': 1, 'phao': 2, 'tuong': 3, 'si': 4, 'tot': 5
        };
        
        const baseValue = pieceValues[piece.type] || 0;
        return piece.isEnemy ? baseValue + 5 : baseValue; // Enemy pieces: 6-10, Player pieces: 1-5
    }

    // Chuyển đổi valid moves thành output tensor
    encodeValidMoves(validMoves) {
        const output = new Array(this.outputSize).fill(0);
        
        for (let move of validMoves) {
            const index = move.row * 8 + move.col;
            output[index] = 1;
        }
        
        return tf.tensor2d([output]);
    }

    // Decode model output thành moves
    decodeModelOutput(output, validMoves) {
        const probabilities = output.dataSync();
        const moveScores = [];
        
        for (let move of validMoves) {
            const index = move.row * 8 + move.col;
            moveScores.push({
                move: move,
                score: probabilities[index]
            });
        }
        
        // Sort by score (highest first)
        moveScores.sort((a, b) => b.score - a.score);
        
        return moveScores;
    }

    // Train model từ game data
    async trainFromGameData(gameHistory) {
        console.log('🧠 Bắt đầu train neural network...');
        
        if (gameHistory.length === 0) {
            console.log('⚠️ Không có game data để train');
            return;
        }
        
        const inputs = [];
        const outputs = [];
        
        // Prepare training data
        for (let i = 0; i < gameHistory.length - 1; i++) {
            const currentState = gameHistory[i];
            const nextState = gameHistory[i + 1];
            
            if (currentState.action && nextState.validMoves) {
                const input = this.encodeGameState(currentState);
                const output = this.encodeValidMoves(nextState.validMoves);
                
                inputs.push(input);
                outputs.push(output);
            }
        }
        
        if (inputs.length === 0) {
            console.log('⚠️ Không đủ data để train');
            return;
        }
        
        // Combine tensors
        const inputTensor = tf.concat(inputs, 0);
        const outputTensor = tf.concat(outputs, 0);
        
        // Train model
        const history = await this.model.fit(inputTensor, outputTensor, {
            epochs: this.epochs,
            batchSize: this.batchSize,
            validationSplit: 0.2,
            callbacks: {
                onEpochEnd: (epoch, logs) => {
                    if (epoch % 10 === 0) {
                        console.log(`📊 Epoch ${epoch}: loss=${logs.loss.toFixed(4)}, accuracy=${logs.accuracy.toFixed(4)}`);
                    }
                }
            }
        });
        
        // Clean up tensors
        inputTensor.dispose();
        outputTensor.dispose();
        
        console.log('✅ Neural network training hoàn thành');
        await this.saveModel();
        
        return history;
    }

    // Phân tích game state và đưa ra gợi ý
    async analyzeGameState(gameState) {
        const { validMoves } = gameState;
        
        if (!validMoves || validMoves.length === 0) {
            return {
                bestMove: null,
                reason: 'Không có nước đi hợp lệ',
                confidence: 0
            };
        }

        try {
            // Encode game state
            const input = this.encodeGameState(gameState);
            
            // Get model prediction
            const prediction = this.model.predict(input);
            
            // Decode prediction
            const moveScores = this.decodeModelOutput(prediction, validMoves);
            
            // Get best move
            const bestMove = moveScores[0];
            
            // Calculate confidence
            const confidence = Math.round(bestMove.score * 100);
            
            // Clean up tensors
            input.dispose();
            prediction.dispose();
            
            return {
                bestMove: {
                    row: bestMove.move.row,
                    col: bestMove.move.col
                },
                reason: this.getMoveReason(bestMove.move, gameState),
                confidence: confidence,
                alternatives: moveScores.slice(1, 3).map(item => ({
                    row: item.move.row,
                    col: item.move.col,
                    reason: this.getMoveReason(item.move, gameState)
                }))
            };
        } catch (error) {
            console.error('❌ Lỗi neural network:', error);
            return this.getFallbackSuggestion(validMoves, gameState);
        }
    }

    // Fallback suggestion khi neural network lỗi
    getFallbackSuggestion(validMoves, gameState) {
        if (validMoves.length === 0) {
            return {
                bestMove: null,
                reason: 'Không có nước đi hợp lệ',
                confidence: 0
            };
        }
        
        // Simple heuristic fallback
        const scoredMoves = validMoves.map(move => {
            let score = 0;
            
            // Safety check
            if (!this.isPositionUnderAttack(move.row, move.col, gameState.enemyPieces, gameState.board)) {
                score += 10;
            }
            
            // Capture opportunity
            const targetPiece = gameState.board[move.row][move.col];
            if (targetPiece && targetPiece.isEnemy) {
                const pieceValues = { 'xe': 50, 'phao': 50, 'tuong': 30, 'si': 20, 'tot': 10 };
                score += pieceValues[targetPiece.type] || 10;
            }
            
            return { move, score };
        });
        
        scoredMoves.sort((a, b) => b.score - a.score);
        const bestMove = scoredMoves[0];
        
        return {
            bestMove: {
                row: bestMove.move.row,
                col: bestMove.move.col
            },
            reason: this.getMoveReason(bestMove.move, gameState),
            confidence: Math.min(100, Math.max(0, bestMove.score)),
            alternatives: scoredMoves.slice(1, 3).map(item => ({
                row: item.move.row,
                col: item.move.col,
                reason: this.getMoveReason(item.move, gameState)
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
            reasons.push(`Ăn ${targetPiece.type}`);
        }
        
        // Center control
        const centerRow = 4, centerCol = 3.5;
        const distanceToCenter = Math.abs(move.row - centerRow) + Math.abs(move.col - centerCol);
        if (distanceToCenter <= 1) {
            reasons.push('Kiểm soát trung tâm');
        }
        
        return reasons.join(', ') || 'Nước đi tốt';
    }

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
        const moves = [];
        const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        
        for (let [dr, dc] of directions) {
            const newRow = row + dr;
            const newCol = col + dc;
            if (this.isValidPosition(newRow, newCol, board)) {
                moves.push({ row: newRow, col: newCol });
            }
        }
        
        return moves;
    }

    isValidPosition(row, col, board) {
        return row >= 0 && row < 9 && col >= 0 && col < 8;
    }

    // Self-play training
    async selfPlayTraining(episodes = 600) {
        console.log(`🎮 Bắt đầu neural network self-play training với ${episodes} episodes...`);
        
        for (let episode = 0; episode < episodes; episode++) {
            const gameHistory = this.simulateGame();
            
            if (gameHistory.length > 1) {
                await this.trainFromGameData(gameHistory);
            }
            
            if (episode % 50 === 0) {
                console.log(`📊 Episode ${episode}/${episodes} completed`);
            }
        }
        
        console.log('🎉 Neural network training hoàn thành!');
    }

    simulateGame() {
        const gameHistory = [];
        let gameState = this.createInitialGameState();
        
        for (let turn = 0; turn < 30; turn++) {
            const validMoves = this.getValidMoves(gameState);
            
            if (validMoves.length === 0) break;
            
            // Random action for training
            const action = validMoves[Math.floor(Math.random() * validMoves.length)];
            const nextState = this.simulateMove(gameState, action);
            
            gameHistory.push({
                ...gameState,
                action: action,
                validMoves: validMoves
            });
            
            gameState = nextState;
        }
        
        return gameHistory;
    }

    createInitialGameState() {
        return {
            board: Array(9).fill().map(() => Array(8).fill(null)),
            playerXe: { row: 4, col: 3, type: 'xe', isEnemy: false },
            enemyPieces: [
                { row: 2, col: 2, type: 'tot', isEnemy: true },
                { row: 2, col: 5, type: 'phao', isEnemy: true }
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

module.exports = NeuralChessAI; 