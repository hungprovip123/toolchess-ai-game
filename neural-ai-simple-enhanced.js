// ENHANCED Simple Neural AI với improved safety logic và Fire Blast strategy
const fs = require('fs');
const SmartScenarioGenerator = require('./smart-scenarios');

class EnhancedSimpleNeuralChessAI {
    constructor() {
        this.modelPath = './enhanced-neural-model.json';
        this.weights = this.initializeWeights();
        this.learningRate = 0.001;
        this.trainingData = [];
        this.scenarioGenerator = new SmartScenarioGenerator();
        
        this.pieceValues = {
            'xe': 60,
            'xe-dich': 36,
            'phao': 45,
            'tuong': 35,
            'tuong-dich': 100, // HIGH VALUE for Fire Mode activation
            'si': 25,
            'ma': 25,
            'tot': 15
        };
        
        this.loadModel();
    }

    // Enhanced safety evaluation - NEVER move to defended positions
    evaluateMoveSafety(move, gameState) {
        const { row, col } = move;
        
        // CRITICAL SAFETY CHECK: Is position defended by enemies?
        if (this.isPositionDefended(row, col, gameState.enemyPieces, gameState.board)) {
            console.log(`🚫 BLOCKED MOVE: (${row},${col}) is defended by enemy - DISQUALIFIED`);
            return -10000; // Immediate disqualification
        }
        
        // Check if target piece is defended before capturing
        const targetPiece = gameState.board[row][col];
        if (targetPiece && targetPiece.isEnemy) {
            if (this.isPieceDefended(row, col, gameState.enemyPieces, gameState.board)) {
                console.log(`🚫 PROTECTED TARGET: ${targetPiece.type} at (${row},${col}) is defended - AVOID`);
                return -5000; // Don't capture defended pieces
            }
        }
        
        return 0; // Safe to proceed
    }

    // ULTRA-ENHANCED move evaluation cho 2000+ điểm
    evaluateMove(move, gameState) {
        let score = 0;
        const { row, col } = move;
        
        // PRIORITY 1: SAFETY - Never move to dangerous positions
        const safetyScore = this.evaluateMoveSafety(move, gameState);
        if (safetyScore < 0) {
            return safetyScore; // Return immediately if unsafe
        }
        
        // PRIORITY 2: 2000+ POINT STRATEGY - Massive scoring opportunities
        const megaScoreBonus = this.evaluate2000PlusStrategy(move, gameState);
        score += megaScoreBonus;
        
        // PRIORITY 3: FIRE BLAST STRATEGY (Enhanced for max points)
        const fireBlastScore = this.evaluateFireBlastPotential(move, gameState);
        score += fireBlastScore;
        
        // PRIORITY 4: CAPTURE EVALUATION (Enhanced for combo scoring)
        const captureScore = this.evaluateCaptureOpportunity(move, gameState);
        score += captureScore;
        
        // PRIORITY 5: POSITIONAL ADVANTAGES (Survival bonus)
        const positionalScore = this.evaluatePositionalAdvantage(move, gameState);
        score += positionalScore;
        
        // PRIORITY 6: ESCAPE ROUTES (Enhanced survival)
        const mobilityScore = this.evaluateMobility(move, gameState);
        score += mobilityScore;
        
        // PRIORITY 7: COMBO MULTIPLIER (Chain reactions)
        const comboMultiplier = this.evaluateComboMultiplier(move, gameState);
        score = Math.round(score * comboMultiplier);
        
        console.log(`📊 Move (${row},${col}) evaluation: Safety=${safetyScore}, MegaScore=${megaScoreBonus}, FireBlast=${fireBlastScore}, Capture=${captureScore}, Position=${positionalScore}, Mobility=${mobilityScore}, Combo=${comboMultiplier}x, TOTAL=${score}`);
        
        return score;
    }

