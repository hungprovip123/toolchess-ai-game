// Enhanced Toolchess AI Agent - Phien ban khoi phuc
class EnhancedToolchessAgent {
    constructor() {
        this.pieceValues = {
            'tot': 10, 'xe': 50, 'phao': 30, 'ma': 30, 'tuong': 20, 'vua': 1000, 'si': 20, 'tượng': 20,
            'tot-dich': 10, 'xe-dich': 50, 'phao-dich': 30, 'ma-dich': 30, 'tuong-dich': 20, 'vua-dich': 1000, 'si-dich': 20, 'tượng-dich': 20
        };
        console.log("🤖 Enhanced AI Agent khoi phuc thanh cong!");
    }

    chooseMove(gameState, environment = {}) {
        console.log("🎯 AI dang phan tich...");
        const moves = this.getAllPossibleMoves(gameState);
        if (moves.length === 0) return null;

        let bestMove = null, bestScore = -Infinity, bestEvaluation = null;

        moves.forEach((move, index) => {
            const evaluation = this.evaluateMove(move, gameState, environment);
            console.log(`${index + 1}. (${move.row},${move.col}): ${evaluation.totalScore.toFixed(1)} - ${evaluation.breakdown}`);
            
            if (evaluation.totalScore > bestScore) {
                bestScore = evaluation.totalScore;
                bestMove = move;
                bestEvaluation = evaluation;
            }
        });

        if (bestMove) {
            console.log(`✅ CHON: (${bestMove.row},${bestMove.col}) - Score: ${bestScore.toFixed(1)} - ${bestEvaluation.breakdown}`);
        return {
                move: bestMove, 
                score: bestScore,
                confidence: bestScore > 1000 ? "high" : "medium",
                reason: bestEvaluation.breakdown
            };
        }
            return null;
        }

    evaluateMove(move, gameState, environment) {
        let totalScore = 0;
        const breakdown = [];
        
        // 1. SAFETY CHECK - Vi tri co an toan khong?
        const isDangerous = this.isPositionDangerous(move, gameState);
        if (isDangerous) {
            totalScore -= 10000; // Tru diem rat nang
            breakdown.push(`⚠️ VỊ TRÍ NGUY HIỂM`);
            return { totalScore, breakdown: breakdown.join(', ') };
        }
        
        // 2. CAPTURE EVALUATION - An quan dich
        const targetPiece = gameState.board[move.row][move.col];
        if (targetPiece && targetPiece.isEnemy) {
        const captureValue = this.pieceValues[targetPiece.type] || 10;
            totalScore += captureValue * 1000;
            breakdown.push(`🎯 ĂN ${targetPiece.type} (+${captureValue}pts)`);
        }
        
        // 3. TACTICAL EVALUATION - Tim nuoc di chien thuat (Fork/Pin)
        const tacticalScore = this.evaluateTacticalMoves(move, gameState);
        if (tacticalScore > 0) {
            totalScore += tacticalScore;
            breakdown.push(`⚡ CHIẾN THUẬT (+${tacticalScore}pts)`);
        }
        
        // 4. DEFAULT MOVE - Random neu khong co gi dac biet
        if (totalScore === 0) {
            totalScore = Math.random() * 10;
            breakdown.push(`➡️ Di chuyển thường`);
        }

        return { totalScore, breakdown: breakdown.join(', ') };
    }

    // Su dung dangerZones tu frontend thay vi tu tinh
    isPositionDangerous(move, gameState) {
        const dangerZones = gameState.dangerZones || [];
        return dangerZones.some(danger => danger.row === move.row && danger.col === move.col);
    }

    // Tim nuoc di chien thuat: Fork (tan cong 2+ quan cung luc)
    evaluateTacticalMoves(move, gameState) {
        let tacticalScore = 0;
        
        // Simulate vi tri sau khi di chuyen
        const threatenedEnemies = this.getThreatenedEnemiesFromPosition(move, gameState);
        
        if (threatenedEnemies.length >= 2) {
            // FORK: Tan cong 2+ quan cung luc
            const forkValue = threatenedEnemies.reduce((sum, enemy) => {
                return sum + (this.pieceValues[enemy.type] || 10);
            }, 0);
            
            tacticalScore += forkValue * 0.5; // 50% cua tong gia tri quan bi uy hiep
            console.log(`🔱 FORK DETECTED: Uy hiep ${threatenedEnemies.length} quan (${threatenedEnemies.map(e => e.type).join(', ')})`);
        }
        
        return tacticalScore;
    }

    // Tim cac quan dich bi uy hiep tu vi tri moi
    getThreatenedEnemiesFromPosition(move, gameState) {
        const threatenedEnemies = [];
        
        // Check cac huong xe co the tan cong (thang hang/cot)
        const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        
        for (let [dr, dc] of directions) {
            let currentRow = move.row + dr;
            let currentCol = move.col + dc;
            
            while (this.isValidPosition(currentRow, currentCol)) {
                const piece = gameState.board[currentRow][currentCol];
                if (piece) {
                    if (piece.isEnemy) {
                        threatenedEnemies.push({
                            type: piece.type,
                            row: currentRow,
                            col: currentCol
                        });
                    }
                    break; // Stop khi gap quan co
                }
                currentRow += dr;
                currentCol += dc;
            }
        }
        
        return threatenedEnemies;
    }

