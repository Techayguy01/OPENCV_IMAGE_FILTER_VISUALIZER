import { motion } from 'motion/react';
import { Kernel, generateMathStr } from '../lib/kernels';

function getWeightColors(weight: number) {
  if (weight < 0) return "text-red-400 bg-red-950/40 border-red-900/50";
  if (weight > 0) return "text-cyan-400 bg-cyan-950/40 border-cyan-900/50";
  return "text-gray-500 bg-gray-900/40 border-gray-800";
}

function getSignalInterpretation(sum: number, kernel: Kernel): string {
  if (kernel.category === 'Edge') {
    if (sum === 0) return "Uniform region (No change detected).";
    if (Math.abs(sum) < 30) return "Weak gradient. Barely any change in brightness.";
    if (sum > 0) return "Strong positive gradient! Brightness is rapidly increasing in the direction of the kernel.";
    return "Strong negative gradient! Brightness is rapidly decreasing in the direction of the kernel.";
  }
  if (kernel.category === 'Blur') {
     return `Averaged pixel value. High frequencies and sharp edges are smoothed out.`;
  }
  return "Region processed via matrix weights.";
}

export default function ConvolutionVisualizer({ patch, kernel, onKernelChange }: { patch: number[][][], kernel: Kernel, onKernelChange?: (k: Kernel) => void }) {
  const kSize = kernel.matrix.length;

  if (!patch || patch.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center text-gray-500 h-full text-center p-8">
        <div className="w-16 h-16 border-2 border-dashed border-gray-600 rounded-lg mb-4 animate-pulse shrink-0"></div>
        <p>Hover over the input image to see live mathematical calculations.</p>
      </div>
    );
  }

  // Calculate sum for red channel for demonstration purpose
  let sumR = 0;
  // Let's also calculate basic gradients for the 1D graph (middle row for X edges)
  const middleRow = patch[Math.floor(kSize/2)] || patch[0];
  const brightnessGraph = middleRow.map(p => p[0]);

  for (let y = 0; y < kSize; y++) {
    for (let x = 0; x < kSize; x++) {
      if (patch[y] && patch[y][x]) {
        sumR += patch[y][x][0] * kernel.matrix[y][x];
      }
    }
  }
  
  const divisor = kernel.divisor || 1;
  const offset = kernel.offset || 0;
  
  // The raw sum (before abs and clipping) to show negative/positive semantics
  const rawSum = (sumR / divisor);
  
  let finalVal = rawSum + offset;
  if (kernel.category === 'Edge') finalVal = Math.abs(finalVal);
  finalVal = Math.min(Math.max(Math.floor(finalVal), 0), 255);

  const handleKernelEdit = (y: number, x: number, val: string) => {
    if (!onKernelChange) return;
    const num = isNaN(parseFloat(val)) ? 0 : parseFloat(val);
    const newMatrix = kernel.matrix.map((row, i) => 
      row.map((col, j) => (i === y && j === x ? num : col))
    );
    const newName = kernel.name.includes('(Custom)') ? kernel.name : `${kernel.name} (Custom)`;
    
    let description = kernel.description;
    onKernelChange({
      ...kernel,
      name: newName,
      matrix: newMatrix,
      description,
      mathStr: generateMathStr(newMatrix, kernel.divisor),
    });
  };

  return (
    <div className="flex flex-col w-full max-w-4xl gap-8 pb-12">
      
      {/* 1D Brightness Profile - Game Changer feature */}
      <div className="glass-panel p-5 w-full flex flex-col gap-2">
        <div className="flex justify-between items-end">
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest">1D Brightness Profile (Middle Row)</h3>
          <span className="text-[10px] text-gray-500 font-mono text-right max-w-[200px]">How does brightness change across the X-axis?</span>
        </div>
        <div className="flex items-end h-16 w-full gap-1 border-b border-l border-white/10 pt-2 pb-0 pl-1">
          {brightnessGraph.map((val, i) => (
             <motion.div 
               key={`bar-${i}`}
               className="bg-white/30 rounded-t-sm w-full relative group"
               initial={{ height: 0 }}
               animate={{ height: `${(val / 255) * 100}%` }}
               transition={{ type: "spring", bounce: 0, duration: 0.3 }}
             >
                <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-xs font-mono opacity-0 group-hover:opacity-100 transition-opacity">
                  {val}
                </div>
             </motion.div>
          ))}
        </div>
      </div>

      <div className="flex flex-col lg:flex-row justify-between items-start w-full gap-8">
        {/* Source Patch */}
        <div className="flex-1 w-full max-w-[280px]">
          <h3 className="text-center font-mono text-xs text-gray-400 mb-4 tracking-wider uppercase">Input Region (3x3)</h3>
          <div 
            className="grid gap-2 p-4 glass-panel mx-auto bg-gradient-to-br from-white/10 to-transparent"
            style={{ gridTemplateColumns: `repeat(${kSize}, minmax(0, 1fr))` }}
          >
            {patch.map((row, y) => 
               row.map((pixel, x) => (
                 <div key={`${y}-${x}`} className="w-12 h-12 md:w-14 md:h-14 flex items-center justify-center bg-black/40 border border-white/5 rounded-md font-mono text-sm shadow-inner relative overflow-hidden group">
                   <div 
                     className="absolute inset-0 bg-white z-0 transition-opacity"
                     style={{ opacity: pixel[0] / 255 }} 
                   />
                   <span className={`relative z-10 font-bold ${pixel[0] > 128 ? 'text-black drop-shadow-md' : 'text-white'}`}>{pixel[0]}</span>
                 </div>
               ))
            )}
          </div>
        </div>

        <div className="hidden lg:flex flex-col items-center justify-center text-3xl font-light text-primary/50 self-center">
           <div>×</div>
        </div>

        {/* Kernel */}
        <div className="flex-1 w-full flex flex-col items-center max-w-[280px]">
          <h3 className="text-center font-mono text-xs mb-4 flex flex-col items-center gap-1 text-primary">
            <span className="uppercase tracking-wider">{kernel.name} Weights</span>
          </h3>
          <div className="relative">
             <div 
               className="grid gap-2 p-4 glass-panel border-primary/20 bg-primary/5 relative z-10"
               style={{ gridTemplateColumns: `repeat(${kSize}, minmax(0, 1fr))` }}
             >
               {kernel.matrix.map((row, y) => 
                  row.map((val, x) => {
                    const colorClasses = getWeightColors(val);
                    return (
                    <motion.input 
                      type="number"
                      key={`k-${y}-${x}`} 
                      className={`w-12 h-12 md:w-14 md:h-14 flex items-center justify-center rounded-md font-mono text-sm md:text-base text-center outline-none border transition-colors ${colorClasses}`}
                      value={val}
                      onChange={(e) => handleKernelEdit(y, x, e.target.value)}
                      whileHover={{ scale: 1.05 }}
                      whileFocus={{ scale: 1.1 }}
                    />
                  )})
               )}
             </div>
             
             {/* Directional Hints for Edge Kernels */}
             {kernel.category === 'Edge' && kernel.matrix[0][0] !== kernel.matrix[0][kSize-1] && (
               <div className="absolute -bottom-8 left-0 right-0 flex justify-between text-[10px] font-bold tracking-widest px-2">
                 <span className="text-red-400">← NEGATIVE</span>
                 <span className="text-cyan-400">POSITIVE →</span>
               </div>
             )}
          </div>
        </div>
      </div>

      {/* Output Interpretation Layer */}
      <motion.div 
        className="w-full glass-panel p-6 flex flex-col gap-6 relative overflow-hidden"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {/* Decorative Background glow based on sign */}
        <div className={`absolute top-0 right-0 w-64 h-64 blur-[100px] opacity-20 pointer-events-none transition-colors duration-500 ${
          rawSum > 10 ? 'bg-cyan-500' : rawSum < -10 ? 'bg-red-500' : 'bg-gray-500'
        }`} />

        <div>
          <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1">Visual Interpretation</h3>
          <p className="text-white md:text-lg font-medium">
             {getSignalInterpretation(rawSum, kernel)}
          </p>
        </div>

        <div className="space-y-4 font-mono text-sm border-t border-white/5 pt-6">
          <h3 className="text-xs text-gray-500 uppercase tracking-widest mb-2 font-sans font-bold">Mechanical Computation</h3>
          <div className="flex flex-wrap gap-2 text-gray-400 max-h-32 overflow-y-auto pr-2 pb-2">
             {patch.map((row, y) => 
               row.map((pixel, x) => {
                 const weight = kernel.matrix[y]?.[x] ?? 0;
                 if (weight === 0) return null;
                 const isNeg = weight < 0;
                 const product = pixel[0] * weight;
                 return (
                   <span key={`calc-${y}-${x}`} className={`px-2 py-1 rounded border border-white/5 ${isNeg ? 'bg-red-950/30' : 'bg-cyan-950/30'}`}>
                     {pixel[0]}<span className="text-gray-600 mx-1">×</span><span className={isNeg ? 'text-red-400' : 'text-cyan-400'}>{weight}</span>
                     <span className="text-gray-600 mx-1">=</span>
                     <span className="text-white">{product}</span>
                   </span>
                 );
               })
             )}
          </div>
          
          <div className="bg-black/30 p-4 rounded-lg flex flex-col md:flex-row md:items-center justify-between gap-4 border border-white/5">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-gray-400">
                <span>Raw Sum (Gradient):</span>
                <span className={`font-bold ${rawSum > 0 ? 'text-cyan-400' : rawSum < 0 ? 'text-red-400' : 'text-gray-400'}`}>
                  {rawSum.toFixed(1)}
                </span>
              </div>
              {(kernel.divisor && kernel.divisor !== 1 || kernel.offset) && (
                <div className="flex items-center gap-4 text-gray-500 text-xs mt-1">
                  {kernel.divisor && <span>÷ {kernel.divisor}</span>}
                  {kernel.offset && <span>+ {kernel.offset} (offset)</span>}
                  {kernel.category === 'Edge' && <span>| Absolute value used for display |</span>}
                </div>
              )}
            </div>

            <div className="flex items-center gap-4 text-xl font-bold bg-white/5 px-4 py-3 rounded-xl border border-white/10 shrink-0">
              <span className="text-gray-400 font-normal font-sans text-sm tracking-wider uppercase">Final Pixel</span>
              <div className="flex items-center gap-3">
                <div 
                  className="w-10 h-10 rounded-md border border-white/20 shadow-[0_0_15px_rgba(255,255,255,0.1)] transition-colors duration-200" 
                  style={{ backgroundColor: `rgb(${finalVal}, ${finalVal}, ${finalVal})` }}
                />
                <span className="text-white text-2xl">{finalVal}</span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
