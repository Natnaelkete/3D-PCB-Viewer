import * as THREE from 'three';
import { PadManager } from '../Primitives/Pad';
import { TraceManager } from '../Primitives/Trace';
import { HoleManager } from '../Primitives/Hole';
import { RaycasterHandler } from '../Interactions/Raycaster';
import { ControlsManager } from '../Interactions/Controls';

export class ThreeEngine {
    constructor(canvas) {
        this.canvas = canvas;
        this.onSelectionChanged = null;
        
        this.scene = new THREE.Scene();

        const { width, height } = canvas.getBoundingClientRect();
        this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
        this.camera.position.set(0, 100, 100);
        this.camera.lookAt(0, 0, 0);

        this.renderer = new THREE.WebGLRenderer({
            canvas: canvas,
            alpha: true,
            antialias: true,
            powerPreference: 'high-performance'
        });
        this.renderer.setPixelRatio(window.devicePixelRatio); // Fix blurry rendering
        this.renderer.setSize(width, height, false);
        this.renderer.shadowMap.enabled = true;

        this.renderer.setClearColor(0x000000, 0); 

        const ambientLight = new THREE.AmbientLight(0xffffff, 1.0); 
        this.scene.add(ambientLight);

        const dirLight = new THREE.DirectionalLight(0xffffff, 1.5); 
        dirLight.position.set(50, 100, 50);
        this.scene.add(dirLight);
        
        // Helpers
        const gridHelper = new THREE.GridHelper(200, 20, 0x444444, 0x222222);
        this.scene.add(gridHelper);
        
        const axesHelper = new THREE.AxesHelper(10);
        this.scene.add(axesHelper);

        this.boardGroup = new THREE.Group();
        this.boardGroup.rotation.x = -Math.PI / 2; 
        this.scene.add(this.boardGroup);

        this.topLayer = new THREE.Group();
        this.topLayer.position.z = 0.01; 
        this.boardGroup.add(this.topLayer);

        this.bottomLayer = new THREE.Group();
        this.bottomLayer.position.z = -0.01;
        this.bottomLayer.rotation.x = Math.PI;
        this.boardGroup.add(this.bottomLayer);

        this.initBoard();
        
        this.padManager = new PadManager(this.scene);
        this.padManager.addTo(this.topLayer);
        
        this.traceManager = new TraceManager();
        this.traceManager.addTo(this.topLayer);
        
        this.holeManager = new HoleManager(this.scene);
        this.holeManager.addTo(this.boardGroup); 
        
        this.controls = new ControlsManager(this);
        this.raycaster = new RaycasterHandler(this);
        
        this.raycaster.onSelect = (object, instanceId) => {
             // Notify Sidebar
             if (this.onSelectionChanged) {
                 this.reportSelection(object, instanceId);
             }

             if (object && instanceId !== -1 && object.isInstancedMesh) {
                 this.attachControlsToInstance(object, instanceId);
             } else if (object && !object.isInstancedMesh) {
                 this.controls.attach(object);
             } else {
                 this.controls.attach(null);
             }
        };
        
        // Listen to control changes to update sidebar + instances
        this.controls.transform.addEventListener('change', () => {
             // If driving instance
             if (this.controls.transform.object === this.dummyParam) {
                 const id = this.raycaster.selectedInstanceId;
                 if (id !== -1) {
                    this.dummyParam.updateMatrix();
                    this.padManager.updateMatrixAt(id, this.dummyParam.matrix);
                    
                    // Update sidebar live
                    this.reportSelection(this.padManager.mesh, id);
                 }
             } else if (this.controls.transform.object) {
                 // Trace move
                 this.reportSelection(this.controls.transform.object, -1);
             }
        });

        this.resizeObserver = new ResizeObserver(() => this.onResize());
        this.resizeObserver.observe(canvas.parentElement); // Observe container

        this.animate = this.animate.bind(this);
        this.animate();
        console.log('ThreeEngine Initialized');
    }

