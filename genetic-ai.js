// Genetic Algorithm để tối ưu hóa AI cờ tướng
const fs = require('fs');

class GeneticChessAI {
    constructor() {
        this.populationSize = 100; // Tăng population
        this.generations = 200; // Tăng generations
        this.mutationRate = 0.08; // Giảm mutation rate
        this.crossoverRate = 0.85; // Tăng crossover rate
        this.population = [];
        this.bestIndividual = null;
        this.modelPath = './genetic-model.json';
        
        this.loadModel();
    }

    // Cấu trúc của một individual (AI parameters) - Cải thiện để đạt 4000+ điểm
    createIndividual() {
        return {
            // Piece values với quân mới
            pieceValues: {
                'xe': Math.random() * 100 + 50,
                'xe-dich': Math.random() * 50 + 30,
                'phao': Math.random() * 80 + 40,
                'tuong': Math.random() * 60 + 30,
                'tuong-dich': Math.random() * 150 + 80,
                'si': Math.random() * 40 + 20,
                'ma': Math.random() * 40 + 20,
                'tot': Math.random() * 30 + 10
            },
            
            // Position weights - Tăng trọng số
            centerControlWeight: Math.random() * 200 + 50,
            edgePenalty: Math.random() * 150 + 50,
            cornerPenalty: Math.random() * 250 + 100,
            
            // Safety weights - Tăng trọng số an toàn
            safetyBonus: Math.random() * 200 + 100,
            dangerPenalty: Math.random() * 300 + 150,
            
            // Strategic weights - Tăng trọng số chiến lược
            escapeRouteWeight: Math.random() * 100 + 50,
            enemyDistanceWeight: Math.random() * 60 + 30,
            captureBonus: Math.random() * 400 + 200,
            
            // Check weights - Tăng trọng số chiếu
            checkPenalty: Math.random() * 500 + 200,
            checkmateBonus: Math.random() * 1000 + 500,
            
            // New weights for better performance
            survivalBonus: Math.random() * 300 + 150,
            mobilityWeight: Math.random() * 100 + 50,
            territoryControlWeight: Math.random() * 150 + 75,
            
            // Fitness score
            fitness: 0
        };
    }

    // Khởi tạo population
    initializePopulation() {
        this.population = [];
        for (let i = 0; i < this.populationSize; i++) {
            this.population.push(this.createIndividual());
        }
    }

    // Đánh giá fitness của một individual - Cải thiện để đạt 4000+ điểm
    evaluateFitness(individual, gameScenarios) {
        let totalScore = 0;
        let gamesPlayed = 0;
        
        for (let scenario of gameScenarios) {
            const score = this.playScenario(individual, scenario);
            totalScore += score;
            gamesPlayed++;
        }
        
        individual.fitness = gamesPlayed > 0 ? totalScore / gamesPlayed : 0;
        return individual.fitness;
    }

    // Chơi một scenario với individual - Cải thiện scoring
    playScenario(individual, scenario) {
        let score = 0;
        let gameState = JSON.parse(JSON.stringify(scenario.initialState));
        
        for (let turn = 0; turn < scenario.maxTurns; turn++) {
            const validMoves = this.getValidMoves(gameState);
            
            if (validMoves.length === 0) break;
            
            // Chọn move tốt nhất theo individual
            const bestMove = this.selectBestMove(individual, gameState, validMoves);
            
            if (!bestMove) break;
            
            // Thực hiện move
            gameState = this.simulateMove(gameState, bestMove);
            
            // Tính điểm - Cải thiện scoring system
            score += this.calculateMoveScore(individual, bestMove, gameState);
            
            // Bonus cho survival
            if (turn > 10) {
                score += individual.survivalBonus;
            }
            
            // Bonus cho mobility
            const mobility = this.calculateMobility(gameState);
            score += mobility * individual.mobilityWeight;
            
            // Bonus cho territory control
            const territoryControl = this.calculateTerritoryControl(gameState);
            score += territoryControl * individual.territoryControlWeight;
            
            // Kiểm tra kết thúc game
            if (this.isGameOver(gameState)) {
                score += this.calculateGameEndScore(gameState);
                break;
            }
        }
        
        return score;
    }

