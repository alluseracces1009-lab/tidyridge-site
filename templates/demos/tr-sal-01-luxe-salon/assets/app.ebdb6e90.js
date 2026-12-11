(function () {
  var dialog = document.getElementById('copy-message-dialog');
  if (!dialog) return;

  var textarea = document.getElementById('copy-message-textarea');
  var copyBtn = document.getElementById('copy-message-btn');
  var closeBtn = document.getElementById('copy-dialog-close');
  var statusEl = document.getElementById('copy-message-status');
  var configEl = document.getElementById('copy-config');
  var config = { businessName: 'Demo Business' };

  if (configEl && configEl.textContent) {
    try {
      config = JSON.parse(configEl.textContent);
    } catch {
      // Keep default config
    }
  }

  var lastTrigger = null;

  function buildMessage(trigger) {
    var explicitMessage = trigger.getAttribute('data-copy-message');
    if (explicitMessage) {
      return explicitMessage;
    }

    var channel = trigger.getAttribute('data-copy-trigger') || 'whatsapp';
    var serviceName = trigger.getAttribute('data-service-name') || '';
    var priceText = trigger.getAttribute('data-service-price') || '';

    var noun = config.requestNoun || 'appointment';
    var lines = ['[DEMO] ' + noun.charAt(0).toUpperCase() + noun.slice(1) + ' request for ' + config.businessName];
    if (serviceName) {
      var priceSuffix = priceText ? ' (' + priceText + ' — Illustrative price)' : '';
      lines.push('Service: ' + serviceName + priceSuffix);
    } else {
      lines.push('Service: General ' + noun + ' enquiry');
    }
    lines.push('Preferred day/time: [Please fill in]');
    if (channel === 'call') {
      lines.push('Callback preference: Please call me back to confirm availability.');
    } else {
      lines.push('Request note: This is a request, not a confirmed ' + noun + '. ' + (config.whoConfirms || 'The salon') + ' will confirm availability.');
    }
    if (config.privacyNote) {
      lines.push(config.privacyNote);
    }
    lines.push('Demo notice: Fictional business — messages are not sent.');
    return lines.join('\n');
  }

  function openPanel(message, trigger) {
    lastTrigger = trigger || document.activeElement;
    if (textarea) {
      textarea.value = message;
    }
    if (statusEl) {
      statusEl.textContent = '';
    }
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else {
      dialog.setAttribute('open', '');
    }
    if (copyBtn) {
      copyBtn.focus();
    }
  }

  function closePanel() {
    if (typeof dialog.close === 'function' && dialog.open) {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
    }
  }

  dialog.addEventListener('close', function () {
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
  });

  dialog.addEventListener('click', function (event) {
    if (event.target === dialog) {
      closePanel();
    }
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', closePanel);
  }

  if (copyBtn && textarea) {
    copyBtn.addEventListener('click', function () {
      var text = textarea.value;
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard
          .writeText(text)
          .then(function () {
            if (statusEl) {
              statusEl.textContent = 'Message copied to clipboard (demo only, not sent).';
            }
          })
          .catch(function () {
            textarea.focus();
            textarea.select();
            try {
              document.execCommand('copy');
            } catch {
              // Selection remains visible for manual copy
            }
            if (statusEl) {
              statusEl.textContent = 'Message selected. Press Ctrl+C / Cmd+C to copy.';
            }
          });
      } else {
        textarea.focus();
        textarea.select();
        try {
          document.execCommand('copy');
          if (statusEl) {
            statusEl.textContent = 'Message copied (demo only, not sent).';
          }
        } catch {
          if (statusEl) {
            statusEl.textContent = 'Message selected. Copy manually.';
          }
        }
      }
    });
  }

  document.addEventListener('click', function (event) {
    var trigger = event.target.closest('[data-copy-trigger]');
    if (!trigger) return;
    openPanel(buildMessage(trigger), trigger);
  });

  window.__trOpenCopyPanel = openPanel;
})();

