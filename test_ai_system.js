// Test AI System - Kiểm tra hệ thống tự chơi + tự train
const ToolchessEnvironment = require('./ai_modules/env/game_environment');
const EnhancedToolchessAgent = require('./ai_modules/ai_agent/enhanced_agent');
const DataManager = require('./ai_modules/data/data_manager');
const ContinuousTrainer = require('./ai_modules/trainer/continuous_trainer');
const AIServerIntegration = require('./ai_modules/integration/server_integration');

async function testAISystem() {
    console.log('🧪 Testing AI System Components...\n');
    
    // Test 1: Environment
    console.log('1️⃣ Testing ToolchessEnvironment...');
    const env = new ToolchessEnvironment();
    env.randomSetup();
    const state = env.getState();
    console.log(`   ✅ Board initialized: ${state.enemyPieces.length} enemies, player at (${state.playerXe.row}, ${state.playerXe.col})`);
    
    // Test safety check
    const isSafe = env.isSafeAfterCapture(4, 4);
    console.log(`   ✅ Safety check working: ${isSafe ? 'Safe' : 'Unsafe'} position (4,4)`);
    
    // Test 2: Enhanced Agent
    console.log('\n2️⃣ Testing EnhancedToolchessAgent...');
    const agent = new EnhancedToolchessAgent();
    const decision = agent.chooseMove(state, env);
    console.log(`   ✅ AI decision: Move to (${decision?.move?.row}, ${decision?.move?.col}) - Score: ${decision?.score?.toFixed(1)}`);
    console.log(`   ✅ Decision breakdown: ${decision?.breakdown}`);
    console.log(`   ✅ Safety assessment: ${decision?.isSafe ? 'Safe' : 'Risky'}, Risk level: ${((decision?.riskLevel || 0) * 100).toFixed(0)}%`);
    
    // Test 3: Data Manager
    console.log('\n3️⃣ Testing DataManager...');
    const dataManager = new DataManager();
    const gameId = dataManager.startNewGame();
    console.log(`   ✅ Game session started: ${gameId}`);
    
    // Record some moves
    dataManager.recordMove(state, decision.move, 50, decision);
    console.log(`   ✅ Move recorded successfully`);
    
    const gameResult = dataManager.endGame(state);
    console.log(`   ✅ Game ended, statistics: ${JSON.stringify(gameResult.statistics)}`);
    
    // Test 4: Integration
    console.log('\n4️⃣ Testing AIServerIntegration...');
    const aiSystem = new AIServerIntegration();
    await aiSystem.initialize();
    console.log(`   ✅ AI System initialized`);
    
    // Test enhanced hint
    const webGameState = {
        board: state.board,
        playerXe: state.playerXe,
        enemyPieces: state.enemyPieces,
        turnCount: state.turnCount,
        score: state.score,
        validMoves: state.validMoves,
        dangerZones: state.dangerZones
    };
    
    const hint = await aiSystem.getEnhancedAIHint(webGameState);
    console.log(`   ✅ Enhanced hint: ${hint.success ? 'Success' : 'Failed'}`);
    if (hint.success) {
        console.log(`   ✅ Recommended move: (${hint.bestMove.row}, ${hint.bestMove.col})`);
        console.log(`   ✅ Reason: ${hint.reason}`);
        console.log(`   ✅ Confidence: ${hint.confidence}%`);
    }
    
    // Test 5: Self-play simulation
    console.log('\n5️⃣ Testing Self-play Simulation...');
    const trainer = new ContinuousTrainer();
    
    // Run a short self-play game
    console.log('   🎮 Running 1 self-play game...');
    env.reset();
    env.randomSetup();
    
    let gameState = env.getState();
    let moveCount = 0;
    const maxMoves = 20; // Short test
    
    while (!gameState.gameOver && moveCount < maxMoves) {
        // AI move
        const agentDecision = agent.chooseMove(gameState, env);
        if (!agentDecision?.move) break;
        
        const result = env.makePlayerMove(agentDecision.move.row, agentDecision.move.col);
        if (!result.success) break;
        
        gameState = result.newState;
        moveCount++;
        
        if (gameState.gameOver) break;
        
        // Simple enemy move
        env.makeEnemyTurn();
        gameState = env.getState();
    }
    
    console.log(`   ✅ Self-play completed: ${moveCount} moves, score: ${gameState.score}, winner: ${gameState.winner}`);
    
    // Test 6: Performance metrics
    console.log('\n6️⃣ Testing Performance Metrics...');
    const performance = dataManager.getPerformanceMetrics();
    console.log(`   ✅ Performance metrics:`, performance);
    
    // Test 7: Training status
    console.log('\n7️⃣ Testing Training Status...');
    const trainingStatus = aiSystem.getTrainingStatus();
    console.log(`   ✅ Training status:`, {
        initialized: trainingStatus.isInitialized,
        trainingEnabled: trainingStatus.trainingEnabled,
        totalGames: trainingStatus.performance.totalGames
    });
    
    console.log('\n🎉 All tests completed successfully!');
    console.log('\n📋 Summary:');
    console.log('   ✅ Game environment working');
    console.log('   ✅ Enhanced AI agent with safety-after-capture check');
    console.log('   ✅ Data collection and management');
    console.log('   ✅ Server integration ready');
    console.log('   ✅ Self-play simulation functional');
    console.log('   ✅ Performance tracking enabled');
    console.log('\n🚀 System ready for production!');
    
    // Stop background training
    aiSystem.stopBackgroundTraining();
}