    // Chọn move tốt nhất theo individual
    selectBestMove(individual, gameState, validMoves) {
        let bestMove = null;
        let bestScore = -Infinity;
        
        for (let move of validMoves) {
            const score = this.evaluateMove(individual, move, gameState);
            if (score > bestScore) {
                bestScore = score;
                bestMove = move;
            }
        }
        
        return bestMove;
    }

    // Đánh giá một move theo individual - Cải thiện để đạt 4000+ điểm
    evaluateMove(individual, move, gameState) {
        let score = 0;
        const { row, col } = move;
        
        // Capture opportunity - Ưu tiên cao nhất
        const targetPiece = gameState.board[row][col];
        if (targetPiece && targetPiece.isEnemy) {
            const pieceValue = individual.pieceValues[targetPiece.type] || 10;
            score += pieceValue * individual.captureBonus; // Tăng mạnh reward cho việc ăn quân
            console.log(`🎯 Cơ hội ăn ${targetPiece.type} (${pieceValue} điểm) - Score: ${score}`);
        }
        
        // Safety check - Chỉ penalty nếu thực sự nguy hiểm
        if (this.isPositionUnderAttack(row, col, gameState.enemyPieces, gameState.board)) {
            const dangerLevel = this.calculateDangerLevel(row, col, gameState);
            if (dangerLevel > 0.8) { // Chỉ tránh nếu rất nguy hiểm
                score -= individual.dangerPenalty * 0.5;
                console.log(`⚠️ Vị trí nguy hiểm (${dangerLevel.toFixed(2)}) - Score: ${score}`);
            } else {
                // Nếu nguy hiểm thấp, vẫn có thể chấp nhận để tấn công
                score += individual.safetyBonus * 0.3;
            }
        } else {
            score += individual.safetyBonus;
        }
        
        // Strategic positioning - Tăng reward cho vị trí tấn công
        score += this.evaluatePosition(individual, row, col, gameState);
        
        // Escape routes - Quan trọng nhưng không quá cao
        const escapeRoutes = this.countEscapeRoutes(row, col, gameState.board);
        score += escapeRoutes * individual.escapeRouteWeight;
        
        // Distance from enemies - Giảm penalty, cho phép tiếp cận
        const minEnemyDistance = this.getMinEnemyDistance(row, col, gameState.enemyPieces);
        if (minEnemyDistance >= 1) { // Giảm yêu cầu khoảng cách
            score += minEnemyDistance * individual.enemyDistanceWeight;
        }
        
        // Check for checkmate opportunity - Tăng mạnh reward
        if (this.canCheckmateFromPosition(row, col, gameState)) {
            score += individual.checkmateBonus * 2; // Tăng gấp đôi
            console.log(`♟️ Cơ hội chiếu! - Score: ${score}`);
        }
        
        // Center control bonus - Quan trọng cho tấn công
        const centerRow = 4, centerCol = 3.5;
        const distanceToCenter = Math.abs(row - centerRow) + Math.abs(col - centerCol);
        if (distanceToCenter <= 2) { // Tăng range
            score += individual.centerControlWeight;
        }
        
        // Attack bonus - Thêm reward cho việc tấn công
        const attackOpportunities = this.countAttackOpportunities(row, col, gameState);
        score += attackOpportunities * individual.captureBonus * 0.5;
        
        return score;
    }

    evaluatePosition(individual, row, col, gameState) {
        let score = 0;
        
        // Center control - Tăng reward
        const centerRow = 4;
        const centerCol = 3.5;
        const distanceToCenter = Math.abs(row - centerRow) + Math.abs(col - centerCol);
        if (distanceToCenter <= 1) {
            score += individual.centerControlWeight;
        }
        
        // Avoid corners and edges - Tăng penalty
        if ((row === 0 || row === 8) && (col === 0 || col === 7)) {
            score -= individual.cornerPenalty;
        } else if (row === 0 || row === 8 || col === 0 || col === 7) {
            score -= individual.edgePenalty;
        }
        
        return score;
    }

