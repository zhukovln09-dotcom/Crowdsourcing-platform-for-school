// Основной JavaScript файл для фронтенда

// Глобальные переменные
let currentUser = null;
let currentView = 'welcome';

// DOM элементы
const sections = {
    welcome: document.getElementById('welcome-section'),
    projects: document.getElementById('projects-section'),
    create: document.getElementById('create-project-section'),
    projectDetail: document.getElementById('project-detail-section')
};

const modals = {
    login: document.getElementById('login-modal'),
    register: document.getElementById('register-modal')
};

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', function() {
    // Загружаем проекты при загрузке страницы
    loadProjects();
    
    // Проверяем, есть ли сохраненный пользователь в localStorage
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        updateAuthUI();
    }
    
    // Настраиваем обработчики событий
    setupEventListeners();
});

// Настройка обработчиков событий
function setupEventListeners() {
    // Навигация
    document.getElementById('home-link').addEventListener('click', () => showSection('welcome'));
    document.getElementById('projects-link').addEventListener('click', () => {
        loadProjects();
        showSection('projects');
    });
    document.getElementById('create-link').addEventListener('click', () => showSection('create'));
    document.getElementById('get-started-btn').addEventListener('click', () => showSection('projects'));
    document.getElementById('back-to-projects').addEventListener('click', () => showSection('projects'));
    document.getElementById('refresh-projects').addEventListener('click', loadProjects);
    
    // Формы
    document.getElementById('project-form').addEventListener('submit', createProject);
    document.getElementById('proposal-form').addEventListener('submit', createProposal);
    
    // Авторизация
    document.getElementById('login-btn').addEventListener('click', () => showModal('login'));
    document.getElementById('register-btn').addEventListener('click', () => showModal('register'));
    document.getElementById('logout-btn').addEventListener('click', logout);
    document.getElementById('login-form').addEventListener('submit', login);
    document.getElementById('register-form').addEventListener('submit', register);
    
    // Закрытие модальных окон
    document.querySelectorAll('.close-modal').forEach(closeBtn => {
        closeBtn.addEventListener('click', () => {
            Object.values(modals).forEach(modal => modal.style.display = 'none');
        });
    });
    
    // Закрытие модальных окон при клике вне их
    window.addEventListener('click', (event) => {
        Object.values(modals).forEach(modal => {
            if (event.target === modal) {
                modal.style.display = 'none';
            }
        });
    });
}

// Показать/скрыть секции
function showSection(sectionName) {
    // Скрываем все секции
    Object.values(sections).forEach(section => {
        section.style.display = 'none';
    });
    
    // Показываем нужную секцию
    sections[sectionName].style.display = 'block';
    currentView = sectionName;
    
    // Если пользователь не авторизован и пытается создать проект, показываем окно входа
    if (sectionName === 'create' && !currentUser) {
        showModal('login');
        showSection('projects');
    }
}

// Показать модальное окно
function showModal(modalName) {
    modals[modalName].style.display = 'flex';
}

// Загрузка проектов
async function loadProjects() {
    try {
        const response = await fetch('/api/projects');
        const projects = await response.json();
        
        const projectsList = document.getElementById('projects-list');
        projectsList.innerHTML = '';
        
        projects.forEach(project => {
            const projectCard = document.createElement('div');
            projectCard.className = 'project-card';
            projectCard.innerHTML = `
                <h3>${project.title}</h3>
                <p>${project.description.substring(0, 150)}${project.description.length > 150 ? '...' : ''}</p>
                <div class="project-meta">
                    <span><i class="fas fa-user"></i> ${project.owner_name}</span>
                    <span><i class="fas fa-tag"></i> ${project.category}</span>
                    <span><i class="fas fa-dollar-sign"></i> ${project.budget ? '$' + project.budget : 'Не указан'}</span>
                </div>
                <button onclick="viewProjectDetail(${project.id})" class="btn-primary" style="margin-top: 15px; width: 100%;">Подробнее</button>
            `;
            projectsList.appendChild(projectCard);
        });
    } catch (error) {
        console.error('Ошибка при загрузке проектов:', error);
        alert('Не удалось загрузить проекты. Попробуйте позже.');
    }
}

// Просмотр деталей проекта
async function viewProjectDetail(projectId) {
    try {
        const response = await fetch(`/api/projects/${projectId}`);
        const project = await response.json();
        
        if (!project) {
            alert('Проект не найден');
            return;
        }
        
        // Заполняем информацию о проекте
        document.getElementById('project-detail-title').textContent = project.title;
        document.getElementById('project-detail-description').textContent = project.description;
        document.getElementById('project-detail-owner').textContent = project.owner_name;
        document.getElementById('project-detail-category').textContent = project.category;
        document.getElementById('project-detail-budget').textContent = project.budget ? '$' + project.budget : 'Не указан';
        document.getElementById('project-detail-deadline').textContent = project.deadline ? new Date(project.deadline).toLocaleDateString('ru-RU') : 'Не указан';
        document.getElementById('current-project-id').value = project.id;
        
        // Показываем/скрываем форму предложения в зависимости от авторизации
        document.getElementById('proposal-form-container').style.display = currentUser ? 'block' : 'none';
        
        // Загружаем предложения для этого проекта
        await loadProposals(projectId);
        
        // Показываем секцию с деталями проекта
        showSection('projectDetail');
    } catch (error) {
        console.error('Ошибка при загрузке проекта:', error);
        alert('Не удалось загрузить информацию о проекте.');
    }
}

