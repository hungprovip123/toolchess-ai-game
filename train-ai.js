// Script training tổng hợp cho AI cờ tướng
const MLChessAI = require('./ml-ai');
const SimpleNeuralChessAI = require('./neural-ai-simple');
const GeneticChessAI = require('./genetic-ai');

class AITrainer {
    constructor() {
        this.mlAI = new MLChessAI();
        this.neuralAI = new SimpleNeuralChessAI();
        this.geneticAI = new GeneticChessAI();
        
        this.trainingResults = {
            ml: { success: false, time: 0, accuracy: 0 },
            neural: { success: false, time: 0, accuracy: 0 },
            genetic: { success: false, time: 0, accuracy: 0 }
        };
    }

    // Train tất cả AI
    async trainAllAI() {
        console.log('🚀 Bắt đầu training tất cả AI...\n');
        
        try {
            // 1. Train Q-Learning AI
            console.log('📊 1. Training Q-Learning AI...');
            const mlStartTime = Date.now();
            await this.mlAI.selfPlayTraining(800);
            this.trainingResults.ml.time = (Date.now() - mlStartTime) / 1000;
            this.trainingResults.ml.success = true;
            console.log(`✅ Q-Learning training hoàn thành trong ${this.trainingResults.ml.time.toFixed(2)}s\n`);
            
            // 2. Train Neural Network AI
            console.log('🧠 2. Training Simple Neural Network AI...');
            const neuralStartTime = Date.now();
            await this.neuralAI.selfPlayTraining(600);
            this.trainingResults.neural.time = (Date.now() - neuralStartTime) / 1000;
            this.trainingResults.neural.success = true;
            console.log(`✅ Simple Neural Network training hoàn thành trong ${this.trainingResults.neural.time.toFixed(2)}s\n`);
            
            // 3. Train Genetic Algorithm AI
            console.log('🧬 3. Training Genetic Algorithm AI...');
            const geneticStartTime = Date.now();
            await this.geneticAI.trainGeneticAlgorithm(1000);
            this.trainingResults.genetic.time = (Date.now() - geneticStartTime) / 1000;
            this.trainingResults.genetic.success = true;
            console.log(`✅ Genetic Algorithm training hoàn thành trong ${this.trainingResults.genetic.time.toFixed(2)}s\n`);
            
            // 4. So sánh hiệu suất
            await this.comparePerformance();
            
            // 5. Lưu kết quả
            this.saveTrainingResults();
            
        } catch (error) {
            console.error('❌ Lỗi trong quá trình training:', error);
        }
    }

    // So sánh hiệu suất các AI
    async comparePerformance() {
        console.log('🏆 So sánh hiệu suất các AI...\n');
        
        const testScenarios = this.createTestScenarios();
        const results = {
            ml: { wins: 0, total: 0, avgScore: 0 },
            neural: { wins: 0, total: 0, avgScore: 0 },
            genetic: { wins: 0, total: 0, avgScore: 0 }
        };
        
        for (let scenario of testScenarios) {
            console.log(`🧪 Testing scenario: ${scenario.name}`);
            
            // Test Q-Learning AI
            const mlResult = await this.testAI(this.mlAI, scenario);
            results.ml.total++;
            if (mlResult.win) results.ml.wins++;
            results.ml.avgScore += mlResult.score;
            
            // Test Neural Network AI
            const neuralResult = await this.testAI(this.neuralAI, scenario);
            results.neural.total++;
            if (neuralResult.win) results.neural.wins++;
            results.neural.avgScore += neuralResult.score;
            
            // Test Genetic Algorithm AI
            const geneticResult = await this.testAI(this.geneticAI, scenario);
            results.genetic.total++;
            if (geneticResult.win) results.genetic.wins++;
            results.genetic.avgScore += geneticResult.score;
        }
        
        // Tính trung bình
        for (let aiType in results) {
            if (results[aiType].total > 0) {
                results[aiType].avgScore /= results[aiType].total;
                results[aiType].winRate = (results[aiType].wins / results[aiType].total) * 100;
            }
        }
        
        // Hiển thị kết quả
        console.log('\n📊 Kết quả so sánh:');
        console.log('┌─────────────────┬──────────┬──────────┬──────────┐');
        console.log('│ AI Type         │ Win Rate │ Avg Score│ Time (s) │');
        console.log('├─────────────────┼──────────┼──────────┼──────────┤');
        console.log(`│ Q-Learning      │ ${results.ml.winRate?.toFixed(1) || 0}%     │ ${results.ml.avgScore?.toFixed(1) || 0}     │ ${this.trainingResults.ml.time.toFixed(1)}     │`);
        console.log(`│ Simple Neural    │ ${results.neural.winRate?.toFixed(1) || 0}%     │ ${results.neural.avgScore?.toFixed(1) || 0}     │ ${this.trainingResults.neural.time.toFixed(1)}     │`);
        console.log(`│ Genetic Algo    │ ${results.genetic.winRate?.toFixed(1) || 0}%     │ ${results.genetic.avgScore?.toFixed(1) || 0}     │ ${this.trainingResults.genetic.time.toFixed(1)}     │`);
        console.log('└─────────────────┴──────────┴──────────┴──────────┘\n');
        
        // Tìm AI tốt nhất
        const bestAI = this.findBestAI(results);
        console.log(`🏆 AI tốt nhất: ${bestAI.type} (Win Rate: ${bestAI.winRate.toFixed(1)}%, Avg Score: ${bestAI.avgScore.toFixed(1)})`);
        
        return results;
    }

