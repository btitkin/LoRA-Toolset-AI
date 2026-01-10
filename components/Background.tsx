import React, { useEffect, useRef } from 'react';

export const Background: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let particles: Particle[] = [];
    let animationFrameId: number;
    let w = 0, h = 0;

    // Configuration
    const getParticleCount = () => window.innerWidth < 768 ? 50 : 120; // Increased count slightly
    const connectionDistance = 160;
    const mouseDistance = 220;

    const mouse = { x: -9999, y: -9999 }; // Default off-screen

    // Resize handler - Lightweight, doesn't destroy particles
    const resize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };

    // Track mouse
    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    };

    class Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;

      constructor() {
        this.x = Math.random() * w;
        this.y = Math.random() * h;
        // Random velocity with minimum speed to ensure movement
        this.vx = (Math.random() - 0.5) * 0.8; 
        this.vy = (Math.random() - 0.5) * 0.8;
        this.size = Math.random() * 2 + 1.5; // Slightly larger
      }

      update() {
        this.x += this.vx;
        this.y += this.vy;

        // Wall Collision / Clamping
        // If screen shrinks, force particle inside immediately to avoid "empty screen" issues
        if (this.x > w) {
            this.x = w; 
            this.vx *= -1;
        } else if (this.x < 0) {
            this.x = 0;
            this.vx *= -1;
        }

        if (this.y > h) {
            this.y = h;
            this.vy *= -1;
        } else if (this.y < 0) {
            this.y = 0;
            this.vy *= -1;
        }

        // Mouse interaction (gentle repulsion)
        const dx = mouse.x - this.x;
        const dy = mouse.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < mouseDistance) {
            const forceDirectionX = dx / distance;
            const forceDirectionY = dy / distance;
            const force = (mouseDistance - distance) / mouseDistance;
            // Smooth repulsion
            const repulsionStrength = 2; 
            this.x -= forceDirectionX * force * repulsionStrength;
            this.y -= forceDirectionY * force * repulsionStrength;
        }
      }

      draw() {
        if (!ctx) return;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(99, 102, 241, 0.6)'; // Indigo-500
        ctx.fill();
      }
    }

    const animate = () => {
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      
      // 1. Self-Healing: Check Particle Count
      // If window size changed or bug occurred, fix particle count instantly
      const targetCount = getParticleCount();
      if (particles.length < targetCount) {
        // Add missing
        for (let i = 0; i < targetCount - particles.length; i++) {
            particles.push(new Particle());
        }
      } else if (particles.length > targetCount) {
        // Remove excess (from the beginning to look natural)
        particles.splice(0, particles.length - targetCount);
      }

      // 2. Update and Draw Particles
      particles.forEach(particle => {
        particle.update();
        particle.draw();
      });

      // 3. Draw Connections
      for (let i = 0; i < particles.length; i++) {
        // Optimization: Only check a subset or nearby neighbors if performance drops (nested loop is O(n^2))
        // Since N is low (~100), this is fine.
        for (let j = i; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          // Quick check before sqrt to save CPU
          if (Math.abs(dx) > connectionDistance || Math.abs(dy) > connectionDistance) continue;
          
          const distance = Math.sqrt(dx * dx + dy * dy);

          if (distance < connectionDistance) {
            ctx.beginPath();
            const opacity = 1 - distance / connectionDistance;
            ctx.strokeStyle = `rgba(99, 102, 241, ${opacity * 0.35})`; 
            ctx.lineWidth = 1;
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }

      animationFrameId = requestAnimationFrame(animate);
    };

    // Initial setup
    resize();
    animate();

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', handleMouseMove);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-0 bg-[#020617] pointer-events-none">
      {/* Deep Gradient Underlay for Depth */}
      <div className="absolute inset-0 bg-gradient-to-tr from-[#020617] via-[#0f172a] to-[#1e1b4b] opacity-80"></div>
      
      {/* Canvas Layer */}
      <canvas 
        ref={canvasRef} 
        className="absolute inset-0 block w-full h-full"
      />
      
      {/* Vignette Overlay to focus center */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(2,6,23,0.8)_100%)]"></div>
    </div>
  );
};