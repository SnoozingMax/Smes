# smes

A clean, fast replacement for the St. Margaret's student portal. It shows today's classes, what's due, and your grades. It lives at `smes.myschoolapp.com/max` and uses whatever account is signed in, so every student sees their own stuff.

## Laptop (Chrome / Brave)

1. Download this repo and unzip it
2. Go to `chrome://extensions` (or `brave://extensions`) and turn on Developer mode
3. Load unpacked → pick the `extension` folder
4. Go to `my.smes.org/max` (or click the extension icon)

## iPad / iPhone (Safari, no App Store needed)

1. In Safari, bookmark any page
2. Edit the bookmark: name it `smes` and paste this as the URL:

```
javascript:(()=>{const s=document.createElement('script');s.src='https://snoozingmax.github.io/smes/smes.js?'+Date.now();document.head.appendChild(s)})()
```

3. Sign in to the portal, open `smes.myschoolapp.com/max`, then tap the `smes` bookmark

## Files

- `smes.js` the site (used by the bookmarklet)
- `extension/` the Chrome/Brave extension
- `smes.user.js` userscript version (Userscripts app, Tampermonkey, etc.)