    // NEW: 2000+ Point Strategy Evaluation
    evaluate2000PlusStrategy(move, gameState) {
        let megaScore = 0;
        const { row, col } = move;
        
        // MEGA STRATEGY 1: Hunt for multiple Tuong-dich (Fire Mode chains)
        const tuongDichCount = gameState.enemyPieces.filter(p => p.type === 'tuong-dich').length;
        if (tuongDichCount >= 2) {
            // Tìm vị trí có thể ăn nhiều Tướng địch trong sequence
            const tuongDichInRange = this.countTuongDichInRange(row, col, gameState);
            megaScore += tuongDichInRange * 8000; // Massive bonus cho multiple Fire Mode
            console.log(`🔥🔥 MEGA FIRE CHAIN: ${tuongDichInRange} Tướng địch in range → +${tuongDichInRange * 8000} points`);
        }
        
        // MEGA STRATEGY 2: High-density enemy zones (maximize Fire Blast)
        const enemyDensity = this.calculateEnemyDensityAroundPosition(row, col, gameState);
        if (enemyDensity >= 5) {
            megaScore += enemyDensity * 1000; // 1000 per enemy in blast radius
            console.log(`💥 HIGH DENSITY ZONE: ${enemyDensity} enemies → +${enemyDensity * 1000} points`);
        }
        
        // MEGA STRATEGY 3: Perfect Fire Blast alignment (all 4 directions have targets)
        const perfectAlignment = this.checkPerfectFireBlastAlignment(row, col, gameState);
        if (perfectAlignment.score >= 200) { // High total value
            megaScore += 5000; // Perfect alignment bonus
            console.log(`🎯 PERFECT FIRE ALIGNMENT: ${perfectAlignment.score} value → +5000 bonus`);
        }
        
        // MEGA STRATEGY 4: Chain reaction potential (Fire Blast → more Fire opportunities)
        const chainReactionBonus = this.evaluateChainReactionPotential(move, gameState);
        megaScore += chainReactionBonus;
        
        return megaScore;
    }

    // NEW: Count Tuong-dich in attack range from position
    countTuongDichInRange(row, col, gameState) {
        let count = 0;
        const attackRange = 3; // Can reach within 3 moves
        
        for (let enemy of gameState.enemyPieces) {
            if (enemy.type === 'tuong-dich') {
                const distance = Math.abs(enemy.row - row) + Math.abs(enemy.col - col);
                if (distance <= attackRange) {
                    count++;
                }
            }
        }
        
        return count;
    }

    // NEW: Calculate enemy density around position (for Fire Blast)
    calculateEnemyDensityAroundPosition(row, col, gameState) {
        let density = 0;
        const fireBlastAnalysis = this.analyzeFireBlastFromPosition(row, col, gameState.board);
        
        // Count all enemies in Fire Blast paths
        for (let direction of fireBlastAnalysis.directions) {
            density += direction.targets.length;
        }
        
        return density;
    }

    // NEW: Check perfect Fire Blast alignment (all 4 directions)
    checkPerfectFireBlastAlignment(row, col, gameState) {
        const analysis = this.analyzeFireBlastFromPosition(row, col, gameState.board);
        
        let totalValue = 0;
        let directionsWithTargets = 0;
        
        for (let direction of analysis.directions) {
            if (direction.targets.length > 0) {
                directionsWithTargets++;
                totalValue += direction.targets.reduce((sum, t) => sum + t.value, 0);
            }
        }
        
        return {
            directions: directionsWithTargets,
            score: totalValue,
            isPerfect: directionsWithTargets === 4
        };
    }

    // NEW: Evaluate chain reaction potential
    evaluateChainReactionPotential(move, gameState) {
        let chainBonus = 0;
        
        // After this move, how many more Fire opportunities will be created?
        const futureFireOpportunities = this.countFutureFireOpportunities(move, gameState);
        chainBonus += futureFireOpportunities * 2000;
        
        if (futureFireOpportunities >= 2) {
            console.log(`⛓️ CHAIN REACTION: ${futureFireOpportunities} future Fire opportunities → +${chainBonus} points`);
        }
        
        return chainBonus;
    }

