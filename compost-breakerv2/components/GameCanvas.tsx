import React, { useRef, useEffect, useState, useCallback } from 'react';
import { 
    CANVAS_WIDTH, 
    CANVAS_HEIGHT, 
    PADDLE_WIDTH, 
    PADDLE_HEIGHT, 
    BALL_RADIUS, 
    BALL_SPEED_BASE,
    BRICK_ROWS,
    BRICK_COLS,
    BRICK_WIDTH,
    BRICK_HEIGHT,
    BRICK_PADDING,
    BRICK_OFFSET_LEFT,
    BRICK_OFFSET_TOP,
    COLORS,
    BRICK_COLORS,
    BRICK_CONFIG,
    FORTUNES,
    LEVELS,
    BOSS_STATS
} from '../constants';
import { Ball, Paddle, Brick, BrickType, GameState, Vector2, Particle, ParticleType, PowerUp, PowerUpType, ScrapVariant, Boss, BossType } from '../types';
import { audioService } from '../services/audioService';
import CompostMonster, { CompostMonsterHandle } from './CompostMonster';

const GameCanvas: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const requestRef = useRef<number>();
    
    // Monster Ref
    const monsterRef = useRef<CompostMonsterHandle>(null);

    // Game State Refs
    const gameStateRef = useRef<GameState>(GameState.MENU);
    const levelRef = useRef<number>(1);
    
    // "Juice" Refs
    const shakeRef = useRef<number>(0); 
    const trippyModeTimerRef = useRef<number>(0); 
    const paddleHistoryRef = useRef<{x: number, y: number}[]>([]); 
    
    const ballsRef = useRef<Ball[]>([]);

    const paddleRef = useRef<Paddle>({
        x: (CANVAS_WIDTH - PADDLE_WIDTH) / 2,
        width: PADDLE_WIDTH,
        height: PADDLE_HEIGHT,
        color: COLORS.PADDLE
    });
    const bricksRef = useRef<Brick[]>([]);
    const particlesRef = useRef<Particle[]>([]);
    const powerUpsRef = useRef<PowerUp[]>([]);
    
    // BOSS REF
    const bossRef = useRef<Boss | null>(null);

    const scoreRef = useRef<number>(0);
    const livesRef = useRef<number>(3);
    
    const prevPaddleXRef = useRef<number>((CANVAS_WIDTH - PADDLE_WIDTH) / 2);

    // React State for UI
    const [displayState, setDisplayState] = useState<GameState>(GameState.MENU);
    const [score, setScore] = useState(0);
    const [lives, setLives] = useState(3);
    const [currentLevel, setCurrentLevel] = useState(1);

    // Initialize Bricks based on Current Level
    const initBricks = useCallback(() => {
        const newBricks: Brick[] = [];
        
        // Get template for current level (1-indexed ref)
        const lvlIndex = Math.min(levelRef.current - 1, LEVELS.length - 1);
        const template = LEVELS[lvlIndex];

        for (let r = 0; r < BRICK_ROWS; r++) {
            if (r >= template.length) break;
            
            // Clean string: remove spaces
            const rowStr = template[r].replace(/\s/g, '');
            
            for (let c = 0; c < BRICK_COLS; c++) {
                if (c >= rowStr.length) break;
                
                const char = rowStr[c];
                let type: BrickType | null = null;
                let scrapVariant: ScrapVariant | undefined = undefined;

                switch(char) {
                    case 'B': type = BrickType.BROWN; break;
                    case 'G': type = BrickType.GREEN; break;
                    case 'S': 
                        type = BrickType.SCRAP; 
                        const rand = Math.random();
                        if (rand < 0.20) scrapVariant = 'BANANA';
                        else if (rand < 0.40) scrapVariant = 'ORANGE';
                        else if (rand < 0.55) scrapVariant = 'EGG';
                        else if (rand < 0.70) scrapVariant = 'CARROT';
                        else if (rand < 0.85) scrapVariant = 'CARDBOARD';
                        else scrapVariant = 'TAKEOUT'; 
                        break;
                    case 'M': type = BrickType.MICROBE; break;
                    case 'H': type = BrickType.MUSHROOM; break;
                    case 'X': type = BrickType.EXPLOSIVE; break;
                    case 'A': type = BrickType.AVOCADO; break;
                    case 'O': type = BrickType.BOSS_BLOCK; break;
                    default: type = null;
                }

                if (type) {
                    const brickX = (c * (BRICK_WIDTH + BRICK_PADDING)) + BRICK_OFFSET_LEFT;
                    const brickY = (r * (BRICK_HEIGHT + BRICK_PADDING)) + BRICK_OFFSET_TOP;
                    
                    let powerUp = undefined;
                    if (type !== BrickType.EXPLOSIVE && type !== BrickType.AVOCADO && type !== BrickType.SCRAP && type !== BrickType.BOSS_BLOCK && Math.random() > 0.92) {
                        powerUp = PowerUpType.WIDEN_WORM;
                    }
                    if (scrapVariant === 'TAKEOUT') {
                        powerUp = PowerUpType.WIDEN_WORM;
                    }

                    // Level specific health adjustments
                    let health = BRICK_CONFIG[type].health;
                    if (type === BrickType.BOSS_BLOCK) {
                        if (levelRef.current === 1) health = 8;
                        else if (levelRef.current === 2) health = 12;
                    }

                    newBricks.push({
                        x: brickX,
                        y: brickY,
                        width: BRICK_WIDTH,
                        height: BRICK_HEIGHT,
                        type,
                        active: true,
                        health: health,
                        maxHealth: health,
                        color: BRICK_COLORS[type][0],
                        powerUp,
                        scrapVariant
                    });
                }
            }
        }
        bricksRef.current = newBricks;
    }, []);

    const createBall = (x: number, y: number, isActive: boolean = false): Ball => ({
        pos: { x, y },
        vel: { x: 0, y: 0 },
        radius: BALL_RADIUS,
        speed: BALL_SPEED_BASE,
        active: isActive,
        trail: []
    });

    const resetBalls = () => {
        ballsRef.current = [createBall(CANVAS_WIDTH / 2, CANVAS_HEIGHT - 50, false)];
    };

    const spawnBoss = (x: number, y: number) => {
        // Determine Boss Type based on Level
        let type = BossType.ORANGE;
        if (levelRef.current === 2) type = BossType.LEMON;
        if (levelRef.current === 3) type = BossType.AVOCADO;
        if (levelRef.current >= 4) type = BossType.APPLE;

        const stats = BOSS_STATS[type];

        bossRef.current = {
            x,
            y,
            radius: stats.radius,
            vel: { x: stats.speed, y: stats.speed },
            health: stats.health,
            maxHealth: stats.health,
            active: true,
            pulsePhase: 0,
            type: type
        };
        audioService.playBossMusic();
        triggerShake(20);
        spawnParticles(x, y, stats.color, 40, 'MOLD');
    };

    const startGame = () => {
        audioService.init();
        audioService.stopBossMusic();
        levelRef.current = 1; // Start at Level 1
        setCurrentLevel(1);
        startLevel();
    };

    const startLevel = () => {
        gameStateRef.current = GameState.PLAYING;
        setDisplayState(GameState.PLAYING);
        
        // Reset lives to 3 for every level for a fresh start
        livesRef.current = 3;
        setLives(3);

        // Reset score only on new game (Level 1)
        if (levelRef.current === 1) {
             scoreRef.current = 0;
             setScore(0);
        }
        
        initBricks();
        resetBalls();
        particlesRef.current = [];
        powerUpsRef.current = [];
        bossRef.current = null;
        paddleRef.current.width = PADDLE_WIDTH;
        shakeRef.current = 0;
        trippyModeTimerRef.current = 0;
        paddleHistoryRef.current = [];
        
        // Launch ball automatically after short delay
        setTimeout(() => {
            if (ballsRef.current[0]) {
                ballsRef.current[0].active = true;
                ballsRef.current[0].vel = { x: BALL_SPEED_BASE * (Math.random() > 0.5 ? 0.5 : -0.5), y: -BALL_SPEED_BASE };
            }
        }, 1000);
    };

    const nextLevel = () => {
        if (levelRef.current < LEVELS.length) {
            levelRef.current += 1;
            setCurrentLevel(levelRef.current);
            gameStateRef.current = GameState.LEVEL_TRANSITION;
            setDisplayState(GameState.LEVEL_TRANSITION);
            audioService.playWin(); // Jingle for level clear
            
            setTimeout(() => {
                 startLevel();
            }, 3000);
        } else {
            gameStateRef.current = GameState.VICTORY;
            setDisplayState(GameState.VICTORY);
            audioService.playWin();
        }
    };

    const triggerShake = (amount: number) => {
        shakeRef.current = amount;
    };

    const spawnParticles = (x: number, y: number, color: string, count: number, type: ParticleType = 'DEBRIS', text?: string) => {
        for (let i = 0; i < count; i++) {
            const life = type === 'SLIME' ? 0.5 + Math.random() * 0.5 : 
                         type === 'TEXT' ? 1.5 : 
                         type === 'SPORE' ? 2.0 + Math.random() :
                         type === 'CARROT_PIECE' ? 1.0 :
                         type === 'WORM_GUTS' ? 0.8 : 
                         0.8 + Math.random() * 0.4;
            
            const speed = type === 'DEBRIS' ? 6 : 
                          type === 'TEXT' ? 0.5 : 
                          type === 'SPORE' ? 0.5 :
                          type === 'CARROT_PIECE' ? 4 :
                          type === 'WORM_GUTS' ? 3 :
                          1;
            
            let particleText = text;
            if (type === 'CARROT_PIECE' && !text) {
                 particleText = (i % 2 === 0) ? 'TOP' : 'BOTTOM';
            }

            let velX = (Math.random() - 0.5) * speed;
            let velY = (Math.random() - 0.5) * speed;
            if (type === 'CARROT_PIECE') {
                velX = (particleText === 'TOP' ? -2 : 2) + (Math.random() - 0.5);
                velY = -3 + (Math.random() - 0.5);
            }

            particlesRef.current.push({
                pos: { x, y },
                vel: { 
                    x: type === 'TEXT' ? 0 : velX,
                    y: type === 'TEXT' ? -1 : velY
                },
                life: life,
                maxLife: life,
                color: color,
                size: Math.random() * 5 + 3,
                rotation: Math.random() * Math.PI * 2,
                rotationSpeed: (Math.random() - 0.5) * 0.2,
                type: type,
                text: particleText
            });
        }
    };

    const spawnMultiball = (x: number, y: number) => {
        const newBall = createBall(x, y, true);
        newBall.vel = {
            x: (Math.random() - 0.5) * 8,
            y: -BALL_SPEED_BASE
        };
        ballsRef.current.push(newBall);
        audioService.playPowerUp();
        triggerShake(5);
        spawnParticles(x, y, '#d4e157', 15, 'SPARK');
    };

    const explodeBrick = (originBrick: Brick) => {
        audioService.playExplosion();
        triggerShake(15);
        
        spawnParticles(originBrick.x + originBrick.width/2, originBrick.y + originBrick.height/2, '#ef5350', 20, 'DEBRIS');
        spawnParticles(originBrick.x + originBrick.width/2, originBrick.y + originBrick.height/2, '#fff', 10, 'SPARK');

        const explosionRadius = BRICK_WIDTH * 2.5; 
        const centerX = originBrick.x + originBrick.width/2;
        const centerY = originBrick.y + originBrick.height/2;

        bricksRef.current.forEach(target => {
            if (!target.active) return;
            
            const tCenterX = target.x + target.width/2;
            const tCenterY = target.y + target.height/2;
            const dist = Math.sqrt(Math.pow(tCenterX - centerX, 2) + Math.pow(tCenterY - centerY, 2));
            
            if (dist < explosionRadius) {
                target.health = 0;
                target.active = false;
                scoreRef.current += BRICK_CONFIG[target.type].score;
                spawnParticles(target.x + target.width/2, target.y + target.height/2, target.color, 5, 'DEBRIS');
                
                if (target.type === BrickType.AVOCADO) {
                    spawnMultiball(target.x + target.width/2, target.y + target.height/2);
                }
            }
        });
        setScore(scoreRef.current);
    };

    const update = () => {
        if (gameStateRef.current !== GameState.PLAYING) return;

        const paddle = paddleRef.current;

        // Update Monster Eyes
        if (monsterRef.current && ballsRef.current.length > 0) {
            monsterRef.current.lookAt(ballsRef.current[0].pos.x, ballsRef.current[0].pos.y);
        }

        // --- BOSS LOGIC ---
        if (bossRef.current && bossRef.current.active) {
            const boss = bossRef.current;
            boss.pulsePhase += 0.1;
            
            // Movement (Bounce around screen)
            boss.x += boss.vel.x;
            boss.y += boss.vel.y;
            
            if (boss.x - boss.radius < 0 || boss.x + boss.radius > CANVAS_WIDTH) {
                boss.vel.x *= -1;
                boss.x = Math.max(boss.radius, Math.min(CANVAS_WIDTH - boss.radius, boss.x));
            }
            if (boss.y - boss.radius < 0 || boss.y + boss.radius > CANVAS_HEIGHT) {
                boss.vel.y *= -1;
                boss.y = Math.max(boss.radius, Math.min(CANVAS_HEIGHT - boss.radius, boss.y));
            }
            
            // Boss vs Paddle Collision (SLICE)
            const paddleY = CANVAS_HEIGHT - 30; 
            if (
                boss.y + boss.radius > paddleY - PADDLE_HEIGHT/2 &&
                boss.y - boss.radius < paddleY + PADDLE_HEIGHT/2 &&
                boss.x + boss.radius > paddle.x &&
                boss.x - boss.radius < paddle.x + paddle.width
            ) {
                 audioService.playSlice();
                 triggerShake(10);
                 
                 boss.vel.y = -Math.abs(boss.vel.y) - 2; 
                 boss.y = paddleY - PADDLE_HEIGHT/2 - boss.radius - 2;

                 const sliceAmount = 25;
                 paddle.width = Math.max(0, paddle.width - sliceAmount);
                 paddle.x += sliceAmount / 2; 
                 
                 spawnParticles(paddle.x + paddle.width/2, paddleY, '#ff9ecf', 15, 'WORM_GUTS');
                 
                 if (paddle.width < 15) {
                     livesRef.current = 0; 
                     setLives(0);
                 }
            }
        }

        // --- TRIPPY MODE UPDATE ---
        if (trippyModeTimerRef.current > 0) {
            trippyModeTimerRef.current--;
            paddleHistoryRef.current.push({ x: paddle.x, y: CANVAS_HEIGHT - 30 });
            if (paddleHistoryRef.current.length > 15) {
                paddleHistoryRef.current.shift();
            }

            if (Math.random() > 0.7) {
                const activeBricks = bricksRef.current.filter(b => b.active && b.y < CANVAS_HEIGHT / 2);
                if (activeBricks.length > 0) {
                    const source = activeBricks[Math.floor(Math.random() * activeBricks.length)];
                    spawnParticles(
                        source.x + Math.random() * source.width, 
                        source.y + Math.random() * source.height, 
                        `hsl(${Math.random() * 360}, 70%, 70%)`, 
                        1, 
                        'SPORE'
                    );
                }
            }
        } else {
            paddleHistoryRef.current = [];
        }

        if (shakeRef.current > 0) {
            shakeRef.current *= 0.9;
            if (shakeRef.current < 0.5) shakeRef.current = 0;
        }

        const paddleVel = Math.abs(paddle.x - prevPaddleXRef.current);
        if (paddleVel > 0.5) {
            if (Math.random() > 0.5) {
                spawnParticles(
                    paddle.x + Math.random() * paddle.width, 
                    CANVAS_HEIGHT - 10, 
                    '#c5e1a5', 
                    1, 
                    'SLIME'
                );
            }
        }
        prevPaddleXRef.current = paddle.x;

        let ballsToRemove: number[] = [];

        ballsRef.current.forEach((ball, index) => {
            if (ball.active) {
                const trailMax = trippyModeTimerRef.current > 0 ? 20 : 8;
                ball.trail.push({ ...ball.pos });
                if (ball.trail.length > trailMax) ball.trail.shift();

                ball.pos.x += ball.vel.x;
                ball.pos.y += ball.vel.y;

                if (ball.pos.x + ball.radius > CANVAS_WIDTH) {
                    ball.pos.x = CANVAS_WIDTH - ball.radius;
                    ball.vel.x *= -1;
                    audioService.playPop();
                    spawnParticles(ball.pos.x, ball.pos.y, '#fff', 3, 'SPARK');
                } else if (ball.pos.x - ball.radius < 0) {
                    ball.pos.x = ball.radius;
                    ball.vel.x *= -1;
                    audioService.playPop();
                    spawnParticles(ball.pos.x, ball.pos.y, '#fff', 3, 'SPARK');
                }

                if (ball.pos.y - ball.radius < 0) {
                    ball.pos.y = ball.radius;
                    ball.vel.y *= -1;
                    audioService.playPop();
                    spawnParticles(ball.pos.x, ball.pos.y, '#fff', 3, 'SPARK');
                } else if (ball.pos.y - ball.radius > CANVAS_HEIGHT) {
                    ballsToRemove.push(index);
                }

                if (
                    ball.pos.y + ball.radius >= CANVAS_HEIGHT - PADDLE_HEIGHT - 10 && 
                    ball.pos.y - ball.radius <= CANVAS_HEIGHT - 10 &&
                    ball.pos.x >= paddle.x &&
                    ball.pos.x <= paddle.x + paddle.width
                ) {
                    if (ball.vel.y > 0) {
                        audioService.playSqueak();
                        triggerShake(2);
                        
                        const hitPoint = (ball.pos.x - paddle.x) / paddle.width;
                        const angle = (hitPoint - 0.5) * Math.PI / 1.5;
                        
                        const speed = Math.sqrt(ball.vel.x * ball.vel.x + ball.vel.y * ball.vel.y);
                        const newSpeed = Math.min(speed * 1.02, 14);

                        ball.vel.x = newSpeed * Math.sin(angle);
                        ball.vel.y = -newSpeed * Math.cos(angle);
                        
                        spawnParticles(ball.pos.x, CANVAS_HEIGHT - PADDLE_HEIGHT - 10, COLORS.PADDLE, 4, 'DEBRIS');
                    }
                }
                
                if (bossRef.current && bossRef.current.active) {
                    const boss = bossRef.current;
                    const dx = ball.pos.x - boss.x;
                    const dy = ball.pos.y - boss.y;
                    const distance = Math.sqrt(dx * dx + dy * dy);
                    
                    if (distance < boss.radius + ball.radius) {
                        boss.health -= 1;
                        audioService.playBossHit();
                        triggerShake(5);
                        spawnParticles(boss.x, boss.y, boss.type === BossType.AVOCADO ? '#33691e' : '#e65100', 5, 'MOLD');
                        
                        const angle = Math.atan2(dy, dx);
                        ball.vel.x = Math.cos(angle) * ball.speed;
                        ball.vel.y = Math.sin(angle) * ball.speed;
                        
                        if (boss.health <= 0) {
                            boss.active = false;
                            audioService.playExplosion();
                            audioService.stopBossMusic();
                            spawnParticles(boss.x, boss.y, '#e65100', 50, 'MOLD');
                            scoreRef.current += 5000;
                            setScore(scoreRef.current);
                        }
                    }
                }

                bricksRef.current.forEach(brick => {
                    if (!brick.active) return;

                    if (
                        ball.pos.x + ball.radius > brick.x &&
                        ball.pos.x - ball.radius < brick.x + brick.width &&
                        ball.pos.y + ball.radius > brick.y &&
                        ball.pos.y - ball.radius < brick.y + brick.height
                    ) {
                        ball.vel.y *= -1;
                        brick.health -= 1;
                        
                        if (brick.type === BrickType.BOSS_BLOCK) {
                            audioService.playBossHit();
                            triggerShake(5);
                        } else {
                            audioService.playCrunch();
                            triggerShake(2);
                        }
                        
                        spawnParticles(ball.pos.x, ball.pos.y, brick.color, 4, 'DEBRIS');

                        if (brick.maxHealth > 1) {
                            const colorIndex = brick.maxHealth - brick.health - 1;
                            const colors = BRICK_COLORS[brick.type];
                            if (colors && colors[colorIndex]) brick.color = colors[colorIndex];
                        }

                        if (brick.health <= 0) {
                            brick.active = false;
                            scoreRef.current += BRICK_CONFIG[brick.type].score;
                            setScore(scoreRef.current);
                            
                            triggerShake(4);
                            
                            if (brick.type === BrickType.BOSS_BLOCK) {
                                spawnBoss(brick.x + brick.width/2, brick.y + brick.height/2);
                            }
                            
                            if (brick.scrapVariant === 'CARROT') {
                                audioService.playSnap();
                                spawnParticles(brick.x + brick.width/2, brick.y + brick.height/2, '#ef6c00', 2, 'CARROT_PIECE');
                            } else if (brick.type !== BrickType.BOSS_BLOCK) {
                                spawnParticles(
                                    brick.x + brick.width/2, 
                                    brick.y + brick.height/2, 
                                    brick.color, 
                                    12, 
                                    'DEBRIS'
                                );
                            }

                            if (brick.type === BrickType.EXPLOSIVE) {
                                explodeBrick(brick);
                            }

                            if (brick.type === BrickType.AVOCADO) {
                                spawnMultiball(brick.x + brick.width/2, brick.y + brick.height/2);
                            }

                            if (brick.type === BrickType.MUSHROOM) {
                                trippyModeTimerRef.current = 900; 
                                audioService.playPowerUp(); 
                                spawnParticles(brick.x + brick.width/2, brick.y + brick.height/2, '#e040fb', 20, 'SPORE');
                            }

                            if (brick.scrapVariant === 'TAKEOUT') {
                                const fortune = FORTUNES[Math.floor(Math.random() * FORTUNES.length)];
                                spawnParticles(brick.x + brick.width/2, brick.y, '#fef3c7', 1, 'TEXT', fortune);
                            }

                            if (brick.powerUp) {
                                powerUpsRef.current.push({
                                    x: brick.x + brick.width / 2,
                                    y: brick.y + brick.height / 2,
                                    width: 20,
                                    height: 20,
                                    type: brick.powerUp,
                                    active: true,
                                    velY: 3
                                });
                            }
                        }
                    }
                });
            }
        });

        for (let i = ballsToRemove.length - 1; i >= 0; i--) {
            ballsRef.current.splice(ballsToRemove[i], 1);
        }

        // Auto-spawn boss if Boss Block is the last one remaining
        const remainingBricks = bricksRef.current.filter(b => b.active);
        if (remainingBricks.length === 1 && remainingBricks[0].type === BrickType.BOSS_BLOCK && (!bossRef.current || !bossRef.current.active)) {
             const lastBrick = remainingBricks[0];
             lastBrick.active = false;
             lastBrick.health = 0;
             
             // Visuals for auto-break
             spawnParticles(lastBrick.x + lastBrick.width/2, lastBrick.y + lastBrick.height/2, lastBrick.color, 20, 'DEBRIS');
             triggerShake(10);
             
             spawnBoss(lastBrick.x + lastBrick.width/2, lastBrick.y + lastBrick.height/2);
        }

        if (ballsRef.current.length === 0 || livesRef.current <= 0) {
            if (livesRef.current > 0) {
                livesRef.current -= 1;
                setLives(livesRef.current);
            }
            audioService.playLoss();
            triggerShake(10);
            trippyModeTimerRef.current = 0; 
            
            paddleRef.current.width = PADDLE_WIDTH;
            powerUpsRef.current = []; 
            
            audioService.playMonsterGasp();

            if (livesRef.current <= 0) {
                gameStateRef.current = GameState.GAME_OVER;
                setDisplayState(GameState.GAME_OVER);
                audioService.stopBossMusic();
                audioService.playMonsterGroan();
            } else {
                resetBalls();
                setTimeout(() => {
                    if (ballsRef.current[0]) {
                        ballsRef.current[0].active = true;
                        ballsRef.current[0].vel = { x: 4, y: -4 };

                        // Resume boss music if a boss is currently active
                        if (bossRef.current && bossRef.current.active) {
                            audioService.playBossMusic();
                        }
                    }
                }, 1000);
            }
        }
        
        // Level Clear Check
        const activeBricks = bricksRef.current.filter(b => b.active).length;
        const bossActive = bossRef.current && bossRef.current.active;
        if (activeBricks === 0 && !bossActive) {
            nextLevel();
        }

        powerUpsRef.current.forEach(pu => {
            if (!pu.active) return;
            pu.y += pu.velY;

            if (
                pu.y + pu.height >= CANVAS_HEIGHT - PADDLE_HEIGHT - 10 &&
                pu.y <= CANVAS_HEIGHT - 10 &&
                pu.x >= paddle.x &&
                pu.x <= paddle.x + paddle.width
            ) {
                pu.active = false;
                if (pu.type === PowerUpType.WIDEN_WORM) {
                    paddleRef.current.width = Math.min(paddleRef.current.width * 1.3, PADDLE_WIDTH * 2.5);
                    audioService.playPowerUp();
                }
            }

            if (pu.y > CANVAS_HEIGHT) pu.active = false;
        });
        powerUpsRef.current = powerUpsRef.current.filter(p => p.active);

        particlesRef.current.forEach(p => {
            p.pos.x += p.vel.x;
            p.pos.y += p.vel.y;
            p.life -= 0.02;
            p.rotation += p.rotationSpeed;
            
            if (p.type === 'DEBRIS' || p.type === 'WORM_GUTS') {
                p.vel.y += 0.2; 
            }
            if (p.type === 'CARROT_PIECE') {
                p.vel.y += 0.3; 
            }
            if (p.type === 'SLIME') {
                p.vel.x *= 0.9;
                p.vel.y *= 0.9;
                p.size *= 0.98;
            }
            if (p.type === 'SPORE' || p.type === 'MOLD') {
                p.vel.y -= 0.05; 
                p.vel.x += Math.sin(Date.now() / 200) * 0.05; 
            }
            if (p.type === 'TEXT') {
                p.life -= 0.01; 
            }
        });
        particlesRef.current = particlesRef.current.filter(p => p.life > 0);
    };

    const drawSoilTexture = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
        ctx.fillStyle = 'rgba(0,0,0,0.15)';
        for(let i=0; i<3; i++) {
             const bx = x + (i * 10) % w;
             const by = y + (i * 7) % h;
             ctx.beginPath();
             ctx.arc(bx + 5, by + 5, 2, 0, Math.PI*2);
             ctx.fill();
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.05)';
        ctx.beginPath();
        ctx.moveTo(x, y + h);
        ctx.lineTo(x + w, y);
        ctx.stroke();
    };

    const drawGrassTexture = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx.lineWidth = 1;
        for(let i=4; i<w; i+=8) {
             ctx.beginPath();
             ctx.moveTo(x + i, y + h);
             ctx.lineTo(x + i, y + 2);
             ctx.stroke();
        }
    };

    const drawMold = (ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, seed: number) => {
        const hasMold = (x + y) % 3 === 0;
        if (!hasMold) return;
        
        ctx.save();
        ctx.fillStyle = 'rgba(129, 199, 132, 0.7)'; 
        
        const spotCount = 2 + (seed % 3);
        for(let i=0; i<spotCount; i++) {
             const mx = x + (width * 0.2) + ((seed * (i+1) * 17) % (width * 0.6));
             const my = y + (height * 0.2) + ((seed * (i+3) * 23) % (height * 0.6));
             const size = 3 + (seed % 4);
             ctx.beginPath();
             ctx.arc(mx, my, size, 0, Math.PI*2);
             ctx.fill();
        }
        ctx.restore();
    };

    const drawBoss = (ctx: CanvasRenderingContext2D, boss: Boss) => {
        ctx.save();
        ctx.translate(boss.x, boss.y);
        const pulse = Math.sin(boss.pulsePhase) * 2;

        if (boss.type === BossType.LEMON) {
            // LEMON DRAWING
            ctx.scale(1.2, 0.9); // Lemon Shape
            ctx.fillStyle = '#fdd835';
            ctx.beginPath();
            ctx.arc(0, 0, boss.radius + pulse, 0, Math.PI * 2);
            ctx.fill();
            // Nubs
            ctx.beginPath();
            ctx.arc(-boss.radius - 5, 0, 8, 0, Math.PI * 2);
            ctx.arc(boss.radius + 5, 0, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.scale(1/1.2, 1/0.9); // Reset scale for face

            // Top Hat
            ctx.fillStyle = '#3e2723';
            ctx.fillRect(-20, -boss.radius - 25, 40, 30);
            ctx.fillRect(-30, -boss.radius + 2, 60, 5);

            // Face
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.ellipse(-15, -5, 6, 8, 0, 0, Math.PI*2);
            ctx.ellipse(15, -5, 6, 8, 0, 0, Math.PI*2);
            ctx.fill();
            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(-15, -5, 2, 0, Math.PI*2);
            ctx.arc(15, -5, 2, 0, Math.PI*2);
            ctx.fill();

            // Mustache
            ctx.lineWidth = 4;
            ctx.strokeStyle = '#5d4037';
            ctx.beginPath();
            ctx.arc(-8, 10, 8, 0, Math.PI, true);
            ctx.arc(8, 10, 8, 0, Math.PI, true);
            ctx.stroke();

        } else if (boss.type === BossType.AVOCADO) {
            // AVOCADO DRAWING
            ctx.fillStyle = '#2e7d32'; // Dark Green Skin
            ctx.beginPath();
            ctx.ellipse(0, 0, boss.radius, boss.radius * 1.3, 0, 0, Math.PI*2);
            ctx.fill();
            
            // Flesh
            ctx.fillStyle = '#c5e1a5'; // Light Green
            ctx.beginPath();
            ctx.ellipse(0, 0, boss.radius * 0.85, boss.radius * 1.1, 0, 0, Math.PI*2);
            ctx.fill();
            
            // Pit (Face)
            ctx.fillStyle = '#5d4037';
            ctx.beginPath();
            ctx.arc(0, 10, boss.radius * 0.5, 0, Math.PI*2);
            ctx.fill();
            
            // Angry Pit Face
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(-10, 5, 4, 0, Math.PI*2);
            ctx.arc(10, 5, 4, 0, Math.PI*2);
            ctx.fill();
             ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(-10, 5, 1.5, 0, Math.PI*2);
            ctx.arc(10, 5, 1.5, 0, Math.PI*2);
            ctx.fill();
            
            // Angry eyebrows
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#fff';
            ctx.beginPath();
            ctx.moveTo(-15, 0); ctx.lineTo(-5, 3);
            ctx.moveTo(15, 0); ctx.lineTo(5, 3);
            ctx.stroke();

        } else if (boss.type === BossType.APPLE) {
            // APPLE DRAWING
            ctx.fillStyle = '#c62828';
            ctx.beginPath();
            // Apple shape
            ctx.arc(-15, -5, 25, 0, Math.PI*2);
            ctx.arc(15, -5, 25, 0, Math.PI*2);
            ctx.arc(0, 15, 22, 0, Math.PI*2);
            ctx.fill();
            
            // Stem
            ctx.lineWidth = 4;
            ctx.strokeStyle = '#3e2723';
            ctx.beginPath();
            ctx.moveTo(0, -20);
            ctx.lineTo(5, -40);
            ctx.stroke();
            
            // Leaf
            ctx.fillStyle = '#2e7d32';
            ctx.beginPath();
            ctx.ellipse(10, -35, 10, 5, -0.5, 0, Math.PI*2);
            ctx.fill();
            
            // Scary Face
             ctx.fillStyle = '#000';
             ctx.beginPath();
             ctx.moveTo(-15, 0); ctx.lineTo(-5, 10); ctx.lineTo(-15, 20); // Eye
             ctx.moveTo(15, 0); ctx.lineTo(5, 10); ctx.lineTo(15, 20); // Eye
             ctx.fill();
             
             // Wicked Grin
             ctx.beginPath();
             ctx.arc(0, 25, 10, Math.PI, 0);
             ctx.stroke();

        } else {
            // DEFAULT ORANGE DRAWING
            ctx.fillStyle = '#ef6c00';
            ctx.beginPath();
            ctx.arc(0, 0, boss.radius + pulse, 0, Math.PI * 2);
            ctx.fill();
            
            // Moldy Spots
            ctx.fillStyle = '#2e7d32'; 
            ctx.beginPath();
            ctx.arc(-15, -15, 8, 0, Math.PI*2);
            ctx.arc(15, 10, 6, 0, Math.PI*2);
            ctx.arc(-5, 20, 5, 0, Math.PI*2);
            ctx.fill();
            
            // Angry Face
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.ellipse(-12, -5, 8, 10, -0.2, 0, Math.PI*2);
            ctx.ellipse(12, -5, 8, 10, 0.2, 0, Math.PI*2);
            ctx.fill();
            
            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(-12, -5, 3, 0, Math.PI*2);
            ctx.arc(12, -5, 3, 0, Math.PI*2);
            ctx.fill();
            
            ctx.lineWidth = 3;
            ctx.strokeStyle = '#000';
            ctx.beginPath();
            ctx.moveTo(-20, -15);
            ctx.lineTo(-5, -8);
            ctx.moveTo(20, -15);
            ctx.lineTo(5, -8);
            ctx.stroke();
            
            ctx.beginPath();
            ctx.arc(0, 15, 10, Math.PI, 0); 
            ctx.stroke();
        }

        ctx.restore();
        
        // Health Bar
        const barWidth = 60;
        const barHeight = 8;
        const hpPct = boss.health / boss.maxHealth;
        
        ctx.fillStyle = '#000';
        ctx.fillRect(boss.x - barWidth/2, boss.y - boss.radius - 20, barWidth, barHeight);
        ctx.fillStyle = '#d32f2f';
        ctx.fillRect(boss.x - barWidth/2 + 1, boss.y - boss.radius - 19, (barWidth - 2) * hpPct, barHeight - 2);
    };

    const draw = (ctx: CanvasRenderingContext2D) => {
        if (trippyModeTimerRef.current > 0) {
             ctx.fillStyle = 'rgba(42, 36, 30, 0.4)'; 
             ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        } else {
             ctx.fillStyle = COLORS.BACKGROUND;
             ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        }

        ctx.save();
        
        if (shakeRef.current > 0) {
            const dx = (Math.random() - 0.5) * shakeRef.current;
            const dy = (Math.random() - 0.5) * shakeRef.current;
            ctx.translate(dx, dy);
        }

        bricksRef.current.forEach((brick, index) => {
            if (!brick.active) return;
            
            if (brick.type === BrickType.BOSS_BLOCK) {
                const pulse = Math.sin(Date.now() / 200) * 2;
                ctx.fillStyle = brick.color;
                ctx.beginPath();
                ctx.roundRect(brick.x - pulse/2, brick.y - pulse/2, brick.width + pulse, brick.height + pulse, 4);
                ctx.fill();
                
                ctx.fillStyle = '#000';
                ctx.font = 'bold 16px Arial';
                ctx.textAlign = 'center';
                ctx.fillText('!', brick.x + brick.width/2, brick.y + brick.height/2 + 6);
                
                drawMold(ctx, brick.x, brick.y, brick.width, brick.height, index * 99);
                return;
            }

            if (brick.type === BrickType.SCRAP && brick.scrapVariant) {
                ctx.fillStyle = brick.color;
                ctx.beginPath();
                ctx.roundRect(brick.x, brick.y, brick.width, brick.height, 4);
                ctx.fill();

                const cx = brick.x + brick.width / 2;
                const cy = brick.y + brick.height / 2;
                
                switch (brick.scrapVariant) {
                    case 'BANANA':
                        ctx.fillStyle = '#fdd835';
                        ctx.beginPath();
                        ctx.roundRect(brick.x + 4, brick.y + 4, brick.width - 8, brick.height - 8, 2);
                        ctx.fill();
                        ctx.fillStyle = '#5d4037';
                        ctx.beginPath();
                        ctx.arc(cx - 5, cy - 2, 2, 0, Math.PI*2);
                        ctx.arc(cx + 6, cy + 4, 1.5, 0, Math.PI*2);
                        ctx.fill();
                        ctx.fillStyle = brick.color; 
                        ctx.beginPath();
                        ctx.arc(brick.x, brick.y, 8, 0, Math.PI*2);
                        ctx.fill();
                        break;
                    case 'ORANGE':
                        ctx.fillStyle = '#fb8c00';
                        ctx.beginPath();
                        ctx.roundRect(brick.x + 2, brick.y + 2, brick.width - 4, brick.height - 4, 2);
                        ctx.fill();
                        ctx.strokeStyle = '#fff3e0';
                        ctx.lineWidth = 1;
                        ctx.beginPath();
                        ctx.moveTo(brick.x + 4, brick.y + 4);
                        ctx.lineTo(brick.x + brick.width - 4, brick.y + brick.height - 4);
                        ctx.moveTo(brick.x + brick.width - 4, brick.y + 4);
                        ctx.lineTo(brick.x + 4, brick.y + brick.height - 4);
                        ctx.stroke();
                        break;
                    case 'EGG':
                        ctx.fillStyle = '#fafafa';
                        ctx.beginPath();
                        ctx.roundRect(brick.x + 2, brick.y + 2, brick.width - 4, brick.height - 4, 2);
                        ctx.fill();
                        ctx.strokeStyle = '#bdbdbd';
                        ctx.lineWidth = 1;
                        ctx.beginPath();
                        ctx.moveTo(cx, brick.y + 4);
                        ctx.lineTo(cx - 3, cy);
                        ctx.lineTo(cx + 2, cy + 3);
                        ctx.lineTo(cx, brick.y + brick.height - 4);
                        ctx.stroke();
                        break;
                    case 'TAKEOUT':
                        ctx.fillStyle = '#eeeeee';
                        ctx.fillRect(brick.x + 6, brick.y + 4, brick.width - 12, brick.height - 8);
                        ctx.fillStyle = '#d32f2f';
                        ctx.beginPath();
                        ctx.arc(cx, cy, 3, 0, Math.PI*2);
                        ctx.fill();
                        ctx.fillStyle = '#76ff03';
                        ctx.beginPath();
                        ctx.moveTo(brick.x + brick.width - 8, brick.y + 4);
                        ctx.quadraticCurveTo(brick.x + brick.width, cy, brick.x + brick.width - 8, brick.y + 12);
                        ctx.fill();
                        break;
                    case 'CARDBOARD':
                        ctx.fillStyle = '#8d6e63'; 
                        ctx.fillRect(brick.x, brick.y, brick.width, brick.height);
                        ctx.strokeStyle = '#5d4037';
                        ctx.lineWidth = 1;
                        for(let l = 4; l < brick.width; l+=4) {
                            ctx.beginPath();
                            ctx.moveTo(brick.x + l, brick.y);
                            ctx.lineTo(brick.x + l, brick.y + brick.height);
                            ctx.stroke();
                        }
                        drawMold(ctx, brick.x, brick.y, brick.width, brick.height, index + 50);
                        drawMold(ctx, brick.x, brick.y, brick.width, brick.height, index + 100);
                        break;
                    case 'CARROT':
                        ctx.fillStyle = '#ef6c00'; 
                        ctx.beginPath();
                        ctx.moveTo(brick.x + 4, cy);
                        ctx.lineTo(brick.x + brick.width - 4, cy - 6);
                        ctx.lineTo(brick.x + brick.width - 4, cy + 6);
                        ctx.fill();
                        ctx.fillStyle = '#2e7d32';
                        ctx.beginPath();
                        ctx.moveTo(brick.x + brick.width - 4, cy);
                        ctx.lineTo(brick.x + brick.width, cy - 8);
                        ctx.lineTo(brick.x + brick.width, cy + 8);
                        ctx.fill();
                        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
                        ctx.beginPath();
                        ctx.moveTo(brick.x + 15, cy - 3);
                        ctx.lineTo(brick.x + 15, cy + 3);
                        ctx.moveTo(brick.x + 25, cy - 4);
                        ctx.lineTo(brick.x + 25, cy + 4);
                        ctx.stroke();
                        break;
                }
                if (brick.scrapVariant !== 'CARDBOARD') {
                   drawMold(ctx, brick.x, brick.y, brick.width, brick.height, index);
                }

            } else if (brick.type === BrickType.MUSHROOM) {
                ctx.fillStyle = '#d32f2f'; 
                ctx.beginPath();
                ctx.roundRect(brick.x, brick.y, brick.width, brick.height, 6);
                ctx.fill();
                ctx.fillStyle = '#e040fb';
                ctx.beginPath();
                ctx.arc(brick.x + 10, brick.y + 10, 4, 0, Math.PI*2);
                ctx.arc(brick.x + brick.width - 8, brick.y + 14, 3, 0, Math.PI*2);
                ctx.arc(brick.x + brick.width/2, brick.y + 6, 2, 0, Math.PI*2);
                ctx.fill();
                ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
                ctx.beginPath();
                ctx.arc(brick.x + 5, brick.y + brick.height - 5, 5, 0, Math.PI*2);
                ctx.fill();

            } else {
                ctx.fillStyle = brick.color;
                ctx.beginPath();
                ctx.roundRect(brick.x, brick.y, brick.width, brick.height, 4);
                ctx.fill();
                
                ctx.strokeStyle = 'rgba(0,0,0,0.1)';
                ctx.lineWidth = 1;
                
                if (brick.type === BrickType.BROWN) {
                    drawSoilTexture(ctx, brick.x, brick.y, brick.width, brick.height);
                } else if (brick.type === BrickType.GREEN) {
                    drawGrassTexture(ctx, brick.x, brick.y, brick.width, brick.height);
                } else if (brick.type === BrickType.EXPLOSIVE) {
                    ctx.fillStyle = '#fff3e0'; 
                    ctx.beginPath();
                    ctx.roundRect(brick.x + 10, brick.y, brick.width - 20, brick.height, 2);
                    ctx.fill();
                    ctx.fillStyle = '#3e2723';
                    ctx.beginPath();
                    ctx.arc(brick.x + brick.width/2 - 2, brick.y + brick.height/2, 2, 0, Math.PI*2);
                    ctx.arc(brick.x + brick.width/2 + 2, brick.y + brick.height/2 + 2, 2, 0, Math.PI*2);
                    ctx.fill();
                } else if (brick.type === BrickType.MICROBE) {
                    ctx.fillStyle = 'rgba(255,255,255,0.2)';
                    ctx.beginPath();
                    ctx.arc(brick.x + 5, brick.y + 5, 2, 0, Math.PI*2);
                    ctx.arc(brick.x + brick.width - 6, brick.y + 8, 3, 0, Math.PI*2);
                    ctx.fill();
                } else if (brick.type === BrickType.AVOCADO) {
                    ctx.fillStyle = '#9ccc65'; 
                    ctx.beginPath();
                    ctx.ellipse(brick.x + brick.width/2, brick.y + brick.height/2, brick.width/2 - 2, brick.height/2 - 2, 0, 0, Math.PI*2);
                    ctx.fill();
                    ctx.fillStyle = '#5d4037';
                    ctx.beginPath();
                    ctx.arc(brick.x + brick.width/2, brick.y + brick.height/2, 6, 0, Math.PI*2);
                    ctx.fill();
                    ctx.fillStyle = 'rgba(255,255,255,0.4)';
                    ctx.beginPath();
                    ctx.arc(brick.x + brick.width/2 - 2, brick.y + brick.height/2 - 2, 2, 0, Math.PI*2);
                    ctx.fill();
                }
            }
        });
        
        if (bossRef.current && bossRef.current.active) {
            drawBoss(ctx, bossRef.current);
        }

        powerUpsRef.current.forEach(pu => {
             ctx.fillStyle = '#ff9ecf';
             ctx.strokeStyle = '#f48fb1';
             ctx.lineWidth = 3;
             ctx.beginPath();
             const wiggle = Math.sin(Date.now() / 100);
             ctx.moveTo(pu.x, pu.y);
             ctx.quadraticCurveTo(pu.x + (10 * wiggle), pu.y + 10, pu.x, pu.y + 20);
             ctx.stroke();
             ctx.shadowBlur = 10;
             ctx.shadowColor = '#fff';
             ctx.stroke();
             ctx.shadowBlur = 0;
        });

        particlesRef.current.forEach(p => {
            if (p.type === 'SLIME') {
                ctx.globalAlpha = p.life * 0.6;
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.pos.x, p.pos.y, p.size, 0, Math.PI * 2);
                ctx.fill();
            } else if (p.type === 'SPORE' || p.type === 'MOLD') {
                ctx.globalAlpha = p.life * 0.8;
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.pos.x, p.pos.y, p.size / 2, 0, Math.PI * 2);
                ctx.fill();
            } else if (p.type === 'WORM_GUTS') {
                ctx.globalAlpha = p.life * 0.9;
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.pos.x, p.pos.y, p.size, 0, Math.PI * 2);
                ctx.fill();
            } else if (p.type === 'CARROT_PIECE') {
                ctx.save();
                ctx.translate(p.pos.x, p.pos.y);
                ctx.rotate(p.rotation);
                
                ctx.fillStyle = '#ef6c00';
                
                if (p.text === 'TOP') {
                     ctx.beginPath();
                     ctx.moveTo(-10, 0);
                     ctx.lineTo(0, -5);
                     ctx.lineTo(0, 5);
                     ctx.fill();
                     ctx.fillStyle = '#2e7d32';
                     ctx.beginPath();
                     ctx.moveTo(0, 0);
                     ctx.lineTo(8, -6);
                     ctx.lineTo(8, 6);
                     ctx.fill();
                } else {
                     ctx.beginPath();
                     ctx.moveTo(0, -5);
                     ctx.lineTo(15, 0);
                     ctx.lineTo(0, 5);
                     ctx.fill();
                }
                
                ctx.restore();
            } else if (p.type === 'TEXT' && p.text) {
                ctx.globalAlpha = Math.min(1, p.life);
                ctx.fillStyle = p.color;
                ctx.font = 'bold 16px Fredoka';
                ctx.textAlign = 'center';
                ctx.shadowColor = 'rgba(0,0,0,0.5)';
                ctx.shadowBlur = 4;
                ctx.fillText(p.text, p.pos.x, p.pos.y);
                ctx.shadowBlur = 0;
            } else if (p.type === 'DEBRIS') {
                ctx.globalAlpha = p.life;
                ctx.fillStyle = p.color;
                ctx.save();
                ctx.translate(p.pos.x, p.pos.y);
                ctx.rotate(p.rotation);
                ctx.fillRect(-p.size/2, -p.size/2, p.size, p.size);
                ctx.restore();
            } else {
                ctx.globalAlpha = p.life;
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.pos.x, p.pos.y, p.size, 0, Math.PI * 2);
                ctx.fill();
            }
        });
        ctx.globalAlpha = 1.0;

        const paddle = paddleRef.current;
        
        if (trippyModeTimerRef.current > 0) {
            paddleHistoryRef.current.forEach((pos, i) => {
                ctx.globalAlpha = (i / paddleHistoryRef.current.length) * 0.3;
                ctx.fillStyle = `hsl(${(Date.now() / 10 + i * 20) % 360}, 70%, 70%)`;
                ctx.beginPath();
                ctx.roundRect(pos.x, pos.y, paddle.width, PADDLE_HEIGHT, 10);
                ctx.fill();
            });
            ctx.globalAlpha = 1.0;
        }

        const segments = Math.max(2, Math.floor(paddle.width / 20)); 
        const segmentWidth = paddle.width / segments;
        
        ctx.fillStyle = paddle.color;
        for (let i = 0; i < segments; i++) {
            const x = paddle.x + (i * segmentWidth) + (segmentWidth/2);
            const wiggleY = Math.sin((Date.now() / 200) + i) * 3;
            
            ctx.beginPath();
            ctx.arc(x, CANVAS_HEIGHT - 30 + wiggleY, PADDLE_HEIGHT/2 + 2, 0, Math.PI * 2);
            ctx.fill();
            
            if (i === 0 || i === segments - 1) {
                ctx.fillStyle = 'white';
                ctx.beginPath();
                ctx.arc(x - 3, CANVAS_HEIGHT - 32 + wiggleY, 2, 0, Math.PI * 2);
                ctx.arc(x + 3, CANVAS_HEIGHT - 32 + wiggleY, 2, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = 'black';
                ctx.beginPath();
                ctx.arc(x - 3, CANVAS_HEIGHT - 32 + wiggleY, 1, 0, Math.PI * 2);
                ctx.arc(x + 3, CANVAS_HEIGHT - 32 + wiggleY, 1, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = paddle.color;
            }
        }

        ballsRef.current.forEach((ball, bIndex) => {
            if (ball.active) {
                ball.trail.forEach((pos, i) => {
                    const alpha = (i / ball.trail.length) * 0.5;
                    const size = ball.radius * (i / ball.trail.length);
                    ctx.globalAlpha = alpha;
                    
                    if (trippyModeTimerRef.current > 0) {
                         ctx.fillStyle = `hsl(${(Date.now() / 5 + i * 30 + bIndex * 100) % 360}, 80%, 60%)`;
                    } else {
                         ctx.fillStyle = COLORS.BALL;
                    }
                    
                    ctx.beginPath();
                    ctx.arc(pos.x, pos.y, size, 0, Math.PI * 2);
                    ctx.fill();
                });
                ctx.globalAlpha = 1.0;
            }

            if (ball.active || gameStateRef.current === GameState.PLAYING) {
                ctx.save();
                ctx.translate(ball.pos.x, ball.pos.y);
                const angle = Math.atan2(ball.vel.y, ball.vel.x);
                ctx.rotate(angle);
                
                ctx.fillStyle = COLORS.BALL;
                ctx.beginPath();
                ctx.arc(0, 0, ball.radius, 0, Math.PI * 2);
                ctx.moveTo(ball.radius, 0);
                ctx.lineTo(ball.radius * 2, 0); 
                ctx.fill();
                
                ctx.restore();
            }
        });

        ctx.restore();
    };

    const loop = (time: number) => {
        update();
        if (canvasRef.current) {
            const ctx = canvasRef.current.getContext('2d');
            if (ctx) draw(ctx);
        }
        requestRef.current = requestAnimationFrame(loop);
    };

    useEffect(() => {
        requestRef.current = requestAnimationFrame(loop);
        return () => {
            if (requestRef.current) cancelAnimationFrame(requestRef.current);
            audioService.stopBossMusic();
        };
    }, []);

    const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
        if (!canvasRef.current) return;
        const rect = canvasRef.current.getBoundingClientRect();
        
        let clientX = 0;
        if ('touches' in e) {
            clientX = e.touches[0].clientX;
        } else {
            clientX = (e as React.MouseEvent).clientX;
        }

        const relativeX = clientX - rect.left;
        const scaleX = CANVAS_WIDTH / rect.width;
        
        let newX = (relativeX * scaleX) - (paddleRef.current.width / 2);
        newX = Math.max(0, Math.min(CANVAS_WIDTH - paddleRef.current.width, newX));
        
        paddleRef.current.x = newX;
        
        if (ballsRef.current.length > 0 && !ballsRef.current[0].active && gameStateRef.current === GameState.PLAYING) {
            ballsRef.current[0].pos.x = newX + paddleRef.current.width / 2;
        }
    };
    
    const isGameOver = displayState === GameState.GAME_OVER;
    const monsterClass = isGameOver 
        ? "absolute inset-0 z-30 pointer-events-none transition-all duration-500" 
        : "absolute inset-0 z-0 pointer-events-none transition-all duration-500"; 

    return (
        <div className="relative group w-full max-w-[450px] aspect-[3/4]">
            <div className={monsterClass}>
                 <CompostMonster 
                    ref={monsterRef} 
                    gameState={displayState} 
                    lives={lives}
                />
            </div>

            <canvas
                ref={canvasRef}
                width={CANVAS_WIDTH}
                height={CANVAS_HEIGHT}
                className="bg-[#2a241e] rounded-xl shadow-2xl border-4 border-[#5d4037] touch-none cursor-none w-full h-full z-20 relative block"
                onMouseMove={handleMouseMove}
                onTouchMove={handleMouseMove}
            />

            <div className="absolute top-4 left-4 font-bold text-xl text-[#d4e157] font-mono select-none pointer-events-none z-30 drop-shadow-md">
                SCORE: {score}
            </div>
            <div className="absolute top-4 right-4 font-bold text-xl text-[#ef5350] font-mono select-none pointer-events-none z-30 drop-shadow-md">
                LIVES: {lives}
            </div>
            {/* Level Indicator */}
            <div className="absolute bottom-4 right-4 font-bold text-lg text-[#fff] font-mono select-none pointer-events-none z-30 drop-shadow-md opacity-70">
                LEVEL: {currentLevel}
            </div>

            {displayState === GameState.MENU && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm rounded-xl text-center p-6 z-40">
                    <h1 className="text-5xl font-black text-[#d4e157] mb-4 drop-shadow-lg tracking-wider leading-tight" style={{fontFamily: 'Fredoka'}}>COMPOST<br/>BREAKER</h1>
                    <p className="text-[#a1887f] text-lg mb-8 max-w-md">
                        Help the <span className="text-[#ff9ecf] font-bold">Wiggly Worm</span> break down the compost pile! 
                        <br/><br/>
                        <span className="text-sm text-[#8d6e63]">Defeat the Rotten Bosses!</span>
                    </p>
                    <button 
                        onClick={startGame}
                        className="px-8 py-4 bg-[#7cb342] hover:bg-[#689f38] text-white rounded-full text-2xl font-bold transition-transform hover:scale-105 active:scale-95 shadow-lg border-b-4 border-[#33691e]"
                    >
                        START COMPOSTING
                    </button>
                    
                    <div className="mt-12 opacity-80">
                       <div className="text-xs text-[#8d6e63] mb-2">Controls</div>
                       <div className="flex gap-4 text-[#d7ccc8]">
                          <span>🖱️ Mouse to move</span>
                          <span>👆 Touch to drag</span>
                       </div>
                    </div>
                </div>
            )}

            {displayState === GameState.GAME_OVER && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm rounded-xl z-40">
                    <h2 className="text-5xl font-bold text-[#ef5350] mb-4 mt-16 text-center leading-tight">COMPOST<br/>OVERLOAD</h2>
                    <p className="text-xl text-[#d7ccc8] mb-8">Final Score: {score}</p>
                    <button 
                        onClick={startGame}
                        className="px-8 py-3 bg-[#8d6e63] hover:bg-[#795548] text-white rounded-full text-xl font-bold transition-colors shadow-lg"
                    >
                        Try Again
                    </button>
                </div>
            )}

            {displayState === GameState.LEVEL_TRANSITION && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#33691e]/80 backdrop-blur-sm rounded-xl z-40">
                    <h2 className="text-4xl font-bold text-[#d4e157] mb-2">PILE CLEARED!</h2>
                    <p className="text-xl text-white mb-8">Digging deeper...</p>
                    <div className="animate-bounce text-4xl">🌱</div>
                </div>
            )}

            {displayState === GameState.VICTORY && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#33691e]/90 backdrop-blur-sm rounded-xl z-40">
                    <h2 className="text-5xl font-bold text-[#d4e157] mb-4 text-center">PERFECT<br/>SOIL!</h2>
                    <p className="text-xl text-white mb-8">All Bosses Defeated!</p>
                    <button 
                        onClick={startGame}
                        className="px-8 py-3 bg-[#fff9c4] hover:bg-[#fff59d] text-[#33691e] rounded-full text-xl font-bold transition-colors shadow-lg"
                    >
                        Compost Again
                    </button>
                </div>
            )}
        </div>
    );
};

export default GameCanvas;