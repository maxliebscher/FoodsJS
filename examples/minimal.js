import * as THREE from 'three/webgpu'
import { createPantry, buildFood, planFood } from '../src/index.js'

const renderer = new THREE.WebGPURenderer({ antialias: true, forceWebGL: true })
renderer.setSize(innerWidth, innerHeight)
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
document.body.append(renderer.domElement)
await renderer.init()

const scene = new THREE.Scene()
scene.background = new THREE.Color(0xd8d2c6)
const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, .01, 10)
camera.position.set(.35, .4, .65)
camera.lookAt(0, .03, 0)
const sun = new THREE.DirectionalLight(0xffecd0, 3.2)
sun.position.set(-1, 1.4, -.4)
scene.add(sun, new THREE.HemisphereLight(0xdfeaff, 0x9a7a5a, 1.4))

const pantry = createPantry()
pantry.setSun(sun.position, sun.color)
const loaf = buildFood(planFood('stollen', { seed: 1474, left: .6 }), { pantry })
scene.add(loaf.group)
renderer.render(scene, camera)
document.body.dataset.ready = 'true'

// Click to let a week pass.
let days = 0
addEventListener('click', () => { loaf.age({ days: days += 7, covered: true }); renderer.render(scene, camera) })
addEventListener('pagehide', () => { loaf.dispose(); pantry.dispose(); renderer.dispose() }, { once: true })
