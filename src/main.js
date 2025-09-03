import * as THREE from 'three';
import { physics } from './physics.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// متغيرات حالة المحاكاة
let previousTime = performance.now();
let isLaunched = false;
let isCollided = false;
let particles;
const particleCount = 500;
let rocket;
let sky;
let city;
let launchPad;
const launchPadHeigh = 6.4;
let rocketSound;
let explosionSound;
const loader = new GLTFLoader();
const cameraOffset = new THREE.Vector3(0, 10, 20);
let flameParticles;
const flameParticleCount = 200;
let flameMaterial;
let flameGeometry;
let smokeParticles;
const smokeParticleCount = 500;
let smokeMaterial;
let smokeGeometry;

// ربط عناصر واجهة المستخدم
const uiPanel = document.getElementById('ui-panel');
const physicsPanel = document.getElementById('physics-stats');
const launchButton = document.getElementById('launchButton');

const launchCaseSelect = document.getElementById('launchCase');
const velocitySlider = document.getElementById('velocitySlider');
const thetaSlider = document.getElementById('thetaSlider');
const phiSlider = document.getElementById('phiSlider');
const heightSlider = document.getElementById('heightSlider');

// عناصر التحكم الجديدة
const dryMassSlider = document.getElementById('dryMassSlider');
const fuelMassSlider = document.getElementById('fuelMassSlider');
const exhaustVelocitySlider = document.getElementById('exhaustVelocitySlider');
const burnTimeSlider = document.getElementById('burnTimeSlider');
const dragCoefficientSlider = document.getElementById('dragCoefficientSlider');
const rocketAreaSlider = document.getElementById('rocketAreaSlider');
const windVelocityXSlider = document.getElementById('windVelocityXSlider');
const windVelocityYSlider = document.getElementById('windVelocityYSlider');
const windVelocityZSlider = document.getElementById('windVelocityZSlider');


// 1. إعداد المشهد الأساسي (Scene, Camera, Renderer)
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const initialCameraPosition = new THREE.Vector3(0, 10, 50);
camera.position.copy(initialCameraPosition);

const listener = new THREE.AudioListener();
camera.add(listener);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);
renderer.sortObjects = false;

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.screenSpacePanning = false;
controls.maxPolarAngle = Math.PI / 2;
controls.listenToKeyEvents(window);

// 2. إضافة الأضواء
const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
directionalLight.position.set(5, 10, 7);
scene.add(directionalLight);

// 3. تحميل النماذج
loader.load(
    './models/v2_rocket.glb',
    function (gltf) {
        rocket = gltf.scene;
        scene.add(rocket);
        rocket.scale.set(0.5, 0.5, 0.5);
        rocket.position.y = launchPadHeigh;
        if (rocketSound) {
            rocket.add(rocketSound);
        }
        console.log('Rocket model loaded successfully!');
    }, undefined,
    function (error) {
        console.error('Error loading rocket model', error);
    }
);

loader.load(
    './models/ccity_building_set_1.glb',
    function (gltf) {
        city = gltf.scene;
        scene.add(city);
        city.scale.set(0.1, 0.1, 0.1);
        city.position.y = 0;
        console.log('City model loaded successfully!');
    }, undefined,
    function (error) {
        console.error('Error loading city model', error);
    }
);

loader.load(
    './models/night_sky_visible_spectrum_monochromatic.glb',
    function (gltf) {
        sky = gltf.scene;
        scene.add(sky);
        sky.scale.set(60, 51, 56);
        console.log('Sky model loaded successfully!');
    }, undefined,
    function (error) {
        console.error('Error loading sky model', error);
    }
);

loader.load(
    './models/building_platform.glb',
    function (gltf) {
        launchPad = gltf.scene;
        scene.add(launchPad);
        launchPad.scale.set(0.7, 0.7, 0.7);
        launchPad.position.y = 2;
        console.log('Launch pad model loaded successfully!');
    }, undefined,
    function (error) {
        console.error('Error loading launch pad model', error);
    }
);

// 4. تحميل الأصوات
const audioLoader = new THREE.AudioLoader();

