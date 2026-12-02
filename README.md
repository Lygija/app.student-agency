# student-agency-app
Open design preview of the Student Agency app: mockups, interactive prototype and design tokens. Demo data only.

> **Early design preview · demo data · in development.**
> This is not a working service. Programs, names, e-mails and statuses shown here are fictional examples. Nothing here is an offer, a price list or a promise of placement. Prices are intentionally not shown.

**Ранний предварительный просмотр дизайна · демонстрационные данные · в разработке.** Это не работающий сервис: программы, имена, e-mail и статусы вымышлены. Ничто здесь не является предложением, прайс-листом или обещанием трудоустройства. Цены намеренно не показываются.

## What is inside / Что внутри

| Path | Content |
|---|---|
| [`docs/index.html`](docs/index.html) | showcase page (entry point for GitHub Pages) / витрина |
| [`docs/prototype/`](docs/prototype/index.html) | clickable prototype, 4 scenarios, no server, no network requests / кликабельный прототип |
| [`docs/mockups/`](docs/mockups/index.html) | mockups: phone 390/360 px, tablet 768 px, desktop 1280 px, light and dark / макеты |
| [`docs/directions/`](docs/directions/index.html) | three visual directions of the home screen / три визуальных направления |
| [`docs/web/`](docs/web/) | shared layer: `tokens.css` (generated), `ui.css`, `screens.js` (fictional data) |
| [`docs/fonts/`](docs/fonts/) | Manrope and Inter, SIL Open Font License 1.1 (license texts included) |
| [`tokens/tokens.json`](tokens/tokens.json) | design tokens, W3C Design Tokens format — the single source of colors, type, spacing |
| [`design-system/`](design-system/) | design system notes (Russian): principles, color, typography, components, platform adaptation |
| [`tools/`](tools/) | `tokens_to_css.py` (tokens → CSS), `check_contrast.py` (WCAG 2.2 contrast of every token pair) |

The pages work offline when opened directly from disk; they make no requests to third-party servers.

## Checks / Проверки

```bash
python3 tools/tokens_to_css.py --check   # docs/web/tokens.css matches tokens/tokens.json
python3 tools/check_contrast.py          # every text/background, badge, border and focus pair, both themes
```

Both must exit with code 0. No dependencies besides Python 3.

## GitHub Pages

Not enabled. The repository owner decides. The site is ready to be served from the `/docs` folder: Settings → Pages → Source: *Deploy from a branch* → Branch: `main`, folder `/docs` → Save. The `docs/.nojekyll` file disables Jekyll processing.

## License / Лицензия

**No license has been chosen yet** — until the owners decide, all rights are reserved: you may view the material, but not reuse it. Лицензия не выбрана.
Exceptions: the fonts in `docs/fonts/` remain under the SIL Open Font License 1.1. The Student Agency name and logo are trademarks of the agency and are not licensed — see [`NOTICE.md`](NOTICE.md).

## Status / Статус

Design proposal under review. Nothing here is approved for production.
