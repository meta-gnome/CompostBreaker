import React from 'react';
import GameCanvas from './components/GameCanvas';

const App: React.FC = () => {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#1c1917] py-8 px-4 bg-[url('https://www.transparenttextures.com/patterns/black-felt.png')]">
      <div className="mb-2 text-center">
         {/* Decorative Title Area can go here */}
      </div>
      
      <GameCanvas />
      
      <div className="mt-6 text-[#8d6e63] text-sm text-center max-w-md opacity-60">
        <p className="font-bold mb-1">COMPOST BREAKER</p>
        <p>Break down the pile. Defeat the Rotten Bosses. Make Soil.</p>
      </div>
    </div>
  );
};

export default App;