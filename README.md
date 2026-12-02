# Forge

Установите зависимости командой `npm ci` и запустите приложение через `npm start`.
На Linux x64 маршрут `/test/` использует Chromium из npm-зависимостей.
На других платформах установите Chromium командой `npx playwright install chromium`.
Если окружение запрещает запуск Chromium, Forge может выполнить встроенный
обработчик `onclick` для `#bt` в изолированном JavaScript-рантайме.

## WordPress

При первом запросе к `/wordpress/` Forge запускает WordPress Playground с
SQLite и создаёт пост ID 1. Это публичный экземпляр для чтения, база
инициализируется заново при перезапуске процесса. Публичный адрес
`forge-dobrov.onreza.app` настроен в приложении. Для другого домена задайте
`WORDPRESS_PUBLIC_URL` с полным адресом, включая `/wordpress/`.

### WordPress с постоянной базой MariaDB

Укажите `WORDPRESS_DB_PASSWORD` в окружении или в локальном файле `.env`,
затем запустите `docker compose up -d wordpress`. После запуска WordPress и
MariaDB выполните команды для чистой базы данных. Задайте
`WP_ADMIN_PASSWORD` и `WP_ADMIN_EMAIL` в окружении перед установкой.

```sh
docker compose run --rm wp wp core install --url=http://localhost:3000/wordpress/ \
  --title=Forge --admin_user=asmat1k --admin_password="$WP_ADMIN_PASSWORD" \
  --admin_email="$WP_ADMIN_EMAIL" --skip-email
docker compose run --rm wp wp post update 1 --post_title=asmat1k
docker compose run --rm wp wp option update permalink_structure '/%postname%/'
```

При развёртывании укажите внешний адрес Forge с суффиксом `/wordpress/` в
`--url`. Для подключения контейнера запустите Forge командой
`WORDPRESS_UPSTREAM=http://127.0.0.1:8080 npm start`.

Главная страница доступна по `/wordpress/`, пост — по
`/wordpress/wp-json/wp/v2/posts/1`.

## Pug

`POST /render/?addr=...` принимает JSON-объект со значениями `random2` и
`random3`. В удалённом шаблоне доступны обычная разметка Pug, статические
атрибуты и экранируемые ссылки на поля, например `p= random2` и
`p Число: #{random3}`.
