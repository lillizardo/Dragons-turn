---
version: alpha
name: Трекер боя D&D
description: Светлая книжная дизайн-система для быстрого ведения боя в фэнтезийной настольной игре.
colors:
  primary: "#792F2A"
  primary-hover: "#61231F"
  secondary: "#49634A"
  tertiary: "#A9823E"
  background: "#F2E9D6"
  surface: "#FBF6E9"
  surface-raised: "#FFFDF5"
  surface-muted: "#EEE4D0"
  text: "#2D261F"
  text-secondary: "#62584C"
  text-disabled: "#827867"
  border: "#CDBE9E"
  divider: "#DED2B9"
  success: "#49634A"
  success-surface: "#E4EBDD"
  warning: "#78551F"
  warning-surface: "#F3E7C9"
  danger: "#8B3029"
  danger-surface: "#F4E2DC"
  focus: "#A9823E"
typography:
  display:
    fontFamily: "Oranienbaum, Georgia, 'Times New Roman', serif"
    fontSize: 42px
    fontWeight: 400
    lineHeight: 1.15
    letterSpacing: -0.02em
  brand:
    fontFamily: "Oranienbaum, Georgia, 'Times New Roman', serif"
    fontSize: 26px
    fontWeight: 400
  heading-lg:
    fontFamily: "Oranienbaum, Georgia, 'Times New Roman', serif"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 1.2
  dialog-title:
    fontFamily: "Oranienbaum, Georgia, 'Times New Roman', serif"
    fontSize: 26px
    fontWeight: 400
  heading-md:
    fontFamily: "Oranienbaum, Georgia, 'Times New Roman', serif"
    fontSize: 20px
    fontWeight: 400
    lineHeight: 1.3
  body-lg:
    fontFamily: "Golos Text, 'Segoe UI', Arial, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  body-md:
    fontFamily: "Golos Text, 'Segoe UI', Arial, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.45
  body-sm:
    fontFamily: "Golos Text, 'Segoe UI', Arial, sans-serif"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.4
  label:
    fontFamily: "Golos Text, 'Segoe UI', Arial, sans-serif"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: 0.04em
  data:
    fontFamily: "Golos Text, 'Segoe UI', Arial, sans-serif"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 1.3
    fontFeature: "tnum"
  participant:
    fontFamily: "Golos Text, 'Segoe UI', Arial, sans-serif"
    fontSize: 16px
    fontWeight: 500
  status:
    fontFamily: "Golos Text, 'Segoe UI', Arial, sans-serif"
    fontSize: 13px
    fontWeight: 500
  condition:
    fontFamily: "Golos Text, 'Segoe UI', Arial, sans-serif"
    fontSize: 13px
    fontWeight: 400
  table-header:
    fontFamily: "Golos Text, 'Segoe UI', Arial, sans-serif"
    fontSize: 12px
    fontWeight: 500
  button:
    fontFamily: "Golos Text, 'Segoe UI', Arial, sans-serif"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.2
  caption:
    fontFamily: "Golos Text, 'Segoe UI', Arial, sans-serif"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.4
rounded:
  xs: 4px
  sm: 6px
  md: 8px
  lg: 12px
  xl: 14px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  sm-md: 12px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 40px
  page-gutter: 24px
  page-gutter-mobile: 16px
  card-padding: 16px
  toolbar-padding: 24px
  toolbar-padding-mobile: 16px
  toolbar-row-gap: 16px
  table-row-padding-block: 16px
  table-row-padding-inline: 16px
  table-column-gap: 12px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface-raised}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: 10px 16px
    height: 40px
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.surface-raised}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: 10px 16px
    height: 40px
  button-danger:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.danger}"
    borderColor: "{colors.danger}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: 10px 16px
    height: 40px
  toolbar-panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: "{spacing.toolbar-padding}"
    rowGap: "{spacing.toolbar-row-gap}"
  table-header:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.text-secondary}"
    typography: "{typography.data}"
    padding: 12px 16px
  participant-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    dividerColor: "{colors.divider}"
    padding: 16px
    columnGap: 12px
  participant-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: "{spacing.card-padding}"
  input:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    padding: 10px 12px
    height: 40px
  condition-chip:
    backgroundColor: "{colors.warning-surface}"
    textColor: "{colors.warning}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: 4px 8px
  turn-complete:
    backgroundColor: "{colors.success-surface}"
    textColor: "{colors.success}"
    rounded: "{rounded.full}"
    padding: 6px 10px
  dialog:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text}"
    rounded: "{rounded.xl}"
    padding: 24px
---

## Overview

Трекер боя — рабочий инструмент мастера Dungeons & Dragons. Интерфейс должен ощущаться как аккуратная страница фэнтезийного справочника: тёплая бумага, выразительные заголовки с засечками, чернильный текст и сдержанные бордовые акценты. При этом участники, HP, инициатива и статусы должны считываться быстро во время игры. Визуальная выразительность подчинена ясности и скорости действий.

