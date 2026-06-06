/* =================================================================
   FriendShare — app logic
   No external libraries. State persists per-user in localStorage.
   ================================================================= */

(() => {
'use strict';

// ----------------------------------------------------------------
// Constants & seed data
// ----------------------------------------------------------------
const STORE_USERS    = 'fs_users_v2';      // { username: { passHash, salt, email, location, bio, profilePic, createdAt } }
const STORE_DATA     = 'fs_userdata_v2';   // { username: { posts, photos, friends, mood, theme } }
const STORE_SESSION  = 'fs_session_v2';    // current logged-in username
const PLACEHOLDER_PIC = generatePlaceholderAvatar();

// Sample people that populate the search/friends suggestions and online list.
// Stored in code, not localStorage — they're decorative.
const SAMPLE_PEOPLE = [
    { name: 'Sarah Chen',     city: 'Vancouver',    bio: 'Hiker. Coffee snob.',          online: true  },
    { name: 'Marcus Webb',    city: 'Toronto',      bio: 'Vinyl collector. Dad of 2.',   online: true  },
    { name: 'Aaliyah Khan',   city: 'Calgary',      bio: 'Photography & golden hour.',   online: false },
    { name: 'Diego Romero',   city: 'Montreal',     bio: 'Bakes bread on weekends.',     online: true  },
    { name: 'Jin Park',       city: 'Ottawa',       bio: 'Indie game dev.',              online: false },
    { name: 'Elena Volkov',   city: 'Halifax',      bio: 'Sailing & sci-fi books.',      online: true  },
    { name: 'Tomás Rivera',   city: 'Edmonton',     bio: 'Cyclist. Cat enthusiast.',     online: false },
    { name: 'Priya Sharma',   city: 'Winnipeg',     bio: 'Watercolor painter.',          online: true  }
];

const SAMPLE_GROUPS = [
    { name: 'Vinyl Collectors Canada',  members: 1247, banner: 'linear-gradient(135deg, #fb8500, #ffb703)' },
    { name: 'Trail Runners Ottawa',     members: 432,  banner: 'linear-gradient(135deg, #2a9d8f, #264653)' },
    { name: 'Cozy Bookworms',           members: 892,  banner: 'linear-gradient(135deg, #e76f51, #f4a261)' },
    { name: 'Sourdough Sundays',        members: 2103, banner: 'linear-gradient(135deg, #8e7cc3, #c5b9e8)' },
    { name: 'Film Photography 35mm',    members: 567,  banner: 'linear-gradient(135deg, #1565c0, #5fa8e0)' },
    { name: 'Indie Game Devs',          members: 1834, banner: 'linear-gradient(135deg, #ef476f, #ffd166)' }
];

const SAMPLE_POSTS = [
    { author: 'Sarah Chen',   time: '2h ago',    body: 'Just got back from Banff! 🏔️ The Lake Louise hike was unreal — turquoise water, mountain reflections, the works. Highly recommend going midweek to skip the crowds.' },
    { author: 'Marcus Webb',  time: '5h ago',    body: 'Vinyl Sunday. Today: Miles Davis - Kind of Blue. Fight me on a better Sunday morning record.' },
    { author: 'Diego Romero', time: 'yesterday', body: 'New sourdough recipe — 80% hydration, 12hr cold ferment. The crumb on this one 😍' }
];

// ----------------------------------------------------------------
// State (in memory)
// ----------------------------------------------------------------
let currentUser = null;       // username string
let userData    = null;       // current user's data object
let activeSection = 'home';

// ----------------------------------------------------------------
// Utilities
// ----------------------------------------------------------------
function $(sel, root = document) { return root.querySelector(sel); }
function $$(sel, root = document) { return [...root.querySelectorAll(sel)]; }

function generatePlaceholderAvatar() {
    // Simple inline SVG so we never depend on an external image
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
        <rect width="200" height="200" fill="#1565c0"/>
        <circle cx="100" cy="80" r="34" fill="#ffb703"/>
        <ellipse cx="100" cy="170" rx="58" ry="42" fill="#ffb703"/>
    </svg>`;
    return 'data:image/svg+xml;base64,' + btoa(svg);
}

function escapeHTML(str) {
    return String(str ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
}

async function hashPassword(password, salt) {
    const enc = new TextEncoder();
    const data = enc.encode(password + ':' + salt);
    const buf = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function randomSalt() {
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    return [...arr].map(b => b.toString(16).padStart(2, '0')).join('');
}

function loadJSON(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
        console.error(`[FriendShare] Failed to load "${key}" from storage:`, e);
        return fallback;
    }
}

function saveJSON(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (e) {
        console.error(`[FriendShare] Failed to save "${key}" to storage:`, e);
        if (e && e.name === 'QuotaExceededError') {
            toast('Storage full — try removing some photos.', 4000);
        } else {
            toast('Could not save data. Changes may be lost.', 3000);
        }
        return false;
    }
}

function toast(msg, duration = 2200) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('show'), duration);
}

function relativeTime(ts) {
    const diff = Date.now() - ts;
    const min = Math.floor(diff / 60000);
    if (min < 1)   return 'Just now';
    if (min < 60)  return `${min}m ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24)   return `${hr}h ago`;
    const d = Math.floor(hr / 24);
    if (d < 7)     return `${d}d ago`;
    return new Date(ts).toLocaleDateString();
}

function getInitials(name) {
    return name.split(/\s+/).map(s => s[0]).join('').slice(0, 2).toUpperCase();
}

// ----------------------------------------------------------------
// Persistence helpers (per-user)
// ----------------------------------------------------------------
function blankUserData() {
    return { posts: [], photos: [], friends: [], mood: null, theme: 'light', bio: '' };
}

function loadUserData(username) {
    const all = loadJSON(STORE_DATA, {});
    return all[username] || blankUserData();
}

function saveUserData(username, data) {
    const all = loadJSON(STORE_DATA, {});
    all[username] = data;
    return saveJSON(STORE_DATA, all);
}

function persist() {
    if (currentUser && userData) {
        if (!saveUserData(currentUser, userData)) {
            console.warn('[FriendShare] Failed to persist user data for:', currentUser);
        }
    }
}

// ----------------------------------------------------------------
// Auth
// ----------------------------------------------------------------
async function register(ev) {
    ev.preventDefault();
    const username = $('#reg-username').value.trim();
    const email    = $('#reg-email').value.trim();
    const location = $('#reg-location').value.trim();
    const pass     = $('#reg-pass').value;
    const pass2    = $('#reg-pass2').value;
    const errEl    = $('#reg-error');
    errEl.textContent = '';

    if (username.length < 3 || username.length > 20) {
        return (errEl.textContent = 'Username must be 3–20 characters.');
    }
    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
        return (errEl.textContent = 'Username can only contain letters, numbers, and underscores.');
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
        return (errEl.textContent = 'Please enter a valid email.');
    }
    if (pass.length < 6) {
        return (errEl.textContent = 'Password must be at least 6 characters.');
    }
    if (pass !== pass2) {
        return (errEl.textContent = 'Passwords do not match.');
    }

    const users = loadJSON(STORE_USERS, {});
    if (users[username.toLowerCase()]) {
        return (errEl.textContent = 'That username is already taken.');
    }

    let salt, passHash;
    try {
        salt = randomSalt();
        passHash = await hashPassword(pass, salt);
    } catch (e) {
        console.error('[FriendShare] Crypto API failure during registration:', e);
        return (errEl.textContent = 'Your browser does not support secure password hashing. Please use a modern browser.');
    }

    users[username.toLowerCase()] = {
        username, salt, passHash, email, location,
        profilePic: PLACEHOLDER_PIC,
        createdAt: Date.now()
    };

    if (!saveJSON(STORE_USERS, users)) {
        return (errEl.textContent = 'Could not save account — storage may be full.');
    }
    if (!saveUserData(username, blankUserData())) {
        return (errEl.textContent = 'Account created but failed to initialize data. Please try logging in.');
    }

    hideRegister();
    toast(`Welcome, ${username}! Account created.`);
    $('#login-user').value = username;
    $('#login-pass').value = '';
    $('#login-pass').focus();
}

