# 🤖 AI Self-Play Training Guide

## 🎯 **Tổng quan**
AI system có thể tự chơi với nhau để train liên tục **mà không cần bạn chơi**!

## 🚀 **Cách sử dụng AI Self-Play**

### **Phương pháp 1: Tự động (Khuyến nghị)**
```bash
# 1. Start server trong window riêng
Start-Process cmd -ArgumentList "/k", "npm start"

# 2. Đợi 5 giây cho server khởi động

# 3. Start AI self-play monitor
npm run self-play
```

### **Phương pháp 2: Manual monitoring**
```bash
# Terminal 1: Start server
npm start

# Terminal 2: Start monitoring
npm run ai-monitor
```

### **Phương pháp 3: Quick check status**
```bash
npm run ai-check
```

## 📊 **Các lệnh hữu ích**

| Lệnh | Mô tả |
|------|--------|
| `npm run self-play` | Start AI self-play với monitor 15s |
| `npm run ai-monitor` | Monitor với update 20s |
| `npm run ai-check` | Check status nhanh |
| `npm run ai-train` | Manual trigger 1 training batch |
| `npm run ai-status` | Xem detailed status |
| `npm run ai-performance` | Xem performance metrics |

## 🎮 **AI Self-Play hoạt động như thế nào?**

### **1. Background Training:**
- ✅ AI tự tạo games mới liên tục
- ✅ Mỗi game có 2 AI chơi với nhau
- ✅ Thu thập data: moves, scores, outcomes
- ✅ Tự động train model mới từ data

### **2. Continuous Learning:**
- ✅ **Self-play batches**: 5 games mỗi lần
- ✅ **Auto-trigger**: Tự động start batch mới
- ✅ **Performance tracking**: Monitor win rate, scores
- ✅ **Hot-reload**: Update model không cần restart

### **3. Safety Features:**
- ✅ **Safety-after-capture**: Check nguy hiểm trước khi ăn quân
- ✅ **Risk assessment**: Đánh giá rủi ro cho mọi move
- ✅ **Fire Mode optimization**: Ưu tiên capture Tướng địch

## 📈 **Metrics được tracking**

### **Training Stats:**
- **Total Games Played**: Tổng số games đã chơi
- **Training Iterations**: Số lần train model
- **Best Performance**: Performance cao nhất đạt được
- **Background Training Status**: Active/Idle

### **Performance Metrics:**
- **Win Rate**: Tỉ lệ thắng (%)
- **Average Score**: Điểm trung bình mỗi game
- **Average Turns**: Số turns trung bình (survival)
- **Recent Games**: 10 games gần nhất

## 🎯 **Mục tiêu AI Training**

### **Short-term Goals:**
- ✅ Survive lâu hơn (>100 turns)
- ✅ Score cao hơn (>3000 điểm)
- ✅ Ít bị capture hơn

### **Long-term Goals:**
- ✅ Master Fire Mode strategy
- ✅ Perfect safety decisions
- ✅ Optimal risk/reward balance
- ✅ Beat human players consistently

## 🛠️ **Troubleshooting**

### **Server không start:**
```bash
# Check port 3000 có bị dùng không
netstat -an | findstr :3000

# Restart server
taskkill /f /im node.exe
npm start
```

### **AI không train:**
```bash
# Manual trigger
npm run ai-train

# Check status
npm run ai-check
```

### **Monitor không hoạt động:**
```bash
# Kill existing monitors
taskkill /f /im node.exe
taskkill /f /im cmd.exe

# Restart everything
npm start
# Wait 5 seconds
npm run self-play
```

## 🎉 **Kết quả mong đợi**

### **Sau 1 giờ:**
- 📊 100+ games completed
- 📈 Performance > 0.1
- ⭐ Average score > 2000

### **Sau 1 ngày:**
- 📊 1000+ games completed  
- 📈 Performance > 0.3
- ⭐ Average score > 4000
- 🏆 Win rate > 70%

### **Sau 1 tuần:**
- 📊 10,000+ games completed
- 📈 Performance > 0.5
- ⭐ Average score > 5000
- 🏆 Win rate > 85%
- 🧠 **AI trở thành Xiangqi master!**

## 💡 **Tips**

1. **Để AI chạy 24/7** để tối đa training data
2. **Check status** định kỳ để ensure training progress
3. **Monitor scores** - nếu giảm có thể cần restart
4. **Game files** được lưu trong `ai_modules/data/games/`
5. **Performance data** có thể export cho analysis

---

**🎮 Enjoy watching your AI become a Xiangqi grandmaster! 🏆**
