const demo = document.querySelector('.demo');
const hold = demo.querySelector('.hold');
const play = document.querySelector('.play');
const timer = demo.querySelector('.meter b');
const note = demo.querySelector('.text');
const example = note.textContent;
const announcement = demo.querySelector('[role="status"]');
const hint = demo.querySelector('.hint');
const sentences = [example, '明天下午三点开会。', '帮我整理今天的会议纪要。'];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// A ribbon of interpolated curves converges at the phone.
const ribbon = demo.querySelector('.ribbon g');
for (let i = 0; i < 46; i++) {
  const f = i / 45;
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  line.setAttribute('d', `M12 278 C122 ${319 - f*56} ${126 + f*56} ${490 - f*430} 290 ${238 + f*109}
    S${487 + f*56} ${58 + f*498} 570 ${286 - f*45}
    C${678 + f*40} ${571 - f*629} ${765 + f*51} ${-98 + f*630} 934 ${236 + f*86}
    S1060 302 1120 260`);
  ribbon.append(line);
}
for (const wing of demo.querySelectorAll('.meter span')) {
  [12, 23, 42, 30, 60, 87, 53, 39, 62, 33, 16].forEach((size, index) => {
    const bar = document.createElement('i');
    bar.style.height = size + '%';
    bar.style.animationDelay = -index * .17 + 's';
    wing.append(bar);
  });
}

let started;
let interval;
let playing = false;
let sentence = 0;

function stop() {
  if (!interval) return;
  clearInterval(interval);
  interval = null;
  playing = false;
  demo.classList.remove('active');
  play.classList.remove('playing');
  play.querySelector('span').textContent = '播放演示';
  hold.querySelector('span').textContent = '按住说话';
  demo.querySelector('.status').textContent = '语音就绪';
  hint.hidden = false;
  note.textContent = sentences[sentence];
  announcement.textContent = '演示结束。Mac 上输入了“' + note.textContent + '”';
}

function tick() {
  const elapsed = performance.now() - started;
  const seconds = Math.floor(elapsed / 1000);
  const twoDigits = n => String(n).padStart(2, '0');
  timer.textContent = twoDigits(Math.floor(seconds / 60)) + ':' + twoDigits(seconds % 60);
  if (!reduced.matches) note.textContent = sentences[sentence].slice(0, Math.floor(elapsed / 250));
  if (playing && elapsed >= 3500) stop();
}

function start(auto) {
  stop();
  playing = auto;
  sentence = (sentence + 1) % sentences.length;
  started = performance.now();
  hint.hidden = true;
  play.classList.add('playing');
  demo.classList.add('active');
  play.querySelector('span').textContent = '停止演示';
  hold.querySelector('span').textContent = '松开结束';
  demo.querySelector('.status').textContent = 'Fn · 已按下';
  announcement.textContent = '正在模拟语音输入，不使用麦克风。';
  if (reduced.matches) note.textContent = sentences[sentence];
  interval = setInterval(tick, 100);
  tick();
}

play.hidden = hint.hidden = hold.disabled = false;
play.addEventListener('click', () => {
  if (interval) return stop();
  demo.scrollIntoView({block: 'nearest'});
  start(true);
});
hold.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  hold.setPointerCapture(event.pointerId);
  start(false);
});
hold.addEventListener('lostpointercapture', () => { if (!playing) stop(); });
hold.addEventListener('contextmenu', event => event.preventDefault());
hold.addEventListener('keydown', event => {
  if (event.key !== ' ' && event.key !== 'Enter') return;
  event.preventDefault();
  if (!event.repeat) start(false);
});
hold.addEventListener('keyup', event => {
  if (event.key === ' ' || event.key === 'Enter') stop();
});
hold.addEventListener('blur', () => { if (!playing) stop(); });
window.addEventListener('blur', stop);

const menu = document.querySelector('.menu');
const navigation = document.querySelector('nav');
function setMenu(open) {
  navigation.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  if (open) navigation.querySelector('a').focus();
}
menu.addEventListener('click', () => setMenu(!navigation.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    stop();
    if (navigation.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  }
});

// Only the sample text changes. No audio or keystrokes leave the page.
const promptText = document.querySelector('#prompt');
const dictate = document.querySelector('#dictate');
const erase = document.querySelector('#erase');
const send = document.querySelector('#send');
const examples = [example, '让导航适配手机屏幕。', '把按钮的颜色改成橙色。'];
let sample = 0;

function showPrompt(text, sent = false) {
  promptText.textContent = text;
  promptText.classList.toggle('submitted', sent);
  document.querySelector('.terminal output').textContent = sent ? '✓ 已模拟发送' : '';
  erase.disabled = send.disabled = !text || sent;
}

dictate.addEventListener('click', () => {
  sample = (sample + 1) % examples.length;
  showPrompt(examples[sample]);
});
let eraseTimer;
let repeating = false;
function eraseOne() {
  if (!erase.disabled) showPrompt(promptText.textContent.slice(0, -1));
}
function repeatErase() {
  repeating = true;
  eraseOne();
  if (!erase.disabled) eraseTimer = setTimeout(repeatErase, 110);
}
function endErase() { clearTimeout(eraseTimer); }
erase.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  repeating = false;
  erase.releasePointerCapture(event.pointerId);
  eraseTimer = setTimeout(repeatErase, 450);
});
for (const type of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) {
  erase.addEventListener(type, endErase);
}
window.addEventListener('blur', endErase);
erase.addEventListener('contextmenu', event => event.preventDefault());
erase.addEventListener('click', event => {
  if (!repeating || event.detail === 0) eraseOne();
});
send.addEventListener('click', () => showPrompt(promptText.textContent, true));

const screens = document.querySelectorAll('.device img');
document.querySelectorAll('.modes details').forEach((mode, index) => {
  mode.addEventListener('toggle', () => {
    if (mode.open) screens.forEach((screen, i) => screen.hidden = i !== index);
  });
});

// A local preview of the three shortcuts. Without JavaScript all explanations stay visible.
const skyToolbar = document.querySelector('.sky-toolbar');
const skyActions = skyToolbar.querySelectorAll('button');
function explainShortcut(action) {
  for (const button of skyActions) {
    const selected = action === button;
    button.setAttribute('aria-pressed', String(selected));
    document.getElementById(button.getAttribute('aria-controls')).hidden = !selected;
  }
}
for (const button of skyActions) {
  button.addEventListener('click', () => explainShortcut(button));
}
explainShortcut(skyActions[0]);
skyToolbar.hidden = false;
