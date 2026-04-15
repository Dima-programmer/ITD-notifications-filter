// ==UserScript==
// @name         ИТД Уведомления - Расширенный Фильтр
// @namespace    http://tampermonkey.net/
// @version      2.0
// @description  Красивый и универсальный фильтр для уведомлений ИТД с поиском по всем полям
// @author       You
// @match        https://xn--d1ah4a.com/notifications*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=xn--d1ah4a.com
// @grant        GM_addStyle
// @run-at       document-idle
// ==/UserScript==

(function() {
    'use strict';

    // Проверка на ES6 поддержку и полифилы
    if (!Array.prototype.forEach) {
        Array.prototype.forEach = function(callback, thisArg) {
            for (var i = 0; i < this.length; i++) {
                callback.call(thisArg, this[i], i, this);
            }
        };
    }

    // Добавляем стили
    GM_addStyle(`
        .itd-filter-container {
            background: var(--bg-secondary, #f5f5f7);
            border-radius: 12px;
            padding: 16px;
            margin-bottom: 20px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.08);
            backdrop-filter: blur(10px);
            border: 1px solid var(--border-color, rgba(0,0,0,0.1));
        }

        .itd-filter-row {
            display: flex;
            flex-wrap: wrap;
            gap: 12px;
            align-items: center;
            margin-bottom: 12px;
        }

        .itd-filter-row:last-child {
            margin-bottom: 0;
        }

        .itd-search-wrapper {
            flex: 1;
            min-width: 280px;
            position: relative;
        }

        .itd-search-input {
            width: 100%;
            padding: 10px 16px 10px 40px;
            border: 2px solid var(--border-color, rgba(0,0,0,0.1));
            border-radius: 10px;
            font-size: 14px;
            background: var(--bg-primary, #fff);
            color: var(--text-primary, #000);
            transition: all 0.3s ease;
            box-sizing: border-box;
        }

        .itd-search-input:focus {
            outline: none;
            border-color: var(--accent-color, #007bff);
            box-shadow: 0 0 0 3px rgba(0,123,255,0.15);
        }

        .itd-search-icon {
            position: absolute;
            left: 12px;
            top: 50%;
            transform: translateY(-50%);
            color: var(--text-secondary, #666);
            pointer-events: none;
        }

        .itd-filter-group {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            align-items: center;
        }

        .itd-filter-btn {
            padding: 8px 14px;
            border: 2px solid var(--border-color, rgba(0,0,0,0.1));
            border-radius: 8px;
            background: var(--bg-primary, #fff);
            color: var(--text-primary, #000);
            font-size: 13px;
            font-weight: 500;
            cursor: pointer;
            transition: all 0.2s ease;
            user-select: none;
            display: flex;
            align-items: center;
            gap: 6px;
        }

        .itd-filter-btn:hover {
            background: var(--bg-hover, #f0f0f0);
            transform: translateY(-1px);
        }

        .itd-filter-btn.active {
            background: var(--accent-color, #007bff);
            color: #fff;
            border-color: var(--accent-color, #007bff);
            box-shadow: 0 4px 12px rgba(0,123,255,0.3);
        }

        .itd-verified-toggle {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 8px 14px;
            background: var(--bg-primary, #fff);
            border: 2px solid var(--border-color, rgba(0,0,0,0.1));
            border-radius: 8px;
            cursor: pointer;
            transition: all 0.2s ease;
            user-select: none;
        }

        .itd-verified-toggle:hover {
            background: var(--bg-hover, #f0f0f0);
        }

        .itd-verified-toggle.active {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: #fff;
            border-color: transparent;
            box-shadow: 0 4px 12px rgba(102,126,234,0.3);
        }

        .itd-checkbox {
            width: 18px;
            height: 18px;
            accent-color: var(--accent-color, #007bff);
        }

        .itd-reset-btn {
            padding: 8px 16px;
            background: linear-gradient(135deg, #ff6b6b 0%, #ee5a5a 100%);
            color: #fff;
            border: none;
            border-radius: 8px;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s ease;
            box-shadow: 0 2px 8px rgba(255,107,107,0.3);
        }

        .itd-reset-btn:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(255,107,107,0.4);
        }

        .itd-stats {
            font-size: 12px;
            color: var(--text-secondary, #666);
            padding: 8px 0;
            text-align: right;
        }

        .itd-hidden {
            display: none !important;
        }

        /* Анимация появления */
        @keyframes itd-fade-in {
            from { opacity: 0; transform: translateY(-10px); }
            to { opacity: 1; transform: translateY(0); }
        }

        .itd-filter-container {
            animation: itd-fade-in 0.3s ease-out;
        }

        /* Темная тема поддержка */
        [data-theme="dark"] .itd-filter-container {
            background: rgba(30, 30, 30, 0.8);
            border-color: rgba(255,255,255,0.1);
        }

        [data-theme="dark"] .itd-filter-btn,
        [data-theme="dark"] .itd-verified-toggle,
        [data-theme="dark"] .itd-search-input {
            background: rgba(40, 40, 40, 0.8);
            color: #fff;
            border-color: rgba(255,255,255,0.1);
        }

        [data-theme="dark"] .itd-filter-btn:hover,
        [data-theme="dark"] .itd-verified-toggle:hover {
            background: rgba(50, 50, 50, 0.9);
        }
    `);

    // Конфигурация фильтров
    const FILTER_TYPES = {
        likes: { label: '❤️ Лайки', text: 'оценил' },
        comments: { label: '💬 Комменты', text: 'ответил' },
        mentions: { label: '🔔 Упоминания', text: '@' },
        reposts: { label: '🔄 Репосты', text: 'репост' },
        subscriptions: { label: '👥 Подписки', text: 'подписался' }
    };

    // Состояние приложения
    let state = {
        activeFilters: [],
        verifiedOnly: false,
        searchQuery: ''
    };

    // Создание UI фильтра
    function createFilterUI() {
        const container = document.createElement('div');
        container.className = 'itd-filter-container';
        
        const row1 = document.createElement('div');
        row1.className = 'itd-filter-row';
        
        const searchWrapper = document.createElement('div');
        searchWrapper.className = 'itd-search-wrapper';
        
        const searchIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        searchIcon.setAttribute('class', 'itd-search-icon');
        searchIcon.setAttribute('width', '18');
        searchIcon.setAttribute('height', '18');
        searchIcon.setAttribute('viewBox', '0 0 24 24');
        searchIcon.setAttribute('fill', 'none');
        searchIcon.setAttribute('stroke', 'currentColor');
        searchIcon.setAttribute('stroke-width', '2');
        searchIcon.innerHTML = '<circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.35-4.35"></path>';
        
        const searchInput = document.createElement('input');
        searchInput.type = 'text';
        searchInput.className = 'itd-search-input';
        searchInput.placeholder = '🔍 Поиск по всему: имя, username, текст...';
        
        searchWrapper.appendChild(searchIcon);
        searchWrapper.appendChild(searchInput);
        
        const resetBtn = document.createElement('button');
        resetBtn.className = 'itd-reset-btn';
        resetBtn.title = 'Сбросить все фильтры';
        resetBtn.textContent = '🔄 Сброс';
        
        row1.appendChild(searchWrapper);
        row1.appendChild(resetBtn);
        
        const row2 = document.createElement('div');
        row2.className = 'itd-filter-row';
        
        const typeFiltersContainer = document.createElement('div');
        typeFiltersContainer.id = 'itd-type-filters';
        typeFiltersContainer.className = 'itd-filter-group';
        
        Object.entries(FILTER_TYPES).forEach(function(entry) {
            const key = entry[0];
            const config = entry[1];
            const btn = document.createElement('button');
            btn.className = 'itd-filter-btn';
            btn.dataset.filter = key;
            btn.textContent = config.label;
            typeFiltersContainer.appendChild(btn);
        });
        
        const verifiedToggle = document.createElement('div');
        verifiedToggle.id = 'itd-verified-toggle';
        verifiedToggle.className = 'itd-verified-toggle';
        
        const verifiedCheckbox = document.createElement('input');
        verifiedCheckbox.type = 'checkbox';
        verifiedCheckbox.className = 'itd-checkbox';
        verifiedCheckbox.id = 'itd-verified-checkbox';
        
        const verifiedLabel = document.createElement('label');
        verifiedLabel.htmlFor = 'itd-verified-checkbox';
        verifiedLabel.style.cursor = 'pointer';
        verifiedLabel.style.margin = '0';
        verifiedLabel.textContent = '✅ Только вериф';
        
        verifiedToggle.appendChild(verifiedCheckbox);
        verifiedToggle.appendChild(verifiedLabel);
        
        row2.appendChild(typeFiltersContainer);
        row2.appendChild(verifiedToggle);
        
        const statsEl = document.createElement('div');
        statsEl.id = 'itd-stats';
        statsEl.className = 'itd-stats';
        
        container.appendChild(row1);
        container.appendChild(row2);
        container.appendChild(statsEl);
        
        return container;
    }

    // Вставка фильтра на страницу
    function injectFilter() {
        const header = document.querySelector('.pjFerM1n');
        if (!header) {
            setTimeout(injectFilter, 500);
            return;
        }

        const existingFilter = document.querySelector('.itd-filter-container');
        if (existingFilter) return;

        const filterUI = createFilterUI();
        header.after(filterUI);

        // Навешиваем обработчики событий
        setupEventListeners(filterUI);
    }

    // Обработчики событий
    function setupEventListeners(container) {
        // Поиск
        const searchInput = container.querySelector('.itd-search-input');
        if (searchInput) {
            searchInput.addEventListener('input', function(e) {
                state.searchQuery = e.target.value.trim().toLowerCase();
                applyFilters();
            });
        }

        // Кнопки типов фильтров
        const typeButtons = container.querySelectorAll('.itd-filter-btn');
        typeButtons.forEach(function(btn) {
            btn.addEventListener('click', function() {
                const filterType = btn.dataset.filter;
                const index = state.activeFilters.indexOf(filterType);

                if (index === -1) {
                    state.activeFilters.push(filterType);
                    btn.classList.add('active');
                } else {
                    state.activeFilters.splice(index, 1);
                    btn.classList.remove('active');
                }

                applyFilters();
            });
        });

        // Верифицированные
        const verifiedToggle = container.querySelector('#itd-verified-toggle');
        const verifiedCheckbox = container.querySelector('#itd-verified-checkbox');

        if (verifiedToggle && verifiedCheckbox) {
            verifiedToggle.addEventListener('click', function() {
                verifiedCheckbox.checked = !verifiedCheckbox.checked;
                state.verifiedOnly = verifiedCheckbox.checked;
                if (state.verifiedOnly) {
                    verifiedToggle.classList.add('active');
                } else {
                    verifiedToggle.classList.remove('active');
                }
                applyFilters();
            });
        }

        // Сброс
        const resetBtn = container.querySelector('.itd-reset-btn');
        if (resetBtn) {
            resetBtn.addEventListener('click', function() {
                state = {
                    activeFilters: [],
                    verifiedOnly: false,
                    searchQuery: ''
                };

                if (searchInput) searchInput.value = '';
                if (verifiedCheckbox) verifiedCheckbox.checked = false;
                if (verifiedToggle) verifiedToggle.classList.remove('active');
                typeButtons.forEach(function(btn) {
                    btn.classList.remove('active');
                });

                applyFilters();
            });
        }
    }

    // Проверка верификации пользователя
    function isVerified(notificationElement) {
        const verifiedIcon = notificationElement.querySelector('.nkg1aG1Y svg path[fill="currentColor"][stroke="currentColor"]');
        return !!verifiedIcon;
    }

    // Получение текста уведомления
    function getNotificationText(notificationElement) {
        const nameEl = notificationElement.querySelector('.lE9vN8i6');
        const actionEl = notificationElement.querySelector('.MTN9pCcR');
        const contentEl = notificationElement.querySelector('.VXdy3b5K');

        const name = nameEl ? nameEl.textContent.toLowerCase() : '';
        const action = actionEl ? actionEl.textContent.toLowerCase() : '';
        const content = contentEl ? contentEl.textContent.toLowerCase() : '';

        return `${name} ${action} ${content}`;
    }

    // Определение типа уведомления
    function getNotificationType(notificationElement) {
        const actionEl = notificationElement.querySelector('.MTN9pCcR');
        if (!actionEl) return null;

        const actionText = actionEl.textContent.toLowerCase();

        if (actionText.includes('оценил')) return 'likes';
        if (actionText.includes('ответил')) return 'comments';
        if (actionText.includes('подписался')) return 'subscriptions';
        if (actionText.includes('репост')) return 'reposts';

        return null;
    }

    // Применение фильтров
    function applyFilters() {
        const notifications = document.querySelectorAll('.PUa4FZiJ');
        let visibleCount = 0;

        notifications.forEach(notification => {
            let shouldShow = true;

            // Фильтр по типу
            if (state.activeFilters.length > 0) {
                const notificationType = getNotificationType(notification);
                if (!notificationType || !state.activeFilters.includes(notificationType)) {
                    shouldShow = false;
                }
            }

            // Фильтр по верификации
            if (shouldShow && state.verifiedOnly) {
                if (!isVerified(notification)) {
                    shouldShow = false;
                }
            }

            // Поиск по тексту
            if (shouldShow && state.searchQuery) {
                const searchText = getNotificationText(notification);
                if (!searchText.includes(state.searchQuery)) {
                    shouldShow = false;
                }
            }

            // Применяем видимость
            if (shouldShow) {
                notification.classList.remove('itd-hidden');
                visibleCount++;
            } else {
                notification.classList.add('itd-hidden');
            }
        });

        // Обновляем статистику
        updateStats(visibleCount, notifications.length);
    }

    // Обновление статистики
    function updateStats(visible, total) {
        const statsEl = document.querySelector('#itd-stats');
        if (statsEl) {
            statsEl.textContent = `Показано: ${visible} из ${total}`;
        }
    }

    // Наблюдатель за динамическими изменениями
    function setupObserver() {
        const observer = new MutationObserver(function(mutations) {
            let shouldApplyFilters = false;

            mutations.forEach(function(mutation) {
                if (mutation.addedNodes.length > 0) {
                    mutation.addedNodes.forEach(function(node) {
                        if (node.nodeType === 1 && node.classList && node.classList.contains('PUa4FZiJ')) {
                            shouldApplyFilters = true;
                        }
                    });
                }
            });

            if (shouldApplyFilters) {
                applyFilters();
            }
        });

        const targetNode = document.querySelector('.FVzwkwHP');
        if (targetNode) {
            observer.observe(targetNode, {
                childList: true,
                subtree: true
            });
        }
    }

    // Инициализация
    function init() {
        injectFilter();
        setupObserver();

        // Первичное применение фильтров (на случай если уведомления уже загружены)
        setTimeout(applyFilters, 1000);
    }

    // Запуск после загрузки страницы
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