    // NEW: Count future Fire opportunities after this move
    countFutureFireOpportunities(move, gameState) {
        // Simulate board after move
        const simulatedState = JSON.parse(JSON.stringify(gameState));
        simulatedState.playerXe = { row: move.row, col: move.col, type: 'xe' };
        
        // Count how many Tuong-dich are still available after this move
        let remainingTuongDich = simulatedState.enemyPieces.filter(p => 
            p.type === 'tuong-dich' && !(p.row === move.row && p.col === move.col)
        ).length;
        
        return remainingTuongDich;
    }

    // NEW: Combo multiplier based on game state
    evaluateComboMultiplier(move, gameState) {
        let multiplier = 1.0;
        
        // Higher multiplier if many enemies present (more scoring potential)
        const enemyCount = gameState.enemyPieces.length;
        if (enemyCount >= 8) {
            multiplier += 0.5; // 1.5x multiplier
        } else if (enemyCount >= 5) {
            multiplier += 0.3; // 1.3x multiplier
        }
        
        // Higher multiplier for late game survival
        if (gameState.turnCount >= 50) {
            multiplier += 0.4; // Survival bonus
        }
        
        // Higher multiplier if Fire Mode is available
        const hasTuongDich = gameState.enemyPieces.some(p => p.type === 'tuong-dich');
        if (hasTuongDich) {
            multiplier += 0.2; // Fire potential bonus
        }
        
        return Math.min(2.0, multiplier); // Cap at 2x
    }

    // NEW: Evaluate Fire Blast potential after this move
    evaluateFireBlastPotential(move, gameState) {
        const { row, col } = move;
        let score = 0;
        
        // Simulate Fire Blast from this position
        const fireBlastAnalysis = this.analyzeFireBlastFromPosition(row, col, gameState.board);
        
        if (fireBlastAnalysis.totalEnemies > 0) {
            // High bonus for positions that can burn many enemies
            const fireBlastBonus = fireBlastAnalysis.totalValue * 50; // 50x multiplier
            score += fireBlastBonus;
            
            console.log(`🔥 Fire Blast potential at (${row},${col}): ${fireBlastAnalysis.totalEnemies} enemies, ${fireBlastAnalysis.totalValue} value, bonus: ${fireBlastBonus}`);
            
            // Extra bonus if we can hit high-value targets
            if (fireBlastAnalysis.hasHighValueTargets) {
                score += 1000;
                console.log(`🎯 HIGH VALUE Fire Blast targets detected! +1000 bonus`);
            }
        }
        
        return score;
    }

    // NEW: Analyze Fire Blast opportunities from a position
    analyzeFireBlastFromPosition(row, col, board) {
        const analysis = {
            totalEnemies: 0,
            totalValue: 0,
            hasHighValueTargets: false,
            directions: []
        };
        
        const directions = [
            { dr: -1, dc: 0, name: 'UP' },
            { dr: 1, dc: 0, name: 'DOWN' },
            { dr: 0, dc: -1, name: 'LEFT' },
            { dr: 0, dc: 1, name: 'RIGHT' }
        ];
        
        for (const direction of directions) {
            const directionTargets = [];
            let currentRow = row + direction.dr;
            let currentCol = col + direction.dc;
            
            while (currentRow >= 0 && currentRow < 9 && currentCol >= 0 && currentCol < 8) {
                const piece = board[currentRow][currentCol];
                
                if (piece && piece.isEnemy) {
                    const value = this.pieceValues[piece.type] || 10;
                    directionTargets.push({
                        type: piece.type,
                        value: value
                    });
                    
                    analysis.totalValue += value;
                    
                    // Check for high-value targets
                    if (value >= 45) { // Phao, Xe-dich, Tuong-dich
                        analysis.hasHighValueTargets = true;
                    }
                }
                
                currentRow += direction.dr;
                currentCol += direction.dc;
            }
            
            analysis.directions.push({
                name: direction.name,
                targets: directionTargets
            });
            analysis.totalEnemies += directionTargets.length;
        }
        
        return analysis;
    }

