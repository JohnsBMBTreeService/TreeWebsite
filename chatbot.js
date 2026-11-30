(function () {
  if (document.getElementById('tts-chat-launcher')) return;

  const PHONE_RAW = '2283655787';
  const PHONE_DISPLAY = '(228) 365-5787';
  const EMAIL = 'treeserviceinc@aol.com';

  const style = document.createElement('style');
  style.textContent = `
    #tts-chat-launcher {
      position: fixed;
      bottom: 5.5rem;
      left: 1.1rem;
      z-index: 9990;
      background: #1b4332;
      color: #ffffff;
      border: 2px solid #d4af37;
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
      background: #2d6a4f;
    }
    #tts-chat-window {
      position: fixed;
      bottom: 1.1rem;
      left: 1.1rem;
      z-index: 9995;
      width: min(390px, calc(100vw - 2.2rem));
      max-height: min(600px, calc(100vh - 2.2rem));
      background: #ffffff;
      border: 2px solid #1b4332;
      border-radius: 16px;
      box-shadow: 0 14px 38px rgba(0,0,0,0.3);
      display: none;
      flex-direction: column;
      overflow: hidden;
      font-family: system-ui, -apple-system, sans-serif;
      color: #1b221e;
    }
    #tts-chat-window.open {
      display: flex;
    }
    .tts-chat-header {
      background: #1b4332;
      color: #ffffff;
      padding: 1rem 1.1rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 3px solid #d4af37;
    }
    .tts-chat-header h3 {
      margin: 0;
      font-size: 1.05rem;
      font-weight: 700;
    }
    .tts-chat-header p {
      margin: 0.15rem 0 0;
      font-size: 0.85rem;
      color: #e6f0ea;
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
      background: #f6f8f7;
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
      border: 1px solid #d7e2dc;
      align-self: flex-start;
    }
    .tts-msg.user {
      background: #1b4332;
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
      border: 2px solid #1b4332;
      color: #1b4332;
      border-radius: 10px;
      padding: 0.75rem 1rem;
      font-size: 1rem;
      font-weight: 700;
      text-align: left;
      cursor: pointer;
      transition: background 0.15s ease, color 0.15s ease;
    }
    .tts-opt-btn:hover {
      background: #1b4332;
      color: #ffffff;
    }
    .tts-call-big {
      display: block;
      text-align: center;
      background: #d4af37;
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
      background: #eef4f0;
      border: 1px solid #8fa89b;
      color: #1b4332;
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
      background: #1b4332;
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
      color: #1b4332;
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
      <span>Prefer to talk? <a href="tel:${PHONE_RAW}" style="color:#1b4332;font-weight:700;">${PHONE_DISPLAY}</a></span>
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
    moreBtn.textContent = 'Include More Information (Optional)';
    moreBtn.addEventListener('click', function () {
      moreBtn.remove();
      showOptionalForm(serviceName);
    });
    card.appendChild(moreBtn);
    msgBox.scrollTop = msgBox.scrollHeight;
  }

  function showOptionalForm(serviceName) {
    addMessage('Include more information (optional)', 'user');
    const wrap = document.createElement('div');
    wrap.className = 'tts-optional-form';
    wrap.innerHTML = `
      <div style="font-size:0.92rem;color:#3d4a43;margin-bottom:0.2rem;">
        <strong>Optional Details for ${serviceName}</strong> (not required — you can still just call <a href="tel:${PHONE_RAW}" style="color:#1b4332;font-weight:700;">${PHONE_DISPLAY}</a>):
      </div>
      <form id="tts-opt-form">
        <input type="text" id="tts-opt-name" placeholder="Your Name" />
        <input type="tel" id="tts-opt-phone" placeholder="Your Phone Number" required style="margin-top:0.45rem;" />
        <input type="text" id="tts-opt-city" placeholder="Your City (e.g. Biloxi, Gulfport, Saucier)" style="margin-top:0.45rem;" />
        <textarea id="tts-opt-notes" rows="2" placeholder="Anything else you'd like us to know? (optional)" style="margin-top:0.45rem;"></textarea>
        <button type="submit" class="tts-submit-btn" style="width:100%;margin-top:0.55rem;">Send My Request</button>
      </form>
    `;
    msgBox.appendChild(wrap);
    msgBox.scrollTop = msgBox.scrollHeight;

    const form = document.getElementById('tts-opt-form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const name = document.getElementById('tts-opt-name').value.trim() || 'Neighbor';
      const phone = document.getElementById('tts-opt-phone').value.trim();
      const city = document.getElementById('tts-opt-city').value.trim();
      const notes = document.getElementById('tts-opt-notes').value.trim();
      wrap.remove();
      addMessage(
        'Thank you, <strong>' + name + '</strong>! We have your info for <strong>' + serviceName + '</strong>' +
        (city ? ' in ' + city : '') + '.<br><br>' +
        'If you’d like to speak right away, call us anytime at <a href="tel:' + PHONE_RAW + '" style="color:#1b4332;font-weight:700;">' + PHONE_DISPLAY + '</a>, or send this by email to <a href="mailto:' + EMAIL + '?subject=' + encodeURIComponent('Quote Request: ' + serviceName) + '&body=' + encodeURIComponent('Name: ' + name + '\nPhone: ' + phone + '\nCity: ' + city + '\nService: ' + serviceName + '\nNotes: ' + notes) + '" style="color:#1b4332;font-weight:700;">' + EMAIL + '</a>.'
      );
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