// Загрузка предложений для проекта
async function loadProposals(projectId) {
    try {
        const response = await fetch(`/api/projects/${projectId}/proposals`);
        const proposals = await response.json();
        
        const proposalsList = document.getElementById('proposals-list');
        proposalsList.innerHTML = '';
        document.getElementById('proposals-count').textContent = proposals.length;
        
        proposals.forEach(proposal => {
            const proposalCard = document.createElement('div');
            proposalCard.className = 'proposal-card';
            proposalCard.innerHTML = `
                <h4>Предложение от ${proposal.author_name} <span class="status">${proposal.status === 'pending' ? 'На рассмотрении' : 'Принято'}</span></h4>
                <div class="author">Отправлено: ${new Date(proposal.submitted_at).toLocaleDateString('ru-RU')}</div>
                <p>${proposal.content}</p>
            `;
            proposalsList.appendChild(proposalCard);
        });
    } catch (error) {
        console.error('Ошибка при загрузке предложений:', error);
    }
}

// Создание проекта
async function createProject(e) {
    e.preventDefault();
    
    if (!currentUser) {
        alert('Для создания проекта необходимо войти в систему');
        showModal('login');
        return;
    }
    
    const projectData = {
        title: document.getElementById('project-title').value,
        description: document.getElementById('project-description').value,
        category: document.getElementById('project-category').value,
        budget: document.getElementById('project-budget').value || null,
        deadline: document.getElementById('project-deadline').value || null,
        owner_id: currentUser.id
    };
    
    try {
        const response = await fetch('/api/projects', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(projectData)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            alert('Проект успешно создан!');
            document.getElementById('project-form').reset();
            loadProjects();
            showSection('projects');
        } else {
            alert(result.error || 'Ошибка при создании проекта');
        }
    } catch (error) {
        console.error('Ошибка при создании проекта:', error);
        alert('Не удалось создать проект. Попробуйте позже.');
    }
}

// Создание предложения
async function createProposal(e) {
    e.preventDefault();
    
    if (!currentUser) {
        alert('Для отправки предложения необходимо войти в систему');
        showModal('login');
        return;
    }
    
    const proposalData = {
        project_id: document.getElementById('current-project-id').value,
        user_id: currentUser.id,
        content: document.getElementById('proposal-content').value
    };
    
    try {
        const response = await fetch('/api/proposals', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(proposalData)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            alert('Предложение успешно отправлено!');
            document.getElementById('proposal-form').reset();
            // Перезагружаем предложения
            await loadProposals(proposalData.project_id);
        } else {
            alert(result.error || 'Ошибка при отправке предложения');
        }
    } catch (error) {
        console.error('Ошибка при отправке предложения:', error);
        alert('Не удалось отправить предложение. Попробуйте позже.');
    }
}

// Вход в систему
async function login(e) {
    e.preventDefault();
    
    const credentials = {
        email: document.getElementById('login-email').value,
        password: document.getElementById('login-password').value
    };
    
    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(credentials)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            currentUser = result.user;
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            updateAuthUI();
            modals.login.style.display = 'none';
            document.getElementById('login-form').reset();
            alert('Вход выполнен успешно!');
        } else {
            alert(result.error || 'Ошибка при входе в систему');
        }
    } catch (error) {
        console.error('Ошибка при входе:', error);
        alert('Не удалось войти в систему. Попробуйте позже.');
    }
}

// Регистрация
async function register(e) {
    e.preventDefault();
    
    const userData = {
        username: document.getElementById('register-username').value,
        email: document.getElementById('register-email').value,
        password: document.getElementById('register-password').value
    };
    
    try {
        const response = await fetch('/api/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(userData)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            alert('Регистрация прошла успешно! Теперь вы можете войти в систему.');
            modals.register.style.display = 'none';
            document.getElementById('register-form').reset();
            showModal('login');
        } else {
            alert(result.error || 'Ошибка при регистрации');
        }
    } catch (error) {
        console.error('Ошибка при регистрации:', error);
        alert('Не удалось зарегистрироваться. Попробуйте позже.');
    }
}

// Выход из системы
function logout() {
    currentUser = null;
    localStorage.removeItem('currentUser');
    updateAuthUI();
    alert('Вы вышли из системы');
}

// Обновление UI в зависимости от статуса авторизации
function updateAuthUI() {
    const authButtons = document.querySelector('.auth-buttons');
    const userInfo = document.getElementById('user-info');
    
    if (currentUser) {
        authButtons.style.display = 'none';
        userInfo.style.display = 'flex';
        document.getElementById('username-display').textContent = currentUser.username;
    } else {
        authButtons.style.display = 'block';
        userInfo.style.display = 'none';
    }
}