(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const photoURL = file => `assets/${file}.webp`;
  const originals = [
    ['silk', '李诗妍舞动红黄长绸，仰身画出一道弧线'],
    ['wish', '李诗妍仰望指尖，双手向上舒展'],
    ['turn', '李诗妍转身扬起两道彩绸'],
    ['moon', '李诗妍侧身舒展，单手指向上方'],
    ['bloom', '李诗妍在舞台灯光下举起双手'],
    ['flight', '李诗妍张开双臂，裙摆随舞步展开']
  ].map(([file, alt]) => ({ src: photoURL(file), alt }));
  const viewer = $('viewer');
  const frame = $('photo-frame');
  const large = $('large');
  const film = $('film');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canAnimate = () => !reduced.matches && $('motion').querySelector('use').getAttribute('href') === '#pause' && typeof frame.animate === 'function';
  const limit = 6;
  let photos = originals, added = [], index = 0, toast, persistent = true;
  function message(text) {
    clearTimeout(toast);
    $('notice').textContent = text;
    toast = setTimeout(() => $('notice').textContent = '', 3600);
  }
  function hang() {
    photos = [...added, ...originals];
    const layer = $('ornaments');
    layer.replaceChildren();
    // Opposite slots share a picture until the user adds a new one.
    for (let i = 0; i < 12; i++) {
      const n = i < photos.length ? i : i - 6;
      const photo = photos[n];
      const button = document.createElement('button');
      button.className = 'charm';
      button.hidden = true;
      button.setAttribute('aria-label', `放大第 ${n+1} 张照片：${photo.alt}`);
      button.setAttribute('aria-haspopup', 'dialog');
      const img = new Image();
      img.alt = '';
      img.draggable = false;
      img.src = photo.src;
      const ball = document.createElement('span');
      ball.className = 'bauble';
      ball.append(img);
      button.append(ball);
      button.onclick = () => show(n, ball);
      layer.append(button);
    }
    film.replaceChildren();
    photos.forEach((photo, n) => {
      const thumb = document.createElement('button');
      thumb.setAttribute('aria-label', `查看第 ${n+1} 张照片`);
      const img = new Image();
      img.src = photo.src;
      img.alt = '';
      thumb.append(img);
      thumb.onclick = () => update(n - index);
      film.append(thumb);
    });
    $('prints').querySelectorAll('img').forEach((el,i) => el.src = photos[[1,0,2][i]].src);
    const space = limit - added.length;
    $('local').textContent = (persistent ? '照片仅保存在此浏览器' : '当前仅能临时展示，刷新后不保留') + (space ? `，还可添加 ${space} 张` : '，已添加 6 张');
    $('add').querySelector('span').textContent = space ? '添加照片' : '管理照片';
    document.dispatchEvent(new Event('card-photos'));
  }
  function focusThumb(smooth) {
    const current = film.children[index];
    for (const thumb of film.children) thumb.setAttribute('aria-current', String(thumb === current));
    const offset = current.getBoundingClientRect().left - film.getBoundingClientRect().left;
    film.scrollTo({ left: film.scrollLeft + offset - (film.clientWidth - current.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'instant' });
  }
  function setRatio(img) {
    frame.style.setProperty('--ratio', img.naturalWidth ? img.naturalWidth / img.naturalHeight : 1);
  }
  large.onload = () => setRatio(large);
  function update(step) {
    index = (index + step + photos.length) % photos.length;
    const photo = photos[index];
    setRatio(film.children[index].firstChild);
    large.src = photo.src;
    large.alt = photo.alt;
    $('remove').hidden = !photo.blob;
    $('count').textContent = `${index + 1} / ${photos.length}`;
    if (!viewer.open) return;
    focusThumb(canAnimate());
    if (step && canAnimate()) {
      large.getAnimations().forEach(a => a.cancel());
      large.animate([{ transform: `translateX(${Math.sign(step)*6}%)`, opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 215, easing: 'ease-out' });
    }
  }
  function sparkle() {
    // The burst stays around the edge of the frame, never across a face.
    for (let i = 0; i < 20; i++) {
      const spark = document.createElement('i');
      spark.className = 'spark';
      spark.setAttribute('aria-hidden', 'true');
      const a = (i + .2) * Math.PI / 10;
      const x = Math.cos(a), y = Math.sin(a), r = 49 / Math.max(Math.abs(x), Math.abs(y));
      spark.style.left = `${50 + x*r}%`;
      spark.style.top = `${50 + y*r}%`;
      spark.style.background = ['#94faff','#fbc6ff','#ffebbc'][i % 3];
      frame.append(spark);
      const distance = 25 + (i % 4) * 11;
      const effect = spark.animate([
        { transform: 'scale(.2)', opacity: 0 },
        { transform: `translate(${distance*x*.25}px,${distance*y*.25}px) rotate(12deg) scale(${i%2 ? 1 : 1.5})`, opacity: 1, offset: .38 },
        { transform: `translate(${distance*x}px,${distance*y}px) rotate(60deg) scale(.2)`, opacity: 0 }
      ], { duration: 520 + (i % 3) * 80, delay: 230 + (i % 5) * 27, easing: 'ease-out' });
      effect.onfinish = effect.oncancel = () => spark.remove();
    }
  }
  function show(n, origin) {
    const source = origin?.getBoundingClientRect();
    index = n;
    update(0);
    open(viewer);
    focusThumb(false);
    if (!canAnimate()) return;
    const rect = frame.getBoundingClientRect();
    const dx = source ? source.left + source.width/2 - rect.left - rect.width/2 : 0;
    const dy = source ? source.top + source.height/2 - rect.top - rect.height/2 : 14;
    const scale = source ? source.width/rect.width : .9;
    frame.animate([
      { transform: `translate(${dx}px,${dy}px) scale(${scale})`, opacity: .55 },
      { transform: 'none', opacity: 1 }
    ], { duration: source ? 450 : 270, easing: 'cubic-bezier(.16,.82,.23,1)' });
    for (const bar of viewer.querySelectorAll('.viewer-top,.viewer-nav')) {
      bar.animate([{ opacity: 0 }, { opacity: 1 }], { delay: 130, duration: 200, fill: 'backwards' });
    }
    sparkle();
  }
  viewer.addEventListener('close', () => {
    viewer.getAnimations?.({ subtree: true }).forEach(a => a.cancel());
    frame.querySelectorAll('.spark').forEach(el => el.remove());
  });
  viewer.querySelector('.prev').onclick = () => update(-1);
  viewer.querySelector('.next').onclick = () => update(1);
  for (const dialog of document.querySelectorAll('dialog')) {
    dialog.querySelector('.close').onclick = () => dialog.close();
    dialog.addEventListener('click', e => {
      if (e.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => document.dispatchEvent(new CustomEvent('card-overlay', { detail: false })));
  }
  function open(dialog) {
    dialog.showModal();
    dialog.scrollTop = 0;
    document.dispatchEvent(new CustomEvent('card-overlay', { detail: true }));
  }
  $('open-note').onclick = () => open($('letter'));
  $('prints').onclick = $('open-album').onclick = () => show(0);
  viewer.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') update(-1);
    if (e.key === 'ArrowRight') update(1);
  });
  let start;
  $('large').addEventListener('touchstart', e => { start = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
  $('large').addEventListener('touchend', e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > Math.max(36, Math.abs(dy))) update(dx > 0 ? -1 : 1);
    start = null;
  });

  // Store compressed copies, never the original files or their metadata.
  const picker = $('picker');
  const add = $('add');
  let db;
  function connect() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('christmas-tree-shiyan', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('album');
      request.onsuccess = () => resolve(request.result);
      request.onerror = request.onblocked = reject;
    });
  }
  function storage(blobs) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction('album', blobs ? 'readwrite' : 'readonly');
      const store = tx.objectStore('album');
      const request = blobs ? store.put(blobs, 'photos') : store.get('photos');
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = tx.onerror = reject;
    });
  }
  function localPhoto(blob) {
    return { blob, src: URL.createObjectURL(blob), alt: '我添加的照片' };
  }
  async function restore() {
    add.disabled = true;
    try {
      db = await connect();
      const saved = await storage();
      if (saved?.length) added = saved.slice(0, limit).map(localPhoto);
    } catch {
      persistent = false;
    } finally {
      hang();
      add.disabled = false;
    }
  }
  async function compress(file) {
    if (file.size > 30 * 1024 * 1024 || file.type === 'image/svg+xml') throw Error('Unsupported image');
    const img = new Image();
    img.src = URL.createObjectURL(file);
    try {
      await img.decode();
      const scale = Math.min(1, 1440 / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#0a0e27';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .87));
      if (!blob) throw Error('Image encoding failed');
      return blob;
    } finally { URL.revokeObjectURL(img.src); }
  }
  add.onclick = () => added.length === limit ? show(0) : picker.click();
  picker.onchange = async () => {
    const files = Array.from(picker.files);
    picker.value = '';
    if (!files.length) return;
    add.disabled = true;
    $('remove').disabled = true;
    const fresh = [];
    const space = limit - added.length;
    let failed = 0;
    for (const file of files.slice(0, space)) {
      add.querySelector('span').textContent = `处理中 ${fresh.length + failed + 1}/${Math.min(files.length, space)}`;
      try { fresh.push(localPhoto(await compress(file))); } catch { failed++; }
    }
    if (fresh.length) {
      added = [...fresh, ...added];
      if (persistent) {
        try { await storage(added.map(photo => photo.blob)); } catch { persistent = false; }
      }
      if (viewer.open) index += fresh.length;
    }
    hang();
    if (viewer.open) update(0);
    add.disabled = $('remove').disabled = false;
    const text = [];
    if (fresh.length) text.push(`${fresh.length} 张照片已挂到树上`);
    if (failed) text.push(`${failed} 张无法读取，请选 30 MB 以内的 JPG 或 PNG`);
    if (files.length > space) text.push(`已选取前 ${space} 张`);
    if (!persistent) text.push('未能保存，刷新后将丢失新照片');
    message(text.join('。'));
  };
  $('remove').onclick = async () => {
    const photo = photos[index];
    if (!photo.blob || !confirm('从圣诞树移除这张照片？手机相册里的原图不会被删除。')) return;
    const remaining = added.filter(item => item !== photo);
    $('remove').disabled = add.disabled = true;
    try {
      if (db) await storage(remaining.map(item => item.blob));
      persistent = Boolean(db);
    } catch {
      if (persistent) {
        alert('没有移除成功，请重试。');
        return;
      }
    } finally { $('remove').disabled = add.disabled = false; }
    URL.revokeObjectURL(photo.src);
    added = remaining;
    hang();
    viewer.close();
    add.focus({ preventScroll: true });
    message('已从圣诞树移除');
  };
  hang();
  restore();

  // A quiet music-box arrangement of We Wish You a Merry Christmas. No audio until a tap.
  let audio, timer, next;
  const music = $('music');
  const melody = 'G3 C4 C4/ B3/ A3/ G3/ A3 D4 D4/ C4/ B3/ A3/ B3 E4 E4/ D4/ C4/ B3/ A3 G3 G3 A3 D4 B3 C4:2 G3 C4 C4 C4 B3:2 B3 C4 B3 A3 G3:2 D4 E4 D4 C4 G4 G3 G3 A3 D4 B3 C4:3'.split(' ');
  const pitch = { C: 0, D: 2, E: 4, G: 7, A: 9, B: 11 };
  function bell(freq, at, volume) {
    const tone = audio.createOscillator(), gain = audio.createGain();
    tone.frequency.value = freq;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + .012);
    gain.gain.exponentialRampToValueAtTime(.0001, at + 1.65);
    tone.connect(gain).connect(audio.destination);
    tone.start(at); tone.stop(at + 1.7);
  }
  function verse() {
    let t = next;
    for (const note of melody) {
      const f = 523.25 * 2 ** ((pitch[note[0]] + 12 * (Number(note[1])-4)) / 12);
      bell(f, t, .055); bell(f * 2.003, t, .009);
      t += .41 * (note.endsWith('/') ? .5 : Number(note[3] || 1));
    }
    next = t + 1.25;
    timer = setTimeout(verse, (next - audio.currentTime - .35) * 1000);
  }
  function stopMusic() {
    clearTimeout(timer);
    audio?.close(); audio = null;
    music.setAttribute('aria-pressed', 'false');
    music.setAttribute('aria-label', music.title = '播放音乐');
  }
  music.onclick = async () => {
    if (audio) return stopMusic();
    const ctx = audio = new (window.AudioContext || window.webkitAudioContext)();
    try {
      await ctx.resume();
      if (audio !== ctx) return;
      next = audio.currentTime + .05;
      verse();
      music.setAttribute('aria-pressed', 'true');
      music.setAttribute('aria-label', music.title = '停止音乐');
    } catch { stopMusic(); }
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden && audio) stopMusic(); });
})();
