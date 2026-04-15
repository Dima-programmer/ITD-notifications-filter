// ==UserScript==
// @name         Фильтр уведомлений ИТД
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  Скрипт для фильтрации уведомлений по типам, верификации, тексту и пользователям
// @author       You
// @match        https://xn--d1ah4a.com/notifications*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    // Ждем загрузки страницы
    function waitForElement(selector, callback) {
        const element = document.querySelector(selector);
        if (element) {
            callback(element);
        } else {
            setTimeout(() => waitForElement(selector, callback), 100);
        }
    }

    // Создаем панель фильтров
    function createFilterPanel() {
        const filterPanel = document.createElement('div');
        filterPanel.id = 'notification-filter-panel';
        filterPanel.style.cssText = `
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
            padding: 15px;
            margin-bottom: 15px;
            background: var(--bg-secondary, #f5f5f5);
            border-radius: 8px;
            align-items: center;
        `;

        // Группа фильтров по типу
        const typeGroup = document.createElement('div');
        typeGroup.style.cssText = 'display: flex; gap: 8px; flex-wrap: wrap; align-items: center;';
        typeGroup.innerHTML = `
            <label style="font-weight: 600;">Тип:</label>
            <label style="display: flex; align-items: center; gap: 4px; cursor: pointer;">
                <input type="checkbox" class="filter-type" value="likes" checked> Лайки
            </label>
            <label style="display: flex; align-items: center; gap: 4px; cursor: pointer;">
                <input type="checkbox" class="filter-type" value="comments" checked> Комменты
            </label>
            <label style="display: flex; align-items: center; gap: 4px; cursor: pointer;">
                <input type="checkbox" class="filter-type" value="mentions" checked> Упоминания
            </label>
            <label style="display: flex; align-items: center; gap: 4px; cursor: pointer;">
                <input type="checkbox" class="filter-type" value="reposts" checked> Репосты
            </label>
            <label style="display: flex; align-items: center; gap: 4px; cursor: pointer;">
                <input type="checkbox" class="filter-type" value="subscriptions" checked> Подписки
            </label>
        `;
        filterPanel.appendChild(typeGroup);

        // Чекбокс верификации
        const verifiedGroup = document.createElement('div');
        verifiedGroup.style.cssText = 'display: flex; align-items: center; gap: 8px;';
        verifiedGroup.innerHTML = `
            <label style="display: flex; align-items: center; gap: 4px; cursor: pointer; font-weight: 600;">
                <input type="checkbox" id="filter-verified"> Только вериф
            </label>
        `;
        filterPanel.appendChild(verifiedGroup);

        // Поиск по тексту
        const searchGroup = document.createElement('div');
        searchGroup.style.cssText = 'display: flex; align-items: center; gap: 8px;';
        searchGroup.innerHTML = `
            <label style="font-weight: 600;">Текст:</label>
            <input type="text" id="filter-text" placeholder="Поиск по тексту..." 
                   style="padding: 6px 10px; border: 1px solid #ccc; border-radius: 4px; min-width: 200px;">
        `;
        filterPanel.appendChild(searchGroup);

        // Поиск по пользователю
        const userGroup = document.createElement('div');
        userGroup.style.cssText = 'display: flex; align-items: center; gap: 8px;';
        userGroup.innerHTML = `
            <label style="font-weight: 600;">Пользователь:</label>
            <input type="text" id="filter-user" placeholder="@username или имя..." 
                   style="padding: 6px 10px; border: 1px solid #ccc; border-radius: 4px; min-width: 200px;">
        `;
        filterPanel.appendChild(userGroup);

        // Кнопка сброса
        const resetButton = document.createElement('button');
        resetButton.textContent = 'Сбросить';
        resetButton.style.cssText = `
            padding: 6px 12px;
            background: #e0e0e0;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-weight: 500;
        `;
        resetButton.onmouseover = () => resetButton.style.background = '#d0d0d0';
        resetButton.onmouseout = () => resetButton.style.background = '#e0e0e0';
        resetButton.onclick = () => {
            document.querySelectorAll('.filter-type').forEach(cb => cb.checked = true);
            document.getElementById('filter-verified').checked = false;
            document.getElementById('filter-text').value = '';
            document.getElementById('filter-user').value = '';
            applyFilters();
        };
        filterPanel.appendChild(resetButton);

        return filterPanel;
    }

    // Определение типа уведомления
    function getNotificationType(notificationEl) {
        const actionText = notificationEl.querySelector('.MTN9pCcR');
        if (!actionText) return 'unknown';

        const text = actionText.textContent.toLowerCase();

        if (text.includes('оценил') || text.includes('лайк')) return 'likes';
        if (text.includes('комментарий') || text.includes('ответил')) return 'comments';
        if (text.includes('упомянул') || text.includes('упоминание')) return 'mentions';
        if (text.includes('репост') || text.includes('поделился')) return 'reposts';
        if (text.includes('подписался') || text.includes('подписка')) return 'subscriptions';

        return 'unknown';
    }

    // Проверка верификации
    function isVerified(notificationEl) {
        // Ищем SVG галочки верификации
        const verifiedIcon = notificationEl.querySelector('.nkg1aG1Y svg path[fill="currentColor"]');
        if (!verifiedIcon) return false;

        // Проверяем наличие галочки (у верифицированных есть дополнительный SVG)
        const parent = verifiedIcon.closest('.nkg1aG1Y');
        // Если есть класс J18V9XAT - это верифицированный пользователь
        return parent && parent.classList.contains('J18V9XAT');
    }

    // Получение текста уведомления
    function getNotificationText(notificationEl) {
        const textEl = notificationEl.querySelector('.VXdy3b5K');
        return textEl ? textEl.textContent.toLowerCase() : '';
    }

    // Получение имени пользователя
    function getNotificationUser(notificationEl) {
        const userEl = notificationEl.querySelector('.lE9vN8i6');
        return userEl ? userEl.textContent.toLowerCase() : '';
    }

    // Применение фильтров
    function applyFilters() {
        const notifications = document.querySelectorAll('.PUa4FZiJ');
        
        const activeTypes = Array.from(document.querySelectorAll('.filter-type:checked'))
            .map(cb => cb.value);
        const onlyVerified = document.getElementById('filter-verified').checked;
        const searchText = document.getElementById('filter-text').value.toLowerCase().trim();
        const searchUser = document.getElementById('filter-user').value.toLowerCase().trim();

        notifications.forEach(notification => {
            let show = true;

            // Фильтр по типу
            const type = getNotificationType(notification);
            if (activeTypes.length > 0 && !activeTypes.includes(type) && type !== 'unknown') {
                show = false;
            }

            // Фильтр по верификации
            if (show && onlyVerified && !isVerified(notification)) {
                show = false;
            }

            // Фильтр по тексту
            if (show && searchText) {
                const text = getNotificationText(notification);
                if (!text.includes(searchText)) {
                    show = false;
                }
            }

            // Фильтр по пользователю
            if (show && searchUser) {
                const user = getNotificationUser(notification);
                if (!user.includes(searchUser)) {
                    show = false;
                }
            }

            notification.style.display = show ? '' : 'none';
        });
    }

    // Инициализация
    function init() {
        waitForElement('.FVzwkwHP', (container) => {
            // Проверяем, не создана ли уже панель
            if (document.getElementById('notification-filter-panel')) {
                return;
            }

            const filterPanel = createFilterPanel();
            container.insertBefore(filterPanel, container.firstChild);

            // Добавляем обработчики событий
            document.querySelectorAll('.filter-type').forEach(cb => {
                cb.addEventListener('change', applyFilters);
            });
            document.getElementById('filter-verified').addEventListener('change', applyFilters);
            document.getElementById('filter-text').addEventListener('input', applyFilters);
            document.getElementById('filter-user').addEventListener('input', applyFilters);

            // Применяем фильтры при загрузке
            applyFilters();
        });
    }

    // Запуск после загрузки DOM
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // Наблюдение за динамическими изменениями (если уведомления подгружаются)
    const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            if (mutation.addedNodes.length > 0) {
                applyFilters();
            }
        });
    });

    // Начинаем наблюдение после инициализации
    setTimeout(() => {
        const notificationsContainer = document.querySelector('.FVzwkwHP');
        if (notificationsContainer) {
            observer.observe(notificationsContainer, { childList: true, subtree: true });
        }
    }, 1000);

})();
