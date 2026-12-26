// Настройки админки. Адрес сайта и репозиторий берутся из site.config.mjs.
import { SITE_URL, BASE_PATH, REPO, BRANCH } from '../../../site.config.mjs';
const siteUrl = SITE_URL + BASE_PATH.replace(/\/$/, '');

const opt = { required: false };
const str = (name, label, o = {}) => ({ name, label, widget: 'string', ...o });
const text = (name, label, o = {}) => ({ name, label, widget: 'text', ...o });
const int = (name, label, o = {}) => ({ name, label, widget: 'number', value_type: 'int', min: 0, ...o });
const bool = (name, label, def, o = {}) => ({ name, label, widget: 'boolean', default: def, required: false, ...o });
const photos = (o = {}) => ({ name: 'photos', label: 'Фото', widget: 'image', multiple: true, required: false, hint: 'Первое фото будет главным. Снимайте при дневном свете, горизонтально. Большие фото сожмутся сами.', ...o });
const file = (name, label, fields, o = {}) => ({ name, label, file: `src/data/settings/${name}.json`, fields, ...o });
const priceRows = (name, label) => ({ name, label, label_singular: 'Услуга', widget: 'list', required: false, summary: '{{name}} {{price}}', fields: [str('name', 'Название'), str('price', 'Цена', { ...opt, hint: 'Например: от 500 ₽. Если пусто, на сайте будет «цену уточняйте»' }), str('note', 'Пояснение', opt)] });

