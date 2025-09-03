import * as THREE from 'three';
import { GravityForce, DragForce, WindForce, ThrustForce } from './ForceClasses.js';
import { ROCKET_CONFIG, ENVIRONMENT_CONFIG } from './constants.js';

class ProjectilePhysics {
    constructor() {
        this.gravity = ENVIRONMENT_CONFIG.GRAVITY;
        this.position = new THREE.Vector3();
        this.velocity = new THREE.Vector3();
        this.dryMass = ROCKET_CONFIG.DRY_MASS;
        this.fuelMass = ROCKET_CONFIG.FUEL_MASS;
        this.mass = this.dryMass + this.fuelMass;

        this.exhaustVelocity = ROCKET_CONFIG.EXHAUST_VELOCITY;
        this.exhaustPressure = ROCKET_CONFIG.EXHAUST_PRESSURE;
        this.atmosphericPressure = ROCKET_CONFIG.ATMOSPHERIC_PRESSURE;
        this.exhaustArea = ROCKET_CONFIG.EXHAUST_AREA;

        this.thrust = 0;
        this.burnTime = ROCKET_CONFIG.BURN_TIME;
        this.massFlowRate = this.fuelMass / this.burnTime;

        this.airDensity = 0;
        this.rocketArea = ROCKET_CONFIG.ROCKET_AREA;
        this.dragCoefficient = ROCKET_CONFIG.DRAG_COEFFICIENT;
        this.windVelocity = ENVIRONMENT_CONFIG.WIND_VELOCITY.clone();

        this.thrustActive = false;
        this.thrustDirection = new THREE.Vector3();

        this.time = 0;

        this.gravityForce = new GravityForce();
        this.dragForce = new DragForce();
        this.windForce = new WindForce();
        this.thrustForce = null;
    }

    setPhysicsConfig(config) {
        this.dryMass = config.dryMass;
        this.fuelMass = config.fuelMass;
        this.exhaustVelocity = config.exhaustVelocity;
        this.burnTime = config.burnTime;
        this.dragCoefficient = config.dragCoefficient;
        this.rocketArea = config.rocketArea;
        this.windVelocity.set(config.windVelocityX, config.windVelocityY, config.windVelocityZ);
    }

    reset() {
        this.position.set(0, 0, 0);
        this.velocity.set(0, 0, 0);
        this.mass = this.dryMass + this.fuelMass;
        this.massFlowRate = this.fuelMass / this.burnTime;
        this.thrustActive = true;
        this.thrustDirection = new THREE.Vector3();
        this.time = 0;
    }

    setLaunchConditions(launchCase, velocity, theta, phi = 0, height = 0) {
        this.thrustDirection.set(
            Math.cos(theta) * Math.cos(phi),
            Math.sin(theta),
            Math.cos(theta) * Math.sin(phi)
        ).normalize();

        switch (launchCase) {
            case 'angled3D':
                this.position.set(0, height, 0);
                this.velocity.set(
                    velocity * Math.cos(theta) * Math.cos(phi),
                    velocity * Math.sin(theta),
                    velocity * Math.cos(theta) * Math.sin(phi)
                );
                break;
            case 'horizontal':
                this.position.set(0, height, 0);
                this.velocity.set(velocity, 0, 0);
                break;
            case 'downward':
                this.position.set(0, height, 0);
                this.velocity.set(
                    velocity * Math.cos(theta) * Math.cos(phi),
                    -velocity * Math.sin(theta),
                    velocity * Math.cos(theta) * Math.sin(phi)
                );
                break;
            default:
                this.position.set(0, 0, 0);
                this.velocity.set(0, 0, 0);
                break;
        }

        this.time = 0;
        this.thrustActive = true;
        this.thrustForce = new ThrustForce(
            this.thrustDirection,
            this.exhaustVelocity,
            this.exhaustPressure,
            this.atmosphericPressure,
            this.exhaustArea
        );
    }

    update(deltaTime) {
        this.time += deltaTime;

        if (this.thrustActive) {
            const fuelConsumed = this.massFlowRate * deltaTime;
            this.fuelMass = Math.max(0, this.fuelMass - fuelConsumed);
            if (this.fuelMass > 0) {
                this.thrust = this.thrustForce.calculateMagnitude(this.massFlowRate);
            } else {
                this.thrust = 0;
            }
            this.mass = this.dryMass + this.fuelMass;
            if (this.fuelMass <= 0) {
                this.thrustActive = false;
                this.thrust = 0;
            }
        }

        const seaLevelDensity = 1.225;
        const scaleHeight = 15000;
        this.airDensity = seaLevelDensity * Math.exp(-this.position.y / scaleHeight);

        const totalForce = new THREE.Vector3();

        totalForce.add(this.gravityForce.calculate(this.mass, this.position.y));
        totalForce.add(this.dragForce.calculate(this.velocity, this.airDensity, this.rocketArea, this.dragCoefficient));
        totalForce.add(this.windForce.calculate(this.windVelocity, this.airDensity, this.rocketArea, this.dragCoefficient));

        if (this.thrustActive && this.thrustForce) {
            totalForce.add(this.thrustForce.calculate(this.massFlowRate));
        }

        const acceleration = totalForce.divideScalar(this.mass);
        this.velocity.add(acceleration.clone().multiplyScalar(deltaTime));
        this.position.add(this.velocity.clone().multiplyScalar(deltaTime));

        if (this.position.y <= 0) {
            this.position.y = 0;
            return { position: this.position.clone(), collided: true };
        }

        return { position: this.position.clone(), collided: false };
    }

    getCurrentAccelerationVector() {
        const totalForce = new THREE.Vector3();
        totalForce.add(this.gravityForce.calculate(this.mass, this.position.y));
        totalForce.add(this.dragForce.calculate(this.velocity, this.airDensity, this.rocketArea, this.dragCoefficient));
        totalForce.add(this.windForce.calculate(this.windVelocity, this.airDensity, this.rocketArea, this.dragCoefficient));

        if (this.thrustActive && this.thrustForce) {
            totalForce.add(this.thrustForce.calculate(this.massFlowRate));
        }

        return totalForce.divideScalar(this.mass);
    }
}

const physics = new ProjectilePhysics();
export { physics };