    // Enhanced capture evaluation
    evaluateCaptureOpportunity(move, gameState) {
        const { row, col } = move;
        
        // Check if there's an enemy piece at the target position
        let targetPiece = null;
        if (gameState.board && gameState.board[row] && gameState.board[row][col]) {
            targetPiece = gameState.board[row][col];
        } else {
            // Check in enemyPieces array as fallback
            targetPiece = gameState.enemyPieces.find(piece => 
                piece.row === row && piece.col === col
            );
        }
        
        if (!targetPiece || !targetPiece.isEnemy) {
            return 0; // No capture opportunity
        }
        
        const pieceValue = this.pieceValues[targetPiece.type] || 10;
        let captureScore = pieceValue * 100; // Base capture value
        
        // MASSIVE bonus for capturing Tuong-dich (activates Fire Mode)
        if (targetPiece.type === 'tuong-dich') {
            captureScore += 5000; // Fire mode activation bonus
            console.log(`🔥 FIRE MODE ACTIVATION TARGET: Tuong-dich worth ${pieceValue} + 5000 Fire bonus`);
        }
        
        console.log(`🎯 Capture opportunity: ${targetPiece.type} worth ${captureScore} points`);
        return captureScore;
    }

    // Enhanced positional evaluation
    evaluatePositionalAdvantage(move, gameState) {
        const { row, col } = move;
        let score = 0;
        
        // Center control bonus
        const centerRow = 4, centerCol = 3.5;
        const distanceToCenter = Math.abs(row - centerRow) + Math.abs(col - centerCol);
        if (distanceToCenter <= 2) {
            score += (3 - distanceToCenter) * 50; // Higher bonus for closer to center
        }
        
        // Avoid edges and corners
        if ((row === 0 || row === 8) && (col === 0 || col === 7)) {
            score -= 200; // Corner penalty
        } else if (row === 0 || row === 8 || col === 0 || col === 7) {
            score -= 100; // Edge penalty
        }
        
        return score;
    }

    // Enhanced mobility evaluation
    evaluateMobility(move, gameState) {
        // Simulate position after move
        const testState = {
            ...gameState,
            playerXe: { row: move.row, col: move.col, type: 'xe' }
        };
        
        const escapeRoutes = this.getValidMoves(testState).length;
        return escapeRoutes * 30; // 30 points per escape route
    }

    // Enhanced safety methods
    isPositionDefended(row, col, enemyPieces, board) {
        if (!enemyPieces) return false;
        
        for (let enemy of enemyPieces) {
            const enemyMoves = this.getEnemyValidMoves(enemy, board);
            const canAttack = enemyMoves.some(move => 
                move.row === row && move.col === col
            );
            
            if (canAttack) {
                console.log(`⚠️ POSITION DEFENDED: ${enemy.type} at (${enemy.row}, ${enemy.col}) can attack (${row}, ${col})`);
                return true;
            }
        }
        
        return false;
    }

    isPieceDefended(row, col, enemyPieces, board) {
        if (!enemyPieces) return false;
        
        // Check if any other enemy piece can defend this position
        for (let defender of enemyPieces) {
            // Skip the piece at the target position itself
            if (defender.row === row && defender.col === col) continue;
            
            const defenderMoves = this.getEnemyValidMoves(defender, board);
            const canDefend = defenderMoves.some(move => 
                move.row === row && move.col === col
            );
            
            if (canDefend) {
                console.log(`🛡️ PIECE DEFENDED: ${defender.type} at (${defender.row}, ${defender.col}) can defend (${row}, ${col})`);
                return true;
            }
        }
        
        return false;
    }

