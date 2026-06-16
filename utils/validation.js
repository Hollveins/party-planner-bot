function isValidEmail(email) {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
}

// Новая функция: проверяет, что введено целое число или число с плавающей точкой больше нуля
function isValidNumber(value) {
    const num = parseFloat(value);
    return !isNaN(num) && num > 0;
}

module.exports = {
    isValidEmail,
    isValidNumber
};