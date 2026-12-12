/* يونيتون — تسجيل التطبيق وزر التثبيت */
(function(){
  'use strict';

  if('serviceWorker' in navigator){
    window.addEventListener('load', function(){
      navigator.serviceWorker.register('/sw.js', {scope:'/'}).catch(function(){});
    });
  }

  var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
                   window.navigator.standalone === true;
  if(standalone) return;

  var KEY = 'unitone-install-hide';
  try{
    var hid = parseInt(localStorage.getItem(KEY) || '0', 10);
    if(hid && Date.now() - hid < 10 * 24 * 3600 * 1000) return;
  }catch(e){}

  var deferred = null, bar = null, built = false;

  function build(mode){
    if(built) return;
    built = true;
    bar = document.createElement('div');
    bar.className = 'pwa';
    bar.id = 'pwaBar';
    bar.setAttribute('role', 'dialog');
    bar.setAttribute('aria-label', 'تثبيت تطبيق يونيتون');
    var isIOS = mode === 'ios';
    bar.innerHTML =
      '<img src="/assets/icon-192.png" alt="" width="38" height="38" class="pwa-ic">' +
      '<div class="pwa-tx">' +
        '<b>ثبّت تطبيق يونيتون</b>' +
        '<span>' + (isIOS
          ? 'من زرار المشاركة في سفاري اختار «إضافة إلى الشاشة الرئيسية».'
          : 'يفتح من الشاشة الرئيسية لوحده، من غير متصفح.') + '</span>' +
      '</div>' +
      (isIOS ? '' : '<button class="pwa-go" type="button" id="pwaGo">ثبّت</button>') +
      '<button class="pwa-x" type="button" id="pwaX" aria-label="إغلاق">✕</button>';
    document.body.appendChild(bar);
    requestAnimationFrame(function(){ bar.classList.add('on'); });

    var x = bar.querySelector('#pwaX');
    if(x) x.addEventListener('click', hide);
    var go = bar.querySelector('#pwaGo');
    if(go) go.addEventListener('click', function(){
      if(!deferred) return;
      deferred.prompt();
      deferred.userChoice.then(function(c){
        if(c && c.outcome === 'accepted'){ hide(true); }
        deferred = null;
      }).catch(function(){});
    });
  }

  function hide(forever){
    try{ localStorage.setItem(KEY, String(Date.now())); }catch(e){}
    var el = bar;
    if(el){
      el.classList.remove('on');
      setTimeout(function(){ if(el.parentNode) el.parentNode.removeChild(el); }, 260);
    }
    bar = null; built = false;
    if(forever){ deferred = null; }
  }

  window.addEventListener('beforeinstallprompt', function(e){
    e.preventDefault();
    deferred = e;
    build('prompt');
  });

  window.addEventListener('appinstalled', function(){ hide(true); });

  var ua = navigator.userAgent || '';
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isSafari = isIOS && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
  if(isIOS && isSafari){
    window.addEventListener('load', function(){
      setTimeout(function(){ if(!built) build('ios'); }, 3200);
    });
  }
})();
