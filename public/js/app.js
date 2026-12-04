const list = document.querySelector("#movie-list");
const status = document.querySelector("#status");
const summary = document.querySelector("#summary");
const search = document.querySelector("#search");
const genre = document.querySelector("#genre");

let allMovies = [];

/* ---------- Утилиты ---------- */

function setStatus(message, kind = "info") {
  status.textContent = message;
  status.dataset.kind = kind;
}

// Приведение к массиву строк; отсутствующие/неверные типы -> []
function toStrArray(value) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => String(item))
    .filter((item) => item.length > 0);
}

// Приведение к конечному числу; иначе — значение по умолчанию
function toNumber(value, fallback = 0) {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

// Приведение к непустой строке; иначе — значение по умолчанию
function toText(value, fallback = "—") {
  if (value === null || value === undefined) return fallback;
  const text = String(value).trim();
  return text.length > 0 ? text : fallback;
}

/* ---------- TODO 1: normalizeMovie ---------- */

function normalizeMovie(raw) {
  const source = raw && typeof raw === "object" ? raw : {};

  return {
    title: toText(source.title, "Без названия"),
    genre: toText(source.genre, "Жанр не указан"),
    year: toNumber(source.year, 0),
    rating: toNumber(source.rating, 0),
    duration: toNumber(source.duration, 0),
    sessions: toStrArray(source.sessions),
    tags: toStrArray(source.tags),
  };
}

/* ---------- TODO 2: renderMovies ---------- */

function makeElement(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function renderMovies(movies) {
  // Полная очистка списка: старых карточек на странице не остаётся
  list.replaceChildren();

  if (!Array.isArray(movies) || movies.length === 0) {
    list.appendChild(
      makeElement(
        "div",
        "empty",
        "Фильмы не найдены. Измените фильтры или загрузите данные заново."
      )
    );
    return;
  }

  movies.forEach((movie) => {
    const card = document.createElement("article");
    card.className = "movie-card";

    const title = makeElement("h3", "movie-title", movie.title);

    const meta = makeElement(
      "p",
      "movie-meta",
      movie.genre +
        " · " +
        (movie.year > 0 ? movie.year : "год неизвестен") +
        " · " +
        (movie.rating > 0 ? movie.rating.toFixed(1) : "—") +
        " из 10 · " +
        (movie.duration > 0 ? movie.duration + " мин" : "длительность неизвестна")
    );

    const sessionsLabel = makeElement("p", "movie-sessions");
    sessionsLabel.append("Сеансы: ");
    sessionsLabel.append(
      movie.sessions.length > 0 ? movie.sessions.join(", ") : "Сеансы пока не назначены"
    );

    const tagsBlock = makeElement("div", "movie-tags");
    movie.tags.forEach((tag) => {
      tagsBlock.appendChild(makeElement("span", "tag", tag));
    });

    card.append(title, meta, sessionsLabel, tagsBlock);
    list.appendChild(card);
  });
}

/* ---------- TODO 3: applyFilters ---------- */

function applyFilters() {
  const query = search.value.trim().toLowerCase();
  const selectedGenre = genre.value;

  const filtered = allMovies.filter((movie) => {
    const matchesQuery =
      query.length === 0 || movie.title.toLowerCase().includes(query);
    const matchesGenre =
      selectedGenre === "all" || movie.genre === selectedGenre;
    return matchesQuery && matchesGenre;
  });

  summary.textContent = "Найдено: " + filtered.length + " из " + allMovies.length;
  renderMovies(filtered);
}

/* ---------- TODO 4: fetchMovies ---------- */

async function fetchMovies(empty = false) {
  setStatus("Загрузка данных…", "info");

  try {
    const response = await fetch("/api/movies" + (empty ? "?empty=1" : ""));

    if (!response.ok) {
      throw new Error("Ошибка HTTP: " + response.status);
    }

    const data = await response.json();
    const movies = data && data.movies;

    if (!Array.isArray(movies)) {
      throw new Error("Сервер вернул некорректный формат: data.movies не массив");
    }

    allMovies = movies.map(normalizeMovie);

    setStatus(
      empty ? "Получен пустой ответ сервера" : "Загружено фильмов: " + allMovies.length,
      "success"
    );
    applyFilters();
  } catch (error) {
    allMovies = [];
    applyFilters();
    setStatus("Не удалось получить данные: " + error.message, "error");
  }
}

/* ---------- Обработчики и загрузка ---------- */

document.querySelector("#load-button").addEventListener("click", () => fetchMovies());

document.querySelector("#clear-button").addEventListener("click", () => fetchMovies(true));

search.addEventListener("input", applyFilters);
genre.addEventListener("change", applyFilters);

// TODO 5: начальная загрузка при открытии страницы
fetchMovies();
