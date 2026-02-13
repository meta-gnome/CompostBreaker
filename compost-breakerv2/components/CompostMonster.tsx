import React, { useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import { GameState } from '../types';

export interface CompostMonsterHandle {
    lookAt: (x: number, y: number) => void;
}

interface CompostMonsterProps {
    gameState: GameState;
    lives: number;
}

const CompostMonster = forwardRef<CompostMonsterHandle, CompostMonsterProps>(({ gameState, lives }, ref) => {
    const leftEyeRef = useRef<SVGCircleElement>(null);
    const rightEyeRef = useRef<SVGCircleElement>(null);
    const [mood, setMood] = useState<'IDLE' | 'WORRIED' | 'HAPPY' | 'ANGRY'>('IDLE');
    
    // -70 is sufficient to hide behind the top edge while peeking
    const [headY, setHeadY] = useState(-90); 

    useImperativeHandle(ref, () => ({
        lookAt: (targetX: number, targetY: number) => {
            if (gameState === GameState.GAME_OVER) return;

            // Adjusted center for 450px width
            const centerX = 225;
            const centerY = 50; 
            
            const dx = targetX - centerX;
            const dy = targetY - centerY;
            const angle = Math.atan2(dy, dx);
            const distance = Math.min(6, Math.sqrt(dx*dx + dy*dy) / 40);

            const offsetX = Math.cos(angle) * distance;
            const offsetY = Math.sin(angle) * distance;

            if (leftEyeRef.current) {
                leftEyeRef.current.setAttribute('cx', `${195 + offsetX}`);
                leftEyeRef.current.setAttribute('cy', `${55 + offsetY}`);
            }
            if (rightEyeRef.current) {
                rightEyeRef.current.setAttribute('cx', `${255 + offsetX}`);
                rightEyeRef.current.setAttribute('cy', `${55 + offsetY}`);
            }
        }
    }));

    useEffect(() => {
        if (gameState === GameState.GAME_OVER) {
            setMood('ANGRY');
            setHeadY(0); 
        } else if (gameState === GameState.VICTORY) {
            setMood('HAPPY');
            setHeadY(-60); 
        } else if (gameState === GameState.PLAYING) {
            setMood('IDLE');
            setHeadY(-70); 
        } else {
            setMood('HAPPY');
            setHeadY(-70); 
        }
    }, [gameState]);

    useEffect(() => {
        if (lives < 3 && gameState === GameState.PLAYING) {
            setMood('WORRIED');
            const timer = setTimeout(() => setMood('IDLE'), 1000);
            return () => clearTimeout(timer);
        }
    }, [lives, gameState]);

    // Paths translated by x -175 to center in 450 width
    const mouthPaths = {
        IDLE: "M 195 85 Q 225 95 255 85",
        HAPPY: "M 195 85 Q 225 110 255 85",
        WORRIED: "M 195 95 Q 225 85 255 95",
        ANGRY: "M 185 90 Q 225 70 265 90", 
    };

    return (
        <div className="absolute inset-0 pointer-events-none z-10 overflow-visible">
            <svg 
                viewBox="0 0 450 600" 
                className="w-full h-full overflow-visible"
                style={{ filter: 'drop-shadow(0px 4px 6px rgba(0,0,0,0.5))' }}
            >
                <defs>
                    <radialGradient id="monsterSkin" cx="0.4" cy="0.4" r="0.8">
                        <stop offset="0%" stopColor="#795548" />
                        <stop offset="100%" stopColor="#3e2723" />
                    </radialGradient>
                    <pattern id="soilTexture" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
                         <circle cx="2" cy="2" r="1" fill="#2d1e1a" opacity="0.5"/>
                         <circle cx="12" cy="12" r="1.5" fill="#4e342e" opacity="0.3"/>
                    </pattern>
                </defs>

                <g 
                    transform={`translate(0, ${headY})`} 
                    style={{ transition: 'transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)' }}
                >
                    <g transform="translate(0, -5)">
                        {/* Left Hand translated */}
                        <g transform="translate(25, 0)">
                            <path d="M 0 0 C -20 20, -20 50, 0 60 C 20 50, 20 20, 0 0" fill="url(#monsterSkin)" stroke="#2d1e1a" strokeWidth="2" />
                            <path d="M 30 5 C 10 25, 10 55, 30 65 C 50 55, 50 25, 30 5" fill="url(#monsterSkin)" stroke="#2d1e1a" strokeWidth="2" />
                            <path d="M 60 0 C 40 20, 40 50, 60 60 C 80 50, 80 20, 60 0" fill="url(#monsterSkin)" stroke="#2d1e1a" strokeWidth="2" />
                        </g>
                        {/* Right Hand translated */}
                        <g transform="translate(345, 0)">
                            <path d="M 0 0 C -20 20, -20 50, 0 60 C 20 50, 20 20, 0 0" fill="url(#monsterSkin)" stroke="#2d1e1a" strokeWidth="2" />
                            <path d="M 30 5 C 10 25, 10 55, 30 65 C 50 55, 50 25, 30 5" fill="url(#monsterSkin)" stroke="#2d1e1a" strokeWidth="2" />
                            <path d="M 60 0 C 40 20, 40 50, 60 60 C 80 50, 80 20, 60 0" fill="url(#monsterSkin)" stroke="#2d1e1a" strokeWidth="2" />
                        </g>
                    </g>

                    {/* Body Shape scaled/translated for 450 width */}
                    <path 
                        d="M 125 0 
                           Q 75 100, 145 200 
                           Q 225 240, 305 200 
                           Q 375 100, 325 0 
                           Z" 
                        fill="url(#monsterSkin)"
                        stroke="#2d1e1a"
                        strokeWidth="3"
                    />
                    <path 
                        d="M 125 0 
                           Q 75 100, 145 200 
                           Q 225 240, 305 200 
                           Q 375 100, 325 0 
                           Z" 
                        fill="url(#soilTexture)"
                    />

                    {/* Sprout centered at 225 */}
                    <g transform="translate(225, 20) rotate(-10)">
                        <path d="M 0 0 Q -10 -30, -30 -40 Q -10 -40, 0 -20" fill="#81c784" stroke="#33691e" />
                        <path d="M 0 0 Q 10 -30, 30 -40 Q 10 -40, 0 -20" fill="#aed581" stroke="#33691e" />
                    </g>

                    {/* Eyes */}
                    <circle cx="195" cy="55" r="25" fill="white" stroke="#2d1e1a" strokeWidth="2" />
                    <circle cx="255" cy="55" r="25" fill="white" stroke="#2d1e1a" strokeWidth="2" />
                    
                    {/* Pupils */}
                    <circle ref={leftEyeRef} cx="195" cy="55" r="8" fill="black" />
                    <circle ref={rightEyeRef} cx="255" cy="55" r="8" fill="black" />

                    <path 
                        d={mood === 'ANGRY' ? mouthPaths.ANGRY : (mood === 'HAPPY' ? mouthPaths.HAPPY : (mood === 'WORRIED' ? mouthPaths.WORRIED : mouthPaths.IDLE))} 
                        stroke="black" 
                        strokeWidth="4" 
                        fill={mood === 'ANGRY' ? '#3e2723' : 'none'}
                        strokeLinecap="round" 
                    />
                    
                    {mood === 'ANGRY' && (
                        <g>
                            <path d="M 195 90 L 205 105 L 215 90" fill="white" />
                            <path d="M 235 90 L 245 105 L 255 90" fill="white" />
                        </g>
                    )}

                    {gameState === GameState.GAME_OVER && (
                         <g transform="translate(305, -20)"> 
                            <path d="M 0 0 L 20 20 L 20 60 L 170 60 L 170 -20 L 20 -20 L 20 0 Z" fill="white" stroke="black" strokeWidth="2" />
                            <text x="30" y="30" fontFamily="Fredoka" fontWeight="bold" fontSize="22" fill="#d32f2f">GAME OVER!</text>
                         </g>
                    )}
                </g>
            </svg>
        </div>
    );
});

export default CompostMonster;