    // Thêm các helper methods mới
    calculateMobility(gameState) {
        if (!gameState.playerXe) return 0;
        
        const validMoves = this.getValidMoves(gameState);
        return validMoves.length * 10; // Bonus cho nhiều lựa chọn
    }

    calculateTerritoryControl(gameState) {
        if (!gameState.playerXe) return 0;
        
        let control = 0;
        const { row, col } = gameState.playerXe;
        
        // Check control of center area
        if (row >= 3 && row <= 5 && col >= 2 && col <= 5) {
            control += 50;
        }
        
        // Check control of enemy territory
        if (row <= 3) {
            control += 30;
        }
        
        return control;
    }

    // Crossover (lai ghép) - Cải thiện
    crossover(parent1, parent2) {
        const child = this.createIndividual();
        
        // Crossover piece values
        for (let pieceType in child.pieceValues) {
            if (Math.random() < 0.5) {
                child.pieceValues[pieceType] = parent1.pieceValues[pieceType];
            } else {
                child.pieceValues[pieceType] = parent2.pieceValues[pieceType];
            }
        }
        
        // Crossover weights với mutation nhỏ
        child.centerControlWeight = Math.random() < 0.5 ? parent1.centerControlWeight : parent2.centerControlWeight;
        child.edgePenalty = Math.random() < 0.5 ? parent1.edgePenalty : parent2.edgePenalty;
        child.cornerPenalty = Math.random() < 0.5 ? parent1.cornerPenalty : parent2.cornerPenalty;
        child.safetyBonus = Math.random() < 0.5 ? parent1.safetyBonus : parent2.safetyBonus;
        child.dangerPenalty = Math.random() < 0.5 ? parent1.dangerPenalty : parent2.dangerPenalty;
        child.escapeRouteWeight = Math.random() < 0.5 ? parent1.escapeRouteWeight : parent2.escapeRouteWeight;
        child.enemyDistanceWeight = Math.random() < 0.5 ? parent1.enemyDistanceWeight : parent2.enemyDistanceWeight;
        child.captureBonus = Math.random() < 0.5 ? parent1.captureBonus : parent2.captureBonus;
        child.checkPenalty = Math.random() < 0.5 ? parent1.checkPenalty : parent2.checkPenalty;
        child.checkmateBonus = Math.random() < 0.5 ? parent1.checkmateBonus : parent2.checkmateBonus;
        child.survivalBonus = Math.random() < 0.5 ? parent1.survivalBonus : parent2.survivalBonus;
        child.mobilityWeight = Math.random() < 0.5 ? parent1.mobilityWeight : parent2.mobilityWeight;
        child.territoryControlWeight = Math.random() < 0.5 ? parent1.territoryControlWeight : parent2.territoryControlWeight;
        
        return child;
    }

    // Mutation (đột biến) - Cải thiện
    mutate(individual) {
        if (Math.random() < this.mutationRate) {
            // Mutate piece values
            for (let pieceType in individual.pieceValues) {
                individual.pieceValues[pieceType] += (Math.random() - 0.5) * 30; // Tăng mutation range
                individual.pieceValues[pieceType] = Math.max(1, individual.pieceValues[pieceType]);
            }
        }
        
        if (Math.random() < this.mutationRate) {
            individual.centerControlWeight += (Math.random() - 0.5) * 40; // Tăng mutation range
            individual.centerControlWeight = Math.max(1, individual.centerControlWeight);
        }
        
        if (Math.random() < this.mutationRate) {
            individual.safetyBonus += (Math.random() - 0.5) * 40; // Tăng mutation range
            individual.safetyBonus = Math.max(1, individual.safetyBonus);
        }
        
        if (Math.random() < this.mutationRate) {
            individual.dangerPenalty += (Math.random() - 0.5) * 100; // Tăng mutation range
            individual.dangerPenalty = Math.max(1, individual.dangerPenalty);
        }
        
        if (Math.random() < this.mutationRate) {
            individual.captureBonus += (Math.random() - 0.5) * 100; // Tăng mutation range
            individual.captureBonus = Math.max(1, individual.captureBonus);
        }
        
        if (Math.random() < this.mutationRate) {
            individual.checkmateBonus += (Math.random() - 0.5) * 200; // Tăng mutation range
            individual.checkmateBonus = Math.max(1, individual.checkmateBonus);
        }
    }

