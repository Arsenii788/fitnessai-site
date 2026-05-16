// Инициализация данных
let users = [];
let currentUser = null;
let forumPosts = [];

// Загрузка данных
function loadData() {
    const storedUsers = localStorage.getItem('fitness_users');
    if (storedUsers) {
        users = JSON.parse(storedUsers);
    } else {
        users = [];
    }

    const storedCurrentUser = localStorage.getItem('fitness_currentUser');
    if (storedCurrentUser) {
        currentUser = JSON.parse(storedCurrentUser);
        console.log('Загружен пользователь:', currentUser?.username);
    } else {
        console.log('Пользователь не авторизован');
    }

    const storedForumPosts = localStorage.getItem('fitness_forum');
    if (storedForumPosts) {
        forumPosts = JSON.parse(storedForumPosts);
    } else {
        forumPosts = [];
    }
}

// Сохранение данных
function saveData() {
    localStorage.setItem('fitness_users', JSON.stringify(users));
    if (currentUser) {
        localStorage.setItem('fitness_currentUser', JSON.stringify(currentUser));
    } else {
        localStorage.removeItem('fitness_currentUser');
    }
    localStorage.setItem('fitness_forum', JSON.stringify(forumPosts));
}

// Функция для экспорта в CSV
function downloadCSV(data, filename) {
    if (!data || data.length === 0) {
        alert('Нет данных для экспорта');
        return false;
    }

    try {
        const headers = Object.keys(data[0]);
        const rows = [];
        rows.push(headers.join(';'));

        for (const row of data) {
            const values = headers.map(header => {
                let value = row[header];
                if (value === undefined || value === null) value = '';
                value = String(value);
                value = value.replace(/"/g, '""');
                if (value.includes(';') || value.includes('"') || value.includes('\n')) {
                    value = `"${value}"`;
                }
                return value;
            });
            rows.push(values.join(';'));
        }

        const csvContent = '\uFEFF' + rows.join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);

        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.display = 'none';

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        return true;
    } catch (error) {
        console.error('Ошибка при создании CSV:', error);
        alert('Ошибка при создании файла');
        return false;
    }
}

