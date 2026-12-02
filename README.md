# Onipat

**Capture every image, explore everywhere.**

A lightweight, free browser extension that patches the internet: download images from anywhere, read pages without clutter, silence annoying sites, and inspect pages with a built-in lite dev toolkit.

`v3.09.4 Mega Horizon` · Firefox 128+ · Chrome / Edge 111+ · MIT License

---

## Why Onipat?

I was frustrated when I wanted to download images from a website and it made me log in first. I looked for a tool that could grab all those locked photos, and surprisingly none of them worked as well as I had hoped. So I built Onipat myself: a tool that helps you save images from all over the internet, no matter how blocked or difficult they are.

Since then it has grown into a small collection of patches for everyday browsing, while keeping the same goal: solve real problems without unnecessary complexity.

## The name

"Onipat" is a play on **"only patch"**: one single, universal patch for the things the web gets wrong. It is meant to simplify, not to add noise.

## Features

**Media**
- **Media scanner** (`Alt+F`): scan a page for its images, video and audio, preview what it found, and download it.
- **Media bar**: hover an image or video to download it, copy its link, or open it in the viewer.
- **Image viewer**: pop-up viewer with mouse and keyboard zoom, pan, rotate, flip, and a status bar showing source, size, resolution, color mode and file size.

**Reading**
- **Reader mode** (`Alt+R`): strips menus, ads and sidebars from articles and shows clean text and images in a pop-up, with light / paper / gray / dark themes, adjustable font, size and column width.

**Blocking and privacy**
- Ad, tracker and anti-adblock handling, plus an optional AAK filter list you can add to your adblocker.
- Blocks Google's "Sign in with Google" pop-up without breaking the sign-in button.
- **Autoplay blocker**: stops video and audio from starting by themselves on page load, and after SPA-style page changes (for example on YouTube).
- **Do-not-disturb**: automatically declines unsolicited notification, location and camera/microphone permission prompts.
- Referer control, clean-link copying and redirect skipping.

**Performance**
- Options to reduce CPU, GPU and memory use on heavy pages, and to discard background tabs.

**Developer tools (lite)** (`Alt+Shift+D`)
- Element tree, live style editing, custom CSS, color picker and palette scan, font inspector, contrast checker, layout guides (dashed alignment lines, grid splits, distance measuring), page audit, console with autocomplete, and a network inspector.

**Everything else**
- **Per-site exclusions**: turn off any group of features on specific websites, from the settings page or from the tab / toolbar-icon right-click menu.
- Light and dark settings pages, selectable toolbar icon styles, and quick presets (Light, Balanced, Max savings).
- Available in English, Vietnamese and Japanese.

## Install

### Firefox

Install Onipat from **Firefox Add-ons**: [https://addons.mozilla.org/vi/firefox/addon/onipat/](https://addons.mozilla.org/vi/firefox/addon/onipat/). Updates are delivered automatically by the store.

### Chrome / Edge (and other Chromium browsers)

Onipat is not on the Chrome Web Store, so it is installed as an unpacked extension.

1. Download `onipat-chrome.zip` from the [Releases](../../releases) page and extract it.
2. Open `chrome://extensions` (or `edge://extensions`).
3. Turn on **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the extracted folder.
5. Done. Open the settings page from the Onipat toolbar icon.

## Update

- **Firefox:** nothing to do. The store updates it for you.
- **Chrome / Edge:**
  1. Download the latest `onipat-chrome.zip` from the Releases page.
  2. Replace the files in your existing Onipat folder with the new ones.
  3. Go to `chrome://extensions`, find Onipat and click the **Reload** icon.

Your settings are kept across updates.

## Shortcuts

| Shortcut | Action |
| --- | --- |
| `Alt+F` | Open the media scanner |
| `Alt+R` | Open reader mode for the current page |
| `Alt+Shift+D` | Toggle the developer tools panel |

You can change them in your browser's extension shortcut settings. Scanner, reader and developer tools are also available from the page's right-click menu.

## Contribution

This project is released under the **MIT License**, so feel free to use, modify and share it. If you find a bug or have an idea, open an **issue** or submit a **pull request**.

## Credits

- Onipat's anti anti-adblock handling uses filter data from the [Anti-Adblock Killer](https://github.com/reek/anti-adblock-killer) project. Thanks to everyone who maintains it.
- Onipat’s video downloader employs techniques such as segment stitching and HLS (m3u8) downloading, and it also utilizes the [GenDownload API](https://gendownload.com/). Thanks to Cường Nv and the J2TEAM Vietnam community.

## Author

- **PhucPower300121**: <https://github.com/PhucPower300121>