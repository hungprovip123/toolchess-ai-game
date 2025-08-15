# 🧠 Hướng dẫn Train AI Local cho Cờ Tướng

## 📋 Tổng quan

Dự án này cung cấp 3 phương pháp train AI local để chơi cờ tướng giỏi hơn:

1. **Q-Learning AI** (`ml-ai.js`) - Reinforcement Learning
2. **Neural Network AI** (`neural-ai.js`) - Deep Learning
3. **Genetic Algorithm AI** (`genetic-ai.js`) - Evolutionary Algorithm

## 🚀 Cài đặt

### 1. Cài đặt dependencies
```bash
npm install
```

### 2. Cài đặt TensorFlow.js (cho Neural Network)
```bash
npm install @tensorflow/tfjs-node
```

## 🎯 Các phương pháp Training

### 1. **Q-Learning AI** 
**Ưu điểm:**
- Học từ kinh nghiệm qua trial-and-error
- Không cần dữ liệu training sẵn có
- Hiệu quả cho các tình huống đơn giản

**Cách train:**
```bash
# Train Q-Learning AI
npm run train-ml

# Hoặc train trực tiếp
node -e "
const MLChessAI = require('./ml-ai');
const ai = new MLChessAI();
ai.selfPlayTraining(100).then(() => console.log('✅ Training completed'));
"
```

**Tham số có thể điều chỉnh:**
- `learningRate`: 0.1 (tốc độ học)
- `discountFactor`: 0.9 (trọng số tương lai)
- `epsilon`: 0.1 (tỷ lệ khám phá)

### 2. **Neural Network AI**
**Ưu điểm:**
- Có khả năng học patterns phức tạp
- Hiệu quả với dữ liệu lớn
- Có thể generalize tốt

**Cách train:**
```bash
# Train Neural Network AI
npm run train-neural

# Hoặc train trực tiếp
node -e "
const NeuralChessAI = require('./neural-ai');
const ai = new NeuralChessAI();
ai.selfPlayTraining(50).then(() => console.log('✅ Training completed'));
"
```

**Tham số có thể điều chỉnh:**
- `hiddenLayers`: [128, 64, 32] (kiến trúc mạng)
- `learningRate`: 0.001 (tốc độ học)
- `batchSize`: 32 (kích thước batch)
- `epochs`: 100 (số epoch)

### 3. **Genetic Algorithm AI**
**Ưu điểm:**
- Tối ưu hóa các tham số heuristic
- Không cần gradient
- Hiệu quả cho tìm kiếm global optimum

**Cách train:**
```bash
# Train Genetic Algorithm AI
npm run train-genetic

# Hoặc train trực tiếp
node -e "
const GeneticChessAI = require('./genetic-ai');
const ai = new GeneticChessAI();
ai.trainGeneticAlgorithm(100).then(() => console.log('✅ Training completed'));
"
```

**Tham số có thể điều chỉnh:**
- `populationSize`: 50 (kích thước quần thể)
- `mutationRate`: 0.1 (tỷ lệ đột biến)
- `crossoverRate`: 0.8 (tỷ lệ lai ghép)
- `generations`: 100 (số thế hệ)

## 🎮 Train tất cả AI cùng lúc

```bash
# Train tất cả AI và so sánh hiệu suất
npm run train
```

Lệnh này sẽ:
1. Train Q-Learning AI (50 episodes)
2. Train Neural Network AI (30 episodes)
3. Train Genetic Algorithm AI (50 generations)
4. So sánh hiệu suất trên test scenarios
5. Lưu kết quả vào `training-results.json`

## 📊 So sánh hiệu suất

```bash
# Chỉ test hiệu suất các AI đã train
npm run test
```

Kết quả sẽ hiển thị:
- **Win Rate**: Tỷ lệ thắng
- **Avg Score**: Điểm trung bình
- **Time**: Thời gian training

## 🔧 Tùy chỉnh Training

### 1. **Tùy chỉnh Q-Learning**
```javascript
// Trong ml-ai.js
class MLChessAI {
    constructor() {
        this.learningRate = 0.15;    // Tăng tốc độ học
        this.discountFactor = 0.95;  // Tăng trọng số tương lai
        this.epsilon = 0.05;         // Giảm khám phá
    }
}
```

