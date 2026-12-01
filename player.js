'use strict';
const byId = id => document.getElementById(id);
const audio = byId('audio');
const stream = byId('stream');
const songButtons = Array.from(document.querySelectorAll('.song'));
const trackButtons = new Map(songButtons.map(button => [button.dataset.track, button]));
let activeTrack = 'A1';
let pausedByListener = false;
let choseTrack = false;
const art = byId('art');
const cassette = byId('cassetteArt');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
let listenerStarted = false;

function syncReels() {
  const image = audio.paused ? 'tape.svg' : 'tape.svg#playing';
  if (cassette.getAttribute('src') !== image) cassette.src = image;
}
function setPlayerState() {
  const playing = !audio.paused;
  const action = playing ? 'Pause' : 'Play';
  document.body.classList.toggle('playing', playing);
  for (const id of ['mainPlay', 'deckPlay']) {
    byId(id).querySelector('use').setAttribute('href', playing ? '#i-pause' : '#i-play');
    byId(id).setAttribute('aria-label', action + ' ' + byId('trackTitle').textContent);
  }
  byId('mainPlay').querySelector('span').textContent = playing ? 'Pause the tape' : 'Play the tape';
  byId('letterSound').textContent = playing ? 'Pause song' : 'Play ' + byId('trackTitle').textContent;
  byId('playStatus').textContent = playing ? 'Now playing' : audio.ended ? 'End of track' : listenerStarted ? 'On pause' : 'On the deck';
  syncReels();
}
function updateTime() {
  const seconds = Math.floor(audio.currentTime);
  byId('time').textContent = Math.floor(seconds/60) + ':' + String(seconds % 60).padStart(2,'0');
}
function selectTrack(code) {
  const selected = trackButtons.get(code);
  if (activeTrack !== code) audio.pause();
  activeTrack = code;
  if (audio.getAttribute('src') !== selected.dataset.src) audio.src = selected.dataset.src;
  byId('trackTitle').textContent = selected.querySelector('b').textContent;
  byId('sideTag').textContent = 'Side ' + code[0];
  byId('scribble').textContent = code.startsWith('B') ? 'khush reh, madam ji ♡' : 'thoda sa filmy ♡';
  songButtons.forEach(button => {
    button.classList.toggle('selected', button === selected);
    button.setAttribute('aria-pressed', String(button === selected));
  });
  updateTime();
  setPlayerState();
}
const clips = {
  hum: { embed: 'https://platform.twitter.com/embed/Tweet.html?id=1334475951388803073', url: 'https://x.com/sidharth_shukla/status/1334475951388803073', title: 'Rumi and Agastya humming', description: 'Rumi aur Agastya, aur woh chhoti si dhun. Press play on the original cast clip.', link: 'Open the humming clip on X' },
  song: { embed: 'https://www.youtube-nocookie.com/embed/jkC3ReKVXBw?playsinline=1', url: 'https://www.youtube.com/watch?v=jkC3ReKVXBw', title: 'Ye Kya Hua by Shreya Ghoshal and Dev Negi', description: '“Ye Kya Hua” with Shreya Ghoshal and Dev Negi. Press play for the official title song.', link: 'Listen on YouTube' }
};
function showClip(key) {
  const clip = clips[key];
  const iframe = document.createElement('iframe');
  iframe.title = clip.title;
  iframe.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  iframe.src = clip.embed;
  byId('frame').replaceChildren(iframe);
  byId('streamDesc').textContent = clip.description;
  byId('platform').href = clip.url;
  byId('platform').textContent = clip.link;
  byId('hum').setAttribute('aria-pressed',String(key === 'hum'));
  byId('fullSong').setAttribute('aria-pressed',String(key === 'song'));
}
function playSelected() {
  if (audio.ended) audio.currentTime = 0;
  audio.play().catch(error => {
    if (error.name === 'AbortError') return;
    byId('playStatus').textContent = 'Tap to retry';
    byId('audioMsg').textContent = 'Playback paused. Press Play to retry.';
  });
}
function togglePlay() {
  pausedByListener = !audio.paused;
  if (pausedByListener) audio.pause();
  else playSelected();
}
function cueTrack(code) {
  selectTrack(code);
  if (!pausedByListener && audio.paused) playSelected();
}
byId('mainPlay').onclick = togglePlay;
byId('deckPlay').onclick = togglePlay;
songButtons.forEach(button => {
  button.onclick = () => {
    choseTrack = true;
    selectTrack(button.dataset.track);
    togglePlay();
  };
});
audio.addEventListener('play', () => { listenerStarted = true; setPlayerState(); });
audio.addEventListener('pause', setPlayerState);
audio.addEventListener('ended', () => {
  const next = trackButtons.get(activeTrack).nextElementSibling;
  if (activeTrack.startsWith('A') && next?.dataset.track?.startsWith('A')) cueTrack(next.dataset.track);
  else setPlayerState();
});
audio.addEventListener('timeupdate', updateTime);
byId('hum').onclick = () => showClip('hum');
byId('fullSong').onclick = () => showClip('song');
byId('watchClip').onclick = () => {
  audio.pause();
  stream.showModal();
  showClip('hum');
};
byId('closeStream').onclick = () => stream.close();
stream.addEventListener('close', () => byId('frame').replaceChildren());
stream.addEventListener('click', event => {
  if (event.target !== stream) return;
  const box = stream.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) stream.close();
});

