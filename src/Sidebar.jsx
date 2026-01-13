import React, { useState } from 'react';

const Sidebar = ({ onAddPad, onAddTrace, onClear, onExport, onImport, selection }) => {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <>
      <button 
        className={`sidebar-toggle ${!collapsed ? 'hidden' : ''}`}
        onClick={() => setCollapsed(false)}
        title="Show Menu"
      >
        ☰
      </button>
      
      <div className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-header">
          <div>
            <h2>PCB Viewer</h2>
            <div className="subtitle">High-Performance 3D Editor</div>
          </div>
          <button 
            className="close-btn" 
            onClick={() => setCollapsed(true)}
            title="Hide Menu"
          >
            ✕
          </button>
        </div>
        
        <div className="controls-grid">
          <button onClick={onAddPad} className="btn-primary">Add Pad</button>
          <button onClick={onAddTrace}>Add Trace</button>
        </div>
        
        <button onClick={onClear} className="btn-danger btn-full">Clear Board</button>
        
        <hr />
        
        <div className="controls-grid">
          <button onClick={onExport}>Export</button>
          <label className="button-label">
            Import
            <input type="file" onChange={onImport} style={{display: 'none'}} />
          </label>
        </div>
        
        <hr />
        
        <div>
          <div className="subtitle" style={{marginBottom: '10px'}}>Inspector</div>
          <div className="info-panel">
              {selection ? (
                  <>
                      <div className="info-item"><span>Type</span> <span>{selection.type}</span></div>
                      <div className="info-item"><span>ID</span> <span>{selection.id || 'N/A'}</span></div>
                      <div className="info-item"><span>Pos</span> <span>{selection.x}, {selection.y}</span></div>
                      <div className="info-item"><span>Area</span> <span>{selection.area}</span></div>
                  </>
              ) : (
                  <div style={{color: '#666', textAlign: 'center', padding: '10px'}}>
                      Select a component
                  </div>
              )}
          </div>
        </div>
        
        <div className="shortcuts">
          <b>Controls:</b><br/>
          • Left Click: Select<br/>
          • Right Click: Orbit<br/>
          • Wheel: Zoom<br/>
          • G/T/R/S keys: Shortcuts (Todo)
        </div>
      </div>
    </>
  );
};

export default Sidebar;
