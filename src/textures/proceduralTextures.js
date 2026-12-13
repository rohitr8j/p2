import * as THREE from 'three';

/**
 * Draws rich, screenshot-inspired generative artwork onto a 2D canvas.
 * Used both for 3D card textures and for the modal / showreel preview canvases.
 */
export function drawProjectArt(ctx, width, height, project, t = 0) {
  const [c0, c1, c2, c3] = project.palette;
  const cx = width * 0.5;
  const cy = height * 0.5;

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  switch (project.artType) {
    case 'sunburstPrism': {
      // Bold crimson/indigo optical sunburst with crisp octagonal core
      ctx.fillStyle = c0;
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.16);
      const rays = 12;
      for (let i = 0; i < rays; i++) {
        ctx.rotate((Math.PI * 2) / rays);
        const grad = ctx.createLinearGradient(0, 0, width * 0.52, 0);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.22, i % 2 === 0 ? c1 : c2);
        grad.addColorStop(0.62, i % 2 === 0 ? c2 : c3);
        grad.addColorStop(1, c0);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(width * 0.52, -height * 0.13);
        ctx.lineTo(width * 0.52, height * 0.13);
        ctx.closePath();
        ctx.fill();
      }
      // Crisp geometric center aperture
      ctx.rotate(-t * 0.32);
      ctx.fillStyle = '#090910';
      ctx.beginPath();
      for (let s = 0; s < 8; s++) {
        const a = (s * Math.PI) / 4;
        const r = Math.min(width, height) * 0.16;
        if (s === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = c1;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'swissOpArt': {
      // Crisp graphic poster: bold geometric arcs & kinetic stripes
      ctx.fillStyle = c0;
      ctx.fillRect(0, 0, width, height);

      const cols = 6;
      const rows = 4;
      const cw = width / cols;
      const ch = height / rows;

      for (let gx = 0; gx < cols; gx++) {
        for (let gy = 0; gy < rows; gy++) {
          const x = gx * cw;
          const y = gy * ch;
          const phase = (gx + gy) % 4;

          ctx.save();
          ctx.beginPath();
          ctx.rect(x, y, cw, ch);
          ctx.clip();

          ctx.fillStyle = (gx + gy) % 2 === 0 ? c1 : c0;
          ctx.fillRect(x, y, cw, ch);

          const grad = ctx.createLinearGradient(x, y, x + cw, y + ch);
          grad.addColorStop(0, phase % 2 === 0 ? c2 : c3);
          grad.addColorStop(1, phase % 2 === 0 ? c3 : '#ffffff');
          ctx.fillStyle = grad;

          const r = Math.max(cw, ch) * (0.78 + Math.sin(t * 0.9 + gx + gy) * 0.08);
          ctx.beginPath();
          if (phase === 0) ctx.arc(x, y, r, 0, Math.PI * 0.5);
          else if (phase === 1) ctx.arc(x + cw, y, r, Math.PI * 0.5, Math.PI);
          else if (phase === 2) ctx.arc(x + cw, y + ch, r, Math.PI, Math.PI * 1.5);
          else ctx.arc(x, y + ch, r, Math.PI * 1.5, Math.PI * 2);
          ctx.lineTo(
            phase === 0 || phase === 3 ? x : x + cw,
            phase === 0 || phase === 1 ? y : y + ch
          );
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      // Bold central diamond framing
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#090912';
      const box = Math.min(width, height) * 0.22;
      ctx.fillRect(-box * 0.5, -box * 0.5, box, box);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.strokeRect(-box * 0.62, -box * 0.62, box * 1.24, box * 1.24);
      ctx.restore();
      break;
    }

    case 'hyperTessellation': {
      // High-contrast kinetic diamond & prism tessellation
      ctx.fillStyle = c0;
      ctx.fillRect(0, 0, width, height);

      const step = Math.min(width, height) * 0.22;
      for (let y = -step; y < height + step; y += step) {
        for (let x = -step; x < width + step; x += step) {
          const idx = Math.round(x / step) + Math.round(y / step);
          const grad = ctx.createLinearGradient(x, y, x + step, y + step);
          grad.addColorStop(0, idx % 2 === 0 ? c1 : c2);
          grad.addColorStop(1, idx % 2 === 0 ? c3 : c0);

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(x + step * 0.5, y);
          ctx.lineTo(x + step, y + step * 0.5);
          ctx.lineTo(x + step * 0.5, y + step);
          ctx.lineTo(x, y + step * 0.5);
          ctx.closePath();
          ctx.fill();

          // Inner crisp circle cut
          ctx.fillStyle = idx % 3 === 0 ? '#0b0c12' : 'rgba(255,255,255,0.9)';
          const dotR = step * (0.14 + Math.sin(t * 1.1 + idx) * 0.03);
          ctx.beginPath();
          ctx.arc(x + step * 0.5, y + step * 0.5, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'bauhausKinetic': {
      // Crisp Bauhaus-inspired geometric circles, arcs & rotating star
      ctx.fillStyle = c0;
      ctx.fillRect(0, 0, width, height);

      // Left bold half-disc
      const rBig = height * 0.44;
      const g1 = ctx.createLinearGradient(cx - rBig, cy - rBig, cx + rBig, cy + rBig);
      g1.addColorStop(0, c1);
      g1.addColorStop(1, c2);
      ctx.fillStyle = g1;
      ctx.beginPath();
      ctx.arc(cx - width * 0.16, cy, rBig, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.closePath();
      ctx.fill();

      // Right complementary disc
      const g2 = ctx.createLinearGradient(cx, 0, width, height);
      g2.addColorStop(0, c3);
      g2.addColorStop(1, '#ffffff');
      ctx.fillStyle = g2;
      ctx.beginPath();
      ctx.arc(cx + width * 0.16, cy, rBig * 0.85, Math.PI * 0.5, Math.PI * 1.5);
      ctx.closePath();
      ctx.fill();

      // Crisp rotating 6-petal optical star in center
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.22);
      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.fillStyle = i % 2 === 0 ? '#0a0a12' : c2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(width * 0.11, -height * 0.09, width * 0.24, 0);
        ctx.quadraticCurveTo(width * 0.11, height * 0.09, 0, 0);
        ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, height * 0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'chromaticStar': {
      // Vivid 10-point chromatic prism star on deep electric indigo
      ctx.fillStyle = c0;
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-t * 0.18);
      const blades = 10;
      for (let i = 0; i < blades; i++) {
        ctx.rotate((Math.PI * 2) / blades);
        const grad = ctx.createLinearGradient(0, 0, width * 0.42, 0);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.25, c1);
        grad.addColorStop(0.6, c2);
        grad.addColorStop(0.9, c3);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(width * 0.18, -height * 0.11, width * 0.42, 0);
        ctx.quadraticCurveTo(width * 0.18, height * 0.11, 0, 0);
        ctx.fill();
      }
      ctx.fillStyle = '#090914';
      ctx.rotate(Math.PI / 4);
      const core = Math.min(width, height) * 0.16;
      ctx.fillRect(-core * 0.5, -core * 0.5, core, core);
      ctx.strokeStyle = c1;
      ctx.lineWidth = 3.5;
      ctx.strokeRect(-core * 0.65, -core * 0.65, core * 1.3, core * 1.3);
      ctx.restore();
      break;
    }

    case 'inkTerrain': {
      // Crisp silver-white sky
      const sky = ctx.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, '#f5f5f7');
      sky.addColorStop(0.65, '#dcdbe3');
      sky.addColorStop(1, '#262133');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      // Layered abstract mountain ridges
      const layers = [
        { yBase: 0.62, amp: 55, color: 'rgba(109, 76, 145, 0.55)', seed: 1.2 },
        { yBase: 0.72, amp: 48, color: 'rgba(42, 34, 58, 0.82)', seed: 2.7 },
        { yBase: 0.83, amp: 35, color: '#110f17', seed: 4.1 },
      ];
      layers.forEach((layer) => {
        ctx.fillStyle = layer.color;
        ctx.beginPath();
        ctx.moveTo(0, height);
        for (let x = 0; x <= width; x += 12) {
          const nx = x / width;
          const y =
            height * layer.yBase +
            Math.sin(nx * 6.5 + layer.seed) * layer.amp +
            Math.cos(nx * 14 - layer.seed) * (layer.amp * 0.35);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fill();
      });

      // Glossy obsidian ink droplets
      const drops = [
        { x: width * 0.78, y: height * 0.22, rx: 22, ry: 52 },
        { x: width * 0.72, y: height * 0.44, rx: 10, ry: 24 },
      ];
      drops.forEach((d) => {
        const g = ctx.createRadialGradient(d.x - 6, d.y - 12, 2, d.x, d.y, d.ry);
        g.addColorStop(0, '#5a5a68');
        g.addColorStop(0.35, '#121216');
        g.addColorStop(1, '#040406');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, d.rx, d.ry, 0.08, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }

    case 'kaleidoscope': {
      // Vivid cobalt blue backdrop
      ctx.fillStyle = c0;
      ctx.fillRect(0, 0, width, height);

      // Radial prism rays
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.2);
      const petals = 8;
      for (let i = 0; i < petals; i++) {
        ctx.rotate((Math.PI * 2) / petals);
        const grad = ctx.createLinearGradient(0, 0, width * 0.34, 0);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.28, c2);
        grad.addColorStop(0.62, c3);
        grad.addColorStop(1, 'rgba(6, 25, 200, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(width * 0.16, -height * 0.14, width * 0.34, 0);
        ctx.quadraticCurveTo(width * 0.16, height * 0.14, 0, 0);
        ctx.fill();
      }
      // Dark geometric diamond core
      ctx.fillStyle = '#121226';
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-34, -34, 68, 68);
      ctx.strokeStyle = c2;
      ctx.lineWidth = 3;
      ctx.strokeRect(-42, -42, 84, 84);
      ctx.restore();
      break;
    }

    case 'luminousGrid': {
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, c0);
      bg.addColorStop(0.55, c1);
      bg.addColorStop(1, c2);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Soft blurred geometric light squares
      ctx.save();
      ctx.filter = 'blur(18px)';
      for (let gx = 0; gx < 6; gx++) {
        for (let gy = 0; gy < 4; gy++) {
          const alpha = ((gx + gy) % 2 === 0 ? 0.45 : 0.18);
          ctx.fillStyle = (gx + gy) % 3 === 0 ? `rgba(168, 255, 120, ${alpha})` : `rgba(255, 255, 255, ${alpha})`;
          ctx.fillRect(
            gx * (width / 6) + 12,
            gy * (height / 4) + 12,
            width / 6 - 24,
            height / 4 - 24
          );
        }
      }
      ctx.restore();
      break;
    }

    case 'amberWave': {
      ctx.fillStyle = c0;
      ctx.fillRect(0, 0, width, height);

      for (let i = 0; i < 5; i++) {
        const yOff = height * (0.2 + i * 0.16);
        const grad = ctx.createLinearGradient(0, yOff - 50, width, yOff + 50);
        grad.addColorStop(0, 'rgba(255, 157, 46, 0.05)');
        grad.addColorStop(0.45, c1);
        grad.addColorStop(0.7, c2);
        grad.addColorStop(1, 'rgba(92, 36, 8, 0.1)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, height);
        for (let x = 0; x <= width; x += 20) {
          const y = yOff + Math.sin(x * 0.008 + t * 0.9 + i * 1.1) * 44;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'softBloom': {
      ctx.fillStyle = c0;
      ctx.fillRect(0, 0, width, height);

      const blobs = [
        { x: 0.42, y: 0.46, r: 0.34, color: c1 },
        { x: 0.65, y: 0.56, r: 0.28, color: c2 },
        { x: 0.28, y: 0.68, r: 0.22, color: '#ffffff' },
      ];
      ctx.save();
      ctx.filter = 'blur(26px)';
      blobs.forEach((b) => {
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(width * b.x, height * b.y, height * b.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
      break;
    }

    case 'cyanRibbon': {
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, c0);
      bg.addColorStop(1, '#0d1030');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = i % 2 === 0 ? c1 : c2;
        ctx.lineWidth = 26 - i * 4;
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.72 - i * 0.12;
        ctx.beginPath();
        for (let x = -20; x <= width + 20; x += 16) {
          const y =
            cy +
            Math.sin(x * 0.009 + t * 1.2 + i * 0.8) * (height * 0.24) +
            Math.cos(x * 0.004 - t * 0.6) * 28;
          if (x === -20) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'emeraldEcho': {
      ctx.fillStyle = c0;
      ctx.fillRect(0, 0, width, height);
      for (let i = 1; i <= 7; i++) {
        ctx.strokeStyle = i % 2 === 0 ? c1 : c2;
        ctx.globalAlpha = 0.15 + (i / 7) * 0.55;
        ctx.lineWidth = 3 + (i % 3) * 3;
        ctx.beginPath();
        ctx.arc(cx * 0.85, cy * 1.1, i * 38, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'cobaltMonolith': {
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, c0);
      bg.addColorStop(1, c1);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Glowing monolith pillar
      const pillG = ctx.createLinearGradient(cx - 80, 0, cx + 80, height);
      pillG.addColorStop(0, c3);
      pillG.addColorStop(0.5, c2);
      pillG.addColorStop(1, '#11164a');
      ctx.save();
      ctx.filter = 'blur(8px)';
      ctx.fillStyle = pillG;
      roundRect(ctx, cx - 72, height * 0.14, 144, height * 0.72, 24);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'acidSplit':
    default: {
      // Iconic neon yellow-green-coral showreel visual
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, c1);
      bg.addColorStop(0.45, c0);
      bg.addColorStop(1, '#f4ff75');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Split glossy sphere in center
      const r = Math.min(width, height) * 0.34;
      ctx.save();
      ctx.translate(cx + Math.sin(t * 1.1) * 8, cy);
      ctx.rotate(t * 0.35);

      const leftG = ctx.createRadialGradient(-r * 0.3, -r * 0.2, 4, 0, 0, r);
      leftG.addColorStop(0, '#5bff95');
      leftG.addColorStop(0.6, '#135c36');
      leftG.addColorStop(1, '#09140f');
      ctx.fillStyle = leftG;
      ctx.beginPath();
      ctx.arc(0, 0, r, Math.PI * 0.5, Math.PI * 1.5);
      ctx.fill();

      const rightG = ctx.createRadialGradient(r * 0.3, -r * 0.2, 4, 0, 0, r);
      rightG.addColorStop(0, '#ff8e72');
      rightG.addColorStop(0.6, '#c72c41');
      rightG.addColorStop(1, '#1c0910');
      ctx.fillStyle = rightG;
      ctx.beginPath();
      ctx.arc(0, 0, r, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.fill();
      ctx.restore();
      break;
    }
  }

  // Subtle film grain / specular sheen overlay
  const sheen = ctx.createLinearGradient(0, 0, width, height);
  sheen.addColorStop(0, 'rgba(255,255,255,0.08)');
  sheen.addColorStop(0.4, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, width, height);

  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Creates a Three.js texture for a project card.
 * Supports:
 *  - project.video -> THREE.VideoTexture
 *  - project.image -> THREE.TextureLoader
 *  - default       -> High-res procedural CanvasTexture (optionally live-animated)
 */
export function createProjectTexture(project) {
  if (project.video) {
    const video = document.createElement('video');
    video.src = project.video;
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';
    const texture = new THREE.VideoTexture(video);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    return {
      texture,
      isAnimated: true,
      video,
      update: () => {},
      play: () => video.play().catch(() => {}),
      pause: () => video.pause(),
      dispose: () => {
        video.pause();
        video.src = '';
        texture.dispose();
      },
    };
  }

  if (project.image) {
    const loader = new THREE.TextureLoader();
    const texture = loader.load(project.image);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    return {
      texture,
      isAnimated: false,
      update: () => {},
      dispose: () => texture.dispose(),
    };
  }

  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 400;
  const ctx = canvas.getContext('2d');
  drawProjectArt(ctx, canvas.width, canvas.height, project, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;

  let lastDraw = 0;

  return {
    texture,
    canvas,
    isAnimated: Boolean(project.animated),
    update: (elapsed) => {
      if (!project.animated) return;
      // Throttle live procedural redraws to ~24fps for silky 60fps WebGL rendering
      if (elapsed - lastDraw < 0.042) return;
      lastDraw = elapsed;
      drawProjectArt(ctx, canvas.width, canvas.height, project, elapsed);
      texture.needsUpdate = true;
    },
    dispose: () => texture.dispose(),
  };
}