// Показать уведомление
function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
        <span>${message}</span>
    `;
    document.body.appendChild(notification);
    setTimeout(() => {
        if (notification && notification.remove) {
            notification.remove();
        }
    }, 3000);
}

// Показать загрузчик
function showLoader() {
    const loader = document.getElementById('loader');
    if (loader) loader.style.display = 'block';
}

function hideLoader() {
    const loader = document.getElementById('loader');
    if (loader) loader.style.display = 'none';
}

// Таймер
let timerInterval = null;
let timerSeconds = 0;

function startTimer(minutes, seconds) {
    if (timerInterval) clearInterval(timerInterval);
    timerSeconds = (minutes * 60) + seconds;
    updateTimerDisplay();
    timerInterval = setInterval(() => {
        if (timerSeconds <= 0) {
            clearInterval(timerInterval);
            showNotification('⏰ Время вышло! Отличная работа!', 'success');
            return;
        }
        timerSeconds--;
        updateTimerDisplay();
    }, 1000);
}

function updateTimerDisplay() {
    const mins = Math.floor(timerSeconds / 60);
    const secs = timerSeconds % 60;
    const display = document.getElementById('timerDisplay');
    if (display) display.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

// Управление темами
function initTheme() {
    const themeSelect = document.getElementById('themeSelect');
    if (themeSelect) {
        const savedTheme = localStorage.getItem('fitness_theme') || 'dark';
        document.body.className = savedTheme;
        themeSelect.value = savedTheme;
        themeSelect.addEventListener('change', (e) => {
            document.body.className = e.target.value;
            localStorage.setItem('fitness_theme', e.target.value);
        });
    }
}

// Обновление статуса пользователя
function updateUserStatus() {
    const userStatusDiv = document.getElementById('userStatus');
    if (userStatusDiv) {
        if (currentUser) {
            userStatusDiv.innerHTML = `
                <span style="margin-right: 10px;">👋 ${currentUser.username}</span>
                <a href="#" id="logoutBtn" style="color: #ff4757; text-decoration: none;">🚪 Выйти</a>
            `;
            const logoutBtn = document.getElementById('logoutBtn');
            if (logoutBtn) {
                logoutBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    currentUser = null;
                    saveData();
                    showNotification('Вы вышли из аккаунта');
                    setTimeout(() => window.location.href = 'index.html', 1000);
                });
            }
        } else {
            userStatusDiv.innerHTML = '<a href="login.html">🔑 Войти</a> | <a href="register.html">📝 Регистрация</a>';
        }
    }
}

// Генерация тренировки
function generateWorkout(gender, location, level, goal) {
    const workouts = {
        home: {
            beginner: '🏠 Домашняя тренировка для начинающих:\n\n1. Отжимания от пола - 3x10\n2. Приседания - 3x15\n3. Планка - 3x30 сек\n4. Выпады назад - 3x10\n5. Подъем ног лежа - 3x12\n\n🔥 Отдых между подходами: 60-90 сек',
            intermediate: '🏠 Домашняя тренировка средний уровень:\n\n1. Отжимания с широкой постановкой - 4x15\n2. Болгарские приседания - 4x10\n3. Отжимания на трицепс - 4x12\n4. Выпады с выпрыгиванием - 3x12\n5. Планка с подъемом рук - 3x45 сек\n6. Бёрпи - 3x12\n\n🔥 Отдых между подходами: 45-60 сек',
            advanced: '🏠 Домашняя тренировка продвинутый:\n\n1. Отжимания с отягощением - 5x15\n2. Приседания пистолетиком - 4x8\n3. Отжимания на брусьях (стулья) - 5x12\n4. Выпады с прыжком - 4x12\n5. Планка с отягощением - 4x60 сек\n6. Бёрпи с отжиманием - 4x15\n\n🔥 Отдых между подходами: 30-45 сек'
        },
        gym: {
            beginner: '🏋️‍♂️ Тренировка в зале для начинающих:\n\n1. Жим штанги лежа - 3x10\n2. Тяга верхнего блока - 3x12\n3. Приседания со штангой - 3x10\n4. Жим гантелей сидя - 3x12\n5. Гиперэкстензия - 3x15\n\n🔥 Отдых: 90 сек',
            intermediate: '🏋️‍♂️ Тренировка в зале средний уровень:\n\n1. Жим штанги - 4x8\n2. Становая тяга - 4x6\n3. Подтягивания с весом - 4x8\n4. Жим ногами - 4x12\n5. Тяга штанги в наклоне - 4x10\n6. Армейский жим - 4x10\n\n🔥 Отдых: 60-75 сек',
            advanced: '🏋️‍♂️ Тренировка в зале продвинутый:\n\n1. Жим штанги - 5x5\n2. Становая тяга - 5x5\n3. Приседания - 5x5\n4. Подтягивания с весом - 5x8\n5. Жим гантелей - 4x12\n6. Тяга гантели - 4x10\n\n🔥 Отдых: 60 сек'
        },
        street: {
            beginner: '🌳 Воркаут для начинающих:\n\n1. Подтягивания - 3x5\n2. Отжимания на брусьях - 3x8\n3. Приседания - 3x15\n4. Отжимания от пола - 3x12\n5. Подъем ног в висе - 3x10\n\n🔥 Отдых: 90 сек',
            intermediate: '🌳 Воркаут средний уровень:\n\n1. Подтягивания - 4x10\n2. Отжимания на брусьях - 4x12\n3. Приседания на одной ноге - 3x8\n4. Выход силой - 3x3\n5. Горизонт - 3x10 сек\n6. Отжимания на трицепс - 4x15\n\n🔥 Отдых: 60-75 сек',
            advanced: '🌳 Воркаут продвинутый:\n\n1. Подтягивания с весом - 5x8\n2. Отжимания на брусьях с весом - 5x10\n3. Горизонт - 4x15 сек\n4. Флаг - 3x10 сек\n5. Пистолетики - 4x10\n6. Выход силой на две - 3x5\n\n🔥 Отдых: 45-60 сек'
        },
        cardio: {
            beginner: '🏃 Кардио для начинающих:\n\n1. Бег трусцой - 20 мин\n2. Велосипед - 15 мин\n3. Скакалка - 3x1 мин\n4. Ходьба в горку - 15 мин\n\n🔥 ЧСС: 120-140 уд/мин',
            intermediate: '🏃 Кардио средний уровень:\n\n1. Интервальный бег - 30 мин (5 мин бег / 2 мин ходьба)\n2. Велосипед - 25 км/ч, 30 мин\n3. Бёрпи - 4x15\n4. Скакалка - 4x2 мин\n\n🔥 ЧСС: 140-160 уд/мин',
            advanced: '🏃 Кардио продвинутый:\n\n1. Бег - 10 км\n2. Велосипед - 35 км\n3. Табата - 20 мин\n4. Плавание - 1 км\n\n🔥 ЧСС: 160-180 уд/мин'
        }
    };

    let workoutText = workouts[location][level];

    const goals = {
        muscle: '\n\n💪 Дополнительно для набора массы:\n• Увеличьте вес отягощений\n• Ешьте белковую пищу после тренировки\n• Отдых между подходами 60-90 сек',
        weightloss: '\n\n🔥 Дополнительно для похудения:\n• Увеличьте количество повторений\n• Сократите отдых между подходами до 30-45 сек\n• Добавьте кардио после основной тренировки',
        endurance: '\n\n🏃 Дополнительно для выносливости:\n• Увеличьте количество подходов\n• Выполняйте упражнения в круговом формате\n• Отдых между упражнениями минимальный',
        strength: '\n\n🦾 Дополнительно для силы:\n• Работайте в диапазоне 3-5 повторений\n• Увеличивайте вес постепенно\n• Отдых между подходами 2-3 минуты'
    };

    const genderText = gender === 'male' ? '\n👨 Мужская программа' : '\n👩 Женская программа';

    return workoutText + genderText + goals[goal] + '\n\n✅ Не забывайте пить воду во время тренировки!';
}

// Регистрация
if (window.location.pathname.includes('register.html')) {
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const username = document.getElementById('regUsername').value.trim();
            const email = document.getElementById('regEmail').value.trim();
            const password = document.getElementById('regPassword').value;

            if (!username || !email || !password) {
                showNotification('Заполните все поля', 'error');
                return;
            }

            if (users.find(u => u.username === username || u.email === email)) {
                showNotification('Пользователь уже существует', 'error');
                return;
            }

            const newUser = {
                id: Date.now(),
                username: username,
                email: email,
                password: password,
                workouts: [],
                workoutDates: [],
                progressLogs: [],
                weightLogs: [],
                achievements: [],
                challengeProgress: {},
                activeChallenges: [],
                challengeCompletionDates: {},
                customChallenges: [],
                registrationDate: new Date().toISOString()
            };

            users.push(newUser);
            saveData();
            showNotification('✅ Регистрация успешна!');
            setTimeout(() => window.location.href = 'login.html', 1000);
        });
    }
}

// Вход
if (window.location.pathname.includes('login.html')) {
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const loginInput = document.getElementById('loginUsername').value.trim();
            const password = document.getElementById('loginPassword').value;

            const user = users.find(u => (u.username === loginInput || u.email === loginInput) && u.password === password);
            if (user) {
                currentUser = user;
                saveData();
                showNotification(`Добро пожаловать, ${user.username}!`);
                setTimeout(() => window.location.href = 'index.html', 1000);
            } else {
                showNotification('Неверные данные', 'error');
            }
        });
    }
}

// Главная страница
if (window.location.pathname.includes('index.html') || window.location.pathname === '/' || window.location.pathname === '/index.html') {
    const generateBtn = document.getElementById('generateBtn');
    if (generateBtn) {
        generateBtn.addEventListener('click', () => {
            const gender = document.getElementById('gender').value;
            const location = document.getElementById('location').value;
            const level = document.getElementById('level').value;
            const goal = document.getElementById('goal').value;

            const workout = generateWorkout(gender, location, level, goal);
            const resultDiv = document.getElementById('workoutResult');
            resultDiv.innerHTML = `<strong>🏋️‍♂️ Ваша персональная тренировка:</strong><br><br>${workout.replace(/\n/g, '<br>')}`;
            resultDiv.style.display = 'block';

            if (currentUser) {
                currentUser.workouts.push(workout);
                currentUser.workoutDates.push(new Date().toISOString());
                const index = users.findIndex(u => u.id === currentUser.id);
                if (index !== -1) users[index] = currentUser;
                saveData();
                showNotification('Тренировка сохранена в профиль!');
                checkAchievements();
            }
        });
    }

    // Поиск тренировок
    const searchInput = document.getElementById('searchWorkout');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const query = e.target.value.toLowerCase();
            const resultDiv = document.getElementById('workoutResult');
            if (query.length > 2) {
                resultDiv.innerHTML = `<strong>🔍 Результаты поиска "${query}":</strong><br><br>`;
                let found = false;
                const locations = ['home', 'gym', 'street', 'cardio'];
                const levels = ['beginner', 'intermediate', 'advanced'];
                locations.forEach(location => {
                    levels.forEach(level => {
                        const workout = generateWorkout('male', location, level, 'muscle');
                        if (workout.toLowerCase().includes(query)) {
                            found = true;
                            resultDiv.innerHTML += `<div style="margin-bottom: 1rem; padding: 1rem; background: var(--bg); border-radius: 10px;">
                                <strong>${location} - ${level}</strong><br>${workout.substring(0, 150)}...
                            </div>`;
                        }
                    });
                });
                if (!found) resultDiv.innerHTML += '<p>Ничего не найдено</p>';
                resultDiv.style.display = 'block';
            } else if (query.length === 0) {
                resultDiv.style.display = 'none';
            }
        });
    }

    // Таймер
    const startTimerBtn = document.getElementById('startTimer');
    const stopTimerBtn = document.getElementById('stopTimer');

    if (startTimerBtn) {
        startTimerBtn.addEventListener('click', () => {
            const minutes = parseInt(document.getElementById('timerMinutes').value) || 0;
            const seconds = parseInt(document.getElementById('timerSeconds').value) || 0;
            if (minutes === 0 && seconds === 0) {
                showNotification('Введите время', 'error');
                return;
            }
            startTimer(minutes, seconds);
            showNotification(`Таймер запущен на ${minutes}:${String(seconds).padStart(2, '0')}`);
        });
    }

    if (stopTimerBtn) {
        stopTimerBtn.addEventListener('click', () => {
            if (timerInterval) {
                clearInterval(timerInterval);
                showNotification('Таймер остановлен');
            }
        });
    }
}

// Профиль
if (window.location.pathname.includes('profile.html')) {
    loadData();

    if (!currentUser) {
        alert('Пожалуйста, войдите в аккаунт');
        window.location.href = 'login.html';
    } else {
        // Отображаем информацию
        const profileInfo = document.getElementById('profileInfo');
        if (profileInfo) {
            profileInfo.innerHTML = `
                <div style="background: var(--bg); padding: 1.5rem; border-radius: 10px;">
                    <p><strong>👤 Имя:</strong> ${currentUser.username}</p>
                    <p><strong>📧 Email:</strong> ${currentUser.email}</p>
                    <p><strong>📅 Регистрация:</strong> ${new Date(currentUser.registrationDate).toLocaleDateString('ru-RU')}</p>
                    <p><strong>🏋️ Тренировок:</strong> ${currentUser.workouts?.length || 0}</p>
                    <p><strong>🏆 Достижений:</strong> ${currentUser.achievements?.length || 0}</p>
                    <p><strong>📝 Записей:</strong> ${(currentUser.progressLogs || []).length}</p>
                </div>
            `;
        }

        // Дневник
        const workoutLog = document.getElementById('workoutLog');
        if (workoutLog) {
            workoutLog.value = (currentUser.progressLogs || []).join('\n');
        }

        // Сохранение прогресса
        const saveProgress = document.getElementById('saveProgress');
        if (saveProgress) {
            saveProgress.addEventListener('click', () => {
                if (workoutLog) {
                    currentUser.progressLogs = workoutLog.value.split('\n').filter(l => l.trim());
                    const index = users.findIndex(u => u.id === currentUser.id);
                    if (index !== -1) users[index] = currentUser;
                    saveData();
                    showNotification('✅ Прогресс сохранен!');
                    updateChart();
                    checkAchievements();
                }
            });
        }

        // График прогресса
        let progressChart = null;
        function updateChart() {
            const canvas = document.getElementById('progressChart');
            if (!canvas) return;

            const ctx = canvas.getContext('2d');
            const logs = currentUser.progressLogs || [];

            if (progressChart) progressChart.destroy();

            if (logs.length === 0) {
                progressChart = new Chart(ctx, {
                    type: 'line',
                    data: {
                        labels: ['Нет данных'],
                        datasets: [{
                            label: 'Активность',
                            data: [0],
                            borderColor: '#6c63ff',
                            backgroundColor: 'rgba(108, 99, 255, 0.1)'
                        }]
                    }
                });
                return;
            }

            progressChart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: logs.map((_, i) => `День ${i+1}`),
                    datasets: [{
                        label: 'Активность (символов)',
                        data: logs.map(log => log.length),
                        borderColor: '#6c63ff',
                        backgroundColor: 'rgba(108, 99, 255, 0.1)',
                        tension: 0.3,
                        fill: true
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true
                }
            });
        }

        // График веса
        let weightChart = null;
        function updateWeightChart() {
            const canvas = document.getElementById('weightChart');
            if (!canvas) return;

            const ctx = canvas.getContext('2d');
            const weights = currentUser.weightLogs || [];

            if (weightChart) weightChart.destroy();

            if (weights.length === 0) {
                weightChart = new Chart(ctx, {
                    type: 'line',
                    data: {
                        labels: ['Нет данных'],
                        datasets: [{
                            label: 'Вес (кг)',
                            data: [0],
                            borderColor: '#ff6b6b',
                            backgroundColor: 'rgba(255, 107, 107, 0.1)'
                        }]
                    }
                });
                return;
            }

            weightChart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: weights.map(w => new Date(w.date).toLocaleDateString('ru-RU')),
                    datasets: [{
                        label: 'Вес (кг)',
                        data: weights.map(w => w.weight),
                        borderColor: '#ff6b6b',
                        backgroundColor: 'rgba(255, 107, 107, 0.1)',
                        tension: 0.3,
                        fill: true
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true
                }
            });
        }

        // Добавление веса
        const addWeightBtn = document.getElementById('addWeightBtn');
        if (addWeightBtn) {
            addWeightBtn.addEventListener('click', () => {
                const weight = parseFloat(document.getElementById('weightInput').value);
                if (!weight || weight < 20 || weight > 300) {
                    showNotification('Введите корректный вес (20-300 кг)', 'error');
                    return;
                }

                if (!currentUser.weightLogs) currentUser.weightLogs = [];
                currentUser.weightLogs.push({
                    date: new Date().toISOString(),
                    weight: weight
                });
                const index = users.findIndex(u => u.id === currentUser.id);
                if (index !== -1) users[index] = currentUser;
                saveData();
                updateWeightChart();
                showNotification('Вес добавлен!');
                document.getElementById('weightInput').value = '';
            });
        }

        // CSV
        const downloadCSV = document.getElementById('downloadCSV');
        if (downloadCSV) {
            downloadCSV.addEventListener('click', () => {
                if (!currentUser.workouts || currentUser.workouts.length === 0) {
                    showNotification('Нет тренировок для экспорта', 'error');
                    return;
                }

                let csv = "Номер,Дата,Тренировка\n";
                currentUser.workouts.forEach((w, i) => {
                    const date = currentUser.workoutDates?.[i] ? new Date(currentUser.workoutDates[i]).toLocaleDateString('ru-RU') : new Date().toLocaleDateString('ru-RU');
                    csv += `${i+1},${date},"${w.replace(/\n/g, ' ').replace(/"/g, '""')}"\n`;
                });

                const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = `fitness_${currentUser.username}_${new Date().toISOString().split('T')[0]}.csv`;
                link.click();
                URL.revokeObjectURL(link.href);
                showNotification('CSV файл скачан!');
            });
        }

        updateChart();
        updateWeightChart();
    }
}

