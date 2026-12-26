# OpenModmail icons

## discord/

128x128 emojis, ready to upload. The file name becomes the emoji name (`:om_reply:`).

- For the bot: Discord Developer Portal > your app > Emojis. The bot can then use them in any server.
- For one server: Server Settings > Emoji.

In bot messages use `<:om_reply:ID>`, and `<a:om_loading:ID>` for the animated one.

## dashboard/

`icons.svg` holds every icon except `loading`. Host it on the same domain as the dashboard.

```html
<svg class="om-icon" aria-hidden="true"><use href="/icons.svg#reply"></use></svg>
```

```css
.om-icon {
  width: 20px;
  height: 20px;
  color: inherit;
  --om-accent: #ffc61a;
}
```

The main shape follows the text colour; `--om-accent` sets the yellow part.
`svg/` has the same icons one by one, plus the animated `loading.svg`. Paste them inline, since in an `<img>` the main shape is always black.

Icons: logo, mail, open, close, reply, anon, note, edit, delete, claim, user, mod, block, alert, priority, snooze, tag, log, attach, search, settings, yes, no, loading

## Changes made in this repository

The files here were rebuilt from the original vector shapes. Each glyph is cropped to the same padding, and the Discord emoji have a transparent background with a thin dark outline instead of the dark tile, so they read on both dark and light Discord themes. `om_loading.gif` is rebuilt the same way. The bot uploads these files as application emoji and the dashboard serves `icons.svg` from its public folder.
