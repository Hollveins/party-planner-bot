const storage = require('../storage');

function showPreferencesMenu(bot, chatId) {
    const userData = storage.getUserData(chatId);
    
    if (!userData.guests || userData.guests.length === 0) {
        bot.sendMessage(chatId, "📊 *Анализ предпочтений*\n\nСписок гостей пуст. Опросы еще никто не проходил.", {
            parse_mode: 'Markdown',
            reply_markup: {
                inline_keyboard: [[{ text: "⬅️ В главное меню", callback_data: "main_menu" }]]
            }
        });
        return;
    }

    // Объекты для подсчета голосов
    const musicStats = {};
    const foodStats = {};
    let confirmedCount = 0;

    // Перебираем гостей и агрегируем данные
    userData.guests.forEach(g => {
        if (g.invitationStatus === 'подтверждено') {
            confirmedCount++;
            if (g.prefMusic) {
                musicStats[g.prefMusic] = (musicStats[g.prefMusic] || 0) + 1;
            }
            if (g.prefFood) {
                foodStats[g.prefFood] = (foodStats[g.prefFood] || 0) + 1;
            }
        }
    });

    let text = `📊 *Анализ предпочтений гостей*\n`;
    text += `Участие подтвердили: *${confirmedCount}* чел.\n\n`;

    text += `🎵 *Предпочтения по музыке:*\n`;
    const sortedMusic = Object.entries(musicStats).sort((a, b) => b[1] - a[1]);
    if (sortedMusic.length === 0) {
        text += `_Данных пока нет_\n`;
    } else {
        sortedMusic.forEach(([genre, count]) => {
            text += `• ${genre}: для ${count} чел.\n`;
        });
    }

    text += `\n🍕 *Предпочтения по еде:*\n`;
    const sortedFood = Object.entries(foodStats).sort((a, b) => b[1] - a[1]);
    if (sortedFood.length === 0) {
        text += `_Данных пока нет_\n`;
    } else {
        sortedFood.forEach(([dish, count]) => {
            text += `• ${dish}: для ${count} чел.\n`;
        });
    }

    const options = {
        parse_mode: 'Markdown',
        reply_markup: {
            inline_keyboard: [[{ text: "⬅️ В главное меню", callback_data: "main_menu" }]]
        }
    };

    bot.sendMessage(chatId, text, options);
}

module.exports = {
    showPreferencesMenu
};