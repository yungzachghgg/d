(function() {
    'use strict';

    var IS_FILE = window.location.protocol === 'file:';
    var USE_STATIC = IS_FILE || !window.location.hostname;

    // Dynamically load auth-static.js in local mode if not already loaded
    function loadAuthStatic() {
        return new Promise(function(resolve) {
            if (!USE_STATIC || window.RawKolAuth) { resolve(); return; }
            var s = document.createElement('script');
            s.src = computeBasePath() + 'auth-static.js';
            s.onload = function() { resolve(); };
            s.onerror = function() { resolve(); };
            document.head.appendChild(s);
        });
    }

    var BASE_PATH = computeBasePath();

    function rel(href) {
        if (!IS_FILE) return '/' + href;
        return BASE_PATH + href.replace('pornokol.net/en/', '');
    }

    function createBar() {
        var bar = document.createElement('div');
        bar.id = 'pk-auth-bar';
        bar.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99999;background:#0f0f1a;padding:10px 20px;display:flex;justify-content:flex-end;align-items:center;gap:14px;font-family:Segoe UI,Tahoma,Geneva,Verdana,sans-serif;font-size:14px;border-bottom:2px solid #e94560;';
        document.body.insertBefore(bar, document.body.firstChild);

        var existingPadding = parseInt(window.getComputedStyle(document.body).paddingTop, 10) || 0;
        document.body.style.paddingTop = (existingPadding + 42) + 'px';

        return bar;
    }

    function updateBar(bar, data) {
        bar.innerHTML = '';

        if (USE_STATIC) {
            var status = document.createElement('span');
            status.textContent = 'LOCAL MODE';
            status.style.cssText = 'color:#4caf50;font-weight:600;margin-right:auto;font-size:12px;';
            bar.appendChild(status);
        }

        if (data.loggedIn) {
            var name = document.createElement('span');
            name.textContent = data.user.username;
            name.style.cssText = 'color:#e94560;font-weight:600;';
            bar.appendChild(name);

            if (data.user.role === 'admin') {
                bar.appendChild(createLink('Admin', 'pornokol.net/en/admin.html'));
            }
            bar.appendChild(createLink('My Videos', 'pornokol.net/en/profile.html'));
            bar.appendChild(createLink('Upload', 'pornokol.net/en/post.html'));

            var logout = document.createElement('button');
            logout.textContent = 'Log Out';
            logout.style.cssText = 'background:#e94560;color:#fff;border:none;border-radius:4px;padding:5px 14px;cursor:pointer;font-size:13px;font-weight:600;';
            logout.onclick = function() {
                if (USE_STATIC && window.RawKolAuth) {
                    window.RawKolAuth.logout();
                    window.location.reload();
                } else {
                    fetch('/api/logout', { method: 'POST', credentials: 'same-origin' })
                        .then(function() { window.location.reload(); })
                        .catch(function() { window.location.reload(); });
                }
            };
            bar.appendChild(logout);
        } else {
            bar.appendChild(createLink('Log In', 'pornokol.net/en/login.html'));
            bar.appendChild(createLink('Sign Up', 'pornokol.net/en/register.html'));
        }
    }

    function createLink(text, href) {
        var a = document.createElement('a');
        a.textContent = text;
        a.href = rel(href);
        a.style.cssText = 'color:#ccc;text-decoration:none;padding:5px 10px;border-radius:4px;transition:color 0.2s,background 0.2s;font-weight:500;';
        a.onmouseenter = function() { a.style.color = '#fff'; a.style.background = '#e94560'; };
        a.onmouseleave = function() { a.style.color = '#ccc'; a.style.background = 'transparent'; };
        return a;
    }

    function runInit() {
        var bar = document.getElementById('pk-auth-bar') || createBar();

        if (USE_STATIC && window.RawKolAuth) {
            var data = window.RawKolAuth.me();
            updateBar(bar, data);
        } else if (!USE_STATIC) {
            fetch('/api/me', { credentials: 'same-origin' })
                .then(function(r) { return r.json(); })
                .then(function(data) { updateBar(bar, data); })
                .catch(function() {
                    if (window.RawKolAuth) {
                        updateBar(bar, window.RawKolAuth.me());
                    } else {
                        updateBar(bar, { loggedIn: false });
                    }
                });
        } else {
            updateBar(bar, { loggedIn: false });
        }
    }

    function init() {
        if (USE_STATIC && !window.RawKolAuth) {
            loadAuthStatic().then(runInit);
        } else {
            runInit();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
