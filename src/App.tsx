/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Terminal, 
  Code2, 
  Database, 
  Cpu, 
  Globe, 
  Gamepad2, 
  Sun, 
  Moon, 
  Trophy,
  Github,
  Linkedin,
  Mail,
  ExternalLink,
  ChevronRight,
  User,
  Briefcase,
  GraduationCap
} from 'lucide-react';

// --- Constants & Types ---

type Achievement = {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  x: number;
  y: number;
};

const ACHIEVEMENTS: Achievement[] = [
  { id: 'spring', title: 'Java Spring Boot', description: 'The foundation of my backend career. 3+ years building scalable systems.', icon: <Cpu />, color: '#ef4444', x: 50, y: 10 },
  { id: 'angular', title: 'Angular', description: 'Primary frontend framework for enterprise banking and health-tech apps.', icon: <Code2 />, color: '#6366f1', x: 50, y: 35 },
  { id: 'mysql', title: 'MySQL', description: 'Core relational database expertise used in microfinance systems.', icon: <Database />, color: '#fbbf24', x: 25, y: 55 },
  { id: 'postgres', title: 'PostgreSQL', description: 'Advanced relational data management for high-availability apps.', icon: <Database />, color: '#336791', x: 25, y: 80 },
  { id: 'go', title: 'Go', description: 'Building high-performance, concurrent microservices.', icon: <Terminal />, color: '#00add8', x: 50, y: 60 },
  { id: 'react', title: 'ReactJS', description: 'Modern frontend development with Next.js for web solutions.', icon: <Globe />, color: '#61dafb', x: 75, y: 55 },
  { id: 'cypress', title: 'Cypress', description: 'Ensuring UI reliability through automated E2E testing.', icon: <Cpu />, color: '#10b981', x: 75, y: 80 },
];

const SKILL_CONNECTIONS = [
  { from: 'spring', to: 'mysql' },
  { from: 'mysql', to: 'postgres' },
  { from: 'spring', to: 'go' },
  { from: 'angular', to: 'react' },
  { from: 'react', to: 'cypress' },
  { from: 'spring', to: 'angular' },
];

const GAME_WIDTH = 7000; // Total horizontal distance
const VIEWPORT_WIDTH = 800; // Width of the visible game area
const PLAYER_W = 64;
const PLAYER_H = 80;
const OBSTACLE_SIZE = 80;
const GROUND_Y = 300;
const OBSTACLE_SPACING = 800;
const OBSTACLE_START_X = 800;
const GRAVITY = 0.8;
const JUMP_FORCE = -15;
const MOVE_SPEED = 8;

// --- Main Component ---

