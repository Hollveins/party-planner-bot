const fs = require('fs');
const path = require('path');

const FILE_PATH = path.join(__dirname, 'data.json');

// Функция для чтения всех данных из файла
function loadData() {
    try {
        if (!fs.existsSync(FILE_PATH)) {
            // Если файла нет, возвращаем пустой объект
            return {};
        }
        const fileContent = fs.readFileSync(FILE_PATH, 'utf-8');
        return JSON.parse(fileContent);
    } catch (error) {
        console.error('Ошибка при чтении файла данных:', error);
        return {};
    }
}

// Функция для сохранения всех данных в файл
function saveData(data) {
    try {
        fs.writeFileSync(FILE_PATH, JSON.stringify(data, null, 2), 'utf-8');
    } catch (error) {
        console.error('Ошибка при записи файла данных:', error);
    }
}

// Инициализация структуры для конкретного пользователя (chatId)
function initUserStorage(chatId) {
    const data = loadData();
    if (!data[chatId]) {
        data[chatId] = {
            event: { name: '', budgetLimit: 0 },
            guests: [],
            preferences: [],
            expenses: [],
            tasks: []
        };
        saveData(data);
    }
    return data[chatId];
}

// Получить данные конкретного пользователя
function getUserData(chatId) {
    const data = loadData();
    if (!data[chatId]) {
        return initUserStorage(chatId);
    }
    return data[chatId];
}

// Обновить данные конкретного пользователя
function updateUserData(chatId, updatedFields) {
    const data = loadData();
    if (!data[chatId]) {
        initUserStorage(chatId);
    }
    data[chatId] = { ...data[chatId], ...updatedFields };
    saveData(data);
}

module.exports = {
    getUserData,
    updateUserData,
    initUserStorage
};