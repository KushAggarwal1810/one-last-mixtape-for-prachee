'use strict';
const byId = id => document.getElementById(id);
const audio = byId('audio');
const sound = byId('sound');
const art = byId('art');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const music = {photos: 'koi-itna-khoobsurat.mp3', notes: 'broken-but-beautiful.mp3?v=3'};
const photos = [
  ['Close-up of Prachee smiling with her hand tucked in her hair', 'Achha, toh yeh hai teri “normal” smile?', 'Saat photos chunni thi. Pehli pe hi itni der laga di maine. Ab deadline miss ho toh zimmedaar kaun?'],
  ['Prachee in a printed blouse and denim shorts, one hand on her hip', 'Haan haan, bilkul candid. Hum maan gaye.', 'Haath kamar pe, pose ekdum perfect. Bas photographer ko pata nahi tha ki woh tere fashion shoot pe aaya hai.'],
  ['Prachee looking straight at the camera in a knotted checked shirt', 'Wahi look. Maine kya kiya ab?', 'Meri safai pehle hi sun le. Photo select karna mera idea tha. Tera itna achha lagna mere haath mein nahi tha.'],
  ['Prachee smiling outdoors in denim overalls and a yellow top', 'Dhoop achhi thi. Tu thodi zyada.', 'Iske peeche koi lamba joke likhna tha. Phir maine photo dobara dekhi. Bhool gaya.'],
  ['Prachee in a purple dress, framed by a white photo border', 'Purple ko aaj tak is photo ka ghamand hai.', 'Kisi ne favourite colour poocha toh ab mujhe pehle yeh photo yaad aayegi. Dekh kitni unnecessary complications hain meri life mein.'],
  ['Prachee tilting her head for a selfie in a tan jacket', 'Camera tedha hai ya meri nazar? Chhod.', 'Seedha dekhne ke liye maine bhi sar tedha kar liya. Ab hum dono buddhu lag rahe hain.'],
  ['Prachee looking to one side in a yellow kurta and red-orange dupatta', 'Aakhri photo hai, buddhuu. Thoda aur rukte hain.', 'Camera ki taraf dekha bhi nahi tune. Aur mujhe isse aage badhne ka mann hi nahi kar raha.']
];
let chapter = 'photos';
let index = 0;
let manuallyPaused = false;
let musicEnabled = false;
let playbackAttempt = 0;
let showingBack = false;

function syncSound() {
  sound.textContent = audio.paused ? 'Play music' : 'Pause music';
  byId('cassetteArt').src = audio.paused ? 'tape.svg' : 'tape.svg#playing';
}
function playChapter() {
  if (!musicEnabled || manuallyPaused) return;
  const attempt = ++playbackAttempt;
  audio.play().catch(error => {
    if (attempt !== playbackAttempt || error.name === 'AbortError') return;
    byId('audioMsg').textContent = 'Tap Play music to hear this side.';
    syncSound();
  });
}
audio.addEventListener('play', () => { byId('audioMsg').textContent = ''; syncSound(); });
audio.addEventListener('pause', syncSound);
sound.addEventListener('click', () => {
  musicEnabled = true;
  manuallyPaused = !audio.paused;
  if (manuallyPaused) audio.pause();
  else playChapter();
});

function displayPhoto() {
  const [alt, caption, message] = photos[index];
  byId('photo').alt = alt;
  byId('photo').src = 'still-' + (index + 1) + '.jpeg?v=3';
  byId('caption').textContent = caption;
  byId('backNote').textContent = message;
  byId('count').textContent = (index + 1) + ' / ' + photos.length;
  setPhotoBack(false);
  window.photoReveal.replay();
}
function setPhotoBack(back) {
  showingBack = back;
  byId('backNote').hidden = !back;
  byId('photo').setAttribute('aria-hidden', String(back));
  byId('flipPhoto').setAttribute('aria-pressed',String(back));
  byId('flipPhoto').textContent = back ? 'See the photo' : 'Read the back';
  window.photoReveal.setSuspended(back);
}
function navigatePhoto(step) {
  index = (index + step + photos.length) % photos.length;
  displayPhoto();
}
byId('prev').onclick = () => navigatePhoto(-1);
byId('next').onclick = () => navigatePhoto(1);
byId('flipPhoto').onclick = () => setPhotoBack(!showingBack);
byId('replay').onclick = () => { setPhotoBack(false); window.photoReveal.replay(); };
document.addEventListener('keydown', event => {
  const album = byId('photos').getBoundingClientRect();
  if (album.top > innerHeight / 2 || album.bottom < innerHeight / 2 || event.altKey || event.metaKey || event.ctrlKey) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    navigatePhoto(event.key === 'ArrowLeft' ? -1 : 1);
  }
});

