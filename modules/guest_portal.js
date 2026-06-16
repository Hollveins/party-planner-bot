const storage = require('../storage');

// Функция, которая встречает гостя, перешедшего по ссылке
function handleGuestJoin(bot, guestChatId, organizerId, guestId) {
    const organizerData = storage.getUserData(organizerId);
    
    if (!organizerData || !organizerData.guests) {
        bot.sendMessage(guestChatId, "❌ Ошибка: Мероприятие или приглашение не найдено.");
        return;
    }

    // Ищем гостя в массиве организатора по ID
    const guest = organizerData.guests.find(g => g.id === parseInt(guestId));
    
    if (!guest) {
        bot.sendMessage(guestChatId, "❌ Ошибка: Вы не найдены в списке гостей.");
        return;
    }

    // ТЗ: Переход гостя по ссылке переводит статус в 'прочитано'
    if (guest.invitationStatus === 'не отправлено') {
        guest.invitationStatus = 'прочитано';
        storage.updateUserData(organizerId, { guests: organizerData.guests });
    }

    const text = `👋 Привет, *${guest.name}*!\n\nТебя пригласили на вечеринку. Подтверди, пожалуйста, своё участие кнопками ниже:`;
    
    const options = {
        parse_mode: 'Markdown',
        reply_markup: {
            inline_keyboard: [
                [
                    { text: "✅ Приду", callback_data: `g_status_yes_${organizerId}_${guestId}` },
                    { text: "❌ Не приду", callback_data: `g_status_no_${organizerId}_${guestId}` }
                ]
            ]
        }
    };

    bot.sendMessage(guestChatId, text, options);
}

// Обработка клика по кнопкам "Приду" / "Не приду"
function handleGuestStatus(bot, guestChatId, data, queryMessageId) {
    const parts = data.split('_');
    const action = parts[2]; // yes или no
    const organizerId = parts[3];
    const guestId = parts[4];

    const organizerData = storage.getUserData(organizerId);
    const guest = organizerData.guests.find(g => g.id === parseInt(guestId));

    if (!guest) return;

    // Удаляем сообщение с выбором статуса, чтобы нельзя было кликнуть дважды
    bot.deleteMessage(guestChatId, queryMessageId).catch(() => {});

    if (action === 'yes') {
        guest.invitationStatus = 'подтверждено';
        storage.updateUserData(organizerId, { guests: organizerData.guests });

        // Мягко уведомляем организатора в его личный чат
        bot.sendMessage(organizerId, `🎉 Гость *${guest.name}* подтвердил участие!`, { parse_mode: 'Markdown' });

        // Сразу запускаем опрос по музыке (Модуль 2 ТЗ)
        askMusicPreference(bot, guestChatId, organizerId, guestId);
    } else {
        guest.invitationStatus = 'отклонено';
        storage.updateUserData(organizerId, { guests: organizerData.guests });

        bot.sendMessage(organizerId, `😔 Гость *${guest.name}* отклонил приглашение.`, { parse_mode: 'Markdown' });
        bot.sendMessage(guestChatId, "Спасибо за ответ! Твой отказ передан организатору.");
    }
}

// Опрос про музыку
function askMusicPreference(bot, guestChatId, organizerId, guestId) {
    const text = `🎵 *Опрос предпочтений*\n\nКакую музыку ты бы хотел слушать на вечеринке?`;
    const options = {
        parse_mode: 'Markdown',
        reply_markup: {
            inline_keyboard: [
                [{ text: "🎸 Рок", callback_data: `g_pref_music_Рок_${organizerId}_${guestId}` }],
                [{ text: "🎹 Поп", callback_data: `g_pref_music_Поп_${organizerId}_${guestId}` }],
                [{ text: "🎧 Рэп / Хип-хоп", callback_data: `g_pref_music_Рэп_${organizerId}_${guestId}` }],
                [{ text: "🎷 Джаз", callback_data: `g_pref_music_Джаз_${organizerId}_${guestId}` }]
            ]
        }
    };
    bot.sendMessage(guestChatId, text, options);
}

// Обработка выбора музыки и переход к еде
function handleMusicSelection(bot, guestChatId, data, queryMessageId) {
    const parts = data.split('_');
    const genre = parts[3]; // Название жанра
    const organizerId = parts[4];
    const guestId = parts[5];

    const organizerData = storage.getUserData(organizerId);
    const guest = organizerData.guests.find(g => g.id === parseInt(guestId));

    if (!guest) return;

    // Сохраняем музыкальное предпочтение в объект гостя
    guest.prefMusic = genre;
    storage.updateUserData(organizerId, { guests: organizerData.guests });

    bot.deleteMessage(guestChatId, queryMessageId).catch(() => {});

    // Переходим к опросу о еде
    const text = `🍕 *Опрос предпочтений*\n\nОтлично, вкус к музыке учтен!\nЧто ты предпочитаешь из еды?`;
    const options = {
        parse_mode: 'Markdown',
        reply_markup: {
            inline_keyboard: [
                [{ text: "🍕 Пицца", callback_data: `g_pref_food_Пицца_${organizerId}_${guestId}` }],
                [{ text: "🍣 Суши", callback_data: `g_pref_food_Суши_${organizerId}_${guestId}` }],
                [{ text: "🍔 Бургеры", callback_data: `g_pref_food_Бургеры_${organizerId}_${guestId}` }]
            ]
        }
    };
    bot.sendMessage(guestChatId, text, options);
}

// Финал опроса еды
function handleFoodSelection(bot, guestChatId, data, queryMessageId) {
    const parts = data.split('_');
    const dish = parts[3]; // Название блюда
    const organizerId = parts[4];
    const guestId = parts[5];

    const organizerData = storage.getUserData(organizerId);
    const guest = organizerData.guests.find(g => g.id === parseInt(guestId));

    if (!guest) return;

    // Сохраняем кулинарное предпочтение в объект гостя
    guest.prefFood = dish;
    storage.updateUserData(organizerId, { guests: organizerData.guests });

    bot.deleteMessage(guestChatId, queryMessageId).catch(() => {});

    bot.sendMessage(guestChatId, "✨ *Спасибо!* Твои ответы успешно сохранены. Организатор увидит их в общей статистике.", { parse_mode: 'Markdown' });
}

module.exports = {
    handleGuestJoin,
    handleGuestStatus,
    handleMusicSelection,
    handleFoodSelection
};