import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, FastForward, RotateCcw } from 'lucide-react';

const TRACKS = [
  {
    title: "Neon Synthesis - AI Gen Alpha",
    url: "https://actions.google.com/sounds/v1/science_fiction/sweeping_sci_fi_pad.ogg",
  },
  {
    title: "Cybernetic Pulse - AI Gen Beta",
    url: "https://actions.google.com/sounds/v1/science_fiction/sci_fi_hover_craft.ogg",
  },
  {
    title: "Digital Horizon - AI Gen Gamma",
    url: "https://actions.google.com/sounds/v1/science_fiction/alien_spaceship_interior.ogg",
  }
];

const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const INITIAL_SPEED = 150;

function App() {
  // Game State
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [food, setFood] = useState({ x: 5, y: 5 });
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [isGamePlaying, setIsGamePlaying] = useState(false);
  
  // Audio State
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Audio Controls
  const toggleAudio = () => {
    if (!audioRef.current) return;
    if (isPlayingAudio) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(console.error);
    }
    setIsPlayingAudio(!isPlayingAudio);
  };

  const skipTrack = (forward: boolean) => {
    let nextIndex = forward ? currentTrackIndex + 1 : currentTrackIndex - 1;
    if (nextIndex >= TRACKS.length) nextIndex = 0;
    if (nextIndex < 0) nextIndex = TRACKS.length - 1;
    setCurrentTrackIndex(nextIndex);
  };

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.src = TRACKS[currentTrackIndex].url;
      if (isPlayingAudio) {
        audioRef.current.play().catch(console.error);
      }
    }
  }, [currentTrackIndex, isPlayingAudio]);

  // Game Logic
  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setScore(0);
    setGameOver(false);
    setIsGamePlaying(true);
    generateFood();
  };

  const generateFood = useCallback((currentSnake = snake) => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
      // eslint-disable-next-line no-loop-func
      if (!currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
        break;
      }
    }
    setFood(newFood);
  }, [snake]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isGamePlaying || gameOver) {
         if (e.code === 'Space' && gameOver) {
            e.preventDefault();
            resetGame();
         }
         return;
      }
      
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (direction.y !== 1) setDirection({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (direction.y !== -1) setDirection({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (direction.x !== 1) setDirection({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (direction.x !== -1) setDirection({ x: 1, y: 0 });
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction, isGamePlaying, gameOver]);

  useEffect(() => {
    if (!isGamePlaying || gameOver) return;

    const moveSnake = () => {
      setSnake(prev => {
        const head = prev[0];
        const newHead = { x: head.x + direction.x, y: head.y + direction.y };

        // Check Wall Collision
        if (
          newHead.x < 0 || newHead.x >= GRID_SIZE || 
          newHead.y < 0 || newHead.y >= GRID_SIZE
        ) {
          handleGameOver();
          return prev;
        }

        // Check Self Collision
        if (prev.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          handleGameOver();
          return prev;
        }

        const newSnake = [newHead, ...prev];

        // Check Food Collision
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => s + 10);
          generateFood(newSnake);
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
    };

    const intervalId = setInterval(moveSnake, Math.max(50, INITIAL_SPEED - score));
    return () => clearInterval(intervalId);
  }, [direction, isGamePlaying, gameOver, food, score, generateFood]);

  const handleGameOver = () => {
    setGameOver(true);
    setIsGamePlaying(false);
    if (score > highScore) setHighScore(score);
  };

  // Rendering Game on Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear Canvas
    ctx.fillStyle = '#0a0a0a'; // Dark background
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Grid (optional subtle grid)
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID_SIZE; i++) {
        const pos = i * (canvas.width / GRID_SIZE);
        ctx.beginPath();
        ctx.moveTo(pos, 0);
        ctx.lineTo(pos, canvas.height);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, pos);
        ctx.lineTo(canvas.width, pos);
        ctx.stroke();
    }

    const cellSize = canvas.width / GRID_SIZE;

    // Draw Food
    ctx.fillStyle = '#ff00ff'; // Neon Magenta food
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#ff00ff';
    ctx.fillRect(food.x * cellSize + 2, food.y * cellSize + 2, cellSize - 4, cellSize - 4);
    ctx.shadowBlur = 0; // reset

    // Draw Snake
    snake.forEach((segment, index) => {
      ctx.fillStyle = index === 0 ? '#00ffff' : '#00aaff'; // Neon Cyan
      ctx.shadowBlur = index === 0 ? 10 : 0;
      ctx.shadowColor = index === 0 ? '#00ffff' : 'transparent';
      ctx.fillRect(segment.x * cellSize + 1, segment.y * cellSize + 1, cellSize - 2, cellSize - 2);
    });
    ctx.shadowBlur = 0;

  }, [snake, food]);

  return (
    <div className="min-h-screen bg-black text-cyan-50 font-mono flex flex-col items-center justify-center p-4 selection:bg-cyan-900 overflow-hidden relative">
      {/* Background Decorators */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-20">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-600 rounded-full mix-blend-screen filter blur-[100px] animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-fuchsia-600 rounded-full mix-blend-screen filter blur-[100px] animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      <header className="mb-8 text-center z-10 relative">
        <h1 className="text-4xl md:text-5xl font-black italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-fuchsia-500 [text-shadow:0_0_20px_rgba(34,211,238,0.4)]">
          NEON SNAKE / AI RADIO
        </h1>
        <p className="text-cyan-400/60 mt-2 text-sm tracking-widest uppercase">Cybernetic Entertainment System</p>
      </header>

      <div className="flex flex-col xl:flex-row gap-8 w-full max-w-6xl z-10 items-center xl:items-start justify-center">
        
        {/* Game Container */}
        <div className="relative group">
          {/* Neon Border Effect */}
          <div className="absolute -inset-1 bg-gradient-to-r from-cyan-500 to-fuchsia-500 rounded-2xl blur opacity-30 group-hover:opacity-60 transition duration-1000 group-hover:duration-200"></div>
          
          <div className="relative bg-gray-950 rounded-2xl p-6 border border-gray-800 shadow-2xl flex flex-col items-center">
            
            {/* Score Display */}
            <div className="w-full flex justify-between mb-4 px-2">
               <div className="flex flex-col">
                 <span className="text-xs text-gray-500 uppercase tracking-widest">Score</span>
                 <span className="text-2xl font-bold text-cyan-400 [text-shadow:0_0_10px_rgba(34,211,238,0.5)]">{score}</span>
               </div>
               <div className="flex flex-col items-end">
                 <span className="text-xs text-gray-500 uppercase tracking-widest">High Score</span>
                 <span className="text-2xl font-bold text-fuchsia-400 [text-shadow:0_0_10px_rgba(232,121,249,0.5)]">{highScore}</span>
               </div>
            </div>

            <div className="relative border-4 border-gray-900 rounded-lg overflow-hidden bg-black shadow-inner">
               <canvas 
                 ref={canvasRef}
                 width={400}
                 height={400}
                 className="block max-w-full h-auto drop-shadow-md"
               />
               
               {/* Overlay (Start/Game Over) */}
               {(!isGamePlaying || gameOver) && (
                  <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center backdrop-blur-sm z-10 transition-all duration-300">
                     {gameOver ? (
                       <>
                         <h2 className="text-4xl font-black text-fuchsia-500 mb-2 [text-shadow:0_0_15px_rgba(232,121,249,0.8)] animate-bounce">SYSTEM FAILURE</h2>
                         <p className="text-cyan-100 mb-6 font-mono">Final Score: {score}</p>
                         <button 
                            onClick={resetGame}
                            className="group flex items-center gap-2 bg-transparent border-2 border-cyan-500 text-cyan-400 px-6 py-3 py-2 rounded-full font-bold uppercase tracking-widest hover:bg-cyan-500 hover:text-black hover:shadow-[0_0_20px_rgba(34,211,238,0.6)] transition-all duration-300"
                         >
                            <RotateCcw size={18} className="group-hover:-rotate-180 transition-transform duration-500" />
                            Reboot System
                         </button>
                       </>
                     ) : (
                       <button 
                          onClick={resetGame}
                          className="group flex items-center gap-2 bg-transparent border-2 border-fuchsia-500 text-fuchsia-400 px-6 py-3 rounded-full font-bold uppercase tracking-widest hover:bg-fuchsia-500 hover:text-black hover:shadow-[0_0_20px_rgba(232,121,249,0.6)] transition-all duration-300"
                       >
                          <Play size={18} className="fill-current" />
                          Initialize Run
                       </button>
                     )}
                  </div>
               )}
            </div>
            
            <div className="mt-4 text-xs text-gray-600 text-center uppercase tracking-widest">
              Use <kbd className="bg-gray-800 text-cyan-400 px-2 py-1 rounded mx-1 font-sans border border-gray-700">W</kbd><kbd className="bg-gray-800 text-cyan-400 px-2 py-1 rounded mx-1 font-sans border border-gray-700">A</kbd><kbd className="bg-gray-800 text-cyan-400 px-2 py-1 rounded mx-1 font-sans border border-gray-700">S</kbd><kbd className="bg-gray-800 text-cyan-400 px-2 py-1 rounded mx-1 font-sans border border-gray-700">D</kbd> or <kbd className="bg-gray-800 text-cyan-400 px-2 py-1 rounded mx-1 font-sans border border-gray-700">Arrows</kbd> to move
            </div>
          </div>
        </div>

        {/* Music Player */}
        <div className="w-full xl:w-96 flex flex-col gap-6">
          <div className="relative group">
             {/* Neon Border Effect */}
             <div className="absolute -inset-1 bg-gradient-to-r from-fuchsia-500 to-cyan-500 rounded-2xl blur opacity-20 group-hover:opacity-40 transition duration-1000"></div>
             
             <div className="relative bg-gray-950/80 backdrop-blur-xl rounded-2xl p-6 border border-gray-800 shadow-2xl">
                <div className="flex items-center justify-between mb-6">
                   <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gray-900 border border-fuchsia-500/50 flex items-center justify-center relative overflow-hidden">
                         <Volume2 size={18} className="text-fuchsia-400 z-10" />
                         {isPlayingAudio && (
                           <div className="absolute inset-0 bg-fuchsia-500/20 animate-pulse"></div>
                         )}
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-gray-300 tracking-wider">AI RADIO_</h3>
                        <p className="text-xs text-fuchsia-400/70 tracking-widest">v1.0.4</p>
                      </div>
                   </div>
                   
                   {/* Visualizer bars */}
                   <div className="flex gap-1 h-6 items-end">
                      {[1, 2, 3, 4, 5].map((bar) => (
                        <div 
                          key={bar} 
                          className={`w-1.5 bg-fuchsia-500 rounded-t ${isPlayingAudio ? 'animate-[bounce_1s_infinite]' : 'h-1'}`}
                          style={{ animationDelay: `${bar * 0.15}s`, height: isPlayingAudio ? `${Math.random() * 100}%` : '4px' }}
                        ></div>
                      ))}
                   </div>
                </div>

                <div className="p-4 bg-black/60 rounded-xl border border-gray-800/50 mb-6 relative overflow-hidden">
                   {/* Scanline effect */}
                   <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPjxyZWN0IHdpZHRoPSI0IiBoZWlnaHQ9IjEiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4wNSkiLz48L3N2Zz4=')] opacity-50 z-10 pointer-events-none"></div>
                   
                   <p className="text-[10px] text-cyan-500/70 uppercase tracking-[0.2em] mb-1 font-bold">Now Playing</p>
                   <p className="text-sm text-cyan-300 truncate [text-shadow:0_0_8px_rgba(34,211,238,0.4)]">
                     {TRACKS[currentTrackIndex].title}
                   </p>
                </div>

                <div className="flex justify-center items-center gap-6">
                   <button 
                     onClick={() => skipTrack(false)}
                     className="text-gray-400 hover:text-cyan-400 transition-colors p-2"
                     aria-label="Previous track"
                   >
                     <SkipBack size={24} />
                   </button>
                   
                   <button 
                     onClick={toggleAudio}
                     className="w-14 h-14 rounded-full bg-gray-900 border-2 border-cyan-500 flex items-center justify-center text-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.2)] hover:shadow-[0_0_25px_rgba(34,211,238,0.5)] hover:bg-cyan-950 transition-all duration-300 cursor-pointer"
                     aria-label={isPlayingAudio ? "Pause music" : "Play music"}
                   >
                     {isPlayingAudio ? (
                        <Pause size={24} className="fill-current" />
                     ) : (
                        <Play size={24} className="fill-current ml-1" />
                     )}
                   </button>
                   
                   <button 
                     onClick={() => skipTrack(true)}
                     className="text-gray-400 hover:text-cyan-400 transition-colors p-2"
                     aria-label="Next track"
                   >
                     <SkipForward size={24} />
                   </button>
                </div>
             </div>
          </div>
          
          <div className="bg-gray-950/50 backdrop-blur-md rounded-2xl p-6 border border-gray-800/50">
             <h4 className="text-xs uppercase tracking-widest text-gray-500 mb-4 border-b border-gray-800 pb-2">Tracklist / Queue</h4>
             <ul className="space-y-3">
               {TRACKS.map((track, i) => (
                 <li 
                   key={i} 
                   className={`flex items-center gap-3 text-sm cursor-pointer p-2 rounded-lg transition-colors ${i === currentTrackIndex ? 'bg-cyan-950/30 border border-cyan-900/50' : 'hover:bg-gray-900'}`}
                   onClick={() => setCurrentTrackIndex(i)}
                 >
                   <span className={`w-4 text-xs font-bold ${i === currentTrackIndex ? 'text-cyan-400 animate-pulse' : 'text-gray-600'}`}>
                     {i + 1}.
                   </span>
                   <span className={`truncate ${i === currentTrackIndex ? 'text-cyan-200' : 'text-gray-400'}`}>
                     {track.title}
                   </span>
                 </li>
               ))}
             </ul>
          </div>
        </div>
      </div>
      
      {/* Hidden Audio Element */}
      <audio 
         ref={audioRef}
         src={TRACKS[currentTrackIndex].url}
         onEnded={() => skipTrack(true)}
         loop={false}
      />
    </div>
  );
}

export default App;

