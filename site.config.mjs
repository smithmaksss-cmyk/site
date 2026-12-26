// ЕДИНСТВЕННОЕ МЕСТО, где задан адрес сайта.
// При переезде на свой домен поменяйте две первые строки:
//   SITE_URL  = 'https://ваш-домен.ru'
//   BASE_PATH = '/'
// и поставьте IS_TEST = false, чтобы сайт попал в Яндекс.
export const SITE_URL = process.env.SITE_URL || 'https://smithmaksss-cmyk.github.io';
export const BASE_PATH = process.env.BASE_PATH || '/site';

// true  - тестовая версия: закрыта от поиска, видны подсказки «здесь будет фото»
// false - рабочая версия: открыта для поиска, пустые разделы скрыты
export const IS_TEST = process.env.IS_TEST ? process.env.IS_TEST === 'true' : true;

// Репозиторий, в который сохраняет админка
export const REPO = 'smithmaksss-cmyk/site';
export const BRANCH = 'main';
