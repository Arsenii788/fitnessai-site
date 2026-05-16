const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');

const app = express();
const PORT = process.env.PORT || 3000;

// Создаем папку для загрузок если её нет
if (!fs.existsSync('./uploads')) {
    fs.mkdirSync('./uploads');
}

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '..')));
app.use('/uploads', express.static('uploads'));

// Лимиты запросов
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100
});
app.use('/api/', limiter);

// Подключение к SQLite
const db = new sqlite3.Database('./fitnessai.db', (err) => {
    if (err) {
        console.error('❌ Ошибка подключения к БД:', err.message);
    } else {
        console.log('✅ Подключено к SQLite базе данных');
        createTables();
    }
});

// Создание таблиц
function createTables() {
    const tables = `
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            full_name TEXT,
            gender TEXT CHECK(gender IN ('male', 'female')),
            birth_date DATE,
            weight REAL,
            height REAL,
            fitness_level TEXT CHECK(fitness_level IN ('beginner', 'intermediate', 'advanced')),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            last_login TIMESTAMP,
            is_active INTEGER DEFAULT 1,
            role TEXT DEFAULT 'user' CHECK(role IN ('user', 'trainer', 'admin'))
        );

        CREATE TABLE IF NOT EXISTS workouts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            workout_name TEXT NOT NULL,
            workout_type TEXT CHECK(workout_type IN ('home', 'gym', 'street', 'cardio')),
            difficulty TEXT CHECK(difficulty IN ('beginner', 'intermediate', 'advanced')),
            goal TEXT CHECK(goal IN ('muscle', 'weightloss', 'endurance', 'strength')),
            exercises TEXT NOT NULL,
            duration INTEGER,
            calories_burned INTEGER,
            performed_date DATE NOT NULL,
            notes TEXT,
            rating INTEGER CHECK(rating >= 1 AND rating <= 5),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS exercises (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            category TEXT CHECK(category IN ('chest', 'back', 'legs', 'shoulders', 'arms', 'cardio', 'core', 'full_body')),
            equipment TEXT,
            difficulty TEXT CHECK(difficulty IN ('beginner', 'intermediate', 'advanced')),
            description TEXT,
            video_url TEXT,
            image_url TEXT
        );

        CREATE TABLE IF NOT EXISTS progress_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            log_date DATE NOT NULL,
            weight REAL,
            body_fat_percentage REAL,
            chest_cm REAL,
            waist_cm REAL,
            hips_cm REAL,
            arms_cm REAL,
            legs_cm REAL,
            notes TEXT,
            mood INTEGER CHECK(mood >= 1 AND mood <= 5),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS achievements (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            description TEXT NOT NULL,
            icon TEXT,
            required_value INTEGER,
            type TEXT CHECK(type IN ('workouts', 'streak', 'weight', 'custom')),
            xp_reward INTEGER DEFAULT 100
        );

        CREATE TABLE IF NOT EXISTS user_achievements (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            achievement_id INTEGER NOT NULL,
            earned_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (achievement_id) REFERENCES achievements(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS challenges (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            description TEXT NOT NULL,
            duration_days INTEGER NOT NULL,
            daily_task TEXT,
            reward TEXT,
            start_date DATE,
            end_date DATE,
            is_active INTEGER DEFAULT 1,
            created_by INTEGER,
            FOREIGN KEY (created_by) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS challenge_participants (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            challenge_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            progress_days INTEGER DEFAULT 0,
            completed_dates TEXT,
            joined_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            completed_date TIMESTAMP,
            FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS forum_posts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            content TEXT NOT NULL,
            images TEXT,
            likes INTEGER DEFAULT 0,
            views INTEGER DEFAULT 0,
            is_pinned INTEGER DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS comments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            post_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            content TEXT NOT NULL,
            likes INTEGER DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (post_id) REFERENCES forum_posts(id) ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
    `;

    db.exec(tables, (err) => {
        if (err) {
            console.error('❌ Ошибка создания таблиц:', err);
        } else {
            console.log('✅ Таблицы созданы/проверены');
            insertInitialData();
        }
    });
}