const photos = [
  ['Prachee smiling outdoors in denim overalls and a yellow top','Achha, toh yeh hai woh famous smile.','Dear future photographer, jab subject aise hase, bas shutter daba dena. Baaki kaam ho gaya.'],
  ['Prachee smiling in a purple dress, framed by a white photo border','Purple ko bhi aaj compliment mil gaya.','Dress ka colour yaad rakhne ki koshish ki thi. Par photo band ki toh smile hi yaad rahi. Typical.'],
  ['Prachee looking to one side in a yellow kurta and a red-orange dupatta','Madam Ji, camera idhar tha.','Waise, jis taraf bhi dekh rahi thi, uss taraf waalon ka din toh ban gaya hoga.']
];
let photoIndex = 0;
const note = document.createElement('div');
note.className = 'back-note';
note.hidden = true;
byId('print').append(note);
function cuePhotos() {
  if (!choseTrack && activeTrack === 'A1' && !audio.paused) cueTrack('A2');
}
function flipPhoto(back) {
  note.hidden = !back;
  note.textContent = photos[photoIndex][2];
  byId('flipPhoto').setAttribute('aria-pressed',String(back));
  byId('flipPhoto').textContent = back ? 'See the photo' : 'Read the back';
  byId('photoStatus').textContent = back ? note.textContent : photos[photoIndex][1];
}
function changePhoto(delta) {
  photoIndex = (photoIndex + delta + photos.length) % photos.length;
  byId('photo').src = 'still-' + (photoIndex+1) + '.jpeg';
  byId('photo').alt = photos[photoIndex][0];
  byId('caption').textContent = photos[photoIndex][1];
  byId('count').textContent = (photoIndex+1) + ' / ' + photos.length;
  flipPhoto(false);
  if (!reduceMotion.matches) byId('print').animate([{opacity:.55,transform:'rotate(-1deg)'},{opacity:1,transform:'rotate(1deg)'}],{duration:380});
}
byId('prev').onclick = () => { cuePhotos(); changePhoto(-1); };
byId('next').onclick = () => { cuePhotos(); changePhoto(1); };
byId('flipPhoto').onclick = () => { cuePhotos(); flipPhoto(note.hidden); };
byId('flip').onclick = () => {
  cueTrack('B1');
  byId('letter').open = true;
  if (!reduceMotion.matches) art.querySelector('.art-inner').classList.add('cassette-flip');
  byId('letter').querySelector('summary').focus({preventScroll:true});
  byId('notes').scrollIntoView({block:'start'});
};
art.querySelector('.art-inner').addEventListener('animationend', event => event.currentTarget.classList.remove('cassette-flip'));
byId('letter').querySelector('summary').addEventListener('click', () => { if (!byId('letter').open) cueTrack('B1'); });
byId('letterSound').onclick = togglePlay;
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
  cueTrack('B2');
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
    if (phase<1 && !outro.hidden && byId('letter').open) wishFrame = requestAnimationFrame(draw);
  }
  wishFrame = requestAnimationFrame(draw);
};
for (let i=0; i<68; i++) {
  const bar = document.createElement('i');
  const envelope = Math.abs(Math.sin(i*.14) * Math.cos(i*.063));
  bar.style.height = (12 + 80*envelope*(.4 + .6*Math.abs(Math.sin(i*2.7)))) + '%';
  bar.style.setProperty('--delay', (-i*.13)+'s');
  byId('wave').append(bar);
}
art.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || reduceMotion.matches) return;
  const bounds = art.getBoundingClientRect();
  art.style.setProperty('--tilt-x', ((event.clientX-bounds.left)/bounds.width-.5)*12+'deg');
  art.style.setProperty('--tilt-y', (.5-(event.clientY-bounds.top)/bounds.height)*10+'deg');
});
art.addEventListener('pointerleave', () => { art.style.removeProperty('--tilt-x');art.style.removeProperty('--tilt-y'); });