    // Main analysis method - same interface as original
    async analyzeGameState(gameState) {
        const { validMoves } = gameState;
        
        if (!validMoves || validMoves.length === 0) {
            return {
                bestMove: null,
                reason: 'Không có nước đi hợp lệ',
                confidence: 0
            };
        }

        console.log(`🧠 ENHANCED AI analyzing ${validMoves.length} valid moves...`);

        try {
            // Evaluate all moves with enhanced logic
            const scoredMoves = validMoves.map(move => ({
                move: move,
                score: this.evaluateMove(move, gameState)
            }));

            // Sort by score (highest first)
            scoredMoves.sort((a, b) => b.score - a.score);
            
            const bestMove = scoredMoves[0];
            
            // Enhanced confidence calculation
            let confidence = this.calculateEnhancedConfidence(bestMove, scoredMoves, gameState);
            
            // Safety override - reduce confidence for negative scores
            if (bestMove.score < 0) {
                confidence = Math.max(1, confidence * 0.1);
                console.log(`⚠️ NEGATIVE SCORE: Reducing confidence to ${confidence}%`);
            }

            console.log(`🏆 ENHANCED AI selected: (${bestMove.move.row}, ${bestMove.move.col}) with score ${bestMove.score}, confidence: ${confidence}%`);

            return {
                bestMove: {
                    row: bestMove.move.row,
                    col: bestMove.move.col
                },
                reason: this.getEnhancedMoveReason(bestMove.move, gameState),
                confidence: Math.round(confidence),
                alternatives: scoredMoves.slice(1, 3).map(item => ({
                    row: item.move.row,
                    col: item.move.col,
                    reason: this.getEnhancedMoveReason(item.move, gameState)
                }))
            };
        } catch (error) {
            console.error('❌ Enhanced AI error:', error);
            return this.getFallbackSuggestion(validMoves, gameState);
        }
    }

    calculateEnhancedConfidence(bestMove, allMoves, gameState) {
        let confidence = Math.max(10, Math.min(100, bestMove.score / 50));
        
        // Bonus confidence for safe captures
        const targetPiece = gameState.board[bestMove.move.row][bestMove.move.col];
        if (targetPiece && targetPiece.isEnemy) {
            confidence += 20; // Capture bonus
            
            if (targetPiece.type === 'tuong-dich') {
                confidence += 30; // Fire mode activation bonus
            }
        }
        
        return Math.max(1, Math.min(100, confidence));
    }

    getEnhancedMoveReason(move, gameState) {
        const reasons = [];
        const { row, col } = move;
        
        // Safety check
        if (!this.isPositionDefended(row, col, gameState.enemyPieces, gameState.board)) {
            reasons.push('✅ An toàn');
        }
        
        // Capture analysis
        const targetPiece = gameState.board[row][col];
        if (targetPiece && targetPiece.isEnemy) {
            const value = this.pieceValues[targetPiece.type] || 0;
            if (targetPiece.type === 'tuong-dich') {
                reasons.push(`🔥 Fire Mode: ${targetPiece.type} (${value}đ)`);
            } else {
                reasons.push(`🎯 Ăn ${targetPiece.type} (${value}đ)`);
            }
        }
        
        // Fire Blast potential
        const fireBlastAnalysis = this.analyzeFireBlastFromPosition(row, col, gameState.board);
        if (fireBlastAnalysis.totalEnemies > 0) {
            reasons.push(`🔥 Fire Blast: ${fireBlastAnalysis.totalEnemies} targets`);
        }
        
        // Center control
        const centerDistance = Math.abs(row - 4) + Math.abs(col - 3.5);
        if (centerDistance <= 2) {
            reasons.push('🎯 Kiểm soát trung tâm');
        }
        
        return reasons.join(', ') || 'Nước đi tốt';
    }

