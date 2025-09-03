import * as THREE from 'three';

// ثوابت الصاروخ
export const ROCKET_CONFIG = {
    DRY_MASS: 100, // كتلة الصاروخ بدون وقود (kg)
    FUEL_MASS: 100, // كتلة الوقود الابتدائية (kg)
    EXHAUST_VELOCITY: 500, // سرعة غازات العادم (m/s)
    EXHAUST_PRESSURE: 1.0, // ضغط غازات العادم (Pa)
    ATMOSPHERIC_PRESSURE: 1.0, // الضغط الجوي (Pa)
    EXHAUST_AREA: 0.1, // مساحة فوهة المحرك (m^2)
    BURN_TIME: 2, // زمن احتراق الوقود (s)
    DRAG_COEFFICIENT: 0.57, // معامل السحب
    ROCKET_AREA: 0.5, // مساحة المقطع العرضي للصاروخ (m^2)
};

// ثوابت البيئة
export const ENVIRONMENT_CONFIG = {
    GRAVITY: new THREE.Vector3(0, -9.8, 0), // تسارع الجاذبية (m/s^2)
    SEA_LEVEL_DENSITY: 1.225, // كثافة الهواء عند سطح البحر (kg/m^3)
    SCALE_HEIGHT: 15000, // ارتفاع المقياس لكثافة الهواء (m)
    WIND_VELOCITY: new THREE.Vector3(5, 0, 0), // سرعة الرياح (m/s)
};