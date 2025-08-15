#!/usr/bin/env node

/**
 * Continuous Training Monitor
 * Monitors AI self-play và tự động trigger training khi cần
 */

const http = require('http');

class ContinuousTrainingMonitor {
    constructor() {
        this.isRunning = false;
        this.intervalId = null;
        this.stats = {
            totalTriggers: 0,
            successfulTriggers: 0,
            failedTriggers: 0,
            startTime: Date.now()
        };
    }

    async makeRequest(url, method = 'GET', data = null) {
        return new Promise((resolve, reject) => {
            const options = {
                hostname: 'localhost',
                port: 3000,
                path: url,
                method: method,
                headers: {
                    'Content-Type': 'application/json'
                }
            };

            const req = http.request(options, (res) => {
                let responseData = '';
                res.on('data', (chunk) => {
                    responseData += chunk;
                });
                res.on('end', () => {
                    try {
                        const result = JSON.parse(responseData);
                        resolve(result);
                    } catch (e) {
                        resolve({ raw: responseData });
                    }
                });
            });

            req.on('error', (error) => {
                reject(error);
            });

            if (data) {
                req.write(JSON.stringify(data));
            }
            req.end();
        });
    }

    async getTrainingStatus() {
        try {
            return await this.makeRequest('/api/training/status');
        } catch (error) {
            console.error('❌ Error getting status:', error.message);
            return null;
        }
    }

    async triggerTraining() {
        try {
            this.stats.totalTriggers++;
            const result = await this.makeRequest('/api/training/trigger', 'POST');
            this.stats.successfulTriggers++;
            return result;
        } catch (error) {
            this.stats.failedTriggers++;
            console.error('❌ Training trigger failed:', error.message);
            return null;
        }
    }

    async getPerformance() {
        try {
            return await this.makeRequest('/api/performance');
        } catch (error) {
            console.error('❌ Error getting performance:', error.message);
            return null;
        }
    }

    formatUptime() {
        const uptimeMs = Date.now() - this.stats.startTime;
        const hours = Math.floor(uptimeMs / (1000 * 60 * 60));
        const minutes = Math.floor((uptimeMs % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((uptimeMs % (1000 * 60)) / 1000);
        return `${hours}h ${minutes}m ${seconds}s`;
    }

    async monitorLoop() {
        console.clear();
        console.log('🤖 ===== AI CONTINUOUS TRAINING MONITOR ===== 🤖');
        console.log(`⏰ Runtime: ${this.formatUptime()}`);
        console.log(`🎯 Training Triggers: ${this.stats.totalTriggers} (✅${this.stats.successfulTriggers} ❌${this.stats.failedTriggers})`);
        console.log('═'.repeat(60));

        // Get current status
        const status = await this.getTrainingStatus();
        const performance = await this.getPerformance();

        if (status && performance) {
            console.log('📊 CURRENT STATUS:');
            console.log(`   🔧 Initialized: ${status.isInitialized ? '✅' : '❌'}`);
            console.log(`   🎮 Training Enabled: ${status.trainingEnabled ? '✅' : '❌'}`);
            
            if (status.backgroundTraining) {
                const bg = status.backgroundTraining;
                console.log(`   🏃 Background Running: ${bg.isRunning ? '🟢 ACTIVE' : '🟡 IDLE'}`);
                
                if (bg.stats) {
                    console.log(`   🎲 Total Games: ${bg.stats.totalGamesPlayed || 'N/A'}`);
                    console.log(`   🧠 Training Iterations: ${bg.stats.totalTrainingIterations || 'N/A'}`);
                    console.log(`   📈 Best Performance: ${(bg.stats.bestPerformance || 0).toFixed(3)}`);
                }
            }

            console.log('');
            console.log('🎯 PERFORMANCE METRICS:');
            console.log(`   🎮 Total Games: ${performance.totalGames || 0}`);
            console.log(`   🏆 Win Rate: ${((performance.winRate || 0) * 100).toFixed(1)}%`);
            console.log(`   ⭐ Average Score: ${(performance.averageScore || 0).toFixed(0)}`);
            console.log(`   ⏱️  Average Turns: ${(performance.averageTurns || 0).toFixed(1)}`);

            // Auto-trigger training nếu AI không đang train
            if (status.backgroundTraining && !status.backgroundTraining.isRunning) {
                console.log('');
                console.log('🚀 TRIGGERING NEW TRAINING BATCH...');
                const triggerResult = await this.triggerTraining();
                if (triggerResult) {
                    console.log('✅ Training batch triggered successfully!');
                } else {
                    console.log('❌ Failed to trigger training batch');
                }
            }
        } else {
            console.log('❌ Unable to connect to AI system');
        }

        console.log('');
        console.log('═'.repeat(60));
        console.log('⚡ AI đang tự chơi và học liên tục...');
        console.log('🎮 Không cần bạn chơi - AI vs AI training!');
        console.log('⌨️  Press Ctrl+C to stop monitoring');
    }

    start(intervalSeconds = 30) {
        if (this.isRunning) {
            console.log('Monitor is already running!');
            return;
        }

        this.isRunning = true;
        this.stats.startTime = Date.now();
        
        console.log(`🚀 Starting continuous training monitor (checking every ${intervalSeconds}s)...`);
        
        // Run immediately
        this.monitorLoop();
        
        // Then run every interval
        this.intervalId = setInterval(() => {
            this.monitorLoop();
        }, intervalSeconds * 1000);

        // Handle graceful shutdown
        process.on('SIGINT', () => {
            this.stop();
            process.exit(0);
        });
    }

    stop() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
        this.isRunning = false;
        console.log('\n🛑 Training monitor stopped');
        console.log(`📊 Final Stats: ${this.stats.totalTriggers} triggers (✅${this.stats.successfulTriggers} ❌${this.stats.failedTriggers})`);
        console.log(`⏰ Total Runtime: ${this.formatUptime()}`);
    }
}

// Start the monitor
const monitor = new ContinuousTrainingMonitor();

// Get interval from command line args, default 30 seconds
const intervalArg = process.argv[2];
const interval = intervalArg ? parseInt(intervalArg) : 30;

console.log('🤖 AI Continuous Training Monitor');
console.log('================================');
console.log('Tính năng:');
console.log('✅ AI tự chơi với nhau (không cần bạn chơi)');
console.log('✅ Tự động trigger training batches');
console.log('✅ Real-time performance monitoring');
console.log('✅ Continuous learning 24/7');
console.log('');

monitor.start(interval);
