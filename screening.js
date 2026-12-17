(() => {
  const box = $('#cinema'), movie = box.querySelector('video'), curtain = $('#curtain');
  const begin = $('#begin');
  let timer;
  function wake() {
    box.classList.remove('quiet');
    clearTimeout(timer);
    if (!movie.paused && curtain.hidden) timer = setTimeout(() => box.classList.add('quiet'), 1900);
  }
  function screen(cut = 'bloom', playNow = true) {
    pause();
    if (!box.open) box.showModal();
    box.classList.remove('closed');
    curtain.hidden = true;
    movie.controls = playNow;
    begin.hidden = playNow;
    const videoFile = cut + '.mp4?v=perennial4';
    box.classList.remove('playing');
    box.classList.toggle('waking',cut === 'bloom');
    movie.preload = 'auto';
    movie.poster = cut === 'bloom' ? 'dawn.jpg?v=perennial4' : '';
    if (movie.getAttribute('src') !== videoFile) {
      movie.setAttribute('src', videoFile);
      movie.setAttribute('aria-label', {bloom:'The Unforgetting Bloom', keep:'Keep the petal',release:'Let it fall'}[cut]);
      movie.load();
    }
    if (movie.readyState !== 0) movie.currentTime = 0;
    (playNow ? movie : begin).focus({preventScroll:true});
    wake();
    if (playNow) movie.play().catch(() => {begin.hidden=false;wake()});
  }
  $('.filmstart').onclick = () => screen();
  box.onclose = () => {
    movie.pause();
    if (location.hash === '#film') history.replaceState(null,'',location.pathname + location.search);
  };
  for (const name of ['pointermove','pointerdown','keydown','focusin']) box.addEventListener(name, wake);
  movie.onpause = wake;
  movie.onplaying = () => {box.classList.add('playing');begin.hidden=true;movie.controls=true;wake()};
  begin.onclick = () => {
    begin.hidden = true;
    movie.controls = true;
    movie.play().catch(()=>{begin.hidden=false});
  };
  movie.onended = () => {
    if (document.fullscreenElement === movie) document.exitFullscreen().catch(() => {});
    movie.controls = false;
    box.classList.remove('waking','playing');
    box.classList.add('closed');
    curtain.hidden = false;
    wake();
    curtain.querySelector('button').focus({preventScroll:true});
  };
  curtain.querySelectorAll('[data-cut]').forEach(b => b.onclick = () => screen(b.dataset.cut));
  function take(scene) {
    if (box.open) box.close();
    if(scene === 'edit') openScene('edit','rose',{petal:96,t:32});
    else if(scene === 'orbit') openScene('orbit','lily',{t:0});
    else openScene('room');
  }
  curtain.querySelectorAll('[data-study]').forEach(b => b.onclick = () => take(b.dataset.study));
  function enter() {
    if (location.hash === '#film') screen('bloom', false);
    if (location.hash === '#rose') take('edit');
    if (location.hash === '#lily') take('orbit');
  }
  window.addEventListener('hashchange', enter);
  enter();
})();
