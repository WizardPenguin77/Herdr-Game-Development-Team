/* eslint-env node */
// Development-only QA tool. The game itself must not depend on this package.
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

const screenshotDir = path.join(__dirname, 'screenshots');
const defaultUrl = process.env.GAME_URL || 'file:///D:/Projects/herdrpractice/index.html';
const chromePath = process.env.CHROME_PATH ||
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const waitMs = Number(process.env.WAIT_MS || 500);

async function wait(page, ms) {
  await new Promise(resolve => setTimeout(resolve, ms));
}

async function waitFrames(page, frames) {
  await page.evaluate(frameCount => new Promise(resolve => {
    let remaining = frameCount;
    function tick() {
      if (remaining-- <= 0) return resolve();
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }), frames);
}

async function keyDown(page, key) { await page.keyboard.down(key); }
async function keyUp(page, key) { await page.keyboard.up(key); }
async function tapKey(page, key, ms = 50) {
  await keyDown(page, key);
  await wait(page, ms);
  await keyUp(page, key);
}
async function setInput(page, name, value) {
  return page.evaluate(({ name: inputName, value: inputValue }) => {
    if (!window.G?.input?.set) throw new Error('G.input.set is unavailable');
    window.G.input.set(inputName, inputValue);
  }, { name, value });
}
async function readGame(page) {
  return page.evaluate(() => {
    const game = window.G?.game;
    if (!game) return null;
    return typeof game.getState === 'function' ? game.getState() : {
      state: game.state,
      player: game.player,
      camera: game.camera,
      entities: game.entities
    };
  });
}

function fail(message) {
  console.error(`SMOKE FAIL: ${message}`);
  process.exitCode = 1;
}

async function main() {
  fs.mkdirSync(screenshotDir, { recursive: true });
  const errors = [];
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: true,
    userDataDir: path.join(screenshotDir, '.chrome-profile'),
    args: ['--allow-file-access-from-files', '--disable-gpu']
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
    page.on('console', message => {
      if (message.type() === 'error') errors.push(`console: ${message.text()}`);
    });
    page.on('pageerror', error => errors.push(`pageerror: ${error.message}`));
    page.on('requestfailed', request => {
      errors.push(`requestfailed: ${request.url()} (${request.failure()?.errorText || 'unknown'})`);
    });

    await page.goto(defaultUrl, { waitUntil: 'load' });
    await wait(page, waitMs);

    const result = await page.evaluate(() => {
      const canvas = document.querySelector('canvas');
      const game = window.G && window.G.game;
      const input = window.G && window.G.input;
      return {
        canvas: Boolean(canvas),
        canvasSize: canvas ? { width: canvas.width, height: canvas.height } : null,
        game: Boolean(game),
        step: Boolean(game && typeof game.step === 'function'),
        input: Boolean(input && typeof input.set === 'function'),
        state: game && typeof game.state === 'string' ? game.state : null
      };
    });

    await page.screenshot({ path: path.join(screenshotDir, 'smoke.png'), fullPage: true });
    console.log(JSON.stringify({ url: defaultUrl, ...result, screenshot: 'tests/screenshots/smoke.png' }, null, 2));

    if (!result.canvas) fail('no canvas element found');
    if (!result.game) fail('window.G.game is not exposed');
    if (!result.step) fail('window.G.game.step(n) is not exposed');
    if (!result.input) fail('window.G.input.set(name, value) is not exposed');
    if (errors.length) {
      for (const error of errors) console.error(`ERROR: ${error}`);
      fail(`${errors.length} browser error(s) captured`);
    }
    if (!errors.length && result.canvas && result.game && result.step && result.input) {
      console.log('SMOKE PASS');
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  fail(error.stack || error.message);
});
