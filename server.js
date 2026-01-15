// Импортируем необходимые модули
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const db = require('./database.js');

// Создаем экземпляр Express приложения
const app = express();
const PORT = process.env.PORT || 3000;

// Настраиваем middleware
app.use(cors()); // Разрешаем запросы с других доменов
app.use(bodyParser.json()); // Парсим JSON тела запросов
app.use(bodyParser.urlencoded({ extended: true })); // Парсим URL-encoded данные

// Раздаем статические файлы из папки public
app.use(express.static(path.join(__dirname, '../public')));

// ====================
// API РОУТЫ
// ====================

// 1. Роуты для пользователей
app.post('/api/register', (req, res) => {
    const { username, email, password } = req.body;
    
    // Простая валидация
    if (!username || !email || !password) {
        return res.status(400).json({ error: 'Все поля обязательны для заполнения' });
    }

    // Проверяем, существует ли пользователь
    db.getUserByEmail(email, (err, user) => {
        if (err) {
            return res.status(500).json({ error: 'Ошибка сервера' });
        }
        
        if (user) {
            return res.status(400).json({ error: 'Пользователь с таким email уже существует' });
        }

        // Создаем нового пользователя (в реальном приложении пароль нужно хэшировать!)
        db.createUser({ username, email, password }, (err, newUser) => {
            if (err) {
                return res.status(500).json({ error: 'Ошибка при создании пользователя' });
            }
            res.status(201).json({ 
                message: 'Пользователь успешно зарегистрирован', 
                user: newUser 
            });
        });
    });
});

app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    
    // В реальном приложении здесь должна быть проверка хэша пароля
    db.getUserByEmail(email, (err, user) => {
        if (err) {
            return res.status(500).json({ error: 'Ошибка сервера' });
        }
        
        if (!user || user.password !== password) {
            return res.status(401).json({ error: 'Неверный email или пароль' });
        }
        
        // Успешный вход (в реальном приложении здесь должен быть JWT токен)
        res.json({ 
            message: 'Вход выполнен успешно', 
            user: {
                id: user.id,
                username: user.username,
                email: user.email
            }
        });
    });
});

// 2. Роуты для проектов
app.get('/api/projects', (req, res) => {
    db.getAllProjects((err, projects) => {
        if (err) {
            return res.status(500).json({ error: 'Ошибка при получении проектов' });
        }
        res.json(projects);
    });
});

app.get('/api/projects/:id', (req, res) => {
    const projectId = req.params.id;
    
    db.getProjectById(projectId, (err, project) => {
        if (err) {
            return res.status(500).json({ error: 'Ошибка при получении проекта' });
        }
        
        if (!project) {
            return res.status(404).json({ error: 'Проект не найден' });
        }
        
        res.json(project);
    });
});

app.post('/api/projects', (req, res) => {
    const { title, description, category, budget, deadline, owner_id } = req.body;
    
    // Валидация
    if (!title || !description || !category || !owner_id) {
        return res.status(400).json({ error: 'Обязательные поля: title, description, category, owner_id' });
    }
    
    db.createProject({
        title, 
        description, 
        category, 
        budget: budget || null, 
        deadline: deadline || null, 
        owner_id
    }, (err, newProject) => {
        if (err) {
            return res.status(500).json({ error: 'Ошибка при создании проекта' });
        }
        res.status(201).json({ 
            message: 'Проект успешно создан', 
            project: newProject 
        });
    });
});

// 3. Роуты для предложений
app.post('/api/proposals', (req, res) => {
    const { project_id, user_id, content, attachment_url } = req.body;
    
    if (!project_id || !user_id || !content) {
        return res.status(400).json({ error: 'Обязательные поля: project_id, user_id, content' });
    }
    
    db.createProposal({
        project_id,
        user_id,
        content,
        attachment_url: attachment_url || null
    }, (err, newProposal) => {
        if (err) {
            return res.status(500).json({ error: 'Ошибка при создании предложения' });
        }
        res.status(201).json({ 
            message: 'Предложение успешно отправлено', 
            proposal: newProposal 
        });
    });
});

app.get('/api/projects/:id/proposals', (req, res) => {
    const projectId = req.params.id;
    
    db.getProposalsForProject(projectId, (err, proposals) => {
        if (err) {
            return res.status(500).json({ error: 'Ошибка при получении предложений' });
        }
        res.json(proposals);
    });
});

// 4. Роуты для комментариев
app.post('/api/comments', (req, res) => {
    const { project_id, user_id, content } = req.body;
    
    if (!project_id || !user_id || !content) {
        return res.status(400).json({ error: 'Обязательные поля: project_id, user_id, content' });
    }
    
    db.createComment({ project_id, user_id, content }, (err, newComment) => {
        if (err) {
            return res.status(500).json({ error: 'Ошибка при добавлении комментария' });
        }
        res.status(201).json({ 
            message: 'Комментарий успешно добавлен', 
            comment: newComment 
        });
    });
});

app.get('/api/projects/:id/comments', (req, res) => {
    const projectId = req.params.id;
    
    db.getCommentsForProject(projectId, (err, comments) => {
        if (err) {
            return res.status(500).json({ error: 'Ошибка при получении комментариев' });
        }
        res.json(comments);
    });
});

// Запускаем сервер
app.listen(PORT, () => {
    console.log(`Сервер запущен на порту ${PORT}`);
    console.log(`Откройте в браузере: http://localhost:${PORT}`);
});