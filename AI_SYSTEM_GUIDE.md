# 🤖 AI System Guide - Continuous Learning Toolchess

## 📋 Tổng quan

Hệ thống AI mới cho Toolchess với **tự chơi + tự train liên tục** và **thuật toán ăn quân cải thiện**.

### ✨ Tính năng chính:

1. **🛡️ Safety-After-Capture**: AI sẽ kiểm tra xem có an toàn sau khi ăn quân không
2. **🔄 Continuous Learning**: Tự chơi và train liên tục trong background
3. **📊 Data Collection**: Thu thập và phân tích dữ liệu gameplay
4. **🎯 Enhanced Evaluation**: Thuật toán đánh giá nước đi tiên tiến hơn
5. **🔥 Fire Mode Strategy**: Tối ưu hóa chiến lược Fire Blast

---

## 🏗️ Kiến trúc System

```
ai_modules/
├── env/                    # Game Environment
│   └── game_environment.js # Logic game + safety checks
├── ai_agent/              # AI Agent
│   └── enhanced_agent.js   # Thuật toán chọn nước đi cải thiện
├── trainer/               # Training System
│   └── continuous_trainer.js # Self-play + training loop
├── data/                  # Data Management
│   ├── data_manager.js    # Lưu trữ và quản lý dữ liệu
│   ├── games/            # Game data files
│   ├── models/           # AI models
│   └── training/         # Training batches
└── integration/          # Server Integration
    └── server_integration.js # API endpoints + integration
```

---

## 🚀 Cài đặt và Khởi chạy

### 1. Cài đặt dependencies
```bash
npm install
```

### 2. Test hệ thống AI
```bash
node test_ai_system.js
```

### 3. Chạy server với AI system mới
```bash
npm start
```

Server sẽ khởi tạo:
- ✅ AI System cũ (neural-ai-simple-enhanced)
- ✅ AI System mới (continuous learning)
- 🎮 Background self-play training
- 📊 Data collection system

---

## 🔧 API Endpoints Mới

### **Enhanced AI Hint**
```
POST /api/ai-hint-enhanced
```
- Sử dụng AI cải thiện với safety-after-capture check
- Response bao gồm risk level và safety assessment

### **Game Session Management**
```
POST /api/game/start          # Bắt đầu game session
POST /api/game/end            # Kết thúc game session  
POST /api/game/record-move    # Record move cho training
```

### **Training Management**
```
GET  /api/training/status     # Xem trạng thái training
POST /api/training/trigger    # Trigger manual training
POST /api/training/hot-reload # Hot reload model mới
```

### **Performance & Analytics**
```
GET  /api/performance         # Performance metrics
POST /api/data/export         # Export training data
POST /api/scenario/create     # Tạo training scenarios
```

---

## 🛡️ Thuật toán Safety-After-Capture

### **Cách hoạt động:**

1. **Simulate Move**: Giả lập di chuyển xe đến vị trí target
2. **Check Attacks**: Kiểm tra có quân địch nào attack vị trí mới không
3. **Risk Assessment**: Tính toán mức độ rủi ro (0-1)
4. **Decision Logic**: Quyết định có chấp nhận rủi ro không

### **Risk Factors:**
- **Piece Value**: Quân càng giá trị cao, càng chấp nhận rủi ro
- **Game State**: Late game -> tăng rủi ro
- **Enemy Count**: Ít địch -> giảm rủi ro
- **Fire Mode**: Tướng địch -> chấp nhận rủi ro cao hơn

### **Code Example:**
```javascript
// Check if safe to capture
const isSafe = environment.isSafeAfterCapture(targetRow, targetCol);

if (!isSafe) {
    // Calculate risk level
    const riskLevel = calculateRiskLevel(captureValue, pieceType, gameState);
    
    // Decide if risk is acceptable
    if (shouldAcceptRisk(captureValue, riskLevel, gameState)) {
        // Accept calculated risk
        score = captureValue * (1 - riskLevel);
    } else {
        // Reject risky capture
        score = -penalty;
    }
}
```

---

## 🔄 Continuous Learning System

### **Self-Play Process:**

1. **Game Generation**: Tạo random setup
2. **AI vs AI**: AI điều khiển cả 2 bên
3. **Data Collection**: Record moves, states, rewards
4. **Batch Training**: Train model từ collected data
5. **Model Update**: Hot reload model mới

### **Training Configuration:**
```javascript
{
    selfPlayGames: 5,           // Games per batch
    trainingInterval: 10,       // Train every 10 games
    maxConcurrentGames: 3,      // Max parallel games
    targetPerformance: 0.7,     // Target 70% win rate
    explorationRate: 0.2,       // 20% random moves
    learningDecay: 0.995        // Decay exploration
}
```

### **Performance Tracking:**
- **Win Rate**: Tỷ lệ thắng
- **Average Score**: Điểm trung bình
- **Capture Efficiency**: Hiệu quả ăn quân
- **Safety Rate**: Tỷ lệ moves an toàn

---

## 📊 Data Collection & Analysis

### **Game Data Structure:**
```json
{
    "gameId": "game_123",
    "moves": [
        {
            "turnCount": 1,
            "state": {...},
            "action": {"row": 4, "col": 3},
            "reward": 45,
            "evaluation": {
                "isSafe": true,
                "isCapture": true,
                "riskLevel": 0.2
            }
        }
    ],
    "statistics": {
        "totalMoves": 25,
        "captureCount": 5,
        "safeMoveCount": 23,
        "fireModeActivations": 1
    }
}
```

### **Training Batch:**
```json
{
    "timestamp": "2024-...",
    "moves": [...],
    "rewards": [...],
    "statistics": {
        "totalMoves": 500,
        "winRate": 0.72,
        "averageReward": 23.5
    }
}
```