async function login(ev) {
    ev.preventDefault();
    const inputUser = $('#login-user').value.trim();
    const inputPass = $('#login-pass').value;
    const errEl     = $('#login-error');
    errEl.textContent = '';

    // Demo account shortcut
    if (inputUser.toLowerCase() === 'demo' && inputPass === 'demo') {
        ensureDemoAccount();
        return doLogin('demo');
    }

    const users = loadJSON(STORE_USERS, {});
    const account = users[inputUser.toLowerCase()];
    if (!account) {
        errEl.textContent = 'No account found with that username.';
        return;
    }

    let hash;
    try {
        hash = await hashPassword(inputPass, account.salt);
    } catch (e) {
        console.error('[FriendShare] Crypto API failure during login:', e);
        errEl.textContent = 'Login failed — your browser does not support secure password verification.';
        return;
    }

    if (hash !== account.passHash) {
        errEl.textContent = 'Wrong username or password.';
        return;
    }
    doLogin(account.username);
}

function doLogin(username) {
    currentUser = username;
    userData = loadUserData(username);
    try {
        localStorage.setItem(STORE_SESSION, username);
    } catch (e) {
        console.error('[FriendShare] Could not persist session:', e);
    }

    // Restore theme preference
    document.documentElement.setAttribute('data-theme', userData.theme || 'light');
    updateThemeIcon();

    // Hide landing, show app
    $('#landing').hidden = true;
    $('#main-header').hidden = false;
    $('#main-site').hidden = false;

    const users = loadJSON(STORE_USERS, {});
    const account = users[username.toLowerCase()];

    $('#current-user').textContent = username;
    $('#profile-name').textContent = username;
    $('#profile-pic').src = (account && account.profilePic) || PLACEHOLDER_PIC;
    updateProfileMeta();
    updateBio();
    renderOnlineFriends();
    renderMood();
    showSection('home');
}

