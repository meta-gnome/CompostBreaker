export type Vector2 = {
    x: number;
    y: number;
};

export type Ball = {
    pos: Vector2;
    vel: Vector2;
    radius: number;
    speed: number;
    active: boolean;
    trail: Vector2[];
};

export type Paddle = {
    x: number;
    width: number;
    height: number;
    color: string;
};

export enum BrickType {
    BROWN = 'BROWN',       // Leaves, cardboard (1 hit)
    GREEN = 'GREEN',       // Grass, clippings (1 hit)
    SCRAP = 'SCRAP',       // Apple cores, banana peels (2 hits)
    MICROBE = 'MICROBE',   // Tough microbes (3 hits)
    MUSHROOM = 'MUSHROOM', // Extra bouncy/special
    EXPLOSIVE = 'EXPLOSIVE', // Apple Core (Explodes)
    AVOCADO = 'AVOCADO',   // Magic Avocado Pit (Multiball)
    BOSS_BLOCK = 'BOSS_BLOCK' // Spawns the boss
}

export type ScrapVariant = 'BANANA' | 'ORANGE' | 'EGG' | 'TAKEOUT' | 'CARDBOARD' | 'CARROT';

export enum PowerUpType {
    WIDEN_WORM = 'WIDEN_WORM'
}

export type PowerUp = {
    x: number;
    y: number;
    width: number;
    height: number;
    type: PowerUpType;
    active: boolean;
    velY: number;
};

export type Brick = {
    x: number;
    y: number;
    width: number;
    height: number;
    type: BrickType;
    health: number;
    maxHealth: number;
    color: string;
    active: boolean;
    powerUp?: PowerUpType;
    scrapVariant?: ScrapVariant;
};

export enum BossType {
    ORANGE = 'ORANGE',
    LEMON = 'LEMON',
    AVOCADO = 'AVOCADO',
    APPLE = 'APPLE'
}

export type Boss = {
    x: number;
    y: number;
    radius: number;
    vel: Vector2;
    health: number;
    maxHealth: number;
    active: boolean;
    pulsePhase: number;
    type: BossType;
};

export type ParticleType = 'DEBRIS' | 'SLIME' | 'SPARK' | 'TEXT' | 'SPORE' | 'CARROT_PIECE' | 'WORM_GUTS' | 'MOLD';

export type Particle = {
    pos: Vector2;
    vel: Vector2;
    life: number;
    maxLife: number;
    color: string;
    size: number;
    rotation: number;
    rotationSpeed: number;
    type: ParticleType;
    text?: string;
};

export enum GameState {
    MENU,
    PLAYING,
    GAME_OVER,
    VICTORY,
    LEVEL_TRANSITION
}