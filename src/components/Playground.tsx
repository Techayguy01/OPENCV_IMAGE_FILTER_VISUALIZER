import { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Upload, Maximize2, Settings2 } from 'lucide-react';
import { Button } from './ui/Button';
import { kernels, Kernel } from '../lib/kernels';
import { extractPatch, applyConvolution } from '../lib/imageProcessing';
import ConvolutionVisualizer from './ConvolutionVisualizer';
import MathExplanationPanel from './MathExplanationPanel';

// A default placeholder image URL (you can replace with a real one or keep user upload)
const DEFAULT_IMAGE = "https://images.unsplash.com/photo-1510215647610-18f1aef127a3?auto=format&fit=crop&q=80&w=800";

export default function Playground({ onBack }: { onBack: () => void }) {
  const [activeKernel, setActiveKernel] = useState<Kernel>(kernels.prewittY || kernels.sobelX);
  const [hoverPos, setHoverPos] = useState({ x: 100, y: 100 });
  const [patch, setPatch] = useState<number[][][]>([]); // 3x3x3 array (r,g,b)
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const filteredCanvasRef = useRef<HTMLCanvasElement>(null);
  const [sourceImageData, setSourceImageData] = useState<ImageData | null>(null);

  // Load initial image
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = DEFAULT_IMAGE;
    img.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Scale down for performance
      const MAX_DIM = 400;
      let w = img.width;
      let h = img.height;
      if (w > MAX_DIM || h > MAX_DIM) {
        if (w > h) {
          h = (h / w) * MAX_DIM;
          w = MAX_DIM;
        } else {
          w = (w / h) * MAX_DIM;
          h = MAX_DIM;
        }
      }

      canvas.width = Math.floor(w);
      canvas.height = Math.floor(h);
      
      try {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        setSourceImageData(imgData);
      } catch (err) {
        console.error("CORS issue with image, using fallback", err);
        fallbackImage();
      }
    };

    const fallbackImage = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      canvas.width = 400;
      canvas.height = 400;
      
      // draw a grid with some shapes
      ctx.fillStyle = '#222';
      ctx.fillRect(0, 0, 400, 400);
      ctx.fillStyle = '#fff';
      ctx.fillRect(100, 100, 200, 200);
      ctx.fillStyle = '#f00';
      ctx.beginPath();
      ctx.arc(200, 200, 80, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f0';
      ctx.font = "bold 60px sans-serif";
      ctx.fillText("VISION", 100, 220);
      
      setSourceImageData(ctx.getImageData(0, 0, 400, 400));
    };

    img.onerror = fallbackImage;
  }, []);

  // Apply filter when kernel or source changes
  useEffect(() => {
    if (!sourceImageData || !filteredCanvasRef.current) return;
    
    // Slight delay to prevent blocking UI immediately on change
    const timer = setTimeout(() => {
      const fcvs = filteredCanvasRef.current;
      const fctx = fcvs?.getContext('2d');
      if (!fcvs || !fctx) return;

      fcvs.width = sourceImageData.width;
      fcvs.height = sourceImageData.height;
      
      const start = performance.now();
      const filteredBytes = applyConvolution(
        sourceImageData.data,
        sourceImageData.width,
        sourceImageData.height,
        activeKernel
      );
      console.log(`Convolution took ${performance.now() - start}ms`);
      
      const newImgData = new ImageData(
        new Uint8ClampedArray(filteredBytes),
        sourceImageData.width,
        sourceImageData.height
      );
      fctx.putImageData(newImgData, 0, 0);
    }, 50);

    return () => clearTimeout(timer);
  }, [sourceImageData, activeKernel]);

  // Extract patch on hover
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!sourceImageData) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    
    const scaleX = sourceImageData.width / rect.width;
    const scaleY = sourceImageData.height / rect.height;
    
    const x = Math.floor((e.clientX - rect.left) * scaleX);
    const y = Math.floor((e.clientY - rect.top) * scaleY);
    
    setHoverPos({ x, y });
    
    const newPatch = extractPatch(sourceImageData.data, sourceImageData.width, sourceImageData.height, x, y, activeKernel.matrix.length);
    setPatch(newPatch);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.src = url;
    img.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const MAX_DIM = 400;
      let w = img.width;
      let h = img.height;
      if (w > MAX_DIM || h > MAX_DIM) {
        if (w > h) {
          h = (h / w) * MAX_DIM;
          w = MAX_DIM;
        } else {
          w = (w / h) * MAX_DIM;
          h = MAX_DIM;
        }
      }
      canvas.width = Math.floor(w);
      canvas.height = Math.floor(h);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      setSourceImageData(ctx.getImageData(0, 0, canvas.width, canvas.height));
    };
  };

  return (
    <div className="h-screen flex flex-col bg-[#030712] overflow-hidden">
      {/* Header */}
      <header className="h-16 border-b border-white/10 glass flex items-center px-6 justify-between shrink-0 z-20">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ArrowLeft className="w-4 h-4 mr-2" /> Back
          </Button>
          <span className="font-bold text-lg tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-primary">VisionLab AI</span>
        </div>
        
        <div className="flex items-center gap-3">
          <select 
            className="bg-white/5 border border-white/10 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary text-gray-200"
            value={(activeKernel && Object.keys(kernels).find(k => kernels[k].name === activeKernel.name)) || 'Custom'}
            onChange={(e) => {
              if (kernels[e.target.value]) {
                setActiveKernel(kernels[e.target.value]);
              }
            }}
          >
            {Object.entries(kernels).map(([key, k]) => (
              <option key={key} value={key} className="bg-gray-900">{k.name}</option>
            ))}
            {(activeKernel.name.includes('Custom') || !Object.keys(kernels).find(k => kernels[k].name === activeKernel.name)) && (
              <option value="Custom" className="bg-gray-900">{activeKernel.name}</option>
            )}
          </select>
          <label className="cursor-pointer inline-flex items-center justify-center rounded-lg font-medium transition-colors focus-visible:outline-none glass hover:bg-white/10 h-9 px-4 py-2 text-sm">
            <Upload className="w-4 h-4 mr-2" /> Upload
            <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
          </label>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 flex overflow-hidden">
        {/* LEFT PANEL: Images */}
        <div className="w-1/3 flex flex-col border-r border-white/10 bg-gray-950/50 p-6 overflow-y-auto hidden-scrollbar">
          <div className="mb-6">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3 flex justify-between items-center">
              Input (Hover to inspect)
              <span className="text-xs font-mono text-gray-500">x:{hoverPos.x} y:{hoverPos.y}</span>
            </h2>
            <div className="relative rounded-xl overflow-hidden border border-white/10 bg-black/50 aspect-video flex items-center justify-center">
              <canvas 
                ref={canvasRef} 
                onMouseMove={handleMouseMove}
                className="max-w-full max-h-full cursor-crosshair object-contain"
              />
              {/* Highlight Box over canvas */}
              {sourceImageData && (
                <motion.div 
                  className="absolute pointer-events-none"
                  style={{
                    width: Math.max(30, (activeKernel.matrix.length / sourceImageData.width) * 100) + 'px',
                    height: Math.max(30, (activeKernel.matrix.length / Math.max(1, sourceImageData.height)) * 100) + 'px',
                    left: `${(hoverPos.x / sourceImageData.width) * 100}%`,
                    top: `${(hoverPos.y / sourceImageData.height) * 100}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  animate={{ scale: [0.95, 1.05, 1] }}
                  transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                >
                  <div className="w-full h-full border-2 border-primary/80 bg-primary/20 backdrop-blur-[2px]"></div>
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-red-500 rounded-full"></div>
                  <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-black/80 px-2 py-0.5 rounded text-[10px] text-white font-mono whitespace-nowrap">
                    3x3 Region
                  </div>
                </motion.div>
              )}
            </div>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">Filtered Output</h2>
            <div className="relative rounded-xl overflow-hidden border border-white/10 bg-black/50 aspect-video flex items-center justify-center">
              <canvas ref={filteredCanvasRef} className="max-w-full max-h-full object-contain" />
            </div>
          </div>
        </div>

        {/* CENTER PANEL: Convolution Visualizer */}
        <div className="flex-1 bg-[#090b14] relative p-6 border-r border-white/10 flex flex-col overflow-y-auto hidden-scrollbar">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-6">Live Convolution</h2>
          <div className="flex-1 flex items-center justify-center">
             <ConvolutionVisualizer patch={patch} kernel={activeKernel} onKernelChange={setActiveKernel} />
          </div>
        </div>

        {/* RIGHT PANEL: Math & Explanation */}
        <div className="w-1/4 bg-gray-950/50 p-6 flex flex-col overflow-y-auto hidden-scrollbar">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-6">Mathematical Intuition</h2>
          <MathExplanationPanel kernel={activeKernel} />
        </div>
      </div>
    </div>
  );
}
