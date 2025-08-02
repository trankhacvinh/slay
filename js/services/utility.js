/**
 * @file utility.js
 * Contains common utility functions used across the application.
 * These helpers are generic and can be reused in various contexts.
 */

/**
 * Generates a random integer within a specified range (inclusive).
 * @param {number} min - The minimum value of the range.
 * @param {number} max - The maximum value of the range.
 * @returns {number} A random integer between min and max.
 */
export function getRandomInt(min, max) {
    min = Math.ceil(min);
    max = Math.floor(max);
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Shuffles an array in place using the Fisher-Yates (aka Knuth) algorithm.
 * @param {Array<any>} array - The array to be shuffled.
 * @returns {Array<any>} The shuffled array.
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
 * Creates a deep copy of an object or array.
 * This is a simple implementation using JSON.stringify and JSON.parse.
 * Note: This will not work for objects with functions, undefined, or Symbols.
 * It's suitable for the kind of data we have in our store (plain objects, arrays, primitives).
 * @param {T} obj The object to clone.
 * @returns {T} A deep copy of the object.
 * @template T
 */
export function deepCopy(obj) {
    return JSON.parse(JSON.stringify(obj));
}
