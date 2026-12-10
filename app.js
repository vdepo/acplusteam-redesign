// Adaptive performance mode for low-end / mobile devices
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isLowEndDevice =
  prefersReducedMotion ||
  (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
  (navigator.deviceMemory && navigator.deviceMemory <= 4) ||
  window.innerWidth <= 768;

if (isLowEndDevice) {
  document.documentElement.classList.add('perf-lite');
}

// Subtle silver/iridescent ambient canvas (downscaled buffer + FPS cap + visibility pause)
const canvas = document.getElementById('chromeCanvas');
const ctx = canvas ? canvas.getContext('2d', { alpha: true }) : null;
let w = 0, h = 0, t = 0;
let rafId = null;
let lastFrameTime = 0;
const CANVAS_SCALE = isLowEndDevice ? 0.25 : 0.35;
const FRAME_INTERVAL = isLowEndDevice ? 1000 / 15 : 1000 / 30;

function resizeCanvas() {
  if (!canvas) return;
  w = canvas.width = Math.max(1, Math.floor(window.innerWidth * CANVAS_SCALE));
  h = canvas.height = Math.max(1, Math.floor(window.innerHeight * CANVAS_SCALE));
}

let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(resizeCanvas, 150);
}, { passive: true });
resizeCanvas();

function renderAmbientFrame() {
  if (!ctx) return;
  ctx.clearRect(0, 0, w, h);

  const g1 = ctx.createRadialGradient(
    w * (0.5 + Math.sin(t) * 0.12),
    h * 0.18,
    0,
    w * 0.5,
    h * 0.2,
    Math.max(w, h) * 0.55
  );
  const isLight = document.documentElement.dataset.theme === 'light';
  g1.addColorStop(0, isLight ? 'rgba(167, 139, 250, 0.16)' : 'rgba(167, 139, 250, 0.12)');
  g1.addColorStop(0.45, isLight ? 'rgba(56, 189, 248, 0.08)' : 'rgba(56, 189, 248, 0.04)');
  g1.addColorStop(1, isLight ? 'rgba(250, 250, 252, 0)' : 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, w, h);
}

function drawAmbient(now = 0) {
  if (document.hidden) {
    rafId = null;
    return;
  }
  if (now - lastFrameTime >= FRAME_INTERVAL) {
    const dt = lastFrameTime ? (now - lastFrameTime) / 16.67 : 1;
    t += 0.004 * Math.min(dt, 4);
    lastFrameTime = now;
    renderAmbientFrame();
  }
  if (!prefersReducedMotion) {
    rafId = requestAnimationFrame(drawAmbient);
  }
}

if (ctx) {
  renderAmbientFrame();
  if (!prefersReducedMotion) {
    rafId = requestAnimationFrame(drawAmbient);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !rafId) {
        lastFrameTime = performance.now();
        rafId = requestAnimationFrame(drawAmbient);
      }
    });
  }
}

// Scroll reveal
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.1 }
);
document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

// Mobile menu
const burgerBtn = document.getElementById('burgerBtn');
const mobileMenu = document.getElementById('mobileMenu');
burgerBtn.addEventListener('click', () => {
  const isOpen = mobileMenu.classList.toggle('open');
  burgerBtn.setAttribute('aria-expanded', String(isOpen));
});
mobileMenu.querySelectorAll('a').forEach((a) => {
  a.addEventListener('click', () => {
    mobileMenu.classList.remove('open');
    burgerBtn.setAttribute('aria-expanded', 'false');
  });
});

// Interactive niche showcase — 6 distinct live site prototypes with Dark/Light theme support
const demoBody = document.getElementById('demoBody');
const demoUrl = document.getElementById('demoUrl');
const showcaseBrowser = document.getElementById('showcaseBrowser');
const themeToggle = document.getElementById('themeToggle');
const THEME_STORAGE_KEY = 'acplus-theme';

function setDemoTheme(theme) {
  if (!showcaseBrowser) return;
  showcaseBrowser.dataset.demoTheme = theme;
  document.querySelectorAll('.theme-pill').forEach((b) => {
    b.classList.toggle('active', b.dataset.theme === theme);
  });
}

function applySiteTheme(theme, persist = false) {
  document.documentElement.dataset.theme = theme;
  if (persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (e) {}
  }
  if (themeToggle) {
    themeToggle.setAttribute(
      'aria-label',
      theme === 'light' ? 'Включить тёмную тему' : 'Включить светлую тему'
    );
  }
  setDemoTheme(theme);
}

const initialTheme =
  document.documentElement.dataset.theme ||
  (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
applySiteTheme(initialTheme, false);

if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    applySiteTheme(next, true);
  });
}

const colorSchemeQuery = window.matchMedia('(prefers-color-scheme: light)');
colorSchemeQuery.addEventListener('change', (e) => {
  try {
    if (localStorage.getItem(THEME_STORAGE_KEY)) return;
  } catch (err) {}
  applySiteTheme(e.matches ? 'light' : 'dark', false);
});

document.querySelectorAll('.theme-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    setDemoTheme(btn.dataset.theme);
  });
});

