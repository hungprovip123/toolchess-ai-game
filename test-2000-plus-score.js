// Test scenario cho 2000+ điểm với Enhanced AI
const EnhancedSimpleNeuralChessAI = require('./neural-ai-simple-enhanced');

async function test2000PlusScore() {
    console.log('🎯 Testing Enhanced AI khả năng đạt 2000+ điểm...\n');
    
    const ai = new EnhancedSimpleNeuralChessAI();
    const scenarios2000Plus = create2000PlusScenarios();
    
    let totalPotentialScore = 0;
    let successfulScenarios = 0;
    
    for (let i = 0; i < scenarios2000Plus.length; i++) {
        const scenario = scenarios2000Plus[i];
        console.log(`\n🧪 Scenario ${i + 1}: ${scenario.name}`);
        console.log(`   Expected Score: ${scenario.expectedScore}+ điểm`);
        
        const result = await ai.analyzeGameState(scenario.gameState);
        
        if (result.bestMove) {
            console.log(`   🎯 AI Choice: (${result.bestMove.row}, ${result.bestMove.col})`);
            console.log(`   📝 Reason: ${result.reason}`);
            console.log(`   🎪 Confidence: ${result.confidence}%`);
            
            // Simulate scoring based on move
            const simulatedScore = simulateScenarioScore(scenario, result.bestMove);
            console.log(`   📊 Simulated Score: ${simulatedScore} điểm`);
            
            totalPotentialScore += simulatedScore;
            
            if (simulatedScore >= scenario.expectedScore) {
                successfulScenarios++;
                console.log(`   ✅ SUCCESS: Exceeded target score!`);
            } else {
                console.log(`   ⚠️ Below target, but still good score`);
            }
        } else {
            console.log(`   ❌ No move selected`);
        }
    }
    
    const avgScore = totalPotentialScore / scenarios2000Plus.length;
    const successRate = (successfulScenarios / scenarios2000Plus.length) * 100;
    
    console.log('\n🏆 2000+ ĐIỂM TEST RESULTS:');
    console.log('┌────────────────────────┬──────────────┐');
    console.log('│ Metric                 │ Value        │');
    console.log('├────────────────────────┼──────────────┤');
    console.log(`│ Total Potential Score  │ ${totalPotentialScore}      │`);
    console.log(`│ Average Score          │ ${avgScore.toFixed(1)}      │`);
    console.log(`│ Success Rate (2000+)   │ ${successRate.toFixed(1)}%       │`);
    console.log(`│ Scenarios Tested       │ ${scenarios2000Plus.length}/${scenarios2000Plus.length}        │`);
    console.log('└────────────────────────┴──────────────┘\n');
    
    if (avgScore >= 2000) {
        console.log('🎉 EXCELLENT! AI có thể đạt 2000+ điểm consistently!');
    } else if (avgScore >= 1500) {
        console.log('✅ GOOD! AI có thể đạt gần 2000 điểm, cần optimize thêm!');
    } else {
        console.log('⚠️ NEEDS IMPROVEMENT! Cần train thêm để đạt 2000+ điểm!');
    }
    
    return {
        totalScore: totalPotentialScore,
        avgScore: avgScore,
        successRate: successRate
    };
}

