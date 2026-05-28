function fetchData(url) {
  return new Promise((resolve, reject) => {
    const delay = Math.floor(Math.random() * 2000) + 1000; // Задержка от 1 до 3 секунд
    const isError = Math.random() < 0.3; // 30% вероятность ошибки

    setTimeout(() => {
      if (isError) {
        console.log(`Запрос к ${url} завершился ошибкой`);
        reject(new Error(`Ошибка при запросе к ${url}`));
      } else {
        console.log(`Запрос к ${url} выполнен успешно`);
        resolve(`Данные от ${url}`);
      }
    }, delay);
  });
}

/**
 * У нас есть система, которая отправляет запросы к внешнему API для получения данных.
 * Однако API имеет ограничение: оно может обрабатывать только 3 запроса одновременно.
 * Ваша задача — реализовать систему приоритезации запросов, чтобы более важные запросы выполнялись первыми.
 * Если запрос завершился с ошибкой, его надо ретраить максимум 2 раза
 */
class RequestProcessor {
  constructor() {
    this.queue = []; // Очередь запросов
    this.activeCount = 0; // Количество активных запросов
    this.maxConcurrent = 3; // Максимум параллельных запросов
  }

  /**
   * Обработчик запроса
   * @param {{ id: number, url: string, priority: number }} request Объект запроса
   */
  process(request) {
    console.log(
      `Поступил запрос ${request.id} с приоритетом ${request.priority}`
    );

    // Возвращаем Promise
    return new Promise((resolve, reject) => {
      this.queue.push({
        ...request,
        retriesLeft: 2,
        resolve,
        reject,
      });

      // Сортировка по приоритету
      this.queue.sort((a, b) => b.priority - a.priority);

      this.processNext();
    });
  }

  /**
   * Запускает следующий запрос,
   * если есть свободные слоты
   */
  processNext() {
    while (
      this.activeCount < this.maxConcurrent &&
      this.queue.length > 0
    ) {
      const request = this.queue.shift();

      this.activeCount++;

      this.executeRequest(request);
    }
  }

  /**
   * Выполняет запрос
   * @param {*} request
   */
  async executeRequest(request) {
    console.log(
      `Запуск запроса ${request.id} (осталось попыток: ${request.retriesLeft})`
    );

    try {
      const result = await fetchData(request.url);

      console.log(`Запрос ${request.id} успешно завершен`);

      // Возвращаем результат
      request.resolve(result);

    } catch (error) {
      console.log(`Ошибка запроса ${request.id}`);

      // Если остались ретраи
      if (request.retriesLeft > 0) {
        request.retriesLeft--;

        console.log(`Повтор запроса ${request.id}`);

        // Возвращаем обратно в очередь
        this.queue.push(request);

        this.queue.sort((a, b) => b.priority - a.priority);

      } else {
        console.log(
          `Запрос ${request.id} окончательно провалился`
        );

        // Сообщаем об ошибке
        request.reject(error);
      }

    } finally {
      this.activeCount--;

      // Запускаем следующий запрос
      this.processNext();
    }
  }
}

const processor = new RequestProcessor();

const requests = [
  { id: 1, url: 'https://api.example.com/user/1', priority: 3 },
  { id: 2, url: 'https://api.example.com/user/2', priority: 1 },
  { id: 3, url: 'https://api.example.com/user/3', priority: 2 },
  { id: 4, url: 'https://api.example.com/user/4', priority: 5 },
];

// Динамически добавляем запросы через случайные интервалы времени
requests.forEach((request, index) => {
  const delay = Math.floor(Math.random() * 1500) + 500; // Задержка от 0.5 до 2 секунд

  setTimeout(() => {
    processor
      .process(request)
      .then((data) => {
        console.log(`Успех:`, data);
      })
      .catch((error) => {
        console.log(`Ошибка:`, error.message);
      });
  }, delay * index);
});