function followReadingPosition() {
  // Keep the current side through small touch-scroll movements at the seam.
  const boundary = innerHeight * (chapter === 'notes' ? 0.58 : 0.42);
  const next = byId('notes').getBoundingClientRect().top <= boundary ? 'notes' : 'photos';
  if (next === chapter) return;
  chapter = next;
  ++playbackAttempt;
  audio.src = music[chapter];
  playChapter();
  syncSound();
}
let scrollFrame = 0;
function queueReadingPosition() {
  if (scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => { scrollFrame = 0; followReadingPosition(); });
}
window.addEventListener('scroll', queueReadingPosition, {passive:true});
window.addEventListener('resize', queueReadingPosition);
window.addEventListener('pageshow', queueReadingPosition);
window.addEventListener('load', queueReadingPosition);

function enableOnGesture(event) {
  if (!event.isTrusted || event.target.closest?.('#sound, #startTape') || manuallyPaused) return;
  if (event.type === 'keydown' && (event.repeat || event.ctrlKey || event.altKey || event.metaKey || ['Shift','Tab','Escape'].includes(event.key))) return;
  followReadingPosition();
  musicEnabled = true;
  if (audio.paused) playChapter();
}
document.addEventListener('click', enableOnGesture);
document.addEventListener('keydown', enableOnGesture);
document.addEventListener('touchend', enableOnGesture, {passive:true});
document.addEventListener('wheel', enableOnGesture, {passive:true, once:true});
byId('startTape').addEventListener('click', () => {
  manuallyPaused = false;
  musicEnabled = true;
  followReadingPosition();
  if (audio.paused) playChapter();
  byId('photos').scrollIntoView({block:'start'});
});
byId('keepLetter').onclick = () => {
  const paragraphs = [...document.querySelector('.letter').children].map(el => el.innerText);
  const url = URL.createObjectURL(new Blob([paragraphs.join('\r\n\r\n')], {type:'text/plain;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'For Prachee - the liner notes.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};
let wishFrame;
byId('lastWish').onclick = () => {
  const outro = byId('outro');
  const canvas = byId('ribbon');
  outro.hidden = false;
  outro.scrollIntoView({block:'nearest'});
  cancelAnimationFrame(wishFrame);
  if (reduceMotion.matches) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const width = canvas.clientWidth, height = canvas.clientHeight;
  const scale = Math.min(devicePixelRatio,2);
  canvas.width = width * scale;
  canvas.height = height * scale;
  ctx.scale(scale,scale);
  const start = performance.now();
  function draw(now) {
    const phase = Math.min((now-start)/4200,1);
    ctx.clearRect(0,0,width,height);
    for (let i=0; i<96; i++) {
      const progress = Math.max(0, Math.min(1,phase*1.6-i%14*.021));
      const angle = i*2.39996 + (1-progress)*2.5;
      const spread = 1-Math.pow(1-progress,3);
      const x = width*(.5+Math.cos(angle)*(.15+i%7*.055)*spread);
      const y = height*(.54+Math.sin(angle)*(.12+i%9*.06)*spread);
      ctx.globalAlpha = Math.sin(progress*Math.PI)*.8;
      ctx.fillStyle = i%3 ? '#d9bcef' : '#ff8b67';
      ctx.fillRect(x,y,2+i%3,1+i%3);
    }
    if (phase<1 && !outro.hidden && chapter === 'notes') wishFrame = requestAnimationFrame(draw);
  }
  wishFrame = requestAnimationFrame(draw);
};
art.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || reduceMotion.matches) return;
  const bounds = art.getBoundingClientRect();
  art.style.setProperty('--tilt-x', ((event.clientX-bounds.left)/bounds.width-.5)*12+'deg');
  art.style.setProperty('--tilt-y', (.5-(event.clientY-bounds.top)/bounds.height)*10+'deg');
});
art.addEventListener('pointerleave', () => { art.style.removeProperty('--tilt-x');art.style.removeProperty('--tilt-y'); });
displayPhoto();
followReadingPosition();
