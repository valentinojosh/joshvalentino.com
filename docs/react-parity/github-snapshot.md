# Refreshing the GitHub profile snapshot

`src/Assets/github.png` is a dated, static capture of the public GitHub profile. Astro serves it as a local PNG. The full-size link works on desktop and mobile.

To refresh manually:

1. Open the public profile in a fresh anonymous browser on the Overview tab. Use its default contribution period.
2. Frame the current profile, README, all pins, and complete contribution calendar. Keep account controls, browser chrome, and the activity feed outside the capture.
3. Replace `src/Assets/github.png` with the reviewed PNG. Keep the same path so Astro emits a new hashed asset automatically. The legacy mini/backup images are not used by the new component.
4. Update the dated alt text on the Projects page.
5. Build locally and inspect `/projects/#github` at phone and desktop widths. Verify that the full-size link opens the local PNG and the separate profile action still points to the public profile.