Основной сценарий — вести один бой на одном экране: добавлять участников, менять HP, отмечать ход и переходить к следующему раунду. Компоновка ориентируется на широкий веб-экран с панелью управления над таблицей участников. Первая версия светлая, с ровным однотонным бежевым фоном `#F2E9D6`. Палитра и шрифты из токенов выше сохраняются; тёмные поверхности и голубые акценты референса не переносятся. Адаптация под тёмную тему планируется на будущее и не меняет правила текущей палитры.

## Colors

Палитра напоминает светлый пергамент и старую печатную страницу. Тёплый фон и поверхности поддерживают книжное настроение, тёмные чернила сохраняют контраст, бордовый выделяет главное действие. Зелёный сообщает о завершённом ходе и спокойном состоянии, красный — об ошибке, опасности или выбытии. Золотистый используется только как небольшой акцент или маркер фокуса.

Используйте `text` для основного текста и `text-secondary` для пояснений и вторичных подписей. `border` и `divider` должны отделять группы, не превращаясь в декоративную сетку. Сохраняйте контраст текста не ниже WCAG AA: 4.5:1 для обычного текста и 3:1 для крупного текста и значимых графических элементов.

## Typography

**Oranienbaum** используется для названия в шапке (26 px), заголовка «Порядок боя» (42 px), заголовка «Участники» (28 px) и заголовков диалогов (26 px). Все эти элементы используют обычное начертание `400`. Другие уровни заголовков — 20 px и `400`. Запасные семейства: Georgia, Times New Roman, serif.

**Golos Text** используется для основного текста, имён, кнопок, полей, числовых характеристик и подписей. Имена участников — 16 px / `500`; основной текст и описания — 14 px / `400`; кнопки — 14 px / `500`; HP, AC, инициатива и номер раунда — 15–16 px / `500` с табличными цифрами. Статусы — 12–13 px / `500`, метки состояний — 12–13 px / `400`, заголовки колонок и мелкие подписи — 11–12 px / `500`. Надпись «Dungeons & Dragons» в шапке — 12 px / `500`. Запасные семейства: Segoe UI, Arial, sans-serif.