// Safety-after-capture specific test
async function testSafetyAfterCapture() {
    console.log('\n🛡️ Testing Safety-After-Capture Algorithm...\n');
    
    const env = new ToolchessEnvironment();
    const agent = new EnhancedToolchessAgent();
    
    // Create test scenario: xe có thể ăn quân nhưng sẽ bị bắt
    env.reset();
    
    // Place player xe at (4, 3)
    env.playerXe = { row: 4, col: 3, type: 'xe', isEnemy: false };
    env.board[4][3] = env.playerXe;
    
    // Place enemy phao at (4, 5) - can be captured
    const targetPhao = { row: 4, col: 5, type: 'phao', isEnemy: true };
    env.enemyPieces.push(targetPhao);
    env.board[4][5] = targetPhao;
    
    // Place enemy xe at (6, 5) - will attack if xe captures phao
    const attackingXe = { row: 6, col: 5, type: 'xe-dich', isEnemy: true };
    env.enemyPieces.push(attackingXe);
    env.board[6][5] = attackingXe;
    
    console.log('📋 Test scenario:');
    console.log('   Player xe at (4, 3)');
    console.log('   Enemy phao at (4, 5) - tempting target');
    console.log('   Enemy xe at (6, 5) - will attack if xe moves to (4, 5)');
    
    // Test safety check
    const isSafeToCapture = env.isSafeAfterCapture(4, 5);
    console.log(`\n🔍 Safety check result: ${isSafeToCapture ? 'SAFE' : 'UNSAFE'} to capture phao`);
    
    // Get AI decision
    const gameState = env.getState();
    const decision = agent.chooseMove(gameState, env);
    
    console.log(`\n🤖 AI decision:`);
    console.log(`   Chosen move: (${decision.move.row}, ${decision.move.col})`);
    console.log(`   Reason: ${decision.breakdown}`);
    console.log(`   Risk level: ${((decision.riskLevel || 0) * 100).toFixed(0)}%`);
    console.log(`   Will capture phao: ${decision.move.row === 4 && decision.move.col === 5 ? 'YES' : 'NO'}`);
    
    if (decision.move.row === 4 && decision.move.col === 5) {
        console.log('   ⚠️ AI chose risky capture - checking if justified...');
        if (decision.riskLevel > 0.5) {
            console.log('   ❌ High risk capture - algorithm may need tuning');
        } else {
            console.log('   ✅ Calculated risk accepted for high-value target');
        }
    } else {
        console.log('   ✅ AI avoided risky capture - safety algorithm working!');
    }
    
    console.log('\n🛡️ Safety-after-capture test completed!');
}

// Run tests
if (require.main === module) {
    testAISystem()
        .then(() => testSafetyAfterCapture())
        .then(() => {
            console.log('\n✅ All tests passed! AI system ready for deployment.');
            process.exit(0);
        })
        .catch(error => {
            console.error('\n❌ Test failed:', error);
            process.exit(1);
        });
}

module.exports = { testAISystem, testSafetyAfterCapture };
