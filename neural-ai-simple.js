// Neural Network AI đơn giản không dùng TensorFlow
const fs = require('fs');
const SmartScenarioGenerator = require('./smart-scenarios');

class SimpleNeuralChessAI {
    constructor() {
        this.modelPath = './simple-neural-model.json';
        this.weights = this.initializeWeights();
        this.learningRate = 0.001;
        this.trainingData = [];
        this.scenarioGenerator = new SmartScenarioGenerator();
        
        this.loadModel();
    }

    // Khởi tạo weights đơn giản
    initializeWeights() {
        return {
            // Input layer weights (72 inputs -> 64 hidden)
            inputWeights: Array(72).fill().map(() => 
                Array(64).fill().map(() => (Math.random() - 0.5) * 0.1)
            ),
            // Hidden layer weights (64 -> 32)
            hiddenWeights: Array(64).fill().map(() => 
                Array(32).fill().map(() => (Math.random() - 0.5) * 0.1)
            ),
            // Output layer weights (32 -> 72 outputs)
            outputWeights: Array(32).fill().map(() => 
                Array(72).fill().map(() => (Math.random() - 0.5) * 0.1)
            ),
            // Biases
            inputBias: Array(64).fill().map(() => (Math.random() - 0.5) * 0.1),
            hiddenBias: Array(32).fill().map(() => (Math.random() - 0.5) * 0.1),
            outputBias: Array(72).fill().map(() => (Math.random() - 0.5) * 0.1)
        };
    }

    // Activation function (ReLU)
    relu(x) {
        return Math.max(0, x);
    }

    // Softmax function
    softmax(x) {
        const max = Math.max(...x);
        const exp = x.map(val => Math.exp(val - max));
        const sum = exp.reduce((a, b) => a + b, 0);
        return exp.map(val => val / sum);
    }

    // Forward propagation
    forward(input) {
        // Input layer -> Hidden layer 1
        const hidden1 = [];
        for (let i = 0; i < 64; i++) {
            let sum = this.weights.inputBias[i];
            for (let j = 0; j < 72; j++) {
                sum += input[j] * this.weights.inputWeights[j][i];
            }
            hidden1.push(this.relu(sum));
        }

        // Hidden layer 1 -> Hidden layer 2
        const hidden2 = [];
        for (let i = 0; i < 32; i++) {
            let sum = this.weights.hiddenBias[i];
            for (let j = 0; j < 64; j++) {
                sum += hidden1[j] * this.weights.hiddenWeights[j][i];
            }
            hidden2.push(this.relu(sum));
        }

        // Hidden layer 2 -> Output layer
        const output = [];
        for (let i = 0; i < 72; i++) {
            let sum = this.weights.outputBias[i];
            for (let j = 0; j < 32; j++) {
                sum += hidden2[j] * this.weights.outputWeights[j][i];
            }
            output.push(sum);
        }

        return this.softmax(output);
    }

    // Encode game state
    encodeGameState(gameState) {
        const { board, playerXe, enemyPieces } = gameState;
        const input = new Array(72).fill(0);
        
        // Encode board state
        for (let row = 0; row < 9; row++) {
            for (let col = 0; col < 8; col++) {
                const index = row * 8 + col;
                const piece = board[row][col];
                
                if (piece) {
                    const pieceEncoding = this.encodePiece(piece);
                    input[index] = pieceEncoding;
                }
            }
        }
        
        return input;
    }

    // Encode piece
    encodePiece(piece) {
        const pieceValues = {
            'xe': 1, 'phao': 2, 'tuong': 3, 'si': 4, 'tot': 5
        };
        
        const baseValue = pieceValues[piece.type] || 0;
        return piece.isEnemy ? baseValue + 5 : baseValue;
    }

    // Encode valid moves
    encodeValidMoves(validMoves) {
        const output = new Array(72).fill(0);
        
        for (let move of validMoves) {
            const index = move.row * 8 + move.col;
            output[index] = 1;
        }
        
        return output;
    }

    // Decode model output
    decodeModelOutput(output, validMoves) {
        const moveScores = [];
        
        for (let move of validMoves) {
            const index = move.row * 8 + move.col;
            moveScores.push({
                move: move,
                score: output[index]
            });
        }
        
        moveScores.sort((a, b) => b.score - a.score);
        return moveScores;
    }

    // Simple backpropagation
    train(input, target) {
        // Forward pass
        const hidden1 = [];
        for (let i = 0; i < 64; i++) {
            let sum = this.weights.inputBias[i];
            for (let j = 0; j < 72; j++) {
                sum += input[j] * this.weights.inputWeights[j][i];
            }
            hidden1.push(this.relu(sum));
        }

        const hidden2 = [];
        for (let i = 0; i < 32; i++) {
            let sum = this.weights.hiddenBias[i];
            for (let j = 0; j < 64; j++) {
                sum += hidden1[j] * this.weights.hiddenWeights[j][i];
            }
            hidden2.push(this.relu(sum));
        }

        const output = [];
        for (let i = 0; i < 72; i++) {
            let sum = this.weights.outputBias[i];
            for (let j = 0; j < 32; j++) {
                sum += hidden2[j] * this.weights.outputWeights[j][i];
            }
            output.push(sum);
        }

        const softmaxOutput = this.softmax(output);

        // Calculate loss (cross-entropy)
        let loss = 0;
        for (let i = 0; i < 72; i++) {
            if (target[i] > 0) {
                loss -= target[i] * Math.log(softmaxOutput[i] + 1e-8);
            }
        }

        // Simple gradient descent update
        for (let i = 0; i < 72; i++) {
            const error = softmaxOutput[i] - target[i];
            this.weights.outputBias[i] -= this.learningRate * error;
            
            for (let j = 0; j < 32; j++) {
                this.weights.outputWeights[j][i] -= this.learningRate * error * hidden2[j];
            }
        }

        return loss;
    }

    // Train from game data
    async trainFromGameData(gameHistory) {
        console.log('🧠 Bắt đầu train simple neural network...');
        
        if (gameHistory.length === 0) {
            console.log('⚠️ Không có game data để train');
            return;
        }
        
        let totalLoss = 0;
        let trainingCount = 0;
        
        for (let i = 0; i < gameHistory.length - 1; i++) {
            const currentState = gameHistory[i];
            const nextState = gameHistory[i + 1];
            
            if (currentState.action && nextState.validMoves) {
                const input = this.encodeGameState(currentState);
                const target = this.encodeValidMoves(nextState.validMoves);
                
                const loss = this.train(input, target);
                totalLoss += loss;
                trainingCount++;
            }
        }
        
        if (trainingCount > 0) {
            console.log(`📊 Average loss: ${(totalLoss / trainingCount).toFixed(4)}`);
        }
        
        console.log('✅ Simple neural network training hoàn thành');
        this.saveModel();
    }