// Вставка начальных данных
function insertInitialData() {
    db.run(`INSERT OR IGNORE INTO achievements (name, description, icon, required_value, type, xp_reward) VALUES
        ('Первый шаг', 'Выполнить первую тренировку', 'fa-star', 1, 'workouts', 50),
        ('Новичок', 'Выполнить 10 тренировок', 'fa-seedling', 10, 'workouts', 100),
        ('Любитель', 'Выполнить 50 тренировок', 'fa-heart', 50, 'workouts', 250),
        ('Профессионал', 'Выполнить 100 тренировок', 'fa-crown', 100, 'workouts', 500),
        ('Неделя силы', 'Тренироваться 7 дней подряд', 'fa-calendar-week', 7, 'streak', 150),
        ('Месяц выносливости', 'Тренироваться 30 дней подряд', 'fa-calendar-alt', 30, 'streak', 500)
    `);

    db.run(`INSERT OR IGNORE INTO challenges (name, description, duration_days, daily_task, reward, is_active) VALUES
        ('30 дней планки', 'Держите планку каждый день', 30, 'Планка 1 минута', '🏆 Достижение "Стальной пресс"', 1),
        ('100 отжиманий', 'Научитесь делать 100 отжиманий', 30, 'Отжимания', '🏆 Достижение "Силач"', 1),
        ('5 км бега', 'Научитесь пробегать 5 км', 21, 'Бег', '🏆 Достижение "Бегун"', 1)
    `);

    console.log('✅ Начальные данные добавлены');
}

// Middleware для проверки токена
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Требуется авторизация' });
    }

    jwt.verify(token, 'fitnessai_secret_key_2024', (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Недействительный токен' });
        }
        req.user = user;
        next();
    });
}

// =============================================
// API ENDPOINTS
// =============================================

// Регистрация пользователя
app.post('/api/register', async (req, res) => {
    const { username, email, password, gender, weight, height, full_name } = req.body;

    if (!username || !email || !password) {
        return res.status(400).json({ error: 'Заполните все обязательные поля' });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);

        db.run(
            `INSERT INTO users (username, email, password, gender, weight, height, full_name, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
            [username, email, hashedPassword, gender, weight, height, full_name],
            function(err) {
                if (err) {
                    if (err.message.includes('UNIQUE')) {
                        return res.status(400).json({ error: 'Пользователь уже существует' });
                    }
                    return res.status(500).json({ error: err.message });
                }
                res.json({ id: this.lastID, message: 'Регистрация успешна' });
            }
        );
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Вход пользователя
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;

    db.get(
        `SELECT * FROM users WHERE username = ? OR email = ?`,
        [username, username],
        async (err, user) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            if (!user) {
                return res.status(401).json({ error: 'Пользователь не найден' });
            }

            const validPassword = await bcrypt.compare(password, user.password);
            if (!validPassword) {
                return res.status(401).json({ error: 'Неверный пароль' });
            }

            db.run(`UPDATE users SET last_login = datetime('now') WHERE id = ?`, [user.id]);

            const token = jwt.sign(
                { id: user.id, username: user.username, role: user.role },
                'fitnessai_secret_key_2024',
                { expiresIn: '7d' }
            );

            res.json({
                token,
                user: {
                    id: user.id,
                    username: user.username,
                    email: user.email,
                    role: user.role
                }
            });
        }
    );
});

// Получить профиль пользователя
app.get('/api/user/:id', authenticateToken, (req, res) => {
    const userId = req.params.id;

    db.get(
        `SELECT id, username, email, full_name, gender, weight, height,
                fitness_level, created_at, last_login, role
         FROM users WHERE id = ?`,
        [userId],
        (err, user) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            if (!user) {
                return res.status(404).json({ error: 'Пользователь не найден' });
            }
            res.json(user);
        }
    );
});

// Обновить профиль
app.put('/api/user/:id', authenticateToken, (req, res) => {
    const userId = req.params.id;
    const { full_name, weight, height, fitness_level } = req.body;

    if (req.user.id != userId && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Доступ запрещен' });
    }

    db.run(
        `UPDATE users SET full_name = ?, weight = ?, height = ?, fitness_level = ?, updated_at = datetime('now')
         WHERE id = ?`,
        [full_name, weight, height, fitness_level, userId],
        function(err) {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            res.json({ message: 'Профиль обновлен' });
        }
    );
});

// Получить тренировки пользователя
app.get('/api/workouts/:userId', authenticateToken, (req, res) => {
    const userId = req.params.userId;

    if (req.user.id != userId && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Доступ запрещен' });
    }

    db.all(
        `SELECT * FROM workouts WHERE user_id = ? ORDER BY performed_date DESC LIMIT 100`,
        [userId],
        (err, workouts) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            res.json(workouts);
        }
    );
});

// Добавить тренировку
app.post('/api/workouts', authenticateToken, (req, res) => {
    const { user_id, workout_name, workout_type, difficulty, goal, exercises, duration, performed_date, notes, rating } = req.body;

    if (req.user.id != user_id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Доступ запрещен' });
    }

    db.run(
        `INSERT INTO workouts (user_id, workout_name, workout_type, difficulty, goal, exercises, duration, performed_date, notes, rating, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
        [user_id, workout_name, workout_type, difficulty, goal, exercises, duration, performed_date, notes, rating],
        function(err) {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            res.json({ id: this.lastID, message: 'Тренировка добавлена' });
        }
    );
});

// Получить прогресс пользователя
app.get('/api/progress/:userId', authenticateToken, (req, res) => {
    const userId = req.params.userId;

    db.all(
        `SELECT * FROM progress_logs WHERE user_id = ? ORDER BY log_date DESC LIMIT 50`,
        [userId],
        (err, logs) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            res.json(logs);
        }
    );
});

