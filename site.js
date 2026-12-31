/* =========================================================
   Наташа Броняша — интерактив прототипа
   ========================================================= */
(function () {
  'use strict';

  var PHONE_HUMAN = '+7 (918) 187-26-37';
  var PHONE_RAW = '+79181872637';

  var reduceMotion = false;
  try {
    reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {}

  /* ---------- Тост ---------- */
  var toastEl = document.getElementById('siteToast');
  var toastTimer = null;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove('is-visible');
    }, 3200);
  }

  /* ---------- Копирование в буфер обмена ---------- */
  function legacyCopy(value) {
    var area = document.createElement('textarea');
    area.value = value;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.left = '-9999px';
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  function copyText(value, done, fail) {
    if (legacyCopy(value)) {
      done();
      return;
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(value).then(done, fail);
    } else {
      fail();
    }
  }

  /* ---------- Пузыри, которые падают сверху (их можно лопнуть) ---------- */
  var rain = document.getElementById('bubbleRain');
  var replay = document.getElementById('bubbleReplay');
  if (rain && replay) {
    var RAIN_MS = 7200;
    var rainSpawnTimer = null;
    var rainStopTimer = null;
    var rainShowTimer = null;
    var rainActive = false;
    var rainRunning = false;

    var randomBetween = function (min, max) {
      return min + Math.random() * (max - min);
    };

    var spawnBubble = function () {
      var bubble = document.createElement('span');
      var skin = document.createElement('span');
      var size = Math.round(randomBetween(34, 104));
      var fall = randomBetween(5.2, 8.2);
      var drift = Math.round(randomBetween(-90, 90));
      bubble.className = 'rain-bubble';
      skin.className = 'rain-bubble__skin';
      bubble.appendChild(skin);
      bubble.style.width = size + 'px';
      bubble.style.height = size + 'px';
      bubble.style.left = randomBetween(2, 95).toFixed(1) + 'vw';
      bubble.style.setProperty('--drift', drift + 'px');
      bubble.style.setProperty('--fall', fall.toFixed(2) + 's');
      bubble.style.zIndex = String(1 + Math.floor(Math.random() * 5));
      bubble.addEventListener('animationend', function (event) {
        if (event.animationName === 'rainFall' && bubble.parentNode) {
          bubble.parentNode.removeChild(bubble);
        }
      });
      rain.appendChild(bubble);
    };

    var clearRain = function () {
      window.clearInterval(rainSpawnTimer);
      window.clearTimeout(rainStopTimer);
      window.clearTimeout(rainShowTimer);
      rainActive = false;
      rainRunning = false;
      rain.innerHTML = '';
    };

    var startRain = function () {
      clearRain();
      replay.hidden = true;
      rainActive = true;
      rainRunning = true;
      spawnBubble();
      rainSpawnTimer = window.setInterval(function () {
        if (!rainActive) return;
        spawnBubble();
        if (Math.random() < .32) spawnBubble();
      }, 250);
      rainStopTimer = window.setTimeout(function () {
        rainActive = false;
        window.clearInterval(rainSpawnTimer);
        rainShowTimer = window.setTimeout(function () {
          rainRunning = false;
          if (!rainActive) replay.hidden = false;
        }, 900);
      }, RAIN_MS);
    };

    rain.addEventListener('click', function (event) {
      var target = event.target;
      while (target && target !== rain && !(target.classList && target.classList.contains('rain-bubble'))) {
        target = target.parentNode;
      }
      if (!target || target === rain || !target.classList || target.classList.contains('is-popped')) return;
      target.classList.add('is-popped');
      var self = target;
      window.setTimeout(function () {
        if (self.parentNode) self.parentNode.removeChild(self);
      }, 450);
    });

    replay.addEventListener('click', function () {
      startRain();
      try { replay.blur(); } catch (e) {}
    });

    if (reduceMotion) {
      replay.hidden = false;
    } else {
      window.setTimeout(startRain, 400);
    }
  }

  /* ---------- Вкладки-разделы: активная вкладка при прокрутке ---------- */
  var tabLinks = Array.prototype.slice.call(document.querySelectorAll('.main-tab[data-tab]'));
  if (tabLinks.length) {
    var tabSections = tabLinks.map(function (link) {
      return document.getElementById(link.getAttribute('data-tab'));
    });

    var setActiveTab = function (id, scrollIntoView) {
      tabLinks.forEach(function (link) {
        var on = link.getAttribute('data-tab') === id;
        link.classList.toggle('is-active', on);
        if (on) {
          link.setAttribute('aria-current', 'true');
          if (scrollIntoView) {
            try {
              link.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
            } catch (e) {}
          }
        } else {
          link.removeAttribute('aria-current');
        }
      });
    };

    var updateActiveTab = function () {
      var probe = window.innerWidth <= 760 ? 110 : 140;
      var current = tabSections[0] ? tabSections[0].id : null;
      tabSections.forEach(function (section) {
        if (!section) return;
        if (section.getBoundingClientRect().top - probe <= 0) current = section.id;
      });
      var doc = document.documentElement;
      if (window.innerHeight + (window.pageYOffset || doc.scrollTop) >= doc.scrollHeight - 4) {
        current = tabSections[tabSections.length - 1].id;
      }
      if (current) setActiveTab(current, false);
    };

    tabLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        setActiveTab(link.getAttribute('data-tab'), false);
      });
    });

    var tabTick = false;
    window.addEventListener('scroll', function () {
      if (tabTick) return;
      tabTick = true;
      window.requestAnimationFrame(function () {
        tabTick = false;
        updateActiveTab();
      });
    }, { passive: true });
    updateActiveTab();
  }

  /* ---------- Окно отзыва: текст копируется в буфер, профиль ВК открывается по ссылке ---------- */
  var dialog = document.getElementById('reviewDialog');
  var form = document.getElementById('reviewForm');

  if (dialog && form && typeof dialog.showModal === 'function') {
    var note = document.getElementById('reviewFormNote');
    var success = document.getElementById('reviewSuccess');
    var textField = form.querySelector('textarea[name="text"]');
    var textWrap = textField ? textField.closest('.field') : null;

    var resetReviewState = function () {
      if (note) { note.textContent = ''; note.classList.remove('is-ok'); }
      if (success) success.hidden = true;
      if (textWrap) textWrap.classList.remove('is-invalid');
    };

    var openDialog = function () {
      resetReviewState();
      dialog.showModal();
      window.setTimeout(function () {
        var nameInput = form.elements.name;
        if (nameInput) nameInput.focus();
      }, 60);
    };

    var closeDialog = function () {
      if (dialog.open) dialog.close();
    };

    document.querySelectorAll('[data-review-open]').forEach(function (btn) {
      btn.addEventListener('click', openDialog);
    });

    dialog.querySelectorAll('[data-review-close]').forEach(function (btn) {
      btn.addEventListener('click', closeDialog);
    });

    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) closeDialog();
    });

    form.addEventListener('input', function () {
      if (textWrap) textWrap.classList.remove('is-invalid');
      if (note) { note.textContent = ''; note.classList.remove('is-ok'); }
      if (success) success.hidden = true;
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      var name = (form.elements.name && form.elements.name.value || '').trim();
      var text = (textField ? textField.value : '').replace(/\s+/g, ' ').trim();

      if (text.length < 12) {
        if (textWrap) textWrap.classList.add('is-invalid');
        if (note) { note.textContent = 'Напишите, пожалуйста, хотя бы пару слов о празднике.'; note.classList.remove('is-ok'); }
        if (success) success.hidden = true;
        if (textField) textField.focus();
        return;
      }

      var message = 'Здравствуйте, Наташа! Хочу оставить отзыв о шоу мыльных пузырей.\n\n'
        + (name ? 'Меня зовут: ' + name + '\n' : '')
        + 'Отзыв: ' + text;

      if (success) success.hidden = true;
      copyText(message, function () {
        if (note) { note.textContent = ''; note.classList.remove('is-ok'); }
        if (success) success.hidden = false;
        showToast('Отзыв скопирован — вставьте его в сообщение ВКонтакте');
      }, function () {
        if (success) success.hidden = true;
        if (note) {
          note.classList.remove('is-ok');
          note.textContent = 'Не удалось скопировать текст автоматически. Выделите текст в поле и нажмите Ctrl+C, затем откройте профиль ВКонтакте.';
        }
        if (textField) {
          try { textField.focus(); textField.select(); } catch (e) {}
        }
      });
    });
  }

  /* ---------- Копирование телефона ---------- */
  document.querySelectorAll('[data-copy-phone]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      copyText(PHONE_HUMAN, function () {
        showToast('Номер скопирован: ' + PHONE_HUMAN + ' — вставьте его в MAX');
      }, function () {
        showToast('Не удалось скопировать. Номер: ' + PHONE_RAW);
      });
    });
  });

  /* ---------- Вкладки «Какой у вас праздник?» ---------- */
  var eventTabs = Array.prototype.slice.call(document.querySelectorAll('[data-event-tab]'));
  var eventPanels = Array.prototype.slice.call(document.querySelectorAll('[data-event-panel]'));

  function activateEvent(slug, shouldScroll) {
    var activeTab = null;
    var activePanel = null;

    eventTabs.forEach(function (tab) {
      var on = tab.getAttribute('data-event-tab') === slug;
      tab.classList.toggle('is-active', on);
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
      tab.setAttribute('tabindex', on ? '0' : '-1');
      if (on) activeTab = tab;
    });
    eventPanels.forEach(function (panel) {
      var on = panel.getAttribute('data-event-panel') === slug;
      panel.classList.toggle('is-active', on);
      if (on) activePanel = panel;
    });

    if (!activeTab || !activePanel) return null;

    if (shouldScroll) {
      var top = activePanel.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop) - 18;
      window.scrollTo({ top: top, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
    return activeTab;
  }

  function eventSlugFromHash(hash) {
    var match = /^#event-([a-z]+)$/.exec(hash || '');
    return match ? match[1] : null;
  }

  function rememberEventHash(slug) {
    try {
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', '#event-' + slug);
      }
    } catch (e) {}
  }

  if (eventTabs.length && eventPanels.length) {
    eventTabs.forEach(function (tab, index) {
      tab.addEventListener('click', function (event) {
        event.preventDefault();
        var slug = tab.getAttribute('data-event-tab');
        activateEvent(slug, true);
        rememberEventHash(slug);
      });

      tab.addEventListener('keydown', function (event) {
        var next = null;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = eventTabs[(index + 1) % eventTabs.length];
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = eventTabs[(index - 1 + eventTabs.length) % eventTabs.length];
        else if (event.key === 'Home') next = eventTabs[0];
        else if (event.key === 'End') next = eventTabs[eventTabs.length - 1];
        if (!next) return;
        event.preventDefault();
        var nextSlug = next.getAttribute('data-event-tab');
        activateEvent(nextSlug, true);
        rememberEventHash(nextSlug);
        try { next.focus({ preventScroll: true }); } catch (e) { next.focus(); }
      });
    });

    var initialSlug = eventSlugFromHash(window.location.hash);
    if (initialSlug) {
      window.setTimeout(function () {
        activateEvent(initialSlug, true);
      }, 140);
    }

    window.addEventListener('hashchange', function () {
      var slug = eventSlugFromHash(window.location.hash);
      if (slug) {
        activateEvent(slug, true);
      } else if (window.location.hash === '#events') {
        activateEvent(eventTabs[0].getAttribute('data-event-tab'), true);
      }
    });
  }

  /* ---------- Шаблон сообщения Наташе ---------- */
  var templateBtn = document.querySelector('[data-copy-template]');
  var templateEl = document.getElementById('messageTemplate');
  if (templateBtn && templateEl) {
    templateBtn.addEventListener('click', function () {
      var value = templateEl.textContent.replace(/^\s+|\s+$/g, '');
      copyText(value, function () {
        showToast('Шаблон скопирован — вставьте его в сообщение ВКонтакте');
      }, function () {
        try {
          var selection = window.getSelection();
          selection.removeAllRanges();
          var range = document.createRange();
          range.selectNodeContents(templateEl);
          selection.addRange(range);
        } catch (e) {}
        showToast('Не удалось скопировать автоматически — текст выделен, нажмите Ctrl+C');
      });
    });
  }

  /* ---------- FAQ: открыт только один вопрос ---------- */
  var faqItems = Array.prototype.slice.call(document.querySelectorAll('.faq-list details'));
  faqItems.forEach(function (item) {
    item.addEventListener('toggle', function () {
      if (!item.open) return;
      faqItems.forEach(function (other) {
        if (other !== item) other.open = false;
      });
    });
  });
})();
