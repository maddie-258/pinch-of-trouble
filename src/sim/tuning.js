// 1 world unit = 10 cm. 1 mass unit = 100 g. All feel-related numbers live here,
// and tests/reach.test.js checks the levels against them.
export const T = {
  dt: 1 / 60,
  gravity: 28,
  runSpeed: 5.6,
  groundAccel: 62,
  airAccel: 26,
  jumpSpeed: 9.9,
  coyote: 0.1,
  jumpBuffer: 0.13,
  dashSpeed: 12.5,
  dashTime: 0.17,
  dashCooldown: 0.55,
  mass: 2,
  ride: 0.55, // centre of the shaker above the ground
  sprayRange: 5.6,
  boostHeight: 4.6, // how far above the sprayer a partner hovers
  boostAccel: 34,
  smashSpeed: 17.8, // landing faster than this breaks a shaker
  waterDensity: 10,
};