function logout() {
    if (!confirm('Sign out of FriendShare?')) return;
    persist();
    currentUser = null;
    userData = null;
    try {
        localStorage.removeItem(STORE_SESSION);
    } catch (e) {
        console.error('[FriendShare] Could not clear session:', e);
    }
    $('#main-header').hidden = true;
    $('#main-site').hidden = true;
    $('#landing').hidden = false;
    $('#login-user').value = '';
    $('#login-pass').value = '';
    $('#login-error').textContent = '';
    document.documentElement.setAttribute('data-theme', 'light');
}

function ensureDemoAccount() {
    const users = loadJSON(STORE_USERS, {});
    if (users['demo']) return;
    // Build a non-async demo account (no real password security needed)
    users['demo'] = {
        username: 'demo', salt: 'demo', passHash: 'demo',
        email: 'demo@friendshare.example',
        location: 'Ottawa',
        profilePic: PLACEHOLDER_PIC,
        createdAt: Date.now()
    };
    if (!saveJSON(STORE_USERS, users)) {
        console.warn('[FriendShare] Could not persist demo account to storage.');
        return;
    }
    const data = blankUserData();
    data.bio = 'Just exploring FriendShare! 🌟';
    data.posts = [
        { id: 'd1', body: 'Just signed up — this place feels so cozy 🌿', ts: Date.now() - 1000 * 60 * 30, likes: 4, liked: false },
        { id: 'd2', body: 'Anyone have good book recs for the weekend?', ts: Date.now() - 1000 * 60 * 60 * 5, likes: 2, liked: true }
    ];
    data.friends = ['Sarah Chen', 'Marcus Webb', 'Diego Romero'];
    if (!saveUserData('demo', data)) {
        console.warn('[FriendShare] Demo account created but user data could not be saved.');
    }
}

function showRegister() { $('#register-screen').hidden = false; setTimeout(() => $('#reg-username').focus(), 50); }
function hideRegister() {
    $('#register-screen').hidden = true;
    $('#register-form').reset();
    $('#reg-error').textContent = '';
}

// ----------------------------------------------------------------
// Section routing
// ----------------------------------------------------------------
function showSection(section) {
    activeSection = section;
    $$('.navlink').forEach(a => a.classList.toggle('active', a.dataset.nav === section));

    const renderers = {
        home:    renderHome,
        friends: renderFriends,
        photos:  renderPhotos,
        groups:  renderGroups,
        search:  renderSearch
    };
    (renderers[section] || renderHome)();
}

