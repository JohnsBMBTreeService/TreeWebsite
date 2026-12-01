(function () {
  if (document.getElementById('tts-chat-launcher')) return;

  const PHONE_RAW = '2283691949';
  const PHONE_DISPLAY = '(228) 369-1949';
  const FALLBACK_EMAIL = 'johnsbmbtreeservice@gmail.com';

  const WEB3FORMS_KEYS = [
    'ae455f58-79aa-4dfb-8c69-cb560e6bf9dc',
    '001fd172-ed0a-4511-a60b-8027b7e7f23f'
  ];
  const TURN_STORAGE_KEY = 'tts_web3forms_turn_v1';

  function getNextWeb3FormsKey() {
    let turn = 0;
    try {
      const saved = parseInt(localStorage.getItem(TURN_STORAGE_KEY), 10);
      if (!isNaN(saved) && saved >= 0) {
        turn = saved % WEB3FORMS_KEYS.length;
      }
      localStorage.setItem(TURN_STORAGE_KEY, String((turn + 1) % WEB3FORMS_KEYS.length));
    } catch (e) {
      turn = Math.floor(Math.random() * WEB3FORMS_KEYS.length);
    }
    return WEB3FORMS_KEYS[turn];
  }

  const style = document.createElement('style');
  style.textContent = `
    #tts-chat-launcher {
      position: fixed;
      bottom: 5.5rem;
      left: 1.1rem;
      z-index: 9990;
      background: #17400b;
      color: #ffffff;
      border: 2px solid #f86808;
      border-radius: 50px;
      padding: 0.75rem 1.2rem;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 1rem;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 6px 20px rgba(0,0,0,0.3);
      display: flex;
      align-items: center;
      gap: 0.5rem;
      transition: transform 0.2s ease, background 0.2s ease;
    }
    #tts-chat-launcher:hover {
      transform: translateY(-2px);
      background: #84d60a;
    }
    #tts-chat-window {
      position: fixed;
      bottom: 1.1rem;
      left: 1.1rem;
      z-index: 9995;
      width: min(390px, calc(100vw - 2.2rem));
      max-height: min(600px, calc(100vh - 2.2rem));
      background: #ffffff;
      border: 2px solid #0b0b0b;
      border-radius: 16px;
      box-shadow: 0 14px 38px rgba(0,0,0,0.3);
      display: none;
      flex-direction: column;
      overflow: hidden;
      font-family: system-ui, -apple-system, sans-serif;
      color: #1a1a1a;
    }
    #tts-chat-window.open {
      display: flex;
    }
    .tts-chat-header {
      background: #17400b;
      color: #ffffff;
      padding: 1rem 1.1rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 3px solid #f86808;
    }
    .tts-chat-header h3 {
      margin: 0;
      font-size: 1.05rem;
      font-weight: 700;
    }
    .tts-chat-header p {
      margin: 0.15rem 0 0;
      font-size: 0.85rem;
      color: #ececec;
    }
    .tts-chat-close {
      background: transparent;
      border: none;
      color: #ffffff;
      font-size: 1.6rem;
      line-height: 1;
      cursor: pointer;
      padding: 0.2rem 0.45rem;
    }
    .tts-chat-messages {
      padding: 1rem;
      overflow-y: auto;
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
      background: #f5f5f5;
    }
    .tts-msg {
      max-width: 92%;
      padding: 0.85rem 1rem;
      border-radius: 12px;
      font-size: 1rem;
      line-height: 1.5;
    }
    .tts-msg.bot {
      background: #ffffff;
      border: 1px solid #dcdcdc;
      align-self: flex-start;
    }
    .tts-msg.user {
      background: #17400b;
      color: #ffffff;
      align-self: flex-end;
      font-weight: 600;
    }
    .tts-options {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      margin-top: 0.2rem;
    }
    .tts-opt-btn {
      background: #ffffff;
      border: 2px solid #0b0b0b;
      color: #0b0b0b;
      border-radius: 10px;
      padding: 0.75rem 1rem;
      font-size: 1rem;
      font-weight: 700;
      text-align: left;
      cursor: pointer;
      transition: background 0.15s ease, color 0.15s ease;
    }
    .tts-opt-btn:hover {
      background: #17400b;
      color: #ffffff;
    }
    .tts-call-big {
      display: block;
      text-align: center;
      background: #f86808;
      color: #111111;
      text-decoration: none;
      font-weight: 800;
      font-size: 1.15rem;
      padding: 0.9rem 1rem;
      border-radius: 10px;
      margin: 0.75rem 0 0.5rem;
      box-shadow: 0 3px 10px rgba(0,0,0,0.12);
    }
    .tts-call-big:hover {
      background: #c29d2c;
    }
    .tts-secondary-btn {
      width: 100%;
      background: #f3f3f1;
      border: 1px solid #8fa89b;
      color: #0b0b0b;
      border-radius: 10px;
      padding: 0.7rem 1rem;
      font-size: 0.95rem;
      font-weight: 700;
      cursor: pointer;
      margin-top: 0.35rem;
    }
    .tts-secondary-btn:hover {
      background: #dde8e2;
    }
    .tts-optional-form {
      background: #ffffff;
      border: 1px solid #cfdcd5;
      border-radius: 12px;
      padding: 0.9rem;
      display: flex;
      flex-direction: column;
      gap: 0.55rem;
    }
    .tts-optional-form input,
    .tts-optional-form textarea {
      width: 100%;
      box-sizing: border-box;
      padding: 0.65rem 0.75rem;
      border: 1px solid #b5c4bc;
      border-radius: 8px;
      font-size: 1rem;
      font-family: inherit;
    }
    .tts-submit-btn {
      background: #17400b;
      color: #ffffff;
      border: none;
      border-radius: 8px;
      padding: 0.8rem;
      font-size: 1rem;
      font-weight: 700;
      cursor: pointer;
    }
    .tts-chat-footer {
      padding: 0.65rem 0.9rem;
      background: #ffffff;
      border-top: 1px solid #dde5e0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.88rem;
    }
    .tts-reset-btn {
      background: none;
      border: none;
      color: #0b0b0b;
      font-weight: 700;
      text-decoration: underline;
      cursor: pointer;
      font-size: 0.9rem;
      padding: 0;
    }
  `;
  document.head.appendChild(style);

  const launcher = document.createElement('button');
  launcher.id = 'tts-chat-launcher';
  launcher.type = 'button';
  launcher.setAttribute('aria-label', 'Open quick quote helper');
  launcher.innerHTML = '💬 <span>Quick Quote Help</span>';

  const win = document.createElement('div');
  win.id = 'tts-chat-window';
  win.setAttribute('role', 'dialog');
  win.setAttribute('aria-label', 'The Tree Service, LLC Quick Quote Assistant');
  win.innerHTML = `
    <div class="tts-chat-header">
      <div>
        <h3>The Tree Service, LLC</h3>
        <p>Simple, Friendly Help — No Long Forms</p>
      </div>
      <button type="button" class="tts-chat-close" id="tts-chat-close" aria-label="Close chat">&times;</button>
    </div>
    <div class="tts-chat-messages" id="tts-chat-messages"></div>
    <div class="tts-chat-footer">
      <span>Prefer to talk? <a href="tel:${PHONE_RAW}" style="color:#0b0b0b;font-weight:700;">${PHONE_DISPLAY}</a></span>
      <button type="button" class="tts-reset-btn" id="tts-chat-reset">Start Over</button>
    </div>
  `;

  document.body.appendChild(launcher);
  document.body.appendChild(win);

  const msgBox = document.getElementById('tts-chat-messages');
  const closeBtn = document.getElementById('tts-chat-close');
  const resetBtn = document.getElementById('tts-chat-reset');

  function addMessage(html, sender) {
    const div = document.createElement('div');
    div.className = 'tts-msg ' + (sender || 'bot');
    div.innerHTML = html;
    msgBox.appendChild(div);
    msgBox.scrollTop = msgBox.scrollHeight;
    return div;
  }

  function showServiceMenu() {
    msgBox.innerHTML = '';
    addMessage(
      'Hello! Welcome to <strong>The Tree Service, LLC</strong>.<br><br>' +
      '<strong>Which service do you require?</strong>'
    );

    const services = [
      'Tree Removal',
      'Tree Trimming & Pruning',
      'Stump Grinding',
      'Storm Cleanup / Emergency',
      'Free Tree Health Evaluation',
      'Land Clearing & Debris Hauling'
    ];

    const wrap = document.createElement('div');
    wrap.className = 'tts-options';
    services.forEach(function (svc) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tts-opt-btn';
      btn.textContent = svc;
      btn.addEventListener('click', function () {
        wrap.remove();
        addMessage(svc, 'user');
        showDirectQuoteStep(svc);
      });
      wrap.appendChild(btn);
    });
    msgBox.appendChild(wrap);
    msgBox.scrollTop = msgBox.scrollHeight;
  }

  function showDirectQuoteStep(serviceName) {
    const card = addMessage(
      'We can help with <strong>' + serviceName + '</strong>!<br><br>' +
      '<strong>You do not need to fill out any forms.</strong> The only thing you have to do is give us a call — we’ll handle the rest.' +
      '<a class="tts-call-big" href="tel:' + PHONE_RAW + '">📞 Call Us Now: ' + PHONE_DISPLAY + '</a>' +
      '<div style="font-size:0.9rem;color:#4a5850;text-align:center;">Free estimates • No obligation • Serving the MS Gulf Coast</div>'
    );

    const moreBtn = document.createElement('button');
    moreBtn.type = 'button';
    moreBtn.className = 'tts-secondary-btn';
    moreBtn.textContent = 'Email or Text with Photo & Video Uploading';
    moreBtn.addEventListener('click', function () {
      moreBtn.remove();
      showOptionalForm(serviceName);
    });
    card.appendChild(moreBtn);
    msgBox.scrollTop = msgBox.scrollHeight;
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function showOptionalForm(serviceName) {
    addMessage('Email or Text with Photo &amp; Video Uploading', 'user');
    const wrap = document.createElement('div');
    wrap.className = 'tts-optional-form';
    wrap.innerHTML =
      '<div style="font-size:0.95rem;color:#2b2b2b;"><strong>How would you like to reach us?</strong><br>' +
      '<span style="font-size:0.88rem;">You can add photos or videos of the tree either way — or just call <a href="tel:' + PHONE_RAW + '" style="color:#0b0b0b;font-weight:700;">' + PHONE_DISPLAY + '</a>.</span></div>' +
      '<button type="button" class="tts-submit-btn" data-mode="email">✉️ Email</button>' +
      '<button type="button" class="tts-submit-btn" data-mode="text" style="background:#fc6c0c;color:#0b0b0b;">💬 Text</button>';
    msgBox.appendChild(wrap);
    msgBox.scrollTop = msgBox.scrollHeight;
    wrap.querySelectorAll('[data-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        showContactForm(wrap, serviceName, btn.getAttribute('data-mode'));
      });
    });
  }

  function showContactForm(wrap, serviceName, mode) {
    const isEmail = mode === 'email';
    wrap.innerHTML =
      '<div style="font-size:0.92rem;color:#2b2b2b;"><strong>' + (isEmail ? '✉️ Email us' : '💬 Text us') + ' about ' + esc(serviceName) + '</strong></div>' +
      '<form id="tts-opt-form">' +
        '<input type="text" id="tts-opt-name" aria-label="Your name" placeholder="Your Name" />' +
        '<input type="tel" id="tts-opt-phone" aria-label="Your phone number" placeholder="Your Phone Number" required style="margin-top:0.45rem;" />' +
        '<input type="text" id="tts-opt-city" aria-label="Your city" placeholder="Your City (e.g. Biloxi, Gulfport, Saucier)" style="margin-top:0.45rem;" />' +
        '<textarea id="tts-opt-notes" aria-label="Details" rows="2" placeholder="Tell us about the tree or job (optional)" style="margin-top:0.45rem;"></textarea>' +
        '<label for="tts-opt-files" style="display:block;font-size:0.88rem;font-weight:700;margin:0.55rem 0 0.2rem;">Add ' + (isEmail ? 'a photo or video' : 'photos or videos') + ' (optional)</label>' +
        '<input type="file" id="tts-opt-files" accept="image/*,video/*"' + (isEmail ? '' : ' multiple') + ' />' +
        (isEmail ? '' : '<div style="font-size:0.82rem;color:#444;margin-top:0.3rem;">Your phone will open its share menu — choose Messages and send to ' + PHONE_DISPLAY + '.</div>') +
        '<button type="submit" class="tts-submit-btn" id="tts-opt-submit" style="width:100%;margin-top:0.6rem;">' + (isEmail ? 'Send Email' : 'Send Text') + '</button>' +
      '</form>';
    msgBox.scrollTop = msgBox.scrollHeight;

    const form = document.getElementById('tts-opt-form');
    const submit = document.getElementById('tts-opt-submit');
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const name = document.getElementById('tts-opt-name').value.trim() || 'Neighbor';
      const phone = document.getElementById('tts-opt-phone').value.trim();
      const city = document.getElementById('tts-opt-city').value.trim();
      const notes = document.getElementById('tts-opt-notes').value.trim();
      const files = Array.prototype.slice.call(document.getElementById('tts-opt-files').files);
      const label = submit.textContent;
      submit.disabled = true;
      submit.textContent = isEmail ? 'Sending…' : 'Opening…';

      const body = 'Hi, I would like a free quote.\nName: ' + name + '\nPhone: ' + phone + '\nCity: ' + city +
        '\nService: ' + serviceName + (notes ? '\nDetails: ' + notes : '');

      if (isEmail) {
        const mailFallback = function () {
          wrap.remove();
          addMessage(
            'We could not send that automatically. Please <a href="mailto:' + FALLBACK_EMAIL + '?subject=' + encodeURIComponent('Quote Request: ' + serviceName) +
            '&body=' + encodeURIComponent(body) + '" style="color:#0b0b0b;font-weight:700;">tap here to email ' + FALLBACK_EMAIL + '</a> (attach your photos or videos there), ' +
            'or call <a href="tel:' + PHONE_RAW + '" style="color:#0b0b0b;font-weight:700;">' + PHONE_DISPLAY + '</a>.'
          );
        };
        try {
          const fd = new FormData();
          fd.append('access_key', getNextWeb3FormsKey());
          fd.append('subject', 'FREE QUOTE REQUEST (website chat) - ' + serviceName);
          fd.append('from_name', 'The Tree Service, LLC Web Lead');
          fd.append('name', name);
          fd.append('phone', phone);
          fd.append('city', city);
          fd.append('service', serviceName);
          fd.append('message', notes || '(no details)');
          if (files[0]) fd.append('attachment', files[0]);
          const res = await fetch('https://api.web3forms.com/submit', { method: 'POST', body: fd, headers: { Accept: 'application/json' } });
          const data = await res.json();
          if (!data.success) throw new Error('send failed');
          wrap.remove();
          addMessage('Thank you, <strong>' + esc(name) + '</strong>! Your email request for <strong>' + esc(serviceName) + '</strong>' +
            (city ? ' in ' + esc(city) : '') + (files[0] ? ' (with your photo/video)' : '') + ' was sent. We will get back to you shortly.');
        } catch (err) {
          mailFallback();
        }
        return;
      }

      // Text
      try {
        if (files.length && navigator.canShare && navigator.canShare({ files: files })) {
          await navigator.share({ files: files, text: body, title: 'Quote request - The Tree Service, LLC' });
          wrap.remove();
          addMessage('Thank you, <strong>' + esc(name) + '</strong>! Send it to <strong>' + PHONE_DISPLAY + '</strong> from the menu that opened and we will get back to you.');
          return;
        }
      } catch (err) {
        if (err && err.name === 'AbortError') { submit.disabled = false; submit.textContent = label; return; }
      }
      window.location.href = 'sms:' + PHONE_RAW + '?body=' + encodeURIComponent(body);
      wrap.remove();
      addMessage('Your messages app should open with your request ready to send to <strong>' + PHONE_DISPLAY + '</strong>.' +
        (files.length ? ' Your phone cannot attach files automatically from this page, so please add your photos or videos in the message before sending.' : ''));
    });
  }

  launcher.addEventListener('click', function () {
    win.classList.toggle('open');
    if (win.classList.contains('open') && msgBox.children.length === 0) {
      showServiceMenu();
    }
  });

  closeBtn.addEventListener('click', function () {
    win.classList.remove('open');
  });

  resetBtn.addEventListener('click', function () {
    showServiceMenu();
  });
})();