Шрифты подключаются через Google Fonts с `display=swap`; кодировка страницы остаётся UTF-8, выбранные семейства включают кириллические глифы. Лицензии семейств — SIL Open Font License 1.1: [Oranienbaum](https://github.com/google/fonts/blob/main/ofl/oranienbaum/OFL.txt), [Golos Text](https://github.com/google/fonts/blob/main/ofl/golostext/OFL.txt). Локальные файлы шрифтов в проект не копируются.

## Background

Фон страницы — ровная однотонная заливка `background` (`#F2E9D6`). Не добавляйте поверх фона текстуры, изображения или слои с прозрачностью. Поверхности карточек и полей сохраняют собственные цвета из палитры. Соблюдайте контраст не ниже WCAG AA: 4.5:1 для обычного текста и 3:1 для крупного текста и значимых графических элементов.

## Layout

Сохраняйте бренд и заголовок приложения. Панель управления боем располагается над таблицей: существующие действия боя группируются в верхнем ряду панели, контрол раунда — отдельным блоком ниже. Панель и список выровнены по одной центральной ширине; рабочее содержимое ограничивает чрезмерно длинные строки.

Таблица — главный элемент страницы. На широком экране используйте CSS Grid с колонками «Инициатива», «Существо / Персонаж», «Тек. / Макс. HP», «КД» и «Действия». Сохраняйте числовые значения и текущий способ редактирования PRD: инициатива и имя не становятся новыми полями inline-редактирования. Внутри ячейки участника размещайте имя на основной линии, а ниже — существующие метки и компактный контрол добавления состояния. Статус хода входит в группу действий строки; при 0 HP показывайте текст «Выбыл» вместо переключателя хода. В заголовке таблицы допустимы тонкие вертикальные разделители колонок, между строками — тонкие горизонтальные разделители.

На узком экране сетка перестраивается в вертикальные карточки без горизонтальной прокрутки. Все поля, метки и действия остаются доступными; порядок чтения сохраняет связь между участником и его данными. В пустом состоянии предложите добавить первого участника.

Используйте шкалу отступов на основе 4 px. Основной шаг — 8 px; между рядами панели управления и смысловыми группами — 16 px; внутренние поля панели — 24 px на широком экране и 16 px на узком. Строки таблицы получают около 16 px по вертикали и по краям, промежутки колонок — около 12 px. Боковые поля на мобильном экране — не меньше 16 px. В диалогах сохраняйте ясное разделение полей, пояснений и действий.

## Elevation & Depth

Глубина создаётся оттенками пергаментных поверхностей и тонкими границами, а не тяжёлыми тенями. Панель управления и таблица отделяются от фона тоном и контуром. Строки разделяются линиями, без отдельной тени у каждой строки. Диалоги располагаются поверх нейтрального затемнения; для них допустима мягкая рассеянная тень. Не добавляйте тени ко всем кнопкам и полям.

## Shapes

Сохраняйте текущие радиусы токенов: 6 px для полей и небольших меток, 8 px для кнопок и контролов, 12 px для панели и поверхности таблицы, 14 px для диалогов. Кнопки не превращаются в капсулы; полностью круглую форму оставьте небольшим индикаторам и компактному статусу хода. Контуры должны быть чёткими, но неброскими.

## Material UI

Используйте уже выбранную библиотеку Material UI для базовых контролов и поверхностей. Цвета, шрифты, скругления и состояния MUI настраиваются темой из токенов этого файла. Компоновка таблицы участников остаётся CSS Grid.

- Панель управления, блок раунда и поверхность таблицы: `Paper`.
- Основные и вторичные действия, добавление меток: `Button`; круглые кнопки раунда и действий строки: `IconButton`.
- Значения HP в строке и поля форм: `TextField`.
- Окна добавления, редактирования, меток и подтверждений: `Dialog`, `DialogTitle`, `DialogContent`, `DialogActions`.
- Состояния и текстовые статусы: `Chip`; выбор встроенных состояний и отметка хода: `ToggleButton`.
- Полоса здоровья: `LinearProgress`, дополненная числом HP.
- Ошибки ввода: `Alert` либо сообщение рядом с соответствующим полем.

Не заменяйте Material UI интерактивными элементами с несогласованным внешним видом. Иконки и пиктограммы не должны требовать добавления новой библиотеки.

## Components

- **Панель управления:** существующие основные действия сгруппированы в первом ряду. «Добавить участника» — бордовая кнопка MUI `Button`; «Новый бой» — контурная кнопка опасного действия с текстом и рамкой `danger`, требующая подтверждения. Отдельные «Сбросить раунд» и сброс боя без подтверждения не добавляются.
- **Раунд:** номер находится между кнопками уменьшения и перехода к следующему раунду. Используйте компактный сегментированный контроль с тонкой границей; уменьшение недоступно ниже раунда 1. Переход вперёд сбрасывает отметки ходов согласно PRD.
- **Заголовок таблицы:** используйте тонально отличимую поверхность `surface-muted`, ясные подписи и равномерную сетку колонок. Вертикальные разделители допустимы только в заголовке; сами строки отделяются горизонтальными `divider`.
- **Строка или карточка участника:** имя и метки образуют идентификационный блок; инициатива, HP, КД и действия имеют постоянные места и ясные подписи. Значения инициативы и имени остаются обычным отображением с открытием существующего редактирования. Текущие и максимальные HP можно менять прямо в строке. Полоса HP дополняет числовые значения, но не заменяет их. Статус хода отображается переключателем MUI `ToggleButton` в группе действий строки. При 0 HP строка приглушается умеренно, а состояние «Выбыл» получает отдельную текстовую метку.
- **Состояния:** встроенные и собственные метки отображаются компактными MUI `Chip` и различаются текстом. Контрол «＋ Состояние» оформляется как компактная контурная MUI `Button` и открывает существующее окно управления метками. Цвет не является единственным способом сообщить статус; заметки визуально отличаются от встроенных состояний, не конкурируя с основными данными.
- **Диалоги и подтверждения:** диалоги добавления, редактирования и управления метками используют `surface-raised`, ясные заголовки, подписи полей, пояснения и заметные кнопки сохранения/отмены. Ошибки ввода показываются рядом с формой и не полагаются только на цвет.
- **Фокус и наведение:** интерактивные элементы имеют видимое состояние фокуса с использованием `focus`. Наведение слегка меняет тон поверхности или акцента и не сдвигает разметку.

## Do's and Don'ts

- Делайте инициативу, HP, AC, номер раунда и статус хода заметными при беглом просмотре.
- Используйте бордовый как основной акцент, а зелёный, золотистый и красный — только по их смысловым ролям.
- Сохраняйте удобные области нажатия и видимый клавиатурный фокус.
- Сочетайте книжные заголовки с простым интерфейсным шрифтом для полей и плотных данных.
- Не переносите в трекер адреса, оплату, скидки, аватары, портреты монстров или другие функции из референсов, которых нет в PRD.
- Не используйте мелкий плотный набор из страницы характеристик для списка участников.
- Не используйте цвет как единственный носитель состояния и не приглушайте выбывшего участника до нечитаемости.
- Не добавляйте текстуры или иллюстрации поверх однотонного фона, затемнённые стеклянные панели и голубые акценты из референса.
- Не добавляйте ручную сортировку, управление колонками, копирование ссылки, перетаскивание или перестановку участников, отдельный сброс раунда и другие функции, которых нет в PRD.
- Не добавляйте декоративные орнаменты или рамки, которые затрудняют быстрое ведение боя.
- Не смешивайте несколько конкурирующих акцентных цветов, чрезмерные тени и разные стили скругления на одном экране.