// ----------------------------------------------------------------
// Home feed
// ----------------------------------------------------------------
function renderHome() {
    const main = $('#main-content');
    main.innerHTML = `
        <h2>Welcome back, ${escapeHTML(currentUser)} 👋</h2>
        <div class="compose">
            <textarea id="compose-text" placeholder="What's on your mind, ${escapeHTML(currentUser)}?" maxlength="500"></textarea>
            <div class="compose__actions">
                <span class="compose__hint"><span id="compose-count">0</span> / 500</span>
                <button class="btn btn--primary btn--small" id="compose-post" style="width:auto;">Post</button>
            </div>
        </div>
        <div id="posts"></div>
    `;
    $('#compose-text').addEventListener('input', e => {
        $('#compose-count').textContent = e.target.value.length;
    });
    $('#compose-post').addEventListener('click', postStatus);
    $('#compose-text').addEventListener('keydown', e => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') postStatus();
    });
    renderPosts();
}

function renderPosts() {
    const wrap = $('#posts');
    if (!wrap) return;

    const userPosts = (userData.posts || []).map(p => ({
        ...p, author: currentUser, mine: true
    }));
    const samplePosts = SAMPLE_POSTS.map((p, i) => ({
        id: 's' + i, ...p, mine: false, ts: null, likes: 0, liked: false
    }));
    const all = [...userPosts, ...samplePosts];

    if (all.length === 0) {
        wrap.innerHTML = `<div class="empty"><div class="empty__icon">💭</div><h3>Nothing here yet</h3><p>Share what's on your mind to get started!</p></div>`;
        return;
    }

    wrap.innerHTML = all.map(p => `
        <article class="post" data-id="${escapeHTML(p.id)}">
            <header class="post__head">
                <div class="post__avatar">${getInitials(p.author)}</div>
                <div>
                    <div class="post__author">${escapeHTML(p.author)}</div>
                    <div class="post__time">${escapeHTML(p.time || relativeTime(p.ts))}</div>
                </div>
            </header>
            <div class="post__body">${escapeHTML(p.body)}</div>
            <footer class="post__actions">
                <button class="post__action post__action--like ${p.liked ? 'liked' : ''}" data-action="like">
                    ${p.likes || 0} ${p.likes === 1 ? 'like' : 'likes'}
                </button>
                <button class="post__action" data-action="comment">💬 Comment</button>
                <button class="post__action" data-action="share">↗️ Share</button>
                ${p.mine ? `<button class="post__action post__delete" data-action="delete">Delete</button>` : ''}
            </footer>
        </article>
    `).join('');

    // Wire actions
    $$('.post', wrap).forEach(el => {
        const id = el.dataset.id;
        el.addEventListener('click', e => {
            const action = e.target.dataset.action;
            if (!action) return;
            if (action === 'like')    return likePost(id);
            if (action === 'comment') return toast('Comments coming soon!');
            if (action === 'share')   return toast('Share link copied to clipboard!');
            if (action === 'delete')  return deletePost(id);
        });
    });
}

function postStatus() {
    const ta = $('#compose-text');
    if (!ta) return;
    const text = ta.value.trim();
    if (!text) { toast('Write something first!'); return; }

    userData.posts.unshift({
        id: 'p_' + Date.now(),
        body: text,
        ts: Date.now(),
        likes: 0,
        liked: false
    });
    persist();
    ta.value = '';
    $('#compose-count').textContent = '0';
    renderPosts();
    toast('Posted!');
}

function likePost(id) {
    const post = userData.posts.find(p => p.id === id);
    if (!post) {
        // Sample post — just give a nice toast
        toast('Liked!');
        return;
    }
    post.liked = !post.liked;
    post.likes = (post.likes || 0) + (post.liked ? 1 : -1);
    if (post.likes < 0) post.likes = 0;
    persist();
    renderPosts();
}

function deletePost(id) {
    if (!confirm('Delete this post?')) return;
    userData.posts = userData.posts.filter(p => p.id !== id);
    persist();
    renderPosts();
    toast('Post deleted.');
}