export default function App() {
  const [gameState, setGameState] = useState<'intro' | 'playing' | 'end'>('intro');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [unlocked, setUnlocked] = useState<Set<string>>(new Set());
  const [obstacleHealth, setObstacleHealth] = useState<Record<string, number>>({});
  const [isAttacking, setIsAttacking] = useState(false);
  const [hits, setHits] = useState<{ id: number, x: number, y: number, label: string }[]>([]);
  const [screenShake, setScreenShake] = useState(false);
  const [playerPosition, setPlayerPosition] = useState({ x: 100, y: 300 });
  const [velocity, setVelocity] = useState({ x: 0, y: 0 });
  const [isJumping, setIsJumping] = useState(false);
  const [scrollX, setScrollX] = useState(0);
  const [activeAchievement, setActiveAchievement] = useState<Achievement | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const keysPressed = useRef<Set<string>>(new Set());

  // Handle Attack Key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyE' && !isAttacking && gameState === 'playing') {
        setIsAttacking(true);
        setTimeout(() => setIsAttacking(false), 250);

        // Check for hits
        ACHIEVEMENTS.forEach((ach, index) => {
          if (unlocked.has(ach.id)) return;
          
          const achX = OBSTACLE_START_X + index * OBSTACLE_SPACING;
          const heights = [220, 140, 260, 180, 240, 120, 200];
          const achY = heights[index % heights.length];
          const hitRange = 140;

          const pCenterX = playerPosition.x + PLAYER_W / 2;
          const pCenterY = playerPosition.y + 40 + PLAYER_H / 2;
          const aCenterX = achX + OBSTACLE_SIZE / 2;
          const aCenterY = achY + OBSTACLE_SIZE / 2;

          const dist = Math.sqrt(
            Math.pow(pCenterX - aCenterX, 2) + 
            Math.pow(pCenterY - aCenterY, 2)
          );

          if (dist < hitRange) {
            setScreenShake(true);
            setTimeout(() => setScreenShake(false), 80);

            const labels = ["DEBUGGED!", "PATCHED!", "COMMIT!!", "COMPILED!", "1010101"];
            const newHit = {
              id: Date.now(),
              x: achX,
              y: achY,
              label: labels[Math.floor(Math.random() * labels.length)]
            };
            setHits(prev => [...prev, newHit]);
            setTimeout(() => setHits(prev => prev.filter(h => h.id !== newHit.id)), 800);

            setObstacleHealth(prev => {
              const currentH = prev[ach.id] ?? 3;
              const nextH = currentH - 1;
              
              if (nextH <= 0) {
                setUnlocked(u => new Set(u).add(ach.id));
                setActiveAchievement(ach);
              }
              
              return { ...prev, [ach.id]: nextH };
            });
          }
        });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, isAttacking, playerPosition, unlocked]);

  // Handle Theme
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // Controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => keysPressed.current.add(e.code);
    const handleKeyUp = (e: KeyboardEvent) => keysPressed.current.delete(e.code);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Game Loop
  useEffect(() => {
    if (gameState !== 'playing') return;

    let rafId: number;
    const update = () => {
      setPlayerPosition(prev => {
        let newVx = 0;
        if (keysPressed.current.has('ArrowRight') || keysPressed.current.has('KeyD')) newVx = MOVE_SPEED;
        if (keysPressed.current.has('ArrowLeft') || keysPressed.current.has('KeyA')) newVx = -MOVE_SPEED;

        let newVy = velocity.y + GRAVITY;
        let newY = prev.y + newVy;
        let jumping = isJumping;

        // Ground collision
        if (newY > GROUND_Y) {
          newY = GROUND_Y;
          newVy = 0;
          jumping = false;
        }

        // Jump logic
        if ((keysPressed.current.has('Space') || keysPressed.current.has('ArrowUp') || keysPressed.current.has('KeyW')) && !jumping) {
          newVy = JUMP_FORCE;
          jumping = true;
        }

        let newX = prev.x + newVx;
        if (newX < 0) newX = 0;

        // Collision detection with obstacles
        ACHIEVEMENTS.forEach((ach, index) => {
          if (unlocked.has(ach.id)) return;
          
          const achX = OBSTACLE_START_X + index * OBSTACLE_SPACING;
          const heights = [220, 140, 260, 180, 240, 120, 200];
          const achY = heights[index % heights.length];
          const achW = OBSTACLE_SIZE;
          const achH = OBSTACLE_SIZE;
          
          const pVisualY = newY + 40;
          const pPrevVisualY = prev.y + 40;

          // Check horizontal overlap
          const hOverlap = (newX + PLAYER_W > achX) && (newX < achX + achW);
          // Check vertical overlap
          const vOverlap = (pVisualY < achY + achH) && (pVisualY + PLAYER_H > achY);

          if (hOverlap && vOverlap) {
            // Horizontal Resolution
            const prevHOverlap = (prev.x + PLAYER_W > achX) && (prev.x < achX + achW);
            if (!prevHOverlap) {
              if (newVx > 0) newX = achX - PLAYER_W;
              else if (newVx < 0) newX = achX + achW;
            } else {
              // Vertical Resolution (Landing on or hitting head)
              if (newVy > 0 && pPrevVisualY + PLAYER_H <= achY) {
                newY = achY - 40 - PLAYER_H;
                newVy = 0;
                jumping = false;
              } else if (newVy < 0 && pPrevVisualY >= achY + achH) {
                newY = achY + achH - 40;
                newVy = 0;
              }
            }
          }
        });

        if (newX > GAME_WIDTH - PLAYER_W) {
          newX = GAME_WIDTH - PLAYER_W;
          setGameState('end');
        }

        setVelocity({ x: newVx, y: newVy });
        setIsJumping(jumping);

        // Achievement collection (Distance based for better feel)
        ACHIEVEMENTS.forEach((ach, index) => {
          if (unlocked.has(ach.id)) return;
          const achX = OBSTACLE_START_X + index * OBSTACLE_SPACING;
          const heights = [220, 140, 260, 180, 240, 120, 200];
          const achY = heights[index % heights.length];
          
          const dist = Math.sqrt(Math.pow(newX + PLAYER_W/2 - (achX + OBSTACLE_SIZE/2), 2) + Math.pow(newY + 80 - (achY + OBSTACLE_SIZE/2), 2));
          if (dist < 60) {
             // Optional: Auto-unlock if extremely close, though combat is the primary way now
          }
        });

        // Scroll logic: keep player roughly in middle
        const targetScroll = Math.max(0, newX - VIEWPORT_WIDTH / 2);
        setScrollX(prevScroll => prevScroll + (targetScroll - prevScroll) * 0.1);

        return { x: newX, y: newY };
      });

      rafId = requestAnimationFrame(update);
    };

    rafId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(rafId);
  }, [gameState, velocity.y, isJumping, unlocked]);

  const toggleTheme = () => setTheme(prev => prev === 'dark' ? 'light' : 'dark');

  return (
    <div className={`min-h-screen font-mono transition-colors duration-500 overflow-hidden relative ${theme === 'dark' ? 'bg-bg-dark text-[#e0e0e0]' : 'bg-bg-light text-slate-900'}`}>
      {/* Texture Overlays */}
      <div className="pixel-grid absolute inset-0 opacity-10 pointer-events-none" />
      <div className="scanline fixed inset-0 z-50 opacity-10 pointer-events-none" />
      
      {/* HUD Header */}
      <header className="relative z-40 w-full p-8 flex justify-between items-start">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <h1 className={`text-4xl font-black tracking-tighter uppercase transition-colors ${theme === 'dark' ? 'text-retro-primary shadow-glow-indigo' : 'text-slate-900'}`}>
              Dev_Quest v2.4
            </h1>
          </div>
          <div className="flex gap-4 items-center">
            <div className={`px-3 py-1 border rounded text-[10px] font-bold uppercase ${theme === 'dark' ? 'bg-retro-primary/10 border-retro-primary/50 text-retro-primary' : 'bg-slate-200 border-slate-400'}`}>
              PLAYER: HASIBUL_HASAN
            </div>
            <div className={`px-3 py-1 border rounded text-[10px] font-bold uppercase ${theme === 'dark' ? 'bg-emerald-900/40 border-retro-success/50 text-retro-success' : 'bg-slate-200 border-slate-400'}`}>
              STAMINA: 100%
            </div>
          </div>
        </div>
        
        <div className="text-right space-y-1">
          <div className="text-[10px] opacity-50 uppercase tracking-widest font-bold">Experience Unlocked</div>
          <div className="text-5xl font-black leading-none tracking-tighter">
            {(unlocked.size * 1000).toString().padStart(7, '0')}
          </div>
          <div className={`text-[10px] font-bold uppercase transition-colors ${theme === 'dark' ? 'text-retro-primary' : 'text-slate-600'}`}>
            SKILLS ACQUIRED: {unlocked.size} / {ACHIEVEMENTS.length}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="relative h-[calc(100vh-200px)] flex flex-col justify-end">
        
        <AnimatePresence mode="wait">
          {gameState === 'intro' && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="z-30 absolute inset-0 flex items-center justify-center p-6"
            >
              <div className={`max-w-2xl text-center p-12 border-l-8 border-retro-primary pixel-border-heavy bg-black/60 backdrop-blur-md`}>
                <p className="text-retro-primary text-xs mb-2 tracking-[0.2em] font-bold underline">[ MISSION BRIEF ]</p>
                <h2 className="text-4xl font-black mb-6 tracking-tighter text-white">HASIBUL HASAN - PORTFOLIO</h2>
                <p className="text-sm mb-8 leading-relaxed text-gray-300 font-sans italic opacity-80">
                  Explore my career by navigating the timeline. Each block represents a technical achievement or skill. Break them to unlock my full profile and documentation.
                </p>
                <div className="flex flex-col items-center gap-6">
                  <button 
                    onClick={() => setGameState('playing')}
                    className="px-12 py-4 bg-retro-primary text-white font-black text-sm uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-glow-indigo"
                  >
                    DEPLOY TO FIELD
                  </button>
                  <div className="flex gap-6 opacity-60 grayscale hover:grayscale-0 transition-all">
                    <a href="#" className="hover:text-retro-primary transition-colors"><Github size={24} /></a>
                    <a href="#" className="hover:text-retro-primary transition-colors"><Linkedin size={24} /></a>
                    <a href="#" className="hover:text-retro-primary transition-colors"><Mail size={24} /></a>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {gameState === 'playing' && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, x: screenShake ? [0, -5, 5, -5, 5, 0] : 0 }}
              className="relative w-full h-[500px]"
            >
              {/* Game World Container */}
              <div 
                className="absolute inset-0 transition-transform duration-75"
                style={{ transform: `translateX(${-scrollX}px)` }}
              >
                {/* Hit Effects Layer */}
                <div className="absolute inset-0 z-40 pointer-events-none">
                  <AnimatePresence>
                    {hits.map(hit => (
                      <motion.div
                        key={hit.id}
                        initial={{ opacity: 0, y: hit.y, scale: 0.5 }}
                        animate={{ opacity: 1, y: hit.y - 100, scale: 1.2 }}
                        exit={{ opacity: 0 }}
                        className="absolute font-pixel text-retro-primary shadow-glow-indigo text-lg whitespace-nowrap"
                        style={{ left: hit.x }}
                      >
                        {hit.label}
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
                {/* Floating Achievements Panels (Locked/Unlocked markers) */}
                <div className="absolute top-0 left-[200px] flex gap-[600px]">
                  {ACHIEVEMENTS.map((ach, i) => (
                    <div key={ach.id} className="relative">
                      <AnimatePresence>
                        {unlocked.has(ach.id) && (
                          <motion.div 
                            initial={{ x: 20, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            className="bg-retro-primary p-4 border-l-8 border-indigo-300 flex items-center gap-4 shadow-[8px_8px_0px_0px_rgba(99,102,241,0.2)] min-w-[240px]"
                          >
                             <div className="w-10 h-10 bg-white/20 rounded flex items-center justify-center text-white">
                                {ach.id.charAt(0).toUpperCase()}
                             </div>
                             <div>
                               <p className="text-[9px] uppercase font-bold opacity-70 text-white">Achievement Unlocked</p>
                               <p className="text-xs font-bold text-white">{ach.title}</p>
                             </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  ))}
                </div>

                {/* Obstacles (Blocks to smash) */}
                {ACHIEVEMENTS.map((ach, i) => {
                  const heights = [220, 140, 260, 180, 240, 120, 200];
                  const obstacleTop = heights[i % heights.length];
                  return (
                    <div 
                      key={`obj-${ach.id}`}
                      className="absolute"
                      style={{ left: OBSTACLE_START_X + i * OBSTACLE_SPACING, top: obstacleTop }}
                    >
                      {!unlocked.has(ach.id) ? (
                        <div className="flex flex-col items-center gap-2">
                          {/* Health Bar */}
                          {obstacleHealth[ach.id] !== undefined && (
                            <div className="w-16 h-1 bg-gray-800 mb-2 border border-white/20">
                              <div 
                                className="h-full bg-retro-danger transition-all"
                                style={{ width: `${(Math.max(0, obstacleHealth[ach.id]) / 3) * 100}%` }}
                              />
                            </div>
                          )}
                          <motion.div 
                            animate={{ y: [0, -10, 0] }}
                            transition={{ repeat: Infinity, duration: 2, delay: i * 0.2 }}
                            className="w-20 h-20 bg-retro-danger border-4 border-red-300 flex items-center justify-center text-3xl font-black retro-shadow-sm text-white"
                          >
                            ?
                          </motion.div>
                          <p className="text-[10px] uppercase bg-black text-white px-2 py-1 font-bold tracking-widest">{ach.title}</p>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-2 opacity-30 grayscale">
                          <div className="w-20 h-20 border-4 border-indigo-400 flex items-center justify-center text-3xl font-black text-indigo-400">
                            ✓
                          </div>
                          <p className="text-[10px] uppercase bg-indigo-900/50 text-indigo-200 px-2 py-1 italic font-bold">CLEARED</p>
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Player Character (Sprite Style) */}
                <motion.div 
                  className="absolute z-20"
                  animate={{ 
                    x: playerPosition.x, 
                    y: playerPosition.y + 40, 
                    rotate: velocity.x * 1.5 + (isAttacking ? (velocity.x >= 0 ? 45 : -45) : 0),
                    scale: isAttacking ? 1.2 : 1
                  }}
                  transition={{ type: 'spring', damping: 25, stiffness: 400 }}
                >
                  <div className="relative flex flex-col items-center">
                    {/* Strike Effect */}
                    <AnimatePresence>
                      {isAttacking && (
                        <motion.div 
                          initial={{ opacity: 0, scale: 0.5 }}
                          animate={{ opacity: 1, scale: 1.5 }}
                          exit={{ opacity: 0 }}
                          className="absolute inset-0 bg-white/40 blur-xl rounded-full z-[-1]"
                        />
                      )}
                    </AnimatePresence>

                    <div className="w-16 h-20 bg-white border-2 border-slate-300 relative animate-pulse shadow-2xl">
                      {/* Artistic Sprite Details */}
                      <div className="absolute top-4 left-2 w-3 h-3 bg-retro-primary shadow-sm"></div>
                      <div className="absolute top-4 right-2 w-3 h-3 bg-retro-primary shadow-sm"></div>
                      <div className="absolute -left-2 top-6 w-2 h-10 bg-retro-primary/40"></div>
                      <div className="absolute -right-1.5 top-6 w-2 h-10 bg-retro-primary/40"></div>
                      
                      {/* Attack Arm */}
                      <motion.div 
                        animate={isAttacking ? { rotate: [0, -90, 0] } : {}}
                        className="absolute right-0 top-10 w-8 h-2 bg-retro-primary origin-left"
                      />
                    </div>
                    <div className="mt-4 text-center">
                      <span className="px-2 py-1 bg-white text-black text-[10px] font-black uppercase tracking-tighter">
                        {isAttacking ? 'STRIKE!' : 'PLAYER_1'}
                      </span>
                    </div>
                  </div>
                </motion.div>

                {/* Level Ground */}
                <div 
                  className={`absolute top-[364px] h-10 border-t-4 w-[5000px] flex ${theme === 'dark' ? 'bg-indigo-950 border-retro-primary' : 'bg-slate-300 border-slate-400'}`}
                >
                   {Array.from({length: 100}).map((_, i) => (
                     <div key={i} className={`h-full w-[100px] border-r opacity-20 ${theme === 'dark' ? 'border-indigo-800' : 'border-slate-500'}`} />
                   ))}
                </div>
              </div>
            </motion.div>
          )}

          {gameState === 'end' && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="z-30 absolute inset-0 flex items-center justify-center p-6"
            >
              <div className={`p-12 border-l-8 border-retro-success pixel-border-heavy bg-black/80 backdrop-blur-xl overflow-y-auto max-h-[85vh] custom-scrollbar max-w-5xl w-full`}>
                <header className="flex justify-between items-center mb-12 border-b border-white/10 pb-6">
                  <div>
                    <h2 className="text-5xl font-black text-white tracking-widest mb-2 shadow-glow-indigo uppercase">Mission Clear!</h2>
                    <p className="text-retro-success font-bold text-xs tracking-widest">PERSONNEL_FILE: HASIBUL_HASAN_v2026.doc</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] opacity-50 uppercase">Score</p>
                    <p className="text-4xl font-black text-white">{(unlocked.size * 1000).toString().padStart(7, '0')}</p>
                  </div>
                </header>
                
                {/* Skill Tree Progression */}
                <div className="mb-12">
                  <h3 className="text-xs font-bold text-retro-primary mb-6 flex items-center gap-3 uppercase tracking-[0.3em]">
                    <Terminal size={16} /> Skill_Tree_Progression
                  </h3>
                  
                  <div className="relative w-full h-[500px] bg-white/5 border border-white/10 p-4 overflow-hidden retro-shadow-sm">
                    {/* SVG Layer for Connections */}
                    <svg className="absolute inset-0 w-full h-full pointer-events-none">
                      {SKILL_CONNECTIONS.map((conn, idx) => {
                        const fromAch = ACHIEVEMENTS.find(a => a.id === conn.from);
                        const toAch = ACHIEVEMENTS.find(a => a.id === conn.to);
                        if (!fromAch || !toAch) return null;
                        
                        const isUnlocked = unlocked.has(fromAch.id) && unlocked.has(toAch.id);
                        
                        return (
                          <motion.line
                            key={`path-${idx}`}
                            x1={`${fromAch.x}%`}
                            y1={`${fromAch.y}%`}
                            x2={`${toAch.x}%`}
                            y2={`${toAch.y}%`}
                            stroke={isUnlocked ? 'var(--color-retro-primary)' : 'rgba(255,255,255,0.1)'}
                            strokeWidth={isUnlocked ? "2" : "1"}
                            initial={{ pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{ duration: 1, delay: 0.5 }}
                          />
                        );
                      })}
                    </svg>

                    {/* Achievement Nodes */}
                    {ACHIEVEMENTS.map((ach) => (
                      <motion.div
                        key={`node-${ach.id}`}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 cursor-default group"
                        style={{ left: `${ach.x}%`, top: `${ach.y}%` }}
                      >
                        <div className="relative">
                          <div 
                            className={`w-12 h-12 flex items-center justify-center border-2 transition-all duration-500 rounded-sm ${
                              unlocked.has(ach.id) 
                                ? 'bg-black border-retro-primary text-retro-primary shadow-glow-indigo' 
                                : 'bg-gray-900 border-white/10 text-white/20'
                            }`}
                          >
                            {React.cloneElement(ach.icon as React.ReactElement, { size: 20 })}
                          </div>
                          
                          {/* Label */}
                          <div className={`absolute top-14 left-1/2 -translate-x-1/2 whitespace-nowrap text-[8px] font-bold uppercase transition-all ${
                            unlocked.has(ach.id) ? 'text-white' : 'text-white/20'
                          }`}>
                            {ach.title}
                          </div>

                          {/* Hover Tooltip */}
                          <div className="absolute opacity-0 group-hover:opacity-100 transition-opacity z-50 bg-indigo-900 border border-retro-primary p-3 w-48 pointer-events-none -translate-y-[120%] left-1/2 -translate-x-1/2 shadow-2xl">
                            <p className="text-[10px] font-bold text-retro-primary mb-1 uppercase tracking-widest">{ach.title}</p>
                            <p className="text-[9px] text-white/80 leading-relaxed font-sans">{ach.description}</p>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>

                <div className="grid lg:grid-cols-2 gap-12 text-left">
                  <section className="space-y-12">
                     <div>
                        <h3 className="text-xs font-bold text-retro-primary mb-6 flex items-center gap-3 uppercase tracking-[0.3em]">
                          <Briefcase size={16} /> Work_History
                        </h3>
                        <div className="space-y-10">
                          <div className="relative pl-6 border-l-2 border-white/5">
                            <div className="absolute -left-[5px] top-0 w-2 h-2 bg-retro-primary rotate-45" />
                            <h4 className="text-white text-xl font-bold uppercase tracking-tight">Millennium Information Solutions</h4>
                            <p className="text-retro-primary text-[10px] font-bold mt-1 uppercase">Assistant Software Engineer | 2023 - 2025</p>
                            <ul className="mt-4 space-y-3 opacity-70 text-sm font-sans leading-relaxed">
                              <li>• Led key performance optimizations for core banking microfinance modules.</li>
                              <li>• Architected user-friendly release management systems using Angular & Spring Boot.</li>
                              <li>• Reduced batch processing times by 30% via parallel processing implementation.</li>
                            </ul>
                          </div>
                          
                          <div className="relative pl-6 border-l-2 border-white/5">
                            <div className="absolute -left-[5px] top-0 w-2 h-2 bg-retro-primary rotate-45" />
                            <h4 className="text-white text-xl font-bold uppercase tracking-tight">CMED Health</h4>
                            <p className="text-retro-primary text-[10px] font-bold mt-1 uppercase">Backend Engineer | 2026</p>
                            <p className="mt-4 opacity-70 text-sm font-sans leading-relaxed">
                              Architecting high-availability health-tech backends for enterprise-level clients, optimizing data strategy and service reliability.
                            </p>
                          </div>
                        </div>
                     </div>
                  </section>

                  <section className="space-y-12">
                     <div>
                        <h3 className="text-xs font-bold text-retro-success mb-6 uppercase tracking-[0.3em]">Credentials</h3>
                        <div className="p-6 bg-white/5 border border-white/10 retro-shadow-sm">
                          <h4 className="text-retro-success text-sm font-bold uppercase">B.Sc (Engg) in Computer Science and Engineering</h4>
                          <p className="text-white text-xs mt-1">Patuakhali Science & Technology University</p>
                          <div className="mt-6 flex justify-between items-center text-[10px] font-bold opacity-50 uppercase">
                            <span>Status: Graduated</span>
                            <span>Year: 2022</span>
                          </div>
                        </div>
                     </div>

                     <div>
                        <h3 className="text-xs font-bold text-retro-warning mb-6 uppercase tracking-[0.3em]">Connectivity</h3>
                        <div className="space-y-4">
                          <div className="group flex items-center justify-between p-3 border border-white/5 hover:border-retro-primary transition-all cursor-pointer">
                            <span className="text-[10px] font-bold uppercase opacity-60 group-hover:opacity-100">Email_Host</span>
                            <Mail size={14} className="text-retro-primary" />
                          </div>
                          <div className="group flex items-center justify-between p-3 border border-white/5 hover:border-retro-primary transition-all cursor-pointer">
                            <span className="text-[10px] font-bold uppercase opacity-60 group-hover:opacity-100">LinkedIn_Net</span>
                            <Linkedin size={14} className="text-retro-primary" />
                          </div>
                          <div className="group flex items-center justify-between p-3 border border-white/5 hover:border-retro-primary transition-all cursor-pointer">
                            <span className="text-[10px] font-bold uppercase opacity-60 group-hover:opacity-100">GitHub_Repo</span>
                            <Github size={14} className="text-retro-primary" />
                          </div>
                        </div>
                     </div>
                  </section>
                </div>

                <div className="mt-16 pt-8 border-t border-white/10 flex flex-wrap justify-center gap-8">
                  <button 
                    onClick={() => {
                      setGameState('playing');
                      setPlayerPosition({ x: 0, y: 300 });
                      setUnlocked(new Set());
                    }}
                    className="px-10 py-3 border border-white/20 text-white hover:bg-white hover:text-black transition-all font-bold text-[10px] uppercase tracking-widest glitch-hover"
                  >
                    Restart_Session
                  </button>
                  <button className="px-10 py-3 bg-retro-primary text-white font-bold text-[10px] uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-glow-indigo flex items-center gap-3">
                    Export_Bio <ExternalLink size={14} />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer HUD (Controls info) */}
      <footer className="relative z-40 p-8 flex justify-between items-end">
        <div className="max-w-xs">
          <div className="flex gap-4 mb-4">
            {ACHIEVEMENTS.map(ach => (
              <div 
                key={`mini-${ach.id}`}
                className={`w-2 h-2 rounded-full transition-all duration-500 ${unlocked.has(ach.id) ? 'bg-retro-success scale-125' : 'bg-gray-700'}`}
              />
            ))}
          </div>
          <p className="text-[10px] leading-relaxed opacity-40 font-mono italic">
             Navigation strictly required for experience acquisition. 
             Status: {gameState === 'playing' ? 'IN_FIELD' : 'STANDBY'}
          </p>
        </div>

        <div className="flex gap-12 items-end">
          <div className="flex flex-col items-center gap-2">
            <div className="flex gap-2">
              <div className="w-10 h-10 border border-white/20 flex items-center justify-center text-xs">A</div>
              <div className={`w-10 h-10 border border-white/20 flex items-center justify-center text-xs ${gameState === 'playing' ? 'bg-white text-black' : ''}`}>S</div>
              <div className="w-10 h-10 border border-white/20 flex items-center justify-center text-xs">D</div>
            </div>
            <span className="text-[8px] opacity-40 uppercase tracking-widest font-bold">Vector_Control</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className={`w-32 h-10 border-2 flex items-center justify-center text-[10px] font-bold ${theme === 'dark' ? 'border-retro-primary/50 text-retro-primary' : 'border-slate-400'}`}>[E] SMASH / DEBUG</div>
            <span className="text-[8px] opacity-40 uppercase tracking-widest font-bold">Action_Key</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className={`w-32 h-10 border-2 flex items-center justify-center text-[10px] font-bold ${theme === 'dark' ? 'border-retro-primary/50 text-retro-primary' : 'border-slate-400'}`}>SPACE / W</div>
            <span className="text-[8px] opacity-40 uppercase tracking-widest font-bold">Thrust_Action</span>
          </div>
        </div>
      </footer>

      {/* Mode Switches */}
      <div className="absolute bottom-10 left-10 z-50">
        <div className={`flex items-center gap-2 p-1 rounded-full border transition-colors ${theme === 'dark' ? 'bg-white/5 border-white/10' : 'bg-slate-200 border-slate-300'}`}>
           <button 
             onClick={() => setTheme('dark')}
             className={`px-4 py-1.5 rounded-full text-[9px] font-black transition-all ${theme === 'dark' ? 'bg-retro-primary text-white shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
           >
             DARK_M
           </button>
           <button 
             onClick={() => setTheme('light')}
             className={`px-4 py-1.5 rounded-full text-[9px] font-black transition-all ${theme === 'light' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
           >
             LIGHT_M
           </button>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: rgba(255,255,255,0.05); }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: var(--color-retro-primary); }
      `}} />
    </div>
  );
}
