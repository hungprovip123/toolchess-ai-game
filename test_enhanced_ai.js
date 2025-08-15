#!/usr/bin/env node

/**
 * Test Enhanced AI vs Original AI
 * So sánh performance AI trước và sau training
 */

const http = require('http');

class AITester {
    constructor() {
        this.serverUrl = 'http://localhost:3000';
    }

    async makeRequest(endpoint, method = 'GET', data = null) {
        return new Promise((resolve, reject) => {
            const url = new URL(endpoint, this.serverUrl);
            const options = {
                hostname: url.hostname,
                port: url.port,
                path: url.pathname,
                method: method,
                headers: {
                    'Content-Type': 'application/json'
                }
            };

            const req = http.request(options, (res) => {
                let responseData = '';
                res.on('data', chunk => responseData += chunk);
                res.on('end', () => {
                    try {
                        resolve(JSON.parse(responseData));
                    } catch (e) {
                        resolve({ error: 'Invalid JSON', raw: responseData });
                    }
                });
            });

            req.on('error', reject);
            
            if (data) {
                req.write(JSON.stringify(data));
            }
            req.end();
        });
    }

    // Test board position với nhiều scenarios
    getTestScenarios() {
        return [
            {
                name: "🎯 Safe Capture Test",
                description: "Có quân địch có thể ăn an toàn",
                board: [
                    [null, null, null, null, {type: 'tuong_dich', player: 'enemy'}, null, null, null, null],
                    [null, null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null, null],
                    [null, null, null, {type: 'phao', player: 'enemy'}, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null, null],
                    [null, null, null, null, {type: 'xe', player: 'player'}, null, null, null, null],
                    [null, null, null, null, null, null, null, null, null]
                ],
                playerPos: {row: 6, col: 4},
                expectation: "Ăn Tướng địch để trigger Fire Mode"
            },
            {
                name: "⚠️ Dangerous Capture Test", 
                description: "Có quân ăn được nhưng nguy hiểm",
                board: [
                    [null, null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null, null],
                    [null, null, {type: 'ma', player: 'enemy'}, {type: 'tot', player: 'enemy'}, {type: 'phao', player: 'enemy'}, null, null, null, null],
                    [null, null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null, null],
                    [null, null, null, {type: 'xe', player: 'player'}, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null, null]
                ],
                playerPos: {row: 6, col: 3},
                expectation: "Tránh ăn Tốt vì Mã sẽ bắt"
            },
            {
                name: "🔥 Fire Mode Opportunity",
                description: "Cơ hội Fire Mode với nhiều quân",
                board: [
                    [null, null, null, null, {type: 'tuong_dich', player: 'enemy'}, null, null, null, null],
                    [null, null, null, {type: 'ma', player: 'enemy'}, null, {type: 'phao', player: 'enemy'}, null, null, null],
                    [null, null, null, null, {type: 'tot', player: 'enemy'}, null, null, null, null],
                    [null, null, null, null, null, null, null, null, null],
                    [null, null, null, null, {type: 'xe', player: 'player'}, null, null, null, null],
                    [null, null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null, null],
                    [null, null, null, null, null, null, null, null, null]
                ],
                playerPos: {row: 4, col: 4},
                expectation: "Ăn Tướng → Fire Mode ăn 3 quân khác"
            }
        ];
    }

    async testAIEndpoint(endpoint, scenario) {
        const gameState = {
            board: scenario.board,
            playerPosition: scenario.playerPos,
            score: 1000,
            turn: 10,
            fireMode: false,
            difficulty: 'hard'
        };

        try {
            const response = await this.makeRequest(endpoint, 'POST', gameState);
            return response;
        } catch (error) {
            console.error(`❌ Error testing ${endpoint}:`, error.message);
            return { error: error.message };
        }
    }

    analyzeAIResponse(response, scenario) {
        if (response.error) {
            return {
                score: 0,
                analysis: "❌ API Error: " + response.error
            };
        }

        if (!response.move) {
            return {
                score: 0,
                analysis: "❌ No move suggested"
            };
        }

        const move = response.move;
        let score = 0;
        let analysis = [];

        // Check move validity
        if (move.row !== undefined && move.col !== undefined) {
            score += 20;
            analysis.push("✅ Valid move format");
        }

        // Check reasoning
        if (response.reasoning) {
            score += 20;
            analysis.push("✅ Has reasoning");
            
            // Safety check mentions
            if (response.reasoning.toLowerCase().includes('safe') || 
                response.reasoning.toLowerCase().includes('danger')) {
                score += 30;
                analysis.push("✅ Considers safety");
            }

            // Fire mode awareness
            if (response.reasoning.toLowerCase().includes('fire') || 
                response.reasoning.toLowerCase().includes('tuong')) {
                score += 30;
                analysis.push("✅ Fire Mode awareness");
            }
        }

        return {
            score: score,
            analysis: analysis.join(', '),
            move: `(${move.row}, ${move.col})`,
            reasoning: response.reasoning || 'No reasoning provided'
        };
    }

