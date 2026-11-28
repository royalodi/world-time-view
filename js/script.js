/**
 * World Time View controller using Intl.DateTimeFormat, meeting offset scrubber,
 * pinned favorites, and light/dark mode persistence.
 */
(function () {
    const ZONES = [
        { city: 'Colombo', country: 'Sri Lanka', code: 'lk', tz: 'Asia/Colombo' },
        { city: 'New York', country: 'United States', code: 'us', tz: 'America/New_York' },
        { city: 'Los Angeles', country: 'United States', code: 'us', tz: 'America/Los_Angeles' },
        { city: 'London', country: 'United Kingdom', code: 'gb', tz: 'Europe/London' },
        { city: 'Paris', country: 'France', code: 'fr', tz: 'Europe/Paris' },
        { city: 'Berlin', country: 'Germany', code: 'de', tz: 'Europe/Berlin' },
        { city: 'Dubai', country: 'UAE', code: 'ae', tz: 'Asia/Dubai' },
        { city: 'Mumbai', country: 'India', code: 'in', tz: 'Asia/Kolkata' },
        { city: 'Singapore', country: 'Singapore', code: 'sg', tz: 'Asia/Singapore' },
        { city: 'Tokyo', country: 'Japan', code: 'jp', tz: 'Asia/Tokyo' },
        { city: 'Seoul', country: 'South Korea', code: 'kr', tz: 'Asia/Seoul' },
        { city: 'Sydney', country: 'Australia', code: 'au', tz: 'Australia/Sydney' },
        { city: 'Toronto', country: 'Canada', code: 'ca', tz: 'America/Toronto' },
        { city: 'Sao Paulo', country: 'Brazil', code: 'br', tz: 'America/Sao_Paulo' },
        { city: 'Zurich', country: 'Switzerland', code: 'ch', tz: 'Europe/Zurich' },
        { city: 'Johannesburg', country: 'South Africa', code: 'za', tz: 'Africa/Johannesburg' },
        { city: 'Auckland', country: 'New Zealand', code: 'nz', tz: 'Pacific/Auckland' },
        { city: 'Bangkok', country: 'Thailand', code: 'th', tz: 'Asia/Bangkok' }
    ];

    const state = {
        is24h: localStorage.getItem('wtv_24h') === 'true',
        showPinnedOnly: false,
        offsetHours: 0,
        pinned: JSON.parse(localStorage.getItem('wtv_pinned') || '["Asia/Colombo","Europe/London","America/New_York"]'),
        query: ''
    };

    const grid = document.getElementById('timezone-grid');
    const searchInput = document.getElementById('search');
    const themeToggle = document.getElementById('theme-toggle');
    const formatToggle = document.getElementById('format-toggle');
    const pinnedFilter = document.getElementById('pinned-filter');
    const offsetSlider = document.getElementById('offset-slider');
    const offsetLabel = document.getElementById('offset-label');
    const resetOffset = document.getElementById('reset-offset');

    function applyTheme(dark) {
        document.body.classList.toggle('dark-mode', dark);
        document.body.classList.toggle('light-mode', !dark);
        themeToggle.innerHTML = dark ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
        localStorage.setItem('wtv_dark', String(dark));
    }

    applyTheme(localStorage.getItem('wtv_dark') === 'true');
    themeToggle.addEventListener('click', () => {
        applyTheme(!document.body.classList.contains('dark-mode'));
    });

    function getDisplayDate() {
        return new Date(Date.now() + state.offsetHours * 3600 * 1000);
    }

    function render() {
        const now = getDisplayDate();
        const q = state.query.toLowerCase();

        const visible = ZONES
            .filter((z) => {
                if (state.showPinnedOnly && !state.pinned.includes(z.tz)) return false;
                if (!q) return true;
                return `${z.city} ${z.country} ${z.tz}`.toLowerCase().includes(q);
            })
            .sort((a, b) => Number(state.pinned.includes(b.tz)) - Number(state.pinned.includes(a.tz)));

        grid.innerHTML = '';
        if (!visible.length) {
            grid.innerHTML = '<div class="tz-card"><p>No matching timezones found.</p></div>';
            return;
        }

        visible.forEach((zone) => {
            const isPinned = state.pinned.includes(zone.tz);
            const timeStr = new Intl.DateTimeFormat('en-US', {
                timeZone: zone.tz,
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: !state.is24h
            }).format(now);

            const dateStr = new Intl.DateTimeFormat('en-US', {
                timeZone: zone.tz,
                weekday: 'short',
                month: 'short',
                day: 'numeric'
            }).format(now);

            const hour24 = Number(new Intl.DateTimeFormat('en-US', {
                timeZone: zone.tz,
                hour: '2-digit',
                hour12: false
            }).format(now));
            const isDay = hour24 >= 6 && hour24 < 18;

            const card = document.createElement('article');
            card.className = `tz-card ${isPinned ? 'pinned' : ''}`;
            card.innerHTML = `
                <div class="tz-top">
                    <div class="tz-place">
                        <span class="fi fi-${zone.code}" aria-hidden="true"></span>
                        <div>
                            <div class="tz-city">${zone.city}</div>
                            <div class="tz-country">${zone.country}</div>
                        </div>
                    </div>
                    <button type="button" class="pin-btn ${isPinned ? 'active' : ''}" aria-label="Pin ${zone.city}">
                        <i class="fas fa-star"></i>
                    </button>
                </div>
                <div class="tz-time">${timeStr}</div>
                <div class="tz-meta">
                    <span>${dateStr}</span>
                    <span class="day-badge ${isDay ? 'day' : 'night'}">${isDay ? 'Daytime' : 'Night'}</span>
                </div>
            `;

            card.querySelector('.pin-btn').addEventListener('click', () => {
                if (state.pinned.includes(zone.tz)) {
                    state.pinned = state.pinned.filter((tz) => tz !== zone.tz);
                } else {
                    state.pinned.push(zone.tz);
                }
                localStorage.setItem('wtv_pinned', JSON.stringify(state.pinned));
                render();
            });

            grid.appendChild(card);
        });
    }

    formatToggle.textContent = state.is24h ? '12h' : '24h';
    formatToggle.addEventListener('click', () => {
        state.is24h = !state.is24h;
        localStorage.setItem('wtv_24h', String(state.is24h));
        formatToggle.textContent = state.is24h ? '12h' : '24h';
        render();
    });

    pinnedFilter.addEventListener('click', () => {
        state.showPinnedOnly = !state.showPinnedOnly;
        pinnedFilter.classList.toggle('active', state.showPinnedOnly);
        render();
    });

    searchInput.addEventListener('input', (e) => {
        state.query = e.target.value.trim();
        render();
    });

    offsetSlider.addEventListener('input', (e) => {
        state.offsetHours = Number(e.target.value);
        offsetLabel.textContent = state.offsetHours === 0
            ? 'Live Time (0h)'
            : `${state.offsetHours > 0 ? '+' : ''}${state.offsetHours}h offset`;
        render();
    });

    resetOffset.addEventListener('click', () => {
        state.offsetHours = 0;
        offsetSlider.value = '0';
        offsetLabel.textContent = 'Live Time (0h)';
        render();
    });

    document.getElementById('current-year').textContent = String(new Date().getFullYear());
    render();
    setInterval(render, 1000);
})();
