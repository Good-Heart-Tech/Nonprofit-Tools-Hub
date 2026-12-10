// DOM Elements
document.addEventListener('DOMContentLoaded', function() {
    // Core elements used across the site
    const navItems = document.querySelectorAll('.nav-item');
    const contentFrame = document.getElementById('content-frame');
    const welcomeScreen = document.getElementById('welcome-screen');
    const homeLink = document.querySelector('.home-link');
    const sidebar = document.querySelector('.sidebar');
    const toggleButton = document.querySelector('.toggle-sidebar');
    const mobileMenuButton = document.querySelector('.mobile-menu-button');

    // ==============================
    // DEEP LINKING
    // ==============================

    const getToolFromUrl = () => {
        const params = new URLSearchParams(window.location.search);
        return params.get('tool') || null;
    };

    const updateUrl = (slug) => {
        const url = new URL(window.location);
        if (slug) {
            url.searchParams.set('tool', slug);
        } else {
            url.searchParams.delete('tool');
            url.searchParams.delete('domain');
        }
        window.history.pushState({ tool: slug }, '', url.toString());
    };

    // Pass ?domain= from the Hub address on to the tool (for example ?tool=dns&domain=example.org).
    // Only a plain domain name is forwarded.
    const toolUrl = (base) => {
        const domain = new URLSearchParams(window.location.search).get('domain');
        if (!domain || !/^[a-z0-9.-]{1,253}$/i.test(domain)) return base;
        const url = new URL(base);
        url.searchParams.set('domain', domain);
        return url.toString();
    };

    // A tool in the frame can report the domain someone just entered, so the Hub address
    // shows ?domain= and can be shared. Only the tool currently shown is trusted.
    window.addEventListener('message', (event) => {
        const data = event.data;
        if (!data || data.type !== 'nonprofit-tools:domain') return;
        const active = document.querySelector('.nav-item.active');
        if (!active || new URL(active.getAttribute('data-url')).origin !== event.origin) return;
        if (typeof data.domain !== 'string' || !/^[a-z0-9.-]{1,253}$/i.test(data.domain)) return;
        const url = new URL(window.location);
        url.searchParams.set('domain', data.domain);
        window.history.replaceState(window.history.state, '', url.toString());
    });

    const showToolBySlug = (slug) => {
        const navItem = Array.from(navItems).find(n => n.getAttribute('data-slug') === slug);
        if (!navItem || navItem.getAttribute('target') === '_blank') return false;

        navItems.forEach(nav => {
            nav.classList.remove('active');
            nav.removeAttribute('aria-current');
        });
        navItem.classList.add('active');
        navItem.setAttribute('aria-current', 'page');

        welcomeScreen.style.display = 'none';
        contentFrame.style.display = 'block';
        contentFrame.setAttribute('allow', 'clipboard-read; clipboard-write');
        contentFrame.setAttribute('sandbox', 'allow-same-origin allow-scripts allow-popups allow-forms allow-downloads allow-modals allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation');
        contentFrame.src = toolUrl(navItem.getAttribute('data-url'));
        return true;
    };

    const showWelcome = () => {
        navItems.forEach(nav => {
            nav.classList.remove('active');
            nav.removeAttribute('aria-current');
        });
        contentFrame.style.display = 'none';
        welcomeScreen.style.display = 'flex';
        contentFrame.src = '';
    };

    const syncFromUrl = () => {
        const slug = getToolFromUrl();
        if (slug) {
            showToolBySlug(slug);
        } else {
            showWelcome();
        }
    };

    // ==============================
    // DESKTOP FUNCTIONALITY
    // ==============================

    // Check if sidebar has scrollable content
    const updateScrollIndicator = () => {
        const hasScroll = sidebar.scrollHeight > sidebar.clientHeight;
        sidebar.classList.toggle('has-scroll', hasScroll && sidebar.scrollTop < sidebar.scrollHeight - sidebar.clientHeight);
    };

    // Update tooltip position based on sidebar state
    const updateTooltipPosition = () => {
        const isCollapsed = sidebar.classList.contains('collapsed');
        document.documentElement.style.setProperty('--sidebar-width', isCollapsed ? '60px' : '320px');
    };

    // Handle navigation item clicks
    const handleNavItemClick = (e) => {
        const navItem = e.target.closest('.nav-item');
        if (!navItem) return;

        // Check if this is an external link (has target="_blank")
        if (navItem.getAttribute('target') === '_blank') {
            return;
        }

        e.preventDefault();

        const slug = navItem.getAttribute('data-slug');
        if (slug) {
            updateUrl(slug);
            showToolBySlug(slug);
        }
    };

    // Handle home link clicks
    const handleHomeClick = (e) => {
        e.preventDefault();
        updateUrl(null);
        showWelcome();
    };

    const updateSidebarToggle = () => {
        const collapsed = sidebar.classList.contains('collapsed');
        toggleButton.setAttribute('aria-expanded', String(!collapsed));
        toggleButton.setAttribute('aria-label', collapsed ? 'Expand the tools sidebar' : 'Collapse the tools sidebar');
    };

    // Handle sidebar toggle for desktop
    const handleSidebarToggle = () => {
        sidebar.classList.toggle('collapsed');
        localStorage.setItem('sidebarCollapsed', sidebar.classList.contains('collapsed'));
        updateSidebarToggle();
        updateTooltipPosition();
    };

    // ==============================
    // MOBILE FUNCTIONALITY
    // ==============================

    // Toggle mobile menu
    const toggleMobileMenu = () => {
        if (sidebar.classList.contains('mobile-sidebar-visible')) {
            closeMobileMenu(true);
            return;
        }
        sidebar.classList.add('mobile-sidebar-visible');
        mobileMenuButton.classList.add('active');
        mobileMenuButton.setAttribute('aria-expanded', 'true');
        mobileMenuButton.setAttribute('aria-label', 'Close navigation menu');
        homeLink.focus();
    };

    // Close the mobile menu
    const closeMobileMenu = (returnFocus = false) => {
        if (!sidebar.classList.contains('mobile-sidebar-visible')) return;
        sidebar.classList.remove('mobile-sidebar-visible');
        mobileMenuButton.classList.remove('active');
        mobileMenuButton.setAttribute('aria-expanded', 'false');
        mobileMenuButton.setAttribute('aria-label', 'Open navigation menu');
        if (returnFocus) mobileMenuButton.focus();
    };

    // ==============================
    // INITIALIZATION
    // ==============================

    // Restore sidebar state for desktop
    if (localStorage.getItem('sidebarCollapsed') === 'true') {
        sidebar.classList.add('collapsed');
    }

    // Set initial states
    updateSidebarToggle();
    updateTooltipPosition();
    updateScrollIndicator();

    // Deep linking: sync from URL on load and popstate
    syncFromUrl();
    window.addEventListener('popstate', syncFromUrl);

    // Event Listeners for desktop
    toggleButton.addEventListener('click', handleSidebarToggle);
    sidebar.addEventListener('scroll', updateScrollIndicator);
    window.addEventListener('resize', updateScrollIndicator);

    // Event Listeners for navigation
    navItems.forEach(item => {
        item.addEventListener('click', function(e) {
            handleNavItemClick(e);
            if (window.innerWidth <= 768) {
                closeMobileMenu();
            }
        });
    });

    // Home link handling
    homeLink.addEventListener('click', function(e) {
        handleHomeClick(e);
        if (window.innerWidth <= 768) {
            closeMobileMenu();
        }
    });

    // Mobile menu button handling
    mobileMenuButton.addEventListener('click', toggleMobileMenu);

    // Close mobile menu when clicking outside
    document.addEventListener('click', function(e) {
        if (window.innerWidth <= 768 &&
            sidebar.classList.contains('mobile-sidebar-visible') &&
            !sidebar.contains(e.target) &&
            !mobileMenuButton.contains(e.target)) {
            closeMobileMenu();
        }
    });

    // Close mobile menu on Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && sidebar.classList.contains('mobile-sidebar-visible')) {
            closeMobileMenu(true);
        }
    });
});