const config = {
  backend: { name: 'github', repo: REPO, branch: BRANCH, auth_methods: ['token'], commit_messages: { create: 'Добавлено: {{slug}}', update: 'Изменено: {{slug}}', delete: 'Удалено: {{slug}}', uploadMedia: 'Загружено фото: {{path}}', deleteMedia: 'Удалено фото: {{path}}' } },
  site_url: siteUrl, display_url: siteUrl,
  media_folder: 'public/uploads', public_folder: '/uploads',
  media_libraries: { stock_assets: false, default: { config: { max_file_size: 26214400, slugify_filename: true, transformations: { raster_image: { format: 'webp', quality: 82, width: 1600, height: 1600 } } } } },
  slug: { encoding: 'ascii', clean_accents: true, sanitize_replacement: '-' },
  output: { omit_empty_optional_fields: false },
  editor: { preview: false },
  collections: [
    {
      name: 'fabrics', label: 'Ткани', label_singular: 'Ткань', icon: 'texture', folder: 'src/data/fabrics', extension: 'json', format: 'json', create: true, delete: true, slug: '{{title}}', identifier_field: 'title', preview_path: 'tkani/{{slug}}/',
      summary: '{{title}}, {{price}} ₽', sortable_fields: ['title', 'price', 'sku'],
      view_filters: [{ label: 'Черновики: проверить', field: 'draft', pattern: true }, { label: 'Тюль', field: 'type', pattern: 'Тюль' }, { label: 'Портьеры', field: 'type', pattern: 'Портьера' }, { label: 'Блэкаут', field: 'type', pattern: 'Блэкаут' }],
      fields: [
        str('title', 'Название'),
        bool('draft', 'Черновик: проверить наличие и фото', false, { hint: 'Выключите, когда проверите наличие, цену и загрузите фото' }),
        int('price', 'Цена за метр, ₽', { min: 1 }),
        bool('inStock', 'Есть в наличии', true),
        { name: 'type', label: 'Вид', widget: 'select', options: ['Тюль', 'Портьера', 'Блэкаут'], default: 'Портьера' },
        photos(),
        text('description', 'Описание', opt),
        str('sku', 'Артикул', opt),
        { name: 'textures', label: 'Фактура', widget: 'select', multiple: true, required: false, options: ['под лён', 'вуаль', 'сетка', 'вышивка', 'бархат', 'замша', 'канвас', 'рогожка'] },
        { name: 'color', label: 'Цвет для поиска в каталоге', widget: 'select', required: false, options: ['белый', 'кремовый', 'бежевый', 'золотистый', 'коричневый', 'серый', 'чёрный', 'розовый', 'сиреневый', 'красный', 'синий', 'голубой', 'зелёный', 'жёлтый'] },
        { name: 'cutMethod', label: 'Как кроим', widget: 'select', options: ['По высоте рулона', 'По ширине рулона'], default: 'По высоте рулона', hint: 'По высоте: рулон высокий (280–310 см), расход считается по ширине шторы. По ширине: ткань режут на полотнища' },
        int('rollHeight', 'Высота рулона, см', { ...opt, hint: 'Нужна для раскроя по высоте' }),
        int('rollWidth', 'Ширина рулона, см', { ...opt, hint: 'Нужна для раскроя по ширине' }),
        int('blackout', 'Затемнение, %', { ...opt, max: 100 }),
        str('composition', 'Состав', opt),
        bool('sample', 'Можно заказать образец', true),
        bool('popular', 'Популярное: показать на главной', false),
        { name: 'colorHex', label: 'Цвет рисунка, пока нет фото', widget: 'color', required: false, default: '#CDBBA2' },
        { name: 'pattern', label: 'Рисунок ткани', widget: 'select', required: false, options: ['гладкая', 'полоска', 'узор'], default: 'гладкая' },
      ],
    },
    {
      name: 'sets', label: 'Комплекты', label_singular: 'Комплект', icon: 'curtains', folder: 'src/data/sets', extension: 'json', format: 'json', create: true, slug: '{{title}}', identifier_field: 'title', summary: '{{title}}',
      fields: [
        str('title', 'Название'), bool('draft', 'Черновик: проверить', false),
        { name: 'tulle', label: 'Тюль', widget: 'relation', collection: 'fabrics', value_field: '{{slug}}', display_fields: ['title'], search_fields: ['title'], filters: [{ field: 'type', values: ['Тюль'] }] },
        { name: 'portiere', label: 'Портьеры', widget: 'relation', collection: 'fabrics', value_field: '{{slug}}', display_fields: ['title'], search_fields: ['title'], filters: [{ field: 'type', values: ['Портьера', 'Блэкаут'] }] },
        text('description', 'Описание', opt), photos(),
        int('priceManual', 'Своя цена «от», ₽', { ...opt, hint: 'Если пусто, цена посчитается сама для окна из примера' }),
        bool('popular', 'Показать на главной', true), int('order', 'Порядок', { ...opt, default: 10 }),
      ],
    },
    { name: 'works', label: 'Работы', label_singular: 'Работа', icon: 'photo_library', folder: 'src/data/works', extension: 'json', format: 'json', create: true, slug: '{{title}}', identifier_field: 'title', fields: [str('title', 'Что сделали', { hint: 'Например: шторы в спальню' }), photos({ required: true }), str('place', 'Где', { ...opt, hint: 'Город, без адреса клиента' }), text('description', 'Описание', opt), { name: 'date', label: 'Дата', widget: 'datetime', type: 'date', required: false }] },
    { name: 'reviews', label: 'Отзывы', label_singular: 'Отзыв', icon: 'reviews', folder: 'src/data/reviews', extension: 'json', format: 'json', create: true, slug: '{{name}}-{{year}}{{month}}{{day}}-{{hour}}{{minute}}', identifier_field: 'name', summary: '{{name}}, {{source}}', fields: [str('name', 'Имя'), text('text', 'Текст отзыва', { hint: 'Копируйте настоящий отзыв без изменений' }), { name: 'source', label: 'Откуда', widget: 'select', options: ['Авито', 'Яндекс Карты', '2ГИС'], required: false }, str('link', 'Ссылка на отзыв', opt), { name: 'date', label: 'Дата', widget: 'datetime', type: 'date', required: false }] },
    {
      name: 'info', label: 'Цены и информация', icon: 'storefront', files: [
        file('services', 'Услуги и прайс', [priceRows('repair', 'Ателье: ремонт и пошив'), priceRows('turnkey', 'Шторы под ключ'), priceRows('cornices', 'Карнизы'), priceRows('mounting', 'Монтаж')]),
        file('shops', 'Наши магазины', [{ name: 'shops', label: 'Магазины', label_singular: 'Магазин', widget: 'list', summary: '{{name}}', fields: [str('name', 'Название'), str('what', 'Что продаётся'), str('address', 'Адрес', { ...opt, hint: 'Улица и дом' }), str('hours', 'Часы работы', opt), str('phone', 'Телефон', opt), str('mapLink', 'Ссылка на Яндекс Карты', opt), { name: 'photo', label: 'Фото', widget: 'image', required: false }, bool('main', 'Главный магазин', false)] }]),
        file('cities', 'Города выезда', [{ name: 'cities', label: 'Города', label_singular: 'Город', widget: 'list', field: str('city', 'Город') }]),
        file('faq', 'Вопросы и ответы', [{ name: 'items', label: 'Вопросы', label_singular: 'Вопрос', widget: 'list', summary: '{{q}}', fields: [str('q', 'Вопрос'), text('a', 'Ответ')] }]),
      ],
    },
    {
      name: 'settings', label: 'Настройки', icon: 'settings', files: [
        file('general', 'Название и контакты', [
          str('brand', 'Название сайта'), str('slogan', 'Короткая подпись', opt), str('phone', 'Телефон', { ...opt, hint: 'Например: +7 900 000-00-00' }), str('email', 'Почта для заявок', opt),
          str('max', 'Ссылка на MAX', { ...opt, hint: 'Полная ссылка, начинается с https://' }), str('vk', 'Ссылка на сообщения ВК', { ...opt, hint: 'Например: https://vk.me/ваша_группа' }), str('avito', 'Ссылка на Авито', opt), str('yandexMaps', 'Ссылка на Яндекс Карты', opt), str('twoGis', 'Ссылка на 2ГИС', opt),
          str('ownerName', 'ИП: фамилия, имя, отчество', { ...opt, hint: 'Например: ИП Иванов Иван Иванович' }), str('ownerInn', 'ИНН', opt), str('ownerOgrnip', 'ОГРНИП', opt), str('ownerAddress', 'Адрес для документов', opt),
          str('metrikaId', 'Номер Яндекс Метрики', { ...opt, hint: 'Только цифры. Если пусто, Метрика выключена' }), str('webmasterCode', 'Код Яндекс Вебмастера', { ...opt, hint: 'Только значение content из метатега' }),
        ]),
        file('calculator', 'Калькулятор: ставки', [
          int('sewPerM', 'Пошив, ₽ за метр ткани', { ...opt, hint: 'Любая пустая ставка: на сайте «уточним», а цена показывается со словом «от»' }), int('tapePerM', 'Шторная лента, ₽ за метр', { ...opt, hint: 'Уточнить' }), int('grommetPrice', 'Люверс, ₽ за штуку', { ...opt, hint: 'Уточнить' }), int('grommetStep', 'Шаг люверсов, см', { min: 15, max: 20 }), int('loopsPerM', 'Петли, ₽ за метр', { ...opt, hint: 'Уточнить' }), int('weightPerM', 'Утяжелитель, ₽ за метр', { ...opt, hint: 'Уточнить' }), int('liningPerM', 'Подкладка, ₽ за метр', { ...opt, hint: 'Уточнить' }),
          int('sideAllowance', 'Боковой припуск на каждый край, см'), int('heightAllowance', 'Припуск верх и низ вместе, см'), int('exampleWidth', 'Окно для примера: ширина, см'), int('exampleHeight', 'Окно для примера: высота, см'),
        ]),
        file('terms', 'Сроки, оплата, доставка', [str('sewingDays', 'Срок пошива'), int('prepay', 'Предоплата, %', { max: 100 }), int('freeDeliveryFrom', 'Бесплатная доставка от, ₽', { ...opt, hint: 'Если пусто, на сайте не показывается' }), int('maxSamples', 'Сколько образцов бесплатно'), text('deliveryText', 'Доставка'), text('defectText', 'Если ошиблись мы'), text('returnText', 'Возврат')]),
        file('home', 'Главная страница: тексты и баннер', [bool('promoOn', 'Показать полоску с объявлением', false), str('promoText', 'Текст объявления', opt), str('heroTitle', 'Главный заголовок'), text('heroText', 'Текст под заголовком'), str('samplesTitle', 'Образцы: заголовок'), text('samplesText', 'Образцы: текст'), str('photoTitle', 'Фото окна: заголовок'), text('photoText', 'Фото окна: текст')]),
      ],
    },
    { name: 'pages', label: 'Страницы с текстами', label_singular: 'Страница', icon: 'article', folder: 'src/data/pages', extension: 'md', format: 'yaml-frontmatter', create: false, delete: false, identifier_field: 'title', preview_path: '{{slug}}/', fields: [str('title', 'Заголовок'), str('description', 'Описание для поиска'), { name: 'body', label: 'Текст', widget: 'markdown', hint: 'Слова в двойных фигурных скобках, например {{prepay}}, сайт сам заменит значениями из настроек' }] },
  ],
};
export const GET = () => new Response(JSON.stringify(config, null, 1), { headers: { 'Content-Type': 'application/yaml; charset=utf-8' } });
