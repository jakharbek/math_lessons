# Claude Server для Android

Приложение, которое запускает [claude-server](../claude-server/README.md) прямо на телефоне: ИИ-наставник курса
работает в Chrome на этом же телефоне, как на компьютере (`http://127.0.0.1:8137`). Терминал и ключ API не нужны —
вход по подписке Claude (Pro или Max).

Скачать: `claude-server.apk` на сайте курса (кнопка «Скачать Claude Server (APK)» на вкладке «Android» в панели
ИИ-наставника) или артефакт `apk` последней сборки workflow `android`.

## Как пользоваться

1. **Установить** — один раз, 5–10 минут: приложение скачивает Ubuntu Base 24.04 с `cdimage.ubuntu.com` (проверяет
   SHA-256), ставит в неё Node.js из Ubuntu и Claude Code официальным установщиком `claude.ai/install.sh`.
2. **Войти** — приложение запускает `claude auth login`, показывает кнопку «Открыть страницу входа»; если страница
   выдаёт код, его вставляют в поле приложения. Вход хранится только на телефоне (в данных приложения).
3. **Запустить** — сервер работает в службе переднего плана (значок в шторке, кнопка «Остановить» там же). Кнопка
   «Не усыплять сервер в фоне» снимает для приложения оптимизацию батареи.

«Обновить Claude Code» — `claude update`; «Журнал» — весь вывод установки и сервера (можно скопировать);
«Удалить установленное» — убирает Ubuntu, Claude Code и вход.

## Как устроено

Claude Code собирается только для Linux с glibc, поэтому приложение держит внутри себя Ubuntu и запускает её
через [proot](https://github.com/termux/proot) — без root и без Termux.

| Файл | Что делает |
|---|---|
| `Linux.kt` | пути и запуск `bash -c …` внутри Ubuntu через proot; подмена недоступных приложению файлов `/proc` |
| `Installer.kt` | Ubuntu Base: выбор свежего архива по `SHA256SUMS`, загрузка, проверка, распаковка tar.gz с правами и ссылками |
| `Hub.kt` | установка, вход, сервер и журнал; состояние для экрана (`StateFlow`) |
| `ServerService.kt` | служба переднего плана (`specialUse`), wake lock, уведомление с «Остановить» |
| `MainActivity.kt` | один экран: состояние, три шага, вход по ссылке и коду, журнал |

* proot — сборка Termux (пакеты `proot` и `libtalloc` с packages.termux.dev, как у proot-distro): в ней обработка
  seccomp-фильтра приложений Android (на x86_64 он запрещает старые вызовы `mkdir`, `dup2` — proot подменяет их).
  `tools/fetch-proot.sh` проверяет цепочку InRelease → Packages → .deb по SHA-256, кладёт файлы в `jniLibs` как
  `libproot.so`, `libproot-loader.so`, `libproot-loader32.so`, `libtalloc.so` (ссылку на talloc правит `patchelf`),
  потому что Android 10+ разрешает приложениям запускать программы только из `nativeLibraryDir`
  (`useLegacyPackaging = true` — библиотеки распаковываются при установке).
* `server.js` берётся из `../claude-server/server.js` при сборке (задача `copyServer`) и копируется в Ubuntu при
  каждом запуске — обновление приложения обновляет и сервер.
* Сервер получает `CLAUDE_SERVER_ALLOWED_ORIGINS=https://javharbek.uz` (блог автора); сайты курсов разрешены в
  `server.js` по умолчанию. Инструменты Claude Code, как и на компьютере, выключены.

## Сборка и проверка

```bash
bash android/tools/fetch-proot.sh          # proot для arm64-v8a и x86_64
cd android && ./gradlew assembleDebug assembleRelease lintRelease
```

Workflow `.github/workflows/android.yml` на каждую правку `android/` или `claude-server/server.js`: собирает APK,
прогоняет lint и проверяет отладочную сборку в эмуляторе Android 14 (`tools/emulator-test.sh`): приложение само
ставит Ubuntu, Node.js и Claude Code и запускает сервер (интент `--ez autotest true`, только в debug), тест ждёт
`/health`, сверяет `/v1/models` и CORS (сайт курса — 204, чужой сайт — 403). Вход в Claude в CI не проверяется.

`pages.yml` вызывает ту же сборку (без эмулятора) и публикует релизный APK как `claude-server.apk`.

**Подпись.** Если в секретах репозитория есть `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`,
`ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`, релиз подписывается этим ключом; иначе — отладочным ключом сборщика.
С постоянным ключом новые версии ставятся поверх старых; без него перед обновлением приложение нужно удалить.

```bash
keytool -genkeypair -v -keystore release.jks -alias claude-server -keyalg RSA -keysize 4096 -validity 10000
base64 -w0 release.jks   # → секрет ANDROID_KEYSTORE_BASE64
```
