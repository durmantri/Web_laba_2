const fastify = require("fastify")({
  logger: true,
  bodyLimit: 10 * 1024,
});

const fastifyStatic = require("@fastify/static");

const path = require("node:path");
const { mkdir, appendFile } = require("node:fs/promises");
const { randomUUID } = require("node:crypto");

// Налаштування сервера
const HOST = "0.0.0.0";
const PORT = 3000;

// Шляхи
const PUBLIC_DIR = path.join(__dirname, "public");
const DATA_DIR = path.join(__dirname, "data");
const FEEDBACK_FILE = path.join(DATA_DIR, "feedback.jsonl");

// Роздача статичних файлів
fastify.register(fastifyStatic, {
  root: PUBLIC_DIR,
  prefix: "/",
});

// Функція для повернення помилки валідації
function validationError(reply, message) {
  return reply.code(400).send({
    ok: false,
    error: message,
  });
}

// Обробка POST-запиту
fastify.post("/api/contact", async (request, reply) => {
  const body = request.body;

  // Перевірка тіла запиту
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return validationError(reply, "Неправильне тіло запиту");
  }

  // Отримання значень
  const { name, email, subject, message, rating } = body;

  // Перевірка типів основних полів
  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof subject !== "string" ||
    typeof message !== "string"
  ) {
    return validationError(reply, "всі поля повинні бути рядками");
  }

  // Очищення від зайвих пробілів
  const cleanName = name.trim();
  const cleanEmail = email.trim();
  const cleanSubject = subject.trim();
  const cleanMessage = message.trim();

  // Перевірка обов'язкових полів
  if (!cleanName || !cleanEmail || !cleanSubject || !cleanMessage) {
    return validationError(reply, "Заповніть всі поля");
  }

  // Перевірка довжини полів
  if (
    cleanName.length > 100 ||
    cleanEmail.length > 254 ||
    cleanSubject.length > 150 ||
    cleanMessage.length > 5000
  ) {
    return validationError(reply, "Деякі поля є задовгими");
  }

  // Перевірка email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(cleanEmail)) {
    return validationError(reply, "Неправильний емейл");
  }

  // Перевірка оцінки
  if (
    typeof rating !== "number" ||
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5
  ) {
    return validationError(
      reply,
      "Оцінка має бути числом та не перевищувати 5",
    );
  }

  // Формування запису
  const record = {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    name: cleanName,
    email: cleanEmail,
    subject: cleanSubject,
    message: cleanMessage,
    rating: rating,
  };

  // Збереження у файл
  try {
    await mkdir(DATA_DIR, { recursive: true });

    await appendFile(FEEDBACK_FILE, JSON.stringify(record) + "\n", "utf8");

    return reply.code(201).send({
      ok: true,
      message: "Відгук збережено",
      id: record.id,
    });
  } catch (error) {
    request.log.error(error);

    return reply.code(500).send({
      ok: false,
      error: "Помилка: Internal Server Error",
    });
  }
});

// Запуск сервера
const start = async () => {
  try {
    await fastify.listen({
      port: PORT,
      host: HOST,
    });
  } catch (error) {
    fastify.log.error(error);
    process.exit(1);
  }
};

start();