    isValidPosition(row, col) {
        return row >= 0 && row < 9 && col >= 0 && col < 8;
    }

    isPieceProtected(row, col, gameState) {
        // Ham nay khong can thiet nua vi da su dung dangerZones tu frontend
        // Giu lai de backward compatibility
        return false;
    }

    canPieceAttackPosition(piece, fromRow, fromCol, toRow, toCol, board) {
        const pieceType = piece.replace('-dich', '');
        const rowDiff = Math.abs(toRow - fromRow);
        const colDiff = Math.abs(toCol - fromCol);
        
        // Game chi co XE cua player vs cac quan dich
        // Chi can check cac quan dich co the tan cong vi tri nao
        switch (pieceType) {
            case 'tot':
                // Tot di 1 buoc theo 4 huong
                return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
                
            case 'xe':
                // Xe dich di thang khong gioi han
                return this.checkStraightLine(fromRow, fromCol, toRow, toCol, board);
                
            case 'phao':
                // Phao nhay qua 1 quan de tan cong
                return this.checkCannonAttack(fromRow, fromCol, toRow, toCol, board);
                
            case 'ma':
                // Ma di hinh chu L
                return this.checkHorseAttack(fromRow, fromCol, toRow, toCol, board);
                
            case 'tuong-dich':
                // Tuong dich (General) di 1 buoc theo 8 huong
                return rowDiff <= 1 && colDiff <= 1;
                
            case 'si':
                // Si di 1 buoc cheo
                return rowDiff === 1 && colDiff === 1;
                
            case 'tuong':
                // Tuong (Elephant) di 2 buoc cheo
                return this.checkElephantAttack(fromRow, fromCol, toRow, toCol, board);
                
            default:
                console.log(`Unknown enemy piece type: ${piece}`);
                return false;
        }
    }

    checkStraightLine(fromRow, fromCol, toRow, toCol, board) {
        if (fromRow !== toRow && fromCol !== toCol) return false;
        const rowStep = fromRow === toRow ? 0 : (toRow > fromRow ? 1 : -1);
        const colStep = fromCol === toCol ? 0 : (toCol > fromCol ? 1 : -1);
        let currentRow = fromRow + rowStep, currentCol = fromCol + colStep;
        
        while (currentRow !== toRow || currentCol !== toCol) {
            // Board co the chua objects {type, isEnemy} thay vi strings
            const piece = board[currentRow][currentCol];
            if (piece !== null) return false;
            currentRow += rowStep; currentCol += colStep;
        }
        return true;
    }

    checkHorseAttack(fromRow, fromCol, toRow, toCol, board) {
        const rowDiff = Math.abs(toRow - fromRow), colDiff = Math.abs(toCol - fromCol);
        if (!((rowDiff === 2 && colDiff === 1) || (rowDiff === 1 && colDiff === 2))) return false;
        
        let blockRow, blockCol;
        if (rowDiff === 2) {
            blockRow = fromRow + (toRow > fromRow ? 1 : -1); blockCol = fromCol;
        } else {
            blockRow = fromRow; blockCol = fromCol + (toCol > fromCol ? 1 : -1);
        }
        return board[blockRow][blockCol] === null;
    }

    checkCannonAttack(fromRow, fromCol, toRow, toCol, board) {
        if (fromRow !== toRow && fromCol !== toCol) return false;
        const rowStep = fromRow === toRow ? 0 : (toRow > fromRow ? 1 : -1);
        const colStep = fromCol === toCol ? 0 : (toCol > fromCol ? 1 : -1);
        let currentRow = fromRow + rowStep, currentCol = fromCol + colStep, jumpedPiece = false;
        
        while (currentRow !== toRow || currentCol !== toCol) {
            const piece = board[currentRow][currentCol];
            if (piece !== null) {
                if (jumpedPiece) return false; // Da nhay qua 1 quan roi
                jumpedPiece = true;
            }
            currentRow += rowStep; currentCol += colStep;
        }
        
        // Phao CAN attack player's xe - chi can co 1 quan de nhay qua
        return jumpedPiece;
    }

    checkElephantAttack(fromRow, fromCol, toRow, toCol, board) {
        const rowDiff = Math.abs(toRow - fromRow), colDiff = Math.abs(toCol - fromCol);
        if (rowDiff !== 2 || colDiff !== 2) return false;
        const blockRow = fromRow + (toRow > fromRow ? 1 : -1);
        const blockCol = fromCol + (toCol > fromCol ? 1 : -1);
        return board[blockRow][blockCol] === null;
    }

    getAllPossibleMoves(gameState) {
        // Su dung valid moves da tinh san tu frontend
        // Vi game chi co 1 quan XE cua player
        return gameState.validMoves || [];
    }

    isValidMove(row, col, gameState) {
        return row >= 0 && row < gameState.board.length && col >= 0 && col < gameState.board[0].length;
    }
}

if (typeof module !== 'undefined' && module.exports) {
module.exports = EnhancedToolchessAgent;
}
