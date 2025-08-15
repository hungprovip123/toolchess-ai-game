const express = require('express');
const path = require('path');
const EnhancedToolchessAgent = require('./ai_modules/ai_agent/enhanced_agent');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static('.'));

// Khoi tao AI
const enhancedAI = new EnhancedToolchessAgent();

// Routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.post('/api/ai-hint-enhanced', (req, res) => {
    try {
        console.log('🎯 Nhan request AI hint...');
        console.log('📋 Request body:', JSON.stringify(req.body, null, 2));
        
        // Frontend gui gameState truc tiep, khong nested
        const gameState = req.body;
        const environment = req.body.environment || {};
        
        console.log('🎮 GameState board:', gameState.board ? 'co board' : 'KHONG co board');
        console.log('🎮 GameState keys:', Object.keys(gameState));
        
        const result = enhancedAI.chooseMove(gameState, environment);
        
        if (result) {
            res.json({
                success: true,
                move: result.move,
                score: result.score,
                confidence: result.confidence,
                reason: result.reason
            });
        } else {
            res.json({
                success: false,
                message: "AI khong tim thay nuoc di tot"
            });
        }
    } catch (error) {
        console.error('❌ Loi AI:', error);
        res.json({
            success: false,
            message: `AI hint failed: ${error.message}`
        });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Server dang chay tai http://localhost:${PORT}`);
    console.log(`🤖 Enhanced AI Agent da san sang!`);
});