    // Smart self-play training với challenging scenarios
    async selfPlayTraining(episodes = 600) {
        console.log(`🎮 Bắt đầu smart neural network training với ${episodes} episodes...`);
        
        // Generate progressive curriculum
        const curriculum = this.scenarioGenerator.generateProgressiveCurriculum();
        console.log(`📚 Generated ${curriculum.length} challenging scenarios`);
        
        for (let episode = 0; episode < episodes; episode++) {
            // Use smart scenarios for training
            const scenario = curriculum[episode % curriculum.length];
            const gameHistory = this.simulateSmartGame(scenario);
            
            if (gameHistory.length > 1) {
                await this.trainFromGameData(gameHistory);
            }
            
            if (episode % 50 === 0) {
                const progress = ((episode / episodes) * 100).toFixed(1);
                console.log(`📊 Episode ${episode}/${episodes} (${progress}%) - Pattern: ${scenario.pattern}, Difficulty: ${scenario.difficulty}`);
            }
        }
        
        console.log('🎉 Smart neural network training hoàn thành!');
    }

    // Analyze game state với intelligent move generation  
    async analyzeGameState(gameState) {
        console.log('🤖 AI analyzing game state...');
        console.log('📋 GameState:', {
            playerXe: gameState.playerXe,
            enemyPieces: gameState.enemyPieces?.length || 0,
            boardSize: gameState.board ? `${gameState.board.length}x${gameState.board[0]?.length}` : 'undefined'
        });
        
        // Generate valid moves if not provided
        let validMoves = gameState.validMoves;
        if (!validMoves || validMoves.length === 0) {
            console.log('🔄 Generating valid moves...');
            validMoves = this.getValidMoves(gameState);
        }
        
        if (!validMoves || validMoves.length === 0) {
            console.log('❌ No valid moves found');
            return {
                bestMove: null,
                reason: 'Không có nước đi hợp lệ',
                confidence: 0
            };
        }

        console.log(`✅ Found ${validMoves.length} valid moves`);

        // DEBUG: Check if we're going to fallback mode incorrectly
        console.log(`🔍 ANALYZING ${validMoves.length} MOVES FOR CAPTURES...`);
        
        // Count capture opportunities
        let captureCount = 0;
        for (let move of validMoves) {
            const targetPiece = gameState.board && gameState.board[move.row] && gameState.board[move.row][move.col];
            if (targetPiece && targetPiece.isEnemy) {
                captureCount++;
                console.log(`🎯 CAPTURE OPPORTUNITY: ${targetPiece.type} at (${move.row}, ${move.col})`);
            }
        }
        console.log(`📊 TOTAL CAPTURE OPPORTUNITIES: ${captureCount}`);

        // 🦁 HUNTING ALGORITHM: Become a smart predator!
        console.log(`🔍 DEBUG: captureCount = ${captureCount}, condition = ${captureCount > 0}`);
        if (captureCount > 0) {
            console.log(`\n🦁 PREDATOR MODE ACTIVATED: Hunting ${captureCount} prey...`);
            
            const huntResult = this.executeHuntingAlgorithm(validMoves, gameState);
            console.log(`🔍 DEBUG: huntResult =`, huntResult);
            if (huntResult.success) {
                console.log(`🏹 HUNT SUCCESSFUL: Target acquired!`);
                return huntResult.suggestion;
            } else {
                console.log(`🛡️ NO SAFE PREY: Switching to survival mode...`);
                console.log(`🔍 DEBUG: Hunt failed, reason: ${huntResult.reason || 'unknown'}`);
                // Continue to normal analysis if no safe hunts
            }
        }

        try {
            // Simple scoring based on game logic rather than neural network for debugging
            const scoredMoves = validMoves.map(move => {
                let score = 0;
                
                // AGGRESSIVE CAPTURE PRIORITY with piece values
                const targetPiece = gameState.board && gameState.board[move.row] && gameState.board[move.row][move.col];
                if (targetPiece && targetPiece.isEnemy) {
                    const captureValue = this.getPieceValue(targetPiece.type);
                    score += captureValue;
                    console.log(`🎯 AGGRESSIVE CAPTURE: ${targetPiece.type} worth ${captureValue} points at (${move.row}, ${move.col})`);
                }
                
                // IMMEDIATE SAFETY CHECK - only current board threats (no future piece spawns)
                console.log(`\n🛡️ IMMEDIATE SAFETY CHECK for (${move.row}, ${move.col})...`);
                
                const immediateThreats = this.findImmediateThreats(move.row, move.col, gameState.enemyPieces, gameState.board);
                const escapeRoutes = this.countEscapeRoutes(move, gameState);
                
                console.log(`🔍 Immediate threats: ${immediateThreats.length}`);
                console.log(`🚪 Escape routes available: ${escapeRoutes}`);
                
                // CRITICAL: Check if target piece is ISOLATED (not defended by other pieces)
                const isTargetIsolated = targetPiece ? 
                    this.isPieceIsolated(move.row, move.col, gameState.enemyPieces, gameState.board) : 
                    true;
                
                console.log(`🧪 MOVE ANALYSIS (${move.row}, ${move.col}): Target=${targetPiece?.type || 'empty'}, Isolated=${isTargetIsolated}`);
                
                if (targetPiece) {
                    console.log(`🎯 FOUND CAPTURE TARGET: ${targetPiece.type} at (${move.row}, ${move.col})`);
                    console.log(`   📋 Isolation status: ${isTargetIsolated ? '🏹 ISOLATED (can capture safely)' : '🛡️ DEFENDED (risky capture)'}`);
                }

                if (immediateThreats.length > 0) {
                    // Check if it's a worthy capture despite threats
                    const captureWorth = targetPiece ? this.getPieceValue(targetPiece.type) : 0;
                    const isCapturingGeneral = targetPiece && targetPiece.type === 'tuong-dich';
                    
                    console.log(`🎯 TARGET ANALYSIS: ${targetPiece?.type || 'empty'} - Isolated: ${isTargetIsolated}, Worth: ${captureWorth}, Threats: ${immediateThreats.length}`);
                    
                    if (isCapturingGeneral) {
                        // SPECIAL CASE: Capturing enemy general - EXTREMELY HIGH penalty for safety
                        score -= 3000;
                        console.log(`👑 GENERAL CAPTURE RISK: Extremely dangerous! Penalty: -3000`);
                    } else if (isTargetIsolated && captureWorth > 0) {
                        // SMART CAPTURE: Target is isolated (not defended) - STRONGLY ENCOURAGE
                        score += captureWorth; // ADD full capture value instead of penalty!
                        console.log(`🏹 ISOLATED TARGET: ${targetPiece.type} (${captureWorth}pts) is alone! ENCOURAGE CAPTURE. Bonus: +${captureWorth}`);
                    } else if (captureWorth >= 800) {
                        // High-value but defended capture - moderate penalty
                        score -= 800;
                        console.log(`⚖️ DEFENDED HIGH-VALUE: ${targetPiece?.type || 'empty'} (${captureWorth}pts) is defended! Penalty: -800`);
                    } else {
                        // Low-value or defended - high penalty
                        score -= 1500;
                        console.log(`⚠️ DEFENDED TARGET: ${targetPiece?.type || 'empty'} is protected by other pieces! Penalty: -1500`);
                    }
                    
                    // List all threatening pieces for debugging
                    immediateThreats.forEach(threat => {
                        console.log(`   - ${threat.type} at (${threat.row}, ${threat.col}) can attack!`);
                    });
                } else {
                    // No immediate threats - safe position
                    if (targetPiece) {
                        const captureWorth = this.getPieceValue(targetPiece.type);
                        score += captureWorth + 300; // Bonus for completely safe captures
                        console.log(`✅ SAFE & PROFITABLE: ${targetPiece.type} (${captureWorth}pts) + safety bonus!`);
                    } else {
                        score += 200; // Moderate bonus for safe moves
                        console.log(`✅ SAFE POSITION: No threats, no capture`);
                    }
                }
                
                // Center control bonus
                const centerRow = 4, centerCol = 3.5;
                const distanceToCenter = Math.abs(move.row - centerRow) + Math.abs(move.col - centerCol);
                score += Math.max(0, 50 - distanceToCenter * 10);
                
                return { move, score };
            });
            
            // Sort by score descending
            scoredMoves.sort((a, b) => b.score - a.score);
            
            const bestMove = scoredMoves[0];
            let confidence = Math.max(1, Math.min(100, Math.round(bestMove.score / 10)));
            
            // SMART CONFIDENCE: Consider capture value in confidence calculation
            const bestMoveIsCapture = gameState.board && gameState.board[bestMove.move.row] && gameState.board[bestMove.move.row][bestMove.move.col] && gameState.board[bestMove.move.row][bestMove.move.col].isEnemy;
            
            if (bestMove.score < 0) {
                if (bestMoveIsCapture) {
                    confidence = Math.max(40, Math.round(confidence * 0.6)); // Less reduction for capture moves
                    console.log(`⚠️ RISKY CAPTURE: Reducing confidence to ${confidence}% (capture bonus applied)`);
                } else {
                    confidence = Math.max(1, Math.round(confidence * 0.1)); // 90% reduction for non-captures
                    console.log(`⚠️ NEGATIVE SCORE DETECTED: Reducing confidence to ${confidence}%`);
                }
            } else if (bestMove.score < 200) {
                confidence = Math.max(30, Math.round(confidence * 0.7)); // Less reduction for low scores
                console.log(`⚠️ LOW SCORE DETECTED: Reducing confidence to ${confidence}%`);
            }
            
            console.log(`🏆 Best move: (${bestMove.move.row}, ${bestMove.move.col}) with score ${bestMove.score}, confidence: ${confidence}%`);
            
            // DEBUG: Show what type of move was selected
            if (bestMoveIsCapture) {
                const targetPiece = gameState.board[bestMove.move.row][bestMove.move.col];
                console.log(`🎯 SELECTED CAPTURE MOVE: ${targetPiece.type} at (${bestMove.move.row}, ${bestMove.move.col})`);
            } else {
                console.log(`🛡️ SELECTED SAFE MOVE: (${bestMove.move.row}, ${bestMove.move.col})`);
            }
            
            // CAPTURE-PRIORITY SAFETY CHECK: Lower threshold for capture moves            
            const confidenceThreshold = bestMoveIsCapture ? 50 : 75; // Lower threshold for captures
            
            if (confidence < confidenceThreshold) {
                console.log(`🚫 CONFIDENCE TOO LOW (${confidence}% < ${confidenceThreshold}%): Falling back to safe suggestion`);
                return this.getFallbackSafeSuggestion(validMoves, gameState);
            }
            
            return {
                bestMove: {
                    row: bestMove.move.row,
                    col: bestMove.move.col
                },
                reason: this.getMoveReason(bestMove.move, gameState),
                confidence: confidence,
                alternatives: scoredMoves.slice(1, 3).map(item => ({
                    row: item.move.row,
                    col: item.move.col,
                    reason: this.getMoveReason(item.move, gameState)
                }))
            };
        } catch (error) {
            console.error('❌ Lỗi simple neural network:', error);
            return this.getFallbackSuggestion(validMoves, gameState);
        }
    }

