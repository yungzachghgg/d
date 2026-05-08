(function() {
    'use strict';
    var AUTH_KEY = 'rawkol_auth_v1';
    var POSTS_KEY = 'rawkol_posts_v1';
    var SEEN_KEY = 'rawkol_seen_v1';

    function getUsers() {
        try { return JSON.parse(localStorage.getItem(AUTH_KEY) || '[]'); } catch(e) { return []; }
    }
    function saveUsers(users) {
        localStorage.setItem(AUTH_KEY, JSON.stringify(users));
    }
    function getPosts() {
        try { return JSON.parse(localStorage.getItem(POSTS_KEY) || '[]'); } catch(e) { return []; }
    }
    function savePosts(posts) {
        localStorage.setItem(POSTS_KEY, JSON.stringify(posts));
    }

    // Seed default admin
    var users = getUsers();
    if (!users.find(function(u){ return u.username === 'admin'; })) {
        users.push({ id: 1, username: 'admin', password: 'admin123', email: 'admin@localhost', role: 'admin' });
        saveUsers(users);
    }

    // Seed demo posts if empty
    var posts = getPosts();
    if (posts.length === 0) {
        var demoPosts = [
            { id: 1001, user_id: 1, title: "Hot Amateur Couple Passionate Night", description: "Real homemade video.", thumbnail_url: "https://pornokol.net/i/9/377___.jpg", video_url: "https://pornokol.net/en/3012", category: "amateur", status: "approved", views: 1240, created_at: "2024-01-15T10:00:00Z" },
            { id: 1002, user_id: 1, title: "Teen Babe First Time Casting", description: "Young 18+ model casting.", thumbnail_url: "https://pornokol.net/i/9/704__.jpg", video_url: "https://pornokol.net/en/3175", category: "teens", status: "approved", views: 3560, created_at: "2024-01-14T10:00:00Z" },
            { id: 1003, user_id: 1, title: "MILF Next Door Seduces Young Stud", description: "Mature woman teaches him.", thumbnail_url: "https://pornokol.net/i/8/730___.jpg", video_url: "https://pornokol.net/en/2275", category: "milfs", status: "approved", views: 2890, created_at: "2024-01-13T10:00:00Z" },
            { id: 1004, user_id: 1, title: "Asian Beauty Massage Room", description: "Full service massage.", thumbnail_url: "https://pornokol.net/i/5/321__.jpg", video_url: "https://pornokol.net/en/1081", category: "asian", status: "approved", views: 4100, created_at: "2024-01-12T10:00:00Z" },
            { id: 1005, user_id: 1, title: "Hardcore Anal Big Booty Latina", description: "She loves it rough.", thumbnail_url: "https://pornokol.net/i/6/484_.jpg", video_url: "https://pornokol.net/en/1565", category: "anal", status: "approved", views: 1890, created_at: "2024-01-11T10:00:00Z" }
        ];
        savePosts(demoPosts);
    }

    function getSession() {
        try { return JSON.parse(sessionStorage.getItem('rawkol_session') || 'null'); } catch(e) { return null; }
    }
    function setSession(user) {
        sessionStorage.setItem('rawkol_session', JSON.stringify(user));
    }
    function clearSession() {
        sessionStorage.removeItem('rawkol_session');
    }

    window.RawKolAuth = {
        isStatic: true,
        register: function(username, password, email) {
            var users = getUsers();
            if (users.find(function(u){ return u.username === username; })) {
                return { error: 'Username already taken' };
            }
            if (users.find(function(u){ return u.email === email; })) {
                return { error: 'Email already taken' };
            }
            var id = Math.max.apply(null, users.map(function(u){ return u.id || 0; }).concat([0])) + 1;
            var user = { id: id, username: username, password: password, email: email, role: 'user' };
            users.push(user);
            saveUsers(users);
            setSession(user);
            return { success: true, user: { id: user.id, username: user.username, email: user.email, role: user.role } };
        },
        login: function(username, password) {
            var users = getUsers();
            var user = users.find(function(u){ return u.username === username && u.password === password; });
            if (!user) return { error: 'Invalid username or password' };
            setSession(user);
            return { success: true, user: { id: user.id, username: user.username, email: user.email, role: user.role } };
        },
        logout: function() {
            clearSession();
            return { success: true };
        },
        me: function() {
            var user = getSession();
            if (!user) return { loggedIn: false };
            return { loggedIn: true, user: { id: user.id, username: user.username, email: user.email, role: user.role } };
        },
        getPosts: function(filter) {
            var posts = getPosts();
            if (filter && filter.status) posts = posts.filter(function(p){ return p.status === filter.status; });
            if (filter && filter.user) posts = posts.filter(function(p){ return p.user_id === filter.user; });
            return { posts: posts };
        },
        getPost: function(id) {
            var posts = getPosts();
            var post = posts.find(function(p){ return p.id == id; });
            if (post) {
                post.views = (post.views || 0) + 1;
                savePosts(posts);
            }
            return { post: post };
        },
        addPost: function(data) {
            var me = getSession();
            if (!me) return { error: 'Login required' };
            var posts = getPosts();
            var id = Date.now();
            var post = {
                id: id,
                user_id: me.id,
                title: data.title || 'Untitled',
                description: data.description || '',
                thumbnail_url: data.thumbnail_url || '',
                video_url: data.video_url || '',
                category: data.category || 'amateur',
                status: 'pending',
                views: 0,
                created_at: new Date().toISOString()
            };
            posts.unshift(post);
            savePosts(posts);
            return { success: true, postId: id };
        },
        deletePost: function(id) {
            var me = getSession();
            if (!me) return { error: 'Login required' };
            var posts = getPosts();
            var post = posts.find(function(p){ return p.id == id; });
            if (!post) return { error: 'Not found' };
            if (post.user_id !== me.id && me.role !== 'admin') return { error: 'Not yours' };
            posts = posts.filter(function(p){ return p.id != id; });
            savePosts(posts);
            return { success: true };
        },
        setPostStatus: function(id, status) {
            var me = getSession();
            if (!me || me.role !== 'admin') return { error: 'Admin only' };
            var posts = getPosts();
            var post = posts.find(function(p){ return p.id == id; });
            if (post) { post.status = status; savePosts(posts); }
            return { success: true };
        },
        getStats: function() {
            var users = getUsers();
            var posts = getPosts();
            return { users: users.length, posts: posts.length, pending: posts.filter(function(p){ return p.status === 'pending'; }).length };
        },
        // Video URL cache using localStorage
        cacheVideoUrl: function(pageUrl, mp4Url, title) {
            var cache = JSON.parse(localStorage.getItem(SEEN_KEY) || '{}');
            cache[pageUrl] = { mp4: mp4Url, title: title, ts: Date.now() };
            localStorage.setItem(SEEN_KEY, JSON.stringify(cache));
        },
        getCachedVideo: function(pageUrl) {
            var cache = JSON.parse(localStorage.getItem(SEEN_KEY) || '{}');
            return cache[pageUrl] || null;
        }
    };
})();