audioLoader.load('./Sounds/rocket-launch.mp3', function (buffer) {
    rocketSound = new THREE.PositionalAudio(listener);
    rocketSound.setBuffer(buffer);
    rocketSound.setLoop(true);
    rocketSound.setVolume(1);
    rocketSound.setRefDistance(10);
    console.log('Rocket sound loaded successfully!');
});

audioLoader.load('./Sounds/huge-explosion5.mp3', function (buffer) {
    explosionSound = new THREE.PositionalAudio(listener);
    explosionSound.setBuffer(buffer);
    explosionSound.setVolume(100);
    explosionSound.setRefDistance(20);
});

// 5. أنظمة الجسيمات
const particleGeometry = new THREE.BufferGeometry();
const positions = [];
const colors = [];
const particleMaterial = new THREE.PointsMaterial({
    size: 0.5,
    vertexColors: true,
    blending: THREE.AdditiveBlending,
    transparent: true,
    opacity: 0
});
for (let i = 0; i < particleCount; i++) {
    positions.push(0, 0, 0);
    const color = new THREE.Color();
    color.setHSL(0.1 + 0.1 * (Math.random() - 0.5), 1, 0.5);
    colors.push(color.r, color.g, color.b);
}
particleGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
particleGeometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
particles = new THREE.Points(particleGeometry, particleMaterial);
scene.add(particles);

flameGeometry = new THREE.BufferGeometry();
const flamePositions = [];
const flameColors = [];
const flameSizes = [];
for (let i = 0; i < flameParticleCount; i++) {
    flamePositions.push(0, 0, 0);
    const color = new THREE.Color();
    color.setHSL(0.05 + 0.1 * Math.random(), 1, 0.5 + 0.3 * Math.random());
    flameColors.push(color.r, color.g, color.b);
    flameSizes.push(0.5 + Math.random() * 0.5);
}
flameGeometry.setAttribute('position', new THREE.Float32BufferAttribute(flamePositions, 3));
flameGeometry.setAttribute('color', new THREE.Float32BufferAttribute(flameColors, 3));
flameGeometry.setAttribute('size', new THREE.Float32BufferAttribute(flameSizes, 1));
flameMaterial = new THREE.PointsMaterial({
    vertexColors: true,
    size: 0.1,
    transparent: true,
    blending: THREE.AdditiveBlending,
    opacity: 1,
    depthWrite: false,
    depthTest: false
});
flameParticles = new THREE.Points(flameGeometry, flameMaterial);
scene.add(flameParticles);
flameParticles.visible = false;

smokeGeometry = new THREE.BufferGeometry();
const smokePositions = [];
const smokeColors = [];
const smokeSizes = [];
for (let i = 0; i < smokeParticleCount; i++) {
    smokePositions.push(0, 0, 0);
    const color = new THREE.Color();
    color.setHSL(0, 0, 0.6 + Math.random() * 0.3);
    smokeColors.push(color.r, color.g, color.b);
    smokeSizes.push(2 + Math.random() * 3);
}
smokeGeometry.setAttribute('position', new THREE.Float32BufferAttribute(smokePositions, 3));
smokeGeometry.setAttribute('color', new THREE.Float32BufferAttribute(smokeColors, 3));
smokeGeometry.setAttribute('size', new THREE.Float32BufferAttribute(smokeSizes, 1));
smokeMaterial = new THREE.PointsMaterial({
    vertexColors: true,
    size: 2,
    transparent: true,
    blending: THREE.NormalBlending,
    opacity: 0.7,
    depthWrite: false,
    depthTest: false
});
smokeParticles = new THREE.Points(smokeGeometry, smokeMaterial);
scene.add(smokeParticles);
smokeParticles.visible = false;

