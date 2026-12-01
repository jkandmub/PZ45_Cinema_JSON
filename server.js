const http = require("http");
const fs = require("fs/promises");
const path = require("path");

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, "public");

/* ---------- Данные: /api/movies ---------- */

const movies = [
  {
    title: "Сигнал",
    genre: "Фантастика",
    year: 2014,
    rating: 6.6,
    duration: 106,
    sessions: ["12:30", "17:45", "21:00"],
    tags: ["драма", "космос"],
  },
  {
    title: "Интерстеллар",
    genre: "Фантастика",
    year: 2014,
    rating: 8.6,
    duration: 169,
    sessions: ["10:00", "14:20", "19:30"],
    tags: ["космос", "драма", "IMAX"],
  },
  {
    title: "Приключения Питера Пэна",
    genre: "Приключения",
    year: 2003,
    rating: 6.9,
    duration: 113,
    sessions: ["11:15"],
    tags: ["семейный", "фэнтези"],
  },
  {
    // фильм без сеансов и тегов — проверка normalizeMovie
    title: "Пустой сеанс",
    genre: "Детектив",
    year: 2021,
    rating: 7.2,
    duration: 98,
    sessions: null,
    tags: undefined,
  },
  {
    // поля без типов вообще — проверка normalizeMovie
    title: 12345,
    genre: null,
    year: "1999",
    rating: "8.1",
    duration: false,
  },
  {
    title: "Приключения Чонгука Романовича",
    genre: "Приключения, драма, семейное, ужасы",
    year: 2030,
    rating: 10.0,
    duration: 666,
    sessions: ["12:30", "17:45", "21:00"],
    tags: ["драма", "лучшее кино"],
  },
];

/* ---------- Ответы ---------- */

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload, null, 2));
}

function sendText(res, statusCode, message) {
  res.writeHead(statusCode, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(message);
}

/* ---------- Раздача статики ---------- */

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
};

async function serveStatic(res, pathname) {
  let relativePath = decodeURIComponent(pathname);

  if (relativePath === "/" || relativePath === "/favicon.ico") {
    relativePath = "/index.html";
  }

  const filePath = path.join(PUBLIC_DIR, path.normalize(relativePath));

  // Не даём выйти за пределы public/
  if (!filePath.startsWith(PUBLIC_DIR)) {
    sendText(res, 403, "403 Forbidden");
    return;
  }

  try {
    const content = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    res.end(content);
  } catch {
    sendText(res, 404, "404 Not Found");
  }
}

/* ---------- Сервер ---------- */

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost:" + PORT);
  console.log(req.method, url.pathname + url.search);

  try {
    if (url.pathname === "/api/movies") {
      const empty = url.searchParams.get("empty") === "1";
      sendJson(res, 200, { movies: empty ? [] : movies });
      return;
    }

    await serveStatic(res, url.pathname);
  } catch (error) {
    console.error("Ошибка обработки запроса:", error);
    sendText(res, 500, "500 Internal Server Error");
  }
});

server.listen(PORT, () => {
  console.log("Сервер запущен: http://localhost:" + PORT);
});
