/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, RefreshCw } from 'lucide-react';

// --- Constants ---
const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const INITIAL_SPEED = 150;

const TRACKS = [
  { id: 1, title: 'Neon Drive (AI Gen)', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, title: 'Cyberpunk City (AI Gen)', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 3, title: 'Synthwave Night (AI Gen)', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
];

export default function App() {
  // --- Game State ---
  const [snake, setSnake] = useState<{ x: number; y: number }[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [food, setFood] = useState({ x: 15, y: 5 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [isGamePaused, setIsGamePaused] = useState(false);
  const [highScore, setHighScore] = useState(0);

  // References to keep track of latest state in event listeners without recreating them
  const directionRef = useRef(direction);
  directionRef.current = direction;
  const nextDirectionRef = useRef(direction);

  // --- Audio State ---
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  // --- Helper Functions ---
  const generateFood = useCallback((currentSnake: { x: number; y: number }[]) => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // Make sure food doesn't spawn on the snake
      const isOnSnake = currentSnake.some(
        (segment) => segment.x === newFood!.x && segment.y === newFood!.y
      );
      if (!isOnSnake) break;
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    nextDirectionRef.current = INITIAL_DIRECTION;
    setFood(generateFood(INITIAL_SNAKE));
    setGameOver(false);
    setScore(0);
    setIsGamePaused(false);
  };

  // --- Audio Controls ---
  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch((e) => console.log('Audio play error:', e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrackIndex]);

  const togglePlay = () => setIsPlaying(!isPlaying);

  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };

  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  const currentTrack = TRACKS[currentTrackIndex];

  // --- Game Loop ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent default scrolling for arrow keys and space
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === ' ' && !gameOver) {
        setIsGamePaused((prev) => !prev);
        return;
      }

      const { x: dx, y: dy } = directionRef.current;
      
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (dy === 0) nextDirectionRef.current = { x: 0, y: -1 };
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (dy === 0) nextDirectionRef.current = { x: 0, y: 1 };
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (dx === 0) nextDirectionRef.current = { x: -1, y: 0 };
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (dx === 0) nextDirectionRef.current = { x: 1, y: 0 };
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver]);

  useEffect(() => {
    if (gameOver || isGamePaused) return;

    const moveSnake = () => {
      setSnake((prevSnake) => {
        const head = prevSnake[0];
        const newDirection = nextDirectionRef.current;
        setDirection(newDirection);

        const newHead = { x: head.x + newDirection.x, y: head.y + newDirection.y };

        // Check Wall Collision
        if (
          newHead.x < 0 ||
          newHead.x >= GRID_SIZE ||
          newHead.y < 0 ||
          newHead.y >= GRID_SIZE
        ) {
          setGameOver(true);
          setHighScore((prev) => Math.max(prev, score));
          return prevSnake;
        }

        // Check Self Collision
        if (prevSnake.some((segment) => segment.x === newHead.x && segment.y === newHead.y)) {
          setGameOver(true);
          setHighScore((prev) => Math.max(prev, score));
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Check Food Collision
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore((s) => s + 10);
          setFood(generateFood(newSnake));
        } else {
          newSnake.pop(); // Remove tail if no food eaten
        }

        return newSnake;
      });
    };

    const speed = Math.max(50, INITIAL_SPEED - Math.floor(score / 50) * 10); // Speed up as score increases
    const interval = setInterval(moveSnake, speed);
    return () => clearInterval(interval);
  }, [direction, food, gameOver, isGamePaused, score, generateFood]);


  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center py-8 px-4 font-mono text-cyan-400 selection:bg-cyan-500/30">
      
      {/* Background ambient glow effect */}
      <div className="fixed inset-0 pointer-events-none opacity-20 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-cyan-900 via-slate-950 to-slate-950 z-0"></div>

      {/* Header */}
      <header className="z-10 mb-8 text-center">
        <h1 className="text-4xl md:text-5xl font-bold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-fuchsia-500 drop-shadow-[0_0_10px_rgba(34,211,238,0.6)] uppercase mb-2">
          Neon Vibes
        </h1>
        <p className="text-sm text-cyan-600 uppercase tracking-widest">Snake & Synth</p>
      </header>

      {/* Main Content Area */}
      <main className="z-10 flex flex-col lg:flex-row gap-8 items-start w-full max-w-5xl mx-auto">
        
        {/* Game Container */}
        <div className="flex-1 w-full bg-slate-900/80 p-6 rounded-2xl border border-cyan-500/20 shadow-[0_0_30px_rgba(34,211,238,0.1)] backdrop-blur-md relative overflow-hidden flex flex-col items-center">
          
          {/* Decorative Corner Elements */}
          <div className="absolute top-0 left-0 w-16 h-16 border-t-2 border-l-2 border-cyan-500/50 rounded-tl-2xl"></div>
          <div className="absolute top-0 right-0 w-16 h-16 border-t-2 border-r-2 border-fuchsia-500/50 rounded-tr-2xl"></div>
          <div className="absolute bottom-0 left-0 w-16 h-16 border-b-2 border-l-2 border-fuchsia-500/50 rounded-bl-2xl"></div>
          <div className="absolute bottom-0 right-0 w-16 h-16 border-b-2 border-r-2 border-cyan-500/50 rounded-br-2xl"></div>

          {/* Score Board */}
          <div className="flex justify-between w-full max-w-md mb-6">
            <div className="flex flex-col">
              <span className="text-xs text-slate-400 uppercase tracking-wider">Score</span>
              <span className="text-2xl font-bold text-cyan-400 drop-shadow-[0_0_5px_rgba(34,211,238,0.8)]">
                {score.toString().padStart(4, '0')}
              </span>
            </div>
            <div className="flex flex-col text-right">
              <span className="text-xs text-slate-400 uppercase tracking-wider">High Score</span>
              <span className="text-2xl font-bold text-fuchsia-400 drop-shadow-[0_0_5px_rgba(232,121,249,0.8)]">
                {highScore.toString().padStart(4, '0')}
              </span>
            </div>
          </div>

          {/* Game Canvas / Grid */}
          <div className="relative group">
            <div 
              className="bg-black/50 border border-slate-800 rounded shadow-[inset_0_0_20px_rgba(0,0,0,0.8)]"
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
                gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)`,
                width: 'min(100vw - 4rem, 400px)',
                height: 'min(100vw - 4rem, 400px)',
              }}
            >
              {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
                const x = i % GRID_SIZE;
                const y = Math.floor(i / GRID_SIZE);
                
                const isSnake = snake.some((s) => s.x === x && s.y === y);
                const isFood = food.x === x && food.y === y;
                const isHead = snake[0].x === x && snake[0].y === y;

                return (
                  <div
                    key={i}
                    className={`
                      ${isHead ? 'bg-cyan-300 shadow-[0_0_10px_rgba(103,232,249,0.9)] z-10 rounded-sm' : ''}
                      ${isSnake && !isHead ? 'bg-cyan-500 shadow-[0_0_5px_rgba(6,182,212,0.6)] rounded-sm' : ''}
                      ${isFood ? 'bg-fuchsia-500 shadow-[0_0_15px_rgba(217,70,239,0.9)] rounded-full border border-fuchsia-300 transform scale-75 animate-pulse' : ''}
                    `}
                  />
                );
              })}
            </div>

            {/* Overlays */}
            {gameOver && (
              <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center rounded backdrop-blur-sm">
                <div className="text-3xl font-bold text-red-500 mb-4 drop-shadow-[0_0_10px_rgba(239,68,68,0.8)] uppercase">
                  Game Over
                </div>
                <button
                  onClick={resetGame}
                  className="flex items-center gap-2 px-6 py-2 bg-transparent border border-cyan-500 text-cyan-400 rounded hover:bg-cyan-500/20 transition-all font-semibold uppercase tracking-wider shadow-[0_0_15px_rgba(34,211,238,0.2)] hover:shadow-[0_0_20px_rgba(34,211,238,0.5)]"
                >
                  <RefreshCw size={18} />
                  Play Again
                </button>
              </div>
            )}
            
            {isGamePaused && !gameOver && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center rounded backdrop-blur-sm">
                <div className="text-3xl font-bold text-cyan-400 drop-shadow-[0_0_10px_rgba(34,211,238,0.8)] uppercase tracking-widest animate-pulse">
                  Paused
                </div>
              </div>
            )}
          </div>
          
          <p className="mt-6 text-xs text-slate-500 uppercase tracking-widest">
            Use WASD or Arrows to move. Space to pause.
          </p>

        </div>

        {/* Music Player Container */}
        <div className="w-full lg:w-96 flex-shrink-0 bg-slate-900/80 p-6 rounded-2xl border border-fuchsia-500/20 shadow-[0_0_30px_rgba(232,121,249,0.1)] backdrop-blur-md relative overflow-hidden flex flex-col">
           {/* Decorative elements */}
           <div className="absolute top-0 right-0 w-32 h-32 bg-fuchsia-500/10 blur-[50px] rounded-full pointer-events-none"></div>

          <h2 className="text-sm text-fuchsia-400 uppercase tracking-widest mb-6 font-semibold flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-fuchsia-500 animate-pulse shadow-[0_0_5px_#d946ef]"></span>
            Now Playing
          </h2>

          <div className="flex-1 flex flex-col justify-center items-center py-8">
            {/* Album Art Placeholder */}
            <div className={`w-32 h-32 rounded-full border-4 border-slate-800 shadow-[0_0_20px_rgba(232,121,249,0.3)] mb-6 flex items-center justify-center overflow-hidden relative ${isPlaying ? 'animate-[spin_8s_linear_infinite]' : ''}`}>
              <div className="absolute inset-2 rounded-full border border-slate-700"></div>
              <div className="absolute inset-4 rounded-full border border-slate-600"></div>
              <div className="w-8 h-8 bg-slate-950 rounded-full border border-slate-700 z-10 shadow-[inset_0_0_10px_rgba(0,0,0,0.8)]"></div>
              <div className="absolute inset-0 bg-gradient-to-tr from-fuchsia-600/20 to-cyan-500/20 mix-blend-overlay"></div>
              {/* Spinning visualizer effect lines */}
              {Array.from({length: 8}).map((_, i) => (
                <div key={i} className="absolute w-full h-[1px] bg-slate-700/50" style={{ transform: `rotate(${i * 22.5}deg)` }}></div>
              ))}
            </div>

            <div className="text-center w-full px-4 mb-8">
              <h3 className="text-lg font-bold text-white truncate drop-shadow-[0_0_5px_rgba(255,255,255,0.5)]">
                {currentTrack.title}
              </h3>
              <p className="text-xs text-fuchsia-400/70 mt-1 uppercase tracking-wider">
                Synthesized Audio
              </p>
            </div>

            {/* Controls */}
            <div className="flex items-center gap-6">
              <button 
                onClick={prevTrack}
                className="text-slate-400 hover:text-fuchsia-400 transition-colors"
                aria-label="Previous Track"
              >
                <SkipBack className="w-6 h-6" />
              </button>
              
              <button 
                onClick={togglePlay}
                className="w-14 h-14 flex items-center justify-center rounded-full bg-slate-800 border border-fuchsia-500/50 text-fuchsia-400 hover:bg-fuchsia-500/20 hover:shadow-[0_0_15px_rgba(217,70,239,0.4)] transition-all"
                aria-label={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-1" />}
              </button>
              
              <button 
                onClick={nextTrack}
                className="text-slate-400 hover:text-fuchsia-400 transition-colors"
                aria-label="Next Track"
              >
                <SkipForward className="w-6 h-6" />
              </button>
            </div>
            
            {/* Volume toggle */}
            <div className="mt-8 flex items-center gap-3">
               <button 
                onClick={() => setIsMuted(!isMuted)}
                className="text-slate-500 hover:text-cyan-400 transition-colors"
               >
                 {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
               </button>
               {/* Decorative volume bar */}
               <div className="w-24 h-1 bg-slate-800 rounded-full overflow-hidden">
                 <div className={`h-full bg-cyan-500 ${isMuted ? 'w-0' : 'w-2/3'} shadow-[0_0_5px_#06b6d4] transition-all`}></div>
               </div>
            </div>
          </div>
          
          <audio
            ref={audioRef}
            src={currentTrack.url}
            muted={isMuted}
            onEnded={nextTrack}
            className="hidden"
          />
        </div>

      </main>
      
    </div>
  );
}
