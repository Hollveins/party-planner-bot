const storage = require('../storage');

// Отображение чек-листа задач
function showTasksMenu(bot, chatId) {
    const userData = storage.getUserData(chatId);
    const tasks = userData.tasks || [];

    let text = `✅ *Чек-лист задач мероприятия*\n\n`;

    if (tasks.length === 0) {
        text += `_Список задач пока пуст. Добавь то, что нужно сделать!_`;
    } else {
        tasks.forEach((task, index) => {
            const statusIcon = task.done ? "🟢 [Выполнено]" : "🔴 [В процессе]";
            text += `${index + 1}. ${statusIcon} *${task.text}*\n`;
        });
    }

    const inlineKeyboard = [];
    
    // Динамически создаем кнопки для изменения статуса каждой задачи
    tasks.forEach((task) => {
        const buttonText = task.done ? `❌ Отменить: ${task.text}` : `💎 Выполнить: ${task.text}`;
        inlineKeyboard.push([{ text: buttonText, callback_data: `task_toggle_${task.id}` }]);
    });

    // Добавляем сервисные кнопки управления в конец массива
    inlineKeyboard.push([{ text: "➕ Добавить задачу", callback_data: "task_add" }]);
    inlineKeyboard.push([{ text: "⬅️ В главное меню", callback_data: "main_menu" }]);

    const options = {
        parse_mode: 'Markdown',
        reply_markup: {
            inline_keyboard: inlineKeyboard
        }
    };

    bot.sendMessage(chatId, text, options);
}

// Перевод сессии в режим ожидания текста задачи
function startAddingTask(bot, chatId, userSessionState) {
    userSessionState[chatId] = { action: 'awaiting_task_text' };
    bot.sendMessage(chatId, "Введите текст задачи (например: Заказать торт):");
}

// Обработка текстового ввода
function handleTaskInput(bot, chatId, text, userSessionState) {
    const state = userSessionState[chatId];
    
    if (state.action !== 'awaiting_task_text') return false;

    const userData = storage.getUserData(chatId);
    if (!userData.tasks) userData.tasks = [];

    // Создаем объект новой задачи
    const newTask = {
        id: Date.now(), // Уникальный ID на основе миллисекунд
        text: text,
        done: false
    };

    userData.tasks.push(newTask);
    storage.updateUserData(chatId, { tasks: userData.tasks });

    bot.sendMessage(chatId, `✅ Задача *"${text}"* успешно внесена в чек-лист.`, { parse_mode: 'Markdown' });
    
    delete userSessionState[chatId]; // Очищаем состояние
    showTasksMenu(bot, chatId);      // Возвращаем в меню задач
    return true;
}

// Переключение статуса задачи (Выполнено / В процессе)
function handleTaskToggle(bot, chatId, data) {
    // Извлекаем ID задачи из строки callback-данных
    const taskId = parseInt(data.replace('task_toggle_', ''));
    const userData = storage.getUserData(chatId);
    const tasks = userData.tasks || [];

    const task = tasks.find(t => t.id === taskId);
    if (task) {
        task.done = !task.done; // Инвертируем статус (с true на false и наоборот)
        storage.updateUserData(chatId, { tasks: tasks });
    }

    showTasksMenu(bot, chatId);
}

module.exports = {
    showTasksMenu,
    startAddingTask,
    handleTaskInput,
    handleTaskToggle
};