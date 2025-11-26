import './App.css';
import { VolumeViewer } from './components/VolumeViewer';

function App() {
  return (
    <div className="app">
      <VolumeViewer nrrdUrl="/heavy-welk-shell.nrrd" />
    </div>
  );
}

export default App;
