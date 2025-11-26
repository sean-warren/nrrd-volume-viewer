import { useRef } from "react";
import "./App.css";

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  return (
    <div className="app">
      <canvas ref={canvasRef} className="canvas" />
    </div>
  );
}

export default App;
