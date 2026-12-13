/* alihh1337 — интерактив лендинга */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.body.classList.add('page--js');

  /* ===== Избранное ===== */
  const FAV_KEY = 'alihh1337-favs';
  const loadFavs = () => {
    try {
      return new Set(JSON.parse(localStorage.getItem(FAV_KEY)) || []);
    } catch (e) {
      return new Set();
    }
  };
  const saveFavs = (set) => {
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify([...set]));
    } catch (e) {
      /* приватный режим — пропускаем */
    }
  };

  const favs = loadFavs();
  const favCount = $('#fav-count');

  const setFavState = (button, active) => {
    if (!button) return;
    button.setAttribute('aria-pressed', String(active));
    const activeClass = button.classList.contains('modal__fav')
      ? 'modal__fav--active'
      : 'product-card__fav--active';
    button.classList.toggle(activeClass, active);
  };

  const updateFavCount = () => {
    if (favCount) favCount.textContent = String(favs.size);
  };

  let currentCard = null;
  const modal = $('#product-modal');

  const syncModalFav = () => {
    const btn = $('.modal__fav', modal);
    if (!btn || !currentCard) return;
    setFavState(btn, favs.has(currentCard.dataset.title));
  };

  const toggleCardFav = (card) => {
    const title = card.dataset.title;
    if (!title) return;
    if (favs.has(title)) {
      favs.delete(title);
    } else {
      favs.add(title);
    }
    setFavState($('.product-card__fav', card), favs.has(title));
    saveFavs(favs);
    updateFavCount();
    if (currentCard === card) syncModalFav();
  };

  const cards = $$('.product-card');
  cards.forEach((card) => {
    const btn = $('.product-card__fav', card);
    if (btn) {
      setFavState(btn, favs.has(card.dataset.title));
      btn.addEventListener('click', () => toggleCardFav(card));
    }
  });
  updateFavCount();

  /* ===== Мобильное меню ===== */
  const nav = $('.nav');
  const navToggle = $('.nav__toggle');
  if (nav && navToggle) {
    navToggle.addEventListener('click', () => {
      const open = nav.classList.toggle('nav--open');
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    });
    $$('.nav__link', nav).forEach((link) => {
      link.addEventListener('click', () => {
        nav.classList.remove('nav--open');
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.setAttribute('aria-label', 'Открыть меню');
      });
    });
  }

  /* ===== Фильтр и поиск ===== */
  const categoryButtons = $$('.categories__item');
  const searchInput = $('#catalog-search');
  const countEl = $('#catalog-count');
  const emptyEl = $('#catalog-empty');
  let activeFilter = 'all';

  const plural = (n) => {
    const m10 = n % 10;
    const m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return 'лот';
    if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return 'лота';
    return 'лотов';
  };

  const applyFilters = () => {
    const query = (searchInput?.value || '').trim().toLowerCase();
    let visible = 0;
    cards.forEach((card) => {
      const byCategory = activeFilter === 'all' || card.dataset.category === activeFilter;
      const haystack = [card.dataset.title, card.dataset.city, card.dataset.seller]
        .join(' ')
        .toLowerCase();
      const byQuery = !query || haystack.includes(query);
      const show = byCategory && byQuery;
      card.classList.toggle('product-card--hidden', !show);
      if (show) visible += 1;
    });
    if (countEl) countEl.textContent = `${visible} ${plural(visible)}`;
    if (emptyEl) emptyEl.classList.toggle('catalog__empty--hidden', visible !== 0);
  };

  categoryButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      categoryButtons.forEach((other) => {
        const active = other === btn;
        other.classList.toggle('categories__item--active', active);
        other.setAttribute('aria-pressed', String(active));
      });
      activeFilter = btn.dataset.filter || 'all';
      applyFilters();
    });
  });
  searchInput?.addEventListener('input', applyFilters);
  applyFilters();

  /* ===== Модальное окно товара ===== */
  const categoryNames = {
    clothes: 'Одежда',
    shoes: 'Обувь',
    accessories: 'Аксессуары',
    tech: 'Техника',
    merch: 'Мерч',
  };

  cards.forEach((card) => {
    const openBtn = $('.product-card__open', card);
    if (!openBtn) return;
    openBtn.addEventListener('click', () => {
      currentCard = card;
      const price = Number(card.dataset.price || 0).toLocaleString('ru-RU');
      const titleEl = $('#modal-title');
      const priceEl = $('#modal-price');
      const metaEl = $('#modal-meta');
      const categoryEl = $('#modal-category');
      if (titleEl) titleEl.textContent = $('.product-card__title', card)?.textContent || card.dataset.title || '';
      if (priceEl) priceEl.textContent = `${price} ₽`;
      if (metaEl) metaEl.textContent = `${card.dataset.city || ''} · ${card.dataset.seller || ''}`;
      if (categoryEl) categoryEl.textContent = categoryNames[card.dataset.category] || 'Лот';
      syncModalFav();
      if (modal) {
        if (typeof modal.showModal === 'function') {
          modal.showModal();
        } else {
          modal.setAttribute('open', '');
        }
      }
    });
  });

  if (modal) {
    modal.addEventListener('click', (event) => {
      if (event.target === modal) modal.close();
    });
    $$('[data-close]', modal).forEach((btn) => {
      btn.addEventListener('click', () => modal.close());
    });
    const modalFav = $('.modal__fav', modal);
    if (modalFav) {
      modalFav.addEventListener('click', () => {
        if (currentCard) toggleCardFav(currentCard);
      });
    }
  }

  /* ===== Счётчики статистики ===== */
  const counters = $$('.stats__value');
  const animateCounter = (el) => {
    const target = Number(el.dataset.target || 0);
    const duration = 1400;
    const startedAt = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - startedAt) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(target * eased).toLocaleString('ru-RU');
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  if ('IntersectionObserver' in window && !reducedMotion) {
    const counterObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.4 });
    counters.forEach((counter) => counterObserver.observe(counter));
  }

  /* ===== Появление секций ===== */
  if ('IntersectionObserver' in window && !reducedMotion) {
    const targets = $$('.categories__inner, .catalog__head, .catalog__toolbar, .stats__inner, .cta__inner, .footer__inner');
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('reveal--visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    targets.forEach((target, index) => {
      target.classList.add('reveal');
      target.style.transitionDelay = `${Math.min(index * 40, 240)}ms`;
      revealObserver.observe(target);
    });
  }

  /* ===== Текущий год ===== */
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ===== Формы-заглушки ===== */
  $('#sell-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const note = $('#sell-note');
    if (note) note.textContent = 'Лот принят! Модератор свяжется с тобой в течение часа.';
    event.target.reset();
  });

  $('#subscribe-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const note = $('#subscribe-note');
    if (note) note.textContent = 'Готово. Дропы и закрытые лоты будут приходить на почту.';
    event.target.reset();
  });
})();
