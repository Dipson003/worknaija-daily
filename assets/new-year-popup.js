(function () {
  'use strict';
  // Happy New Year popup: 1 January 2027 only, Africa/Lagos, once per visitor.
  var KEY = 'wnNewYear2027SeenV2';
  // Lagos is UTC+1 all year: compute manually so mobile Intl/localStorage
  // quirks can never silently suppress the popup.
  var lagos = new Date(Date.now() + 60 * 60 * 1000);
  if (!(lagos.getUTCFullYear() === 2027 && lagos.getUTCMonth() === 0 && lagos.getUTCDate() === 1)) return;
  try { if (window.localStorage && localStorage.getItem(KEY)) return; } catch (e) {}

  var css = [
    '.wnNyOverlay{position:fixed;top:0;right:0;bottom:0;left:0;z-index:9999;background:rgba(10,24,18,.62);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Inter,Arial,Helvetica,sans-serif}',
    '.wnNyCard{position:relative;width:780px;max-width:96vw;max-height:calc(100vh - 32px);max-height:calc(100dvh - 32px);overflow-y:auto;background:#fff;box-shadow:0 22px 60px rgba(0,0,0,.5);box-sizing:border-box}',
    '.wnNyCard *{box-sizing:border-box}',
    '.wnNyStrip{display:flex;height:10px}.wnNyStrip i{flex:1}.wnNyStrip i:nth-child(1){background:#123528}.wnNyStrip i:nth-child(2){background:#b2492c}.wnNyStrip i:nth-child(3){background:#c07f1d}.wnNyStrip i:nth-child(4){background:#274268}',
    '.wnNyX{position:absolute;top:10px;right:10px;width:52px;height:52px;border-radius:50%;background:#0a0a0a;color:#fff;border:3px solid #fff;font-size:30px;line-height:1;cursor:pointer;z-index:3;box-shadow:0 6px 18px rgba(0,0,0,.35)}',
    '.wnNyTop{position:relative;background:#d9ecd9 repeating-linear-gradient(100deg,transparent 0 70px,rgba(18,53,40,.10) 70px 86px,transparent 86px 158px);text-align:center;padding:38px 28px 32px;overflow:hidden}',
    '.wnNyTop:before,.wnNyTop:after{content:"";position:absolute;border-radius:50%}.wnNyTop:before{width:190px;height:190px;right:-80px;top:-95px;background:rgba(192,127,29,.22)}.wnNyTop:after{width:150px;height:150px;left:-70px;bottom:-85px;background:rgba(178,73,44,.16)}',
    '.wnNyKicker{position:relative;z-index:1;letter-spacing:3px;font-weight:800;color:#a63e24;font-size:14px}',
    '.wnNyH{position:relative;z-index:1;margin:14px 0 8px;color:#0f3526;font-size:104px;font-size:clamp(52px,11vw,104px);line-height:.98;letter-spacing:2px;font-weight:900}',
    '.wnNyRule{position:relative;z-index:1;width:150px;height:6px;background:#c07f1d;margin:10px auto 14px;border-radius:99px}',
    '.wnNySub{position:relative;z-index:1;letter-spacing:8px;color:#b2492c;font-size:42px;font-size:clamp(24px,5vw,42px);font-weight:900}',
    '.wnNyWish{position:relative;z-index:1;letter-spacing:2px;font-weight:800;color:#18231c;margin:16px 0 22px;font-size:14px}',
    '.wnNyBtns{position:relative;z-index:1;display:flex;justify-content:center;gap:2px;flex-wrap:wrap}',
    '.wnNyBtns a{background:#123528;color:#fff;text-decoration:none;padding:17px 34px;letter-spacing:2px;font-weight:800;font-size:14px;min-width:min(290px,44%);border-bottom:5px solid #c07f1d}',
    '.wnNySmall{position:relative;z-index:1;color:#435248;font-size:13px;margin-top:16px;font-weight:700}',
    '.wnNyBottom{background:#fff;padding:28px 44px 22px}',
    '.wnNyRow{display:flex;gap:28px;align-items:center;justify-content:space-between;flex-wrap:wrap}',
    '.wnNyRow b{letter-spacing:1px;line-height:1.5;color:#18231c}',
    '.wnNyWa{display:flex;border:2px solid #9db3a4;text-decoration:none;color:#435248;flex:1;min-width:240px;max-width:360px}',
    '.wnNyWa span{padding:15px 16px;flex:1}.wnNyWa i{background:#123528;color:#fff;font-style:normal;padding:15px 20px;font-weight:900}',
    '.wnNyCont{display:block;text-align:center;border-top:1px solid #ddd;margin-top:22px;padding-top:18px;letter-spacing:3px;font-weight:800;color:#123528;text-decoration:none;font-size:13px;cursor:pointer;background:none;border-left:0;border-right:0;border-bottom:0;width:100%}',
    '@media(max-width:640px){.wnNyOverlay{padding:10px}.wnNyCard{width:100%;max-height:calc(100vh - 20px);max-height:calc(100dvh - 20px)}.wnNyX{width:44px;height:44px;font-size:26px}.wnNyTop{padding:30px 16px 24px}.wnNyBottom{padding:24px 22px}.wnNyRow{justify-content:center;text-align:center}.wnNyWa{max-width:100%}.wnNyBtns a{min-width:46%;padding:16px 8px;font-size:12px}.wnNyKicker{font-size:12px;letter-spacing:2px}.wnNyWish{font-size:12px;line-height:1.6}}',
    '@media(max-width:380px){.wnNyBtns a{min-width:100%}.wnNyH{font-size:48px}}'
  ].join('');

  function markSeen() { try { localStorage.setItem(KEY, '1'); } catch (e) {} }

  function show() {
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);

    var overlay = document.createElement('div');
    overlay.className = 'wnNyOverlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Happy New Year 2027 from WorkNaija Daily');
    overlay.innerHTML =
      '<div class="wnNyCard">' +
        '<button class="wnNyX" type="button" aria-label="Close">&times;</button>' +
        '<div class="wnNyStrip"><i></i><i></i><i></i><i></i></div>' +
        '<div class="wnNyTop">' +
          '<div class="wnNyKicker">WORKNAIJA DAILY &middot; 1 JANUARY 2027</div>' +
          '<div class="wnNyH">HAPPY<br>NEW YEAR</div>' +
          '<div class="wnNyRule"></div>' +
          '<div class="wnNySub">2027 IS HERE</div>' +
          '<div class="wnNyWish">MAY THIS YEAR BRING YOU WORK THAT PAYS WELL</div>' +
          '<div class="wnNyBtns"><a href="/jobs">SEE TODAY\'S JOBS</a><a href="/categories">BROWSE CATEGORIES</a></div>' +
          '<div class="wnNySmall">Jobs checked against their source &middot; Pay and deadline shown</div>' +
        '</div>' +
        '<div class="wnNyBottom">' +
          '<div class="wnNyRow"><b>NEW VERIFIED JOBS<br>EVERY DAY IN NIGERIA</b>' +
          '<a class="wnNyWa" href="https://whatsapp.com/channel/0029VbEKMbw5K3zZ5pBhed2V" target="_blank" rel="noopener"><span>Join our WhatsApp Channel</span><i>&gt;</i></a></div>' +
          '<button class="wnNyCont" type="button">CONTINUE TO HOMEPAGE &rsaquo;</button>' +
        '</div>' +
      '</div>';

    function close() { markSeen(); overlay.remove(); document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    overlay.querySelector('.wnNyX').addEventListener('click', close);
    overlay.querySelector('.wnNyCont').addEventListener('click', close);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    var links = overlay.querySelectorAll('a'); for (var i = 0; i < links.length; i++) links[i].addEventListener('click', markSeen);
    document.addEventListener('keydown', onKey);
    document.body.appendChild(overlay);
    try { overlay.querySelector('.wnNyX').focus(); } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show);
  else show();
})();
