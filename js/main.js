// ================================
// iService35.ru - Main JavaScript
// ================================

// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', function() {
    // Only fixed labels and catalog values may enter goal parameters.
    const trackGoal = (name, params = {}) => {
        if (typeof window.ym !== 'function') return;
        try {
            window.ym(48677588, 'reachGoal', name, {
                page: window.location.pathname === '/index.html' ? '/' : window.location.pathname,
                ...params
            });
        } catch {
            // A blocked counter must not interrupt the visitor.
        }
    };

    // A real link keeps the phone's user gesture intact. Keep HTTPS as a
    // fallback for browsers without a registered Telegram client.
    const telegramButton = document.querySelector('.floating-btn-telegram');
    if (telegramButton) {
        const webUrl = new URL(telegramButton.href);
        const username = webUrl.pathname.slice(1);
        const mobile = window.matchMedia('(pointer: coarse), (max-width: 968px)');
        const help = document.createElement('aside');
        help.className = 'telegram-help';
        help.hidden = true;
        help.setAttribute('aria-label', 'Помощь с Telegram');
        help.innerHTML = `
            <button type="button" aria-label="Закрыть подсказку">×</button>
            <strong>Telegram не открылся?</strong>
            <p>Найдите <b></b> в приложении или <a>откройте ссылку t.me</a>.</p>`;
        help.querySelector('b').textContent = '@' + username;
        help.querySelector('a').href = webUrl.href;
        document.body.appendChild(help);

        let timer;
        const dismiss = () => {
            window.clearTimeout(timer);
            help.hidden = true;
        };
        const syncTelegram = () => {
            dismiss();
            if (mobile.matches) {
                telegramButton.href = 'tg://resolve?domain=' + encodeURIComponent(username);
                telegramButton.removeAttribute('target');
            } else {
                telegramButton.href = webUrl.href;
                telegramButton.target = '_blank';
            }
        };
        syncTelegram();
        mobile.addEventListener?.('change', syncTelegram);
        telegramButton.addEventListener('click', () => {
            if (!mobile.matches) return;
            dismiss();
            timer = window.setTimeout(() => {
                if (!document.hidden) help.hidden = false;
            }, 1300);
        });
        document.addEventListener('click', event => {
            if (!telegramButton.contains(event.target)) dismiss();
        });
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape') dismiss();
        });
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) dismiss();
        });
        window.addEventListener('pagehide', dismiss);
    }

    let priceContext = {};
    document.addEventListener('click', event => {
        const link = event.target.closest('a[href]');
        if (!link) return;
        const href = link.getAttribute('href');
        if (link.closest('.telegram-help')) {
            trackGoal('telegram_web_click');
            return;
        }
        if (link.matches('.service-offer-link, .landing-related a')) {
            trackGoal('service_click', {
                service: link.pathname.split('/').pop().replace(/\.html$/, ''),
                placement: link.closest('.landing-related') ? 'related' : 'catalog'
            });
            return;
        }

        const placement = link.closest('#price-check-result') ? 'price_result'
            : link.closest('#device-options') ? 'suggestions'
            : link.closest('#hero-price-check') ? 'price_form'
            : link.closest('.floating-buttons') ? 'bottom_bar'
            : link.closest('.locations-bar') ? 'locations'
            : link.closest('#find-us') ? 'addresses'
            : link.closest('#reviews') ? 'reviews'
            : link.closest('#services-overview') ? 'catalog'
            : link.closest('.navbar') ? 'navigation'
            : link.closest('footer') ? 'footer'
            : link.closest('#hero') ? 'hero' : 'content';
        const branch = link.closest('[data-branch]')?.dataset.branch
            || (href.includes('/1248273323') || href === 'tel:+78172504888' ? 'predtechenskaya'
                : href.includes('/29046570376') || href === 'tel:+78172504808' ? 'marmelad' : 'general');

        if (href.startsWith('https://yandex.ru/maps/')) {
            trackGoal(link.pathname.includes('/reviews') ? 'reviews_click' : 'map_click', { branch, placement });
            return;
        }

        const channel = href.startsWith('tel:') ? 'phone'
            : href.startsWith('https://vk.me/') ? 'vk'
            : link === telegramButton || href.startsWith('https://t.me/') ? 'telegram' : '';
        if (channel) {
            const context = ['price_result', 'bottom_bar'].includes(placement) ? priceContext : {};
            const params = { channel, branch, placement, ...context };
            if (link.dataset.service) params.service = link.dataset.service;
            trackGoal('contact_click', params);
        }
    });

    if ('IntersectionObserver' in window) {
        const sectionNames = {
            hero: 'hero', 'services-overview': 'services', 'why-choose': 'about',
            'find-us': 'addresses', reviews: 'reviews', footer: 'contacts',
            prices: 'prices', symptoms: 'symptoms', process: 'process', faq: 'faq'
        };
        const sectionObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.intersectionRatio < 0.5) return;
                const section = entry.target.closest('section[id], footer[id], aside[id]');
                const name = section && sectionNames[section.id];
                if (name) trackGoal(`section_${name}`);
                sectionObserver.unobserve(entry.target);
            });
        }, { threshold: 0.5 });
        document.querySelectorAll('section[id], footer[id], aside[id]').forEach((section) => {
            const heading = section.querySelector('h1, h2, h3');
            if (heading) sectionObserver.observe(heading);
        });
    }

    // ========== Hero Price Check Placement ==========
    const heroPriceCheck = document.getElementById('hero-price-check');
    const priceCheckResult = document.getElementById('price-check-result');
    const heroPriceDesktopSlot = document.getElementById('hero-price-check-desktop-slot');
    const heroPriceMobileSlot = document.getElementById('hero-price-check-mobile-slot');

    if (heroPriceCheck && heroPriceDesktopSlot && heroPriceMobileSlot) {
        const desktopResults = priceCheckResult.parentElement;
        const syncHeroPricePlacement = () => {
            const isMobile = window.matchMedia('(max-width: 968px)').matches;
            const targetSlot = isMobile ? heroPriceMobileSlot : heroPriceDesktopSlot;

            if (heroPriceCheck.parentElement !== targetSlot) {
                targetSlot.appendChild(heroPriceCheck);
            }
            const resultSlot = isMobile ? heroPriceMobileSlot : desktopResults;
            if (priceCheckResult.parentElement !== resultSlot) {
                resultSlot.appendChild(priceCheckResult);
            }
        };

        syncHeroPricePlacement();
        window.addEventListener('resize', syncHeroPricePlacement);
    }

    // ========== Hero Device Select ==========
    const deviceSelectRoot = document.getElementById('device-select');

    if (deviceSelectRoot) {
        const deviceInput = document.getElementById('device-search');
        const deviceOptionsList = document.getElementById('device-options');
        const deviceToggle = document.getElementById('device-select-toggle');
        const deviceControl = deviceSelectRoot.querySelector('.device-select-control');
        const priceCheckButton = document.getElementById('price-check-btn');
        let devices = [];
        let filteredDevices = [];
        let priceEntries = [];
        let searchStarted = false;
        let pricesLoaded = false;
        let priceSource = 'none';
        let selectedDevice;
        if (priceCheckButton) priceCheckButton.disabled = true;
        deviceInput.setAttribute('aria-busy', 'true');
        const allowedCategories = (deviceSelectRoot.dataset.categories || '').split('|').filter(Boolean);
        const allowedServices = (deviceSelectRoot.dataset.services || '').split('|').filter(Boolean);
        const filterPagePrices = (entries) => entries.filter((entry) =>
            !allowedCategories.length || allowedCategories.includes(entry.category)
        );

        const parseCsv = (text) => {
            const rows = [];
            let current = '';
            let row = [];
            let inQuotes = false;

            for (let i = 0; i < text.length; i += 1) {
                const char = text[i];
                const nextChar = text[i + 1];

                if (char === '"') {
                    if (inQuotes && nextChar === '"') {
                        current += '"';
                        i += 1;
                    } else {
                        inQuotes = !inQuotes;
                    }
                    continue;
                }

                if (char === ',' && !inQuotes) {
                    row.push(current);
                    current = '';
                    continue;
                }

                if ((char === '\n' || char === '\r') && !inQuotes) {
                    if (char === '\r' && nextChar === '\n') {
                        i += 1;
                    }
                    row.push(current);
                    if (row.some(cell => cell !== '')) {
                        rows.push(row);
                    }
                    row = [];
                    current = '';
                    continue;
                }

                current += char;
            }

            if (current !== '' || row.length) {
                row.push(current);
                if (row.some(cell => cell !== '')) {
                    rows.push(row);
                }
            }

            return rows;
        };

        const normalizePriceEntries = (rows) => {
            if (!Array.isArray(rows) || rows.length < 2) return [];

            const [header, ...dataRows] = rows;
            const headerMap = header.reduce((acc, key, index) => {
                acc[String(key || '').trim().toLowerCase()] = index;
                return acc;
            }, {});
            let lastCategory = '';
            let lastModel = '';

            return dataRows
                .map((row) => {
                    const categoryCell = String(row[headerMap.category] || '').trim();
                    const modelCell = String(row[headerMap.model] || '').trim();
                    const service = String(row[headerMap.service] || '').trim();
                    const price = String(row[headerMap.price] || '').trim();

                    if (categoryCell) {
                        lastCategory = categoryCell;
                        if (!modelCell) {
                            lastModel = '';
                        }
                    }

                    if (modelCell) {
                        lastModel = modelCell;
                    }

                    const category = categoryCell || lastCategory;
                    const model = modelCell || lastModel;

                    if (!category || !model || !service) return null;

                    return {
                        category,
                        model,
                        service,
                        price
                    };
                })
                .filter(Boolean);
        };

        const normalizeRuntimePriceEntries = (entries) => {
            if (!Array.isArray(entries)) return [];

            return entries
                .map((entry) => {
                    if (!entry || typeof entry !== 'object') return null;

                    const category = String(entry.category || '').trim();
                    const model = String(entry.model || '').trim();
                    const service = String(entry.service || '').trim();
                    const price = String(entry.price || '').trim();

                    if (!category || !model || !service) return null;

                    return {
                        category,
                        model,
                        service,
                        price
                    };
                })
                .filter(Boolean);
        };

        const loadRuntimePriceEntries = () => {
            const currentEntries = normalizeRuntimePriceEntries(window.ISERVICE_PRICE_LIST);
            if (currentEntries.length) {
                return Promise.resolve(currentEntries);
            }

            return new Promise((resolve) => {
                const script = document.createElement('script');
                script.src = 'config/price-list.js?v=20261217';
                script.onload = () => resolve(normalizeRuntimePriceEntries(window.ISERVICE_PRICE_LIST));
                script.onerror = () => resolve([]);
                document.head.appendChild(script);
            });
        };

        const escapeHtml = (value) => String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');

        const vkChatUrl = 'https://vk.me/i_service';

        const unavailable = status => {
            let title = 'Такой модели нет в списке';
            let text = 'Проверьте название или напишите нам в ВК. Укажите модель и опишите поломку.';
            if (status === 'load_error') {
                title = 'Не удалось загрузить цены';
                text = 'Обновите страницу или спросите о цене в ВК.';
            }
            return `<p class="price-check-empty-title">${title}</p>
                <p class="price-check-empty-text">${text}</p>
                <a class="price-chat-link" href="${vkChatUrl}" target="_blank" rel="noopener noreferrer">Написать в ВК</a>`;
        };

        const hidePriceResult = () => {
            priceContext = {};
            selectedDevice = undefined;
            priceCheckResult.hidden = true;
            priceCheckResult.replaceChildren();
        };

        const priceRow = ({ service, price }) => {
            const name = escapeHtml(service);
            const amount = repairCatalog.onRequest(price) ? 'Цена по запросу' : escapeHtml(price);
            return `
                <li>
                    <a class="price-check-service-row" href="${vkChatUrl}" target="_blank"
                       rel="noopener noreferrer" data-service="${name}"
                       aria-label="${name}, ${amount} — написать в ВК" title="Написать в ВК">
                        <span class="price-check-service-name">${name}</span>
                        <span class="price-amount">${amount}<span aria-hidden="true">›</span></span>
                    </a>
                </li>`;
        };

        const showPrices = (device, matches, missingPrice) => {
            priceCheckResult.innerHTML = `
                <div class="price-check-result-card">
                    <p class="price-check-result-label">${escapeHtml(device.group)}</p>
                    <h3 class="price-check-result-title">${escapeHtml(device.name)}</h3>
                    ${missingPrice ? '<p class="price-check-empty-text">Для этой модели цены в списке пока нет. Напишите нам в ВК, чтобы уточнить стоимость.</p>' : ''}
                    <ul class="price-check-service-list">${matches.map(priceRow).join('')}</ul>
                </div>`;
        };

        const renderPriceResult = (choice) => {
            const result = choice ? { device: choice } : repairCatalog.search(devices, deviceInput.value);
            const device = result.device;
            const matches = device ? priceEntries.filter(entry =>
                entry.category === device.group && entry.model === device.name &&
                (!allowedServices.length || allowedServices.includes(entry.service))
            ) : [];
            const status = !devices.length ? 'load_error'
                : device ? repairCatalog.priceStatus(matches) : result.status;
            if (device && selectedDevice !== device) {
                deviceInput.value = device.name;
                selectedDevice = device;
                trackGoal('device_selected', { category: device.group });
            }
            priceContext = { status, source: priceSource };
            if (device) priceContext.category = device.group;
            if (allowedServices.length === 1) priceContext.service = allowedServices[0];
            trackGoal('price_result', priceContext);

            if (status === 'choose_model') {
                deviceInput.focus();
                openOptions();
                return;
            }
            closeOptions();
            deviceInput.blur();
            priceCheckResult.hidden = false;
            if (status === 'empty') {
                priceCheckResult.innerHTML = '<p class="price-check-empty">Введите модель или выберите устройство из списка.</p>';
            } else if (!device) {
                priceCheckResult.innerHTML = `<div class="price-check-empty price-check-empty-action">${unavailable(status)}</div>`;
            } else if (!matches.length) {
                showPrices(device, [{ service: allowedServices[0] }], true);
            } else {
                showPrices(device, matches);
            }
            priceCheckResult.scrollIntoView({ block: 'start' });
        };

        let activeIndex = -1;
        const setActiveOption = (index) => {
            const previous = deviceOptionsList.querySelector('[aria-selected="true"]');
            if (previous) previous.setAttribute('aria-selected', 'false');
            activeIndex = index;
            if (index < 0) {
                deviceInput.removeAttribute('aria-activedescendant');
                return;
            }
            const option = document.getElementById(`device-option-${index}`);
            option.setAttribute('aria-selected', 'true');
            deviceInput.setAttribute('aria-activedescendant', option.id);
            option.scrollIntoView({ block: 'nearest', behavior: 'instant' });
        };

        const closeOptions = () => {
            if (deviceOptionsList.hidden) return;
            setActiveOption(-1);
            deviceOptionsList.hidden = true;
            deviceInput.setAttribute('aria-expanded', 'false');
            deviceToggle.setAttribute('aria-label', 'Открыть список устройств');
        };

        const renderOptions = (items, status) => {
            setActiveOption(-1);
            deviceOptionsList.replaceChildren();
            deviceOptionsList.scrollTop = 0;

            if (!pricesLoaded) {
                const loading = document.createElement('li');
                loading.className = 'device-options-empty';
                loading.textContent = 'Загружаем модели и цены…';
                deviceOptionsList.appendChild(loading);
                return;
            }

            if (!items.length) {
                const empty = document.createElement('li');
                empty.className = 'device-options-empty device-options-empty-action';
                empty.innerHTML = unavailable(devices.length ? 'not_found' : 'load_error');
                deviceOptionsList.appendChild(empty);
                return;
            }

            if (status === 'choose_model') {
                const hint = document.createElement('li');
                hint.className = 'device-choice-hint';
                hint.textContent = 'Выберите свою модель';
                deviceOptionsList.appendChild(hint);
            }
            let currentGroup = null;

            items.forEach((device, index) => {
                const groupName = device.group || 'Другое';

                if (groupName !== currentGroup) {
                    currentGroup = groupName;
                    const groupLi = document.createElement('li');
                    groupLi.className = 'device-group-title';
                    groupLi.textContent = groupName;
                    deviceOptionsList.appendChild(groupLi);
                }

                const li = document.createElement('li');
                li.className = 'device-option-item';
                const button = document.createElement('button');
                const nameSpan = document.createElement('span');
                const groupSpan = document.createElement('span');

                button.type = 'button';
                button.className = 'device-option-button';
                nameSpan.className = 'device-option-label';
                nameSpan.textContent = device.name;
                groupSpan.className = 'device-option-group';
                groupSpan.textContent = groupName;
                button.setAttribute('role', 'option');
                button.id = `device-option-${index}`;
                button.dataset.index = index;
                button.tabIndex = -1;
                button.setAttribute('aria-selected', 'false');

                button.appendChild(nameSpan);
                button.appendChild(groupSpan);
                li.appendChild(button);
                deviceOptionsList.appendChild(li);
            });
        };

        const applyFilter = (showAll = false) => {
            const result = repairCatalog.search(devices, showAll ? '' : deviceInput.value);
            filteredDevices = result.items;
            renderOptions(filteredDevices, result.status);
        };

        const openOptions = (showAll = false) => {
            deviceOptionsList.hidden = false;
            deviceInput.setAttribute('aria-expanded', 'true');
            deviceToggle.setAttribute('aria-label', 'Закрыть список устройств');
            applyFilter(showAll);
        };

        deviceOptionsList.addEventListener('click', (event) => {
            const option = event.target.closest('[role="option"]');
            if (!option) return;
            trackGoal('price_check_click', { method: 'option' });
            renderPriceResult(filteredDevices[Number(option.dataset.index)]);
        });

        const loadDeviceConfig = async () => {
            const canFetchCsv = window.location.protocol !== 'file:';

            if (canFetchCsv) {
                try {
                    const signal = window.AbortSignal?.timeout?.(10000);
                    const response = await fetch('config/price-list.csv', { cache: 'no-cache', signal });
                    if (response.ok) {
                        const csvText = await response.text();
                        priceEntries = filterPagePrices(normalizePriceEntries(parseCsv(csvText)));
                        if (priceEntries.length) {
                            priceSource = 'csv';
                            return repairCatalog.indexDevices(priceEntries);
                        }
                    }
                } catch (error) {
                    // Fallback to generated runtime config below.
                }
            }

            const runtimeEntries = await loadRuntimePriceEntries();

            if (runtimeEntries.length) {
                priceEntries = filterPagePrices(runtimeEntries);
                if (priceEntries.length) priceSource = 'fallback';
                return repairCatalog.indexDevices(priceEntries);
            }

            return [];
        };

        loadDeviceConfig().then((loadedDevices) => {
            pricesLoaded = true;
            deviceInput.setAttribute('aria-busy', 'false');
            if (priceCheckButton) priceCheckButton.disabled = false;
            devices = loadedDevices;
            if (!devices.length) trackGoal('price_data_error');
            if (!deviceOptionsList.hidden) applyFilter();
        });

        deviceInput.addEventListener('focus', () => {
            if (deviceOptionsList.hidden) openOptions();
        });

        deviceInput.addEventListener('input', () => {
            if (!searchStarted && deviceInput.value.trim()) {
                searchStarted = true;
                trackGoal('device_search_start');
            }
            hidePriceResult();
            openOptions();
        });

        deviceInput.addEventListener('keydown', (event) => {
            if (event.isComposing) return;
            if (event.key === 'Escape' && !deviceOptionsList.hidden) {
                event.preventDefault();
                closeOptions();
            }

            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                if (deviceOptionsList.hidden) openOptions();
                const count = filteredDevices.length;
                if (!count) return;
                const next = event.key === 'ArrowDown' ? activeIndex + 1
                    : activeIndex <= 0 ? count - 1 : activeIndex - 1;
                setActiveOption(next % count);
            }

            if (event.key === 'Enter') {
                event.preventDefault();
                if (!pricesLoaded) return;
                trackGoal('price_check_click', { method: 'keyboard' });
                renderPriceResult(filteredDevices[activeIndex]);
            }
        });

        deviceToggle.addEventListener('click', () => {
            if (!deviceOptionsList.hidden) {
                closeOptions();
                return;
            }
            openOptions(true);
            deviceInput.focus();
        });

        if (deviceControl) {
            deviceControl.addEventListener('click', (event) => {
                if (deviceToggle.contains(event.target)) return;
                deviceInput.focus();
                if (deviceOptionsList.hidden) openOptions();
            });
        }

        deviceSelectRoot.addEventListener('focusout', (event) => {
            if (event.relatedTarget && !deviceSelectRoot.contains(event.relatedTarget)) {
                closeOptions();
            }
        });

        document.addEventListener('click', (event) => {
            if (!deviceSelectRoot.contains(event.target) && !priceCheckButton?.contains(event.target)) {
                closeOptions();
            }
        });

        if (priceCheckButton) {
            priceCheckButton.addEventListener('click', () => {
                trackGoal('price_check_click', { method: 'button' });
                renderPriceResult();
            });
        }
    }

    // ========== Hide Floating Buttons When Mobile Keyboard Is Open ==========
    const floatingButtons = document.querySelector('.floating-buttons');

    if (floatingButtons) {
        const isEditableField = (element) => {
            if (!element) return false;

            return element.matches('input, textarea, select, [contenteditable="true"]');
        };

        const syncFloatingButtonsVisibility = () => {
            const isMobileViewport = window.matchMedia('(max-width: 968px)').matches;
            const hasVisualViewport = Boolean(window.visualViewport);
            const viewportKeyboardOpened = hasVisualViewport
                ? (window.innerHeight - window.visualViewport.height * window.visualViewport.scale) > 120
                : false;
            const focusedEditable = isEditableField(document.activeElement);
            const shouldHideButtons = hasVisualViewport
                ? focusedEditable && viewportKeyboardOpened
                : isMobileViewport && focusedEditable;

            floatingButtons.classList.toggle(
                'is-hidden-by-keyboard',
                shouldHideButtons
            );
        };

        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', syncFloatingButtonsVisibility);
            window.visualViewport.addEventListener('scroll', syncFloatingButtonsVisibility);
        }

        window.addEventListener('resize', syncFloatingButtonsVisibility);
        window.addEventListener('orientationchange', syncFloatingButtonsVisibility);
        document.addEventListener('visibilitychange', syncFloatingButtonsVisibility);
        document.addEventListener('focusin', syncFloatingButtonsVisibility);
        document.addEventListener('focusout', () => {
            window.setTimeout(syncFloatingButtonsVisibility, 80);
            window.setTimeout(syncFloatingButtonsVisibility, 260);
        });
        syncFloatingButtonsVisibility();
    }


    // ========== Mobile Navigation Toggle ==========
    const hamburger = document.getElementById('hamburger');
    const navMenu = document.getElementById('nav-menu');
    const navLinks = document.querySelectorAll('.nav-link');

    const setMenuOpen = (isOpen) => {
        hamburger.classList.toggle('active', isOpen);
        navMenu.classList.toggle('active', isOpen);
        hamburger.setAttribute('aria-expanded', String(isOpen));
        hamburger.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
    };

    if (hamburger && navMenu) {
        hamburger.addEventListener('click', function() {
            const opening = !navMenu.classList.contains('active');
            setMenuOpen(opening);
            if (opening) {
                navMenu.scrollTop = 0;
                navMenu.querySelector('a')?.focus({ preventScroll: true });
            }
        });

        const closeMenuOutside = (event) => {
            if (navMenu.classList.contains('active') &&
                !navMenu.contains(event.target) && !hamburger.contains(event.target)) {
                setMenuOpen(false);
            }
        };
        document.addEventListener('click', closeMenuOutside);
        document.addEventListener('focusin', closeMenuOutside);
        window.matchMedia('(max-width: 968px)').addEventListener?.('change', () => setMenuOpen(false));

        navMenu.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => setMenuOpen(false));
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && navMenu.classList.contains('active')) {
                setMenuOpen(false);
                hamburger.focus();
            }
        });
    }

    // ========== Scroll UI State ==========
    const navbar = document.getElementById('navbar');
    const scrollProgress = document.getElementById('scroll-progress');
    const sections = document.querySelectorAll('section[id], footer[id]');
    const sectionNavLinks = Array.from(navLinks).filter(link => {
        const href = link.getAttribute('href') || '';
        return href.startsWith('#');
    });

    const handleScroll = () => {
        const windowHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const scrolled = windowHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / windowHeight)) : 0;
        const currentScroll = window.pageYOffset;

        if (navbar) {
            navbar.classList.toggle('scrolled', currentScroll > 100);
        }

        if (scrollProgress) {
            scrollProgress.style.transform = `scaleX(${scrolled})`;
        }

        if (sectionNavLinks.length === 0) return;

        // At the bottom, a short footer cannot reach the header by scrolling.
        let activeId = sections[0]?.id;
        const offset = (navbar?.offsetHeight || 0) + 16;
        for (const section of sections) {
            if (section.getBoundingClientRect().top > offset) break;
            activeId = section.id;
        }
        if (windowHeight > 0 && currentScroll >= windowHeight - 1) activeId = 'footer';
        navLinks.forEach(link => {
            link.classList.toggle('active', link.getAttribute('href') === '#' + activeId);
        });
    };

    let scrollPending = false;
    const scheduleScrollUpdate = () => {
        if (scrollPending) return;
        scrollPending = true;
        requestAnimationFrame(() => {
            handleScroll();
            scrollPending = false;
        });
    };
    window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
    window.addEventListener('resize', scheduleScrollUpdate);
    handleScroll();

    // ========== CountUp Animation for Statistics ==========
    const countUpElements = document.querySelectorAll('.stat-number[data-count]');

    function animateCountUp(element) {
        const target = parseInt(element.getAttribute('data-count'));
        const duration = 2000;
        const increment = target / (duration / 16);
        let current = 0;

        const timer = setInterval(() => {
            current += increment;
            if (current >= target) {
                element.textContent = formatNumber(target);
                clearInterval(timer);
            } else {
                element.textContent = formatNumber(Math.floor(current));
            }
        }, 16);
    }

    function formatNumber(num) {
        return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    }

    if (countUpElements.length) {
        const countUpObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting && entry.target.textContent === '0') {
                    animateCountUp(entry.target);
                }
            });
        }, { threshold: 0.5 });

        countUpElements.forEach(element => {
            countUpObserver.observe(element);
        });
    }

    // ========== Back to Top Button (Optional) ==========
    const createBackToTop = () => {
        const button = document.createElement('button');
        button.innerHTML = '<i class="fas fa-arrow-up"></i>';
        button.className = 'back-to-top';
        button.style.cssText = `
            position: fixed;
            bottom: 2rem;
            right: 2rem;
            width: 50px;
            height: 50px;
            background: var(--gradient-primary);
            color: white;
            border: none;
            border-radius: 50%;
            cursor: pointer;
            display: none;
            align-items: center;
            justify-content: center;
            font-size: 1.2rem;
            box-shadow: var(--shadow-lg);
            z-index: 999;
            transition: all 0.3s ease;
        `;

        button.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });

        window.addEventListener('scroll', () => {
            if (window.pageYOffset > 500) {
                button.style.display = 'flex';
            } else {
                button.style.display = 'none';
            }
        });

        document.body.appendChild(button);
    };

    // Uncomment to enable back to top button
    // createBackToTop();

    // ========== Form Validation Helper (for future forms) ==========
    window.validateEmail = function(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    };

    window.validatePhone = function(phone) {
        const re = /^[\d\s\-\+\(\)]+$/;
        return re.test(phone);
    };

});

// ========== Page Load Animation ==========
window.addEventListener('load', function() {
    document.body.classList.add('loaded');
});

// ========== Utility Functions ==========

// Debounce function for performance optimization
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}