    // Selection (chọn lọc) - Cải thiện
    selectParent() {
        // Tournament selection với kích thước lớn hơn
        const tournamentSize = 5; // Tăng tournament size
        let bestIndividual = null;
        
        for (let i = 0; i < tournamentSize; i++) {
            const randomIndex = Math.floor(Math.random() * this.population.length);
            const individual = this.population[randomIndex];
            
            if (!bestIndividual || individual.fitness > bestIndividual.fitness) {
                bestIndividual = individual;
            }
        }
        
        return bestIndividual;
    }

    // Evolve population - Cải thiện
    evolve(gameScenarios) {
        console.log('🧬 Bắt đầu genetic algorithm evolution...');
        
        // Evaluate current population
        for (let individual of this.population) {
            this.evaluateFitness(individual, gameScenarios);
        }
        
        // Sort by fitness
        this.population.sort((a, b) => b.fitness - a.fitness);
        
        // Keep best individual
        this.bestIndividual = JSON.parse(JSON.stringify(this.population[0]));
        
        // Create new population với elitism cao hơn
        const newPopulation = [this.bestIndividual]; // Elitism
        
        while (newPopulation.length < this.populationSize) {
            if (Math.random() < this.crossoverRate) {
                // Crossover
                const parent1 = this.selectParent();
                const parent2 = this.selectParent();
                const child = this.crossover(parent1, parent2);
                
                // Mutation
                this.mutate(child);
                
                newPopulation.push(child);
            } else {
                // Mutation only
                const parent = this.selectParent();
                const child = JSON.parse(JSON.stringify(parent));
                this.mutate(child);
                newPopulation.push(child);
            }
        }
        
        this.population = newPopulation;
    }

    // Train genetic algorithm - Cải thiện
    async trainGeneticAlgorithm(generations = 200) {
        console.log(`🧬 Bắt đầu genetic algorithm training với ${generations} generations...`);
        
        // Tạo training scenarios với nhiều quân địch hơn
        const gameScenarios = this.createTrainingScenarios();
        
        // Khởi tạo population
        this.initializePopulation();
        
        for (let generation = 0; generation < generations; generation++) {
            this.evolve(gameScenarios);
            
            if (generation % 100 === 0) { // Giảm logging frequency cho generations cao hơn
                console.log(`📊 Generation ${generation}: Best fitness = ${this.bestIndividual.fitness.toFixed(2)}`);
            }
        }
        
        console.log('🎉 Genetic algorithm training hoàn thành!');
        console.log('🏆 Best individual fitness:', this.bestIndividual.fitness.toFixed(2));
        
        this.saveModel();
    }

    // Tạo training scenarios với quân mới
    createTrainingScenarios() {
        const scenarios = [];
        
        // Scenario 1: Basic survival với quân mới
        scenarios.push({
            initialState: {
                board: Array(9).fill().map(() => Array(8).fill(null)),
                playerXe: { row: 4, col: 3, type: 'xe', isEnemy: false },
                enemyPieces: [
                    { row: 2, col: 2, type: 'tot', isEnemy: true },
                    { row: 2, col: 5, type: 'phao', isEnemy: true },
                    { row: 1, col: 3, type: 'ma', isEnemy: true },
                    { row: 6, col: 4, type: 'xe-dich', isEnemy: true },
                    { row: 0, col: 4, type: 'tuong-dich', isEnemy: true }
                ],
                validMoves: [],
                dangerZones: [],
                turnCount: 0,
                score: 0
            },
            maxTurns: 30 // Tăng max turns
        });
        
        // Scenario 2: Capture opportunity với quân mới
        scenarios.push({
            initialState: {
                board: Array(9).fill().map(() => Array(8).fill(null)),
                playerXe: { row: 4, col: 3, type: 'xe', isEnemy: false },
                enemyPieces: [
                    { row: 4, col: 5, type: 'xe-dich', isEnemy: true },
                    { row: 6, col: 3, type: 'ma', isEnemy: true },
                    { row: 2, col: 4, type: 'tuong-dich', isEnemy: true }
                ],
                validMoves: [],
                dangerZones: [],
                turnCount: 0,
                score: 0
            },
            maxTurns: 25 // Tăng max turns
        });
        
        // Scenario 3: Center control với quân mới
        scenarios.push({
            initialState: {
                board: Array(9).fill().map(() => Array(8).fill(null)),
                playerXe: { row: 0, col: 0, type: 'xe', isEnemy: false },
                enemyPieces: [
                    { row: 4, col: 4, type: 'tuong-dich', isEnemy: true },
                    { row: 8, col: 7, type: 'xe-dich', isEnemy: true },
                    { row: 2, col: 2, type: 'ma', isEnemy: true }
                ],
                validMoves: [],
                dangerZones: [],
                turnCount: 0,
                score: 0
            },
            maxTurns: 35 // Tăng max turns
        });
        
        return scenarios;
    }

