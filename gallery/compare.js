import { findLab } from './labs.js';

const $ = (sel) => document.querySelector(sel);
const stage = $('#stage');
const live = $('#live');
const img = $('#target-img');
const noTarget = $('#no-target');
const targetSelect = $('#target');
const timeSelect = $('#time');

const lab = findLab(new URLSearchParams(location.search).get('lab') ?? '01');
let frozenAt = null;

function freezeAt(doc, ms) {
  for (const a of doc.getAnimations()) {
    if (ms === null) {
      a.play();
    } else {
      a.pause();
      a.currentTime = ms;
    }
  }
}

function applyFreeze() {
  const doc = live.contentDocument;
  if (doc) freezeAt(doc, frozenAt);
}

function showNoTarget(text) {
  noTarget.textContent = text;
  noTarget.hidden = false;
  img.removeAttribute('src');
}

function setSize(width, height) {
  stage.style.setProperty('--w', `${width}px`);
  stage.style.setProperty('--h', `${height}px`);
  live.width = width;
  live.height = height;
}

async function loadConfig(slug) {
  try {
    const res = await fetch(`/labs/${slug}/targets/targets.json`);
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return null;
    return await res.json();
  } catch {
    return null;
  }
}

function showTarget(cfg, target) {
  noTarget.hidden = true;
  img.onerror = () => showNoTarget(`No target image yet for ${target.name}. Your live art is shown on its own.`);
  img.src = `/labs/${lab.slug}/targets/${target.file}`;
  if (cfg.targets.some((t) => t.time !== null)) {
    timeSelect.value = target.time === null ? '' : String(target.time);
    frozenAt = target.time;
    applyFreeze();
  }
}

function buildPickers(cfg) {
  const { targets } = cfg;
  for (const t of targets) targetSelect.append(new Option(t.name, t.name));
  $('#target-picker').hidden = targets.length < 2;
  targetSelect.addEventListener('change', () => showTarget(cfg, targets.find((t) => t.name === targetSelect.value)));

  const times = [...new Set(targets.map((t) => t.time).filter((t) => t !== null))];
  if (!times.length) return;
  timeSelect.append(new Option('Playing', ''));
  for (const ms of times) timeSelect.append(new Option(`${ms} ms`, String(ms)));
  $('#time-picker').hidden = false;
  timeSelect.addEventListener('change', () => {
    frozenAt = timeSelect.value === '' ? null : Number(timeSelect.value);
    applyFreeze();
  });
}

function wireControls() {
  const buttons = document.querySelectorAll('[data-mode]');
  for (const btn of buttons) {
    btn.addEventListener('click', () => {
      for (const b of buttons) b.setAttribute('aria-pressed', String(b === btn));
    });
  }
  const reveal = $('#reveal');
  const opacity = $('#opacity');
  const sync = () => {
    stage.style.setProperty('--reveal', `${reveal.value}%`);
    stage.style.setProperty('--onion', opacity.value);
  };
  reveal.addEventListener('input', sync);
  opacity.addEventListener('input', sync);
  sync();
}

async function init() {
  wireControls();
  if (!lab) {
    $('#viewer').hidden = true;
    showNoTarget('There is no lab with that number. Go back to all labs and pick one.');
    return;
  }

  document.title = `Compare ${lab.title}`;
  $('#lab-title').textContent = `${lab.num === '08' ? 'Capstone' : `Lab ${lab.num}`}: ${lab.title}`;
  const links = $('#lab-links');
  links.append(
    Object.assign(document.createElement('a'), { href: `/labs/${lab.slug}/lab.html`, textContent: 'Open the lab page' }),
    Object.assign(document.createElement('a'), { href: `/labs/${lab.slug}/experiment/index.html`, textContent: 'Open the experiment' }),
  );

  if (lab.status !== 'open') {
    $('#viewer').hidden = true;
    links.hidden = true;
    setSize(480, 320);
    showNoTarget(`${lab.title} opens later. There is no art or target to compare yet.`);
    return;
  }

  live.addEventListener('load', applyFreeze);
  live.src = `/labs/${lab.slug}/art.html`;

  const raw = await loadConfig(lab.slug);
  if (!raw) {
    setSize(480, 320);
    showNoTarget('No target yet for this lab. Your live art is shown on its own.');
    return;
  }
  const cfg = { ...raw, targets: (raw.targets ?? []).map((t) => ({ ...t, time: t.time ?? null })) };
  setSize(cfg.width, cfg.height);
  if (!cfg.targets.length) {
    showNoTarget('This lab lists no targets yet. Your live art is shown on its own.');
    return;
  }
  buildPickers(cfg);
  showTarget(cfg, cfg.targets[0]);
}

init();
