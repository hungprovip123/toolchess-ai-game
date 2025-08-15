// Script test hệ thống Game Monitor cho trận đấu thực
const path = require('path');

// Tạo thư mục data nếu chưa có
const fs = require('fs');
const dataDir = './ai_modules/data/real_matches';
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
    console.log('📁 Đã tạo thư mục data');
}

// Import modules
const GameMonitor = require('./ai_modules/monitoring/game_monitor.js');
const MatchAnalyzer = require('./ai_modules/analysis/match_analyzer.js');

async function testGameMonitor() {
    console.log('🎯 BẮT ĐẦU TEST GAME MONITOR');
    console.log('='.repeat(50));
    
    const monitor = new GameMonitor();
    const analyzer = new MatchAnalyzer();
    
    // Test 1: Bắt đầu monitoring
    console.log('\n📋 Test 1: Bắt đầu monitoring');
    monitor.startMonitoring();
    
    // Simulate game states
    console.log('\n📋 Test 2: Simulate game data');
    
    // Tạo dữ liệu game giả lập
    const mockGameStates = [
        {
            board: Array(9).fill(null).map(() => Array(8).fill(null)),
            playerXe: { row: 4, col: 4, type: 'xe', isEnemy: false },
            enemyPieces: [
                { row: 2, col: 3, type: 'phao', isEnemy: true },
                { row: 6, col: 5, type: 'tuong', isEnemy: true }
            ],
            score: 150,
            turnCount: 1,
            fireMode: false
        },
        {
            board: Array(9).fill(null).map(() => Array(8).fill(null)),
            playerXe: { row: 4, col: 5, type: 'xe', isEnemy: false },
            enemyPieces: [
                { row: 2, col: 3, type: 'phao', isEnemy: true },
                { row: 6, col: 5, type: 'tuong', isEnemy: true }
            ],
            score: 180,
            turnCount: 2,
            fireMode: false
        },
        {
            board: Array(9).fill(null).map(() => Array(8).fill(null)),
            playerXe: { row: 3, col: 5, type: 'xe', isEnemy: false },
            enemyPieces: [
                { row: 2, col: 3, type: 'phao', isEnemy: true },
                { row: 6, col: 5, type: 'tuong', isEnemy: true }
            ],
            score: 220,
            turnCount: 3,
            fireMode: false
        },
        // Simulate xe bị ăn
        {
            board: Array(9).fill(null).map(() => Array(8).fill(null)),
            playerXe: null, // Xe bị ăn!
            enemyPieces: [
                { row: 2, col: 3, type: 'phao', isEnemy: true },
                { row: 6, col: 5, type: 'tuong', isEnemy: true }
            ],
            score: 220,
            turnCount: 4,
            fireMode: false
        }
    ];
    
    // Ghi lại các game states
    for (let i = 0; i < mockGameStates.length; i++) {
        console.log(`🎮 Ghi game state ${i + 1}...`);
        monitor.recordGameState(mockGameStates[i]);
        await sleep(500); // Delay để quan sát
    }
    
    // Test 3: Kiểm tra status
    console.log('\n📋 Test 3: Kiểm tra status');
    const status = monitor.getMonitoringStatus();
    console.log('Status:', JSON.stringify(status, null, 2));
    
    // Test 4: Simulate ván 2
    console.log('\n📋 Test 4: Simulate ván 2');
    
    // Đợi một chút cho việc chuyển ván
    await sleep(2500);
    
    const mockGameStates2 = [
        {
            board: Array(9).fill(null).map(() => Array(8).fill(null)),
            playerXe: { row: 5, col: 3, type: 'xe', isEnemy: false },
            enemyPieces: [
                { row: 1, col: 2, type: 'phao', isEnemy: true },
                { row: 7, col: 6, type: 'tuong', isEnemy: true }
            ],
            score: 50,
            turnCount: 1,
            fireMode: false
        },
        {
            board: Array(9).fill(null).map(() => Array(8).fill(null)),
            playerXe: { row: 5, col: 4, type: 'xe', isEnemy: false },
            enemyPieces: [
                { row: 1, col: 2, type: 'phao', isEnemy: true },
                { row: 7, col: 6, type: 'tuong', isEnemy: true }
            ],
            score: 80,
            turnCount: 2,
            fireMode: false
        }
    ];
    
    for (let i = 0; i < mockGameStates2.length; i++) {
        console.log(`🎮 Ghi game state ván 2 - ${i + 1}...`);
        monitor.recordGameState(mockGameStates2[i]);
        await sleep(500);
    }
    
    // Test 5: Dừng monitoring
    console.log('\n📋 Test 5: Dừng monitoring');
    monitor.stopMonitoring();
    
    // Test 6: Phân tích dữ liệu
    console.log('\n📋 Test 6: Phân tích dữ liệu');
    
    // Đợi một chút để files được lưu
    await sleep(1000);
    
    const analysisResult = analyzer.quickAnalysis();
    
    if (analysisResult) {
        console.log('\n✅ PHÂN TÍCH THÀNH CÔNG!');
        console.log('📊 Kết quả phân tích:');
        
        if (analysisResult.matchAnalysis) {
            console.log(`- Tổng ván: ${analysisResult.matchAnalysis.totalGames}`);
            console.log(`- Tỷ lệ mất xe: ${analysisResult.matchAnalysis.rookLossRate}%`);
        }
        
        if (analysisResult.gameAnalysis?.game1Analysis) {
            console.log(`- Mất xe ván 1: ${analysisResult.gameAnalysis.game1Analysis.rookLostInGame1} lần`);
        }
        
        if (analysisResult.trainingData) {
            console.log(`- Training pairs: ${analysisResult.trainingData.stateActionPairs.length}`);
        }
    }
    
    // Test 7: Tạo improvement plan
    console.log('\n📋 Test 7: Tạo improvement plan');
    const improvementPlan = analyzer.generateImprovementPlan();
    
    if (improvementPlan) {
        console.log('📈 Kế hoạch cải thiện:');
        console.log('- Immediate:', improvementPlan.immediate);
        console.log('- Short-term:', improvementPlan.shortTerm);
        console.log('- Long-term:', improvementPlan.longTerm);
    }
    
    console.log('\n🎉 TEST HOÀN THÀNH!');
    console.log('✅ Hệ thống Game Monitor đã sẵn sàng cho trận đấu thực!');
    console.log('\n📋 HƯỚNG DẪN SỬ DỤNG:');
    console.log('1. Mở web game (index.html)');
    console.log('2. Nhìn góc phải màn hình sẽ thấy Game Monitor panel');
    console.log('3. Click "▶️ BẮT ĐẦU" trước khi chơi ván 1');
    console.log('4. Panel sẽ tự động dừng ghi khi xe bị ăn ở ván 1');
    console.log('5. Click "⏭️ VÁN SAU" để chuyển sang ván 2');
    console.log('6. Sau khi chơi xong 3 ván, click "📊 XUẤT" để tải dữ liệu');
    console.log('7. Chạy analyzer để phân tích: node test_match_monitor.js');
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Chạy test nếu file được execute trực tiếp
if (require.main === module) {
    console.log('🚀 Starting Game Monitor Test...');
    testGameMonitor().catch(error => {
        console.error('❌ Test failed:', error);
        process.exit(1);
    });
}

module.exports = { testGameMonitor };