// Календарь
if (window.location.pathname.includes('calendar.html')) {
    loadData();

    if (!currentUser) {
        alert('Войдите в аккаунт');
        window.location.href = 'login.html';
    } else {
        let currentDate = new Date();

        function renderCalendar() {
            const year = currentDate.getFullYear();
            const month = currentDate.getMonth();

            const firstDay = new Date(year, month, 1);
            let startDay = firstDay.getDay();
            startDay = startDay === 0 ? 7 : startDay;
            const daysInMonth = new Date(year, month + 1, 0).getDate();

            document.getElementById('currentMonthYear').innerHTML = `${new Date(year, month).toLocaleString('ru-RU', { month: 'long' })} ${year}`;

            const grid = document.getElementById('calendarGrid');
            const existingDays = grid.querySelectorAll('.calendar-day:not(.calendar-weekday)');
            existingDays.forEach(day => day.remove());

            // Пустые дни
            for (let i = 1; i < startDay; i++) {
                const emptyDay = document.createElement('div');
                emptyDay.className = 'calendar-day other-month';
                emptyDay.innerHTML = '<div class="day-number"></div>';
                grid.appendChild(emptyDay);
            }

            // Дни месяца
            for (let day = 1; day <= daysInMonth; day++) {
                const dayElement = document.createElement('div');
                dayElement.className = 'calendar-day';
                const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

                const hasWorkout = currentUser.workoutDates && currentUser.workoutDates.some(d => d.startsWith(dateStr));
                const isToday = new Date().toISOString().split('T')[0] === dateStr;

                if (hasWorkout) dayElement.classList.add('has-workout');
                if (isToday) dayElement.classList.add('today');

                dayElement.innerHTML = `
                    <div class="day-number">${day}</div>
                    ${hasWorkout ? '<div><i class="fas fa-check-circle" style="font-size: 0.8rem;"></i></div>' : ''}
                `;

                dayElement.onclick = () => showWorkoutForDate(dateStr);
                grid.appendChild(dayElement);
            }

            updateStats();
        }

        function showWorkoutForDate(dateStr) {
            const workoutsOnDate = [];
            if (currentUser.workoutDates) {
                currentUser.workoutDates.forEach((date, index) => {
                    if (date.startsWith(dateStr)) {
                        workoutsOnDate.push(currentUser.workouts[index]);
                    }
                });
            }

            const modal = document.getElementById('workoutModal');
            const modalDate = document.getElementById('modalDate');
            const modalWorkout = document.getElementById('modalWorkout');

            modalDate.innerHTML = new Date(dateStr).toLocaleDateString('ru-RU', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

            if (workoutsOnDate.length > 0) {
                modalWorkout.innerHTML = workoutsOnDate.map((w, i) => `<div style="margin-bottom: 1rem;"><strong>Тренировка ${i+1}</strong><br>${w.replace(/\n/g, '<br>')}</div>`).join('<hr>');
            } else {
                modalWorkout.innerHTML = '<p>Нет тренировок в этот день</p>';
            }

            modal.classList.add('active');
        }

        function updateStats() {
            const total = currentUser.workouts?.length || 0;
            document.getElementById('totalWorkouts').innerText = total;

            // Расчет серии
            const dates = [...new Set(currentUser.workoutDates?.map(d => d.split('T')[0]) || [])].sort();
            let currentStreak = 0;
            let bestStreak = 0;

            for (let i = 0; i < dates.length; i++) {
                if (i === 0) {
                    currentStreak = 1;
                } else {
                    const prev = new Date(dates[i-1]);
                    const curr = new Date(dates[i]);
                    const diffDays = (curr - prev) / (1000 * 60 * 60 * 24);
                    if (diffDays === 1) {
                        currentStreak++;
                    } else {
                        currentStreak = 1;
                    }
                }
                bestStreak = Math.max(bestStreak, currentStreak);
            }

            const today = new Date().toISOString().split('T')[0];
            const hasToday = dates.includes(today);
            const streak = hasToday ? currentStreak : 0;

            document.getElementById('currentStreak').innerText = streak;
            document.getElementById('bestStreak').innerText = bestStreak;
        }

        document.getElementById('prevMonth').onclick = () => {
            currentDate.setMonth(currentDate.getMonth() - 1);
            renderCalendar();
        };

        document.getElementById('nextMonth').onclick = () => {
            currentDate.setMonth(currentDate.getMonth() + 1);
            renderCalendar();
        };

        renderCalendar();
    }
}

// Закрытие модального окна
window.closeModal = function() {
    const modal = document.getElementById('workoutModal');
    if (modal) modal.classList.remove('active');
};

// Достижения
if (window.location.pathname.includes('achievements.html')) {
    loadData();

    if (!currentUser) {
        alert('Войдите в аккаунт');
        window.location.href = 'login.html';
    } else {
        const achievementsList = [
            { id: 1, name: "Первый шаг", desc: "Выполнить первую тренировку", icon: "fa-star", requirement: 1, type: "workouts" },
            { id: 2, name: "Новичок", desc: "Выполнить 10 тренировок", icon: "fa-seedling", requirement: 10, type: "workouts" },
            { id: 3, name: "Любитель", desc: "Выполнить 50 тренировок", icon: "fa-heart", requirement: 50, type: "workouts" },
            { id: 4, name: "Профессионал", desc: "Выполнить 100 тренировок", icon: "fa-crown", requirement: 100, type: "workouts" },
            { id: 5, name: "Писатель", desc: "Сделать 10 записей в дневнике", icon: "fa-pen", requirement: 10, type: "logs" },
            { id: 6, name: "Автор", desc: "Сделать 50 записей в дневнике", icon: "fa-book", requirement: 50, type: "logs" },
            { id: 7, name: "Неделя силы", desc: "Тренироваться 7 дней подряд", icon: "fa-calendar-week", requirement: 7, type: "streak" },
            { id: 8, name: "Месяц выносливости", desc: "Тренироваться 30 дней подряд", icon: "fa-calendar-alt", requirement: 30, type: "streak" }
        ];

        function calculateStreak() {
            const dates = [...new Set(currentUser.workoutDates?.map(d => d.split('T')[0]) || [])].sort();
            let streak = 0;
            for (let i = 0; i < dates.length; i++) {
                if (i === 0) {
                    streak = 1;
                } else {
                    const prev = new Date(dates[i-1]);
                    const curr = new Date(dates[i]);
                    const diffDays = (curr - prev) / (1000 * 60 * 60 * 24);
                    if (diffDays === 1) {
                        streak++;
                    } else {
                        streak = 1;
                    }
                }
            }
            const today = new Date().toISOString().split('T')[0];
            const hasToday = dates.includes(today);
            return hasToday ? streak : 0;
        }

        function renderAchievements() {
            const workoutCount = currentUser.workouts?.length || 0;
            const logCount = currentUser.progressLogs?.length || 0;
            const streak = calculateStreak();

            const grid = document.getElementById('achievementsGrid');
            if (!grid) return;

            grid.innerHTML = '';
            let unlockedCount = 0;

            achievementsList.forEach(ach => {
                let current = 0;
                switch(ach.type) {
                    case 'workouts': current = workoutCount; break;
                    case 'logs': current = logCount; break;
                    case 'streak': current = streak; break;
                }

                const isUnlocked = current >= ach.requirement;
                if (isUnlocked) unlockedCount++;
                const progress = Math.min(100, (current / ach.requirement) * 100);

                const card = document.createElement('div');
                card.className = `achievement-card ${isUnlocked ? 'unlocked' : 'locked'}`;
                card.innerHTML = `
                    <div class="achievement-icon"><i class="fas ${ach.icon}"></i></div>
                    <div class="achievement-title">${ach.name}</div>
                    <div class="achievement-desc">${ach.desc}</div>
                    <div class="achievement-progress">
                        <div class="progress-bar" style="width: ${progress}%"></div>
                    </div>
                    <div>${current}/${ach.requirement}</div>
                    ${isUnlocked ? '<div class="achievement-date"><i class="fas fa-check-circle"></i> Получено!</div>' : ''}
                `;
                grid.appendChild(card);
            });

            const statsDiv = document.getElementById('achievementsStats');
            if (statsDiv) {
                statsDiv.innerHTML = `
                    <div class="stats-grid">
                        <div class="stat-card">
                            <div class="stat-number">${unlockedCount}/${achievementsList.length}</div>
                            <div>Достижений получено</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-number">${workoutCount}</div>
                            <div>Всего тренировок</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-number">${streak}</div>
                            <div>Текущая серия</div>
                        </div>
                    </div>
                `;
            }
        }

        renderAchievements();
    }
}

// ============ ОБНОВЛЕННЫЕ ЧЕЛЛЕНДЖИ С ПРОГРЕССОМ ============

if (window.location.pathname.includes('challenges.html')) {
    loadData();

    if (!currentUser) {
        alert('Войдите в аккаунт');
        window.location.href = 'login.html';
    } else {
        // Инициализация данных
        if (!currentUser.customChallenges) currentUser.customChallenges = [];
        if (!currentUser.challengeProgress) currentUser.challengeProgress = {};
        if (!currentUser.activeChallenges) currentUser.activeChallenges = [];
        if (!currentUser.challengeCompletionDates) currentUser.challengeCompletionDates = {};

        const defaultChallenges = [
            {
                id: 1,
                name: "30 дней планки",
                description: "Держите планку каждый день, увеличивая время",
                days: 30,
                dailyTask: "Планка 1 минута",
                reward: "🏆 Достижение 'Стальной пресс'",
                icon: "fa-tablets",
                isCustom: false
            },
            {
                id: 2,
                name: "100 отжиманий",
                description: "Научитесь делать 100 отжиманий за подход",
                days: 30,
                dailyTask: "Отжимания (увеличивайте количество)",
                reward: "🏆 Достижение 'Силач'",
                icon: "fa-hand-fist",
                isCustom: false
            },
            {
                id: 3,
                name: "5 км бега",
                description: "Научитесь пробегать 5 км без остановки",
                days: 21,
                dailyTask: "Бег (увеличивайте дистанцию)",
                reward: "🏆 Достижение 'Бегун'",
                icon: "fa-person-running",
                isCustom: false
            },
            {
                id: 4,
                name: "Воркаут мастер",
                description: "Освойте базовые элементы воркаута",
                days: 45,
                dailyTask: "Подтягивания + брусья",
                reward: "🏆 Достижение 'Мастер воркаута'",
                icon: "fa-tree",
                isCustom: false
            }
        ];

        let allChallenges = [...defaultChallenges, ...(currentUser.customChallenges || [])];

        function updateChallengeStats() {
            const activeCount = currentUser.activeChallenges.length;
            const completedChallenges = Object.keys(currentUser.challengeProgress).filter(id => {
                const challenge = allChallenges.find(c => c.id == id);
                return challenge && currentUser.challengeProgress[id] >= challenge.days;
            }).length;

            const statsHtml = `
                <div class="stat-card">
                    <div class="stat-number">${activeCount}</div>
                    <div>Активных челленджей</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${completedChallenges}</div>
                    <div>Завершенных челленджей</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${currentUser.customChallenges?.length || 0}</div>
                    <div>Своих челленджей</div>
                </div>
            `;
            const statsDiv = document.getElementById('challengeStats');
            if (statsDiv) statsDiv.innerHTML = statsHtml;
        }

        function renderChallenges() {
            const grid = document.getElementById('challengesGrid');
            if (!grid) return;

            grid.innerHTML = '';
            allChallenges.forEach(challenge => {
                const progress = currentUser.challengeProgress[challenge.id] || 0;
                const isActive = currentUser.activeChallenges.includes(challenge.id);
                const isCompleted = progress >= challenge.days;
                const percent = Math.min(100, (progress / challenge.days) * 100);

                const card = document.createElement('div');
                card.className = `challenge-card ${isActive ? 'active' : ''}`;
                card.innerHTML = `
                    <div class="challenge-header">
                        <i class="fas ${challenge.icon}" style="font-size: 2rem;"></i>
                        <div class="challenge-days">${challenge.days} дней</div>
                        <h3>${escapeHtml(challenge.name)}</h3>
                        ${challenge.isCustom ? '<small style="opacity: 0.8;">(Ваш челлендж)</small>' : ''}
                    </div>
                    <div class="challenge-content">
                        <p>${escapeHtml(challenge.description)}</p>
                        <p><strong>📋 Ежедневное задание:</strong> ${escapeHtml(challenge.dailyTask)}</p>
                        ${isActive ? `
                            <div class="challenge-progress">
                                <div>Прогресс: ${progress}/${challenge.days} дней (${Math.round(percent)}%)</div>
                                <div class="progress-bar">
                                    <div class="progress-fill" style="width: ${percent}%"></div>
                                </div>
                                <button class="btn-primary join-btn" onclick="viewProgress(${challenge.id})">
                                    <i class="fas fa-chart-line"></i> Смотреть прогресс
                                </button>
                                <button class="btn-primary join-btn" onclick="completeChallengeDay(${challenge.id})">
                                    <i class="fas fa-check"></i> Отметить выполнение
                                </button>
                            </div>
                        ` : isCompleted ? `
                            <div class="reward" style="background: var(--primary); color: white;">
                                <i class="fas fa-trophy"></i> Челлендж завершен!
                            </div>
                        ` : `
                            <button class="btn-primary join-btn" onclick="joinChallenge(${challenge.id})">
                                <i class="fas fa-play"></i> Начать челлендж
                            </button>
                        `}
                        ${challenge.isCustom && !isActive && !isCompleted ? `
                            <div class="post-actions" style="margin-top: 0.5rem;">
                                <button class="btn-small edit-btn" onclick="editChallenge(${challenge.id})">
                                    <i class="fas fa-edit"></i> Редактировать
                                </button>
                                <button class="btn-small delete-btn" onclick="deleteChallenge(${challenge.id})">
                                    <i class="fas fa-trash"></i> Удалить
                                </button>
                            </div>
                        ` : ''}
                        <div class="reward">
                            <i class="fas fa-gift"></i> Награда: ${escapeHtml(challenge.reward)}
                        </div>
                    </div>
                `;
                grid.appendChild(card);
            });
            updateChallengeStats();
        }

        window.viewProgress = (challengeId) => {
            const challenge = allChallenges.find(c => c.id == challengeId);
            if (!challenge) return;

            const progress = currentUser.challengeProgress[challengeId] || 0;
            const completionDates = currentUser.challengeCompletionDates[challengeId] || [];

            const modal = document.getElementById('progressModal');
            const modalTitle = document.getElementById('progressModalTitle');
            const progressDetails = document.getElementById('progressDetails');

            modalTitle.innerHTML = `Прогресс: ${challenge.name}`;

            let daysHtml = '<div class="progress-details">';
            for (let i = 1; i <= challenge.days; i++) {
                const isCompleted = i <= progress;
                const completedDate = completionDates.find(d => d.day === i);
                const isToday = i === progress + 1 && !isCompleted;

                daysHtml += `
                    <div class="progress-day ${isCompleted ? 'completed' : ''} ${isToday ? 'today' : ''}">
                        <span>День ${i}</span>
                        <span>
                            ${isCompleted ? '✅ Выполнено' + (completedDate ? ` (${new Date(completedDate.date).toLocaleDateString('ru-RU')})` : '') :
                              isToday ? '🎯 Сегодняшний день' : '⏳ Ожидает выполнения'}
                        </span>
                    </div>
                `;
            }
            daysHtml += '</div>';

            progressDetails.innerHTML = `
                <div style="margin-bottom: 1rem;">
                    <strong>Общий прогресс:</strong> ${progress}/${challenge.days} дней (${Math.round((progress/challenge.days)*100)}%)
                </div>
                ${daysHtml}
            `;

            modal.classList.add('active');
        };

        window.joinChallenge = (challengeId) => {
            if (!currentUser.activeChallenges.includes(challengeId)) {
                currentUser.activeChallenges.push(challengeId);
                if (!currentUser.challengeProgress[challengeId]) {
                    currentUser.challengeProgress[challengeId] = 0;
                }
                if (!currentUser.challengeCompletionDates[challengeId]) {
                    currentUser.challengeCompletionDates[challengeId] = [];
                }
                saveData();
                renderChallenges();
                showNotification('Вы присоединились к челленджу!');
            }
        };

        window.completeChallengeDay = (challengeId) => {
            const challenge = allChallenges.find(c => c.id == challengeId);
            if (!challenge) return;

            const today = new Date().toISOString().split('T')[0];
            const lastCompleted = currentUser.lastChallengeDay?.[challengeId];

            if (lastCompleted === today) {
                showNotification('Вы уже выполнили задание сегодня!', 'error');
                return;
            }

            if (!currentUser.lastChallengeDay) currentUser.lastChallengeDay = {};
            currentUser.lastChallengeDay[challengeId] = today;

            const currentProgress = currentUser.challengeProgress[challengeId] || 0;
            const newProgress = currentProgress + 1;
            currentUser.challengeProgress[challengeId] = newProgress;

            if (!currentUser.challengeCompletionDates[challengeId]) {
                currentUser.challengeCompletionDates[challengeId] = [];
            }
            currentUser.challengeCompletionDates[challengeId].push({
                day: newProgress,
                date: new Date().toISOString()
            });

            if (newProgress >= challenge.days) {
                showNotification(`🎉 Поздравляем! Вы завершили челлендж "${challenge.name}"! ${challenge.reward}`);
                currentUser.activeChallenges = currentUser.activeChallenges.filter(id => id !== challengeId);

                if (!currentUser.achievements) currentUser.achievements = [];
                currentUser.achievements.push({
                    name: challenge.reward,
                    date: new Date().toISOString()
                });
            } else {
                showNotification(`✅ Отлично! День ${newProgress} из ${challenge.days} завершен! Осталось ${challenge.days - newProgress} дней!`);
            }

            saveData();
            renderChallenges();
        };

        window.editChallenge = (challengeId) => {
            const challenge = allChallenges.find(c => c.id == challengeId);
            if (!challenge || !challenge.isCustom) return;

            document.getElementById('modalTitle').innerText = 'Редактировать челлендж';
            document.getElementById('challengeName').value = challenge.name;
            document.getElementById('challengeDescription').value = challenge.description;
            document.getElementById('challengeDays').value = challenge.days;
            document.getElementById('challengeDailyTask').value = challenge.dailyTask;
            document.getElementById('challengeReward').value = challenge.reward;

            const modal = document.getElementById('challengeModal');
            modal.dataset.editId = challengeId;
            modal.classList.add('active');
        };

        window.deleteChallenge = (challengeId) => {
            if (confirm('Удалить этот челлендж? Это действие нельзя отменить.')) {
                currentUser.customChallenges = currentUser.customChallenges.filter(c => c.id != challengeId);
                delete currentUser.challengeProgress[challengeId];
                currentUser.activeChallenges = currentUser.activeChallenges.filter(id => id != challengeId);
                saveData();
                allChallenges = [...defaultChallenges, ...(currentUser.customChallenges || [])];
                renderChallenges();
                showNotification('Челлендж удален');
            }
        };

        const createChallengeBtn = document.getElementById('createChallengeBtn');
        if (createChallengeBtn) {
            createChallengeBtn.onclick = () => {
                document.getElementById('modalTitle').innerText = 'Создать свой челлендж';
                document.getElementById('challengeName').value = '';
                document.getElementById('challengeDescription').value = '';
                document.getElementById('challengeDays').value = '30';
                document.getElementById('challengeDailyTask').value = '';
                document.getElementById('challengeReward').value = '';
                const modal = document.getElementById('challengeModal');
                delete modal.dataset.editId;
                modal.classList.add('active');
            };
        }

        const saveChallengeBtn = document.getElementById('saveChallengeBtn');
        if (saveChallengeBtn) {
            saveChallengeBtn.onclick = () => {
                const name = document.getElementById('challengeName').value.trim();
                const description = document.getElementById('challengeDescription').value.trim();
                const days = parseInt(document.getElementById('challengeDays').value);
                const dailyTask = document.getElementById('challengeDailyTask').value.trim();
                const reward = document.getElementById('challengeReward').value.trim();

                if (!name || !description || !dailyTask || !reward) {
                    showNotification('Заполните все поля', 'error');
                    return;
                }

                const modal = document.getElementById('challengeModal');
                const editId = modal.dataset.editId;

                if (editId) {
                    const index = currentUser.customChallenges.findIndex(c => c.id == editId);
                    if (index !== -1) {
                        currentUser.customChallenges[index] = {
                            ...currentUser.customChallenges[index],
                            name, description, days, dailyTask, reward
                        };
                    }
                } else {
                    const newChallenge = {
                        id: Date.now(),
                        name, description, days, dailyTask, reward,
                        icon: "fa-star",
                        isCustom: true
                    };
                    currentUser.customChallenges.push(newChallenge);
                }

                saveData();
                allChallenges = [...defaultChallenges, ...(currentUser.customChallenges || [])];
                renderChallenges();
                closeModal();
                showNotification(editId ? 'Челлендж обновлен!' : 'Челлендж создан!');
            };
        }

        renderChallenges();
    }
}

window.closeProgressModal = function() {
    const modal = document.getElementById('progressModal');
    if (modal) modal.classList.remove('active');
};

// ============ ОБНОВЛЕННЫЙ ФОРУМ С КАРТИНКАМИ И УДАЛЕНИЕМ ============

if (window.location.pathname.includes('forum.html')) {
    loadData();

    let currentImages = [];

    function escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function renderForum() {
        const container = document.getElementById('forumPosts');
        if (!container) return;

        container.innerHTML = '';
        if (forumPosts.length === 0) {
            container.innerHTML = '<p style="text-align: center; padding: 2rem;">Пока нет постов. Будьте первым!</p>';
            return;
        }

        forumPosts.sort((a, b) => new Date(b.date) - new Date(a.date));

        forumPosts.forEach(post => {
            const isAuthor = currentUser && post.author === currentUser.username;

            const postElement = document.createElement('div');
            postElement.className = 'forum-post';
            postElement.innerHTML = `
                <div class="post-header">
                    <div class="post-author">
                        <img src="https://ui-avatars.com/api/?background=6c63ff&color=fff&name=${encodeURIComponent(post.author)}" alt="${post.author}" style="width: 40px; height: 40px; border-radius: 50%;">
                        <div>
                            <strong>${escapeHtml(post.author)}</strong>
                            <div><small>${new Date(post.date).toLocaleDateString('ru-RU', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</small></div>
                            ${post.edited ? '<small><em>(отредактировано)</em></small>' : ''}
                        </div>
                    </div>
                    ${isAuthor ? `
                        <div class="post-actions">
                            <button class="btn-icon edit-post" onclick="editPost(${post.id})" title="Редактировать" style="background: none; border: none; cursor: pointer; margin-right: 0.5rem;">
                                <i class="fas fa-edit" style="color: var(--primary);"></i>
                            </button>
                            <button class="btn-icon delete-post" onclick="deletePost(${post.id})" title="Удалить" style="background: none; border: none; cursor: pointer;">
                                <i class="fas fa-trash" style="color: #ff4757;"></i>
                            </button>
                        </div>
                    ` : ''}
                </div>
                <div class="post-title" style="font-size: 1.3rem; font-weight: bold; margin: 0.5rem 0;">${escapeHtml(post.title)}</div>
                <div class="post-content" style="margin: 1rem 0; line-height: 1.6;">${escapeHtml(post.content).replace(/\n/g, '<br>')}</div>
                ${post.images && post.images.length > 0 ? `
                    <div class="post-images" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 1rem; margin: 1rem 0;">
                        ${post.images.map(img => `<img src="${img}" class="post-image" onclick="showImage('${img}')" style="width: 100%; height: 150px; object-fit: cover; border-radius: 10px; cursor: pointer;">`).join('')}
                    </div>
                ` : ''}
                <div class="post-actions">
                    <button class="btn-small" onclick="toggleComments(${post.id})">
                        <i class="fas fa-comment"></i> Комментарии (${post.comments?.length || 0})
                    </button>
                </div>
                <div id="comments-${post.id}" style="display: none; margin-top: 1rem;">
                    ${(post.comments || []).map(comment => `
                        <div class="comment" style="margin-left: 1rem; padding: 0.5rem; background: var(--bg); border-radius: 10px; margin-top: 0.5rem;">
                            <div style="display: flex; justify-content: space-between;">
                                <strong>${escapeHtml(comment.author)}</strong>
                                <small>${new Date(comment.date).toLocaleDateString('ru-RU')}</small>
                            </div>
                            <p>${escapeHtml(comment.text)}</p>
                        </div>
                    `).join('')}
                    ${currentUser ? `
                        <div style="margin-top: 1rem;">
                            <textarea id="comment-${post.id}" placeholder="Ваш комментарий..." rows="2" style="width: 100%; padding: 0.5rem; border-radius: 10px; border: 1px solid var(--border); background: var(--bg); color: var(--text);"></textarea>
                            <button class="btn-small" onclick="addComment(${post.id})" style="margin-top: 0.5rem;">Отправить</button>
                        </div>
                    ` : '<p><a href="login.html">Войдите</a> чтобы комментировать</p>'}
                </div>
            `;
            container.appendChild(postElement);
        });
    }

    window.showImage = (src) => {
        const modal = document.getElementById('imageModal');
        const modalImage = document.getElementById('modalImage');
        modalImage.src = src;
        modal.classList.add('active');
    };

    window.closeImageModal = () => {
        const modal = document.getElementById('imageModal');
        modal.classList.remove('active');
    };

    window.toggleComments = (postId) => {
        const commentsDiv = document.getElementById(`comments-${postId}`);
        if (commentsDiv) {
            commentsDiv.style.display = commentsDiv.style.display === 'none' ? 'block' : 'none';
        }
    };

    window.addComment = (postId) => {
        if (!currentUser) {
            showNotification('Войдите для комментирования', 'error');
            return;
        }

        const textarea = document.getElementById(`comment-${postId}`);
        const text = textarea.value.trim();
        if (!text) return;

        const post = forumPosts.find(p => p.id === postId);
        if (post) {
            if (!post.comments) post.comments = [];
            post.comments.push({
                author: currentUser.username,
                text: text,
                date: new Date().toISOString()
            });
            saveData();
            textarea.value = '';
            renderForum();
            showNotification('Комментарий добавлен');
        }
    };

    window.deletePost = (postId) => {
        if (confirm('Удалить этот пост? Это действие нельзя отменить.')) {
            forumPosts = forumPosts.filter(p => p.id !== postId);
            saveData();
            renderForum();
            showNotification('Пост удален');
        }
    };

    window.editPost = (postId) => {
        const post = forumPosts.find(p => p.id === postId);
        if (!post) return;

        document.getElementById('postTitle').value = post.title;
        document.getElementById('postContent').value = post.content;
        currentImages = post.images || [];
        updateImagePreview();

        const form = document.getElementById('createPostForm');
        form.style.display = 'block';
        document.getElementById('newPostBtn').style.display = 'none';

        const submitBtn = document.getElementById('submitPostBtn');
        const oldOnclick = submitBtn.onclick;
        submitBtn.onclick = async () => {
            const title = document.getElementById('postTitle').value.trim();
            const content = document.getElementById('postContent').value.trim();

            if (!title || !content) {
                showNotification('Заполните заголовок и содержание', 'error');
                return;
            }

            const imagesInput = document.getElementById('postImages');
            let images = [...currentImages];

            if (imagesInput.files.length > 0) {
                const newImages = await imagesToBase64(imagesInput.files);
                images = [...images, ...newImages];
            }

            post.title = title;
            post.content = content;
            post.images = images;
            post.edited = true;
            post.editedDate = new Date().toISOString();

            saveData();
            renderForum();

            form.style.display = 'none';
            document.getElementById('newPostBtn').style.display = 'block';
            document.getElementById('postTitle').value = '';
            document.getElementById('postContent').value = '';
            document.getElementById('postImages').value = '';
            currentImages = [];
            updateImagePreview();
            submitBtn.onclick = oldOnclick;

            showNotification('Пост обновлен');
        };
    };

    function updateImagePreview() {
        const preview = document.getElementById('imagePreview');
        if (!preview) return;
        preview.innerHTML = '';
        currentImages.forEach((img, index) => {
            const div = document.createElement('div');
            div.className = 'preview-image';
            div.style.position = 'relative';
            div.style.width = '100px';
            div.style.height = '100px';
            div.innerHTML = `
                <img src="${img}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 10px;">
                <div onclick="removeImage(${index})" style="position: absolute; top: -5px; right: -5px; background: red; color: white; border-radius: 50%; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; cursor: pointer;">×</div>
            `;
            preview.appendChild(div);
        });
    }

    window.removeImage = (index) => {
        currentImages.splice(index, 1);
        updateImagePreview();
    };

    function imagesToBase64(files) {
        return new Promise((resolve) => {
            const promises = [];
            for (let i = 0; i < files.length; i++) {
                promises.push(new Promise((res) => {
                    const reader = new FileReader();
                    reader.onload = (e) => res(e.target.result);
                    reader.readAsDataURL(files[i]);
                }));
            }
            Promise.all(promises).then(resolve);
        });
    }

    const newPostBtn = document.getElementById('newPostBtn');
    if (newPostBtn) {
        newPostBtn.onclick = () => {
            const form = document.getElementById('createPostForm');
            form.style.display = 'block';
            newPostBtn.style.display = 'none';
            document.getElementById('postTitle').value = '';
            document.getElementById('postContent').value = '';
            document.getElementById('postImages').value = '';
            currentImages = [];
            updateImagePreview();
        };
    }

    const cancelPostBtn = document.getElementById('cancelPostBtn');
    if (cancelPostBtn) {
        cancelPostBtn.onclick = () => {
            const form = document.getElementById('createPostForm');
            form.style.display = 'none';
            document.getElementById('newPostBtn').style.display = 'block';
            document.getElementById('postTitle').value = '';
            document.getElementById('postContent').value = '';
            document.getElementById('postImages').value = '';
            currentImages = [];
            updateImagePreview();
        };
    }

    const submitPostBtn = document.getElementById('submitPostBtn');
    if (submitPostBtn) {
        submitPostBtn.onclick = async () => {
            if (!currentUser) {
                showNotification('Войдите для создания поста', 'error');
                return;
            }

            const title = document.getElementById('postTitle').value.trim();
            const content = document.getElementById('postContent').value.trim();

            if (!title || !content) {
                showNotification('Заполните заголовок и содержание', 'error');
                return;
            }

            const imagesInput = document.getElementById('postImages');
            let images = [...currentImages];

            if (imagesInput.files.length > 0) {
                const newImages = await imagesToBase64(imagesInput.files);
                images = [...images, ...newImages];
            }

            forumPosts.push({
                id: Date.now(),
                title: title,
                content: content,
                author: currentUser.username,
                date: new Date().toISOString(),
                comments: [],
                images: images
            });

            saveData();
            renderForum();

            const form = document.getElementById('createPostForm');
            form.style.display = 'none';
            document.getElementById('newPostBtn').style.display = 'block';
            document.getElementById('postTitle').value = '';
            document.getElementById('postContent').value = '';
            document.getElementById('postImages').value = '';
            currentImages = [];
            updateImagePreview();

            showNotification('Пост опубликован!');
        };
    }

    const imagesInput = document.getElementById('postImages');
    if (imagesInput) {
        imagesInput.onchange = async (e) => {
            const newImages = await imagesToBase64(e.target.files);
            currentImages = [...currentImages, ...newImages];
            updateImagePreview();
        };
    }

    renderForum();
}

// Видеоуроки
if (window.location.pathname.includes('videos.html')) {
    const videos = [
        { id: 1, title: "Полная тренировка для новичков", description: "20 минутная тренировка для тех, кто только начинает", videoId: "dQw4w9WgXcQ" },
        { id: 2, title: "Интенсивная кардио тренировка", description: "Сжигай жир с помощью этого комплекса", videoId: "MpBkLfR8xVY" },
        { id: 3, title: "Пресс за 10 минут", description: "Эффективные упражнения для кубиков пресса", videoId: "eZklMlHv5qE" },
        { id: 4, title: "Силовая тренировка дома", description: "Набор мышечной массы без оборудования", videoId: "U1y5H4d5qGc" }
    ];

    const videosGrid = document.getElementById('videosGrid');
    if (videosGrid) {
        videos.forEach(video => {
            const card = document.createElement('div');
            card.className = 'video-card';
            card.style.cssText = 'background: var(--card); border-radius: 20px; overflow: hidden; cursor: pointer; transition: transform 0.3s;';
            card.innerHTML = `
                <div style="position: relative; padding-top: 56.25%; background: #000;">
                    <img src="https://img.youtube.com/vi/${video.videoId}/maxresdefault.jpg" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; object-fit: cover;">
                    <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); font-size: 3rem; color: white;">
                        <i class="fas fa-play-circle"></i>
                    </div>
                </div>
                <div style="padding: 1rem;">
                    <h3>${video.title}</h3>
                    <p>${video.description}</p>
                </div>
            `;
            card.onclick = () => {
                window.open(`https://www.youtube.com/watch?v=${video.videoId}`, '_blank');
            };
            videosGrid.appendChild(card);
        });
    }
}

// Админ панель
if (window.location.pathname.includes('admin.html')) {
    let adminLoggedIn = false;

    const adminLoginBtn = document.getElementById('adminLoginBtn');
    if (adminLoginBtn) {
        adminLoginBtn.addEventListener('click', () => {
            const pass = document.getElementById('adminPass').value;
            if (pass === 'admin123') {
                adminLoggedIn = true;
                document.getElementById('adminAccess').style.display = 'none';
                document.getElementById('adminPanel').style.display = 'block';
                renderAdminPanel();
            } else {
                showNotification('Неверный пароль', 'error');
            }
        });
    }

    function renderAdminPanel() {
        if (!adminLoggedIn) return;

        const totalUsers = users.length;
        const totalWorkouts = users.reduce((sum, u) => sum + (u.workouts?.length || 0), 0);
        const activeToday = users.filter(u => {
            const lastWorkout = u.workoutDates?.[u.workoutDates.length - 1];
            return lastWorkout && new Date(lastWorkout).toDateString() === new Date().toDateString();
        }).length;

        const statsHtml = `
            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; margin-bottom: 2rem;">
                <div class="stat-card">
                    <div class="stat-number">${totalUsers}</div>
                    <div>Всего пользователей</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${totalWorkouts}</div>
                    <div>Всего тренировок</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${activeToday}</div>
                    <div>Активны сегодня</div>
                </div>
            </div>
        `;

        const statsDiv = document.getElementById('adminStats');
        if (statsDiv) statsDiv.innerHTML = statsHtml;

        renderUserTable();

        const sendNotificationBtn = document.getElementById('sendNotificationBtn');
        if (sendNotificationBtn) {
            sendNotificationBtn.onclick = () => {
                const message = document.getElementById('notificationMessage').value;
                if (!message) return;
                showNotification(`Уведомление отправлено ${users.length} пользователям`);
                document.getElementById('notificationMessage').value = '';
            };
        }

        const exportAllCSV = document.getElementById('exportAllCSV');
        if (exportAllCSV) {
            exportAllCSV.onclick = () => {
                if (users.length === 0) {
                    showNotification('Нет пользователей для экспорта', 'error');
                    return;
                }

                let csv = "ID,Имя,Email,Тренировок,Достижений,Дата регистрации\n";
                users.forEach(u => {
                    csv += `${u.id},${u.username},${u.email},${u.workouts?.length || 0},${u.achievements?.length || 0},${new Date(u.registrationDate).toLocaleDateString('ru-RU')}\n`;
                });

                const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = `all_users_${new Date().toISOString().split('T')[0]}.csv`;
                link.click();
                URL.revokeObjectURL(link.href);
                showNotification('CSV файл скачан!');
            };
        }
    }

    function renderUserTable() {
        const tbody = document.querySelector('#userTable tbody');
        if (!tbody) return;

        tbody.innerHTML = '';
        users.forEach(user => {
            const row = tbody.insertRow();
            row.insertCell(0).innerText = user.id;
            row.insertCell(1).innerHTML = `<strong>${user.username}</strong>`;
            row.insertCell(2).innerText = user.email;
            row.insertCell(3).innerText = user.workouts?.length || 0;

            const roleCell = row.insertCell(4);
            const roleSelect = document.createElement('select');
            roleSelect.innerHTML = `
                <option value="user" ${user.role === 'user' ? 'selected' : ''}>Пользователь</option>
                <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Админ</option>
            `;
            roleSelect.onchange = () => {
                user.role = roleSelect.value;
                saveData();
                showNotification(`Роль пользователя ${user.username} изменена`);
            };
            roleCell.appendChild(roleSelect);

            const delCell = row.insertCell(5);
            const delBtn = document.createElement('button');
            delBtn.innerHTML = '<i class="fas fa-trash"></i> Удалить';
            delBtn.className = 'delete-btn';
            delBtn.style.cssText = 'background: #ff4757; color: white; border: none; padding: 5px 10px; border-radius: 5px; cursor: pointer;';
            delBtn.onclick = () => {
                if (confirm(`Удалить пользователя ${user.username}?`)) {
                    users = users.filter(u => u.id !== user.id);
                    if (currentUser && currentUser.id === user.id) {
                        currentUser = null;
                    }
                    saveData();
                    renderUserTable();
                    showNotification(`Пользователь ${user.username} удален`);
                }
            };
            delCell.appendChild(delBtn);
        });
    }
}

// Проверка достижений
function checkAchievements() {
    if (!currentUser) return;

    const achievements = [
        { name: "Первый шаг", condition: () => currentUser.workouts.length >= 1 },
        { name: "Новичок", condition: () => currentUser.workouts.length >= 10 },
        { name: "Любитель", condition: () => currentUser.workouts.length >= 50 },
        { name: "Профессионал", condition: () => currentUser.workouts.length >= 100 },
        { name: "Писатель", condition: () => (currentUser.progressLogs?.length || 0) >= 10 },
        { name: "Автор", condition: () => (currentUser.progressLogs?.length || 0) >= 50 }
    ];

    if (!currentUser.achievements) currentUser.achievements = [];

    achievements.forEach(ach => {
        if (ach.condition() && !currentUser.achievements.some(a => a.name === ach.name)) {
            currentUser.achievements.push({
                name: ach.name,
                date: new Date().toISOString()
            });
            showNotification(`🏆 Получено достижение: ${ach.name}!`);
            saveData();
        }
    });
}

// Инициализация
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    initTheme();
    updateUserStatus();
    setTimeout(() => hideLoader(), 500);

    if (!localStorage.getItem('welcomed')) {
        setTimeout(() => {
            showNotification('✨ Добро пожаловать в FitnessAI!');
            localStorage.setItem('welcomed', 'true');
        }, 1000);
    }
});