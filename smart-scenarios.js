// Smart Scenario Generator cho AI Training
class SmartScenarioGenerator {
    constructor() {
        this.difficultyLevels = ['easy', 'medium', 'hard', 'expert'];
        this.patternTypes = ['aggressive', 'defensive', 'trapping', 'positioning'];
    }

    // Tạo challenging enemy patterns thay vì random
    generateChallengingScenarios(count = 100) {
        const scenarios = [];
        
        for (let i = 0; i < count; i++) {
            const difficulty = this.difficultyLevels[Math.floor(i / (count / 4))];
            const pattern = this.patternTypes[i % this.patternTypes.length];
            
            scenarios.push(this.createScenarioByPattern(pattern, difficulty, i));
        }
        
        return scenarios;
    }

    createScenarioByPattern(pattern, difficulty, index) {
        const board = Array(9).fill().map(() => Array(8).fill(null));
        
        // Player xe position - varied based on scenario
        const playerPositions = [
            { row: 4, col: 3 }, // center
            { row: 0, col: 0 }, // corner
            { row: 8, col: 7 }, // opposite corner
            { row: 4, col: 0 }, // side
            { row: 0, col: 3 }  // edge
        ];
        const playerXe = playerPositions[index % playerPositions.length];
        
        let enemyPieces = [];
        
        switch (pattern) {
            case 'aggressive':
                enemyPieces = this.createAggressivePattern(playerXe, difficulty);
                break;
            case 'defensive':
                enemyPieces = this.createDefensivePattern(playerXe, difficulty);
                break;
            case 'trapping':
                enemyPieces = this.createTrappingPattern(playerXe, difficulty);
                break;
            case 'positioning':
                enemyPieces = this.createPositioningPattern(playerXe, difficulty);
                break;
        }

        return {
            id: `scenario_${pattern}_${difficulty}_${index}`,
            pattern: pattern,
            difficulty: difficulty,
            initialState: {
                board: board,
                playerXe: { ...playerXe, type: 'xe', isEnemy: false },
                enemyPieces: enemyPieces,
                validMoves: [],
                dangerZones: [],
                turnCount: 0,
                score: 0
            },
            maxTurns: this.getMaxTurns(difficulty),
            expectedOutcome: this.getExpectedOutcome(pattern, difficulty)
        };
    }

    // AGGRESSIVE PATTERN - Direct attack on player
    createAggressivePattern(playerXe, difficulty) {
        const enemies = [];
        const difficultyMultiplier = this.getDifficultyMultiplier(difficulty);
        
        // Xe-dich attacking from same row/column
        if (Math.random() < 0.7 * difficultyMultiplier) {
            const attackRow = playerXe.row;
            const attackCol = playerXe.col + (Math.random() < 0.5 ? 3 : -3);
            if (this.isValidPosition(attackRow, attackCol)) {
                enemies.push({ row: attackRow, col: attackCol, type: 'xe-dich', isEnemy: true });
            }
        }

        // Phao với trajectory toward player
        if (Math.random() < 0.6 * difficultyMultiplier) {
            const phaoRow = playerXe.row + (Math.random() < 0.5 ? 2 : -2);
            const phaoCol = playerXe.col;
            if (this.isValidPosition(phaoRow, phaoCol)) {
                enemies.push({ row: phaoRow, col: phaoCol, type: 'phao', isEnemy: true });
                // Add blocking piece for phao
                const blockRow = playerXe.row + (phaoRow > playerXe.row ? 1 : -1);
                if (this.isValidPosition(blockRow, phaoCol)) {
                    enemies.push({ row: blockRow, col: phaoCol, type: 'tot', isEnemy: true });
                }
            }
        }

        // Tuong-dich nearby for immediate pressure
        if (difficulty !== 'easy') {
            const tuongRow = playerXe.row + (Math.random() < 0.5 ? 2 : -2);
            const tuongCol = playerXe.col + (Math.random() < 0.5 ? 2 : -2);
            if (this.isValidPosition(tuongRow, tuongCol)) {
                enemies.push({ row: tuongRow, col: tuongCol, type: 'tuong-dich', isEnemy: true });
            }
        }

        return enemies;
    }

    // DEFENSIVE PATTERN - Control key squares, block escape routes
    createDefensivePattern(playerXe, difficulty) {
        const enemies = [];
        const difficultyMultiplier = this.getDifficultyMultiplier(difficulty);
        
        // Control center squares
        const centerSquares = [
            { row: 4, col: 3 }, { row: 4, col: 4 },
            { row: 3, col: 3 }, { row: 3, col: 4 },
            { row: 5, col: 3 }, { row: 5, col: 4 }
        ];

        centerSquares.forEach(square => {
            if (Math.random() < 0.4 * difficultyMultiplier && 
                (square.row !== playerXe.row || square.col !== playerXe.col)) {
                enemies.push({ ...square, type: 'si', isEnemy: true });
            }
        });

        // Block escape routes
        const escapeBlockers = [
            { row: playerXe.row, col: 0 },
            { row: playerXe.row, col: 7 },
            { row: 0, col: playerXe.col },
            { row: 8, col: playerXe.col }
        ];

        escapeBlockers.forEach(blocker => {
            if (Math.random() < 0.3 * difficultyMultiplier && 
                this.isValidPosition(blocker.row, blocker.col)) {
                enemies.push({ ...blocker, type: 'ma', isEnemy: true });
            }
        });

        return enemies;
    }