const prototypes = {
  coffee: {
    url: 'zerno-coffee.ru',
    render() {
      let category = 'coffee';
      let cartCount = 0;
      let cartTotal = 0;
      let ordered = false;
      const menuData = {
        coffee: [
          ['Флэт уайт', 'Двойной эспрессо, молоко', 240],
          ['Раф «Лаванда»', 'Сезонное меню · 300 мл', 290],
          ['Капучино на кокосовом', 'Растительное молоко · 350 мл', 260]
        ],
        bakery: [
          ['Круассан с миндалём', 'Выпекаем каждое утро', 180],
          ['Синнабон с пеканом', 'Тёплая глазурь из маскарпоне', 250],
          ['Баскский чизкейк', 'Карамелизированная корочка', 320]
        ]
      };

      const paint = () => {
        demoBody.innerHTML = `
          <div class="proto proto-coffee">
            <div class="proto-nav">
              <div class="proto-brand">☕ ZERNO.</div>
              <div class="proto-links"><span>Меню</span><span>Обжарка</span><span>Адреса</span></div>
              <a href="#cta" class="proto-cta-sm">Хочу такой сайт</a>
            </div>
            <div class="coffee-layout">
              <div class="coffee-hero-card">
                <div>
                  <div class="coffee-cover">
                    <img src="https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=700&q=80" alt="Кофе" loading="lazy" />
                    <div class="coffee-cover-body">
                      <strong>Кофейня · с 2019 года</strong>
                      <span>Завтраки до 12:00: кофе + выпечка — 390 ₽</span>
                    </div>
                  </div>
                  <h3 class="proto-h">Кофе, ради которого стоит выйти из дома</h3>
                  <p class="proto-p">Закажите онлайн и заберите без очереди — напиток будет готов к вашему приходу.</p>
                </div>
                <div class="coffee-roast-bar">
                  <div class="coffee-metric"><b>4 мин</b><span>время выдачи</span></div>
                  <div class="coffee-metric"><b>92 балла</b><span>зерно Q-grade</span></div>
                  <div class="coffee-metric"><b>−15%</b><span>в свой стакан</span></div>
                </div>
              </div>
              <div class="coffee-panel">
                <div class="coffee-panel-top">
                  <div class="coffee-tabs">
                    <button class="coffee-tab ${category === 'coffee' ? 'active' : ''}" data-cat="coffee">Кофе</button>
                    <button class="coffee-tab ${category === 'bakery' ? 'active' : ''}" data-cat="bakery">Выпечка</button>
                  </div>
                  <span style="font-size:11px; color:var(--p-muted);">Сегодня в меню</span>
                </div>
                <div class="coffee-menu">
                  ${menuData[category].map(([name, desc, price]) => `
                    <div class="coffee-item">
                      <div class="coffee-item-info">
                        <strong>${name}</strong>
                        <small>${desc}</small>
                      </div>
                      <button class="coffee-add" data-price="${price}">+ ${price} ₽</button>
                    </div>
                  `).join('')}
                </div>
                <div class="coffee-cart-bar">
                  <span>${ordered ? '✓ Заказ передан бариста!' : (cartCount ? `В предзаказе: ${cartCount} поз. · ${cartTotal} ₽` : 'Добавьте позиции в предзаказ')}</span>
                  ${cartCount && !ordered ? '<button class="proto-cta-sm" id="coffeeOrderBtn">Заказать онлайн</button>' : ''}
                </div>
              </div>
            </div>
          </div>
        `;
        demoBody.querySelectorAll('.coffee-tab').forEach((b) => {
          b.addEventListener('click', () => { category = b.dataset.cat; paint(); });
        });
        demoBody.querySelectorAll('.coffee-add').forEach((b) => {
          b.addEventListener('click', () => {
            ordered = false;
            cartCount += 1;
            cartTotal += Number(b.dataset.price);
            paint();
          });
        });
        const orderBtn = demoBody.querySelector('#coffeeOrderBtn');
        if (orderBtn) {
          orderBtn.addEventListener('click', () => { ordered = true; paint(); });
        }
      };
      paint();
    }
  },

  dentist: {
    url: 'smile-clinic.ru',
    render() {
      let service = 'Консультация (0 ₽)';
      let selectedDay = 'Вт 25';
      let selectedSlot = '16:30';
      let booked = false;
      const days = ['Пн 24', 'Вт 25', 'Ср 26', 'Чт 27', 'Пт 28'];
      const slots = [
        { t: '10:00', busy: true },
        { t: '11:30', busy: false },
        { t: '13:00', busy: true },
        { t: '16:30', busy: false },
        { t: '17:15', busy: false },
        { t: '18:00', busy: false },
        { t: '19:00', busy: true },
        { t: '19:45', busy: false }
      ];
      const paint = () => {
        demoBody.innerHTML = `
          <div class="proto proto-dentist">
            <div class="proto-nav">
              <div class="proto-brand">● Smile Clinic</div>
              <div class="proto-links"><span>Услуги</span><span>Врачи</span><span>Цены</span></div>
              <a href="#cta" class="proto-cta-sm">Хочу такой сайт</a>
            </div>
            <div class="dentist-layout">
              <div>
                <span class="proto-kicker">Клиника в 3 минутах от метро</span>
                <h3 class="proto-h">Лечим бережно. Записываем — за минуту</h3>
                <p class="proto-p">Современная клиника с 3D-диагностикой. Выберите врача и удобное время — напомним о визите в Telegram.</p>
                <div class="dentist-services">
                  ${['Консультация (0 ₽)', 'Гигиена AirFlow', 'Лечение без боли'].map((item) => `
                    <button class="dentist-pill ${service === item ? 'active' : ''}" data-srv="${item}">${item}</button>
                  `).join('')}
                </div>
                <div class="dentist-trust">
                  <span>Без боли · анестезия</span>
                  <span>·</span>
                  <span>7 дней в неделю</span>
                  <span>·</span>
                  <span>★ 4.9</span>
                </div>
              </div>
              <div class="dentist-card">
                <div class="dentist-doc">
                  <div class="dentist-doc-main">
                    <img class="doc-photo" src="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=240&q=80" alt="Врач" loading="lazy" />
                    <div>
                      <strong style="display:block; font-size:14px;">Ирина Соколова</strong>
                      <small style="font-size:12px; color:var(--p-muted);">Стоматолог-терапевт · 40 мин</small>
                    </div>
                  </div>
                  <span class="doc-badge">${service}</span>
                </div>
                <div class="day-strip">
                  ${days.map((d) => `
                    <button class="day-btn ${selectedDay === d ? 'active' : ''}" data-day="${d}">${d}</button>
                  `).join('')}
                </div>
                <div class="slot-grid">
                  ${slots.map((s) => `
                    <button class="slot-btn ${s.busy ? 'busy' : ''} ${selectedSlot === s.t ? 'active' : ''}" data-slot="${s.t}" ${s.busy ? 'disabled' : ''}>${s.t}</button>
                  `).join('')}
                </div>
                <button class="proto-cta-sm" id="bookSlotBtn" style="width:100%; padding:11px;">
                  ${booked ? `✓ Запись на ${selectedDay}, ${selectedSlot} подтверждена` : `Записаться на ${selectedDay}, ${selectedSlot}`}
                </button>
              </div>
            </div>
          </div>
        `;
        demoBody.querySelectorAll('.dentist-pill').forEach((b) => {
          b.addEventListener('click', () => { service = b.dataset.srv; booked = false; paint(); });
        });
        demoBody.querySelectorAll('.day-btn').forEach((b) => {
          b.addEventListener('click', () => { selectedDay = b.dataset.day; booked = false; paint(); });
        });
        demoBody.querySelectorAll('.slot-btn:not(.busy)').forEach((b) => {
          b.addEventListener('click', () => { selectedSlot = b.dataset.slot; booked = false; paint(); });
        });
        demoBody.querySelector('#bookSlotBtn').addEventListener('click', () => {
          booked = true;
          paint();
        });
      };
      paint();
    }
  },

  fitness: {
    url: 'forma-studio.ru',
    render() {
      let filter = 'all';
      const bookedIds = new Set();
      const classes = [
        { id: 'c1', type: 'strength', time: '07:30', title: 'Функциональный тренинг', coach: 'Марина · 55 мин', spots: 8 },
        { id: 'c2', type: 'pilates', time: '12:00', title: 'Пилатес на реформере', coach: 'Ольга · 50 мин', spots: 5 },
        { id: 'c3', type: 'strength', time: '19:00', title: 'Сайкл-интервал', coach: 'Дмитрий · 45 мин', spots: 2 },
        { id: 'c4', type: 'stretch', time: '20:15', title: 'Йога-растяжка', coach: 'Анна · 60 мин', spots: 10 }
      ];
      const paint = () => {
        const list = filter === 'all' ? classes : classes.filter((c) => c.type === filter);
        demoBody.innerHTML = `
          <div class="proto proto-fitness">
            <div class="proto-nav">
              <div class="proto-brand">FORMA.</div>
              <div class="proto-links"><span>Расписание</span><span>Тренеры</span><span>Абонементы</span></div>
              <a href="#cta" class="proto-cta-sm">Хочу такой сайт</a>
            </div>
            <div class="fit-layout">
              <div>
                <span class="proto-kicker">Зал 24/7 · Первая бесплатно</span>
                <h3 class="proto-h">СИЛЬНЕЕ,<br /><span class="fit-stroke">ЧЕМ ВЧЕРА</span></h3>
                <p class="proto-p">Групповые и персональные тренировки в мини-группах. Первое занятие — без абонемента и обязательств.</p>
                <div class="fit-filters">
                  <button class="fit-filter ${filter === 'all' ? 'active' : ''}" data-f="all">Все</button>
                  <button class="fit-filter ${filter === 'pilates' ? 'active' : ''}" data-f="pilates">Пилатес</button>
                  <button class="fit-filter ${filter === 'strength' ? 'active' : ''}" data-f="strength">Силовая</button>
                  <button class="fit-filter ${filter === 'stretch' ? 'active' : ''}" data-f="stretch">Растяжка</button>
                </div>
                <div class="fit-club-stats">
                  <span><b>6 чел</b> макс. группа</span>
                  <span>·</span>
                  <span><b>4.98</b> рейтинг студии</span>
                </div>
              </div>
              <div>
                <div class="fit-photo-strip">
                  <img src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=700&q=80" alt="Фитнес-зал" loading="lazy" />
                  <span class="fit-photo-badge">Расписание на сегодня</span>
                </div>
                <div class="fit-schedule">
                  ${list.map((c) => {
                    const isBooked = bookedIds.has(c.id);
                    return `
                      <div class="fit-row">
                        <div>
                          <div><span class="fit-time">${c.time}</span><strong>${c.title}</strong></div>
                          <small style="color:var(--p-muted); font-size:11px;">${c.coach} · ${(() => { const n = isBooked ? c.spots - 1 : c.spots; return `${n} ${pluralRu(n, ['место', 'места', 'мест'])}`; })()}</small>
                        </div>
                        <button class="fit-book-btn ${isBooked ? 'booked' : ''}" data-id="${c.id}">
                          ${isBooked ? '✓ Место ваше' : 'Занять'}
                        </button>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
            </div>
          </div>
        `;
        demoBody.querySelectorAll('.fit-filter').forEach((b) => {
          b.addEventListener('click', () => { filter = b.dataset.f; paint(); });
        });
        demoBody.querySelectorAll('.fit-book-btn').forEach((b) => {
          b.addEventListener('click', () => {
            const id = b.dataset.id;
            if (bookedIds.has(id)) bookedIds.delete(id);
            else bookedIds.add(id);
            paint();
          });
        });
      };
      paint();
    }
  },

  photo: {
    url: 'anna-photo.ru',
    render() {
      let activeIndex = 0;
      const series = [
        {
          cls: 'pt-1',
          img: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=400&q=80',
          tag: '01 · 2 часа',
          name: 'Портреты',
          price: '7 000 ₽',
          info: '35 фото в авторской ретуши · помощь со студией и образом'
        },
        {
          cls: 'pt-2',
          img: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=400&q=80',
          tag: '02 · 3 часа',
          name: 'Семья',
          price: '9 500 ₽',
          info: '60 живых кадров · естественный свет · печатный мини-бук'
        },
        {
          cls: 'pt-3',
          img: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=400&q=80',
          tag: '03 · Бренд',
          name: 'Контент',
          price: '12 000 ₽',
          info: 'Визуал для соцсетей и сайта · готово через 72 часа'
        }
      ];
      const paint = () => {
        const current = series[activeIndex];
        demoBody.innerHTML = `
          <div class="proto proto-photo">
            <div class="proto-nav">
              <div class="proto-brand">ANNA SOKOLOVA</div>
              <div class="proto-links"><span>Портфолио</span><span>Пакеты</span><span>Отзывы</span></div>
              <a href="#cta" class="proto-cta-sm">Узнать даты</a>
            </div>
            <div class="photo-layout">
              <div>
                <span class="proto-kicker">Свадебный и семейный фотограф</span>
                <h3 class="proto-h">Живые портреты и честные истории</h3>
                <div class="photo-quote">«Снимаю истории, а не позы.»</div>
                <div class="photo-detail-box">
                  <strong>${current.name} — ${current.price}</strong>
                  <span style="color:var(--p-muted);">${current.info}</span>
                </div>
              </div>
              <div class="photo-gallery">
                ${series.map((s, idx) => `
                  <div class="photo-tile ${s.cls} ${activeIndex === idx ? 'active' : ''}" data-idx="${idx}">
                    <img src="${s.img}" alt="${s.name}" loading="lazy" />
                    <small>${s.tag}</small>
                    <div>
                      <strong>${s.name}</strong>
                      <div style="font-size:11px; opacity:0.85; margin-top:2px;">${s.price}</div>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        `;
        demoBody.querySelectorAll('.photo-tile').forEach((t) => {
          t.addEventListener('click', () => { activeIndex = Number(t.dataset.idx); paint(); });
        });
      };
      paint();
    }
  },

  lawyer: {
    url: 'pravo-partner.ru',
    render() {
      let activeCase = 0;
      const cases = [
        { label: 'Сопровождение бизнеса →', note: 'Договоры, due diligence контрагентов и аудит рисков за 24 часа.' },
        { label: 'Претензии и переговоры →', note: 'Решаем споры до суда с фиксацией условий и защитой активов.' },
        { label: 'Представительство в суде →', note: 'Ведём сложные арбитражные процессы в любой инстанции.' }
      ];
      const paint = () => {
        demoBody.innerHTML = `
          <div class="proto proto-lawyer">
            <div class="proto-nav">
              <div class="proto-brand">⚖ ПРАВО &amp; ПАРТНЁРЫ</div>
              <div class="proto-links"><span>Практика</span><span>Команда</span><span>Кейсы</span></div>
              <a href="#cta" class="proto-cta-sm">Консультация</a>
            </div>
            <div class="law-layout">
              <div>
                <span class="proto-kicker">Юридическое бюро · Москва</span>
                <h3 class="proto-h">Решаем споры до суда — и выигрываем в суде</h3>
                <div class="law-cases">
                  ${cases.map((c, idx) => `
                    <button class="law-case-btn ${activeCase === idx ? 'active' : ''}" data-idx="${idx}">${c.label}</button>
                  `).join('')}
                </div>
                <div class="law-brief">${cases[activeCase].note}</div>
                <a href="#cta" class="proto-cta-sm">Обсудить ситуацию</a>
              </div>
              <div>
                <div class="law-quote-card">
                  <img src="https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=240&q=80" alt="Юридическая практика" loading="lazy" />
                  <div class="law-quote">«Хороший договор — это спор, который не случился»</div>
                </div>
                <div class="law-stats">
                  <div class="law-stat"><b>12 лет</b><span>судебной практики</span></div>
                  <div class="law-stat"><b>300+</b><span>завершённых дел</span></div>
                  <div class="law-stat"><b>94%</b><span>выиграно в арбитраже</span></div>
                  <div class="law-stat"><b>24 ч</b><span>на разбор договора</span></div>
                </div>
              </div>
            </div>
          </div>
        `;
        demoBody.querySelectorAll('.law-case-btn').forEach((b) => {
          b.addEventListener('click', () => { activeCase = Number(b.dataset.idx); paint(); });
        });
      };
      paint();
    }
  },

  school: {
    url: 'skill-craft.ru',
    render() {
      let activeMod = 0;
      const mods = [
        ['Модуль 1 · База и Figma', '6 из 16 недель', 'Освоите сетки, типографику и дизайн-системы. Мини-группа до 6 человек и проверка домашек за 48 часов.'],
        ['Модуль 2 · Продуктовый кейс', 'Неделя 7–12', 'Проведёте интервью, соберёте интерактивный прототип и защитите его на живом разборе с куратором.'],
        ['Модуль 3 · Портфолио и офферы', 'Неделя 13–16', 'Упакуете 2 сильных кейса, пройдёте пробное собеседование и выйдете на первые заказы.']
      ];
      const paint = () => {
        const progress = Math.round(((activeMod + 1) / mods.length) * 100);
        demoBody.innerHTML = `
          <div class="proto proto-school">
            <div class="proto-nav">
              <div class="proto-brand">◈ SKILLCRAFT</div>
              <div class="proto-links"><span>Курсы</span><span>Преподаватели</span><span>Отзывы</span></div>
              <a href="#cta" class="proto-cta-sm">Пробный урок</a>
            </div>
            <div class="school-layout">
              <div>
                <span class="proto-kicker">Живые уроки · 2 раза в неделю</span>
                <h3 class="proto-h">Дизайн интерфейсов <span class="school-mark">без зубрёжки</span></h3>
                <p class="proto-p">Разбираемся в логике продукта, а не просто двигаем пиксели. Куратор отвечает в Telegram каждый день.</p>
                <div class="school-progress-card">
                  <div class="school-progress-head">
                    <span>Прогресс курса</span>
                    <span>${progress}% · Модуль ${activeMod + 1} из ${mods.length}</span>
                  </div>
                  <div class="school-progress-track">
                    <div class="school-progress-fill" style="width:${progress}%"></div>
                  </div>
                  <div class="school-checks">
                    <div class="school-check-item"><span>Пробник и разбор макета</span><span>✓</span></div>
                    <div class="school-check-item"><span>Проверка домашек за 48 ч</span><span>✓</span></div>
                  </div>
                </div>
              </div>
              <div class="school-modules">
                ${mods.map(([title, badge, desc], idx) => `
                  <div class="school-mod ${activeMod === idx ? 'active' : ''}" data-idx="${idx}">
                    <div class="school-mod-head">
                      <strong>${title}</strong>
                      <span class="school-mod-tag">${badge}</span>
                    </div>
                    ${activeMod === idx ? `<small>${desc}</small>` : ''}
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        `;
        demoBody.querySelectorAll('.school-mod').forEach((m) => {
          m.addEventListener('click', () => { activeMod = Number(m.dataset.idx); paint(); });
        });
      };
      paint();
    }
  }
};

function renderDemo(key) {
  const proto = prototypes[key];
  demoUrl.textContent = proto.url;
  proto.render();
}
renderDemo('coffee');

// Вкладки примеров + стрелки (на узких экранах ряд прокручивается)
const demoTabsEl = document.getElementById('demoTabs');
const demoTabList = [...document.querySelectorAll('.demo-tab')];
let demoIndex = 0;
function selectDemo(i) {
  demoIndex = (i + demoTabList.length) % demoTabList.length;
  demoTabList.forEach((b, k) => {
    b.classList.toggle('active', k === demoIndex);
    b.setAttribute('aria-pressed', String(k === demoIndex));
  });
  const btn = demoTabList[demoIndex];
  renderDemo(btn.dataset.niche);
  if (demoTabsEl.scrollWidth > demoTabsEl.clientWidth) {
    demoTabsEl.scrollTo({
      left: btn.offsetLeft - demoTabsEl.offsetLeft - (demoTabsEl.clientWidth - btn.offsetWidth) / 2,
      behavior: prefersReducedMotion ? 'auto' : 'smooth'
    });
  }
}
demoTabList.forEach((btn, i) => btn.addEventListener('click', () => selectDemo(i)));
document.getElementById('tabPrev').addEventListener('click', () => selectDemo(demoIndex - 1));
document.getElementById('tabNext').addEventListener('click', () => selectDemo(demoIndex + 1));

// Фото в примерах: если не загрузилось — прячем, а не показываем «битую» картинку
document.addEventListener('error', (e) => {
  if (e.target && e.target.tagName === 'IMG') e.target.style.visibility = 'hidden';
}, true);

// Interactive Studio Services Accordion
document.querySelectorAll('.service-trigger').forEach((trigger) => {
  trigger.addEventListener('click', () => {
    const row = trigger.parentElement;
    const nextActive = !row.classList.contains('active');
    row.classList.toggle('active', nextActive);
    trigger.setAttribute('aria-expanded', String(nextActive));
  });
});

function pluralRu(n, forms) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return forms[1];
  return forms[2];
}

function pluralDaysGenitive(n) {
  return n % 10 === 1 && n % 100 !== 11 ? 'дня' : 'дней';
}

// Calculator
function getCalcState() {
  const activeType = document.querySelector('#calcTypes .chip.active');
  let price = Number(activeType.dataset.price);
  let days = Number(activeType.dataset.days);
  const addons = [];

  document.querySelectorAll('#calcAddons .chip.active').forEach((chip) => {
    price += Number(chip.dataset.price);
    days += Number(chip.dataset.days);
    addons.push(chip.childNodes[0].textContent.trim());
  });

  return {
    type: activeType.childNodes[0].textContent.trim(),
    addons,
    price,
    days
  };
}

function updateCalc() {
  const state = getCalcState();
  document.getElementById('calcPrice').textContent = `от ${state.price.toLocaleString('ru-RU')} ₽`;
  document.getElementById('calcDays').textContent = `Срок: от ${state.days} ${pluralDaysGenitive(state.days)} · Запуск под ключ включён`;
}

document.querySelectorAll('#calcTypes .chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    document.querySelectorAll('#calcTypes .chip').forEach((c) => { c.classList.remove('active'); c.setAttribute('aria-pressed', 'false'); });
    chip.classList.add('active');
    chip.setAttribute('aria-pressed', 'true');
    updateCalc();
  });
});

document.querySelectorAll('#calcAddons .chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    chip.setAttribute('aria-pressed', String(chip.classList.toggle('active')));
    updateCalc();
  });
});

// ===== Настройки (правьте здесь) =====
const BRAND_NAME = 'AC+ Team';
const TELEGRAM_URL = 'https://t.me/acplus_team_bot';
// Куда уходят заявки: функция в Yandex Cloud → закрытая группа в Telegram
const LEAD_ENDPOINT = '/api/lead';
// Ссылка на политику обработки ПДн. Пока пусто — галочки согласия в форме нет.
const PRIVACY_URL = '';
// Номер счётчика Яндекс Метрики (только цифры). Включается, только если посетитель нажал «Принять».
const METRIKA_ID = '';

const FAQ=[
["Правда за 24 часа?","Да, если речь о прототипе. Уже на следующий день после брифа вы получаете не картинку, а живой прототип сайта: его можно открыть на телефоне, пролистать и показать коллегам. Готовый сайт с доработками и запуском занимает от трёх дней — точный срок называем заранее, ещё до начала работы."],
["Почему цены ниже, чем в студиях?","Мы автоматизировали рутину — типовую вёрстку, повторяющийся код, проверку на разных экранах. Освободившееся время уходит на то, что действительно влияет на результат: структуру, тексты и дизайн. Вы платите за работу над вашим проектом, а не за часы, которые он провёл бы в очереди."],
["Вы используете искусственный интеллект?","Да — так же, как дизайнер использует графический редактор, а бухгалтер — учётную программу. ИИ для нас инструмент, который ускоряет рутинные задачи. Решения принимают люди: мы продумываем структуру, пишем и выверяем код, вручную проверяем каждую страницу и отвечаем за итог. Для вас это значит одно — качественный сайт быстрее и дешевле."],
["Что нужно от меня?","Немного рассказать о деле: кто ваши клиенты, чем вы отличаетесь и чего ждёте от сайта — продаж, записей или заявок. Тексты, логотип и фотографии ускорят работу, но если их пока нет, это не проблема: поможем написать тексты, подобрать стиль и изображения."],
["А если результат не понравится?","Именно для этого и нужен прототип: вы видите сайт на раннем этапе и можете повлиять на всё — от структуры страниц до цвета кнопок. Вносим правки до тех пор, пока не скажете «вот оно»."],
["Смогу ли я сам вносить изменения?","Конечно. Все тексты и цены собраны в одном месте, и перед передачей сайта мы покажем, как их менять — без программиста и без риска что-то сломать. А если со временем понадобится что-то серьёзнее, например новый раздел, это можно заказать как доработку."],
["Что входит в запуск?","Запуск под ключ входит в стоимость любого проекта. Мы помогаем купить домен и арендовать хостинг — оба оформляются на ваше имя, — подключаем защищённое соединение (https), настраиваем форму заявок и аналитику, проверяем сайт на телефонах и компьютерах. С сентября 2026 года владельцы доменов .ru и .рф подтверждают данные через Госуслуги — проведём вас по шагам."],
["Что будет после запуска?","Сайт полностью переходит к вам: мы передаём все доступы и короткую инструкцию. Дальше вы сами оплачиваете хостинг и домен напрямую провайдеру — для небольшого сайта это обычно 200–500 ₽ в месяц. Нам после запуска платить ничего не нужно: никаких абонентских плат и подписок."],
["Как устроена оплата?","Двумя частями: половина — на старте работы, вторая — при запуске сайта. Всё, что нужно для запуска, уже входит в цену. Отдельно оплачиваются только домен и хостинг — и не нам, а напрямую провайдеру."]];

const $ = (sel) => document.querySelector(sel);

// Типы проектов в форме = типы из калькулятора
const leadType = $('#leadType');
document.querySelectorAll('#calcTypes .chip').forEach((chip) => {
  const o = document.createElement('option');
  o.textContent = chip.childNodes[0].textContent.trim();
  leadType.appendChild(o);
});

$('#applyCalcBtn').addEventListener('click', () => {
  const state = getCalcState();
  const addonsText = state.addons.length ? `, опции: ${state.addons.join(', ')}` : '';
  $('#leadMessage').value =
    `Расчёт с сайта: ${state.type}${addonsText} — ориентир от ${state.price.toLocaleString('ru-RU')} ₽, от ${state.days} ${pluralDaysGenitive(state.days)}.`;
  leadType.value = state.type;
  $('#cta').scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  setTimeout(() => $('#leadName').focus({ preventScroll: true }), prefersReducedMotion ? 0 : 600);
});

// ===== Вопросы (аккордеон) =====
const faqList = $('#faqList');
FAQ.forEach(([q, a], i) => {
  const row = document.createElement('div');
  row.className = 'faq-row';
  row.innerHTML = `<button class="faq-q" type="button" aria-expanded="false" aria-controls="faq${i}"><span></span><i aria-hidden="true"></i></button><div class="faq-a" id="faq${i}" role="region"><p></p></div>`;
  row.querySelector('.faq-q span').textContent = q;
  row.querySelector('.faq-a p').textContent = a;
  row.querySelector('.faq-q').addEventListener('click', (e) => {
    const open = row.classList.toggle('open');
    e.currentTarget.setAttribute('aria-expanded', String(open));
  });
  faqList.appendChild(row);
});

// ===== Форма заявки → /api/lead (проверка контакта — как на сервере) =====
const MAIL_TYPOS = {
  "gmial.com": "gmail.com", "gmai.com": "gmail.com", "gmal.com": "gmail.com", "gamil.com": "gmail.com",
  "gmail.co": "gmail.com", "gmail.ru": "gmail.com", "gmail.con": "gmail.com", "gmali.com": "gmail.com",
  "yandex.ry": "yandex.ru", "yandx.ru": "yandex.ru", "yndex.ru": "yandex.ru", "yandex.ri": "yandex.ru", "ya.ry": "ya.ru",
  "mail.ry": "mail.ru", "mai.ru": "mail.ru", "mial.ru": "mail.ru", "mail.ri": "mail.ru",
  "rambler.ry": "rambler.ru", "ranbler.ru": "rambler.ru", "bk.ry": "bk.ru", "inbox.ry": "inbox.ru", "list.ry": "list.ru",
};

function checkContact(raw) {
  const s = String(raw || "").trim();
  if (!s) return { ok: false, error: "Укажите телефон, Telegram или e-mail" };

  // Telegram: @username или ссылка t.me/username (5–32 символа: латиница, цифры, _)
  const tgm = s.match(/^@([A-Za-z][A-Za-z0-9_]{3,30}[A-Za-z0-9])$/)
    || s.match(/^(?:https?:\/\/)?(?:www\.)?(?:t|telegram)\.me\/([A-Za-z][A-Za-z0-9_]{3,30}[A-Za-z0-9])\/?$/i);
  if (tgm) {
    if (/__/.test(tgm[1])) return { ok: false, error: "Проверьте Telegram: такого имени не бывает" };
    return { ok: true, kind: "telegram", value: "@" + tgm[1] };
  }
  if (s.startsWith("@") || /t(elegram)?\.me\//i.test(s))
    return { ok: false, error: "Проверьте Telegram: от 5 символов, латиница, цифры и _, например @anna_k" };
  if (/^[A-Za-z][A-Za-z0-9_]{3,30}[A-Za-z0-9]$/.test(s) && /[a-z]/i.test(s))
    return { ok: false, error: `Если это Telegram, добавьте @ в начале: @${s}` };

  // E-mail
  if (s.includes("@") && !s.startsWith("@")) {
    const m = s.toLowerCase().match(/^([a-z0-9._%+-]{1,64})@((?:[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?\.)+[\p{L}]{2,24})$/u);
    if (!m || m[1].startsWith(".") || m[1].endsWith(".") || m[1].includes(".."))
      return { ok: false, error: "Проверьте e-mail: должно быть похоже на name@mail.ru" };
    if (MAIL_TYPOS[m[2]]) return { ok: false, error: `Проверьте e-mail: возможно, имелось в виду ${m[1]}@${MAIL_TYPOS[m[2]]}` };
    return { ok: true, kind: "email", value: `${m[1]}@${m[2]}`, domain: m[2] };
  }

  // Телефон: только цифры, пробелы, скобки, дефисы и + в начале
  if (/^\+?[\d\s()\-.]{7,25}$/.test(s)) {
    let d = s.replace(/\D/g, "");
    if (s.startsWith("+")) {
      if (d.length < 10 || d.length > 15) return { ok: false, error: "Проверьте номер телефона: не хватает или лишние цифры" };
    } else if (d.length === 11 && /^[78]/.test(d)) {
      d = "7" + d.slice(1);
    } else if (d.length === 10 && d[0] === "9") {
      d = "7" + d;
    } else {
      return { ok: false, error: "Проверьте номер: например, +7 900 123-45-67" };
    }
    if (d[0] === "7" && d.length !== 11) return { ok: false, error: "Проверьте номер: после +7 должно быть 10 цифр" };
    if (d[0] === "7" && !/^7[3-9]/.test(d)) return { ok: false, error: "Проверьте номер: такого кода нет" };
    const tail = d.slice(-7);
    if (/^(\d)\1+$/.test(tail) || "01234567890".includes(tail) || "9876543210".includes(tail))
      return { ok: false, error: "Похоже, номер ненастоящий. Проверьте его, пожалуйста" };
    return { ok: true, kind: "phone", value: "+" + d };
  }

  return { ok: false, error: "Укажите телефон (+7…), Telegram (@имя) или e-mail" };
}

const OPENED_AT = Date.now();
const form = $('#leadForm');
if (PRIVACY_URL) {
  $('#agreeBox').innerHTML = '<label class="agree"><input type="checkbox" id="agree"><span>Согласен на <a href="' + PRIVACY_URL + '" target="_blank" rel="noopener">обработку персональных данных</a></span></label>';
}
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('#leadName').value.trim();
  const cc = checkContact($('#leadContact').value);
  const e1 = name.length < 2 ? 'Введите имя, минимум 2 символа' : '';
  const e2 = cc.ok ? '' : cc.error;
  $('#errName').textContent = e1;
  $('#errContact').textContent = e2;
  $('#leadName').setAttribute('aria-invalid', String(!!e1));
  $('#leadContact').setAttribute('aria-invalid', String(!!e2));
  if (e1 || e2) { (e1 ? $('#leadName') : $('#leadContact')).focus(); return; }
  const status = $('#formStatus');
  status.textContent = '';
  if (PRIVACY_URL && !$('#agree').checked) { status.textContent = 'Отметьте согласие на обработку персональных данных'; $('#agree').focus(); return; }
  const btn = form.querySelector('[type=submit]');
  const label = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Отправляем…';
  fetch(LEAD_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name, contact: cc.value, service: leadType.value, message: $('#leadMessage').value.trim(),
      website: $('#hpw').value, consent: PRIVACY_URL ? $('#agree').checked : false, page: location.href, ts: OPENED_AT
    })
  })
    .then((r) => r.json())
    .then((res) => {
      if (!res.ok && res.field) {
        const isName = res.field === 'name';
        $(isName ? '#errName' : '#errContact').textContent = res.error;
        $(isName ? '#leadName' : '#leadContact').focus();
        return;
      }
      if (!res.ok) throw new Error(res.error || '');
      const ok = document.createElement('div');
      ok.className = 'form-ok';
      ok.setAttribute('role', 'status');
      ok.tabIndex = -1;
      ok.innerHTML = '<strong></strong><p></p>';
      ok.querySelector('strong').textContent = 'Заявка принята, ' + name + '!';
      ok.querySelector('p').textContent = BRAND_NAME + ' напишет вам в ближайшее время.';
      form.replaceWith(ok);
      ok.focus();
      if (window.ym && METRIKA_ID) ym(+METRIKA_ID, 'reachGoal', 'lead');
    })
    .catch((err) => {
      status.textContent = (err && err.message && err.message.length > 3 ? err.message : 'Не получилось отправить заявку.') + ' Можно написать нам в Telegram: @acplus_team_bot.';
    })
    .finally(() => { btn.disabled = false; btn.textContent = label; });
});

// ===== Cookie и Яндекс Метрика =====
(function () {
  const KEY = 'acp-cookie';
  const bar = $('#cookieBar');
  const get = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const set = (v) => { try { localStorage.setItem(KEY, v); } catch (e) {} };
  function metrika() {
    if (!/^\d+$/.test(METRIKA_ID) || window.ym) return;
    (function (m, e, t, r, i, k, a) { m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); }; m[i].l = 1 * new Date();
      k = e.createElement(t), a = e.getElementsByTagName(t)[0], k.async = 1, k.src = r, a.parentNode.insertBefore(k, a); })
    (window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');
    ym(+METRIKA_ID, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: true });
  }
  const choice = get();
  if (choice === 'all') metrika(); else if (!choice) bar.hidden = false;
  $('#cookieYes').onclick = () => { set('all'); bar.hidden = true; metrika(); };
  $('#cookieNo').onclick = () => { const was = get() === 'all'; set('necessary'); bar.hidden = true; if (was && window.ym) location.reload(); };
  $('#cookieOpen').onclick = () => { bar.hidden = false; $('#cookieYes').focus(); };
})();
