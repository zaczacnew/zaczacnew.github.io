class ChessGame {
    constructor() {
        this.board = [];
        this.currentPlayer = 'white';
        this.selectedSquare = null;
        this.moveHistory = [];
        this.capturedPieces = { white: [], black: [] };
        this.enPassantTarget = null;
        this.castlingRights = {
            white: { kingside: true, queenside: true },
            black: { kingside: true, queenside: true }
        };
        this.playerColor = 'white';
        this.aiThinking = false;
        this.difficulty = 5;
        this.gameMode = 'ai';
        this.initBoard();
        this.render();
    }

    initBoard() {
        this.board = [
            ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],
            ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
            ['_', '_', '_', '_', '_', '_', '_', '_'],
            ['_', '_', '_', '_', '_', '_', '_', '_'],
            ['_', '_', '_', '_', '_', '_', '_', '_'],
            ['_', '_', '_', '_', '_', '_', '_', '_'],
            ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
            ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R']
        ];
        this.currentPlayer = 'white';
        this.moveHistory = [];
        this.capturedPieces = { white: [], black: [] };
        this.enPassantTarget = null;
        this.castlingRights = {
            white: { kingside: true, queenside: true },
            black: { kingside: true, queenside: true }
        };
        this.aiThinking = false;
    }

    getPiece(row, col) {
        if (row >= 0 && row < 8 && col >= 0 && col < 8) {
            return this.board[row][col];
        }
        return null;
    }

    getColor(piece) {
        if (piece === '_') return null;
        return piece === piece.toUpperCase() ? 'white' : 'black';
    }

    getType(piece) {
        if (piece === '_') return null;
        return piece.toLowerCase();
    }

    isValidMove(fromRow, fromCol, toRow, toCol) {
        const piece = this.getPiece(fromRow, fromCol);
        const targetPiece = this.getPiece(toRow, toCol);

        if (!piece || piece === '_') return false;
        if (this.getColor(piece) !== this.currentPlayer) return false;
        if (targetPiece !== '_' && this.getColor(targetPiece) === this.currentPlayer) return false;

        const type = this.getType(piece);
        const moves = this.getValidMovesForPiece(fromRow, fromCol);

        return moves.some(m => m[0] === toRow && m[1] === toCol);
    }

    getRawMoves(row, col) {
        const piece = this.getPiece(row, col);
        if (!piece || piece === '_') return [];

        const type = this.getType(piece);
        const color = this.getColor(piece);
        const moves = [];

        switch (type) {
            case 'p':
                moves.push(...this.getPawnMoves(row, col, color));
                break;
            case 'n':
                moves.push(...this.getKnightMoves(row, col, color));
                break;
            case 'b':
                moves.push(...this.getBishopMoves(row, col, color));
                break;
            case 'r':
                moves.push(...this.getRookMoves(row, col, color));
                break;
            case 'q':
                moves.push(...this.getQueenMoves(row, col, color));
                break;
            case 'k':
                moves.push(...this.getKingMoves(row, col, color));
                break;
        }

        return moves;
    }

    getValidMovesForPiece(row, col) {
        const piece = this.getPiece(row, col);
        if (!piece || piece === '_') return [];

        const color = this.getColor(piece);
        const moves = this.getRawMoves(row, col);

        return moves.filter(([toRow, toCol]) => {
            return this.isSafeMove(row, col, toRow, toCol, color);
        });
    }

    getPawnMoves(row, col, color) {
        const moves = [];
        const direction = color === 'white' ? -1 : 1;
        const startRow = color === 'white' ? 6 : 1;

        const oneForward = [row + direction, col];
        if (this.isInBounds(oneForward[0], oneForward[1]) && 
            this.getPiece(oneForward[0], oneForward[1]) === '_') {
            moves.push(oneForward);

            const twoForward = [row + 2 * direction, col];
            if (row === startRow && this.getPiece(twoForward[0], twoForward[1]) === '_') {
                moves.push(twoForward);
            }
        }

        const captures = [
            [row + direction, col - 1],
            [row + direction, col + 1]
        ];
        captures.forEach(([capRow, capCol]) => {
            if (this.isInBounds(capRow, capCol)) {
                const target = this.getPiece(capRow, capCol);
                if (target !== '_' && this.getColor(target) !== color) {
                    moves.push([capRow, capCol]);
                }
                if ([capRow, capCol].toString() === this.enPassantTarget?.toString()) {
                    moves.push([capRow, capCol]);
                }
            }
        });

        return moves;
    }

    getKnightMoves(row, col, color) {
        const moves = [];
        const offsets = [
            [-2, -1], [-2, 1], [-1, -2], [-1, 2],
            [1, -2], [1, 2], [2, -1], [2, 1]
        ];

        offsets.forEach(([dr, dc]) => {
            const [newRow, newCol] = [row + dr, col + dc];
            if (this.isInBounds(newRow, newCol)) {
                const target = this.getPiece(newRow, newCol);
                if (target === '_' || this.getColor(target) !== color) {
                    moves.push([newRow, newCol]);
                }
            }
        });

        return moves;
    }

    getBishopMoves(row, col, color) {
        const moves = [];
        const directions = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

        directions.forEach(([dr, dc]) => {
            for (let i = 1; i < 8; i++) {
                const [newRow, newCol] = [row + dr * i, col + dc * i];
                if (!this.isInBounds(newRow, newCol)) break;

                const target = this.getPiece(newRow, newCol);
                if (target === '_') {
                    moves.push([newRow, newCol]);
                } else {
                    if (this.getColor(target) !== color) {
                        moves.push([newRow, newCol]);
                    }
                    break;
                }
            }
        });

        return moves;
    }

    getRookMoves(row, col, color) {
        const moves = [];
        const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];

        directions.forEach(([dr, dc]) => {
            for (let i = 1; i < 8; i++) {
                const [newRow, newCol] = [row + dr * i, col + dc * i];
                if (!this.isInBounds(newRow, newCol)) break;

                const target = this.getPiece(newRow, newCol);
                if (target === '_') {
                    moves.push([newRow, newCol]);
                } else {
                    if (this.getColor(target) !== color) {
                        moves.push([newRow, newCol]);
                    }
                    break;
                }
            }
        });

        return moves;
    }

    getQueenMoves(row, col, color) {
        return [...this.getRookMoves(row, col, color), ...this.getBishopMoves(row, col, color)];
    }

    getKingMoves(row, col, color) {
        const moves = [];
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                if (dr === 0 && dc === 0) continue;
                const [newRow, newCol] = [row + dr, col + dc];
                if (this.isInBounds(newRow, newCol)) {
                    const target = this.getPiece(newRow, newCol);
                    if (target === '_' || this.getColor(target) !== color) {
                        moves.push([newRow, newCol]);
                    }
                }
            }
        }

        // Castling
        if (color === 'white' && row === 7) {
            if (this.castlingRights.white.kingside && 
                this.getPiece(7, 5) === '_' && this.getPiece(7, 6) === '_' &&
                !this.isSquareAttacked(7, 4, color) &&
                !this.isSquareAttacked(7, 5, color) &&
                !this.isSquareAttacked(7, 6, color)) {
                moves.push([7, 6]);
            }
            if (this.castlingRights.white.queenside &&
                this.getPiece(7, 3) === '_' && this.getPiece(7, 2) === '_' && this.getPiece(7, 1) === '_' &&
                !this.isSquareAttacked(7, 4, color) &&
                !this.isSquareAttacked(7, 3, color) &&
                !this.isSquareAttacked(7, 2, color)) {
                moves.push([7, 2]);
            }
        } else if (color === 'black' && row === 0) {
            if (this.castlingRights.black.kingside &&
                this.getPiece(0, 5) === '_' && this.getPiece(0, 6) === '_' &&
                !this.isSquareAttacked(0, 4, color) &&
                !this.isSquareAttacked(0, 5, color) &&
                !this.isSquareAttacked(0, 6, color)) {
                moves.push([0, 6]);
            }
            if (this.castlingRights.black.queenside &&
                this.getPiece(0, 3) === '_' && this.getPiece(0, 2) === '_' && this.getPiece(0, 1) === '_' &&
                !this.isSquareAttacked(0, 4, color) &&
                !this.isSquareAttacked(0, 3, color) &&
                !this.isSquareAttacked(0, 2, color)) {
                moves.push([0, 2]);
            }
        }

        return moves;
    }

    isInBounds(row, col) {
        return row >= 0 && row < 8 && col >= 0 && col < 8;
    }

    isSafeMove(fromRow, fromCol, toRow, toCol, color) {
        const savedBoard = JSON.parse(JSON.stringify(this.board));
        const savedEnPassant = this.enPassantTarget;

        this.board[toRow][toCol] = this.board[fromRow][fromCol];
        this.board[fromRow][fromCol] = '_';

        const kingPos = this.findKing(color);
        const safe = !this.isSquareAttacked(kingPos[0], kingPos[1], color);

        this.board = savedBoard;
        this.enPassantTarget = savedEnPassant;

        return safe;
    }

    isSquareAttacked(row, col, byColor) {
        const opponentColor = byColor === 'white' ? 'black' : 'white';
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const piece = this.getPiece(r, c);
                if (piece !== '_' && this.getColor(piece) === opponentColor) {
                    const moves = this.getRawMoves(r, c);
                    if (moves.some(m => m[0] === row && m[1] === col)) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    findKing(color) {
        const king = color === 'white' ? 'K' : 'k';
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                if (this.board[r][c] === king) {
                    return [r, c];
                }
            }
        }
        return null;
    }

    isInCheck(color) {
        const kingPos = this.findKing(color);
        return this.isSquareAttacked(kingPos[0], kingPos[1], color);
    }

    isCheckmate(color) {
        if (!this.isInCheck(color)) return false;
        
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const piece = this.getPiece(r, c);
                if (piece !== '_' && this.getColor(piece) === color) {
                    if (this.getValidMovesForPiece(r, c).length > 0) {
                        return false;
                    }
                }
            }
        }
        return true;
    }

    isStalemate(color) {
        if (this.isInCheck(color)) return false;
        
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const piece = this.getPiece(r, c);
                if (piece !== '_' && this.getColor(piece) === color) {
                    if (this.getValidMovesForPiece(r, c).length > 0) {
                        return false;
                    }
                }
            }
        }
        return true;
    }

    movePiece(fromRow, fromCol, toRow, toCol, options = {}) {
        if (!this.isValidMove(fromRow, fromCol, toRow, toCol)) {
            return false;
        }

        const piece = this.getPiece(fromRow, fromCol);
        const target = this.getPiece(toRow, toCol);
        const color = this.currentPlayer;
        const moveNotation = this.getMoveNotation(fromRow, fromCol, toRow, toCol, piece);

        // Capture
        if (target !== '_') {
            this.capturedPieces[color].push(target);
        }

        // En passant capture
        if (this.getType(piece) === 'p' && toRow === this.enPassantTarget?.[0] && toCol === this.enPassantTarget?.[1]) {
            const capturedRow = color === 'white' ? toRow + 1 : toRow - 1;
            const capturedPiece = this.getPiece(capturedRow, toCol);
            this.capturedPieces[color].push(capturedPiece);
            this.board[capturedRow][toCol] = '_';
        }

        // Pawn promotion
        if (this.getType(piece) === 'p' && (toRow === 0 || toRow === 7)) {
            this.board[fromRow][fromCol] = '_';
            const promotedPiece = color === 'white' ? 'Q' : 'q';
            this.board[toRow][toCol] = promotedPiece;
        } else {
            this.board[toRow][toCol] = piece;
            this.board[fromRow][fromCol] = '_';
        }

        // Castling
        if (this.getType(piece) === 'k') {
            if (color === 'white') {
                this.castlingRights.white.kingside = false;
                this.castlingRights.white.queenside = false;
                if (fromCol === 4 && toCol === 6) {
                    this.board[7][7] = '_';
                    this.board[7][5] = 'R';
                } else if (fromCol === 4 && toCol === 2) {
                    this.board[7][0] = '_';
                    this.board[7][3] = 'R';
                }
            } else {
                this.castlingRights.black.kingside = false;
                this.castlingRights.black.queenside = false;
                if (fromCol === 4 && toCol === 6) {
                    this.board[0][7] = '_';
                    this.board[0][5] = 'r';
                } else if (fromCol === 4 && toCol === 2) {
                    this.board[0][0] = '_';
                    this.board[0][3] = 'r';
                }
            }
        }

        // Update castling rights
        if (this.getType(piece) === 'r') {
            if (color === 'white') {
                if (fromCol === 0) this.castlingRights.white.queenside = false;
                if (fromCol === 7) this.castlingRights.white.kingside = false;
            } else {
                if (fromCol === 0) this.castlingRights.black.queenside = false;
                if (fromCol === 7) this.castlingRights.black.kingside = false;
            }
        }

        // En passant
        this.enPassantTarget = null;
        if (this.getType(piece) === 'p' && Math.abs(toRow - fromRow) === 2) {
            this.enPassantTarget = [fromRow + (toRow - fromRow) / 2, fromCol];
        }

        // Record move
        if (!options.skipHistory) {
            this.moveHistory.push(moveNotation);
        }

        this.currentPlayer = this.currentPlayer === 'white' ? 'black' : 'white';
        return true;
    }

    getMoveNotation(fromRow, fromCol, toRow, toCol, piece) {
        const cols = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
        const rows = ['8', '7', '6', '5', '4', '3', '2', '1'];
        const type = this.getType(piece);
        const from = cols[fromCol] + rows[fromRow];
        const to = cols[toCol] + rows[toRow];
        const notation = type === 'p' ? `${to}` : `${type.toUpperCase()}${to}`;
        return notation;
    }

    evaluatePosition(color) {
        const pieceValues = { 'p': 1, 'n': 3, 'b': 3, 'r': 5, 'q': 9, 'k': 0 };
        let score = 0;

        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const piece = this.getPiece(r, c);
                if (piece !== '_') {
                    const value = pieceValues[this.getType(piece)];
                    const sign = this.getColor(piece) === color ? 1 : -1;
                    score += value * sign;
                }
            }
        }
        return score;
    }

    evaluateMoveQuality(fromRow, fromCol, toRow, toCol) {
        const target = this.getPiece(toRow, toCol);
        const piece = this.getPiece(fromRow, fromCol);
        const pieceValues = { 'p': 1, 'n': 3, 'b': 3, 'r': 5, 'q': 9, 'k': 0 };
        let score = 0;

        // Capturing pieces is good
        if (target !== '_') {
            score += pieceValues[this.getType(target)] * 10;
        }

        // Checkmate is the best
        const savedBoard = JSON.parse(JSON.stringify(this.board));
        const savedEnPassant = this.enPassantTarget;
        const savedCastling = JSON.parse(JSON.stringify(this.castlingRights));
        this.board[toRow][toCol] = piece;
        this.board[fromRow][fromCol] = '_';
        const opponent = this.currentPlayer === 'white' ? 'black' : 'white';
        
        if (this.isCheckmate(opponent)) {
            score += 10000;
        } else if (this.isInCheck(opponent)) {
            score += 50;
        }

        this.board = savedBoard;
        this.enPassantTarget = savedEnPassant;
        this.castlingRights = savedCastling;

        return score;
    }

    getAIMove() {
        const allMoves = [];
        
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const piece = this.getPiece(r, c);
                if (piece !== '_' && this.getColor(piece) === this.currentPlayer) {
                    const moves = this.getValidMovesForPiece(r, c);
                    moves.forEach(([toRow, toCol]) => {
                        allMoves.push([r, c, toRow, toCol]);
                    });
                }
            }
        }

        if (allMoves.length === 0) return null;

        // Level 1: Random moves
        if (this.difficulty === 1) {
            return allMoves[Math.floor(Math.random() * allMoves.length)];
        }

        // Levels 2-10: Evaluate moves with increasing complexity
        let bestMove = null;
        let bestScore = -Infinity;
        const searchDepth = this.difficulty <= 3 ? 1 : Math.min(this.difficulty - 2, 3);

        allMoves.forEach(([fromRow, fromCol, toRow, toCol]) => {
            const savedBoard = JSON.parse(JSON.stringify(this.board));
            const savedEnPassant = this.enPassantTarget;
            const savedCastling = JSON.parse(JSON.stringify(this.castlingRights));
            const savedCaptured = JSON.parse(JSON.stringify(this.capturedPieces));

            this.movePiece(fromRow, fromCol, toRow, toCol, { skipHistory: true });
            
            let score = this.evaluateMoveQuality(fromRow, fromCol, toRow, toCol);
            
            // Add some lookahead for higher difficulties
            if (searchDepth > 1) {
                score += this.minimax(searchDepth - 1, false) * 5;
            } else {
                score += this.evaluatePosition(this.currentPlayer === 'white' ? 'black' : 'white');
            }
            
            // Add randomness at lower difficulties for variety
            if (this.difficulty <= 4) {
                score += Math.random() * (6 - this.difficulty) * 10;
            }

            this.board = savedBoard;
            this.enPassantTarget = savedEnPassant;
            this.castlingRights = savedCastling;
            this.capturedPieces = savedCaptured;
            this.currentPlayer = this.currentPlayer === 'white' ? 'black' : 'white';

            if (score > bestScore) {
                bestScore = score;
                bestMove = [fromRow, fromCol, toRow, toCol];
            }
        });

        return bestMove;
    }

    minimax(depth, isMaximizing) {
        const allMoves = [];
        
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const piece = this.getPiece(r, c);
                if (piece !== '_' && this.getColor(piece) === this.currentPlayer) {
                    const moves = this.getValidMovesForPiece(r, c);
                    moves.forEach(([toRow, toCol]) => {
                        allMoves.push([r, c, toRow, toCol]);
                    });
                }
            }
        }

        if (depth === 0 || allMoves.length === 0) {
            return this.evaluatePosition(this.currentPlayer);
        }

        let bestValue = isMaximizing ? -Infinity : Infinity;

        for (const [fromRow, fromCol, toRow, toCol] of allMoves.slice(0, Math.min(allMoves.length, 8))) {
            const savedBoard = JSON.parse(JSON.stringify(this.board));
            const savedEnPassant = this.enPassantTarget;
            const savedCastling = JSON.parse(JSON.stringify(this.castlingRights));
            const savedCaptured = JSON.parse(JSON.stringify(this.capturedPieces));

            this.movePiece(fromRow, fromCol, toRow, toCol, { skipHistory: true });
            const value = this.minimax(depth - 1, !isMaximizing);

            this.board = savedBoard;
            this.enPassantTarget = savedEnPassant;
            this.castlingRights = savedCastling;
            this.capturedPieces = savedCaptured;
            this.currentPlayer = this.currentPlayer === 'white' ? 'black' : 'white';

            bestValue = isMaximizing ? Math.max(bestValue, value) : Math.min(bestValue, value);
        }

        return bestValue;
    }

    makeAIMove() {
        if (this.aiThinking) return;
        if (this.gameMode !== 'ai') return;
        if (this.currentPlayer === this.playerColor) return;
        
        this.aiThinking = true;
        const thinkingTime = 300 + (this.difficulty - 1) * 150;
        
        setTimeout(() => {
            const move = this.getAIMove();
            if (move) {
                this.movePiece(move[0], move[1], move[2], move[3]);
                this.aiThinking = false;
                this.render();
                
                if (!this.isCheckmate(this.currentPlayer) && !this.isStalemate(this.currentPlayer)) {
                    setTimeout(() => this.render(), 500);
                }
            } else {
                this.aiThinking = false;
            }
        }, thinkingTime);
    }

    undo() {
        if (this.moveHistory.length === 0) return;

        const savedMoves = [...this.moveHistory];
        savedMoves.pop();

        // Completely reset the game state
        this.initBoard();
        this.selectedSquare = null;

        // Replay all remaining moves without duplicating history entries
        savedMoves.forEach(move => {
            let moveFound = false;
            for (let r = 0; r < 8 && !moveFound; r++) {
                for (let c = 0; c < 8 && !moveFound; c++) {
                    const piece = this.getPiece(r, c);
                    if (piece !== '_' && this.getColor(piece) === this.currentPlayer) {
                        const validMoves = this.getValidMovesForPiece(r, c);
                        for (const [toRow, toCol] of validMoves) {
                            const moveStr = this.getMoveNotation(r, c, toRow, toCol, piece);
                            if (moveStr === move) {
                                this.movePiece(r, c, toRow, toCol, { skipHistory: true });
                                moveFound = true;
                                break;
                            }
                        }
                    }
                }
            }
        });

        // restore history list and correct player turn
        this.moveHistory = savedMoves;
        this.currentPlayer = (this.moveHistory.length % 2 === 0) ? 'white' : 'black';
    }

    render() {
        const boardElement = document.getElementById('board');
        boardElement.innerHTML = '';

        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const square = document.createElement('div');
                const isLight = (row + col) % 2 === 0;
                square.className = `square ${isLight ? 'light' : 'dark'}`;

                const piece = this.board[row][col];
                if (piece !== '_') {
                    square.textContent = this.getPieceEmoji(piece);
                }

                const kingPos = this.findKing(this.currentPlayer);
                if (this.isInCheck(this.currentPlayer) && kingPos[0] === row && kingPos[1] === col) {
                    square.classList.add('check');
                }

                if (this.selectedSquare && this.selectedSquare[0] === row && this.selectedSquare[1] === col) {
                    square.classList.add('selected');
                }

                if (this.selectedSquare) {
                    const validMoves = this.getValidMovesForPiece(this.selectedSquare[0], this.selectedSquare[1]);
                    const isValid = validMoves.some(m => m[0] === row && m[1] === col);
                    const targetPiece = this.getPiece(row, col);
                    if (isValid) {
                        if (targetPiece !== '_') {
                            square.classList.add('valid-capture');
                        } else {
                            square.classList.add('valid-move');
                        }
                    }
                }

                square.addEventListener('click', () => this.handleSquareClick(row, col));
                boardElement.appendChild(square);
            }
        }

        this.updateStatus();
        
        // Auto-play AI move if it's AI's turn
        if (this.gameMode === 'ai' && this.currentPlayer !== this.playerColor && !this.aiThinking) {
            this.makeAIMove();
        }
    }

    handleSquareClick(row, col) {
        if (this.gameMode === 'ai' && this.currentPlayer !== this.playerColor) return;
        if (this.aiThinking) return;

        if (this.selectedSquare) {
            if (this.selectedSquare[0] === row && this.selectedSquare[1] === col) {
                this.selectedSquare = null;
            } else if (this.movePiece(this.selectedSquare[0], this.selectedSquare[1], row, col)) {
                this.selectedSquare = null;
                this.render();
                if (this.gameMode === 'ai') {
                    this.makeAIMove();
                }
                return;
            }
        } else {
            const piece = this.getPiece(row, col);
            if (piece !== '_' && this.getColor(piece) === this.currentPlayer) {
                this.selectedSquare = [row, col];
            }
        }
        this.render();
    }

    getPieceEmoji(piece) {
        const emojis = {
            'p': '♟', 'n': '♞', 'b': '♝', 'r': '♜', 'q': '♛', 'k': '♚',
            'P': '♙', 'N': '♘', 'B': '♗', 'R': '♖', 'Q': '♕', 'K': '♔'
        };
        return emojis[piece] || '';
    }

    updateStatus() {
        const statusEl = document.getElementById('status');
        const moveListEl = document.getElementById('moveList');
        const capturedEl = document.getElementById('capturedPieces');

        let status = `${this.currentPlayer.charAt(0).toUpperCase() + this.currentPlayer.slice(1)} to move`;

        if (this.aiThinking) {
            status = 'AI is thinking...';
        } else if (this.isCheckmate(this.currentPlayer)) {
            const winner = this.currentPlayer === 'white' ? 'Black' : 'White';
            status = `Checkmate! ${winner} wins!`;
        } else if (this.isStalemate(this.currentPlayer)) {
            status = 'Stalemate! Draw!';
        } else if (this.isInCheck(this.currentPlayer)) {
            status += ' (Check!)';
        }

        statusEl.textContent = status;

        moveListEl.innerHTML = '';
        this.moveHistory.forEach((move, index) => {
            const moveEl = document.createElement('div');
            moveEl.className = 'move';
            moveEl.textContent = `${index + 1}. ${move}`;
            moveListEl.appendChild(moveEl);
        });

        const capturedWhite = this.capturedPieces.black.map(p => this.getPieceEmoji(p)).join('');
        const capturedBlack = this.capturedPieces.white.map(p => this.getPieceEmoji(p)).join('');
        capturedEl.textContent = capturedWhite + (capturedWhite && capturedBlack ? ' / ' : '') + capturedBlack;
    }
}