### 2. **Tùy chỉnh Neural Network**
```javascript
// Trong neural-ai.js
class NeuralChessAI {
    constructor() {
        this.hiddenLayers = [256, 128, 64]; // Tăng độ phức tạp
        this.learningRate = 0.0005;          // Giảm tốc độ học
        this.epochs = 200;                   // Tăng số epoch
    }
}
```

### 3. **Tùy chỉnh Genetic Algorithm**
```javascript
// Trong genetic-ai.js
class GeneticChessAI {
    constructor() {
        this.populationSize = 100;   // Tăng quần thể
        this.mutationRate = 0.05;    // Giảm đột biến
        this.generations = 200;      // Tăng thế hệ
    }
}
```

## 📈 Monitoring Training

### 1. **Q-Learning Progress**
```javascript
// Thêm logging trong selfPlayTraining
console.log(`📊 Episode ${episode}: Q-table size = ${this.qTable.size}`);
```

### 2. **Neural Network Progress**
```javascript
// Callback trong model.fit
callbacks: {
    onEpochEnd: (epoch, logs) => {
        console.log(`📊 Epoch ${epoch}: loss=${logs.loss.toFixed(4)}, accuracy=${logs.accuracy.toFixed(4)}`);
    }
}
```

### 3. **Genetic Algorithm Progress**
```javascript
// Logging trong evolve
console.log(`📊 Generation ${generation}: Best fitness = ${this.bestIndividual.fitness.toFixed(2)}`);
```

## 🎯 Tối ưu hóa Performance

### 1. **Tăng tốc độ training**
```javascript
// Sử dụng Web Workers cho parallel processing
const worker = new Worker('./ai-worker.js');
worker.postMessage({ type: 'train', data: gameState });
```

### 2. **Memory optimization**
```javascript
// Clean up tensors trong Neural Network
inputTensor.dispose();
outputTensor.dispose();
prediction.dispose();
```

### 3. **Batch processing**
```javascript
// Process nhiều game states cùng lúc
const batchSize = 32;
for (let i = 0; i < gameStates.length; i += batchSize) {
    const batch = gameStates.slice(i, i + batchSize);
    await this.trainBatch(batch);
}
```

## 🔍 Debug và Troubleshooting

### 1. **Lỗi TensorFlow.js**
```bash
# Kiểm tra version
npm list @tensorflow/tfjs-node

# Reinstall nếu cần
npm uninstall @tensorflow/tfjs-node
npm install @tensorflow/tfjs-node
```

### 2. **Memory issues**
```javascript
// Thêm garbage collection
if (global.gc) {
    global.gc();
}
```

### 3. **Training không hội tụ**
```javascript
// Giảm learning rate
this.learningRate = 0.01; // Thay vì 0.1

// Tăng exploration
this.epsilon = 0.2; // Thay vì 0.1
```

## 📁 File Structure

```
chess-ai-game/
├── ml-ai.js              # Q-Learning AI
├── neural-ai.js          # Neural Network AI
├── genetic-ai.js         # Genetic Algorithm AI
├── train-ai.js           # Training script tổng hợp
├── ai-model.json         # Q-Learning model
├── neural-model/         # Neural Network model
├── genetic-model.json    # Genetic Algorithm model
├── training-results.json # Kết quả training
└── TRAINING_GUIDE.md    # Hướng dẫn này
```

## 🎉 Kết quả mong đợi

Sau khi training, bạn sẽ thấy:

1. **Q-Learning AI**: 
   - Win Rate: 60-80%
   - Training time: 30-60s
   - File size: 1-5MB

2. **Neural Network AI**:
   - Win Rate: 70-90%
   - Training time: 2-5 phút
   - File size: 10-50MB

3. **Genetic Algorithm AI**:
   - Win Rate: 65-85%
   - Training time: 1-3 phút
   - File size: 1-10MB

## 🚀 Next Steps

1. **Hybrid AI**: Kết hợp nhiều phương pháp
2. **Advanced Features**: 
   - Opening book
   - Endgame database
   - Position evaluation
3. **Real-time Learning**: Học từ game thực tế
4. **Distributed Training**: Train trên nhiều máy

---

**🎮 Chúc bạn training AI thành công! 🚀** 