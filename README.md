# Forge

Установите зависимости командой `npm ci` и запустите приложение через `npm start`.
Для маршрута `/test/` установите Chromium командой `npx playwright install chromium`.
На Linux без системных библиотек Chromium используйте `npx playwright install --with-deps chromium`.

## WordPress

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
`--url`. Express подключается к WordPress по адресу `http://127.0.0.1:8080`.
При необходимости адрес меняется через `WORDPRESS_UPSTREAM`.

Главная страница доступна по `/wordpress/`, пост — по
`/wordpress/wp-json/wp/v2/posts/1`.

## Pug

`POST /render/?addr=...` принимает JSON-объект со значениями `random2` и
`random3`. В удалённом шаблоне доступны обычная разметка Pug, статические
атрибуты и экранируемые ссылки на поля, например `p= random2` и
`p Число: #{random3}`.
