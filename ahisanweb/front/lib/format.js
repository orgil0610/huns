export const fmt = (n) => `${Number(n).toLocaleString('en-US')}₮`;
export const date = (d) => (d ? String(d).slice(0, 10) : '');
export const VAX = { up_to_date: ['Вакцинжсан', 'ok'], upcoming: ['Удахгүй', 'warn'], overdue: ['Хоцорсон', 'bad'], no_record: ['Бүртгэлгүй', ''] };
export const VSTATUS = { done: ['Хийсэн', 'ok'], upcoming: ['Удахгүй', 'warn'], overdue: ['Хоцорсон', 'bad'] };
export const STATUS = { healthy: ['Эрүүл', 'ok'], vaccinated: ['Вакцинжсан', 'ok'], for_sale: ['Зарж байна', 'warn'], sold: ['Зарагдсан', ''] };
export const STAGES = ['received', 'preparing', 'ready', 'completed'];
export const STAGE_LABEL = { received: 'Хүлээн авсан', preparing: 'Бэлтгэж байна', ready: 'Бэлэн / илгээсэн', completed: 'Дууссан' };
export const FULFIL = { pickup: 'Очиж авах', delivery: 'Хүргэлт' };

// 5 -> "5 сар", 30 -> "2 нас 6 сар"
export const ageText = (m) => (m == null ? '' : m < 12 ? `${m} сар` : `${Math.floor(m / 12)} нас${m % 12 ? ` ${m % 12} сар` : ''}`);
// Whole days from today until a date (negative = already past).
export const daysUntil = (d) => (d ? Math.round((new Date(String(d).slice(0, 10)) - new Date(new Date().toISOString().slice(0, 10))) / 86400000) : null);
export const dueText = (d) => {
  const n = daysUntil(d);
  if (n == null) return '';
  return n < 0 ? `${-n} хоног хоцорсон` : n === 0 ? 'өнөөдөр' : `${n} хоногийн дараа`;
};
