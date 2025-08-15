#!/usr/bin/env node

/**
 * Quick AI Status Checker
 * Kiểm tra nhanh tình trạng AI training
 */

const http = require('http');

async function makeRequest(path) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 3000,
            path: path,
            method: 'GET'
        };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    resolve(JSON.parse(data));
                } catch (e) {
                    resolve({ error: 'Invalid JSON', raw: data });
                }
            });
        });

        req.on('error', reject);
        req.end();
    });
}

async function checkStatus() {
    console.log('🤖 ===== AI STATUS CHECK ===== 🤖');
    console.log('');

    try {
        const [status, performance] = await Promise.all([
            makeRequest('/api/training/status'),
            makeRequest('/api/performance')
        ]);

        if (status.error) {
            console.log('❌ Server not running or error:', status.error);
            return;
        }

        console.log('📊 TRAINING STATUS:');
        console.log(`   🔧 Initialized: ${status.isInitialized ? '✅' : '❌'}`);
        console.log(`   🎮 Training Enabled: ${status.trainingEnabled ? '✅' : '❌'}`);

        if (status.backgroundTraining) {
            const bg = status.backgroundTraining;
            console.log(`   🏃 Background Training: ${bg.isRunning ? '🟢 ACTIVE' : '🟡 IDLE'}`);
            
            if (bg.stats) {
                console.log(`   🎲 Total Games Played: ${bg.stats.totalGamesPlayed || 'N/A'}`);
                console.log(`   🧠 Training Iterations: ${bg.stats.totalTrainingIterations || 'N/A'}`);
                console.log(`   📈 Best Performance: ${(bg.stats.bestPerformance || 0).toFixed(3)}`);
                console.log(`   🔥 Currently Training: ${bg.stats.isTraining ? '🟢 YES' : '🟡 NO'}`);
            }
        }

        console.log('');
        console.log('🎯 PERFORMANCE METRICS:');
        if (performance && !performance.error) {
            console.log(`   🎮 Total Games: ${performance.totalGames || 0}`);
            console.log(`   🏆 Win Rate: ${((performance.winRate || 0) * 100).toFixed(1)}%`);
            console.log(`   ⭐ Average Score: ${Math.round(performance.averageScore || 0)}`);
            console.log(`   ⏱️  Average Turns: ${(performance.averageTurns || 0).toFixed(1)}`);

            if (performance.recentGames && performance.recentGames.length > 0) {
                console.log('');
                console.log('🎲 RECENT GAMES:');
                performance.recentGames.slice(0, 3).forEach((game, i) => {
                    if (typeof game === 'string') {
                        // PowerShell format
                        const scoreMatch = game.match(/score=(\d+)/);
                        const turnsMatch = game.match(/turns=(\d+)/);
                        const score = scoreMatch ? scoreMatch[1] : 'N/A';
                        const turns = turnsMatch ? turnsMatch[1] : 'N/A';
                        console.log(`   ${i + 1}. Score: ${score}, Turns: ${turns}`);
                    } else if (typeof game === 'object') {
                        console.log(`   ${i + 1}. Score: ${game.score || 'N/A'}, Turns: ${game.turns || 'N/A'}`);
                    }
                });
            }
        } else {
            console.log('   ❌ Unable to get performance data');
        }

        console.log('');
        console.log('═'.repeat(50));
        console.log('✨ AI đang tự chơi và học 24/7!');
        console.log('🎮 Không cần bạn chơi - AI vs AI!');
        console.log('📈 Performance sẽ tự động cải thiện!');

    } catch (error) {
        console.log('❌ Error checking status:', error.message);
        console.log('💡 Make sure server is running: npm start');
    }
}

checkStatus();
