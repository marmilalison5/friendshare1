/* =================================================================
   FriendShare — shared utilities
   Pure functions used by both the app and the test suite.
   In the browser these attach to `window.FriendShareUtils`.
   In Node / Vitest they are available as ES module exports.
   ================================================================= */

// ----------------------------------------------------------------
// Constants & seed data
// ----------------------------------------------------------------
const STORE_USERS   = 'fs_users_v2';
const STORE_DATA    = 'fs_userdata_v2';
const STORE_SESSION = 'fs_session_v2';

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
// Pure utility functions
// ----------------------------------------------------------------
function generatePlaceholderAvatar() {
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

function randomSalt() {
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    return [...arr].map(b => b.toString(16).padStart(2, '0')).join('');
}

async function hashPassword(password, salt) {
    const enc = new TextEncoder();
    const data = enc.encode(password + ':' + salt);
    const buf = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

// ----------------------------------------------------------------
// Storage helpers
// ----------------------------------------------------------------
function loadJSON(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    } catch {
        return fallback;
    }
}

function saveJSON(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (e) {
        if (e && e.name === 'QuotaExceededError') {
            return false;
        }
        return false;
    }
}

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

// ----------------------------------------------------------------
// Validation helpers (extracted from register/login logic)
// ----------------------------------------------------------------
function validateUsername(username) {
    if (username.length < 3 || username.length > 20) {
        return 'Username must be 3–20 characters.';
    }
    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
        return 'Username can only contain letters, numbers, and underscores.';
    }
    return null;
}

function validateEmail(email) {
    if (!/^\S+@\S+\.\S+$/.test(email)) {
        return 'Please enter a valid email.';
    }
    return null;
}

function validatePassword(pass) {
    if (pass.length < 6) {
        return 'Password must be at least 6 characters.';
    }
    return null;
}

function validatePasswordMatch(pass, pass2) {
    if (pass !== pass2) {
        return 'Passwords do not match.';
    }
    return null;
}

// ----------------------------------------------------------------
// Search logic (pure — no DOM)
// ----------------------------------------------------------------
function filterPeople(query, people) {
    const q = query.trim().toLowerCase();
    return people.filter(p =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.bio.toLowerCase().includes(q)
    );
}

// ----------------------------------------------------------------
// Post helpers (pure — no DOM)
// ----------------------------------------------------------------
function createPost(text) {
    return {
        id: 'p_' + Date.now(),
        body: text,
        ts: Date.now(),
        likes: 0,
        liked: false
    };
}

function toggleLike(post) {
    const liked = !post.liked;
    let likes = (post.likes || 0) + (liked ? 1 : -1);
    if (likes < 0) likes = 0;
    return { ...post, liked, likes };
}

// ----------------------------------------------------------------
// Friend helpers (pure — no DOM)
// ----------------------------------------------------------------
function addFriendToList(friends, name) {
    if (friends.includes(name)) return friends;
    return [...friends, name];
}

function removeFriendFromList(friends, name) {
    return friends.filter(f => f !== name);
}

function getOnlineFriends(friends, samplePeople) {
    return samplePeople.filter(p => p.online && friends.includes(p.name));
}

// ----------------------------------------------------------------
// Export
// ----------------------------------------------------------------
const FriendShareUtils = {
    // Constants
    STORE_USERS, STORE_DATA, STORE_SESSION,
    SAMPLE_PEOPLE, SAMPLE_GROUPS, SAMPLE_POSTS,
    // Utilities
    generatePlaceholderAvatar, escapeHTML, relativeTime, getInitials,
    randomSalt, hashPassword,
    // Storage
    loadJSON, saveJSON, blankUserData, loadUserData, saveUserData,
    // Validation
    validateUsername, validateEmail, validatePassword, validatePasswordMatch,
    // Search
    filterPeople,
    // Posts
    createPost, toggleLike,
    // Friends
    addFriendToList, removeFriendFromList, getOnlineFriends,
};

// Browser: attach to window
if (typeof window !== 'undefined' && typeof module === 'undefined') {
    window.FriendShareUtils = FriendShareUtils;
}

// Node / Vitest: ES module export
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FriendShareUtils;
}
