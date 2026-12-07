# Personal Dashboard
Static HTML/CSS/JavaScript dashboard, no build step. Public demo configuration only.

Deploy these files at repository root, then Settings → Pages → Deploy from a branch → main → /(root).

Import your private JSON configuration on the dashboard using 导入个人配置. It is saved in browser localStorage; do not commit that JSON to GitHub. Import separately on each browser or installed home-screen app. Reset removes only the local configuration. Browser storage is not encrypted and is accessible to scripts on the same origin; do not store credentials or other secrets. No server-side sync. Edit public config.js only for non-sensitive defaults; edit your private JSON locally for your own schedules.