// ----------------------------------------------------------------
// Friends
// ----------------------------------------------------------------
function renderFriends() {
    const main = $('#main-content');
    const friends = userData.friends || [];

    main.innerHTML = `
        <h2>My Friends (${friends.length})</h2>
        ${friends.length === 0 ? `
            <div class="empty">
                <div class="empty__icon">😊</div>
                <h3>You haven't added any friends yet</h3>
                <p>Use the Search tab to find people to connect with.</p>
                <button class="btn btn--primary btn--small" id="go-search" style="width:auto;margin-top:14px;">Find Friends</button>
            </div>
        ` : `
            <div class="people-grid">
                ${friends.map(name => {
                    const person = SAMPLE_PEOPLE.find(p => p.name === name) || { name, city: 'Unknown', bio: '' };
                    return personCard(person, true);
                }).join('')}
            </div>
        `}
    `;
    if ($('#go-search')) $('#go-search').addEventListener('click', () => showSection('search'));
    wirePersonCards(main);
}

function personCard(person, isFriend) {
    return `
        <div class="person" data-name="${escapeHTML(person.name)}">
            <div class="person__avatar">${getInitials(person.name)}</div>
            <h3 class="person__name">${escapeHTML(person.name)}</h3>
            <p class="person__meta">${escapeHTML(person.city)}${person.bio ? ' • ' + escapeHTML(person.bio) : ''}</p>
            <button class="btn ${isFriend ? 'btn--ghost' : 'btn--primary'} btn--small" data-friend-action="${isFriend ? 'remove' : 'add'}" style="width:100%;">
                ${isFriend ? 'Remove Friend' : '＋ Add Friend'}
            </button>
        </div>
    `;
}

function wirePersonCards(root) {
    $$('.person', root).forEach(el => {
        const btn = el.querySelector('[data-friend-action]');
        if (!btn) return;
        btn.addEventListener('click', () => {
            const name = el.dataset.name;
            const action = btn.dataset.friendAction;
            if (action === 'add') addFriend(name);
            else removeFriend(name);
        });
    });
}

function addFriend(name) {
    if (!userData.friends.includes(name)) {
        userData.friends.push(name);
        persist();
        toast(`${name} added to friends!`);
        updateProfileMeta();
        renderOnlineFriends();
    }
    showSection(activeSection); // re-render current section
}

function removeFriend(name) {
    userData.friends = userData.friends.filter(f => f !== name);
    persist();
    toast(`${name} removed.`);
    updateProfileMeta();
    renderOnlineFriends();
    showSection(activeSection);
}

// ----------------------------------------------------------------
// Photos
// ----------------------------------------------------------------
function renderPhotos() {
    const main = $('#main-content');
    main.innerHTML = `
        <div class="photos-toolbar">
            <h2 style="margin:0;flex:1;">My Photos (${userData.photos.length})</h2>
            <button class="btn btn--accent btn--small" id="upload-trigger" style="width:auto;">📤 Upload Photo</button>
        </div>
        <div id="photo-grid" class="photo-grid"></div>
    `;
    $('#upload-trigger').addEventListener('click', () => $('#photo-upload').click());
    renderPhotoGrid();
}

function renderPhotoGrid() {
    const grid = $('#photo-grid');
    if (!grid) return;
    if (userData.photos.length === 0) {
        grid.innerHTML = `<div class="empty"><div class="empty__icon">📷</div><h3>No photos yet</h3><p>Upload your first photo to get started.</p></div>`;
        return;
    }
    grid.innerHTML = userData.photos.map((src, i) => `
        <div class="photo-item" data-i="${i}">
            <img src="${src}" alt="Photo ${i + 1}" loading="lazy">
            <button class="photo-item__remove" data-remove="${i}" aria-label="Delete photo">×</button>
        </div>
    `).join('');

    $$('.photo-item', grid).forEach(el => {
        el.addEventListener('click', e => {
            if (e.target.dataset.remove !== undefined) {
                e.stopPropagation();
                deletePhoto(parseInt(e.target.dataset.remove));
            } else {
                openLightbox(userData.photos[parseInt(el.dataset.i)]);
            }
        });
    });
}

function deletePhoto(i) {
    if (!confirm('Delete this photo?')) return;
    userData.photos.splice(i, 1);
    persist();
    renderPhotoGrid();
    updateProfileMeta();
    toast('Photo deleted.');
}

function openLightbox(src) {
    const lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.innerHTML = `<img src="${src}" alt="">`;
    lb.addEventListener('click', () => lb.remove());
    document.addEventListener('keydown', function esc(e) {
        if (e.key === 'Escape') { lb.remove(); document.removeEventListener('keydown', esc); }
    });
    document.body.appendChild(lb);
}