    // Fallback suggestion
    getFallbackSuggestion(validMoves, gameState) {
        if (validMoves.length === 0) {
            return {
                bestMove: null,
                reason: 'Không có nước đi hợp lệ',
                confidence: 0
            };
        }
        
        const scoredMoves = validMoves.map(move => {
            let score = 0;
            
            if (!this.isPositionUnderAttack(move.row, move.col, gameState.enemyPieces, gameState.board)) {
                score += 10;
            }
            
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

    // 🦁 HUNTING ALGORITHM: Smart predator logic
    executeHuntingAlgorithm(validMoves, gameState) {
        console.log(`\n🔍 SCOUTING PHASE: Identifying all prey...`);
        
        // Phase 1: Scout for prey (find all capture opportunities)
        const preyList = [];
        for (let move of validMoves) {
            const targetPiece = gameState.board && gameState.board[move.row] && gameState.board[move.row][move.col];
            if (targetPiece && targetPiece.isEnemy) {
                preyList.push({
                    move: move,
                    prey: targetPiece,
                    huntScore: 0,
                    riskLevel: 0,
                    isIsolated: false
                });
            }
        }
        
        if (preyList.length === 0) {
            return { success: false };
        }
        
        console.log(`👁️ SCOUT REPORT: Found ${preyList.length} potential prey`);
        
        // Phase 2: Analyze each prey (risk vs reward)
        console.log(`\n🧠 ANALYSIS PHASE: Evaluating prey danger levels...`);
        
        for (let hunt of preyList) {
            console.log(`\n🎯 Analyzing prey: ${hunt.prey.type} at (${hunt.move.row}, ${hunt.move.col})`);
            
            // Check if prey is isolated (undefended)
            hunt.isIsolated = this.isPieceIsolated(hunt.move.row, hunt.move.col, gameState.enemyPieces, gameState.board);
            console.log(`   🏹 Isolation: ${hunt.isIsolated ? 'ISOLATED (easy prey)' : 'DEFENDED (risky hunt)'}`);
            
            // Check for FORK opportunities (can attack multiple enemies from this position)
            const forkTargets = this.findForkTargets(hunt.move.row, hunt.move.col, gameState.enemyPieces, gameState.board);
            hunt.forkCount = forkTargets.length;
            console.log(`   🍴 Fork potential: ${hunt.forkCount > 1 ? `CAN FORK ${hunt.forkCount} pieces!` : 'No fork opportunity'}`);
            
            // Calculate hunt score (PURE AGGRESSION - no safety penalty)
            const preyValue = this.getPieceValue(hunt.prey.type);
            hunt.huntScore = preyValue; // Base value
            
            if (hunt.isIsolated) {
                hunt.huntScore += preyValue; // Double score for isolated prey
                console.log(`   🏹 Isolation bonus: +${preyValue}`);
            }
            
            if (hunt.forkCount > 1) {
                const forkBonus = (hunt.forkCount - 1) * 500; // 500 per additional target
                hunt.huntScore += forkBonus;
                console.log(`   🍴 Fork bonus: +${forkBonus} (${hunt.forkCount} targets)`);
            }
            
            // NO SAFETY PENALTY - pure aggression!
            
            console.log(`   📊 Hunt Score: ${hunt.huntScore} (Value: ${preyValue}, Isolation: ${hunt.isIsolated ? preyValue : 0}, Fork: ${hunt.forkCount > 1 ? (hunt.forkCount - 1) * 500 : 0})`);
        }
        
        // Phase 3: Select optimal prey
        console.log(`\n🏹 HUNT SELECTION: Choosing optimal target...`);
        
        // Sort by hunt score (highest first)
        preyList.sort((a, b) => b.huntScore - a.huntScore);
        
        const bestHunt = preyList[0];
        console.log(`\n🏆 OPTIMAL TARGET SELECTED:`);
        console.log(`   🎯 Prey: ${bestHunt.prey.type} at (${bestHunt.move.row}, ${bestHunt.move.col})`);
        console.log(`   📊 Hunt Score: ${bestHunt.huntScore}`);
        console.log(`   🏹 Isolated: ${bestHunt.isIsolated}`);
        console.log(`   🍴 Fork Targets: ${bestHunt.forkCount}`);
        
        // Phase 4: Execute hunt if isolated (PURE AGGRESSION)
        if (bestHunt.isIsolated) {
            console.log(`✅ HUNT APPROVED: Engaging isolated target!`);
            
            // HIGH CONFIDENCE for isolated targets
            const confidence = bestHunt.forkCount > 1 ? 95 : 85;
            
            const forkText = bestHunt.forkCount > 1 ? ` + FORK ${bestHunt.forkCount} targets` : '';
            
            return {
                success: true,
                suggestion: {
                    bestMove: {
                        row: bestHunt.move.row,
                        col: bestHunt.move.col
                    },
                    reason: `🦁 Isolated ${bestHunt.prey.type} (${this.getPieceValue(bestHunt.prey.type)}pts)${forkText}`,
                    confidence: confidence,
                    alternatives: preyList.slice(1, 3).filter(hunt => hunt.isIsolated).map(hunt => ({
                        row: hunt.move.row,
                        col: hunt.move.col,
                        reason: `🎯 ${hunt.prey.type} (${hunt.huntScore}pts)`
                    }))
                }
            };
        } else {
            console.log(`❌ HUNT REJECTED: No isolated prey found (best is defended)`);
            return { success: false, reason: `Best prey is defended - not isolated` };
        }
    }

    // 🍴 FORK DETECTION: Find how many enemy pieces can be attacked from a position
    findForkTargets(hunterRow, hunterCol, enemyPieces, board) {
        console.log(`🍴 FORK CHECK: Checking targets from (${hunterRow}, ${hunterCol})...`);
        
        // Create temporary board with hunter at position
        const tempBoard = JSON.parse(JSON.stringify(board));
        tempBoard[hunterRow][hunterCol] = { type: 'xe', isEnemy: false };
        
        // Find all enemy pieces this position can attack
        const hunterPiece = { type: 'xe', row: hunterRow, col: hunterCol };
        const attackableTargets = this.getEnemyValidMoves(hunterPiece, tempBoard);
        
        const forkTargets = [];
        for (let target of attackableTargets) {
            const enemyPiece = enemyPieces.find(p => p.row === target.row && p.col === target.col);
            if (enemyPiece) {
                forkTargets.push(enemyPiece);
            }
        }
        
        if (forkTargets.length > 1) {
            console.log(`🍴 FORK DETECTED: Can attack ${forkTargets.length} pieces: ${forkTargets.map(p => p.type).join(', ')}`);
        }
        
        return forkTargets;
    }

    // CRITICAL: Check if a piece is ISOLATED (not defended by other enemy pieces)
    isPieceIsolated(targetRow, targetCol, enemyPieces, board) {
        console.log(`🔍 ISOLATION CHECK: Checking if piece at (${targetRow}, ${targetCol}) is isolated...`);
        
        // Find the target piece
        const targetPiece = enemyPieces.find(p => p.row === targetRow && p.col === targetCol);
        if (!targetPiece) {
            console.log(`❌ No enemy piece found at (${targetRow}, ${targetCol})`);
            return true; // No piece to defend
        }
        
        console.log(`🎯 Target piece: ${targetPiece.type} at (${targetRow}, ${targetCol})`);
        
        // Check if any other enemy piece can defend this position
        for (let enemy of enemyPieces) {
            // Skip the target piece itself
            if (enemy.row === targetRow && enemy.col === targetCol) {
                continue;
            }
            
            // Get all valid moves for this defending piece
            const defenderMoves = this.getEnemyValidMoves(enemy, board);
            
            // Check if this defender can attack the target position
            const canDefend = defenderMoves.some(move => 
                move.row === targetRow && move.col === targetCol
            );
            
            if (canDefend) {
                console.log(`🛡️ DEFENDER FOUND: ${enemy.type} at (${enemy.row}, ${enemy.col}) can defend (${targetRow}, ${targetCol})`);
                return false; // Not isolated - has defender
            }
        }
        
        console.log(`🏹 CONFIRMED ISOLATED: No defenders found for (${targetRow}, ${targetCol})`);
        return true; // Isolated - no defenders
    }

    // CRITICAL: Find genuinely safe moves with high confidence (90%+ requirement)
    getFallbackSafeSuggestion(validMoves, gameState) {
        if (!validMoves || validMoves.length === 0) {
            return {
                bestMove: null,
                reason: 'Không có nước đi hợp lệ',
                confidence: 0,
                alternatives: []
            };
        }

        console.log('🛡️ FINDING SAFE FALLBACK MOVES...');
        
        // Find truly safe moves (no immediate threats)
        const safeMoves = [];
        for (let move of validMoves) {
            const isUnderAttack = this.isPositionUnderAttack(move.row, move.col, gameState.enemyPieces, gameState.board);
            if (!isUnderAttack) {
                safeMoves.push(move);
                console.log(`✅ SAFE MOVE FOUND: (${move.row}, ${move.col})`);
            }
        }

        if (safeMoves.length === 0) {
            console.log('⚠️ NO COMPLETELY SAFE MOVES! Using least risky option');
            const move = validMoves[0];
            return {
                bestMove: { row: move.row, col: move.col },
                reason: '🤷 Tình huống khó khăn - chọn ít rủi ro nhất',
                confidence: 10,
                alternatives: []
            };
        }

        // Choose the safe move with most escape routes
        let bestSafeMove = safeMoves[0];
        let maxEscapeRoutes = 0;
        
        for (let move of safeMoves) {
            const escapeRoutes = this.countEscapeRoutes(move, gameState);
            if (escapeRoutes > maxEscapeRoutes) {
                maxEscapeRoutes = escapeRoutes;
                bestSafeMove = move;
            }
        }

        console.log(`🛡️ BEST SAFE MOVE: (${bestSafeMove.row}, ${bestSafeMove.col}) with ${maxEscapeRoutes} escape routes`);

        return {
            bestMove: {
                row: bestSafeMove.row,
                col: bestSafeMove.col
            },
            reason: `🛡️ An toàn tuyệt đối, 🚪 ${maxEscapeRoutes} lối thoát`,
            confidence: 95, // High confidence for truly safe moves
            alternatives: safeMoves.slice(1, 3).map(item => ({
                row: item.row,
                col: item.col,
                reason: this.getMoveReason(item, gameState)
            }))
        };
    }

    getMoveReason(move, gameState) {
        const reasons = [];
        
        // Debug logging
        console.log(`🔍 Analyzing move (${move.row}, ${move.col})`);
        console.log(`📋 Board at position:`, gameState.board[move.row][move.col]);
        console.log(`👥 Enemy pieces:`, gameState.enemyPieces?.length || 0);
        
        // Check for capture opportunities (PRIORITY!)
        if (gameState.board && gameState.board[move.row] && gameState.board[move.row][move.col]) {
            const targetPiece = gameState.board[move.row][move.col];
            console.log(`🎯 Target piece:`, targetPiece);
            if (targetPiece && targetPiece.isEnemy) {
                reasons.push(`⚔️ Ăn ${targetPiece.type}`);
                console.log(`✅ Found capture opportunity: ${targetPiece.type}`);
            }
        }
        
        // Safety check
        const isUnderAttack = this.isPositionUnderAttack(move.row, move.col, gameState.enemyPieces, gameState.board);
        if (!isUnderAttack) {
            reasons.push('🛡️ An toàn');
        }
        
        // Center control
        const centerRow = 4, centerCol = 3.5;
        const distanceToCenter = Math.abs(move.row - centerRow) + Math.abs(move.col - centerCol);
        if (distanceToCenter <= 1) {
            reasons.push('🎯 Kiểm soát trung tâm');
        }
        
        // Escape routes
        const escapeRoutes = this.getValidMoves({
            ...gameState,
            playerXe: { row: move.row, col: move.col, type: 'xe' }
        }).length;
        if (escapeRoutes > 3) {
            reasons.push(`🚪 ${escapeRoutes} lối thoát`);
        }
        
        const result = reasons.join(', ') || 'Nước đi hợp lý';
        console.log(`📝 Move reason: ${result}`);
        return result;
    }

    isPositionUnderAttack(row, col, enemyPieces, board) {
        if (!enemyPieces || enemyPieces.length === 0) {
            console.log(`🔍 No enemy pieces to check attacks for (${row}, ${col})`);
            return false;
        }
        
        console.log(`🔍 Checking if (${row}, ${col}) is under attack by ${enemyPieces.length} enemy pieces...`);
        
        // CRITICAL: Create simulated board with player at target position
        const simulatedBoard = this.simulateBoardWithPlayerAt(row, col, board);
        
        for (let enemy of enemyPieces) {
            console.log(`👹 Checking enemy ${enemy.type} at (${enemy.row}, ${enemy.col})...`);
            const validMoves = this.getEnemyValidMoves(enemy, simulatedBoard);
            console.log(`👹 Enemy ${enemy.type} can attack ${validMoves.length} positions:`, validMoves.slice(0, 5));
            
            for (let move of validMoves) {
                if (move.row === row && move.col === col) {
                    console.log(`⚠️ ATTACK DETECTED: ${enemy.type} at (${enemy.row}, ${enemy.col}) can attack (${row}, ${col})!`);
                    return true;
                }
            }
        }
        
        console.log(`✅ Position (${row}, ${col}) is SAFE from all enemy attacks`);
        return false;
    }

    // CRITICAL: Simulate board with player xe at target position
    simulateBoardWithPlayerAt(targetRow, targetCol, originalBoard) {
        if (!originalBoard) return null;
        
        // Deep copy board
        const simulatedBoard = originalBoard.map(row => 
            row ? row.map(cell => cell ? {...cell} : null) : null
        );
        
        // Place player xe at target position (remove any existing piece)
        if (simulatedBoard[targetRow]) {
            simulatedBoard[targetRow][targetCol] = { type: 'xe', isEnemy: false };
        }
        
        console.log(`🎭 SIMULATED BOARD: Placed player xe at (${targetRow}, ${targetCol})`);
        return simulatedBoard;
    }

    // Simulate a move on the board and return new board state
    simulateMoveOnBoard(gameState, move) {
        console.log(`🎯 Simulating move to (${move.row}, ${move.col})`);
        
        // Create deep copy of board
        const newBoard = gameState.board.map(row => [...row]);
        
        // Clear player's current position
        if (gameState.playerXe) {
            newBoard[gameState.playerXe.row][gameState.playerXe.col] = null;
        }
        
        // Place player at new position (removing any enemy piece there)
        newBoard[move.row][move.col] = {
            type: 'xe',
            isEnemy: false
        };
        
        console.log(`🎯 Simulated: Player moved to (${move.row}, ${move.col})`);
        return newBoard;
    }

    // Find all possible enemy counter-attacks after player makes a move
    findAllEnemyCounterAttacks(simulatedBoard, playerMove, enemyPieces) {
        console.log(`🔍 Checking for enemy counter-attacks against (${playerMove.row}, ${playerMove.col})`);
        
        const counterAttacks = [];
        
        if (!enemyPieces) {
            console.log(`🔍 No enemy pieces to check counter-attacks`);
            return counterAttacks;
        }
        
        for (let enemy of enemyPieces) {
            // Skip enemy if it was captured in this move
            if (enemy.row === playerMove.row && enemy.col === playerMove.col) {
                console.log(`👹 Enemy ${enemy.type} at (${enemy.row}, ${enemy.col}) was captured - skipping`);
                continue;
            }
            
            console.log(`👹 Checking counter-attacks from ${enemy.type} at (${enemy.row}, ${enemy.col})`);
            const enemyMoves = this.getEnemyValidMoves(enemy, simulatedBoard);
            
            // Check if this enemy can attack the player's new position
            const canAttackPlayer = enemyMoves.some(move => 
                move.row === playerMove.row && move.col === playerMove.col
            );
            
            if (canAttackPlayer) {
                counterAttacks.push({
                    enemyType: enemy.type,
                    enemyRow: enemy.row,
                    enemyCol: enemy.col,
                    threatLevel: this.getEnemyThreatLevel(enemy.type)
                });
                console.log(`⚠️ COUNTER-ATTACK: ${enemy.type} at (${enemy.row}, ${enemy.col}) can attack (${playerMove.row}, ${playerMove.col})`);
            }
        }
        
        console.log(`🔍 Total counter-attacks found: ${counterAttacks.length}`);
        return counterAttacks;
    }

    // Get piece values for aggressive capture prioritization
    getPieceValue(pieceType) {
        const pieceValues = {
            'xe': 1000,        // Enemy chariot - highest value
            'xe-dich': 1000,   // Enemy chariot
            'tuong-dich': 1500, // Enemy general - ultimate target
            'phao': 600,       // Cannon - strong piece
            'ma': 400,         // Horse - mobile threat
            'si': 300,         // Advisor - defensive
            'tuong': 200,      // Elephant - limited
            'tot': 250         // Pawn - basic value
        };
        return pieceValues[pieceType] || 200;
    }

    // Find only immediate threats from current enemy positions (no future spawns)
    findImmediateThreats(targetRow, targetCol, enemyPieces, board) {
        console.log(`🔍 Checking immediate threats to (${targetRow}, ${targetCol})`);
        const threats = [];
        
        if (!enemyPieces) return threats;
        
        for (let enemy of enemyPieces) {
            const enemyMoves = this.getEnemyValidMoves(enemy, board);
            const canAttack = enemyMoves.some(move => 
                move.row === targetRow && move.col === targetCol
            );
            
            if (canAttack) {
                threats.push({
                    type: enemy.type,
                    row: enemy.row,
                    col: enemy.col
                });
            }
        }
        
        return threats;
    }

    // Count escape routes from a position
    countEscapeRoutes(move, gameState) {
        const escapeState = {
            ...gameState,
            playerXe: { row: move.row, col: move.col, type: 'xe' }
        };
        return this.getValidMoves(escapeState).length;
    }

    // Legacy method - now delegates to the comprehensive one
    getEnemyValidMovesLegacy(row, col, board) {
        const piece = { row: row, col: col, type: 'tot', isEnemy: true }; // Default to pawn
        return this.getEnemyValidMoves(piece, board);
    }

    isValidPosition(row, col, board) {
        return row >= 0 && row < 9 && col >= 0 && col < 8;
    }

    // Smart game simulation với challenging scenarios  
    simulateSmartGame(scenario) {
        const gameHistory = [];
        let gameState = JSON.parse(JSON.stringify(scenario.initialState));
        
        // Setup board with scenario pieces
        this.setupScenarioBoard(gameState);
        
        for (let turn = 0; turn < scenario.maxTurns; turn++) {
            const validMoves = this.getValidMoves(gameState);
            
            if (validMoves.length === 0) break;
            
            // Smart action selection based on scenario pattern
            const action = this.selectSmartAction(validMoves, gameState, scenario);
            const nextState = this.simulateMove(gameState, action);
            
            gameHistory.push({
                ...gameState,
                action: action,
                validMoves: validMoves,
                scenario: scenario.pattern,
                difficulty: scenario.difficulty
            });
            
            gameState = nextState;
            
            // Add progressive enemy pressure
            if (turn % 5 === 0 && turn > 0) {
                this.addProgressiveEnemyPressure(gameState, scenario);
            }
        }
        
        return gameHistory;
    }

    // Fallback method for backward compatibility
    simulateGame() {
        // Use a random scenario from easy difficulty for compatibility
        const easyScenarios = this.scenarioGenerator.generateChallengingScenarios(10);
        const randomScenario = easyScenarios[Math.floor(Math.random() * easyScenarios.length)];
        return this.simulateSmartGame(randomScenario);
    }

    // Setup board với scenario pieces
    setupScenarioBoard(gameState) {
        // Clear board first
        gameState.board = Array(9).fill().map(() => Array(8).fill(null));
        
        // Place player xe
        if (gameState.playerXe) {
            gameState.board[gameState.playerXe.row][gameState.playerXe.col] = gameState.playerXe;
        }
        
        // Place enemy pieces
        gameState.enemyPieces.forEach(piece => {
            gameState.board[piece.row][piece.col] = piece;
        });
    }

    // Smart action selection dựa trên scenario pattern
    selectSmartAction(validMoves, gameState, scenario) {
        if (validMoves.length === 0) return null;
        
        const scoredMoves = validMoves.map(move => ({
            move: move,
            score: this.evaluateMoveForScenario(move, gameState, scenario)
        }));
        
        // Sort by score descending
        scoredMoves.sort((a, b) => b.score - a.score);
        
        // Weighted random selection (bias toward better moves)
        const weights = scoredMoves.map((item, index) => Math.pow(0.8, index));
        const totalWeight = weights.reduce((sum, w) => sum + w, 0);
        
        let randomValue = Math.random() * totalWeight;
        for (let i = 0; i < weights.length; i++) {
            randomValue -= weights[i];
            if (randomValue <= 0) {
                return scoredMoves[i].move;
            }
        }
        
        return scoredMoves[0].move; // fallback
    }

    // Evaluate move quality cho specific scenario
    evaluateMoveForScenario(move, gameState, scenario) {
        let score = 0;
        const { playerXe, enemyPieces } = gameState;
        
        // Distance from center (generally good for positioning)
        const centerRow = 4, centerCol = 3.5;
        const distanceFromCenter = Math.abs(move.row - centerRow) + Math.abs(move.col - centerCol);
        score += (15 - distanceFromCenter) * 2;
        
        // Safety evaluation
        const wouldBeUnderAttack = this.wouldPositionBeUnderAttack(move.row, move.col, enemyPieces);
        if (wouldBeUnderAttack) {
            score -= 50; // Heavy penalty for dangerous moves
        }
        
        // Pattern-specific scoring
        switch (scenario.pattern) {
            case 'aggressive':
                // Prefer moves that escape immediate threats
                score += this.getEscapeValue(move, gameState) * 3;
                break;
            case 'defensive':
                // Prefer moves that maintain flexibility
                score += this.getFlexibilityValue(move, gameState) * 2;
                break;
            case 'trapping':
                // Prefer moves toward open space
                score += this.getOpenSpaceValue(move, gameState) * 4;
                break;
            case 'positioning':
                // Prefer moves that improve position
                score += this.getPositionalValue(move, gameState) * 2;
                break;
        }
        
        // Difficulty-based adjustments
        if (scenario.difficulty === 'expert') {
            score += this.getExpertMoveBonus(move, gameState);
        }
        
        return score;
    }

    // Add progressive enemy pressure over time
    addProgressiveEnemyPressure(gameState, scenario) {
        if (gameState.enemyPieces.length > 8) return; // Limit enemy pieces
        
        const availablePositions = [];
        for (let row = 0; row < 9; row++) {
            for (let col = 0; col < 8; col++) {
                if (!gameState.board[row][col]) {
                    availablePositions.push({ row, col });
                }
            }
        }
        
        if (availablePositions.length === 0) return;
        
        // Choose piece type based on scenario pattern
        let newPieceType = 'tot'; // default
        switch (scenario.pattern) {
            case 'aggressive':
                newPieceType = Math.random() < 0.6 ? 'xe-dich' : 'phao';
                break;
            case 'trapping':
                newPieceType = Math.random() < 0.7 ? 'ma' : 'si';
                break;
            case 'defensive':
                newPieceType = 'si';
                break;
            case 'positioning':
                newPieceType = Math.random() < 0.5 ? 'tuong' : 'phao';
                break;
        }
        
        // Add new enemy piece at strategic position
        const strategicPosition = this.findStrategicPosition(availablePositions, gameState, scenario);
        const newPiece = { ...strategicPosition, type: newPieceType, isEnemy: true };
        
        gameState.enemyPieces.push(newPiece);
        gameState.board[newPiece.row][newPiece.col] = newPiece;
    }

    // Helper methods for move evaluation
    wouldPositionBeUnderAttack(row, col, enemyPieces) {
        for (let enemy of enemyPieces) {
            const enemyValidMoves = this.getEnemyValidMoves(enemy);
            if (enemyValidMoves.some(move => move.row === row && move.col === col)) {
                return true;
            }
        }
        return false;
    }

    getEscapeValue(move, gameState) {
        const currentThreats = this.getThreatsToPosition(gameState.playerXe.row, gameState.playerXe.col, gameState);
        const newThreats = this.getThreatsToPosition(move.row, move.col, gameState);
        return Math.max(0, currentThreats - newThreats) * 10;
    }

    getFlexibilityValue(move, gameState) {
        // Simulate move and count available moves from new position
        const tempState = { ...gameState, playerXe: { ...gameState.playerXe, row: move.row, col: move.col } };
        const movesFromNewPosition = this.getValidMoves(tempState).length;
        return movesFromNewPosition * 2;
    }

    getOpenSpaceValue(move, gameState) {
        let openSpaceScore = 0;
        const directions = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]];
        
        for (let [dr, dc] of directions) {
            let distance = 0;
            let newRow = move.row + dr;
            let newCol = move.col + dc;
            
            while (this.isValidPosition(newRow, newCol, gameState.board) && 
                   !gameState.board[newRow][newCol] && distance < 3) {
                distance++;
                newRow += dr;
                newCol += dc;
            }
            
            openSpaceScore += distance;
        }
        
        return openSpaceScore;
    }

    getPositionalValue(move, gameState) {
        // Prefer central positions and positions that control key squares
        const centerBonus = Math.max(0, 5 - Math.abs(move.row - 4) - Math.abs(move.col - 3.5));
        const edgeBonus = (move.row === 0 || move.row === 8 || move.col === 0 || move.col === 7) ? 5 : 0;
        return centerBonus + edgeBonus;
    }

    getExpertMoveBonus(move, gameState) {
        // Expert mode: reward more sophisticated positional play
        let bonus = 0;
        
        // Reward maintaining distance from multiple enemies
        const avgEnemyDistance = gameState.enemyPieces.reduce((sum, enemy) => {
            return sum + Math.abs(move.row - enemy.row) + Math.abs(move.col - enemy.col);
        }, 0) / gameState.enemyPieces.length;
        
        bonus += Math.min(avgEnemyDistance * 2, 20);
        
        return bonus;
    }

    findStrategicPosition(availablePositions, gameState, scenario) {
        // Find best position for new enemy piece based on scenario pattern
        return availablePositions.reduce((best, pos) => {
            const distanceToPlayer = Math.abs(pos.row - gameState.playerXe.row) + 
                                   Math.abs(pos.col - gameState.playerXe.col);
            
            let score = 0;
            switch (scenario.pattern) {
                case 'aggressive':
                    score = 10 - distanceToPlayer; // Closer is better
                    break;
                case 'trapping':
                    score = distanceToPlayer > 2 && distanceToPlayer < 5 ? 10 : 0; // Medium distance
                    break;
                default:
                    score = Math.random() * 10; // Random for other patterns
            }
            
            return score > best.score ? { ...pos, score } : best;
        }, { ...availablePositions[0], score: -1 });
    }

    getThreatsToPosition(row, col, gameState) {
        let threats = 0;
        for (let enemy of gameState.enemyPieces) {
            const enemyMoves = this.getEnemyValidMoves(enemy);
            if (enemyMoves.some(move => move.row === row && move.col === col)) {
                threats++;
            }
        }
        return threats;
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
        if (!gameState.playerXe) {
            console.log('❌ No playerXe found in gameState');
            return [];
        }
        
        console.log(`🎮 Generating moves for playerXe at (${gameState.playerXe.row}, ${gameState.playerXe.col})`);
        
        const moves = [];
        const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        
        for (let [dr, dc] of directions) {
            let newRow = gameState.playerXe.row + dr;
            let newCol = gameState.playerXe.col + dc;
            
            while (this.isValidPosition(newRow, newCol, gameState.board)) {
                let canMove = false;
                const targetPiece = gameState.board && gameState.board[newRow] && gameState.board[newRow][newCol];
                
                if (!targetPiece) {
                    // Empty square - can move
                    canMove = true;
                } else if (targetPiece.isEnemy) {
                    // Enemy piece - can capture
                    canMove = true;
                    console.log(`🎯 Can capture ${targetPiece.type} at (${newRow}, ${newCol})`);
                }
                
                if (canMove) {
                    moves.push({ row: newRow, col: newCol });
                }
                
                // Stop if there's any piece (enemy or friendly)
                if (targetPiece) break;
                
                newRow += dr;
                newCol += dc;
            }
        }
        
        console.log(`📋 Generated ${moves.length} valid moves:`, moves);
        return moves;
    }

    // Method cho enemy piece movements với board context  
    getEnemyValidMoves(piece, board = null) {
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
                    const newRow = piece.row + dr;
                    const newCol = piece.col + dc;
                    if (this.isValidPosition(newRow, newCol, board)) {
                        // Check if path is blocked (horse jumps)
                        const midRow = piece.row + Math.sign(dr) * Math.min(Math.abs(dr), 1);
                        const midCol = piece.col + Math.sign(dc) * Math.min(Math.abs(dc), 1);
                        if (!board || !board[midRow] || !board[midRow][midCol]) {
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
                    while (this.isValidPosition(newRow, newCol, board)) {
                        moves.push({ row: newRow, col: newCol });
                        // Stop if there's a piece in the way
                        if (board && board[newRow] && board[newRow][newCol]) break;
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
                    if (this.isValidPosition(newRow, newCol, board)) {
                        moves.push({ row: newRow, col: newCol });
                    }
                }
                break;
                
            case 'si':
                // Advisor: 1 step diagonal
                for (let [dr, dc] of diagonalDirections) {
                    const newRow = piece.row + dr;
                    const newCol = piece.col + dc;
                    if (this.isValidPosition(newRow, newCol, board)) {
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
                    if (this.isValidPosition(newRow, newCol, board) && 
                        this.isValidPosition(midRow, midCol, board) && 
                        (!board || !board[midRow] || !board[midRow][midCol])) {
                        moves.push({ row: newRow, col: newCol });
                    }
                }
                break;
                
            case 'phao':
                // Cannon: unlimited horizontal/vertical, must jump over one piece to capture
                console.log(`🔍 PHAO DEBUG: Checking phao at (${piece.row}, ${piece.col})`);
                for (let [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
                    console.log(`🔍 PHAO DIRECTION: [${dr}, ${dc}] from (${piece.row}, ${piece.col})`);
                    let newRow = piece.row + dr;
                    let newCol = piece.col + dc;
                    let jumpedOver = false;
                    
                    while (this.isValidPosition(newRow, newCol, board)) {
                        const targetPiece = board && board[newRow] && board[newRow][newCol];
                        console.log(`🔍 PHAO CHECK: (${newRow}, ${newCol}) - piece:`, targetPiece, `jumpedOver: ${jumpedOver}`);
                        
                        if (!targetPiece) {
                            if (!jumpedOver) {
                                moves.push({ row: newRow, col: newCol });
                                console.log(`✅ PHAO MOVE: Can move to (${newRow}, ${newCol})`);
                            }
                        } else if (!jumpedOver) {
                            jumpedOver = true;
                            console.log(`🚀 PHAO JUMP: Jumped over piece at (${newRow}, ${newCol})`);
                        } else {
                            // Can capture after jumping over one piece
                            if (targetPiece.isEnemy !== piece.isEnemy) {
                                moves.push({ row: newRow, col: newCol });
                                console.log(`💥 PHAO CAPTURE: Can capture at (${newRow}, ${newCol})`);
                            }
                            break;
                        }
                        newRow += dr;
                        newCol += dc;
                    }
                }
                console.log(`🔍 PHAO RESULT: Generated ${moves.length} moves for phao at (${piece.row}, ${piece.col}):`, moves);
                break;
        }
        
        return moves;
    }

    // Fix isValidPosition để handle optional board parameter
    isValidPosition(row, col, board = null) {
        return row >= 0 && row < 9 && col >= 0 && col < 8;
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

    // Save model
    saveModel() {
        const modelData = {
            weights: this.weights,
            trainingData: this.trainingData,
            timestamp: new Date().toISOString()
        };
        
        try {
            fs.writeFileSync(this.modelPath, JSON.stringify(modelData, null, 2));
            console.log('✅ Simple neural model đã được lưu');
        } catch (error) {
            console.error('❌ Lỗi lưu simple neural model:', error);
        }
    }

    // Load model
    loadModel() {
        try {
            if (fs.existsSync(this.modelPath)) {
                const modelData = JSON.parse(fs.readFileSync(this.modelPath, 'utf8'));
                this.weights = modelData.weights;
                this.trainingData = modelData.trainingData || [];
                console.log('✅ Simple neural model đã được load');
            }
        } catch (error) {
            console.log('⚠️ Không tìm thấy simple neural model');
        }
    }
}

module.exports = SimpleNeuralChessAI; 
module.exports = SimpleNeuralChessAI; 