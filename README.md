# GOG for ikki

A plugin for [ikki](https://github.com/rurutheGeek/ikki) that adds the games you own on GOG
to your library, once a day.

**Experimental:** tested with sample answers of GOG, not yet with an account.

## Setup

1. As an administrator, add it under **Settings → Plugins → Browse** and allow it
2. Under **Settings → Integrations** choose **GOG: owned games** and open
   **Log in to the service**
3. After the login, GOG opens an empty page. Copy its address and paste it into the form at
   once: the code in it works once and only for some minutes

## What to know

GOG has no interface for this that is open to others. The plugin logs in the way GOG's own app
does, and this may stop working at any time. ikki does not see your password, but what it
stores (`ikki.db`, and so its backups) gives access to your account at GOG until the login
ends. Deleting the integration deletes it there.

With a key for IGDB, games are found by their number at GOG, or else by their exact name.

## Development

`node --test` runs the tests. They need nothing else.

GPL-3.0