(function () {
  var dataEl = document.getElementById('hours-data');
  if (!dataEl || !dataEl.textContent) return;

  var hoursConfig;
  try {
    hoursConfig = JSON.parse(dataEl.textContent);
  } catch {
    return;
  }

  var DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

  function parseMinutes(hhmm) {
    var parts = String(hhmm).split(':');
    return Number(parts[0]) * 60 + Number(parts[1]);
  }

  function formatTime12h(hhmm) {
    var mins = parseMinutes(hhmm);
    var h24 = Math.floor(mins / 60);
    var m = mins % 60;
    var suffix = h24 >= 12 ? 'pm' : 'am';
    var h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return h12 + ':' + String(m).padStart(2, '0') + ' ' + suffix;
  }

  function getZonedParts(date) {
    var fmt = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      weekday: 'long',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    var map = {};
    var parts = fmt.formatToParts(date);
    for (var i = 0; i < parts.length; i++) {
      if (parts[i].type !== 'literal') {
        map[parts[i].type] = parts[i].value;
      }
    }
    var h = Number(map.hour === '24' ? '0' : map.hour);
    var m = Number(map.minute);
    return {
      dayKey: map.weekday.toLowerCase(),
      dateIso: map.year + '-' + map.month + '-' + map.day,
      minutes: h * 60 + m,
    };
  }

  function getSlots(spec) {
    if (!spec || spec.closed === true) return [];
    return Array.isArray(spec) ? spec : [];
  }

  function evaluate(now) {
    var info = getZonedParts(now);
    var weekly = hoursConfig.weekly || {};
    var exceptions = Array.isArray(hoursConfig.exceptions) ? hoursConfig.exceptions : [];
    var idx = DAYS.indexOf(info.dayKey);
    var prevKey = DAYS[(idx + 6) % 7];

    function findEx(iso) {
      for (var i = 0; i < exceptions.length; i++) {
        if (exceptions[i].date === iso) return exceptions[i];
      }
      return null;
    }

    var prevDate = new Date(now.getTime() - 86400000);
    var prevInfo = getZonedParts(prevDate);
    var prevEx = findEx(prevInfo.dateIso);
    var prevSlots = prevEx ? (prevEx.closed ? [] : prevEx.slots || []) : getSlots(weekly[prevKey]);

    for (var p = 0; p < prevSlots.length; p++) {
      var po = parseMinutes(prevSlots[p].open);
      var pc = parseMinutes(prevSlots[p].close);
      if (pc <= po && info.minutes < pc) {
        return {
          isOpen: true,
          label: 'Open now',
          detail: 'Open until ' + formatTime12h(prevSlots[p].close) + ' (Illustrative status)',
        };
      }
    }

    var todayEx = findEx(info.dateIso);
    var todaySlots = todayEx ? (todayEx.closed ? [] : todayEx.slots || []) : getSlots(weekly[info.dayKey]);

    for (var t = 0; t < todaySlots.length; t++) {
      var to = parseMinutes(todaySlots[t].open);
      var tc = parseMinutes(todaySlots[t].close);
      if (tc > to) {
        if (info.minutes >= to && info.minutes < tc) {
          return {
            isOpen: true,
            label: 'Open now',
            detail: 'Closes at ' + formatTime12h(todaySlots[t].close) + ' (Illustrative status)',
          };
        }
      } else if (info.minutes >= to) {
        return {
          isOpen: true,
          label: 'Open now',
          detail: 'Open until ' + formatTime12h(todaySlots[t].close) + ' (Illustrative status)',
        };
      }
    }

    var todaySummary = todaySlots
      .map(function (s) {
        return formatTime12h(s.open) + ' – ' + formatTime12h(s.close);
      })
      .join(', ');

    return {
      isOpen: false,
      label: 'Closed now',
      detail: todaySummary
        ? 'Illustrative hours today: ' + todaySummary
        : 'Closed today (Illustrative status)',
    };
  }

  function updateHours() {
    var result = evaluate(new Date());
    var wraps = document.querySelectorAll('[data-hours-status-wrap]');
    for (var i = 0; i < wraps.length; i++) {
      var wrap = wraps[i];
      wrap.classList.toggle('hours-status--open', result.isOpen);
      wrap.classList.toggle('hours-status--closed', !result.isOpen);
      var statusEl = wrap.querySelector('[data-hours-status]');
      var detailEl = wrap.querySelector('[data-hours-detail]');
      if (statusEl) statusEl.textContent = result.label;
      var detail = result.detail;
      // Production sites show real hours: drop the demo "Illustrative" wording.
      if (!wrap.hasAttribute('data-illustrative')) {
        detail = detail.replace(' (Illustrative status)', '').replace('Illustrative hours today', 'Hours today');
      }
      if (detailEl) detailEl.textContent = detail;
    }
  }

  updateHours();
})();

(function () {
  var dialog = document.getElementById('gallery-lightbox');
  if (!dialog) return;

  var bodyEl = document.getElementById('lightbox-body');
  var closeBtn = document.getElementById('lightbox-close');
  var lastTrigger = null;

  function openLightbox(trigger) {
    lastTrigger = trigger;
    var src = trigger.getAttribute('data-lightbox-src') || '';
    var alt = trigger.getAttribute('data-lightbox-alt') || '';
    var caption = trigger.getAttribute('data-lightbox-caption') || alt;

    while (bodyEl.firstChild) {
      bodyEl.removeChild(bodyEl.firstChild);
    }

    if (src) {
      var img = document.createElement('img');
      img.src = src;
      img.alt = alt;
      img.className = 'lightbox-dialog__img';
      bodyEl.appendChild(img);
    } else {
      var box = document.createElement('div');
      box.className = 'placeholder-box';
      box.setAttribute('role', 'img');
      box.setAttribute('aria-label', alt);

      var lbl = document.createElement('span');
      lbl.className = 'placeholder-box__label';
      lbl.textContent = 'Image placeholder (demo)';

      var altEl = document.createElement('span');
      altEl.className = 'placeholder-box__alt';
      altEl.textContent = alt;

      box.appendChild(lbl);
      box.appendChild(altEl);
      bodyEl.appendChild(box);
    }

    if (caption) {
      var cap = document.createElement('p');
      cap.className = 'lightbox-dialog__caption';
      cap.textContent = caption;
      bodyEl.appendChild(cap);
    }

    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else {
      dialog.setAttribute('open', '');
    }

    if (closeBtn) {
      closeBtn.focus();
    }
  }

  function closeLightbox() {
    if (typeof dialog.close === 'function' && dialog.open) {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
    }
  }

  dialog.addEventListener('close', function () {
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
  });

  dialog.addEventListener('click', function (event) {
    if (event.target === dialog) {
      closeLightbox();
    }
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', closeLightbox);
  }

  document.addEventListener('click', function (event) {
    var trigger = event.target.closest('[data-lightbox-index]');
    if (!trigger) return;
    openLightbox(trigger);
  });
})();

(function () {
  var toggle = document.querySelector('[data-nav-toggle]');
  var menu = document.querySelector('[data-nav-menu]');
  if (!toggle || !menu) return;

  toggle.addEventListener('click', function () {
    var expanded = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!expanded));
    menu.classList.toggle('is-open', !expanded);
  });

  menu.addEventListener('click', function (event) {
    if (event.target.tagName === 'A' && toggle.getAttribute('aria-expanded') === 'true') {
      toggle.setAttribute('aria-expanded', 'false');
      menu.classList.remove('is-open');
    }
  });
})();