    // Helper methods với quân mới
    getValidMoves(gameState) {
        if (!gameState.playerXe) return [];
        
        const moves = [];
        const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        
        for (let [dr, dc] of directions) {
            let newRow = gameState.playerXe.row + dr;
            let newCol = gameState.playerXe.col + dc;
            
            while (this.isValidPosition(newRow, newCol, gameState.board)) {
                moves.push({ row: newRow, col: newCol });
                
                if (gameState.board[newRow][newCol]) break;
                
                newRow += dr;
                newCol += dc;
            }
        }
        
        return moves;
    }

    simulateMove(gameState, move) {
        const newState = JSON.parse(JSON.stringify(gameState));
        
        if (newState.playerXe) {
            newState.playerXe.row = move.row;
            newState.playerXe.col = move.col;
        }
        
        newState.turnCount++;
        return newState;
    }

    calculateMoveScore(individual, move, gameState) {
        return this.evaluateMove(individual, move, gameState);
    }

    calculateGameEndScore(gameState) {
        if (this.isInCheck(gameState)) {
            return -2000; // Tăng penalty
        }
        
        if (gameState.turnCount > 50) {
            return 2000; // Tăng bonus cho survival
        }
        
        return 0;
    }

    isGameOver(gameState) {
        return this.isInCheck(gameState) || gameState.turnCount >= 100; // Tăng max turns
    }

    isInCheck(gameState) {
        if (!gameState.playerXe) return false;
        return this.isPositionUnderAttack(
            gameState.playerXe.row,
            gameState.playerXe.col,
            gameState.enemyPieces,
            gameState.board
        );
    }

    isPositionUnderAttack(row, col, enemyPieces, board) {
        for (let enemy of enemyPieces) {
            const validMoves = this.getEnemyValidMoves(enemy.row, enemy.col, board);
            for (let move of validMoves) {
                if (move.row === row && move.col === col) {
                    return true;
                }
            }
        }
        return false;
    }