    // Test một AI trên scenario
    async testAI(ai, scenario) {
        let gameState = JSON.parse(JSON.stringify(scenario.initialState));
        let score = 0;
        let turns = 0;
        let win = false;
        
        for (let turn = 0; turn < scenario.maxTurns; turn++) {
            const validMoves = this.getValidMoves(gameState);
            
            if (validMoves.length === 0) break;
            
            // Lấy gợi ý từ AI
            const suggestion = await ai.analyzeGameState({
                ...gameState,
                validMoves: validMoves
            });
            
            if (!suggestion.bestMove) break;
            
            // Thực hiện move
            gameState = this.simulateMove(gameState, suggestion.bestMove);
            score += suggestion.confidence || 0;
            turns++;
            
            // Kiểm tra kết thúc
            if (this.isGameOver(gameState)) {
                win = !this.isInCheck(gameState);
                break;
            }
        }
        
        return { win, score, turns };
    }

    // Tạo test scenarios
    createTestScenarios() {
        return [
            {
                name: 'Survival Test',
                initialState: {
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
                },
                maxTurns: 20
            },
            {
                name: 'Capture Test',
                initialState: {
                    board: Array(9).fill().map(() => Array(8).fill(null)),
                    playerXe: { row: 4, col: 3, type: 'xe', isEnemy: false },
                    enemyPieces: [
                        { row: 4, col: 5, type: 'phao', isEnemy: true },
                        { row: 6, col: 3, type: 'tot', isEnemy: true }
                    ],
                    validMoves: [],
                    dangerZones: [],
                    turnCount: 0,
                    score: 0
                },
                maxTurns: 15
            },
            {
                name: 'Center Control Test',
                initialState: {
                    board: Array(9).fill().map(() => Array(8).fill(null)),
                    playerXe: { row: 0, col: 0, type: 'xe', isEnemy: false },
                    enemyPieces: [
                        { row: 4, col: 4, type: 'tot', isEnemy: true },
                        { row: 8, col: 7, type: 'phao', isEnemy: true }
                    ],
                    validMoves: [],
                    dangerZones: [],
                    turnCount: 0,
                    score: 0
                },
                maxTurns: 25
            }
        ];
    }

    // Tìm AI tốt nhất
    findBestAI(results) {
        let bestAI = null;
        let bestScore = -1;
        
        for (let aiType in results) {
            const result = results[aiType];
            const combinedScore = (result.winRate || 0) * 0.7 + (result.avgScore || 0) * 0.3;
            
            if (combinedScore > bestScore) {
                bestScore = combinedScore;
                bestAI = {
                    type: aiType,
                    winRate: result.winRate || 0,
                    avgScore: result.avgScore || 0
                };
            }
        }
        
        return bestAI;
    }

    // Lưu kết quả training
    saveTrainingResults() {
        const results = {
            timestamp: new Date().toISOString(),
            trainingResults: this.trainingResults,
            summary: {
                totalTrainingTime: Object.values(this.trainingResults).reduce((sum, result) => sum + result.time, 0),
                successfulModels: Object.values(this.trainingResults).filter(result => result.success).length
            }
        };
        
        try {
            const fs = require('fs');
            fs.writeFileSync('./training-results.json', JSON.stringify(results, null, 2));
            console.log('✅ Kết quả training đã được lưu vào training-results.json');
        } catch (error) {
            console.error('❌ Lỗi lưu kết quả training:', error);
        }
    }

    // Helper methods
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

    simulateMove(gameState, move) {
        const newState = JSON.parse(JSON.stringify(gameState));
        
        if (newState.playerXe) {
            newState.playerXe.row = move.row;
            newState.playerXe.col = move.col;
        }
        
        newState.turnCount++;
        return newState;
    }

    isValidPosition(row, col, board) {
        return row >= 0 && row < 9 && col >= 0 && col < 8;
    }

    isGameOver(gameState) {
        return this.isInCheck(gameState) || gameState.turnCount >= 50;
    }

    isInCheck(gameState) {
        if (!gameState.playerXe) return false;
        return this.isPositionUnderAttack(
            gameState.playerXe.row,
            gameState.playerXe.col,
            gameState.enemyPieces,
            gameState.board
        );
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
}

// Chạy training nếu được gọi trực tiếp
if (require.main === module) {
    const trainer = new AITrainer();
    trainer.trainAllAI().then(() => {
        console.log('🎉 Training hoàn thành!');
        process.exit(0);
    }).catch(error => {
        console.error('❌ Lỗi training:', error);
        process.exit(1);
    });
}

module.exports = AITrainer; 