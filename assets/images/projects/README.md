# Project cover images

Both pages load each cover as WebP at 480, 800, 1200 and 1600px wide, using
`srcset` and `sizes`, so the browser downloads only the size it needs. Covers
are lazy-loaded and decoded asynchronously, so they never block the first paint.

| Project                | Files                       |
| ---------------------- | --------------------------- |
| Fix My Bad Resume      | `fix-my-bad-resume-*.webp`  |
| Sanad                  | `sanad-*.webp`              |
| Unis Market            | `unis-market-*.webp`        |
| Refit: Reset Your Life | `refit-*.webp`              |
| Last Trial             | `last-trial-*.webp`         |

The full-size PNG originals (about 10 MB in total) are kept outside the
repository, because the site never serves them (Assignment 3 §5).

To replace a cover, export the four widths from an original at least 1600px
wide, for example with `cwebp -q 80 -resize 800 0 original.png -o name-800.webp`.
Then update `src`, every `srcset` entry and the alt text in both `index.html` and
`en.html`. Keep important content away from the bottom edge, where the title
sits over a gradient.
