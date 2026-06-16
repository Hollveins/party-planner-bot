require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');
const storage = require('./storage');
const guestsModule = require('./modules/guests');
const guestPortal = require('./modules/guest_portal');
const preferencesModule = require('./modules/preferences');
const budgetModule = require('./modules/budget');
const tasksModule = require('./modules/tasks');

// Рабочий токен от @BotFather
const TOKEN = process.env.BOT_TOKEN; 

const bot = new TelegramBot(TOKEN, { polling: true });

// Глобальный объект для отслеживания шагов ввода данных организатора
const userSessionState = {};

console.log('PartyPlanner Bot успешно запущен и готов к разделению ролей...');

// 1. Обработка команды /start и Deep Linking
bot.onText(/\/start/, (msg) => {
    const chatId = msg.chat.id;
    const text = msg.text ? msg.text.trim() : '';

    // Проверяем аргумент у команды /start
    const args = text.split(' ')[1];

    if (args && args.startsWith('inv_')) {
        // РАБОТА С ГОСТЕМ
        const parts = args.split('_');
        const organizerId = parts[1];
        const guestId = parts[2];
        
        guestPortal.handleGuestJoin(bot, chatId, organizerId, guestId);
    } else {
        // РАБОТА С ОРГАНИЗАТОРОМ
        storage.initUserStorage(chatId);
        const userData = storage.getUserData(chatId);
        
        // Фильтруем невыполненные задачи
        const pendingTasks = userData.tasks ? userData.tasks.filter(t => !t.done) : [];
        let reminderText = '';
        
        if (pendingTasks.length > 0) {
            reminderText = `\n\n⚠️ *У тебя есть невыполненные задачи (${pendingTasks.length}):*\n` + 
                           pendingTasks.map((t, idx) => `${idx + 1}. ${t.text}`).join('\n');
        }

        const welcomeMessage = 
            `👋 Приветствую в PartyPlanner!\n\n` +
            `Я помогу тебе организовать мероприятие.\n` +
            `Используй инлайн-меню ниже для управления модулями:${reminderText}`;

        const mainMenuOptions = {
            parse_mode: 'Markdown',
            reply_markup: {
                inline_keyboard: [
                    [{ text: '👥 Гости', callback_data: 'menu_guests' }, { text: '📊 Предпочтения', callback_data: 'menu_preferences' }],
                    [{ text: '💰 Бюджет', callback_data: 'menu_budget' }, { text: '✅ Чек-лист', callback_data: 'menu_tasks' }]
                ]
            }
        };

        bot.sendMessage(chatId, welcomeMessage, mainMenuOptions);
    }
}); // <-- ИСПРАВЛЕНО: Теперь обработчик /start корректно закрыт

// 2. Быстрая команда для организатора
bot.onText(/\/guests/, (msg) => {
    guestsModule.showGuestsMenu(bot, msg.chat.id);
});

// 3. Обработка нажатий инлайн-кнопок (Организатор + Гость)
bot.on('callback_query', (query) => {
    const chatId = query.message.chat.id;
    const messageId = query.message.message_id;
    const data = query.data;

    // Действия ГОСТЯ
    if (data.startsWith('g_status_')) {
        guestPortal.handleGuestStatus(bot, chatId, data, messageId);
        bot.answerCallbackQuery(query.id);
        return;
    }
    if (data.startsWith('g_pref_music_')) {
        guestPortal.handleMusicSelection(bot, chatId, data, messageId);
        bot.answerCallbackQuery(query.id);
        return;
    }
    if (data.startsWith('g_pref_food_')) {
        guestPortal.handleFoodSelection(bot, chatId, data, messageId);
        bot.answerCallbackQuery(query.id);
        return;
    }

    // Действия ОРГАНИЗАТОРА
    if (data === 'main_menu') {
        bot.deleteMessage(chatId, messageId).catch(() => {});
        bot.processUpdate({ message: { chat: { id: chatId }, text: '/start' } });
        bot.answerCallbackQuery(query.id);
        return;
    }

    if (data === 'menu_guests') {
        bot.deleteMessage(chatId, messageId).catch(() => {});
        guestsModule.showGuestsMenu(bot, chatId);
    } else if (data === 'guest_add') {
        guestsModule.startGuestAddition(bot, chatId, userSessionState);
    } else if (data === 'menu_preferences') {
        bot.deleteMessage(chatId, messageId).catch(() => {});
        preferencesModule.showPreferencesMenu(bot, chatId);
    } else if (data === 'menu_budget') {
        bot.deleteMessage(chatId, messageId).catch(() => {});
        budgetModule.showBudgetMenu(bot, chatId);
    } else if (data === 'budget_set_limit') {
        budgetModule.startSettingLimit(bot, chatId, userSessionState);
    } else if (data === 'budget_add_expense') {
        budgetModule.startAddingExpense(bot, chatId, userSessionState);
    } else if (data === 'menu_tasks') {
        bot.deleteMessage(chatId, messageId).catch(() => {});
        tasksModule.showTasksMenu(bot, chatId);
    } else if (data === 'task_add') {
        tasksModule.startAddingTask(bot, chatId, userSessionState);
    } else if (data.startsWith('task_toggle_')) {
        bot.deleteMessage(chatId, messageId).catch(() => {});
        tasksModule.handleTaskToggle(bot, chatId, data);
    }
}); // <-- ИСПРАВЛЕНО: Теперь обработчик callback_query корректно закрыт

// 4. Слушатель текстовых сообщений для ввода данных
bot.on('message', (msg) => {
    const chatId = msg.chat.id;
    const text = msg.text ? msg.text.trim() : '';

    if (text.startsWith('/')) return;

    if (userSessionState[chatId]) {
        // Проверяем, относится ли ввод к гостям
        let isHandled = guestsModule.handleGuestInput(bot, chatId, text, userSessionState);
        if (isHandled) return;

        // Проверяем, относится ли ввод к бюджету
        isHandled = budgetModule.handleBudgetInput(bot, chatId, text, userSessionState);
        if (isHandled) return;

        // ИСПРАВЛЕНИЕ: Добавляем проверку для чек-листа задач
        isHandled = tasksModule.handleTaskInput(bot, chatId, text, userSessionState);
        if (isHandled) return;
    }
});