import 'katex/dist/katex.min.css';
import { BlockMath } from 'react-katex';
import { motion } from 'motion/react';
import { Kernel } from '../lib/kernels';

export default function MathExplanationPanel({ kernel }: { kernel: Kernel }) {
  return (
    <motion.div 
      key={kernel.name}
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col gap-6"
    >
      <div>
        <h3 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-indigo-400">
          {kernel.name}
        </h3>
        <span className="text-xs px-2 py-0.5 rounded-full bg-primary/20 text-primary-200 mt-2 inline-block">
          {kernel.category} Filter
        </span>
      </div>

      <div className="glass p-4 rounded-xl text-sm leading-relaxed text-gray-300">
        {kernel.description}
      </div>

      <div className="grid grid-cols-1 gap-4">
        <div className="bg-primary/10 border border-primary/20 p-3 rounded-lg">
          <h4 className="text-[10px] font-bold text-primary uppercase tracking-widest mb-1">What it's looking for</h4>
          <p className="text-white text-sm font-medium">{kernel.lookingFor || "Specific spatial patterns"}</p>
        </div>
        <div className="bg-cyan-900/10 border border-cyan-500/20 p-3 rounded-lg">
          <h4 className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest mb-1">Mathematical Equivalent</h4>
          <p className="text-white text-sm font-medium font-mono">{kernel.derivativeAnalogy || "Specific mathematical transformation"}</p>
        </div>
      </div>

      <div className="space-y-2">
        <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Kernel Matrix</h4>
        <div className="bg-black/50 p-4 rounded-xl border border-white/5 overflow-x-auto text-[1.1rem]">
          {kernel.mathStr ? (
            <BlockMath math={`K = ${kernel.mathStr}`} />
          ) : (
            <div className="text-center text-gray-500 italic text-sm">No mathematical representation available.</div>
          )}
        </div>
      </div>

      <div className="space-y-4 pt-4 border-t border-white/10">
        <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-widest">How it works</h4>
        
        {kernel.category === 'Blur' && (
          <p className="text-sm text-gray-400">
            Blurring is essentially a local averaging operation. By taking the weighted average of neighboring pixels, high-frequency noise is suppressed, making the image smoother.
          </p>
        )}
        
        {kernel.category === 'Edge' && (
          <div className="space-y-3">
             <p className="text-sm text-gray-400">
               Edge detection works by approximating the spatial derivative of the image.
             </p>
             <div className="bg-black/50 p-2 rounded-lg border border-white/5 mx-auto max-w-fit">
               <BlockMath math={`G = \\sqrt{G_x^2 + G_y^2}`} />
             </div>
             <p className="text-sm text-gray-400 italic">
               The kernel matrix contains positive weights on one side and negative on the other, mathematically calculating the gradient (slope) of pixel intensities.
             </p>
          </div>
        )}

        {kernel.category === 'Sharpen' && (
          <p className="text-sm text-gray-400">
            Sharpening subtracts the surrounding pixels from the center pixel. Mathematically, it's equivalent to taking the original image and adding its Laplacian (2nd derivative) back to it, which amplifies edges.
          </p>
        )}
      </div>
    </motion.div>
  );
}
