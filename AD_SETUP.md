# Monetization Guide - PornoKol

Ad zones have been injected into all 113 pages. Here's how to activate real ads.

## Ad Slots Already Added

| Slot | Size | Location |
|------|------|----------|
| Top Banner | 728x90 | Below site header |
| Bottom Banner | 728x90 | Above footer |
| Inline Banners | 728x90 | Every 12th video thumbnail |
| Sticky Bottom | 320x50 / 728x60 | Fixed to bottom of screen |

## Recommended Adult Ad Networks

### 1. ExoClick (Best for beginners)
- URL: https://www.exoclick.com
- Minimum payout: $100
- Payment: PayPal, Paxum, wire
- Sign up, create ad zones, copy the `<ins>` or `<script>` tags

### 2. JuicyAds
- URL: https://www.juicyads.com
- Good for banners and popunders

### 3. Adsterra
- URL: https://adsterra.com
- Supports adult traffic
- Good for popunders, banners, native ads

### 4. TrafficJunky (Pornhub's network)
- URL: https://www.trafficjunky.com
- Premium adult traffic

## How to Activate Your Codes

1. Sign up at one of the networks above
2. Create ad zones for each size (728x90 banner, 300x250, popunder, etc.)
3. Copy the ad code they give you
4. Open `ads.js` in this folder
5. Replace the placeholder `<div>` blocks with your real ad code inside `createAdSlot()`

### Example - ExoClick Banner

Replace this in `ads.js`:
```js
// Generic placeholder
div.innerHTML = '<!-- Top Banner - Replace with your ad code -->' +
    '<div style="...">Top Banner (728x90)</div>';
```

With your ExoClick code:
```js
div.innerHTML = '<ins class="adsbyexoclick" data-zoneid="1234567"></ins>' +
    '<script async src="https://a.exoclick.com/tag.php"></script>';
```

### Popunder

Uncomment the `setupPopunder()` section in `ads.js` and add your redirect URL.

## Important Notes

- **Traffic requirement**: Most networks need at least 1,000-5,000 daily visitors to approve you
- **Content rules**: Make sure your uploaded content is legal and you have rights to it
- **HTTPS**: Deploy with HTTPS for better ad rates and modern browser compatibility
- **Server must be running**: `npm install && npm start`

## Admin Account

Default: `admin` / `admin123`

Approve user submissions in `/pornokol.net/en/admin.html` before they go live.
