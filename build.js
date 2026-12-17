/*
  Сборка сайта: из src/template.html + src/texts.js делает готовые страницы в папке dist/
    dist/index.html     — английская версия (адрес /)
    dist/sr/index.html  — сербская (/sr/)
    dist/ru/index.html  — русская (/ru/)
    dist/zh/index.html  — китайская упрощённая (/zh/)
  плюс robots.txt и sitemap.xml. Запуск:  node build.js
  Vercel / Cloudflare Pages запускают это сами при каждой публикации.

  Индексация поисковиками ВЫКЛЮЧЕНА по умолчанию (чтобы тестовые версии не попали в Google).
  Включить на боевом сайте: переменная окружения INDEXING=on в настройках хостинга.
*/
const fs = require("fs");
const path = require("path");

const SITE = "https://rakijamuseum.rs";          // основной домен — для canonical, hreflang, sitemap
const INDEXING = process.env.INDEXING === "on";
const T = require("./src/texts.js");
const LANGS = ["sr", "en", "ru", "zh"];                // порядок кнопок в шапке
const DEFAULT = "en";                            // язык главной страницы "/"
const HTML_LANG = { sr: "sr-Latn", en: "en", ru: "ru", zh: "zh-Hans" };   // <html lang> — с указанием латиницы
const HREF_LANG = { sr: "sr", en: "en", ru: "ru", zh: "zh-Hans" };
const LANG_LABEL = { sr: "SR", en: "EN", ru: "RU", zh: "中文" };   // подписи кнопок языка
// В брендбуке нет китайского логотипа — на /zh/ используется английский
const LOGO_LANG = { sr: "sr", en: "en", ru: "ru", zh: "en" };
const MAP_HL = { sr: "sr", en: "en", ru: "ru", zh: "zh-CN" };          // hreflang для Google
// Высоты логотипов (ширина: шапка 300, подвал 440, первый экран 520) — чтобы страница не «прыгала» при загрузке
const LOGO_H = {
  h:  { sr: 191, en: 177, ru: 155 },
  hd: { sr: 280, en: 259, ru: 228 },
  p:  { sr: 609, en: 554, ru: 480 }
};

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const url = (lang) => SITE + T[lang]._path;