    getEnemyValidMoves(row, col, board) {
        const piece = board[row][col];
        if (!piece || !piece.isEnemy) return [];

        const moves = [];
        
        switch (piece.type) {
            case 'tot':
                // Pawn: 1 step horizontal/vertical
                const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
                for (let [dr, dc] of directions) {
                    const newRow = row + dr;
                    const newCol = col + dc;
                    if (this.isValidPosition(newRow, newCol, board)) {
                        moves.push({ row: newRow, col: newCol });
                    }
                }
                break;
                
            case 'ma':
                // Horse: L-shaped movement
                const horseMoves = [
                    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
                    [1, -2], [1, 2], [2, -1], [2, 1]
                ];
                for (let [dr, dc] of horseMoves) {
                    const newRow = row + dr;
                    const newCol = col + dc;
                    if (this.isValidPosition(newRow, newCol, board)) {
                        // Check if path is blocked
                        const midRow = row + Math.sign(dr) * Math.min(Math.abs(dr), 1);
                        const midCol = col + Math.sign(dc) * Math.min(Math.abs(dc), 1);
                        if (!board[midRow][midCol]) {
                            moves.push({ row: newRow, col: newCol });
                        }
                    }
                }
                break;
                
            case 'xe-dich':
            case 'xe':
                // Rook: unlimited horizontal/vertical
                for (let [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
                    let newRow = row + dr;
                    let newCol = col + dc;
                    while (this.isValidPosition(newRow, newCol, board)) {
                        moves.push({ row: newRow, col: newCol });
                        if (board[newRow][newCol]) break;
                        newRow += dr;
                        newCol += dc;
                    }
                }
                break;
                
            case 'tuong-dich':
                // General: 1 step in any direction
                for (let [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]]) {
                    const newRow = row + dr;
                    const newCol = col + dc;
                    if (this.isValidPosition(newRow, newCol, board)) {
                        moves.push({ row: newRow, col: newCol });
                    }
                }
                break;
                
            case 'si':
                // Advisor: 1 step diagonal
                const diagonalDirections = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
                for (let [dr, dc] of diagonalDirections) {
                    const newRow = row + dr;
                    const newCol = col + dc;
                    if (this.isValidPosition(newRow, newCol, board)) {
                        moves.push({ row: newRow, col: newCol });
                    }
                }
                break;
                
            case 'tuong':
                // Elephant: 2 steps diagonal, can't jump over pieces
                for (let [dr, dc] of diagonalDirections) {
                    const newRow = row + dr * 2;
                    const newCol = col + dc * 2;
                    const midRow = row + dr;
                    const midCol = col + dc;
                    if (this.isValidPosition(newRow, newCol, board) && 
                        this.isValidPosition(midRow, midCol, board) && 
                        !board[midRow][midCol]) {
                        moves.push({ row: newRow, col: newCol });
                    }
                }
                break;
                
            case 'phao':
                // Cannon: unlimited horizontal/vertical, must jump over one piece to capture
                for (let [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
                    let newRow = row + dr;
                    let newCol = col + dc;
                    let jumpedOver = false;
                    
                    while (this.isValidPosition(newRow, newCol, board)) {
                        const targetPiece = board[newRow][newCol];
                        if (!targetPiece) {
                            if (!jumpedOver) {
                                moves.push({ row: newRow, col: newCol });
                            }
                        } else if (!jumpedOver) {
                            jumpedOver = true;
                        } else {
                            if (targetPiece.isEnemy) {
                                moves.push({ row: newRow, col: newCol });
                            }
                            break;
                        }
                        newRow += dr;
                        newCol += dc;
                    }
                }
                break;
        }

        return moves;
    }

    isValidPosition(row, col, board) {
        return row >= 0 && row < 9 && col >= 0 && col < 8;
    }

    countEscapeRoutes(row, col, board) {
        const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        let escapeRoutes = 0;

        for (let [dr, dc] of directions) {
            let newRow = row + dr;
            let newCol = col + dc;
            
            if (this.isValidPosition(newRow, newCol, board) && !board[newRow][newCol]) {
                escapeRoutes++;
            }
        }

        return escapeRoutes;
    }

    getMinEnemyDistance(row, col, enemyPieces) {
        let minDistance = Infinity;

        for (let enemy of enemyPieces) {
            const distance = Math.abs(enemy.row - row) + Math.abs(enemy.col - col);
            if (distance < minDistance) {
                minDistance = distance;
            }
        }

        return minDistance === Infinity ? 10 : minDistance;
    }

    canCheckmateFromPosition(row, col, gameState) {
        const enemyPieces = gameState.enemyPieces;
        if (enemyPieces.length === 0) return false;
        
        let attackablePieces = 0;
        for (let enemy of enemyPieces) {
            const distance = Math.abs(enemy.row - row) + Math.abs(enemy.col - col);
            if (distance <= 2) {
                attackablePieces++;
            }
        }
        
        return attackablePieces >= 2;
    }

    // Thêm method mới để tính mức độ nguy hiểm
    calculateDangerLevel(row, col, gameState) {
        let dangerLevel = 0;
        let totalEnemies = gameState.enemyPieces.length;
        
        for (let enemy of gameState.enemyPieces) {
            const validMoves = this.getEnemyValidMoves(enemy.row, enemy.col, gameState.board);
            const canAttack = validMoves.some(move => move.row === row && move.col === col);
            
            if (canAttack) {
                const pieceValue = this.pieceValues[enemy.type] || 10;
                dangerLevel += pieceValue / 100; // Normalize danger level
            }
        }
        
        return Math.min(1, dangerLevel / totalEnemies);
    }

    // Thêm method để đếm cơ hội tấn công
    countAttackOpportunities(row, col, gameState) {
        let opportunities = 0;
        
        // Kiểm tra các hướng có thể tấn công
        const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        for (let [dr, dc] of directions) {
            let newRow = row + dr;
            let newCol = col + dc;
            
            while (this.isValidPosition(newRow, newCol, gameState.board)) {
                const targetPiece = gameState.board[newRow][newCol];
                if (targetPiece && targetPiece.isEnemy) {
                    opportunities++;
                }
                if (targetPiece) break;
                newRow += dr;
                newCol += dc;
            }
        }
        
        return opportunities;
    }

    // Save model
    saveModel() {
        const modelData = {
            bestIndividual: this.bestIndividual,
            timestamp: new Date().toISOString()
        };
        
        try {
            fs.writeFileSync(this.modelPath, JSON.stringify(modelData, null, 2));
            console.log('✅ Genetic model đã được lưu');
        } catch (error) {
            console.error('❌ Lỗi lưu genetic model:', error);
        }
    }

    // Load model
    loadModel() {
        try {
            if (fs.existsSync(this.modelPath)) {
                const modelData = JSON.parse(fs.readFileSync(this.modelPath, 'utf8'));
                this.bestIndividual = modelData.bestIndividual;
                console.log('✅ Genetic model đã được load');
            }
        } catch (error) {
            console.log('⚠️ Không tìm thấy genetic model');
        }
    }

    // Phân tích game state với best individual
    analyzeGameState(gameState) {
        if (!this.bestIndividual) {
            return {
                bestMove: null,
                reason: 'Chưa có model được train',
                confidence: 0
            };
        }

        const { validMoves } = gameState;
        
        if (!validMoves || validMoves.length === 0) {
            return {
                bestMove: null,
                reason: 'Không có nước đi hợp lệ',
                confidence: 0
            };
        }

        const bestMove = this.selectBestMove(this.bestIndividual, gameState, validMoves);
        
        if (!bestMove) {
            return {
                bestMove: null,
                reason: 'Không tìm thấy nước đi tốt',
                confidence: 0
            };
        }

        const score = this.evaluateMove(this.bestIndividual, bestMove, gameState);
        const confidence = Math.min(100, Math.max(0, (score + 200) / 4)); // Cải thiện confidence

        return {
            bestMove: {
                row: bestMove.row,
                col: bestMove.col
            },
            reason: this.getMoveReason(bestMove, gameState),
            confidence: Math.round(confidence),
            alternatives: validMoves.slice(0, 2).map(move => ({
                row: move.row,
                col: move.col,
                reason: this.getMoveReason(move, gameState)
            }))
        };
    }

    getMoveReason(move, gameState) {
        const reasons = [];
        
        if (!this.isPositionUnderAttack(move.row, move.col, gameState.enemyPieces, gameState.board)) {
            reasons.push('An toàn');
        }
        
        const targetPiece = gameState.board[move.row][move.col];
        if (targetPiece && targetPiece.isEnemy) {
            const pieceValues = { 'xe': 60, 'xe-dich': 36, 'phao': 45, 'tuong': 35, 'tuong-dich': 100, 'si': 25, 'ma': 25, 'tot': 15 };
            reasons.push(`Ăn ${targetPiece.type} (${pieceValues[targetPiece.type] || 0} điểm)`);
        }
        
        const centerRow = 4, centerCol = 3.5;
        const distanceToCenter = Math.abs(move.row - centerRow) + Math.abs(move.col - centerCol);
        if (distanceToCenter <= 1) {
            reasons.push('Kiểm soát trung tâm');
        }
        
        return reasons.join(', ') || 'Nước đi tốt';
    }
}

module.exports = GeneticChessAI; 