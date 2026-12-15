import { useNavigate } from 'react-router';
import { MatrixRain } from '../components/MatrixRain';
import { usePageTitle } from '../hooks/usePageTitle';

export default function Start() {
  const navigate = useNavigate();
  usePageTitle();

  const handleStart = () => {
    navigate('/home');
  };

  return (
    <div className="min-h-screen bg-black text-[#00ff00] relative overflow-hidden flex items-center justify-center">
      <MatrixRain />

      <h1 className="sr-only">Asmit Sharma — SOC Analyst portfolio</h1>

      <button
        onClick={handleStart}
        className="font-terminal relative z-10 text-6xl md:text-8xl cursor-pointer hover:text-[#00ff00] transition-colors animate-pulse border-none bg-transparent"
      >
        START_
      </button>

      {/* Scanline effect */}
      <div
        className="fixed inset-0 pointer-events-none z-20 bg-gradient-to-b from-transparent via-[#00ff00]/5 to-transparent opacity-30"
        aria-hidden="true"
        style={{
          animation: 'scan 8s linear infinite'
        }}
      />
    </div>
  );
}