    // Training method với enhanced scenarios
    async selfPlayTraining(episodes = 600) {
        console.log(`🧠 Enhanced AI bắt đầu training với ${episodes} episodes...`);
        
        // Generate enhanced training scenarios
        const scenarios = this.scenarioGenerator.generateChallengingScenarios(episodes);
        
        for (let episode = 0; episode < episodes; episode++) {
            const scenario = scenarios[episode % scenarios.length];
            const gameHistory = this.simulateSmartGame(scenario);
            
            if (gameHistory.length > 0) {
                await this.trainFromGameData(gameHistory);
            }
            
            if (episode % 50 === 0) {
                console.log(`📊 Enhanced Training Episode ${episode}/${episodes} completed`);
            }
        }
        
        console.log('🎉 Enhanced AI training hoàn thành!');
        await this.saveModel();
    }

    // Placeholder methods - implement based on original neural-ai-simple.js
    initializeWeights() {
        return {
            inputWeights: Array(72).fill().map(() => 
                Array(64).fill().map(() => (Math.random() - 0.5) * 0.1)
            ),
            hiddenWeights: Array(64).fill().map(() => 
                Array(32).fill().map(() => (Math.random() - 0.5) * 0.1)
            ),
            outputWeights: Array(32).fill().map(() => 
                Array(72).fill().map(() => (Math.random() - 0.5) * 0.1)
            ),
            inputBias: Array(64).fill().map(() => (Math.random() - 0.5) * 0.1),
            hiddenBias: Array(32).fill().map(() => (Math.random() - 0.5) * 0.1),
            outputBias: Array(72).fill().map(() => (Math.random() - 0.5) * 0.1)
        };
    }

    async loadModel() {
        try {
            if (fs.existsSync(this.modelPath)) {
                const modelData = JSON.parse(fs.readFileSync(this.modelPath, 'utf8'));
                this.weights = modelData.weights || this.initializeWeights();
                console.log('✅ Enhanced neural model loaded');
            } else {
                console.log('🆕 Creating new enhanced neural model');
            }
        } catch (error) {
            console.log('⚠️ Error loading enhanced model, creating new:', error.message);
            this.weights = this.initializeWeights();
        }
    }

    async saveModel() {
        try {
            const modelData = {
                weights: this.weights,
                timestamp: new Date().toISOString(),
                version: 'enhanced-1.0'
            };
            fs.writeFileSync(this.modelPath, JSON.stringify(modelData, null, 2));
            console.log('✅ Enhanced neural model saved');
        } catch (error) {
            console.error('❌ Error saving enhanced model:', error);
        }
    }

    // Additional methods from original (simplified versions)
    getValidMoves(gameState) {
        if (!gameState.playerXe) return [];
        
        const moves = [];
        const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        
        for (let [dr, dc] of directions) {
            let newRow = gameState.playerXe.row + dr;
            let newCol = gameState.playerXe.col + dc;
            
            while (this.isValidPosition(newRow, newCol)) {
                const targetPiece = gameState.board && gameState.board[newRow] && gameState.board[newRow][newCol];
                if (!targetPiece || targetPiece.isEnemy) {
                    moves.push({ row: newRow, col: newCol });
                }
                if (targetPiece) break;
                newRow += dr;
                newCol += dc;
            }
        }
        
        return moves;
    }