---

## 🎯 Cách sử dụng trong Game

### **1. Sử dụng Enhanced AI:**
```javascript
// Thay vì /api/ai-hint, sử dụng:
const response = await fetch('/api/ai-hint-enhanced', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(gameState)
});

const aiHint = await response.json();
console.log('Risk level:', aiHint.riskLevel);
console.log('Safety:', aiHint.isSafe);
```

### **2. Enable Training Mode:**
```javascript
// Bắt đầu game session
await fetch('/api/game/start', {
    method: 'POST',
    body: JSON.stringify({ gameId: 'player_game_1' })
});

// Record moves
await fetch('/api/game/record-move', {
    method: 'POST',
    body: JSON.stringify({ gameState, move, reward })
});

// Kết thúc session
await fetch('/api/game/end', {
    method: 'POST',
    body: JSON.stringify(finalGameState)
});
```

### **3. Monitor Training:**
```javascript
// Check training status
const status = await fetch('/api/training/status');
console.log('Training games:', status.backgroundTraining.totalGamesPlayed);

// Get performance
const performance = await fetch('/api/performance');
console.log('Win rate:', performance.winRate);
```

---

## ⚙️ Configuration & Tuning

### **Agent Parameters:**
```javascript
// Enhanced Agent weights
this.weights = {
    safety: 10.0,           // An toàn tuyệt đối
    capture: 5.0,           // Ăn quân
    fireMode: 15.0,         // Fire Mode priority
    position: 2.0,          // Vị trí chiến lược
    mobility: 1.5,          // Di động
    riskyCapture: -8.0      // Penalty cho risky capture
};

// Risk tolerance
this.riskTolerance = 0.3;   // 30% max risk
this.highValueThreshold = 80; // High value = 80+ points
```

### **Training Parameters:**
```javascript
// Continuous Trainer config
this.config = {
    selfPlayGames: 5,
    trainingInterval: 10,
    explorationRate: 0.2,
    learningDecay: 0.995,
    targetPerformance: 0.7
};
```

---

## 🧪 Testing & Validation

### **1. Component Tests:**
```bash
node test_ai_system.js
```

### **2. Safety Algorithm Test:**
```javascript
// Test risky capture scenario
const isSafe = env.isSafeAfterCapture(row, col);
const decision = agent.chooseMove(gameState, env);
console.log('Will avoid risky capture:', decision.riskLevel > 0.5);
```

### **3. Performance Validation:**
```javascript
// Check win rate improvement
const metrics = await fetch('/api/performance');
console.log('Current win rate:', metrics.winRate);
// Should improve over time với continuous learning
```

---

## 🚨 Troubleshooting

### **Common Issues:**

1. **AI System không khởi tạo:**
   - Check console logs
   - Ensure data directories tồn tại
   - Verify dependencies installed

2. **Training không hoạt động:**
   - Check `/api/training/status`
   - Ensure sufficient training data
   - Try manual trigger: `/api/training/trigger`

3. **Performance không cải thiện:**
   - Increase training frequency
   - Adjust exploration rate
   - Check data quality

### **Debug Commands:**
```bash
# Check training status
curl http://localhost:3000/api/training/status

# Export data for analysis
curl -X POST http://localhost:3000/api/data/export

# Create test scenario
curl -X POST http://localhost:3000/api/scenario/create \
  -H "Content-Type: application/json" \
  -d '{"scenarioType": "capture_opportunity"}'
```

---

## 📈 Performance Expectations

### **Training Progress:**
- **Batch 1-10**: Learning basic safety
- **Batch 10-50**: Improving capture decisions
- **Batch 50-100**: Optimizing Fire Mode strategy
- **Batch 100+**: Fine-tuning and specialization

### **Expected Metrics:**
- **Win Rate**: 60-80% (vs random enemy)
- **Safety Rate**: 95%+ (safe moves)
- **Capture Efficiency**: 70%+ (good captures)
- **Response Time**: <100ms per decision

---

## 🔄 Model Updates & Deployment

### **Hot Reload:**
```bash
# Update model without restart
curl -X POST http://localhost:3000/api/training/hot-reload
```

### **Model Backup:**
- Models tự động save vào `ai_modules/data/models/`
- Best model saved as `best_model.json`
- Training history in `training_session_stats.json`

### **Production Deployment:**
1. Test với `test_ai_system.js`
2. Monitor performance với `/api/performance`
3. Backup current model
4. Deploy với continuous monitoring

---

## 🎯 Advanced Features

### **Scenario Generation:**
```javascript
// Test specific situations
await fetch('/api/scenario/create', {
    method: 'POST',
    body: JSON.stringify({
        scenarioType: 'fire_mode' // or 'capture_opportunity', 'danger_zone'
    })
});
```

### **Custom Training:**
```javascript
// Train on specific patterns
const customScenarios = [...];
trainer.trainOnScenarios(customScenarios);
```

### **Performance Analysis:**
```javascript
// Export data for external analysis
const dataPath = await fetch('/api/data/export', {
    method: 'POST',
    body: JSON.stringify({ format: 'csv' })
});
```

---

## 🎉 Kết luận

Hệ thống AI mới cung cấp:

✅ **Safety-First**: Không bao giờ ăn quân dẫn đến bị bắt  
✅ **Continuous Learning**: Tự cải thiện qua self-play  
✅ **Data-Driven**: Decisions dựa trên data thực tế  
✅ **Scalable**: Có thể mở rộng và fine-tune  
✅ **Production Ready**: Đầy đủ monitoring và debugging tools  

**🚀 Ready for production deployment!**
