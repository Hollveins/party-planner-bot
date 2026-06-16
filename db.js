const fs = require('fs');
const path = require('path');
const FILE_PATH = path.join(__dirname, 'data.json');

function loadData() {
    try {
        if (!fs.existsSync(FILE_PATH)) {
            return {};
        }
        const content = fs.readFileSync(FILE_PATH, 'utf-8');
        return JSON.parse(content);
    } catch (error) {
        console.error("Ошибка при чтении файла данных, создаётся пустая структура:", error);
        return {};
    }
}

function saveData(data) {
    try {
        fs.writeFileSync(FILE_PATH, JSON.stringify(data, null, 2), 'utf-8');
    } catch (error) {
        console.error("Ошибка при сохранении файла данных:", error);
    }
}

function getUserData(chatId) {
    const data = loadData();
    if (!data[chatId]) {
        data[chatId] = {
            event: { name: "Моя Вечеринка", budgetLimit: 0 },
            guests: [],
            preferences: [],
            expenses: [],
            tasks: []
        };
        saveData(data);
    }
    return data[chatId];
}

function updateUserData(chatId, updatedFields) {
    const data = loadData();
    if (!data[chatId]) {
        data[chatId] = {
            event: { name: "Моя Вечеринка", budgetLimit: 0 },
            guests: [],
            preferences: [],
            expenses: [],
            tasks: []
        };
    }
    data[chatId] = { ...data[chatId], ...updatedFields };
    saveData(data);
}

module.exports = { getUserData, updateUserData, loadData, saveData };