import * as THREE from 'three';

class GravityForce {
    calculate(mass, height) {
        const G = 6.674e-11;
        const me = 5.972e24;
        const Re = 6.371e6;
        const d = Re + height;
        const currentGravityValue = (G * me) / (d * d);
       // console.log(currentGravityValue);
        return new THREE.Vector3(0, -currentGravityValue * mass, 0);
    }
}

class DragForce {
    calculate(velocity, airDensity, rocketArea, dragCoefficient) {
        if (velocity.lengthSq() === 0) {
            return new THREE.Vector3();
        }
        const speed = velocity.length();
        const dragMagnitude = 0.5 * airDensity * speed * speed * rocketArea * dragCoefficient;
        return velocity.clone().negate().normalize().multiplyScalar(dragMagnitude);
    }
}

// كلاس قوة الرياح
class WindForce {
    calculate(windVelocity, airDensity, rocketArea, dragCoefficient) {
        const windSpeedSq = windVelocity.lengthSq();
        if (windSpeedSq === 0) {
            return new THREE.Vector3();
        }
        const windForceMagnitude = 0.5 * airDensity * windSpeedSq * rocketArea * dragCoefficient;
        return windVelocity.clone().normalize().multiplyScalar(windForceMagnitude);
    }
}

// كلاس قوة الدفع
class ThrustForce {
    constructor(thrustDirection, exhaustVelocity, exhaustPressure, atmosphericPressure, exhaustArea) {
        this.thrustDirection = thrustDirection.clone().normalize();
        this.exhaustVelocity = exhaustVelocity;
        this.exhaustPressure = exhaustPressure;
        this.atmosphericPressure = atmosphericPressure;
        this.exhaustArea = exhaustArea;
    }

    calculateMagnitude(massFlowRate) {
        // حساب قوة الدفع باستخدام المعادلة الفيزيائية الصحيحة
        // F_thrust = (massFlowRate * Ve) + (Pe - Pa) * Ae
        return (massFlowRate * this.exhaustVelocity) + ((this.exhaustPressure - this.atmosphericPressure) * this.exhaustArea);
    }

    calculate(massFlowRate) {
        const thrustMagnitude = this.calculateMagnitude(massFlowRate);
        return this.thrustDirection.clone().multiplyScalar(thrustMagnitude);
    }
}

export { GravityForce, DragForce, WindForce, ThrustForce };