function seoHead(lang) {
  const t = T[lang];
  const alternates = LANGS.map((l) => `<link rel="alternate" hreflang="${HREF_LANG[l]}" href="${url(l)}">`).join("\n  ")
    + `\n  <link rel="alternate" hreflang="x-default" href="${url(DEFAULT)}">`;
  const ogLocales = LANGS.filter((l) => l !== lang).map((l) => `<meta property="og:locale:alternate" content="${T[l]._locale}">`).join("\n  ");

  // Структурированные данные: Google понимает, что это музей, где он и когда открыт
  const schema = {
    "@context": "https://schema.org",
    "@type": ["Museum", "TouristAttraction"],
    "name": t.f_rights,
    "alternateName": LANGS.filter((l) => l !== lang).map((l) => T[l].f_rights),
    "description": t._desc,
    "url": url(lang),
    "logo": SITE + "/assets/logo/p-" + LOGO_LANG[lang] + ".webp",
    "image": SITE + "/assets/img/og-image.jpg",
    "address": {
      "@type": "PostalAddress",
      "streetAddress": "Skadarska 13",
      "addressLocality": "Beograd",
      "postalCode": "11000",
      "addressCountry": "RS"
    },
    "openingHoursSpecification": [{
      "@type": "OpeningHoursSpecification",
      "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
      "opens": "11:00",
      "closes": "20:00"
    }],
    "isAccessibleForFree": false,
    "publicAccess": true,
    "priceRange": "1500 RSD",
    "availableLanguage": ["sr", "en", "ru", "zh"],
    "hasMap": "https://www.google.com/maps/search/?api=1&query=Skadarska+13,+Beograd"
  };

  // Автоопределение языка — только на главной "/", только если человек ещё не выбирал язык сам.
  // Поисковик (язык браузера — английский) остаётся на "/", поэтому видит все версии по своим адресам.
  const redirect = lang !== DEFAULT ? "" : `
  <script>
    (function () {
      var saved = null; try { saved = localStorage.getItem("lang"); } catch (e) {}
      var map = { sr: "sr", hr: "sr", bs: "sr", me: "sr", sh: "sr", ru: "ru", uk: "ru", be: "ru", zh: "zh" };
      var list = navigator.languages || [navigator.language || ""];
      var pick = saved;
      if (!pick) for (var i = 0; i < list.length; i++) {
        var code = String(list[i]).slice(0, 2).toLowerCase();
        if (map[code]) { pick = map[code]; break; }
        if (code === "en") { pick = "en"; break; }
      }
      var paths = ${JSON.stringify(Object.fromEntries(LANGS.map((l) => [l, T[l]._path])))};
      if (pick && paths[pick] && paths[pick] !== "/") location.replace(paths[pick] + location.hash);
    })();
  </script>`;

  return [
    INDEXING ? `<meta name="robots" content="index, follow">` : `<meta name="robots" content="noindex, nofollow">`,
    `<link rel="canonical" href="${url(lang)}">`,
    alternates,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${esc(t.f_rights)}">`,
    `<meta property="og:title" content="${esc(t._title)}">`,
    `<meta property="og:description" content="${esc(t._desc)}">`,
    `<meta property="og:url" content="${url(lang)}">`,
    `<meta property="og:image" content="${SITE}/assets/img/og-image.jpg">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:locale" content="${t._locale}">`,
    ogLocales,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<script type="application/ld+json">${JSON.stringify(schema)}</script>`
  ].join("\n  ") + redirect;
}

function langLinks(lang) {
  return LANGS.map((l) =>
    `<a href="${T[l]._path}" hreflang="${HTML_LANG[l]}" lang="${HTML_LANG[l]}" data-lang="${l}"${l === lang ? ' aria-current="page"' : ""}>${LANG_LABEL[l]}</a>`
  ).join("\n      ");
}

function questions(lang) {
  return T[lang].q.map((x) =>
    `<li><p class="intro__q">${esc(x.q)}</p>${x.a ? `<p class="intro__a">— ${esc(x.a)}</p>` : ""}</li>`
  ).join("\n          ");
}

function render(lang) {
  const t = T[lang];
  const special = {
    SEO_HEAD: seoHead(lang),
    LANG_LINKS: langLinks(lang),
    QUESTIONS: questions(lang),
    _lang: lang,
    _logo: LOGO_LANG[lang],
    _mapHl: MAP_HL[lang],
    _htmlLang: HTML_LANG[lang],
    _hH: LOGO_H.h[LOGO_LANG[lang]], _hdH: LOGO_H.hd[LOGO_LANG[lang]], _pH: LOGO_H.p[LOGO_LANG[lang]]
  };
  let html = fs.readFileSync(path.join(__dirname, "src/template.html"), "utf8");
  html = html.replace(/\{\{(\w+)\}\}/g, (m, key) => {
    if (key in special) return special[key];
    // **текст** в texts.js → жирный
    if (typeof t[key] === "string") return esc(t[key]).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    throw new Error(`Нет текста "${key}" для языка ${lang} в src/texts.js`);
  });
  return html;
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const f of fs.readdirSync(src)) {
    const s = path.join(src, f), d = path.join(dst, f);
    fs.statSync(s).isDirectory() ? copyDir(s, d) : fs.copyFileSync(s, d);
  }
}

// ---------- Сборка ----------
const out = path.join(__dirname, "dist");
fs.rmSync(out, { recursive: true, force: true });
copyDir(path.join(__dirname, "assets"), path.join(out, "assets"));

for (const lang of LANGS) {
  const dir = path.join(out, T[lang]._path);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), render(lang));
}

fs.writeFileSync(path.join(out, "robots.txt"), INDEXING
  ? `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`
  : `User-agent: *\nDisallow: /\n`);

const today = new Date().toISOString().slice(0, 10);
const alt = LANGS.map((l) => `    <xhtml:link rel="alternate" hreflang="${HREF_LANG[l]}" href="${url(l)}"/>`).join("\n")
  + `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${url(DEFAULT)}"/>`;
fs.writeFileSync(path.join(out, "sitemap.xml"),
`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${LANGS.map((l) => `  <url>\n    <loc>${url(l)}</loc>\n    <lastmod>${today}</lastmod>\n${alt}\n  </url>`).join("\n")}
</urlset>
`);

console.log(`Готово: dist/ (${LANGS.join(", ")}), индексация: ${INDEXING ? "ВКЛЮЧЕНА" : "выключена"}`);