const game = new ChessGame();

// Hide color and difficulty selectors initially (show them when AI mode is selected)
document.getElementById('difficultyBox').style.display = 'none';
document.getElementById('colorBox').style.display = 'none';

document.getElementById('resetBtn').addEventListener('click', () => {
    game.initBoard();
    game.selectedSquare = null;
    game.playerColor = document.getElementById('playerColor')?.value || 'white';
    game.aiThinking = false;
    game.render();
});

document.getElementById('undoBtn').addEventListener('click', () => {
    game.undo();
    game.selectedSquare = null;
    game.aiThinking = false;
    game.render();
});

document.getElementById('difficulty').addEventListener('change', (e) => {
    game.difficulty = parseInt(e.target.value);
    document.getElementById('difficultyValue').textContent = e.target.value;
});

document.getElementById('gameMode').addEventListener('change', (e) => {
    game.gameMode = e.target.value;
    game.initBoard();
    game.selectedSquare = null;
    game.playerColor = document.getElementById('playerColor').value || 'white';
    game.aiThinking = false;
    
    const difficultyBox = document.getElementById('difficultyBox');
    const colorBox = document.getElementById('colorBox');
    
    if (e.target.value === 'ai') {
        difficultyBox.style.display = 'flex';
        colorBox.style.display = 'flex';
    } else {
        difficultyBox.style.display = 'none';
        colorBox.style.display = 'none';
    }
    
    game.render();
});

document.getElementById('playerColor').addEventListener('change', (e) => {
    game.playerColor = e.target.value;
    game.initBoard();
    game.selectedSquare = null;
    game.aiThinking = false;
    game.render();
});
