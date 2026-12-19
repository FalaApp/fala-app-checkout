/*
 * Consentimento de cookies da FalaApp (LGPD) — mesmo arquivo no site, no checkout e no admin.
 *
 * Carregar ANTES de qualquer rastreador. Até a pessoa clicar em "Aceitar":
 *  - Google (Analytics/Ads) roda em Consent Mode com tudo negado: sem cookies, só pings anônimos;
 *  - Meta Pixel fica com consentimento revogado (não envia eventos);
 *  - Tag Manager e Clarity nem carregam: quem os liga usa falaConsent.onGrant(fn).
 * A escolha fica no cookie fa_consent ("all" ou "necessary") de .fala.app.br, então vale
 * para os três sites. Dentro de iframe (chat do site, recepção) o aviso não aparece.
 */
(function () {
  if (window.falaConsent) return;
  var NAME = 'fa_consent';
  var DAYS = 365;
  var POLICY = 'https://fala.app.br/politica-de-privacidade';
  var ALL = { ad_storage: 'granted', analytics_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted' };
  var NONE = { ad_storage: 'denied', analytics_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };

  function read() {
    var m = document.cookie.match(/(?:^|;\s*)fa_consent=([^;]+)/);
    return m ? decodeURIComponent(m[1]) : null;
  }
  function write(value) {
    var host = location.hostname;
    var domain = host === 'fala.app.br' || /\.fala\.app\.br$/.test(host) ? '; domain=.fala.app.br' : '';
    var secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = NAME + '=' + value + '; max-age=' + DAYS * 86400 + '; path=/; SameSite=Lax' + domain + secure;
  }

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }

  var choice = read();
  var granted = choice === 'all';
  gtag('consent', 'default', {
    ad_storage: 'denied',
    analytics_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    functionality_storage: 'granted',
    security_storage: 'granted',
    wait_for_update: 500,
  });
  if (granted) gtag('consent', 'update', ALL);

  var waiting = [];
  function runWaiting() {
    var list = waiting;
    waiting = [];
    for (var i = 0; i < list.length; i++) {
      try { list[i](); } catch (e) { /* um rastreador com erro não derruba os outros */ }
    }
  }

  var banner = null;
  function hide() {
    if (banner && banner.parentNode) banner.parentNode.removeChild(banner);
    banner = null;
  }

  function set(value) {
    var was = granted;
    write(value);
    choice = value;
    hide();
    if (value === 'all') {
      granted = true;
      gtag('consent', 'update', ALL);
      if (typeof window.fbq === 'function') window.fbq('consent', 'grant');
      runWaiting();
    } else if (was) {
      // Voltou atrás depois de aceitar: nega e recarrega para descarregar Tag Manager e Clarity.
      granted = false;
      gtag('consent', 'update', NONE);
      if (typeof window.fbq === 'function') window.fbq('consent', 'revoke');
      location.reload();
    }
  }

  function button(label, primary, onClick) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.cssText =
      'font-family:inherit;font-size:14px;font-weight:600;line-height:1;padding:11px 18px;border-radius:999px;cursor:pointer;white-space:nowrap;' +
      (primary
        ? 'background:#87cac3;color:#24243d;border:1px solid #87cac3;'
        : 'background:transparent;color:#ffffff;border:1px solid rgba(255,255,255,.35);');
    b.addEventListener('click', onClick);
    return b;
  }

  function show() {
    if (banner || !document.body) return;
    banner = document.createElement('div');
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-label', 'Aviso de cookies');
    banner.style.cssText =
      'position:fixed;left:16px;right:16px;bottom:16px;z-index:2147483646;margin:0 auto;max-width:760px;' +
      'box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;gap:12px 16px;padding:16px 20px;' +
      'background:#1d1d30;color:#ffffff;border:1px solid rgba(255,255,255,.12);border-radius:24px;' +
      'box-shadow:0 12px 40px rgba(0,0,0,.35);font-family:inherit;font-size:14px;line-height:1.45;';
    var text = document.createElement('p');
    text.style.cssText = 'margin:0;flex:1 1 320px;color:rgba(255,255,255,.85);';
    text.appendChild(
      document.createTextNode(
        'Usamos cookies para medir o uso do site e melhorar nossos anúncios. Os necessários para o site funcionar ficam sempre ativos. ',
      ),
    );
    var link = document.createElement('a');
    link.href = POLICY;
    link.textContent = 'Política de Privacidade';
    link.style.cssText = 'color:#87cac3;text-decoration:underline;';
    text.appendChild(link);
    var actions = document.createElement('div');
    actions.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin-left:auto;';
    actions.appendChild(button('Só os necessários', false, function () { set('necessary'); }));
    actions.appendChild(button('Aceitar', true, function () { set('all'); }));
    banner.appendChild(text);
    banner.appendChild(actions);
    document.body.appendChild(banner);
  }

  var inFrame = false;
  try { inFrame = window.top !== window.self; } catch (e) { inFrame = true; }

  window.falaConsent = {
    /** true depois de "Aceitar". */
    granted: function () { return granted; },
    /** "all", "necessary" ou null (ainda não escolheu). */
    choice: function () { return choice; },
    /** Roda fn agora, se já aceitou, ou quando aceitar. Para Tag Manager, Clarity etc. */
    onGrant: function (fn) {
      if (granted) {
        try { fn(); } catch (e) { /* idem */ }
      } else {
        waiting.push(fn);
      }
    },
    /** Reabre o aviso (link "Preferências de cookies"). */
    open: function () { if (!inFrame) show(); },
    set: set,
  };

  if (!choice && !inFrame) {
    if (document.body) show();
    else document.addEventListener('DOMContentLoaded', show);
  }
})();