function create2000PlusScenarios() {
    // Helper function
    function createBoardWithPieces(playerXe, enemyPieces) {
        const board = Array(9).fill().map(() => Array(8).fill(null));
        if (playerXe) board[playerXe.row][playerXe.col] = playerXe;
        enemyPieces.forEach(piece => board[piece.row][piece.col] = piece);
        return board;
    }
    
    return [
        {
            name: "MEGA FIRE CHAIN - Multiple Tuong-dich",
            expectedScore: 3000,
            gameState: {
                board: createBoardWithPieces(
                    { row: 4, col: 3, type: 'xe', isEnemy: false },
                    [
                        // 3 Tướng địch for multiple Fire Mode
                        { row: 4, col: 5, type: 'tuong-dich', isEnemy: true }, 
                        { row: 2, col: 3, type: 'tuong-dich', isEnemy: true },
                        { row: 6, col: 3, type: 'tuong-dich', isEnemy: true },
                        
                        // Many other pieces for Fire Blast
                        { row: 4, col: 6, type: 'phao', isEnemy: true },
                        { row: 4, col: 7, type: 'xe-dich', isEnemy: true },
                        { row: 1, col: 3, type: 'ma', isEnemy: true },
                        { row: 7, col: 3, type: 'si', isEnemy: true },
                        { row: 8, col: 3, type: 'tot', isEnemy: true }
                    ]
                ),
                playerXe: { row: 4, col: 3, type: 'xe', isEnemy: false },
                enemyPieces: [
                    { row: 4, col: 5, type: 'tuong-dich', isEnemy: true }, 
                    { row: 2, col: 3, type: 'tuong-dich', isEnemy: true },
                    { row: 6, col: 3, type: 'tuong-dich', isEnemy: true },
                    { row: 4, col: 6, type: 'phao', isEnemy: true },
                    { row: 4, col: 7, type: 'xe-dich', isEnemy: true },
                    { row: 1, col: 3, type: 'ma', isEnemy: true },
                    { row: 7, col: 3, type: 'si', isEnemy: true },
                    { row: 8, col: 3, type: 'tot', isEnemy: true }
                ],
                validMoves: [
                    { row: 4, col: 4 }, 
                    { row: 4, col: 5 }, // Should pick this - Tuong-dich + Fire Blast
                    { row: 3, col: 3 },
                    { row: 5, col: 3 }
                ],
                turnCount: 10
            }
        },
        
        {
            name: "PERFECT FIRE ALIGNMENT - All 4 directions",
            expectedScore: 2500,
            gameState: {
                board: createBoardWithPieces(
                    { row: 4, col: 4, type: 'xe', isEnemy: false },
                    [
                        // Perfect cross formation around center
                        { row: 4, col: 6, type: 'tuong-dich', isEnemy: true }, // Right
                        { row: 4, col: 7, type: 'phao', isEnemy: true },
                        { row: 2, col: 4, type: 'xe-dich', isEnemy: true },    // Up
                        { row: 1, col: 4, type: 'ma', isEnemy: true },
                        { row: 6, col: 4, type: 'phao', isEnemy: true },       // Down
                        { row: 7, col: 4, type: 'si', isEnemy: true },
                        { row: 4, col: 2, type: 'tuong', isEnemy: true },      // Left
                        { row: 4, col: 1, type: 'tot', isEnemy: true }
                    ]
                ),
                playerXe: { row: 4, col: 4, type: 'xe', isEnemy: false },
                enemyPieces: [
                    { row: 4, col: 6, type: 'tuong-dich', isEnemy: true },
                    { row: 4, col: 7, type: 'phao', isEnemy: true },
                    { row: 2, col: 4, type: 'xe-dich', isEnemy: true },
                    { row: 1, col: 4, type: 'ma', isEnemy: true },
                    { row: 6, col: 4, type: 'phao', isEnemy: true },
                    { row: 7, col: 4, type: 'si', isEnemy: true },
                    { row: 4, col: 2, type: 'tuong', isEnemy: true },
                    { row: 4, col: 1, type: 'tot', isEnemy: true }
                ],
                validMoves: [
                    { row: 4, col: 5 }, // Should pick this - Perfect Fire position
                    { row: 3, col: 4 },
                    { row: 5, col: 4 },
                    { row: 4, col: 3 }
                ],
                turnCount: 15
            }
        },
        
        {
            name: "HIGH DENSITY BONUS - 8+ enemies",
            expectedScore: 2000,
            gameState: {
                board: createBoardWithPieces(
                    { row: 4, col: 3, type: 'xe', isEnemy: false },
                    [
                        // High density of enemies
                        { row: 4, col: 5, type: 'tuong-dich', isEnemy: true },
                        { row: 4, col: 6, type: 'phao', isEnemy: true },
                        { row: 4, col: 7, type: 'xe-dich', isEnemy: true },
                        { row: 2, col: 3, type: 'ma', isEnemy: true },
                        { row: 1, col: 3, type: 'si', isEnemy: true },
                        { row: 6, col: 3, type: 'tuong', isEnemy: true },
                        { row: 7, col: 3, type: 'tot', isEnemy: true },
                        { row: 8, col: 3, type: 'tot', isEnemy: true },
                        { row: 3, col: 2, type: 'tot', isEnemy: true }
                    ]
                ),
                playerXe: { row: 4, col: 3, type: 'xe', isEnemy: false },
                enemyPieces: [
                    { row: 4, col: 5, type: 'tuong-dich', isEnemy: true },
                    { row: 4, col: 6, type: 'phao', isEnemy: true },
                    { row: 4, col: 7, type: 'xe-dich', isEnemy: true },
                    { row: 2, col: 3, type: 'ma', isEnemy: true },
                    { row: 1, col: 3, type: 'si', isEnemy: true },
                    { row: 6, col: 3, type: 'tuong', isEnemy: true },
                    { row: 7, col: 3, type: 'tot', isEnemy: true },
                    { row: 8, col: 3, type: 'tot', isEnemy: true },
                    { row: 3, col: 2, type: 'tot', isEnemy: true }
                ],
                validMoves: [
                    { row: 4, col: 4 }, // Should pick this - maximize Fire Blast
                    { row: 3, col: 3 },
                    { row: 5, col: 3 }
                ],
                turnCount: 25
            }
        },
        
        {
            name: "CHAIN REACTION - Multiple Fire opportunities",
            expectedScore: 2200,
            gameState: {
                board: createBoardWithPieces(
                    { row: 3, col: 3, type: 'xe', isEnemy: false },
                    [
                        // Multiple Tuong-dich for chain reactions
                        { row: 3, col: 5, type: 'tuong-dich', isEnemy: true },
                        { row: 5, col: 3, type: 'tuong-dich', isEnemy: true },
                        { row: 1, col: 3, type: 'tuong-dich', isEnemy: true },
                        
                        // Supporting pieces for Fire Blast
                        { row: 3, col: 6, type: 'phao', isEnemy: true },
                        { row: 3, col: 7, type: 'xe-dich', isEnemy: true },
                        { row: 6, col: 3, type: 'ma', isEnemy: true },
                        { row: 7, col: 3, type: 'si', isEnemy: true },
                        { row: 0, col: 3, type: 'tot', isEnemy: true }
                    ]
                ),
                playerXe: { row: 3, col: 3, type: 'xe', isEnemy: false },
                enemyPieces: [
                    { row: 3, col: 5, type: 'tuong-dich', isEnemy: true },
                    { row: 5, col: 3, type: 'tuong-dich', isEnemy: true },
                    { row: 1, col: 3, type: 'tuong-dich', isEnemy: true },
                    { row: 3, col: 6, type: 'phao', isEnemy: true },
                    { row: 3, col: 7, type: 'xe-dich', isEnemy: true },
                    { row: 6, col: 3, type: 'ma', isEnemy: true },
                    { row: 7, col: 3, type: 'si', isEnemy: true },
                    { row: 0, col: 3, type: 'tot', isEnemy: true }
                ],
                validMoves: [
                    { row: 3, col: 4 }, // Should pick this - chain reaction trigger
                    { row: 2, col: 3 },
                    { row: 4, col: 3 }
                ],
                turnCount: 30
            }
        }
    ];
}