    async runComparison() {
        console.log('🤖 ===== AI ENHANCEMENT TEST ===== 🤖');
        console.log('Comparing Original AI vs Enhanced AI');
        console.log('═'.repeat(60));

        const scenarios = this.getTestScenarios();
        const results = {
            original: [],
            enhanced: []
        };

        for (let i = 0; i < scenarios.length; i++) {
            const scenario = scenarios[i];
            console.log(`\n${i + 1}. ${scenario.name}`);
            console.log(`   📝 ${scenario.description}`);
            console.log(`   🎯 Expected: ${scenario.expectation}`);
            console.log('   ' + '─'.repeat(50));

            // Test Original AI
            console.log('   🔵 Testing Original AI...');
            const originalResponse = await this.testAIEndpoint('/api/ai-hint', scenario);
            const originalAnalysis = this.analyzeAIResponse(originalResponse, scenario);
            results.original.push(originalAnalysis);
            
            console.log(`   📊 Original AI: ${originalAnalysis.score}/100`);
            console.log(`   📝 Move: ${originalAnalysis.move || 'N/A'}`);
            console.log(`   💡 Analysis: ${originalAnalysis.analysis}`);

            // Small delay
            await new Promise(resolve => setTimeout(resolve, 500));

            // Test Enhanced AI
            console.log('   🟢 Testing Enhanced AI...');
            const enhancedResponse = await this.testAIEndpoint('/api/ai-hint-enhanced', scenario);
            const enhancedAnalysis = this.analyzeAIResponse(enhancedResponse, scenario);
            results.enhanced.push(enhancedAnalysis);

            console.log(`   📊 Enhanced AI: ${enhancedAnalysis.score}/100`);
            console.log(`   📝 Move: ${enhancedAnalysis.move || 'N/A'}`);
            console.log(`   💡 Analysis: ${enhancedAnalysis.analysis}`);
            
            if (enhancedAnalysis.score > originalAnalysis.score) {
                console.log('   🎉 Enhanced AI performs better!');
            } else if (enhancedAnalysis.score === originalAnalysis.score) {
                console.log('   🤝 Both AIs perform equally');
            } else {
                console.log('   🤔 Original AI performs better');
            }
        }

        // Final summary
        const originalAvg = results.original.reduce((sum, r) => sum + r.score, 0) / results.original.length;
        const enhancedAvg = results.enhanced.reduce((sum, r) => sum + r.score, 0) / results.enhanced.length;

        console.log('\n' + '═'.repeat(60));
        console.log('📊 FINAL RESULTS');
        console.log('═'.repeat(60));
        console.log(`🔵 Original AI Average Score: ${originalAvg.toFixed(1)}/100`);
        console.log(`🟢 Enhanced AI Average Score: ${enhancedAvg.toFixed(1)}/100`);
        
        const improvement = enhancedAvg - originalAvg;
        if (improvement > 0) {
            console.log(`🎉 Improvement: +${improvement.toFixed(1)} points`);
            console.log(`📈 Enhanced AI is ${((improvement/originalAvg)*100).toFixed(1)}% better!`);
        } else if (improvement < 0) {
            console.log(`📉 Regression: ${improvement.toFixed(1)} points`);
        } else {
            console.log(`🤝 No significant difference`);
        }

        console.log('\n🎯 TRAINING SUCCESS INDICATORS:');
        console.log('✅ Enhanced AI should score higher');
        console.log('✅ Better safety awareness');
        console.log('✅ Fire Mode optimization');
        console.log('✅ Smarter move reasoning');

        return {
            originalAverage: originalAvg,
            enhancedAverage: enhancedAvg,
            improvement: improvement,
            testsPassed: results.enhanced.filter(r => r.score >= 70).length,
            totalTests: results.enhanced.length
        };
    }
}

// Run the test
const tester = new AITester();
tester.runComparison().then(results => {
    console.log('\n🎉 Test completed!');
    if (results.improvement > 10) {
        console.log('🏆 Training was VERY successful!');
    } else if (results.improvement > 0) {
        console.log('✅ Training was successful!');
    } else {
        console.log('🤔 May need more training...');
    }
}).catch(error => {
    console.error('❌ Test failed:', error.message);
    console.log('💡 Make sure server is running: npm start');
});
