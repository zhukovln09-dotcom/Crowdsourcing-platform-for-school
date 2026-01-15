// Импортируем необходимые модули
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Создаем подключение к базе данных
const db = new sqlite3.Database(path.join(__dirname, 'crowdsourcing.db'), (err) => {
    if (err) {
        console.error('Ошибка подключения к базе данных:', err.message);
    } else {
        console.log('Подключение к SQLite базе данных установлено');
        initDatabase();
    }
});

// Инициализация таблиц
function initDatabase() {
    // Таблица пользователей
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Таблица проектов (краудсорсинговых задач)
    db.run(`CREATE TABLE IF NOT EXISTS projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        category TEXT NOT NULL,
        budget REAL,
        deadline DATE,
        owner_id INTEGER NOT NULL,
        status TEXT DEFAULT 'active',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (owner_id) REFERENCES users(id)
    )`);

    // Таблица предложений (решений от пользователей)
    db.run(`CREATE TABLE IF NOT EXISTS proposals (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        content TEXT NOT NULL,
        attachment_url TEXT,
        status TEXT DEFAULT 'pending',
        submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (project_id) REFERENCES projects(id),
        FOREIGN KEY (user_id) REFERENCES users(id)
    )`);

    // Таблица комментариев
    db.run(`CREATE TABLE IF NOT EXISTS comments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        content TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (project_id) REFERENCES projects(id),
        FOREIGN KEY (user_id) REFERENCES users(id)
    )`);

    console.log('Таблицы базы данных готовы к использованию');
}

// Экспортируем функции для работы с базой данных
module.exports = {
    // Работа с пользователями
    createUser: (userData, callback) => {
        const { username, email, password } = userData;
        db.run(
            'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
            [username, email, password],
            function(err) {
                callback(err, { id: this.lastID, username, email });
            }
        );
    },

    getUserByEmail: (email, callback) => {
        db.get('SELECT * FROM users WHERE email = ?', [email], callback);
    },

    // Работа с проектами
    createProject: (projectData, callback) => {
        const { title, description, category, budget, deadline, owner_id } = projectData;
        db.run(
            `INSERT INTO projects (title, description, category, budget, deadline, owner_id) 
             VALUES (?, ?, ?, ?, ?, ?)`,
            [title, description, category, budget, deadline, owner_id],
            function(err) {
                callback(err, { id: this.lastID, ...projectData });
            }
        );
    },

    getAllProjects: (callback) => {
        db.all(
            `SELECT p.*, u.username as owner_name 
             FROM projects p 
             JOIN users u ON p.owner_id = u.id 
             WHERE status = 'active'
             ORDER BY created_at DESC`,
            callback
        );
    },

    getProjectById: (id, callback) => {
        db.get(
            `SELECT p.*, u.username as owner_name 
             FROM projects p 
             JOIN users u ON p.owner_id = u.id 
             WHERE p.id = ?`,
            [id],
            callback
        );
    },

    // Работа с предложениями
    createProposal: (proposalData, callback) => {
        const { project_id, user_id, content, attachment_url } = proposalData;
        db.run(
            `INSERT INTO proposals (project_id, user_id, content, attachment_url) 
             VALUES (?, ?, ?, ?)`,
            [project_id, user_id, content, attachment_url],
            function(err) {
                callback(err, { id: this.lastID, ...proposalData });
            }
        );
    },

    getProposalsForProject: (projectId, callback) => {
        db.all(
            `SELECT pr.*, u.username as author_name 
             FROM proposals pr 
             JOIN users u ON pr.user_id = u.id 
             WHERE project_id = ? 
             ORDER BY submitted_at DESC`,
            [projectId],
            callback
        );
    },

    // Работа с комментариями
    createComment: (commentData, callback) => {
        const { project_id, user_id, content } = commentData;
        db.run(
            'INSERT INTO comments (project_id, user_id, content) VALUES (?, ?, ?)',
            [project_id, user_id, content],
            function(err) {
                callback(err, { id: this.lastID, ...commentData });
            }
        );
    },

    getCommentsForProject: (projectId, callback) => {
        db.all(
            `SELECT c.*, u.username as author_name 
             FROM comments c 
             JOIN users u ON c.user_id = u.id 
             WHERE project_id = ? 
             ORDER BY created_at ASC`,
            [projectId],
            callback
        );
    }
};