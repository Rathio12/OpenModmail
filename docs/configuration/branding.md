# Branding

OpenModmail lets you customize how your instance looks to staff and how the bot appears on Discord.

## Bot name, logo, banner, and accent color

These are editable in the dashboard:

1. Sign in as an Owner or Admin.
2. Open **Settings > Customization**.
3. Change the bot name, logo, banner, or accent color, then save.

Saving updates the bot's Discord avatar and banner to match. Discord may take a short time to show the new avatar or banner everywhere.

Until you set your own, the bot uses the OpenModmail logo as its avatar and the OpenModmail banner as its banner. Both are PNG files in `apps/bot/assets/`. The first time the bot starts it uploads them, which replaces any avatar or banner you set by hand in the Discord developer portal. Setting a logo or banner here replaces the default; clearing it brings the default back.

### What changes where

| Setting       | Dashboard | Bot profile | DM embeds    |
| ------------- | :-------: | :---------: | ------------ |
| Name          |    Yes    |             | Footer text  |
| Accent colour |    Yes    |             | Embed colour |
| Logo          |    Yes    |   Avatar    | Footer icon  |
| Banner        |           |   Banner    |              |

> [!IMPORTANT]
> Discord accepts **PNG, JPEG or GIF** (up to 8 MB) for the bot avatar and banner. SVG files are rejected. If the image cannot be applied, the error appears on **Discord integration**.

> [!NOTE]
> If a change does not appear on Discord, check the bot logs with `docker compose logs bot`.

## Default assets in the repository

The defaults used in this repository are kept in `docs/assets/`:

| File                                                             | Purpose                                          |
| ---------------------------------------------------------------- | ------------------------------------------------ |
| [`docs/assets/logo.svg`](../assets/logo.svg)                     | Default square logo (256 × 256)                  |
| [`docs/assets/banner-light.svg`](../assets/banner-light.svg)     | README banner for light backgrounds (1360 × 480) |
| [`docs/assets/banner-dark.svg`](../assets/banner-dark.svg)       | README banner for dark backgrounds (1360 × 480)  |
| [`docs/assets/social-preview.png`](../assets/social-preview.png) | GitHub social preview (1280 × 640)               |

These files are used for the project's README and documentation. A running instance does not read them (the bot ships its own PNG copies for its Discord profile); upload your own logo and banner in **Settings > Customization**.

## Attribution

The OpenModmail license requires credit to the original project in the README or main documentation and in a visible place in the running product. Keep the credit line "Based on OpenModmail - https://github.com/Rathio12/OpenModmail" when you rebrand. See the [License section of the README](../../README.md#license).

## Related

- [Environment variables](environment.md)
- [Discord setup](discord.md)
