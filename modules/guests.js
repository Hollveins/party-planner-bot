const storage = require('../storage');
const { isValidEmail } = require('../utils/validation');

// Функция отображения списка гостей
function showGuestsMenu(bot, chatId) {
    const userData = storage.getUserData(chatId);
    let text = `👥 *Управление списком гостей*\n\n`;
    
    if (!userData.guests || userData.guests.length === 0) {
        text += `Список гостей пока пуст. Добавьте первого гостя, чтобы сгенерировать ссылку.`;
    } else {
        userData.guests.forEach(g => {
            text += `• *${g.name}* (${g.email}) — _${g.invitationStatus}_\n`;
        });
    }

    const options = {
        parse_mode: 'Markdown',
        reply_markup: {
            inline_keyboard: [
                [{ text: "➕ Добавить гостя", callback_data: "guest_add" }],
                [{ text: "⬅️ В главное меню", callback_data: "main_menu" }]
            ]
        }
    };

    bot.sendMessage(chatId, text, options);
}

// Инициация процесса добавления (включаем режим ожидания текста)
function startGuestAddition(bot, chatId, userSessionState) {
    userSessionState[chatId] = { action: 'awaiting_guest_name' };
    bot.sendMessage(chatId, "Введите имя и фамилию гостя:");
}

// Обработка текстовых ответов от организатора (работа конечного автомата)
function handleGuestInput(bot, chatId, text, userSessionState) {
    const state = userSessionState[chatId];
    const userData = storage.getUserData(chatId);

    // Если бот ждал имя
    if (state.action === 'awaiting_guest_name') {
        state.guestName = text;
        state.action = 'awaiting_guest_email'; // Переключаем ожидание на email
        bot.sendMessage(chatId, `Имя записано: *${text}*.\n\nТеперь введите корректный email гостя:`, { parse_mode: 'Markdown' });
        return true; // Возвращаем true, так как текстовое сообщение успешно обработано
    }

    // Если бот ждал email
    if (state.action === 'awaiting_guest_email') {
        if (!isValidEmail(text)) {
            bot.sendMessage(chatId, "❌ Ошибка формата! Введите корректный email (например: example@mail.ru):");
            return true;
        }

        // Формируем объект нового гостя по ТЗ
        const newGuest = {
            id: Date.now(), // Уникальный ID на базе времени
            name: state.guestName,
            email: text,
            invitationStatus: 'не отправлено'
        };

        if (!userData.guests) userData.guests = [];
        userData.guests.push(newGuest);
        
        // Сохраняем в базу данных data.json
        storage.updateUserData(chatId, { guests: userData.guests });

        // Узнаем имя бота динамически, чтобы сформировать рабочую deep-link ссылку
        bot.getMe().then((botInfo) => {
            const inviteLink = `https://t.me/${botInfo.username}?start=inv_${chatId}_${newGuest.id}`;
            
            bot.sendMessage(chatId, `✅ *Гость успешно добавлен!*\n\n🔗 *Персональная ссылка:* \`${inviteLink}\`\n\nСкопируйте её и отправьте гостю. Когда он перейдет по ней, статус обновится.`, { parse_mode: 'Markdown' });
            
            // Возвращаем пользователя в меню гостей
            showGuestsMenu(bot, chatId);
        });

        // Сбрасываем сессию ожидания текста
        delete userSessionState[chatId];
        return true;
    }

    return false;
}

module.exports = {
    showGuestsMenu,
    startGuestAddition,
    handleGuestInput
};