(function () {
  'use strict';
  // Happy New Year popup: 1 January 2027 only, Africa/Lagos, every homepage visit.
  // Lagos is UTC+1 all year: compute manually so mobile Intl quirks can
  // never silently suppress the popup. No seen flag: closing hides it for
  // that visit only, the next homepage load shows it again.
  var lagos = new Date(Date.now() + 60 * 60 * 1000);
  if (!(lagos.getUTCFullYear() === 2027 && lagos.getUTCMonth() === 0 && lagos.getUTCDate() === 1)) return;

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
    '@media(max-width:640px){.wnNyOverlay{padding:14px}.wnNyCard{width:100%;max-width:420px;max-height:calc(100vh - 28px);max-height:calc(100dvh - 28px)}.wnNyStrip{height:6px}.wnNyX{top:8px;right:8px;width:36px;height:36px;font-size:22px;border-width:2px}.wnNyTop{padding:18px 14px 16px}.wnNyKicker{font-size:10px;letter-spacing:1.5px;padding:0 34px;line-height:1.5}.wnNyH{font-size:44px;margin:8px 0 4px;line-height:.95;letter-spacing:1px}.wnNyRule{width:90px;height:4px;margin:6px auto 8px}.wnNySub{font-size:22px;letter-spacing:4px}.wnNyWish{font-size:10px;letter-spacing:1px;line-height:1.5;margin:8px 0 12px}.wnNyBtns{flex-wrap:nowrap;gap:6px}.wnNyBtns a{flex:1;min-width:0;padding:11px 4px;font-size:10px;letter-spacing:1px;white-space:nowrap;border-bottom-width:3px}.wnNySmall{font-size:10px;margin-top:10px;line-height:1.45}.wnNyBottom{padding:14px 16px 12px}.wnNyRow{flex-wrap:nowrap;gap:10px}.wnNyRow b{font-size:11px;line-height:1.4}.wnNyWa{min-width:0;max-width:none}.wnNyWa span{padding:9px 8px;font-size:12px}.wnNyWa i{padding:9px 12px}.wnNyCont{margin-top:12px;padding-top:10px;font-size:11px;letter-spacing:2px}}',
    '@media(max-width:380px){.wnNyH{font-size:38px}.wnNySub{font-size:19px;letter-spacing:3px}.wnNyBtns a{font-size:9px}.wnNyRow b{font-size:10px}.wnNyWa span{font-size:11px}}'
  ].join('');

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

    function close() { overlay.remove(); document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    overlay.querySelector('.wnNyX').addEventListener('click', close);
    overlay.querySelector('.wnNyCont').addEventListener('click', close);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(overlay);
    try { overlay.querySelector('.wnNyX').focus(); } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show);
  else show();
})();
