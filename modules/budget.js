const storage = require('../storage');
const { isValidNumber } = require('../utils/validation');

// Отображение главного меню бюджета
function showBudgetMenu(bot, chatId) {
    const userData = storage.getUserData(chatId);
    
    const limit = userData.event.budgetLimit || 0;
    const expenses = userData.expenses || [];
    
    // Считаем общую сумму потраченного
    const totalSpent = expenses.reduce((sum, item) => sum + item.amount, 0);
    const remains = limit - totalSpent;

    let text = `💰 *Управление бюджетом*\n\n`;
    text += `📊 *Сводка:*\n`;
    text += `• Установленный лимит: *${limit}* руб.\n`;
    text += `• Всего потрачено: *${totalSpent}* руб.\n`;
    text += `• Остаток: *${remains}* руб.\n\n`;

    text += `🧾 *Список расходов:*\n`;
    if (expenses.length === 0) {
        text += `_Расходы пока не добавлены._\n`;
    } else {
        expenses.forEach((exp, index) => {
            text += `${index + 1}. ${exp.name} — *${exp.amount}* руб.\n`;
        });
    }

    // Предупреждение о перерасходе по ТЗ
    if (totalSpent > limit && limit > 0) {
        text += `\n⚠️ *Внимание! Превышение лимита бюджета на ${totalSpent - limit} руб.!*`;
    }

    const options = {
        parse_mode: 'Markdown',
        reply_markup: {
            inline_keyboard: [
                [{ text: "📉 Изменить лимит", callback_data: "budget_set_limit" }],
                [{ text: "➕ Добавить расход", callback_data: "budget_add_expense" }],
                [{ text: "⬅️ В главное меню", callback_data: "main_menu" }]
            ]
        }
    };

    bot.sendMessage(chatId, text, options);
}

// Переключение в режим ожидания лимита
function startSettingLimit(bot, chatId, userSessionState) {
    userSessionState[chatId] = { action: 'awaiting_budget_limit' };
    bot.sendMessage(chatId, "Введите общую сумму лимита бюджета (только цифры):");
}

// Переключение в режим ожидания названия расхода
function startAddingExpense(bot, chatId, userSessionState) {
    userSessionState[chatId] = { action: 'awaiting_expense_name' };
    bot.sendMessage(chatId, "Введите название расхода (на что потрачены деньги, например: Аренда лофта):");
}

// Обработка текстовых ответов от пользователя
function handleBudgetInput(bot, chatId, text, userSessionState) {
    const state = userSessionState[chatId];
    const userData = storage.getUserData(chatId);

    // 1. Обработка ввода лимита бюджета
    if (state.action === 'awaiting_budget_limit') {
        if (!isValidNumber(text)) {
            bot.sendMessage(chatId, "❌ Ошибка! Введите корректное положительное число:");
            return true;
        }

        userData.event.budgetLimit = parseFloat(text);
        storage.updateUserData(chatId, { event: userData.event });

        bot.sendMessage(chatId, `✅ Лимит бюджета успешно изменен на *${text}* руб.`, { parse_mode: 'Markdown' });
        delete userSessionState[chatId];
        
        showBudgetMenu(bot, chatId); // Возвращаем в меню бюджета
        return true;
    }

    // 2. Обработка ввода названия расхода
    if (state.action === 'awaiting_expense_name') {
        state.expenseName = text;
        state.action = 'awaiting_expense_amount'; // Меняем шаг на ожидание суммы
        bot.sendMessage(chatId, `Название расхода записано: *${text}*.\nТеперь введите сумму этого расхода (только цифры):`, { parse_mode: 'Markdown' });
        return true;
    }

    // 3. Обработка ввода суммы расхода
    if (state.action === 'awaiting_expense_amount') {
        if (!isValidNumber(text)) {
            bot.sendMessage(chatId, "❌ Ошибка! Введите корректное число для суммы расхода:");
            return true;
        }

        const newExpense = {
            name: state.expenseName,
            amount: parseFloat(text)
        };

        if (!userData.expenses) userData.expenses = [];
        userData.expenses.push(newExpense);
        
        storage.updateUserData(chatId, { expenses: userData.expenses });

        bot.sendMessage(chatId, `✅ Расход *${newExpense.name}* на сумму *${newExpense.amount}* руб. успешно добавлен!`, { parse_mode: 'Markdown' });
        delete userSessionState[chatId];

        showBudgetMenu(bot, chatId); // Возвращаем в меню бюджета
        return true;
    }

    return false;
}

module.exports = {
    showBudgetMenu,
    startSettingLimit,
    startAddingExpense,
    handleBudgetInput
};