    getEnemyValidMoves(piece, board) {
        const moves = [];
        if (!piece) return moves;
        
        switch (piece.type) {
            case 'tot':
                const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
                for (let [dr, dc] of directions) {
                    const newRow = piece.row + dr;
                    const newCol = piece.col + dc;
                    if (this.isValidPosition(newRow, newCol)) {
                        moves.push({ row: newRow, col: newCol });
                    }
                }
                break;
                
            case 'xe-dich':
                // XE ĐỊCH: Di chuyển ngang/dọc không giới hạn (like rook)
                const rookDirections = [[-1, 0], [1, 0], [0, -1], [0, 1]];
                for (let [dr, dc] of rookDirections) {
                    for (let i = 1; i < 9; i++) {
                        const newRow = piece.row + (dr * i);
                        const newCol = piece.col + (dc * i);
                        
                        if (!this.isValidPosition(newRow, newCol)) break;
                        
                        moves.push({ row: newRow, col: newCol });
                        
                        // Stop if blocked by another piece
                        if (board[newRow] && board[newRow][newCol]) {
                            break;
                        }
                    }
                }
                break;
                
            case 'tuong-dich':
                // TƯỚNG ĐỊCH: Di chuyển 1 ô theo mọi hướng
                const kingDirections = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
                for (let [dr, dc] of kingDirections) {
                    const newRow = piece.row + dr;
                    const newCol = piece.col + dc;
                    if (this.isValidPosition(newRow, newCol)) {
                        moves.push({ row: newRow, col: newCol });
                    }
                }
                break;
                
            case 'ma':
                // MÃ: Di chuyển hình chữ L
                const horseJumps = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
                for (let [dr, dc] of horseJumps) {
                    const newRow = piece.row + dr;
                    const newCol = piece.col + dc;
                    if (this.isValidPosition(newRow, newCol)) {
                        moves.push({ row: newRow, col: newCol });
                    }
                }
                break;
                
            case 'phao':
                // PHÁO: Di chuyển như xe nhưng cần nhảy qua 1 quân để tấn công
                const cannonDirections = [[-1, 0], [1, 0], [0, -1], [0, 1]];
                for (let [dr, dc] of cannonDirections) {
                    let foundBlocker = false;
                    
                    for (let i = 1; i < 9; i++) {
                        const newRow = piece.row + (dr * i);
                        const newCol = piece.col + (dc * i);
                        
                        if (!this.isValidPosition(newRow, newCol)) break;
                        
                        if (board[newRow] && board[newRow][newCol]) {
                            if (!foundBlocker) {
                                // First piece = blocker, continue searching for target
                                foundBlocker = true;
                            } else {
                                // Second piece = target, can attack
                                moves.push({ row: newRow, col: newCol });
                                break;
                            }
                        } else if (!foundBlocker) {
                            // Can move to empty space if no blocker yet
                            moves.push({ row: newRow, col: newCol });
                        }
                    }
                }
                break;
                
            case 'si':
                // SĨ: Di chuyển chéo 1 ô
                const advisorMoves = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
                for (let [dr, dc] of advisorMoves) {
                    const newRow = piece.row + dr;
                    const newCol = piece.col + dc;
                    if (this.isValidPosition(newRow, newCol)) {
                        moves.push({ row: newRow, col: newCol });
                    }
                }
                break;
                
            case 'tuong':
                // TƯỚNG: Di chuyển chéo 2 ô (elephant)
                const elephantMoves = [[-2, -2], [-2, 2], [2, -2], [2, 2]];
                for (let [dr, dc] of elephantMoves) {
                    const newRow = piece.row + dr;
                    const newCol = piece.col + dc;
                    // Check if path is not blocked
                    const blockRow = piece.row + dr / 2;
                    const blockCol = piece.col + dc / 2;
                    if (this.isValidPosition(newRow, newCol) && 
                        (!board[blockRow] || !board[blockRow][blockCol])) {
                        moves.push({ row: newRow, col: newCol });
                    }
                }
                break;
        }
        
        return moves;
    }

    isValidPosition(row, col) {
        return row >= 0 && row < 9 && col >= 0 && col < 8;
    }

    getFallbackSuggestion(validMoves, gameState) {
        if (validMoves.length === 0) {
            return { bestMove: null, reason: 'Không có nước đi hợp lệ', confidence: 0 };
        }
        
        const safeMove = validMoves.find(move => 
            !this.isPositionDefended(move.row, move.col, gameState.enemyPieces, gameState.board)
        ) || validMoves[0];
        
        return {
            bestMove: { row: safeMove.row, col: safeMove.col },
            reason: 'Nước đi an toàn',
            confidence: 30
        };
    }

    // Placeholder for training methods
    async trainFromGameData(gameHistory) {
        // Training logic here
        return true;
    }

    simulateSmartGame(scenario) {
        // Game simulation logic here
        return [];
    }
}

module.exports = EnhancedSimpleNeuralChessAI;