    reportSelection(object, instanceId) {
        if (!object) {
            this.onSelectionChanged(null);
            return;
        }
        
        let info = { type: 'Unknown', x: 0, y: 0, area: 0 };
        
        if (object.isInstancedMesh && instanceId !== -1) {
            // It's a pad
             const mat = new THREE.Matrix4();
             object.getMatrixAt(instanceId, mat);
             const pos = new THREE.Vector3();
             const scale = new THREE.Vector3();
             const quat = new THREE.Quaternion();
             mat.decompose(pos, quat, scale);
             
             info.type = 'Pad';
             info.x = pos.x.toFixed(2);
             info.y = pos.y.toFixed(2); 
             
             info.area = (scale.x * scale.y).toFixed(2);
             
             // Get ID
             const data = this.padManager.getPadData(instanceId);
             if (data) {
                 info.id = data.id;
             } else {
                 info.id = `Instance_${instanceId}`;
             }

        } else {
            // Trace
            info.type = 'Trace';
            info.id = object.userData.id || 'N/A';
            
            // Calculate Center from Geometry
            if (object.geometry) {
                object.geometry.computeBoundingBox();
                const center = new THREE.Vector3();
                object.geometry.boundingBox.getCenter(center);
                center.add(object.position);
                
                info.x = center.x.toFixed(2);
                info.y = center.y.toFixed(2);
            } else {
                info.x = object.position.x.toFixed(2);
                info.y = object.position.y.toFixed(2);
            }

            // Approximate Area
            if (object.userData && object.userData.width && object.userData.points) {
                // Length roughly * width
                let len = 0;
                const pts = object.userData.points;
                for(let i=0; i<pts.length-1; i++) {
                    const dx = pts[i+1][0] - pts[i][0];
                    const dy = pts[i+1][1] - pts[i][1];
                    len += Math.sqrt(dx*dx + dy*dy);
                }
                info.area = (len * object.userData.width).toFixed(2);
            } else {
                 info.area = "N/A";
            }
        }
        
        this.onSelectionChanged(info);
    }

    // ... initBoard unchanged ...
    initBoard() {
        // ... (keep existing)
        const width = 100;
        const height = 80;
        const thickness = 1.6;

        const geometry = new THREE.BoxGeometry(width, height, thickness);
        const material = new THREE.MeshStandardMaterial({ 
            color: 0x5c4033, 
            roughness: 0.8,
            metalness: 0.1
        });

        this.boardMesh = new THREE.Mesh(geometry, material);
        this.boardGroup.add(this.boardMesh);
        
        this.topLayer.position.z = thickness / 2 + 0.01; 
        this.bottomLayer.position.z = -thickness / 2 - 0.01;
    }

    attachControlsToInstance(mesh, instanceId) {
        if (!this.dummyParam) {
            this.dummyParam = new THREE.Object3D();
            this.scene.add(this.dummyParam); 
        }
        
        mesh.getMatrixAt(instanceId, this.dummyParam.matrix);
        this.dummyParam.matrix.decompose(this.dummyParam.position, this.dummyParam.quaternion, this.dummyParam.scale);
        
        if (this.dummyParam.parent !== this.topLayer) {
            this.topLayer.add(this.dummyParam);
        }
    
        this.controls.attach(this.dummyParam);
    }
    
    // ... animate/resize unchanged ...

    onResize() {
        if (!this.canvas) return;
        // Check container dimensions instead of canvas to avoid lag
        const { width, height } = this.canvas.parentElement.getBoundingClientRect(); 
        
        if (this.camera.aspect !== width / height || this.renderer.domElement.width !== width * window.devicePixelRatio) {
            this.camera.aspect = width / height;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(width, height, false);
        }
    }

    animate() {
        this.rafId = requestAnimationFrame(this.animate);
        
        const time = performance.now() / 1000;
        if (this.padManager && this.padManager.mesh.material.uniforms) {
            this.padManager.mesh.material.uniforms.uTime.value = time;
        }
        
        this.controls.update();
        this.renderer.render(this.scene, this.camera);
    }

    // API
    addPad(x,y) { // Updated to accept coords
        const bx = x !== undefined ? x : (Math.random() - 0.5) * 80;
        const by = y !== undefined ? y : (Math.random() - 0.5) * 60;
        this.padManager.addPad(`pad_${Date.now()}_${Math.random()}`, bx, by, 0, 5, 5);
        this.holeManager.addHole(bx+2, by+2, 0.5); // Add dummy hole for demo
    }
    
    addTrace() { /* ... */
        const x1 = (Math.random() - 0.5) * 80;
        const y1 = (Math.random() - 0.5) * 60;
        const x2 = x1 + (Math.random() - 0.5) * 20;
        const y2 = y1 + (Math.random() - 0.5) * 20;
        this.traceManager.addTrace(`trace_${Date.now()}`, [[x1,y1], [x2,y2]], 0.5, 0);
    }
    
    clear() {
        this.padManager.clear();
        this.traceManager.clear();
        this.holeManager.clear(); // Added
        this.raycaster.clearSelection();
    }

    dispose() {
        cancelAnimationFrame(this.rafId);
        if (this.resizeObserver) this.resizeObserver.disconnect();
        
        this.scene.traverse((object) => {
            if (object.isMesh) {
                if (object.geometry) object.geometry.dispose();
                if (object.material) {
                    if (Array.isArray(object.material)) {
                        object.material.forEach(m => m.dispose());
                    } else {
                        object.material.dispose();
                    }
                }
            }
        });
        
        this.renderer.dispose();
        console.log('ThreeEngine Disposed');
    }
}
