import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';

export class ControlsManager {
    constructor(engine) {
        this.engine = engine;
        
        // OrbitControls
        this.orbit = new OrbitControls(engine.camera, engine.canvas);
        this.orbit.enableDamping = true;
        this.orbit.dampingFactor = 0.05;
        this.orbit.screenSpacePanning = false;
        this.orbit.minDistance = 10;
        this.orbit.maxDistance = 500;
        
        // TransformControls
        this.transform = new TransformControls(engine.camera, engine.canvas);
        this.transform.addEventListener('dragging-changed', (event) => {
            this.orbit.enabled = !event.value;
        });
        
        this.transform.showY = false;
        
        this.engine.scene.add(this.transform);
    }
    
    attach(object) {
        if (object) {
            this.transform.attach(object);
        } else {
            this.transform.detach();
        }
    }
    
    update() {
        this.orbit.update();
    }
}
