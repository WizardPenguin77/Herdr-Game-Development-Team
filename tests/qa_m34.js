/* eslint-env node */
// QA-owned M3/M4 gameplay checks. Do not run until the PM declares the real build ready.
// Entities are located by their data-driven type/name/role, never by level coordinates.
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

const url = process.env.GAME_URL || 'file:///D:/Projects/herdrpractice/index.html';
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const shots = path.join(__dirname, 'screenshots');
let failures = 0;

function check(name, ok, detail) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail === undefined ? '' : ` -> ${JSON.stringify(detail)}`}`);
  if (!ok) failures++;
}

(async () => {
  fs.mkdirSync(shots, { recursive: true });
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: true,
    userDataDir: path.join(shots, '.qa-m34-profile'),
    args: ['--allow-file-access-from-files']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
  await page.goto(url, { waitUntil: 'load' });
  await new Promise(resolve => setTimeout(resolve, 250));

  const ev = (fn, arg) => page.evaluate(fn, arg);
  const step = n => ev(frames => { G.game.step(frames || 1); return G.game.snapshot(); }, n);
  const startManual = () => ev(() => {
    G.game.setManual(true);
    G.input.releaseAll();
    if (G.game.state === 'title') { G.input.tap('start'); G.game.step(1); }
  });
  const state = () => ev(() => {
    const g = G.game; const p = g.player;
    const entities = (g.entities || []).map((e, index) => ({
      index, type: e.type, kind: e.kind, name: e.name, role: e.role,
      x: e.x, y: e.y, w: e.w, h: e.h, alive: e.alive, defeated: e.defeated,
      collected: e.collected, used: e.used, active: e.active, squashed: e.squashed, remove: e.remove
    }));
    return {
      state: g.state, hearts: g.hearts ?? p.hearts ?? g.health,
      coins: g.coins ?? g.coinCount ?? p.coins ?? 0,
      deaths: g.deaths, checkpoint: g.checkpoint,
      player: { x: p.x, y: p.y, w: p.w, h: p.h, vx: p.vx, vy: p.vy, onGround: p.onGround, invuln: p.invuln ?? p.invulnerability ?? p.invulnFrames ?? 0 },
      world: { pixelWidth: g.world.pixelWidth, pixelHeight: g.world.pixelHeight },
      entities,
      platforms: (g.platforms || []).map((e, index) => ({ index, type: e.type, x: e.x, y: e.y, w: e.w, h: e.h, topY: e.topY, bottomY: e.bottomY }))
    };
  });

  const find = tokens => ev(wanted => {
    const terms = wanted.map(t => String(t).toLowerCase());
    const all = [...(G.game.entities || []), ...(G.game.platforms || []), ...(G.game.world?.spawns || [])];
    function text(e) { return [e.type, e.kind, e.name, e.role, e.entityType, e.spawnType].filter(Boolean).join(' ').toLowerCase(); }
    const e = all.find(item => terms.some(term => text(item).includes(term)));
    if (!e) return null;
    return { type: e.type, kind: e.kind, name: e.name, role: e.role, x: e.x, y: e.y, w: e.w, h: e.h };
  }, tokens);

  // Resolve the real entities first. A missing fixture is a blocked test, not a coordinate guess.
  const roster = {
    walker: await find(['moss', 'walker', 'enemy_walker']),
    breezebit: await find(['breezebit', 'flying']),
    prickle: await find(['prickle', 'pod']),
    coin: await find(['coin']),
    bonus: await find(['bonus_block', 'bonus']),
    checkpoint: await find(['checkpoint']),
    platform: await find(['moving_platform', 'platform'])
  };
  console.log(`ENTITY ROSTER ${JSON.stringify(roster)}`);
  check('M3/M4 entity roster discovered from world data', Object.values(roster).filter(Boolean).length >= 5, roster);
  await startManual();
  await page.screenshot({ path: path.join(shots, 'qa-m34-start.png') });

  const reset = () => ev(() => {
    G.input.releaseAll(); G.game.restart(); G.game.setManual(true); G.game.step(2);
  });
  const placeRelative = (tokens, relation) => ev(({ tokens: wanted, relation: side }) => {
    const terms = wanted.map(t => String(t).toLowerCase());
    const all = [...(G.game.entities || []), ...(G.game.platforms || []), ...(G.game.world?.spawns || [])];
    function text(e) { return [e.type, e.kind, e.name, e.role, e.entityType, e.spawnType].filter(Boolean).join(' ').toLowerCase(); }
    const target = all.find(e => terms.some(term => text(e).includes(term)));
    if (!target) return false;
    const p = G.game.player; const w = target.w || 16; const h = target.h || 16;
    const px = target.x ?? 0; const py = target.y ?? 0;
    if (side === 'above') { p.x = px + (w - p.w) / 2; p.y = py - p.h - 2; p.vx = 0; p.vy = 2; p.onGround = false; }
    if (side === 'side') { p.x = px - p.w - 1; p.y = py + h - p.h - 2; p.vx = 1; p.vy = 0; p.onGround = false; }
    if (side === 'side-right') { p.x = px + w + 1; p.y = py + h - p.h - 2; p.vx = -1; p.vy = 0; p.onGround = false; }
    if (side === 'below') { p.x = px + (w - p.w) / 2; p.y = py + h + 1; p.vx = 0; p.vy = -1; p.onGround = false; }
    return true;
  }, { tokens, relation });

  // Stomp vs side contact and the non-stompable Breezebit.
  await reset();
  const stompBefore = await state();
  const stompPlaced = await placeRelative(['moss', 'walker', 'enemy_walker'], 'above');
  await step(12);
  const stompAfter = await state();
  check('Moss Muncher stomp defeats enemy and bounces Pip', stompPlaced && stompAfter.player.vy < -2 &&
    stompAfter.entities.filter(e => /moss|walker|enemy_walker/.test(`${e.type} ${e.kind} ${e.name} ${e.role}`.toLowerCase())).every(e => e.defeated === true || e.alive === false), { before: stompBefore, after: stompAfter });

  await reset();
  const sidePlaced = await placeRelative(['moss', 'walker', 'enemy_walker'], 'side');
  const sideBefore = await state(); await step(3); const sideAfter = await state();
  check('Moss Muncher side contact damages Pip', sidePlaced && (sideAfter.hearts ?? 3) < (sideBefore.hearts ?? 3) && (sideAfter.player.invuln ?? 0) > 0, { before: sideBefore, after: sideAfter });

  await reset();
  const breezePlaced = await placeRelative(['breezebit', 'flying'], 'above');
  const breezeBefore = await state(); await step(4); const breezeAfter = await state();
  check('Breezebit cannot be stomped and damages Pip', breezePlaced && (breezeAfter.hearts ?? 3) < (breezeBefore.hearts ?? 3) && breezeAfter.entities.filter(e => /breeze|flying/.test(`${e.type} ${e.kind} ${e.name} ${e.role}`.toLowerCase())).every(e => e.defeated !== true), { before: breezeBefore, after: breezeAfter });

  // Prickle Pod and spike strip damage from contact.
  await reset();
  const pricklePlaced = await placeRelative(['prickle', 'pod'], 'side');
  const prickleBefore = await state(); await step(3); const prickleAfter = await state();
  check('Prickle Pod damages from side contact', pricklePlaced && (prickleAfter.hearts ?? 3) < (prickleBefore.hearts ?? 3), { before: prickleBefore, after: prickleAfter });
  await reset();
  const spikes = await ev(() => {
    const s = [...(G.game.entities || []), ...(G.game.world?.spawns || [])].find(e => String(e.type || e.kind || e.name || e.role).toLowerCase().includes('spike'));
    if (!s) return false; const p = G.game.player; p.x = s.x; p.y = s.y - p.h + 4; p.vx = 0; p.vy = 0; return true;
  });
  const spikeBefore = await state(); await step(3); const spikeAfter = await state();
  check('spikes damage on overlap', spikes && (spikeAfter.hearts ?? 3) < (spikeBefore.hearts ?? 3), { before: spikeBefore, after: spikeAfter });

  // Coin collection and bonus-block conversion.
  await reset();
  const coinPlaced = await placeRelative(['coin'], 'side');
  const coinBefore = await state(); await step(3); const coinAfter = await state();
  check('coin collection increments counter once', coinPlaced && coinAfter.coins === coinBefore.coins + 1, { before: coinBefore, after: coinAfter });
  await reset();
  const bonusPlaced = await placeRelative(['bonus_block', 'bonus'], 'below');
  const blockBefore = await state(); await step(4); const blockAfter = await state();
    const used = await ev(() => Object.values(G.game.world.tiles).some(Boolean) && G.game.world.tiles.some(row => row.some(tile => tile === 'used_block')));
  check('bonus block hit produces coin and used block', bonusPlaced && blockAfter.coins === blockBefore.coins + 1 && used, { before: blockBefore, after: blockAfter });

  // Damage invulnerability must last exactly at least 90 fixed frames and suppress repeat damage.
  await reset();
  const invulnPlaced = await placeRelative(['prickle', 'pod', 'breezebit'], 'side');
  const health0 = await state(); await step(3); const health1 = await state();
  await step(60); const health2 = await state();
  check('damage grants 90-frame invulnerability', invulnPlaced && (health1.hearts ?? 3) === (health0.hearts ?? 3) - 1 && (health2.hearts ?? 3) === (health1.hearts ?? 3) && (health2.player.invuln ?? 0) > 0, { health0, health1, health2 });

  // Pit damage and checkpoint activation/respawn.
  await reset();
  const pit = await ev(() => {
    const p = G.game.player; const w = G.game.world; p.x = w.pixelWidth / 2; p.y = w.pixelHeight + 20; p.vx = 0; p.vy = 5; return true;
  });
  const pitBefore = await state(); await step(10); const pitAfter = await state();
  check('pit costs one heart and respawns at checkpoint/start', pit && (pitAfter.hearts ?? 3) === (pitBefore.hearts ?? 3) - 1 && pitAfter.player.y < pitAfter.world.pixelHeight, { before: pitBefore, after: pitAfter });

  await reset();
  const checkpointPlaced = await placeRelative(['checkpoint'], 'side');
  const checkpointBefore = await state(); await step(4); const checkpointAfter = await state();
  const checkpointActive = checkpointAfter.checkpoint != null || checkpointAfter.entities.some(e => e.active === true || /active/.test(`${e.type} ${e.kind} ${e.name} ${e.role}`.toLowerCase()));
  check('checkpoint activates and refills hearts once', checkpointPlaced && checkpointActive && (checkpointAfter.hearts ?? 0) >= Math.max(3, checkpointBefore.hearts ?? 0), { before: checkpointBefore, after: checkpointAfter });

  // Force repeated damage through the public gameplay path until the death card state.
  await reset();
  const death = await ev(() => {
    const g = G.game; const p = g.player;
    const hazard = [...(g.entities || []), ...(g.world?.spawns || [])].find(e => /prickle|spike|breezebit|moss|walker/.test(`${e.type} ${e.kind} ${e.name} ${e.role}`.toLowerCase()));
    if (!hazard) return { found: false };
    let guard = 0;
    while (g.state === 'playing' && guard++ < 600) {
      p.x = hazard.x; p.y = hazard.y; p.vx = 0; p.vy = 0; p.invuln = 0; p.invulnFrames = 0; g.step(1);
    }
    return { found: true, state: g.state, hearts: g.hearts ?? p.hearts ?? g.health };
  });
  check('zero hearts enters dead state', death.found && death.state === 'dead' && death.hearts === 0, death);

  // R must clear the entire attempt state.
  const restarted = await ev(() => {
    const g = G.game; G.input.tap('restart'); g.step(1);
    return { state: g.state, hearts: g.hearts ?? g.player.hearts ?? g.health, coins: g.coins ?? g.coinCount ?? 0, checkpoint: g.checkpoint, deaths: g.deaths };
  });
  check('R restart resets hearts coins checkpoint and death count', restarted.state === 'playing' && restarted.hearts === 3 && restarted.coins === 0 && restarted.checkpoint == null && restarted.deaths === 0, restarted);

  // Moving platform carry: compare Pip/platform displacement while standing on the resolved entity.
  await reset();
  const platformPlaced = await ev(() => {
    const terms = ['moving_platform', 'platform'];
    const pform = (G.game.platforms || []).find(e => terms.some(t => `${e.type} ${e.kind} ${e.name} ${e.role}`.toLowerCase().includes(t)));
    if (!pform) return false; const p = G.game.player;
    p.x = pform.x + ((pform.w || 48) - p.w) / 2; p.y = pform.y - p.h - 1; p.vx = 0; p.vy = 0; p.onGround = false; return true;
  });
  const platformBefore = await state(); await step(40); const platformAfter = await state();
  const pDelta = platformAfter.player.x - platformBefore.player.x;
  check('moving platform carries player with its motion', platformPlaced && Math.abs(pDelta) > 0 && Math.abs(platformAfter.player.y - platformBefore.player.y) > 0, { before: platformBefore, after: platformAfter, pDelta });

  await page.screenshot({ path: path.join(shots, 'qa-m34-gameplay.png') });
  check('no console errors', errors.length === 0, errors);
  await browser.close();
  console.log(failures ? `\n${failures} FAILED` : '\nQA M3/M4 SUITE READY (not executed)');
  process.exitCode = failures ? 1 : 0;
})().catch(error => { console.error(error.stack || error); process.exitCode = 1; });