function simulateScenarioScore(scenario, selectedMove) {
    let score = 0;
    
    // Simulate capture
    const targetPiece = scenario.gameState.enemyPieces.find(p => 
        p.row === selectedMove.row && p.col === selectedMove.col
    );
    
    if (targetPiece) {
        const pieceValues = {
            'tot': 15, 'si': 25, 'ma': 25, 'tuong': 35, 
            'xe-dich': 36, 'phao': 45, 'xe': 60, 'tuong-dich': 100
        };
        
        score += pieceValues[targetPiece.type] || 10;
        
        // Fire Mode simulation
        if (targetPiece.type === 'tuong-dich') {
            // Simulate Fire Blast from current position
            const fireBlastScore = simulateFireBlast(selectedMove, scenario.gameState);
            score += fireBlastScore * 2; // Double score for Fire Blast
        }
    }
    
    // Bonus multipliers
    const enemyCount = scenario.gameState.enemyPieces.length;
    if (enemyCount >= 8) {
        score *= 1.5;
    } else if (enemyCount >= 5) {
        score *= 1.3;
    }
    
    // Late game bonus
    if (scenario.gameState.turnCount >= 25) {
        score *= 1.4;
    }
    
    return Math.round(score);
}

function simulateFireBlast(position, gameState) {
    let fireScore = 0;
    const directions = [
        { dr: -1, dc: 0 }, { dr: 1, dc: 0 }, 
        { dr: 0, dc: -1 }, { dr: 0, dc: 1 }
    ];
    
    const pieceValues = {
        'tot': 15, 'si': 25, 'ma': 25, 'tuong': 35, 
        'xe-dich': 36, 'phao': 45, 'xe': 60, 'tuong-dich': 100
    };
    
    for (let direction of directions) {
        let currentRow = position.row + direction.dr;
        let currentCol = position.col + direction.dc;
        
        while (currentRow >= 0 && currentRow < 9 && currentCol >= 0 && currentCol < 8) {
            const enemy = gameState.enemyPieces.find(p => 
                p.row === currentRow && p.col === currentCol && p.isEnemy
            );
            
            if (enemy) {
                fireScore += pieceValues[enemy.type] || 10;
            }
            
            currentRow += direction.dr;
            currentCol += direction.dc;
        }
    }
    
    return fireScore;
}

// Run test
if (require.main === module) {
    test2000PlusScore().then(result => {
        console.log(`\n🎯 Test completed! Average score: ${result.avgScore.toFixed(1)} điểm`);
        process.exit(0);
    }).catch(error => {
        console.error('💥 Test failed:', error);
        process.exit(1);
    });
}

module.exports = { test2000PlusScore };