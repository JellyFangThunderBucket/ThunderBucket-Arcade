# Privacy

ThunderBucket Arcade 1.0.0 does not create accounts or send scores, settings, or usage data.

- The web cabinet stores saves in browser `localStorage` under `thunderbucket.arcade.v1`. The Safari extension uses extension-local storage, and the native app uses its own on-device storage.
- Export creates a JSON backup at your request. Import reads the file you pick on the device.
- A damaged save may be copied to `thunderbucket.arcade.quarantine` for recovery.
- Coins are a local counter. There are no purchases, ads, analytics, or third-party game services.
- When you choose **Show launcher**, Safari can grant access to the current page to place the arcade iframe. ThunderBucket does not read page content or browsing history.