// Resize images before storing them so we don't blow out localStorage
function resizeImage(file, maxDim = 1200, quality = 0.82) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = e => {
            const img = new Image();
            img.onload = () => {
                let { width, height } = img;
                if (width > maxDim || height > maxDim) {
                    if (width > height) {
                        height = Math.round(height * maxDim / width);
                        width = maxDim;
                    } else {
                        width = Math.round(width * maxDim / height);
                        height = maxDim;
                    }
                }
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    reject(new Error('Could not create canvas 2D context'));
                    return;
                }
                ctx.drawImage(img, 0, 0, width, height);
                resolve(canvas.toDataURL('image/jpeg', quality));
            };
            img.onerror = () => reject(new Error('Image failed to decode — file may be corrupted'));
            img.src = e.target.result;
        };
        reader.onerror = () => reject(new Error('Could not read file — it may be inaccessible'));
        reader.readAsDataURL(file);
    });
}

async function handlePhotoUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
        toast('Please choose an image file.'); return;
    }
    try {
        const dataUrl = await resizeImage(file, 1200, 0.82);
        userData.photos.unshift(dataUrl);
        persist();
        renderPhotoGrid();
        updateProfileMeta();
        toast('Photo uploaded!');
    } catch (err) {
        console.error('[FriendShare] Photo upload failed:', err);
        toast('Could not process that image. It may be corrupted or unsupported.');
    } finally {
        e.target.value = ''; // allow same file again
    }
}

async function handleProfileUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
        toast('Please choose an image file.'); return;
    }
    try {
        const dataUrl = await resizeImage(file, 400, 0.85);
        $('#profile-pic').src = dataUrl;
        const users = loadJSON(STORE_USERS, {});
        if (users[currentUser.toLowerCase()]) {
            users[currentUser.toLowerCase()].profilePic = dataUrl;
            if (!saveJSON(STORE_USERS, users)) {
                toast('Profile picture shown but could not be saved permanently.');
                return;
            }
        }
        toast('Profile picture updated!');
    } catch (err) {
        console.error('[FriendShare] Profile picture upload failed:', err);
        toast('Could not process that image. It may be corrupted or unsupported.');
    } finally {
        e.target.value = '';
    }
}

// ----------------------------------------------------------------
// Groups
// ----------------------------------------------------------------
function renderGroups() {
    $('#main-content').innerHTML = `
        <h2>Discover Groups</h2>
        <p style="color:var(--text-muted); margin: -10px 0 18px;">Find communities of people who share your interests.</p>
        <div class="group-grid">
            ${SAMPLE_GROUPS.map(g => `
                <div class="group-card" data-name="${escapeHTML(g.name)}">
                    <div class="group-card__banner" style="background: ${g.banner};"></div>
                    <div class="group-card__body">
                        <h3 class="group-card__title">${escapeHTML(g.name)}</h3>
                        <p class="group-card__meta">${g.members.toLocaleString()} members</p>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
    $$('.group-card').forEach(el => {
        el.addEventListener('click', () => toast(`Joined "${el.dataset.name}"! (demo)`));
    });
}

// ----------------------------------------------------------------
// Search
// ----------------------------------------------------------------
function renderSearch() {
    const main = $('#main-content');
    main.innerHTML = `
        <h2>Find Friends</h2>
        <div class="search-bar">
            <input type="search" id="search-input" placeholder="Search by name or city…" autofocus>
        </div>
        <div id="search-results"></div>
    `;
    $('#search-input').addEventListener('input', e => doSearch(e.target.value));
    doSearch(''); // initial
}

function doSearch(query) {
    const q = query.trim().toLowerCase();
    const results = SAMPLE_PEOPLE.filter(p =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.bio.toLowerCase().includes(q)
    );
    const wrap = $('#search-results');
    if (results.length === 0) {
        wrap.innerHTML = `<div class="empty"><div class="empty__icon">🔍</div><h3>No matches</h3><p>Try a different search term.</p></div>`;
        return;
    }
    wrap.innerHTML = `<div class="people-grid">${
        results.map(p => personCard(p, userData.friends.includes(p.name))).join('')
    }</div>`;
    wirePersonCards(wrap);
}

