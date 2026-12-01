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
let chapter = null;
let index = 0;
let manuallyPaused = false;
let needsTap = false;
let playbackAttempt = 0;
let showingBack = false;

function syncSound() {
  sound.textContent = audio.paused ? (needsTap ? 'Tap for sound' : 'Play music') : 'Pause music';
  const prompt = needsTap && audio.paused && !manuallyPaused;
  sound.classList.toggle('needs-tap', prompt);
  byId('soundHint').hidden = !prompt;
  const image = audio.paused ? 'tape.svg' : 'tape.svg#playing';
  if (byId('cassetteArt').getAttribute('src') !== image) byId('cassetteArt').src = image;
}
function playChapter() {
  if (manuallyPaused || document.hidden || !audio.paused) return;
  const attempt = ++playbackAttempt;
  if (audio.error) audio.load();
  audio.play().catch(error => {
    if (attempt !== playbackAttempt || error.name === 'AbortError') return;
    needsTap = error.name === 'NotAllowedError';
    byId('audioMsg').textContent = needsTap ? 'Tap anywhere on the page to start the music.' : 'Tap Play music to retry.';
    syncSound();
  });
}
audio.addEventListener('play', () => { needsTap = false; byId('audioMsg').textContent = ''; syncSound(); });
audio.addEventListener('pause', syncSound);
sound.addEventListener('click', () => {
  manuallyPaused = !audio.paused;
  audio.autoplay = !manuallyPaused;
  if (manuallyPaused) {
    ++playbackAttempt;
    audio.pause();
  } else resumeReadingMusic();
});

function displayPhoto() {
  const [alt, caption, message] = photos[index];
  byId('photo').alt = alt;
  byId('photo').src = 'still-' + (index + 1) + '.jpeg?v=3';
  byId('caption').textContent = caption;
  byId('backNote').textContent = message;
  byId('count').textContent = (index + 1) + ' / ' + photos.length;
  setPhotoBack(false);
  window.photoReveal?.replay();
}
function setPhotoBack(back) {
  showingBack = back;
  byId('backNote').hidden = !back;
  byId('photo').setAttribute('aria-hidden', String(back));
  byId('flipPhoto').setAttribute('aria-pressed',String(back));
  byId('flipPhoto').textContent = back ? 'See the photo' : 'Read the back';
  window.photoReveal?.setSuspended(back);
}
function navigatePhoto(step) {
  index = (index + step + photos.length) % photos.length;
  displayPhoto();
}
byId('prev').onclick = () => navigatePhoto(-1);
byId('next').onclick = () => navigatePhoto(1);
byId('flipPhoto').onclick = () => setPhotoBack(!showingBack);
byId('replay').onclick = () => { setPhotoBack(false); window.photoReveal?.replay(); };
document.addEventListener('keydown', event => {
  const album = byId('photos').getBoundingClientRect();
  if (album.top > innerHeight / 2 || album.bottom < innerHeight / 2 || event.altKey || event.metaKey || event.ctrlKey) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    navigatePhoto(event.key === 'ArrowLeft' ? -1 : 1);
  }
});

function selectReadingTrack() {
  // Keep the current side through small touch-scroll movements at the seam.
  const boundary = innerHeight * (chapter === 'notes' ? 0.58 : chapter === 'photos' ? 0.42 : 0.5);
  const next = byId('notes').getBoundingClientRect().top <= boundary ? 'notes' : 'photos';
  if (next === chapter) return false;
  chapter = next;
  ++playbackAttempt;
  // Keep the same element across both songs so its playback permission carries over.
  if (!audio.paused) audio.pause();
  audio.autoplay = !manuallyPaused;
  audio.src = music[chapter];
  syncSound();
  return true;
}
function resumeReadingMusic() {
  selectReadingTrack();
  playChapter();
}
let scrollFrame = 0;
function queueReadingPosition() {
  if (scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = 0;
    if (selectReadingTrack()) playChapter();
  });
}
window.addEventListener('scroll', queueReadingPosition, {passive:true});
window.addEventListener('resize', queueReadingPosition);
window.addEventListener('pageshow', event => {
  if (event.persisted) resumeReadingMusic();
  else queueReadingPosition();
});
window.addEventListener('load', queueReadingPosition);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) resumeReadingMusic();
});

function enableOnGesture(event) {
  if (!event.isTrusted || event.target.closest?.('#sound, #startTape') || manuallyPaused) return;
  if (event.type === 'keydown' && (event.repeat || event.ctrlKey || event.altKey || event.metaKey || ['Shift','Tab','Escape'].includes(event.key))) return;
  resumeReadingMusic();
}
// Retry inside the actual input handler so browsers that require activation can start audio.
document.addEventListener('pointerup', enableOnGesture, {capture:true, passive:true});
document.addEventListener('touchend', enableOnGesture, {capture:true, passive:true});
document.addEventListener('click', enableOnGesture, true);
document.addEventListener('keydown', enableOnGesture, true);
byId('startTape').addEventListener('click', () => {
  manuallyPaused = false;
  audio.autoplay = true;
  resumeReadingMusic();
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
// Offline browsers can treat separate file URLs as different origins.
// In the portable copy, open the PNG so it can be saved using the image menu.
if (location.protocol === 'file:') {
  const receiptLink = document.querySelector('.save-receipt');
  receiptLink.removeAttribute('download');
  receiptLink.target = '_blank';
  receiptLink.rel = 'noopener';
  receiptLink.textContent = 'Open receipt image to save';
}
byId('lastWish').addEventListener('click', event => {
  const button = event.currentTarget;
  const outro = byId('outro');
  const opening = outro.hidden;
  outro.hidden = !opening;
  button.setAttribute('aria-expanded', String(opening));
  button.textContent = opening ? 'Fold the receipt' : 'One last wish ♡';
  if (opening) {
    byId('receipt').focus({preventScroll:true});
    outro.scrollIntoView({block:'nearest', behavior:reduceMotion.matches ? 'instant' : 'smooth'});
  }
});
art.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || reduceMotion.matches) return;
  const bounds = art.getBoundingClientRect();
  art.style.setProperty('--tilt-x', ((event.clientX-bounds.left)/bounds.width-.5)*12+'deg');
  art.style.setProperty('--tilt-y', (.5-(event.clientY-bounds.top)/bounds.height)*10+'deg');
});
art.addEventListener('pointerleave', () => { art.style.removeProperty('--tilt-x');art.style.removeProperty('--tilt-y'); });
resumeReadingMusic();
displayPhoto();