// 6. منطق واجهة المستخدم والإطلاق
launchButton.addEventListener('click', () => {
    isLaunched = true;
    controls.enabled = false;

    uiPanel.classList.add('hidden');
    physicsPanel.classList.remove('hidden');

    const launchCase = launchCaseSelect.value;
    const launchVelocity = parseFloat(velocitySlider.value);
    const launchAngleTheta = (parseFloat(thetaSlider.value) * Math.PI) / 180;
    const launchAnglePhi = (parseFloat(phiSlider.value) * Math.PI) / 180;
    const launchHeight = parseFloat(heightSlider.value);
    const finallaunchPadHeigh = launchPadHeigh + launchHeight;

    // قراءة القيم الجديدة من الواجهة وتمريرها إلى كلاس الفيزياء
    const newConfig = {
        dryMass: parseFloat(dryMassSlider.value),
        fuelMass: parseFloat(fuelMassSlider.value),
        exhaustVelocity: parseFloat(exhaustVelocitySlider.value),
        burnTime: parseFloat(burnTimeSlider.value),
        dragCoefficient: parseFloat(dragCoefficientSlider.value),
        rocketArea: parseFloat(rocketAreaSlider.value),
        windVelocityX: parseFloat(windVelocityXSlider.value),
        windVelocityY: parseFloat(windVelocityYSlider.value),
        windVelocityZ: parseFloat(windVelocityZSlider.value),
    };

    physics.setPhysicsConfig(newConfig);
    physics.reset();
    physics.setLaunchConditions(launchCase, launchVelocity, launchAngleTheta, launchAnglePhi, finallaunchPadHeigh);

    rocket.position.copy(physics.position);
    rocket.visible = true;

    if (rocketSound) {
        if (rocket) {
            rocket.add(rocketSound);
        }
        rocketSound.play();
    }

    flameParticles.visible = true;
    flameMaterial.opacity = 1;
    createFlame(physics.position, new THREE.Vector3(0, 1, 0).applyQuaternion(rocket.quaternion));

    smokeParticles.visible = true;
    smokeMaterial.opacity = 1;
    createSmoke(physics.position, new THREE.Vector3(0, 1, 0).applyQuaternion(rocket.quaternion));
});

// 7. حلقة التحديث (Animation Loop)
function animate(currentTime) {
    requestAnimationFrame(animate);

    if (isCollided) {
        controls.update();
    }

    const deltaTime = (currentTime - previousTime) / 1000;
    previousTime = currentTime;

    if (rocket) {
        if (isLaunched) {
            const result = physics.update(deltaTime);
            rocket.position.copy(result.position);

            camera.position.copy(rocket.position).add(cameraOffset);
            camera.lookAt(rocket.position);

            const accelVec = physics.getCurrentAccelerationVector();
            document.getElementById('heightVal').textContent = physics.position.y.toFixed(2);
            document.getElementById('velocityVal').textContent = physics.velocity.length().toFixed(2);
            document.getElementById('accelX').textContent = accelVec.x.toFixed(2);
            document.getElementById('accelY').textContent = accelVec.y.toFixed(2);
            document.getElementById('accelZ').textContent = accelVec.z.toFixed(2);
            document.getElementById('accelerationVal').textContent = accelVec.length().toFixed(2);
            document.getElementById('thrustVal').textContent = physics.thrustActive ? physics.thrust.toFixed(2) : 0;
            document.getElementById('fuelVal').textContent = physics.fuelMass.toFixed(2);

            const velocity = physics.velocity.clone().normalize();
            const upVector = new THREE.Vector3(0, 1, 0);
            const quaternion = new THREE.Quaternion().setFromUnitVectors(upVector, velocity);
            rocket.setRotationFromQuaternion(quaternion);

            const rocketCurrentDirection = new THREE.Vector3(0, 1, 0).applyQuaternion(rocket.quaternion);

            if (isLaunched && physics.thrustActive) {
                updateFlame(deltaTime, rocket.position, rocketCurrentDirection);
                updateSmoke(deltaTime, rocket.position, rocketCurrentDirection);
            } else if (!physics.thrustActive) {
                updateFlame(deltaTime, rocket.position, rocketCurrentDirection);
                updateSmoke(deltaTime, rocket.position, rocketCurrentDirection);
            }

            if (result.collided) {
                isLaunched = false;
                rocket.visible = false;
                flameParticles.visible = false;
                smokeParticles.visible = false;

                camera.position.copy(rocket.position).add(new THREE.Vector3(0, 10, 20));
                camera.lookAt(rocket.position);

                if (rocketSound) {
                    rocketSound.stop();
                }

                if (explosionSound) {
                    scene.add(explosionSound);
                    explosionSound.play();
                }
                createExplosion(rocket.position);


                setTimeout(() => {
                    window.simulationEnded();
                    resetToInitialState(); //
                }, 5000);

                return;
            }
        }
    }

    if (particles.material.opacity > 0) {
        updateExplosion(deltaTime);
    }

    renderer.render(scene, camera);
}

