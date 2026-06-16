function isValidEmail(email) {
    // Регулярное выражение для проверки корректности email
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
}

function isValidAmount(amount) {
    // Проверка на положительное число для сумм и бюджетов
    const num = Number(amount);
    return !isNaN(num) && num > 0;
}

function isValidDate(dateStr) {
    // Проверка корректности формата даты YYYY-MM-DD
    const regex = /^\d{4}-\d{2}-\d{2}$/;
    if (!regex.test(dateStr)) return false;
    
    const d = new Date(dateStr);
    return !isNaN(d.getTime());
}

module.exports = { isValidEmail, isValidAmount, isValidDate };