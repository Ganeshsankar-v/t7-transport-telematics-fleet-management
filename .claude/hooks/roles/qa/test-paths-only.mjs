// Rule 05 / test-automation: under apps/**, QA writes test code only.
const TEST = /(^|\/)(e2e|tests?|__tests__|androidTest|commonTest|jvmTest|iosTest)\/|\.(spec|test)\.[a-z]+$/i;

export default function check(ctx) {
  if (!ctx.rel || !/^apps\//i.test(ctx.rel) || TEST.test(ctx.rel)) return null;
  return {
    block:
      `QA writes only test code under apps/** (e2e/, test(s)/, __tests__/, *.spec.*, *.test.*); ${ctx.rel} is product code. ` +
      'Report the problem as a DEF-### for DEV.',
  };
}