// Добавить запись прогресса
app.post('/api/progress', authenticateToken, (req, res) => {
    const { user_id, log_date, weight, body_fat_percentage, chest_cm, waist_cm, hips_cm, arms_cm, legs_cm, notes, mood } = req.body;

    if (req.user.id != user_id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Доступ запрещен' });
    }

    db.run(
        `INSERT INTO progress_logs (user_id, log_date, weight, body_fat_percentage, chest_cm, waist_cm, hips_cm, arms_cm, legs_cm, notes, mood, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
        [user_id, log_date, weight, body_fat_percentage, chest_cm, waist_cm, hips_cm, arms_cm, legs_cm, notes, mood],
        function(err) {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            res.json({ id: this.lastID, message: 'Прогресс сохранен' });
        }
    );
});

// Получить достижения пользователя
app.get('/api/achievements/:userId', authenticateToken, (req, res) => {
    const userId = req.params.userId;

    db.all(
        `SELECT a.*, ua.earned_date,
                CASE WHEN ua.id IS NOT NULL THEN 1 ELSE 0 END as is_earned
         FROM achievements a
         LEFT JOIN user_achievements ua ON a.id = ua.achievement_id AND ua.user_id = ?
         ORDER BY a.id`,
        [userId],
        (err, achievements) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            res.json(achievements);
        }
    );
});

// ============= АДМИН МАРШРУТЫ =============

// Получить всех пользователей (только для админа)
app.get('/api/admin/users', authenticateToken, (req, res) => {
    console.log('🔐 Запрос на получение пользователей');
    console.log('Пользователь:', req.user.username, 'Роль:', req.user.role);

    if (req.user.role !== 'admin') {
        console.log('❌ Доступ запрещен');
        return res.status(403).json({ error: 'Доступ запрещен. Требуются права администратора.' });
    }

    db.all(
        `SELECT id, username, email, role, created_at, last_login,
                (SELECT COUNT(*) FROM workouts WHERE user_id = users.id) as workouts_count,
                (SELECT COUNT(*) FROM user_achievements WHERE user_id = users.id) as achievements_count
         FROM users
         ORDER BY created_at DESC`,
        [],
        (err, users) => {
            if (err) {
                console.error('❌ Ошибка БД:', err);
                return res.status(500).json({ error: err.message });
            }
            console.log(`✅ Отправлено ${users.length} пользователей`);
            res.json(users);
        }
    );
});

// Изменить роль пользователя (админ)
app.put('/api/admin/users/:id/role', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Доступ запрещен' });
    }

    const userId = req.params.id;
    const { role } = req.body;

    if (role !== 'user' && role !== 'admin') {
        return res.status(400).json({ error: 'Недопустимая роль' });
    }

    db.run(`UPDATE users SET role = ? WHERE id = ?`, [role, userId], function(err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: 'Роль пользователя обновлена' });
    });
});

// Удалить пользователя (админ)
app.delete('/api/admin/users/:id', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Доступ запрещен' });
    }

    const userId = req.params.id;

    if (userId == req.user.id) {
        return res.status(400).json({ error: 'Нельзя удалить самого себя' });
    }

    db.run(`DELETE FROM users WHERE id = ?`, [userId], function(err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: 'Пользователь удален' });
    });
});

// Статистика для админ-панели
app.get('/api/admin/stats', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Доступ запрещен' });
    }

    db.get(
        `SELECT
            (SELECT COUNT(*) FROM users) as total_users,
            (SELECT COUNT(*) FROM workouts) as total_workouts,
            (SELECT COUNT(*) FROM forum_posts) as total_posts,
            (SELECT COUNT(*) FROM users WHERE last_login > datetime('now', '-7 days')) as active_users,
            (SELECT COUNT(*) FROM workouts WHERE performed_date = date('now')) as workouts_today
        `,
        [],
        (err, stats) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            res.json(stats);
        }
    );
});

// Получить посты форума
app.get('/api/forum/posts', (req, res) => {
    db.all(
        `SELECT p.*, u.username as author_name,
                (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comments_count
         FROM forum_posts p
         JOIN users u ON p.user_id = u.id
         ORDER BY p.is_pinned DESC, p.created_at DESC`,
        (err, posts) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            res.json(posts);
        }
    );
});

// Создать пост
app.post('/api/forum/posts', authenticateToken, (req, res) => {
    const { user_id, title, content, images } = req.body;

    if (req.user.id != user_id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Доступ запрещен' });
    }

    db.run(
        `INSERT INTO forum_posts (user_id, title, content, images, created_at, updated_at)
         VALUES (?, ?, ?, ?, datetime('now'), datetime('now'))`,
        [user_id, title, content, images || ''],
        function(err) {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            res.json({ id: this.lastID, message: 'Пост создан' });
        }
    );
});

// Удалить пост
app.delete('/api/forum/posts/:id', authenticateToken, (req, res) => {
    const postId = req.params.id;

    db.get(`SELECT user_id FROM forum_posts WHERE id = ?`, [postId], (err, post) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (!post) {
            return res.status(404).json({ error: 'Пост не найден' });
        }
        if (req.user.id != post.user_id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Доступ запрещен' });
        }

        db.run(`DELETE FROM forum_posts WHERE id = ?`, [postId], function(err) {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            res.json({ message: 'Пост удален' });
        });
    });
});

// Получить комментарии
app.get('/api/forum/posts/:postId/comments', (req, res) => {
    const postId = req.params.postId;

    db.all(
        `SELECT c.*, u.username as author_name
         FROM comments c
         JOIN users u ON c.user_id = u.id
         WHERE c.post_id = ?
         ORDER BY c.created_at ASC`,
        [postId],
        (err, comments) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            res.json(comments);
        }
    );
});

// Добавить комментарий
app.post('/api/forum/comments', authenticateToken, (req, res) => {
    const { post_id, user_id, content } = req.body;

    db.run(
        `INSERT INTO comments (post_id, user_id, content, created_at)
         VALUES (?, ?, ?, datetime('now'))`,
        [post_id, user_id, content],
        function(err) {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            res.json({ id: this.lastID, message: 'Комментарий добавлен' });
        }
    );
});

// Получить активные челленджи
app.get('/api/challenges/active', (req, res) => {
    db.all(
        `SELECT * FROM challenges WHERE is_active = 1`,
        [],
        (err, challenges) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            res.json(challenges);
        }
    );
});

// Присоединиться к челленджу
app.post('/api/challenges/join', authenticateToken, (req, res) => {
    const { challenge_id, user_id } = req.body;

    if (req.user.id != user_id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Доступ запрещен' });
    }

    db.run(
        `INSERT INTO challenge_participants (challenge_id, user_id, joined_date)
         VALUES (?, ?, datetime('now'))`,
        [challenge_id, user_id],
        function(err) {
            if (err) {
                if (err.message.includes('UNIQUE')) {
                    return res.status(400).json({ error: 'Вы уже участвуете в этом челлендже' });
                }
                return res.status(500).json({ error: err.message });
            }
            res.json({ message: 'Вы присоединились к челленджу' });
        }
    );
});

// Загрузка изображений
const storage = multer.diskStorage({
    destination: './uploads/',
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage, limits: { fileSize: 5000000 } });

app.post('/api/upload', authenticateToken, upload.single('image'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'Файл не загружен' });
    }
    res.json({ url: `/uploads/${req.file.filename}` });
});

// Экспорт данных пользователя в CSV
app.get('/api/export/user/:id', authenticateToken, (req, res) => {
    const userId = req.params.id;

    if (req.user.id != userId && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Доступ запрещен' });
    }

    db.all(`SELECT * FROM workouts WHERE user_id = ? ORDER BY performed_date DESC`, [userId], (err, workouts) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        let csv = "ID,Название,Тип,Сложность,Цель,Упражнения,Длительность,Калории,Дата,Рейтинг\n";
        workouts.forEach(w => {
            csv += `${w.id},"${w.workout_name}","${w.workout_type}","${w.difficulty}","${w.goal}","${w.exercises.replace(/"/g, '""')}",${w.duration || 0},${w.calories_burned || 0},${w.performed_date},${w.rating || 0}\n`;
        });

        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename=user_${userId}_workouts.csv`);
        res.send('\uFEFF' + csv);
    });
});

// Главная страница
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'index.html'));
});

// ВРЕМЕННЫЙ ТЕСТОВЫЙ МАРШРУТ (без авторизации)
app.get('/api/test-users', (req, res) => {
    db.all(`SELECT * FROM users`, [], (err, users) => {
        if (err) {
            res.json({ error: err.message });
        } else {
            res.json({ count: users.length, users: users });
        }
    });
});
// Запуск сервера
app.listen(PORT, () => {
    console.log(`
    ╔════════════════════════════════════════╗
    ║     🏋️ FITNESS AI SERVER STARTED      ║
    ╠════════════════════════════════════════╣
    ║  📡 Server: http://localhost:${PORT}     ║
    ║  📁 Database: SQLite (fitnessai.db)   ║
    ║  ✅ Status: Running                    ║
    ╚════════════════════════════════════════╝
    `);
});