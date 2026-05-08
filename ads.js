(function() {
    'use strict';

    // ============================================
    // ADS READY TO GO - See config.js for setup
    // ============================================

    // Try to load config from window (server injects it) or use defaults
    var CFG = window.PK_AD_CONFIG || { exoclick_zone_id: '', adsterra_direct_link: '', popunder: false };
    var HAS_REAL_ADS = !!(CFG.exoclick_zone_id || CFG.adsterra_direct_link);

    // ============================================
    // AD STYLES
    // ============================================
    function injectStyles() {
        if (document.getElementById('pk-ad-styles')) return;
        var style = document.createElement('style');
        style.id = 'pk-ad-styles';
        style.textContent = [
            '.pk-ad-container { text-align:center; margin:12px auto; }',
            '.pk-ad-container iframe, .pk-ad-container ins, .pk-ad-container div { margin:0 auto !important; }',
            '.pk-ad-banner { width:100%; max-width:728px; min-height:90px; }',
            '.pk-ad-banner-bottom { width:100%; max-width:728px; min-height:90px; }',
            '.pk-ad-sidebar { width:100%; max-width:300px; min-height:250px; }',
            '.pk-ad-sticky { position:fixed; bottom:0; left:0; right:0; z-index:99998; background:rgba(0,0,0,0.9); padding:8px 0; text-align:center; }',
            '.pk-ad-sticky-close { position:absolute; right:8px; top:4px; color:#fff; background:#e94560; border:none; border-radius:4px; padding:2px 8px; cursor:pointer; font-size:12px; }',
            '.pk-ad-placeholder { width:100%; height:90px; background:#1a1a2e; border:1px dashed #e94560; display:flex; align-items:center; justify-content:center; color:#666; font-size:12px; }'
        ].join('\n');
        document.head.appendChild(style);
    }

    // ============================================
    // EXOCLICK BANNER (Ready to activate)
    // ============================================
    function getExoClickHtml(zoneId, width, height) {
        if (!zoneId) return null;
        return '<ins class="adsbyexoclick" data-zoneid="' + zoneId + '" style="display:inline-block;width:' + width + 'px;height:' + height + 'px;"></ins>' +
            '<script async type="application/javascript" src="https://a.exoclick.com/tag.php"></script>';
    }

    // ============================================
    // ADSTERRA DIRECT LINK (Ready to activate)
    // ============================================
    function getAdsterraHtml(url) {
        if (!url) return null;
        return '<a href="' + url + '" target="_blank" style="display:inline-block;width:100%;max-width:728px;height:90px;background:#1a1a2e;border:1px solid #333;text-decoration:none;">' +
            '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:#e94560;font-size:16px;font-weight:bold;">' +
            'Click Here for Hot Content' +
            '</div></a>';
    }

    // ============================================
    // BUILD AD SLOT
    // ============================================
    function createAdSlot(className, label, width, height) {
        var div = document.createElement('div');
        div.className = 'pk-ad-container ' + className;

        var html = null;

        // Priority 1: ExoClick banner
        if (CFG.exoclick_zone_id) {
            html = getExoClickHtml(CFG.exoclick_zone_id, width || 728, height || 90);
        }
        // Priority 2: Adsterra direct link
        else if (CFG.adsterra_direct_link) {
            html = getAdsterraHtml(CFG.adsterra_direct_link);
        }

        if (html) {
            div.innerHTML = html;
        } else {
            // No real ads configured - return empty invisible placeholder
            div.innerHTML = '<div style="display:none;"></div>';
        }
        return div;
    }

    // ============================================
    // INSERT ADS INTO PAGE
    // ============================================
    function insertAds() {
        // Only show ads when real ad codes are configured
        if (!HAS_REAL_ADS) return;

        var body = document.body;
        var header = document.querySelector('header, .header, #header');
        var footer = document.querySelector('footer, .footer, #footer');
        var thumbs = document.querySelector('.thumbs, .thumbs-container, .video-list');

        // 1. Top banner below header
        if (header && header.parentNode) {
            header.parentNode.insertBefore(createAdSlot('pk-ad-banner', 'Top Banner', 728, 90), header.nextSibling);
        }

        // 2. Bottom banner above footer
        if (footer && footer.parentNode) {
            footer.parentNode.insertBefore(createAdSlot('pk-ad-banner-bottom', 'Bottom Banner', 728, 90), footer);
        }

        // 3. Inline banner every 12 thumbnails
        if (thumbs) {
            var items = thumbs.children;
            for (var i = 12; i < items.length; i += 12) {
                if (items[i]) {
                    thumbs.insertBefore(createAdSlot('pk-ad-banner', 'Inline Banner', 728, 90), items[i]);
                }
            }
        }

        // 4. Sticky bottom banner (only if mobile zone configured)
        if (CFG.exoclick_mobile_zone_id || CFG.adsterra_direct_link) {
            var sticky = document.createElement('div');
            sticky.className = 'pk-ad-sticky';
            var stickyContent = '';
            if (CFG.exoclick_mobile_zone_id) {
                stickyContent = getExoClickHtml(CFG.exoclick_mobile_zone_id, 320, 50);
            } else if (CFG.adsterra_direct_link) {
                stickyContent = getAdsterraHtml(CFG.adsterra_direct_link);
            }
            sticky.innerHTML = '<button class="pk-ad-sticky-close" onclick="this.parentElement.style.display=\'none\';">X</button>' + stickyContent;
            body.appendChild(sticky);
        }
    }

    // ============================================
    // POPUNDER / REDIRECT ON FIRST CLICK
    // ============================================
    function setupPopunder() {
        if (!CFG.exoclick_popunder_zone_id && !CFG.adsterra_direct_link) return;
        var triggered = false;
        function trigger(e) {
            if (triggered) return;
            triggered = true;
            if (CFG.adsterra_direct_link) {
                window.open(CFG.adsterra_direct_link, '_blank');
            }
        }
        document.addEventListener('click', trigger, { once: true });
    }

    // ============================================
    // INIT
    // ============================================
    function init() {
        injectStyles();
        insertAds();
        setupPopunder();
    }

    function start() {
        // Fetch config from server first, then render ads
        if (typeof fetch !== 'undefined') {
            fetch('/api/ad-config', { credentials: 'same-origin' })
                .then(function(r) { return r.json(); })
                .then(function(cfg) {
                    window.PK_AD_CONFIG = cfg;
                    init();
                })
                .catch(function() { init(); });
        } else {
            init();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();
