# Social preview artwork

The default Open Graph and Twitter card uses the 1200 × 630 PNG at [joshvalentino.com/social/portfolio-default.png](https://joshvalentino.com/social/portfolio-default.png). Edit the [SVG source](artwork/portfolio-default.svg) and update the PNG together. The SVG lives outside the public directory.

## Regenerate the PNG

From the repository root on Windows with the existing locked dependencies installed, run the following in PowerShell.

~~~powershell
node --input-type=module -e "import sharp from 'sharp'; await sharp('docs/artwork/portfolio-default.svg').flatten({ background: '#292A2D' }).png({ compressionLevel: 9, adaptiveFiltering: true }).toFile('public/social/portfolio-default.png');"
~~~

The checked-in PNG was rendered with Node 24.19.0 and Sharp 0.35.3 (libvips 8.18.3, librsvg 2.62.3), using the installed Windows Georgia Bold and Arial Regular fonts. The font files stay on the system. Use the same renderer and fonts for byte-identical regeneration. Other rendering environments can change glyph shape and antialiasing. The artwork extends the reference canvas from 627 to 630 px by adding 3 px of charcoal at the bottom.

## Metadata and platform checks

[Site data](../src/data/site.ts) defines the default title and the separate search and social descriptions. [BaseHead](../src/components/BaseHead.astro) emits metadata in static HTML. Routes that provide their own descriptions keep those values for search and social. Routes using the default image inherit the new artwork, PNG MIME type, and image alternative text at the existing URL.

After approval and deployment, verify the homepage source and PNG at the public URL, then check the extracted preview in [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/). The stable URL can retain a cached preview. LinkedIn documents that a refresh affects previews for new posts. How an existing Featured card stores or displays its fields still needs to be checked on the profile. [LinkedIn cache guidance](https://www.linkedin.com/help/linkedin/answer/a6269011)

In Featured, use **Portfolio** for the title and **Engineering, technology and independent computational research.** for the description if the card exposes editable fields. Check the resulting desktop and mobile card. [LinkedIn Featured help](https://www.linkedin.com/help/linkedin/answer/a550399/manage-featured-samples-of-your-work-on-your-linkedin-profile)