// 8. دالة إعادة تعيين الحالة الابتدائية
function resetToInitialState() {
    isLaunched = false;
    isCollided = false;
    controls.enabled = true;

    // إعادة الصاروخ إلى مكانه الأصلي وتدويره
    if (rocket) {
        rocket.position.set(0, launchPadHeigh, 0);
        rocket.rotation.set(0, 0, 0);
        rocket.visible = true;
    }

    // إعادة الكاميرا إلى مكانها الأصلي
    camera.position.copy(initialCameraPosition);
    camera.lookAt(new THREE.Vector3(0, 0, 0)); // جعل الكاميرا تنظر إلى المركز
}

// 9. دوال الجسيمات
function createExplosion(position) {
    particles.position.copy(position);
    particles.material.opacity = 1;

    const positions = particles.geometry.attributes.position.array;
    for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3;
        const speed = 5 * Math.random() + 2;
        positions[i3] = (Math.random() - 0.5) * speed;
        positions[i3 + 1] = Math.random() * speed;
        positions[i3 + 2] = (Math.random() - 0.5) * speed;
    }
    particles.geometry.attributes.position.needsUpdate = true;
}

function updateExplosion(deltaTime) {
    particles.material.opacity -= deltaTime * 0.5;
    if (particles.material.opacity < 0) {
        particles.material.opacity = 0;
        return;
    }

    const positions = particles.geometry.attributes.position.array;
    for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3;
        positions[i3 + 1] -= 9.8 * deltaTime;
    }
    particles.geometry.attributes.position.needsUpdate = true;
}

function createFlame(rocketPosition, thrustDirection) {
    const positions = flameGeometry.attributes.position.array;
    const offset = thrustDirection.clone().multiplyScalar(-0.5);

    for (let i = 0; i < flameParticleCount; i++) {
        const i3 = i * 3;
        positions[i3] = rocketPosition.x + offset.x + (Math.random() - 0.5) * 0.2;
        positions[i3 + 1] = rocketPosition.y + offset.y + (Math.random() - 0.5) * 0.2;
        positions[i3 + 2] = rocketPosition.z + offset.z + (Math.random() - 0.5) * 0.2;
    }
    flameGeometry.attributes.position.needsUpdate = true;
    flameParticles.userData.lifeTimes = Array.from({ length: flameParticleCount }, () => Math.random() * 1.0);
    flameParticles.userData.initialVelocities = [];
    for (let i = 0; i < flameParticleCount; i++) {
        const speed = 5 + Math.random() * 8;
        const randomOffset = new THREE.Vector3(
            (Math.random() - 0.5) * 0.5,
            (Math.random() - 0.5) * 0.5,
            (Math.random() - 0.5) * 0.5
        ).normalize().multiplyScalar(Math.random() * 0.5);
        flameParticles.userData.initialVelocities.push(
            thrustDirection.clone().negate().add(randomOffset).normalize().multiplyScalar(speed)
        );
    }
}

function updateFlame(deltaTime, rocketPosition, thrustDirection) {
    if (!flameParticles.visible || flameMaterial.opacity <= 0) return;
    const positions = flameGeometry.attributes.position.array;
    const lifeTimes = flameParticles.userData.lifeTimes;
    const initialVelocities = flameParticles.userData.initialVelocities;
    const offset = thrustDirection.clone().multiplyScalar(-0.5);

    for (let i = 0; i < flameParticleCount; i++) {
        const i3 = i * 3;
        lifeTimes[i] -= deltaTime;
        if (lifeTimes[i] <= 0) {
            lifeTimes[i] = 0.5 + Math.random() * 0.5;
            const speed = 5 + Math.random() * 8;
            const randomOffset = new THREE.Vector3(


                (Math.random() - 0.5) * 0.5,
                (Math.random() - 0.5) * 0.5,
                (Math.random() - 0.5) * 0.5
            ).normalize().multiplyScalar(Math.random() * 0.5);
            initialVelocities[i].copy(
                thrustDirection.clone().negate().add(randomOffset).normalize().multiplyScalar(speed)
            );
            positions[i3] = rocketPosition.x + offset.x + (Math.random() - 0.5) * 0.2;
            positions[i3 + 1] = rocketPosition.y + offset.y + (Math.random() - 0.5) * 0.2;
            positions[i3 + 2] = rocketPosition.z + offset.z + (Math.random() - 0.5) * 0.2;
        }
        positions[i3] += initialVelocities[i].x * deltaTime;
        positions[i3 + 1] += initialVelocities[i].y * deltaTime - 9.8 * deltaTime * 0.1;
        positions[i3 + 2] += initialVelocities[i].z * deltaTime;
    }
    flameGeometry.attributes.position.needsUpdate = true;

    if (!physics.thrustActive && flameMaterial.opacity > 0) {
        flameMaterial.opacity -= deltaTime * 1;
        if (flameMaterial.opacity <= 0) {
            flameMaterial.opacity = 0;
            flameParticles.visible = false;
        }
    }
}

