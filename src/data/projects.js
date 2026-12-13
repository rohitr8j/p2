/**
 * Project catalog for the 3D Helix Spiral Gallery.
 * Each item uses a procedural animated artwork generator (`artType`) by default,
 * and can be swapped to a real image or video simply by setting `image` or `video`.
 *
 * Example with real media:
 *   image: '/media/auratext.webp'
 *   video: '/media/showreel.mp4'
 */
export const PROJECTS = [
  {
    id: 'solaris-prism',
    title: 'Solaris Prism',
    year: '2025',
    category: 'Optical Motion & Shaders',
    description:
      'High-contrast kinetic sunburst rays radiating from an obsidian octagonal aperture with razor-sharp chromatic gradients.',
    tags: ['Three.js', 'GLSL', 'Optics'],
    artType: 'sunburstPrism',
    palette: ['#12082e', '#ff5a36', '#ffd166', '#2cf0d4'],
    animated: true,
  },
  {
    id: 'auratext',
    title: 'AuraText',
    year: '2025',
    category: 'Swiss Op-Art System',
    description:
      'Bold modular geometric arc grids and kinetic color blocks built for next-generation creative identity systems.',
    tags: ['WebGL', 'Op-Art', 'Identity'],
    artType: 'swissOpArt',
    palette: ['#0c1bd6', '#1628ff', '#ff8c42', '#42f5d1'],
    animated: true,
  },
  {
    id: 'glimsy-vortex',
    title: 'Glimsy',
    year: '2025',
    category: 'Generative Visuals',
    description:
      'Sharp diamond tessellations and rhythmic optical apertures rendered procedurally at 60fps.',
    tags: ['Shaders', 'Geometry', 'Brand'],
    artType: 'hyperTessellation',
    palette: ['#0a1220', '#b8ff3b', '#00e5ff', '#7b42ff'],
    animated: true,
  },
  {
    id: 'monochrome-peak',
    title: 'Alpine Ink',
    year: '2024',
    category: 'Editorial & Print',
    description:
      'High-contrast monochromatic terrain studies combining generative contour lines with fluid obsidian drops.',
    tags: ['Art Direction', 'Generative', 'Editorial'],
    artType: 'inkTerrain',
    palette: ['#f2f2f4', '#16141d', '#6d4c91', '#b5b2c2'],
    animated: false,
  },
  {
    id: 'cobalt-prism',
    title: 'Cobalt Prism',
    year: '2025',
    category: 'Shader Study',
    description:
      'Kaleidoscopic optical refraction experiment built on symmetric domain-warped UV coordinates.',
    tags: ['GLSL', 'Optics', 'Experimental'],
    artType: 'kaleidoscope',
    palette: ['#0619c8', '#1546ff', '#ff9642', '#38e8ff'],
    animated: true,
  },
  {
    id: 'cyber-grid-blur',
    title: 'Kinetic Mesh',
    year: '2025',
    category: 'Identity & Motion',
    description:
      'Soft-focus luminous gradient lattices exploring motion blur aesthetics and tactile digital light.',
    tags: ['Identity', 'Motion Blur', 'WebGL'],
    artType: 'luminousGrid',
    palette: ['#3d68ff', '#87a8ff', '#a8ff78', '#f0f4ff'],
    animated: false,
  },
  {
    id: 'amber-horizon',
    title: 'Amber Horizon',
    year: '2024',
    category: 'Film Titles',
    description:
      'Warm metallic light sweeps and architectural shadow play crafted for an independent design festival.',
    tags: ['Cinema', 'Color Grade', '3D'],
    artType: 'amberWave',
    palette: ['#1a0f07', '#ff9d2e', '#ffd470', '#5c2408'],
    animated: true,
  },
  {
    id: 'porcelain-bloom',
    title: 'Porcelain Bloom',
    year: '2025',
    category: 'Product Launch',
    description:
      'Soft studio clay renders and organic iridescent gradients for a minimalist hardware release.',
    tags: ['Product', 'Art Direction', 'Web'],
    artType: 'softBloom',
    palette: ['#e9e5e1', '#d98c6c', '#9c6e78', '#2a2226'],
    animated: false,
  },
  {
    id: 'aqua-ribbon',
    title: 'Aqua Ribbon',
    year: '2025',
    category: 'Interactive Installation',
    description:
      'Flowing cyan silk ribbons sculpted by real-time curl noise and cursor velocity fields.',
    tags: ['Curl Noise', 'Three.js', 'Installation'],
    artType: 'cyanRibbon',
    palette: ['#051d29', '#00e5ff', '#80ffea', '#7b2ff7'],
    animated: true,
  },
  {
    id: 'emerald-echo',
    title: 'Emerald Echo',
    year: '2024',
    category: 'Sound & Visuals',
    description:
      'Deep emerald resonance rings synchronized to ambient harmonic oscillators.',
    tags: ['Web Audio', 'Shaders', 'Visuals'],
    artType: 'emeraldEcho',
    palette: ['#09120e', '#2ee68a', '#b6ff4d', '#14332a'],
    animated: false,
  },
  {
    id: 'indigo-relic',
    title: 'Indigo Relic',
    year: '2025',
    category: '3D Experience',
    description:
      'Sculptural glass monoliths suspended in cobalt twilight with subtle chromatic dispersion.',
    tags: ['WebGL', 'Glass', 'Experience'],
    artType: 'cobaltMonolith',
    palette: ['#050e4d', '#1229c7', '#ff7b54', '#72f2eb'],
    animated: false,
  },
  {
    id: 'acid-sun',
    title: 'Showreel 2025',
    year: '2025',
    category: 'Studio Reel',
    description:
      'A curated 60-second sprint through our latest WebGL experiments, brand worlds, and kinetic interfaces.',
    tags: ['Showreel', 'Direction', '2025'],
    artType: 'acidSplit',
    palette: ['#e9ff3b', '#41f08b', '#ff594d', '#141418'],
    animated: true,
  },
  {
    id: 'velvet-orbit',
    title: 'Velvet Orbit',
    year: '2024',
    category: 'Bauhaus Kinetic Art',
    description:
      'Crisp architectural semicircles and rotating optical star forms inspired by mid-century geometric posters.',
    tags: ['Bauhaus', 'Generative', 'Motion'],
    artType: 'bauhausKinetic',
    palette: ['#180b2e', '#ff5964', '#ffd23f', '#38e8ff'],
    animated: true,
  },
  {
    id: 'chrome-pulse',
    title: 'Chrome Pulse',
    year: '2025',
    category: 'Prism Motion System',
    description:
      'Ten-point chromatic prism star with crisp nested diamond framing crafted for a contemporary electronic label.',
    tags: ['Prism', '3D', 'Realtime'],
    artType: 'chromaticStar',
    palette: ['#08106b', '#ff4d94', '#ffae42', '#3bf2ff'],
    animated: true,
  },
];
