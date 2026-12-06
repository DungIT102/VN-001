/**
 * run-patched.cjs — chay mot script qa voi slide-video.js duoc phuc vu ban vá (route, KHONG sua nguon):
 * '>= threshold' -> '>= threshold - 0.001'. Dung: node qa/run-patched.cjs qa/slideshow-video-b.cjs two|a2|all out.json
 * Chi de tach loi 'IntersectionObserver bao ratio ngay duoi nguong' khoi cac AC con lai.
 */
const fs = require('fs');
const path = require('path');
const pw = require('@playwright/test');
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'assets', 'slide-video.js'), 'utf8').replace('>= threshold', '>= threshold - 0.001');
const origLaunch = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = async (...a) => {
  const b = await origLaunch(...a);
  const nc = b.newContext.bind(b);
  b.newContext = async (...x) => {
    const c = await nc(...x);
    await c.route(/slide-video\.js/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: src }));
    return c;
  };
  return b;
};
const [target, ...rest] = process.argv.slice(2);
process.argv = [process.argv[0], target, ...rest];
require(path.resolve(process.cwd(), target));