function createSmoke(rocketPosition, thrustDirection) {
    const positions = smokeGeometry.attributes.position.array;
    const offset = thrustDirection.clone().multiplyScalar(-0.8);
    for (let i = 0; i < smokeParticleCount; i++) {
        const i3 = i * 3;
        positions[i3] = rocketPosition.x + offset.x + (Math.random() - 0.5) * 0.5;
        positions[i3 + 1] = rocketPosition.y + offset.y + (Math.random() - 0.5) * 0.5;
        positions[i3 + 2] = rocketPosition.z + offset.z + (Math.random() - 0.5) * 0.5;
    }
    smokeGeometry.attributes.position.needsUpdate = true;
    smokeParticles.userData.lifeTimes = Array.from({ length: smokeParticleCount }, () => Math.random() * 3.0 + 2.0);
    smokeParticles.userData.initialVelocities = [];
    for (let i = 0; i < smokeParticleCount; i++) {
        const speed = 1 + Math.random() * 2;
        const randomSpread = new THREE.Vector3(
            (Math.random() - 0.5) * 2,
            (Math.random() - 0.5) * 2,
            (Math.random() - 0.5) * 2
        ).normalize().multiplyScalar(Math.random() * 2.5);
        smokeParticles.userData.initialVelocities.push(
            thrustDirection.clone().negate().add(randomSpread).normalize().multiplyScalar(speed)
        );
    }
}

function updateSmoke(deltaTime, rocketPosition, thrustDirection) {
    if (!smokeParticles.visible || smokeMaterial.opacity <= 0) return;
    const positions = smokeGeometry.attributes.position.array;
    const lifeTimes = smokeParticles.userData.lifeTimes;
    const initialVelocities = smokeParticles.userData.initialVelocities;
    const offset = thrustDirection.clone().multiplyScalar(-0.8);
    for (let i = 0; i < smokeParticleCount; i++) {
        const i3 = i * 3;
        lifeTimes[i] -= deltaTime;
        if (lifeTimes[i] <= 0) {
            lifeTimes[i] = 2.0 + Math.random() * 3.0;
            const speed = 2 + Math.random() * 3;
            const randomSpread = new THREE.Vector3(
                (Math.random() - 0.5) * 1,
                (Math.random() - 0.5) * 1,
                (Math.random() - 0.5) * 1
            ).normalize().multiplyScalar(Math.random() * 1.5);
            initialVelocities[i].copy(
                thrustDirection.clone().negate().add(randomSpread).normalize().multiplyScalar(speed)
            );
            positions[i3] = rocketPosition.x + offset.x + (Math.random() - 0.5) * 0.5;
            positions[i3 + 1] = rocketPosition.y + offset.y + (Math.random() - 0.5) * 0.5;
            positions[i3 + 2] = rocketPosition.z + offset.z + (Math.random() - 0.5) * 0.5;
        }
        positions[i3] += initialVelocities[i].x * deltaTime;
        positions[i3 + 1] += initialVelocities[i].y * deltaTime - 9.8 * deltaTime * 0.05;
        positions[i3 + 2] += initialVelocities[i].z * deltaTime;
    }
    smokeGeometry.attributes.position.needsUpdate = true;
}

animate();


window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

window.simulationEnded = () => {
    uiPanel.classList.remove('hidden');
    physicsPanel.classList.add('hidden');
    isCollided = true;
};