import React, { useEffect, useRef, useState } from 'react';
import { ThreeEngine } from './Engine/ThreeEngine';
import { Serializer } from './Utils/Serializer';
import Sidebar from './Sidebar';
import './index.css';

function App() {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const serializerRef = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [selection, setSelection] = useState(null);

  useEffect(() => {
    if (canvasRef.current && !engineRef.current) {
        engineRef.current = new ThreeEngine(canvasRef.current);
      
      engineRef.current.onSelectionChanged = (data) => {
          setSelection(data);
      };
      
      serializerRef.current = new Serializer(engineRef.current);
      setLoaded(true);
      
      
      setTimeout(() => {
          if(engineRef.current) {
               const demo = {
                   board: { width: 100, height: 80, thickness: 1.6 },
                   components: []
               };
               
               
               for(let i=0; i<50; i++) {
                   demo.components.push({
                       id: `pad_${i}`,
                       type: 'pad_rect',
                       pos: [(Math.random()-0.5)*80, (Math.random()-0.5)*60, 0],
                       size: [2, 3],
                       rot: (Math.random() < 0.5 ? 0 : 1.57)
                   });
               }
               
               for(let i=0; i<5; i++) {
                   const x = (Math.random()-0.5)*40;
                   const y = (Math.random()-0.5)*30;
                   demo.components.push({
                       id: `trace_${i}`,
                       type: 'trace',
                       points: [[x, y], [x+10, y], [x+10, y+10]],
                       width: 0.5
                   });
               }
               
               serializerRef.current.deserialize(JSON.stringify(demo));
          }
      }, 500);
    }

    return () => {
      if (engineRef.current) {
        engineRef.current.dispose();
        engineRef.current = null;
      }
    };
  }, []);

  const handleAddPad = () => engineRef.current?.addPad();
  const handleAddTrace = () => engineRef.current?.addTrace();
  const handleClear = () => engineRef.current?.clear();
  
  const handleExport = () => {
      if (serializerRef.current) {
          const json = serializerRef.current.serialize();
          const blob = new Blob([json], {type: "application/json"});
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = "pcb_design.json";
          a.click();
      }
  };
  
  const handleImport = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event) => {
          try {
              if (serializerRef.current) {
                  serializerRef.current.deserialize(event.target.result);
              }
          } catch(err) {
              console.error("Invalid JSON", err);
          }
      };
      reader.readAsText(file);
  };

  return (
    <div className="app-container">
      <Sidebar 
        onAddPad={handleAddPad} 
        onAddTrace={handleAddTrace} 
        onClear={handleClear}
        onExport={handleExport}
        onImport={handleImport}
        selection={selection}
      />
      <div className="canvas-container">
        <canvas ref={canvasRef} />
      </div>
    </div>
  );
}

export default App;
