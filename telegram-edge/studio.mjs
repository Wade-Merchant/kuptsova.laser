const booking='Запись и свободное время в DIKIDI — https://dikidi.net/#widget=224211';
const prices=[
  'S · подмышки и бикини — 3 000 ₽',
  'XS · бикини и голени — 3 500 ₽',
  'M · подмышки, бикини и голени — 4 200 ₽',
  'L · бикини и ноги полностью — 4 500 ₽',
  'XL · подмышки, бикини и ноги полностью — 5 500 ₽'
].join('\n');

// Only respond to clear studio inquiries. No external AI or chat storage.
export function intent(text) {
  const q=text.toLowerCase().replaceAll('ё','е');
  if (/отмен|перен[ое]|жалоб|возврат|врач|беремен|противопоказ|здоров|болит|лекарств|ожог|аллерг|раздраж|менстру|опозд|плохо|подтверд|отпиш|не пиш|не отвеч|https?:|@/.test(q)) return;
  const price=/стоим|сколько сто|цен[аыу]|прайс|почем/.test(q);
  const studio=/эпиляц|лазерн|kuptsova|подмыш|бикини|голен|депиляц/.test(q);
  const pack=/комплекс/.test(q);
  const book=/записаться|запишите|свободн.*(время|окн|окош)|окошк|онлайн.запис/.test(q);
  const location=/адрес|где.*(студия|находитесь)|как.*(добраться|проехать)/.test(q);
  if (!studio && !(pack && (book || price)) &&
      !(location && /студи/.test(q))) return;
  if (!(location || book || price || pack)) return;
  return {location,book,price,pack,standard:!/мужск|мужчин|абонемент/.test(q)};
}
export function answer({location,book,price,pack,standard}) {
  const lines=[];
  if (location) lines.push('Студия находится в Санкт-Петербурге, ул. Салова, 61, метро «Бухарестская».');
  if (price || pack) {
    if (pack && standard) lines.push('Женские комплексы лазерной эпиляции за один визит\n'+prices);
    else lines.push('Прайс по зонам и комплексам — https://kuptsovalaser.ru/');
  }
  if (book || price || pack) lines.push(booking);
  if (!lines.length) return;
  return ['Здравствуйте! Я виртуальный администратор KUPTSOVA.',...lines].join('\n\n');
}

