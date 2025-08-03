/**
 * @file utility.js
 * Chứa các hàm tiện ích chung được sử dụng trên toàn bộ ứng dụng.
 */

/**
 * Tạo một số nguyên ngẫu nhiên trong một khoảng cho trước (bao gồm cả min và max).
 * @param {number} min - Giá trị nhỏ nhất.
 * @param {number} max - Giá trị lớn nhất.
 * @returns {number} Một số nguyên ngẫu nhiên.
 */
export function getRandomInt(min, max) {
    min = Math.ceil(min);
    max = Math.floor(max);
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Xáo trộn một mảng bằng thuật toán Fisher-Yates.
 * @param {Array<any>} array - Mảng cần xáo trộn.
 * @returns {Array<any>} Một mảng mới đã được xáo trộn.
 */
export function shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

/**
 * Tạo một bản sao sâu (deep copy) của một đối tượng hoặc mảng.
 * @param {T} obj - Đối tượng cần sao chép.
 * @returns {T} Một bản sao sâu của đối tượng.
 * @template T
 */
export function deepCopy(obj) {
    return JSON.parse(JSON.stringify(obj));
}
