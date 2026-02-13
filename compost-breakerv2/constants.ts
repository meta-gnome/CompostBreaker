import { BossType, BrickType } from "./types";

// Adjusted for a shorter, punchier feel (3:4 ratio)
export const CANVAS_WIDTH = 450;
export const CANVAS_HEIGHT = 600;

export const PADDLE_WIDTH = 100; 
export const PADDLE_HEIGHT = 20;
export const BALL_RADIUS = 8;
export const BALL_SPEED_BASE = 7; 

// Grid dimensions 
export const BRICK_ROWS = 22; // Increased max rows
export const BRICK_COLS = 9;

export const BRICK_PADDING = 6; 
export const BRICK_OFFSET_TOP = 80;
export const BRICK_OFFSET_LEFT = 20;
export const BRICK_WIDTH = (CANVAS_WIDTH - (BRICK_OFFSET_LEFT * 2) - (BRICK_PADDING * (BRICK_COLS - 1))) / BRICK_COLS;
export const BRICK_HEIGHT = 20; 

export const COLORS = {
    BACKGROUND: '#2a241e', // Dark earthy soil
    PADDLE: '#ff9ecf',     // Worm pink
    BALL: '#d4e157',       // Seed green/yellow
    TEXT: '#fef3c7',
};

export const BRICK_COLORS: Record<BrickType, string[]> = {
    [BrickType.BROWN]: ['#8d6e63', '#6d4c41'], 
    [BrickType.GREEN]: ['#aed581', '#7cb342'], 
    [BrickType.SCRAP]: ['#ffcc80', '#fb8c00', '#e65100'], 
    [BrickType.MICROBE]: ['#ce93d8', '#ab47bc', '#8e24aa', '#4a148c'], 
    [BrickType.MUSHROOM]: ['#ef5350', '#c62828'], 
    [BrickType.EXPLOSIVE]: ['#ffcdd2', '#ef5350', '#b71c1c'], 
    [BrickType.AVOCADO]: ['#33691e', '#558b2f'], 
    [BrickType.BOSS_BLOCK]: ['#e65100', '#bf360c'] 
};

export const BRICK_CONFIG: Record<BrickType, { health: number, score: number }> = {
    [BrickType.BROWN]: { health: 1, score: 10 },
    [BrickType.GREEN]: { health: 1, score: 10 },
    [BrickType.SCRAP]: { health: 2, score: 20 },
    [BrickType.MICROBE]: { health: 3, score: 50 },
    [BrickType.MUSHROOM]: { health: 1, score: 100 },
    [BrickType.EXPLOSIVE]: { health: 1, score: 30 },
    [BrickType.AVOCADO]: { health: 1, score: 100 },
    [BrickType.BOSS_BLOCK]: { health: 15, score: 1000 },
};

export const BOSS_STATS: Record<BossType, { health: number, speed: number, radius: number, color: string }> = {
    [BossType.ORANGE]: { health: 30, speed: 3, radius: 40, color: '#ef6c00' },
    [BossType.LEMON]: { health: 50, speed: 4.5, radius: 35, color: '#fdd835' }, 
    [BossType.AVOCADO]: { health: 70, speed: 3.8, radius: 45, color: '#2e7d32' }, 
    [BossType.APPLE]: { health: 110, speed: 5, radius: 42, color: '#c62828' }   
};

// Level Templates (Sequential) - Added more rows
export const LEVELS = [
    // LEVEL 1: Basic Pile (Orange Boss)
    [
        " . . . M . M . . . ",
        " . G G G O G G G . ",
        " . G S S S S S G . ",
        " . S B B B B B S . ",
        " . S B H H H B S . ",
        " . S B B B B B S . ",
        " . G S S X S S G . ",
        " . M G G G G G M . ",
        " . S S S S S S S . ",
        " . B B B B B B B . ",
        " . . . . . . . . . "
    ],
    // LEVEL 2: The Lemon Grove (Lemon Boss)
    [
        "M . . . . . . . M",
        "M . S S S S S . M",
        "M . S G O G S . M",
        "M . S G G G S . M",
        " . X B B B B B X . ",
        " . B A B B B A B . ",
        " . B B B B B B B . ",
        " . S S M M M S S . ",
        " . G G M M M G G . ",
        " . B B B B B B B . ",
        " . S S S S S S S . ",
        " . . . . . . . . . "
    ],
    // LEVEL 3: Avocado Pit (Avocado Boss)
    [
        " . . M M O M M . . ",
        " . M G G A G G M . ",
        " M G S S B S S G M ",
        " M S X S B S X S M ",
        " M S B S B S B S M ",
        " M S S S B S S S M ",
        " . M G G A G G M . ",
        " . . M M M M M . . ",
        " . B B B B B B B . ",
        " . G S S S S S G . ",
        " . B B B B B B B . ",
        " . . . . . . . . . "
    ],
    // LEVEL 4: The Rotten Core (Apple Boss) - Dense
    [
        "M M M M O M M M M",
        "M X S S S S S X M",
        "M S A B H B A S M",
        "M S B B B B B S M",
        "M S H B X B H S M",
        "M S B B B B B S M",
        "M S A B H B A S M",
        "M X S S S S S X M",
        "M M M M M M M M M",
        " . G G G G G G G . ",
        " . B S B S B S B . ",
        " . S B S B S B S . ",
        " . . . . . . . . . "
    ]
];

export const FORTUNES = [
    "Wormy Luck!",
    "Rich Soil!",
    "Decay OK!",
    "Tasty!",
    "Good Rot!",
    "More Dirt!",
    "Yum!",
    "Eco Win!"
];