    // TRAPPING PATTERN - Surround and limit movement
    createTrappingPattern(playerXe, difficulty) {
        const enemies = [];
        const difficultyMultiplier = this.getDifficultyMultiplier(difficulty);
        
        // Create a box around player
        const trapPositions = [
            { row: playerXe.row - 1, col: playerXe.col - 1 },
            { row: playerXe.row - 1, col: playerXe.col + 1 },
            { row: playerXe.row + 1, col: playerXe.col - 1 },
            { row: playerXe.row + 1, col: playerXe.col + 1 },
            { row: playerXe.row - 2, col: playerXe.col },
            { row: playerXe.row + 2, col: playerXe.col },
            { row: playerXe.row, col: playerXe.col - 2 },
            { row: playerXe.row, col: playerXe.col + 2 }
        ];

        trapPositions.forEach((pos, index) => {
            if (Math.random() < 0.5 * difficultyMultiplier && 
                this.isValidPosition(pos.row, pos.col)) {
                const pieceType = index < 4 ? 'ma' : 'tot';
                enemies.push({ ...pos, type: pieceType, isEnemy: true });
            }
        });

        // Add powerful piece for final pressure
        if (difficulty === 'hard' || difficulty === 'expert') {
            const finalPressure = { 
                row: playerXe.row + 3, 
                col: playerXe.col, 
                type: 'xe-dich', 
                isEnemy: true 
            };
            if (this.isValidPosition(finalPressure.row, finalPressure.col)) {
                enemies.push(finalPressure);
            }
        }

        return enemies;
    }

    // POSITIONING PATTERN - Strategic positioning for long-term advantage
    createPositioningPattern(playerXe, difficulty) {
        const enemies = [];
        const difficultyMultiplier = this.getDifficultyMultiplier(difficulty);
        
        // Place pieces for positional advantage
        const strategicPositions = [
            { row: 2, col: 2, type: 'tuong' },
            { row: 2, col: 5, type: 'tuong' },
            { row: 6, col: 2, type: 'tuong' },
            { row: 6, col: 5, type: 'tuong' },
            { row: 1, col: 1, type: 'phao' },
            { row: 1, col: 6, type: 'phao' },
            { row: 7, col: 1, type: 'phao' },
            { row: 7, col: 6, type: 'phao' }
        ];

        strategicPositions.forEach(pos => {
            if (Math.random() < 0.4 * difficultyMultiplier && 
                this.isValidPosition(pos.row, pos.col)) {
                enemies.push({ ...pos, isEnemy: true });
            }
        });

        // Add general for coordination
        if (difficulty !== 'easy') {
            enemies.push({ 
                row: 4, 
                col: 4, 
                type: 'tuong-dich', 
                isEnemy: true 
            });
        }

        return enemies;
    }

    // Helper methods
    getDifficultyMultiplier(difficulty) {
        const multipliers = {
            'easy': 0.5,
            'medium': 0.7,
            'hard': 0.9,
            'expert': 1.0
        };
        return multipliers[difficulty] || 0.7;
    }

    getMaxTurns(difficulty) {
        const maxTurns = {
            'easy': 50,
            'medium': 40,
            'hard': 30,
            'expert': 25
        };
        return maxTurns[difficulty] || 40;
    }

    getExpectedOutcome(pattern, difficulty) {
        // Define expected learning outcomes
        return {
            pattern: pattern,
            difficulty: difficulty,
            focusAreas: this.getFocusAreas(pattern),
            survivalRate: this.getExpectedSurvivalRate(difficulty)
        };
    }

    getFocusAreas(pattern) {
        const focusMap = {
            'aggressive': ['immediate_threat_response', 'escape_planning', 'counter_attack'],
            'defensive': ['positional_play', 'space_control', 'patient_play'],
            'trapping': ['confined_space_play', 'break_out_tactics', 'sacrifice_consideration'],
            'positioning': ['long_term_planning', 'piece_coordination', 'strategic_movement']
        };
        return focusMap[pattern] || ['general_improvement'];
    }

    getExpectedSurvivalRate(difficulty) {
        const rates = {
            'easy': 0.8,
            'medium': 0.6,
            'hard': 0.4,
            'expert': 0.2
        };
        return rates[difficulty] || 0.6;
    }

    isValidPosition(row, col) {
        return row >= 0 && row < 9 && col >= 0 && col < 8;
    }

    // Generate progressive training curriculum
    generateProgressiveCurriculum() {
        const curriculum = [];
        
        // Phase 1: Basic survival (100 scenarios)
        curriculum.push(...this.generateChallengingScenarios(100));
        
        // Phase 2: Pattern recognition (150 scenarios)
        curriculum.push(...this.generatePatternSpecificScenarios(150));
        
        // Phase 3: Advanced tactics (200 scenarios) 
        curriculum.push(...this.generateAdvancedScenarios(200));
        
        return curriculum;
    }

    generatePatternSpecificScenarios(count) {
        const scenarios = [];
        const patterns = ['aggressive', 'trapping'];
        
        for (let i = 0; i < count; i++) {
            const pattern = patterns[i % patterns.length];
            const difficulty = i < count/2 ? 'medium' : 'hard';
            scenarios.push(this.createScenarioByPattern(pattern, difficulty, i));
        }
        
        return scenarios;
    }

    generateAdvancedScenarios(count) {
        const scenarios = [];
        
        for (let i = 0; i < count; i++) {
            const pattern = this.patternTypes[i % this.patternTypes.length];
            const difficulty = i < count/3 ? 'hard' : 'expert';
            scenarios.push(this.createScenarioByPattern(pattern, difficulty, i));
        }
        
        return scenarios;
    }
}

module.exports = SmartScenarioGenerator;