// ----------------------------------------------------------------
// Sidebar widgets
// ----------------------------------------------------------------
function updateProfileMeta() {
    $('#profile-meta').textContent =
        `${userData.friends.length} ${userData.friends.length === 1 ? 'Friend' : 'Friends'} • ` +
        `${userData.photos.length} ${userData.photos.length === 1 ? 'Photo' : 'Photos'}`;
}

function updateBio() {
    $('#profile-bio').textContent = userData.bio || 'Welcome to FriendShare! Click below to add a bio.';
}

function editBio() {
    const newBio = prompt('Tell people about yourself (max 140 chars):', userData.bio || '');
    if (newBio === null) return;
    userData.bio = newBio.slice(0, 140);
    persist();
    updateBio();
    toast('Bio updated!');
}

function renderOnlineFriends() {
    const friends = userData.friends || [];
    const online = SAMPLE_PEOPLE.filter(p => p.online && friends.includes(p.name));
    $('#online-count').textContent = online.length;

    const list = $('#online-friends');
    if (online.length === 0) {
        list.innerHTML = `<li style="color:var(--text-muted); font-size:13px;">${friends.length === 0 ? 'Add some friends to see who\'s online!' : 'No friends online right now.'}</li>`;
    } else {
        list.innerHTML = online.map(p => `
            <li>
                <div class="avatar">${getInitials(p.name)}</div>
                <div>
                    <div style="font-weight:600;">${escapeHTML(p.name)}</div>
                    <div style="color:var(--text-muted); font-size:12px;">${escapeHTML(p.city)}</div>
                </div>
            </li>
        `).join('');
    }
}

function renderMood() {
    const grid = $('#mood-grid');
    $$('button', grid).forEach(b => {
        b.classList.toggle('active', b.dataset.mood === userData.mood);
        b.onclick = () => {
            userData.mood = userData.mood === b.dataset.mood ? null : b.dataset.mood;
            persist();
            renderMood();
            if (userData.mood) toast(`Mood set to ${userData.mood}`);
        };
    });
}

// ----------------------------------------------------------------
// Theme
// ----------------------------------------------------------------
function toggleTheme() {
    const next = (document.documentElement.getAttribute('data-theme') || 'light') === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    if (userData) { userData.theme = next; persist(); }
    updateThemeIcon();
}

function updateThemeIcon() {
    const t = document.documentElement.getAttribute('data-theme') || 'light';
    $('#theme-toggle').textContent = t === 'dark' ? '☀️' : '🌙';
}

// ----------------------------------------------------------------
// Wire up everything
// ----------------------------------------------------------------
function init() {
    // Auth forms
    $('#login-form').addEventListener('submit', login);
    $('#register-form').addEventListener('submit', register);
    $('#show-register').addEventListener('click', showRegister);
    $$('[data-close-modal]').forEach(el => el.addEventListener('click', hideRegister));

    // Appbar
    $('#logout-btn').addEventListener('click', logout);
    $('#theme-toggle').addEventListener('click', toggleTheme);
    $$('.navlink, [data-nav]').forEach(a => {
        a.addEventListener('click', () => showSection(a.dataset.nav));
        a.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); showSection(a.dataset.nav); }
        });
    });

    // Profile
    $('#change-pic').addEventListener('click', () => $('#profile-upload').click());
    $('#edit-bio').addEventListener('click', editBio);

    // File inputs
    $('#photo-upload').addEventListener('change', handlePhotoUpload);
    $('#profile-upload').addEventListener('change', handleProfileUpload);

    // Escape closes register modal
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && !$('#register-screen').hidden) hideRegister();
    });

    // Auto-login if session exists
    let session;
    try {
        session = localStorage.getItem(STORE_SESSION);
    } catch (e) {
        console.error('[FriendShare] Could not read session from storage:', e);
    }
    if (session) {
        const users = loadJSON(STORE_USERS, {});
        if (users[session.toLowerCase()]) {
            doLogin(users[session.toLowerCase()].username);
            return;
        }
        // Stale session — referenced user no longer exists
        console.warn('[FriendShare] Stale session for user:', session);
        try { localStorage.removeItem(STORE_SESSION); } catch (_) { /* best-effort cleanup */ }
    }
    // Otherwise put cursor in username field
    $('#login-user').focus();
}

// Go!
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

})();
