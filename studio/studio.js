(function(){
  'use strict';

  var SCENES = {
    s21: {
      tag: 'مشهد · ولد',
      src: '../assets/scene-s21.mp4',
      poster: '../assets/scene-s21.webp',
      line: '«هو ده. وآه إيه اللي جرى؟ ده أنا دايماً بخربها. جرى إيه يا عم الدبان إنت؟ مش وقتك خالص النهارده.»',
      hint: 'اقرأه مستغرب في الأول، وبعدين زهقان من اللي قدامك.'
    },
    s22: {
      tag: 'مشهد · بنت',
      src: '../assets/scene-s22.mp4',
      poster: '../assets/scene-s22.webp',
      line: '«هحاول أقلدكم عشان أعرف أتصرف إزاي مع أدريان المثالي، وأبقى مثالية.»',
      hint: 'اقرأه كأنك بتشرح خطة، بثقة ونفس طويل.'
    },
    s23: {
      tag: 'مشهد · بنت',
      src: '../assets/scene-s23.mp4',
      poster: '../assets/scene-s23.webp',
      line: '«كده بحاول أتحكم في كل حاجة بس في الآخر ببوظ كل حاجة.»',
      hint: 'هادي في الأول، وتعب في الآخر.'
    },
    s25: {
      tag: 'مشهد · بنت',
      src: '../assets/scene-s25.mp4',
      poster: '../assets/scene-s25.webp',
      line: '«العظمة كبرت ولا إيه؟ طب أنا زعلتك في حاجة؟ خالك إني كلت ورثك.»',
      hint: 'سؤال بمشاكسة، وبعدين حكاية قصيرة بضحكة.'
    },
    boy: {
      tag: 'مشهد · ولد',
      src: '../assets/scene-boy.mp4',
      poster: '../assets/scene-boy.webp',
      line: '«أيوه هو ده. وآه إيه اللي جرى؟ ده أنا دايماً بخربها.»',
      hint: 'اقرأه مستغرب في الأول، وفي الآخر زهقان من نفسك.'
    },
    spider: {
      tag: 'مشهد · ولد',
      src: '../assets/scene-spider.mp4',
      poster: '../assets/scene-spider.webp',
      line: '«يا عويل!»',
      hint: 'صرخة قصيرة بس. سيب باقي المشهد زي ما هو.'
    },
    girl: {
      tag: 'مشهد · بنت',
      src: '../assets/scene-girl.mp4',
      poster: '../assets/scene-girl.webp',
      line: '«إنتي حاسة بالملل؟ لا لا طبعاً لا.»',
      hint: 'اقرأه زي حد بيكلم صاحبه اللي زهقان، وبضحكة صغيرة.'
    },
    room: {
      tag: 'مشهد · بنت',
      src: '../assets/scene-room.mp4',
      poster: '../assets/scene-room.webp',
      line: '«شوفوا كلكم رسمي الجميل.»',
      hint: 'اقرأه بفخر وثقة، كأنك بتعرض شغلك على الكل.'
    },
    sky: {
      tag: 'مشهد · بنت',
      src: '../assets/scene-sky.mp4',
      poster: '../assets/scene-sky.webp',
      line: '«عشان كده بحاول أتحكم في كل حاجة بس في الآخر…»',
      hint: 'اقرأه هادي، كأنك بتفكر بصوت عالي.'
    },
    night: {
      tag: 'مشهد · بنت',
      src: '../assets/scene-night.mp4',
      poster: '../assets/scene-night.webp',
      line: '«بتفهم في كل حاجة بس في الآخر بتبوظ كل حاجة.»',
      hint: 'اقرأه بتعب وابتسامة صغيرة في الآخر.'
    }
  };

  var $ = function(id){ return document.getElementById(id); };
  var player = $('player'), frame = $('frame'), bar = $('bar'), tc = $('tc'), count = $('count'), countNum = $('countNum'), cap = $('cap');
  var recBtn = $('recBtn'), recTxt = $('recTxt'), watchBtn = $('watchBtn'), hearBtn = $('hearBtn');
  var after = $('after'), dl = $('dl'), dl2 = $('dl2'), sendBtn = $('send'), wa = $('wa');
  var msg = $('msg'), meter = $('meter'), lineEl = $('line'), sceneTag = $('sceneTag'), tap = $('tap');
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.st-scene'));

  var key = 's21', scene = SCENES.s21, state = 'idle', loaded = false;
  var micStream = null, ac = null, dest = null, analyser = null;
  var canvas = null, cctx = null, canvasStream = null, rafId = 0, meterRaf = 0;
  var rec = null, chunks = [], takeBlob = null, takeUrl = null, takeMime = '', hasVideo = false;
  var safetyTimer = 0, audioEl = null;

  var wm = new Image();
  wm.decoding = 'async';
  wm.src = '../assets/logo.webp';

  for(var i=0;i<16;i++){ meter.appendChild(document.createElement('i')); }
  var bars = Array.prototype.slice.call(meter.children);

  function sleep(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }

  function fmt(t){
    if(!isFinite(t)||t<0) t=0;
    var m=Math.floor(t/60), s=t-m*60;
    return (m<10?'0':'')+m+':'+(s<10?'0':'')+s.toFixed(1);
  }

  function setMsg(text, bad){
    msg.textContent = text;
    if(bad){ msg.setAttribute('data-tone','bad'); } else { msg.removeAttribute('data-tone'); }
  }

  function setState(s){
    state = s;
    frame.setAttribute('data-live', s==='rec' ? '1' : '0');
    frame.setAttribute('data-mode', s);
    recBtn.setAttribute('data-live', s==='rec' ? '1' : '0');
    recBtn.setAttribute('data-mode', s);
    recBtn.disabled = (s==='count' || s==='busy' || s==='watch');
    watchBtn.disabled = (s==='count' || s==='rec' || s==='busy');
    recTxt.textContent = s==='rec' ? 'وقّف التسجيل' : (s==='count' ? 'استعد…' : (s==='review' ? 'سجّل تاني' : 'سجّل صوتك'));
    after.hidden = (s!=='review');
    hearBtn.hidden = (s!=='review');
    dl.hidden = (s!=='review');
    watchBtn.hidden = (s==='review');
    meter.setAttribute('data-on', s==='rec' ? '1' : '0');
    if(s!=='rec'){ count.hidden = true; }
  }

  function loadScene(k){
    key = k; scene = SCENES[k];
  
  var fbtns = Array.prototype.slice.call(document.querySelectorAll('.st-fbtn'));
  fbtns.forEach(function(b){
    b.addEventListener('click', function(){
      var f = b.getAttribute('data-filter');
      fbtns.forEach(function(x){ x.setAttribute('aria-selected', String(x===b)); });
      tabs.forEach(function(t){
        var isNew = t.getAttribute('data-new') === '1';
        t.hidden = (f === 'new') && !isNew;
      });
      var cur = document.querySelector('.st-scene[aria-selected="true"]');
      if (cur && cur.hidden) {
        var first = tabs.filter(function(t){ return !t.hidden; })[0];
        if (first) first.click();
      }
    });
  });

  tabs.forEach(function(t){ t.setAttribute('aria-selected', String(t.getAttribute('data-scene')===k)); });
    resetTake();
    player.pause();
    player.preload = 'none';
    player.removeAttribute('src');
    player.poster = scene.poster;
    try{ player.load(); }catch(e){}
    loaded = false;
    sceneTag.textContent = scene.tag;
    lineEl.innerHTML = '<em>' + scene.line + '</em><small>' + scene.hint + '</small>';
    if(cap){ cap.textContent = scene.line.replace(/[«»]/g,'').trim(); }
    bar.style.width = '0%';
    tc.textContent = '00:00.0';
    frame.classList.remove('swap');
    lineEl.parentNode.classList.remove('swap');
    void frame.offsetWidth;
    frame.classList.add('swap');
    lineEl.parentNode.classList.add('swap');
    setState('idle');
    lineEl.parentNode.removeAttribute('data-take');
    setMsg('دوس على الفيديو يتشغّل، أو «سجّل صوتك» على طول.');
  }

  /* المشهد بيتحمّل بس لما يحتاجه */
  function ensureLoaded(){
    if(loaded) return;
    loaded = true;
    player.preload = 'auto';
    player.src = scene.src;
    try{ player.load(); }catch(e){}
  }

  function resetTake(){
    if(audioEl){ try{ audioEl.pause(); }catch(e){} }
    chunks = []; takeBlob = null;
    if(takeUrl){ URL.revokeObjectURL(takeUrl); takeUrl = null; }
    wa.hidden = true;
  }

  function restore(){
    if(audioEl){ try{ audioEl.pause(); }catch(e){} }
    player.pause();
    player.poster = scene.poster;
    player.muted = false;
    if(loaded){
      player.src = scene.src;
      try{ player.load(); }catch(e){}
    } else {
      player.removeAttribute('src');
    }
    bar.style.width = '0%';
    tc.textContent = '00:00.0';
  }

  /* ---------- الصوت ---------- */

  function pickMime(withVideo){
    if(!window.MediaRecorder) return '';
    var list = withVideo
      ? ['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm']
      : ['audio/mp4','audio/webm;codecs=opus','audio/webm'];
    for(var i=0;i<list.length;i++){
      try{ if(MediaRecorder.isTypeSupported(list[i])) return list[i]; }catch(e){}
    }
    return '';
  }

  function ensureAudio(){
    if(ac){
      if(ac.state==='suspended'){ ac.resume(); }
      return Promise.resolve(true);
    }
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
      setMsg('المتصفح ده مش بيدعم المايك. جرّب من كروم أو سفاري.', true);
      return Promise.resolve(false);
    }
    return navigator.mediaDevices.getUserMedia({
      audio:{ echoCancellation:false, noiseSuppression:false, autoGainControl:false, channelCount:1 }
    }).then(function(stream){
      micStream = stream;
      ac = new (window.AudioContext || window.webkitAudioContext)();
      var resume = ac.state === 'suspended' ? ac.resume() : Promise.resolve();
      return resume.then(function(){
        var src = ac.createMediaStreamSource(micStream);
        var hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 95; hp.Q.value = 0.7;
        var comp = ac.createDynamicsCompressor();
        comp.threshold.value = -22; comp.knee.value = 10; comp.ratio.value = 3;
        comp.attack.value = 0.004; comp.release.value = 0.18;
        var gain = ac.createGain(); gain.gain.value = 1.25;
        dest = ac.createMediaStreamDestination();
        analyser = ac.createAnalyser(); analyser.fftSize = 1024; analyser.smoothingTimeConstant = 0.72;
        var node = src.connect(hp);
        var gateReady = (ac.audioWorklet && ac.audioWorklet.addModule)
          ? ac.audioWorklet.addModule('gate-worklet.js').then(function(){
              var gate = new AudioWorkletNode(ac,'unitone-gate',{ numberOfInputs:1, numberOfOutputs:1, outputChannelCount:[1] });
              hp.connect(gate);
              return gate;
            }).catch(function(){ return null; })
          : Promise.resolve(null);
        return gateReady.then(function(gate){
          (gate || hp).connect(comp);
          comp.connect(gain);
          gain.connect(dest);
          gain.connect(analyser);
          return true;
        });
      });
    }).catch(function(e){
      var n = (e && e.name) || 'خطأ';
      if(n==='NotAllowedError' || n==='SecurityError'){
        setMsg('المايك مرفوض. اسمح للمتصفح بالمايك من إعدادات الموقع، وجرب تاني.', true);
      } else if(n==='NotFoundError' || n==='OverconstrainedError'){
        setMsg('مفيش مايك متاح على الجهاز ده.', true);
      } else {
        setMsg('مش قادرين نفتح المايك (' + n + ').', true);
      }
      return false;
    });
  }

  function startMeter(){
    if(!analyser) return;
    var data = new Uint8Array(analyser.fftSize);
    var tick = function(){
      analyser.getByteTimeDomainData(data);
      var sum = 0, v;
      for(var i=0;i<data.length;i++){ v = (data[i]-128)/128; sum += v*v; }
      var lvl = Math.min(1, Math.sqrt(sum/data.length) * 4.4);
      for(var j=0;j<bars.length;j++){
        var h = 4 + Math.max(0, lvl - (j/bars.length)*0.72) * 62;
        bars[j].style.height = Math.max(4, Math.min(52, h)) + 'px';
      }
      meterRaf = requestAnimationFrame(tick);
    };
    cancelAnimationFrame(meterRaf);
    tick();
  }

  function stopMeter(){
    cancelAnimationFrame(meterRaf);
    bars.forEach(function(b){ b.style.height = '4px'; });
  }

  /* ---------- التسجيل ---------- */

  function drawLoop(){
    cancelAnimationFrame(rafId);
    var step = function(){
      if(state!=='rec'){ return; }
      if(player.readyState >= 2 && canvas){
        var vw = player.videoWidth || 478, vh = player.videoHeight || 268;
        var cw = canvas.width, ch = canvas.height;
        var s = Math.max(cw/vw, ch/vh);
        var w = vw*s, h = vh*s;
        cctx.drawImage(player, (cw-w)/2, (ch-h)/2, w, h);
        if(wm.complete && wm.naturalWidth){
          var ws = Math.round(cw * 0.058), wp = Math.round(cw * 0.022);
          cctx.save();
          cctx.globalAlpha = 0.9;
          cctx.shadowColor = 'rgba(0,0,0,.55)';
          cctx.shadowBlur = 7;
          cctx.drawImage(wm, wp, ch - ws - wp, ws, ws);
          cctx.restore();
        }
      }
      rafId = requestAnimationFrame(step);
    };
    step();
  }

  function drawOnce(){
    if(!canvas || !cctx) return;
    if(player.readyState < 2) return;
    var vw = player.videoWidth || 478, vh = player.videoHeight || 268;
    var cw = canvas.width, ch = canvas.height;
    var s = Math.max(cw/vw, ch/vh);
    var w = vw*s, h = vh*s;
    cctx.drawImage(player, (cw-w)/2, (ch-h)/2, w, h);
    if(wm.complete && wm.naturalWidth){
      var ws = Math.round(cw * 0.058), wp = Math.round(cw * 0.022);
      cctx.save();
      cctx.globalAlpha = 0.9;
      cctx.shadowColor = 'rgba(0,0,0,.55)';
      cctx.shadowBlur = 7;
      cctx.drawImage(wm, wp, ch - ws - wp, ws, ws);
      cctx.restore();
    }
  }

  function waitReady(){
    if(player.readyState >= 2 && player.videoWidth) return Promise.resolve();
    return new Promise(function(resolve){
      var done = false;
      var fin = function(){ if(done) return; done = true; player.removeEventListener('loadeddata', fin); player.removeEventListener('canplay', fin); resolve(); };
      player.addEventListener('loadeddata', fin);
      player.addEventListener('canplay', fin);
      setTimeout(fin, 2600);
    });
  }

  function startTake(){
    resetTake();
    return ensureAudio().then(function(ok){
      if(!ok) return;
      hasVideo = !!(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream && window.MediaStream);
      var stream;
      if(hasVideo){
        canvas = document.createElement('canvas');
        canvas.width = 720; canvas.height = 308;
        cctx = canvas.getContext('2d');
        try{ canvasStream = canvas.captureStream(30); }catch(e){ hasVideo = false; }
      }
      if(hasVideo && canvasStream){
        stream = new MediaStream(canvasStream.getVideoTracks().concat(dest.stream.getAudioTracks()));
      } else {
        stream = dest.stream;
      }
      var mime = pickMime(hasVideo);
      try{
        rec = mime ? new MediaRecorder(stream, { mimeType:mime, videoBitsPerSecond:2600000, audioBitsPerSecond:128000 }) : new MediaRecorder(stream);
      }catch(e){
        try{ rec = new MediaRecorder(stream); }catch(e2){
          setMsg('المتصفح ده مش بيسجل صوت. جرّب من كروم.', true);
          setState('idle');
          return;
        }
      }
      takeMime = rec.mimeType || mime || '';
      chunks = [];
      rec.ondataavailable = function(e){ if(e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = finalize;
      player.pause();
      player.currentTime = 0;
      player.muted = true;
      return waitReady().then(function(){
        setState('rec');
        setMsg('بنسجل… اقرأ السطر دلوقتي.');
        startMeter();
        if(hasVideo && canvasStream){
          drawOnce();
          drawLoop();
        }
        /* التسجيل يبدأ قبل التشغيل في نفس اللحظة — من غير أي انتظار */
        try{ rec.start(120); }catch(e){ setMsg('التسجيل مشتغلش. جرّب تاني.', true); setState('idle'); return; }
        var p = player.play();
        if(p && p.catch){ p.catch(function(){}); }
        safetyTimer = setTimeout(stopTake, ((player.duration || 6) + 2.2) * 1000);
      });
    });
  }

  function stopTake(){
    clearTimeout(safetyTimer);
    if(state !== 'rec') return;
    cancelAnimationFrame(rafId);
    stopMeter();
    player.pause();
    try{ if(rec && rec.state !== 'inactive') rec.stop(); }catch(e){}
    if(canvasStream){ canvasStream.getVideoTracks().forEach(function(t){ try{ t.stop(); }catch(e){} }); canvasStream = null; }
    setState('busy');
    setMsg('بنجهز التسجيل…');
  }

  function finalize(){
    if(!chunks.length){
      setState('idle');
      setMsg('التسجيل طلع فاضي. جرّب تاني.', true);
      return;
    }
    takeBlob = new Blob(chunks, { type: takeMime || (hasVideo ? 'video/webm' : 'audio/webm') });
    if(takeBlob.size < 3000){
      setState('idle');
      setMsg('التسجيل قصير أوي. جرّب تاني وخليك قريب من المايك.', true);
      return;
    }
    if(takeUrl) URL.revokeObjectURL(takeUrl);
    takeUrl = URL.createObjectURL(takeBlob);
    var isMp4 = takeBlob.type.indexOf('mp4') > -1;
    var isAudio = takeBlob.type.indexOf('audio') === 0;
    var ext = isMp4 ? (isAudio ? 'm4a' : 'mp4') : 'webm';
    dl.href = takeUrl;
    dl.download = 'unitone-dub-' + key + '.' + ext;
    if(dl2){ dl2.href = takeUrl; dl2.download = dl.download; }
    setState('review');
    lineEl.parentNode.setAttribute('data-take','1');
    setMsg(hasVideo ? 'ده المشهد بصوتك. نزّله من الزرار اللي على الفيديو، وبعدين ارفقه في واتساب يونيتون.' : 'ده صوتك على المشهد (المتصفح ده مش بيسجل الفيديو) — تقدر تحفظ الصوت وتبعته.');
    playTake();
  }

  function playTake(){
    if(!takeUrl) return;
    if(hasVideo){
      player.pause();
      player.src = takeUrl;
      player.muted = false;
      player.currentTime = 0;
      var p = player.play();
      if(p && p.catch){ p.catch(function(){}); }
    } else {
      if(!audioEl){
        audioEl = document.createElement('audio');
        audioEl.setAttribute('playsinline','');
        document.body.appendChild(audioEl);
      }
      player.pause();
      player.src = scene.src;
      player.muted = true;
      player.currentTime = 0;
      audioEl.src = takeUrl;
      audioEl.currentTime = 0;
      var a = player.play(); if(a && a.catch){ a.catch(function(){}); }
      var b = audioEl.play(); if(b && b.catch){ b.catch(function(){}); }
    }
  }

  function arm(){
    setState('count');
    player.pause();
    player.muted = true;
    player.currentTime = 0;
    var seq = ['3','2','1'];
    var i = 0;
    var next = function(){
      if(i >= seq.length){ count.hidden = true; count.removeAttribute('data-tick'); startTake(); return; }
      countNum.textContent = seq[i];
      count.hidden = false;
      count.removeAttribute('data-tick');
      void count.offsetWidth;
      count.setAttribute('data-tick','1');
      i++;
      setTimeout(next, 620);
    };
    ensureLoaded();
    ensureAudio().then(function(ok){
      if(!ok){ setState('idle'); return; }
      next();
    });
  }

  /* ---------- المشاركة ---------- */

  function sendTake(){
    wa.hidden = false;
    setMsg('افتح واتساب، دوس على المشبك، وارفق الفيديو اللي نزّلته.');
  }

  /* ---------- الأحداث ---------- */

  player.addEventListener('ended', function(){
    if(state === 'rec'){ setTimeout(stopTake, 70); }
    frame.setAttribute('data-playing','0');
  });

  player.addEventListener('play', function(){ frame.setAttribute('data-playing','1'); });
  player.addEventListener('pause', function(){ frame.setAttribute('data-playing','0'); });

  function togglePlay(){
    if(state==='count' || state==='rec' || state==='busy') return;
    if(!loaded && !takeUrl){ ensureLoaded(); }
    if(player.paused){
      player.muted = !takeUrl ? false : player.muted;
      var p = player.play();
      if(p && p.catch){ p.catch(function(){}); }
    } else {
      player.pause();
    }
  }
  if(tap){ tap.addEventListener('click', togglePlay); }

  tabs.forEach(function(t){
    t.addEventListener('click', function(){
      if(state==='rec' || state==='count' || state==='busy') return;
      var k = t.getAttribute('data-scene');
      if(k !== key) loadScene(k);
    });
  });

  recBtn.addEventListener('click', function(){
    if(state==='rec'){ stopTake(); return; }
    if(state==='count' || state==='busy'){ return; }
    if(state==='review'){ restore(); }
    arm();
  });

  watchBtn.addEventListener('click', function(){
    if(state==='review'){ restore(); setState('idle'); }
    ensureLoaded();
    player.muted = false;
    player.currentTime = 0;
    setState('watch');
    setMsg('اتفرج وبص على الشخصية وهي بتتكلم.');
    var p = player.play();
    if(p && p.catch){ p.catch(function(){ setState('idle'); }); }
  });

  hearBtn.addEventListener('click', function(){ playTake(); });
  sendBtn.addEventListener('click', sendTake);

  player.addEventListener('timeupdate', function(){
    if(state==='watch' || state==='rec'){
      var d = player.duration || 6;
      bar.style.width = Math.min(100, (player.currentTime/d)*100) + '%';
      tc.textContent = fmt(player.currentTime);
    }
  });

  player.addEventListener('ended', function(){
    if(state==='watch'){
      setState('idle');
      setMsg('لو جاهز، دوس «سجّل صوتك».');
    } else if(state==='rec'){
      stopTake();
    } else if(state==='review'){
      if(audioEl){ try{ audioEl.pause(); }catch(e){} }
      bar.style.width = '100%';
    }
  });

  loadScene('s21');
})();
