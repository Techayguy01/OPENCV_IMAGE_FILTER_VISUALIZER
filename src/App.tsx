/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import Hero from './components/Hero';
import Playground from './components/Playground';

export default function App() {
  const [view, setView] = useState<'hero' | 'playground'>('hero');

  return (
    <div className="min-h-screen w-full bg-[#030712] text-white selection:bg-primary/30">
      {view === 'hero' ? (
        <Hero onStart={() => setView('playground')} />
      ) : (
        <Playground onBack={() => setView('hero')} />
      )}
    </div>
  );
}
