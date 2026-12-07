# Howe Sound DJ performance audit

**December 5–6, 2026 • 31 public routes • Desktop and mobile**

The live site’s largest visible element painted in **3.34 seconds on slow 4G** at the median page, compared with **0.77 seconds on desktop**. Reviews took 6.31 seconds on mobile. The biggest opportunity was getting the opening scene on screen while reserving enough bandwidth for the art a visitor sees next.

At the time of the measurements, the changes were local and undeployed. The live PageSpeed baseline, intermediate December 5 pass, and final December 6 matched browser comparison are labelled separately below. The final candidate improves the repeated priority-page results, while the all-route median largest paint remains flat.

## Focused first-view follow-up — December 6

The broad performance work was released as commit `38538d2`. Its critical hero images were already requested early, but several full backgrounds still appeared after the dark page shell. On a slow 4G Contact probe, the mobile stage artwork request started at 0.29 s, ended at 3.35 s, and became the largest paint at 3.76 s. Preloading alone cannot make the full image appear while it is still downloading.

We tried a very small inline preview behind the unchanged full artwork on Contact, Weddings and the cost guide. Repeated mobile largest-paint medians were **3.632 → 3.696 s**, **4.148 → 4.200 s**, and **4.020 → 4.120 s**, respectively, for released build → broad preview experiment. That experiment increased observed long-task blocking on all three. Contact's visual gain was subtle, and Weddings' separate hero photo remained a more conspicuous late item. Those two previews and the cost guide desktop preview were discarded.

The narrowed change affects **only the mobile cost guide** at widths up to 800 px. Its CSS embeds a 1,700-byte WebP preview behind the same preloaded, full-resolution AVIF. The sharp artwork covers the soft preview when it finishes. A direct browser capture around 1.94 s shows the released page's blank dark artwork area and the candidate's recognizable collage. [The first-frame comparison](cost-guide-mobile-preview-proof.jpg) places released on the left and candidate on the right. The image is small evidence of the timing difference; use the full page on a phone to judge the transition's appearance.

The released build and narrowed production build ran in the same temporary Vercel sandbox, with fresh browser contexts and identical profiles: mobile 390 × 844 at 2× pixels, 1.6 Mbps download, 150 ms latency and 4× CPU slowdown; desktop 1440 × 900, 8 Mbps, 40 ms and native CPU. Each route returned HTTP 200. Three-run medians on the cost guide:

| Browser observation | Released → narrowed candidate, mobile | Released → narrowed candidate, desktop |
|---|---:|---:|
| First contentful paint | 1.336 → 1.272 s | 0.816 → 0.756 s |
| Largest paint | 4.020 → 4.032 s | 1.576 → 1.504 s |
| Observed long-task blocking | 645 → 550 ms | 118 → 81 ms |
| Reported Resource Timing transfer | 673 → 675 KiB | 855 → 857 KiB |

The **12 ms mobile largest-paint difference is noise** at this sample size. This change improves the visible first frame, not full-image delivery. The approximately 2 KiB transfer increase is the preview in CSS. Long-task blocking is the observed sum above 50 ms, not Lighthouse TBT. No weak-reception physical-phone timing or visitor field data was collected for this follow-up.

One interleaved retest produced zero or late paint entries because an orphaned old Next server served HTML pointing to CSS removed during the rebuild. Those samples were rejected. After killing the stale process, the replacement server returned HTTP 200 stylesheets, the hero background computed correctly, and the clean run above was taken. The exact narrowed local tree passed the production build, TypeScript, ESLint and all 161 unit tests. Contact and Weddings CSS are byte-identical to the released commit.

## Release decision — December 6, after phone check

**Proceed with a controlled release.** The earlier hold statements below record the conservative gates at the time of those runs; this decision supersedes them. The exact performance candidate passed the production build, lint, type checking, 156 unit tests, the corrected Weddings layout at six widths, and the selected availability and responsive interaction checks. Home and Reviews still miss strict scroll/long-task budgets, but their original build missed those same budgets and the candidate materially improves the measured traces. The delayed desktop success view is a visible checking state followed by the correct result, and making its code eager worsened the Home first view in a matched experiment. These are known tradeoffs rather than a reason to keep every measured improvement undeployed.

The actual iPhone pass on 5G found a temporary black body beneath the header on some direct navigations before hero art appeared. Mirroring could not time it, and the matched slow 4G lab comparison remains the evidence for changed loading behavior. Weak reception, live visitor timings, and the precise browser performance of the later production enquiry handoff merge remain unmeasured. The combined source passes a production build, type checking, lint and 161 unit tests, including enquiry handoff tests. A Vercel preview smoke check should precede publishing; then verify the priority pages and date checker live and revert if they regress visibly. This is a bounded release with monitoring, not a claim that the site has reached its maximum possible speed.

## Release follow-up — December 6

The Weddings desktop collage had a confirmed text collision. Its last card was moved 0.8 rem lower. A sandbox browser retest then found three more collisions at 2048 px because its font metrics differed from the local browser. Increasing only the desktop grid row gap to 1.75 rem resolved them. The final sandbox Playwright layout suite passed **all six widths** (320, 375, 390, 768, 1440, and 2048 px). Local production browser screenshots were also inspected at mobile and desktop sizes. The lower-page CSS correction was made **after** the matched 31-page performance runs below; those numbers describe the immediately preceding candidate. The other 30 routes have no source change in this follow-up.

The production build, TypeScript, ESLint, and 156 unit tests pass on the exact current tree. Local Playwright Chromium still cannot launch because macOS denies its Mach port registration. With the user’s explicit renewed authorization, the temporary Vercel sandbox was restarted under the correct team ID and produced the final browser checks. The selected Home, Reviews, and Weddings suite on the intermediate spacing edit had 31 passes and six failures: the 1440 px Weddings collision was fixed, while 2048 px exposed additional collisions and the same Home/Reviews timing gates remained red. After the second spacing correction, the dedicated Weddings suite passed all six widths. The Home and Reviews source did not change during this follow-up, so their earlier failure categories remain open.

The exact corrected Weddings build was measured again with three runs per build and profile in the same sandbox. On slow 4G, median largest paint was **4.65 → 4.15 s** and first paint **2.19 → 1.36 s**. Desktop largest paint was **1.09 → 1.18 s** and first paint **0.70 → 0.74 s**, a small adverse sample. All 12 navigations returned HTTP 200. The raw per-run numbers are in [release-weddings-recheck.csv](release-weddings-recheck.csv). This repeat replaces the Weddings row in the older 31-page table for release discussion; it does not establish a desktop gain.

One final-build slow 4G mobile scroll per speed reached the bottom on both builds. At a normal 900 px/s reading pace, Weddings p95 frame gap was **50 → 17 ms**, frames above 50 ms **7 → 2**, observed scroll blocking **468 → 398 ms**, and images incomplete at viewport entry **5 → 1**. At a 2,400 px/s flick, those values were **67 → 17 ms**, **6 → 1**, **324 → 260 ms**, and **5 → 3**. The four raw summaries are in [release-weddings-scroll.csv](release-weddings-scroll.csv). These are single scroll traces with host noise, not a guarantee for a physical phone. The remaining fast-flick images are two lower journey photos and the shared footer collage. On normal reading, only the footer collage entered incomplete. Fetching every lower photo ahead of a fast flick would add substantial bandwidth to visitors who never reach them, so those images still need an on-device judgment rather than a blanket eager-load change.

The earlier Evans Lake mobile regression did not repeat on a fresh three-run matched slow 4G check. Median largest paint was **3.00 → 2.68 s** on the exact corrected build; all six navigations returned HTTP 200. These runs are in [release-evans-recheck.csv](release-evans-recheck.csv). Its earlier 2.79 → 2.91 s sample remains part of the historical 31-page table; the inconsistent sign means a small Evans Lake gain or regression is not established.

The header date checker was also repeated three times per build and profile with a stubbed available API result. The mobile panel opened in a median **1,314 → 505 ms**, while success after the click was **684 → 774 ms**. Desktop panel opening was **396 → 314 ms**, but success was **479 → 976 ms**. The success state and its animation rendered in all runs; the checking state appears during the wait. These are interaction timings, not loading paint, and the desktop success delay is a reproducible tradeoff from the current candidate. Per-run data are in [release-date-recheck.csv](release-date-recheck.csv).

**Current release decision: hold.** The exact Weddings layout now passes all six viewport widths and its mobile reading scroll is substantially smoother in a matched trace. The Home strict frame-time gates and Reviews long-task gates still fail, the desktop date success is slower, and the physical phone check used strong 5G rather than poor reception. The page-by-page table below is the preceding candidate and does not erase these release findings. No live deployment has been made.

### Focused follow-through on the remaining gates

A fresh isolated sandbox run confirms that the Home desktop 5-second full-page scroll still misses the 24 ms p95 frame budget: **66.7 → 33.4 ms** for original → candidate. The 4× CPU mobile first-transition check improved **100 → 16.8 ms** p95 and passed on the candidate. Another desktop six-second full-page pass measured 33.3 ms p95 and failed on the candidate. These scripted scrolls traverse the whole page much faster than normal reading and are affected by the two-core host, but the desktop gate is genuinely still red; it has not been weakened. Reviews recorded a 318 ms initial-render long task on the original and 61 + 142 ms initial-render tasks on the candidate. One 71 ms task occurred during the candidate scroll (60 ms on the original). The current test accumulates initial rendering and scrolling and fails its 150 ms total budget at 226 ms mobile and 246 ms desktop. This identifies initial rendering as most of the measured failure, not a proven scroll-only regression.

The success card's quarter-second opacity fade now uses CSS with the same easing and honours reduced-motion preference without loading Framer Motion for that effect. An experimental eager success component improved click response but made an interleaved slow 4G Home first view worse (five-run median largest paint **2.07 → 2.27 s** original → eager candidate); it was **discarded**. A 500 ms trigger-hover warmup also failed to improve the click timing and was removed. The final build still defers success code until the date panel opens or Contact fields receive focus. On a fresh matched three-run interaction probe, mobile panel opening was **1,070 → 381 ms** but success after click **449 → 563 ms**. Desktop panel opening was **369 → 276 ms**, while success remained slower at **480 → 1,054 ms**. The visible checking state persists until success appears. Per-run final numbers are in [followup-date-interaction.csv](followup-date-interaction.csv).

The exact final deferred/CSS build's fresh slow 4G Home paint comparison had three HTTP 200 runs per build: median first paint **1.84 → 1.29 s**, largest paint **1.95 → 1.94 s**, and observed long-task blocking **838 → 507 ms**. Transfer was **903 → 1,083 KiB**, primarily reflecting the documented Home artwork warmup after load. These observations are in [followup-home-paint.csv](followup-home-paint.csv). They do not replace the 31-route table's different measurement window. The final production build, type checking, linting and 156 unit tests pass. Thirteen availability, Contact and header browser checks passed, plus four date safety and animation checks on the final build (the safety checks are part of the thirteen, so this is 15 distinct checks). The new normal-motion and reduced-motion success tests verify visible content, CTA, opacity and animation state. Physical **weak-reception** phone behaviour and live visitor timings remain unverified. **Do not publish yet.**

### Mirrored iPhone visual pass

The exact candidate was opened in Safari on Patrick's iPhone 17 Pro through iPhone Mirroring at the temporary Vercel sandbox URL. The first pass showed Wi-Fi, so it was a real iPhone visual interaction pass, not a cellular throughput test. The first view and reachable sections of Home, Reviews, Weddings, Contact and the cost guide were inspected. The headline artwork, hero images, Reviews record deck and quote cards, Wedding sequence photos, Contact date fields, and cost guide image and body copy were present and readable in the observed phone frames. The header date panel opened and remained usable. Normal and rapid scrolling reached multiple sections without an observed blank artwork frame in those snapshots. The sandbox availability API was not submitted because it does not have the production integration.

A second pass disconnected the phone from its Wi-Fi network using its Control Center while leaving the Wi-Fi radio on for mirroring. The status bar visibly showed **5G** throughout the test. Home and Reviews were loaded by direct Safari navigation and advanced through multiple sections with normal and repeated rapid page advances. Their headline, hero, Home collage and mixer sections, Reviews record deck and quote cards were visible in the sampled frames. Contact, Weddings and the cost guide were also loaded directly and scrolled into their next sections; their opening art, text and form or photography arrived. On several navigations, the persistent header appeared above a black body before the page hero painted. This is a visible first-load delay on the temporary preview, without a defensible duration from the mirrored observations. It was not an observed permanent missing-art failure. The iPhone had a 5G indicator, not deliberately degraded cellular reception. Mirroring did not provide network request timing, scroll frame gaps, long-task traces, a full-page capture, or controlled cold-cache conditions. These observations do **not** establish before-and-after on-device performance or weak-signal behavior. The lab slow 4G comparisons above remain the controlled evidence. Patrick reconnected the phone afterward and the Wi-Fi status symbol was verified in mirroring. No live deployment occurred.

## Final candidate recheck — December 6

**This section supersedes the intermediate matched-browser numbers and release discussion below.** The working tree is still local and undeployed. `final-candidate-browser-results.csv` contains the actual final candidate browser observations for all 31 routes; `page-metrics.csv` includes the same values in `final_` columns alongside the original live PageSpeed samples and earlier intermediate comparison. The original code is commit `bc9b354`; the candidate includes the final artwork warmup, Weddings AVIF, and Next.js 16.4.5 update. The original build uses its committed Next.js 16.4.1 dependency. That framework difference is part of the candidate, so this is a whole-build comparison rather than an isolated asset experiment.

Both production builds ran on separate ports in one temporary Vercel sandbox and used the same Chromium executable, viewport, cold cache, network and CPU emulation. Mobile was 390 × 844 at 2× pixels, 150 ms RTT, 200,000 bytes/s download and 4× CPU slowdown; desktop was 1440 × 900, 40 ms RTT, 1,000,000 bytes/s download and native CPU. Each page returned HTTP 200. The six priority/diagnostic routes (Home, Reviews, Contact, Weddings, cost guide, Evans Lake) use three-run medians on both profiles; FAQ uses three mobile runs after an HTTP 500 baseline sample was rejected and the server restarted. The remaining mobile and desktop routes use one run each. Results are lab observations, not measurements of visitor load times. In particular, the single-run venue deltas cannot establish a small regression or gain.

| Repeated page | Slow 4G largest paint original → candidate | Desktop largest paint original → candidate |
|---|---:|---:|
| Home | 2.52 → 2.02 s | 1.60 → 1.46 s |
| Reviews | 5.01 → 3.46 s | 1.50 → 1.31 s |
| Contact | 3.74 → 3.62 s | 1.43 → 1.43 s |
| Weddings | 4.63 → 4.13 s | 1.59 → 1.44 s |
| DJ cost guide | 4.77 → 4.02 s | 1.83 → 1.54 s |
| Evans Lake | 2.79 → 2.91 s | 1.11 → 1.03 s |

Across the 31 rows, mobile first paint median was 1.85 → 1.61 s, largest paint 2.60 → 2.62 s, observed long-task blocking 980 → 781 ms, and resource-timing transfer 770 → 713 KiB. Twenty-six mobile pages improved on largest paint, but Evans Lake's three-run median was 116 ms slower. Desktop first paint median was 1.04 → 1.02 s, largest paint 1.43 → 1.46 s, observed long-task blocking 451 → 370 ms, and transfer 848 → 810 KiB. Fourteen desktop routes improved on largest paint in the mixed repeated/single-run table; the repeated priority pages were improved or level. These are paired route medians, not a paired median delta; minor differences and one-run cases carry measurement noise. Observed long-task blocking sums task duration beyond 50 ms during navigation, and is not Lighthouse TBT.

### Final candidate, page by page

| Route | Slow 4G LCP original → candidate (s) | Desktop LCP original → candidate (s) | Slow 4G long-task blocking original → candidate (ms) |
|---|---:|---:|---:|
| `/` | 2.52 → 2.02 | 1.60 → 1.46 | 1691 → 676 |
| `/weddings` | 4.63 → 4.13 | 1.59 → 1.44 | 998 → 490 |
| `/vancouver-wedding-dj` | 3.28 → 3.12 | 2.31 → 2.32 | 1030 → 846 |
| `/squamish-wedding-dj` | 2.39 → 2.26 | 1.70 → 1.70 | 844 → 757 |
| `/about` | 1.85 → 1.72 | 1.50 → 1.63 | 697 → 541 |
| `/packages` | 2.44 → 2.33 | 1.72 → 1.94 | 1180 → 847 |
| `/reviews` | 5.01 → 3.46 | 1.50 → 1.31 | 1087 → 609 |
| `/faq` | 3.30 → 3.26 | 1.84 → 1.81 | 765 → 716 |
| `/contact` | 3.74 → 3.62 | 1.43 → 1.43 | 860 → 626 |
| `/venues` | 2.56 → 2.47 | 1.26 → 1.30 | 906 → 392 |
| `/guides` | 2.26 → 2.09 | 1.93 → 1.80 | 1350 → 903 |
| `/guides/how-to-keep-a-wedding-dance-floor-packed` | 4.17 → 3.71 | 2.47 → 2.65 | 1580 → 1081 |
| `/guides/how-to-choose-a-wedding-dj-in-squamish` | 3.66 → 3.41 | 1.34 → 1.79 | 1141 → 798 |
| `/guides/sea-to-sky-wedding-dj-cost` | 4.77 → 4.02 | 1.83 → 1.54 | 1033 → 718 |
| `/stories` | 2.29 → 2.01 | 1.78 → 1.62 | 748 → 454 |
| `/stories/what-a-sea-to-sky-gondola-dance-floor-feels-like` | 4.98 → 4.81 | 2.26 → 2.18 | 1242 → 984 |
| `/stories/what-a-sunwolf-riverside-wedding-reception-feels-like` | 4.78 → 4.48 | 2.15 → 2.10 | 1207 → 889 |
| `/stories/sea-to-sky-wedding-dance-floor-energy` | 4.00 → 3.56 | 2.24 → 2.30 | 1397 → 912 |
| `/venues/sea-to-sky-gondola` | 2.14 → 2.09 | 1.38 → 1.49 | 980 → 781 |
| `/venues/cheekye-ranch` | 1.89 → 1.94 | 1.04 → 1.15 | 750 → 694 |
| `/venues/sitka-farms` | 2.40 → 2.33 | 1.22 → 1.22 | 839 → 602 |
| `/venues/sunwolf` | 3.16 → 3.07 | 1.42 → 1.57 | 1009 → 809 |
| `/venues/squamish-valley-golf-club` | 2.60 → 2.62 | 1.39 → 1.34 | 987 → 883 |
| `/venues/cheakamus-centre` | 2.71 → 2.62 | 1.28 → 1.18 | 868 → 747 |
| `/venues/glacier-valley-farm` | 2.45 → 2.28 | 1.22 → 1.19 | 866 → 759 |
| `/venues/howe-sound-brewing` | 1.94 → 1.83 | 0.89 → 0.89 | 893 → 846 |
| `/venues/house-of-lager-brewing-company` | 1.92 → 1.99 | 0.99 → 1.06 | 968 → 1190 |
| `/venues/evans-lake` | 2.79 → 2.91 | 1.11 → 1.03 | 643 → 607 |
| `/venues/brackendale-art-gallery` | 2.81 → 2.96 | 1.12 → 1.33 | 851 → 808 |
| `/venues/railway-museum-of-british-columbia` | 2.42 → 2.28 | 1.14 → 0.99 | 962 → 1031 |
| `/venues/capilano-university-squamish-campus` | 2.59 → 2.52 | 1.07 → 1.10 | 1043 → 940 |

The packed dance floor guide was 4.17 → 3.71 s mobile largest paint with 1,580 → 1,081 ms observed long-task blocking; the dance floor energy story was 4.00 → 3.56 s with 1,397 → 912 ms. The original live PageSpeed high blocking times did not reproduce exactly in this different lab. The single-run venue templates are listed individually above. The small Evans Lake repeated mobile regression remains an open watch item.

The final Home backdrop now mounts just after the page load event, allowing its 219 KiB image request to start around 4.9 s and finish around 6.2 s in the slow 4G trace before normal reading reaches the section. A final-build matched mobile scroll at 900 px/s reached the bottom: p95 frame gap was 100 → 50 ms, frames above 50 ms were 69 → 11, scroll-window long-task blocking was 2,165 → 536 ms, and incomplete images on entry fell 7 → 6. At 2,400 px/s, p95 was 100 → 50 ms, frames above 50 ms were 21 → 5, blocking 652 → 0 ms, and incomplete images 12 → 10. Earlier runs on the preceding candidate gave smaller frame gaps, so this is a noisy one-run scroll comparison and still misses the strict smooth-scroll budget. The artwork warmup adds about 180 KiB of initial seven-second delivery on Home for a visitor who never scrolls; it is a conscious bandwidth tradeoff and should be checked on a real poor-signal phone. Ten images still entered incomplete on the fast flick. Some CSS backgrounds and unmounted art are outside this image observer.

Weddings' final AVIF is 176,400 bytes at 1672 × 941 versus 234,474 bytes for WebP. Its inspected 1:1 crop is [weddings-avif-compare.jpg](weddings-avif-compare.jpg); the mobile matched image response finished around 3.97 versus 4.48 s. The visual contact sheets for all five priority pages at mobile and desktop sizes remain [mobile](priority-page-visual-proof.jpg) and [desktop](priority-page-desktop-visual-proof.jpg). They precede this last asset encoding and framework update, so they verify composition, not an exact final-build pixel match. The [heading SVG proof](headline-svg-proof.png), [cost guide crop](cost-guide-image-compare.png), and [Reviews crop](reviews-texture-compare.png) show the prior artwork checks. Source fixture geometry and palette match, but physical phone inspection and an exhaustive pixel comparison remain open.

The final candidate's date checker was probed with a stubbed available response under the same network and CPU profiles. One cold mobile run opened its panel in 1,796 → 562 ms and displayed the success state after clicking in 1,087 → 873 ms. Desktop was 871 → 237 ms to open and 409 → 1,192 ms to success. The interaction and animation remain functional, but the slower desktop success sample means this is not a proven promptness improvement. The checking state is visible while the success chunk loads. The selected final browser suite had 82 passes and 6 failures: one Home desktop delivery test and one Home smooth-scroll test exceeded their strict p95 frame-time limits, two Reviews scroll checks exceeded a 150 ms long-task limit, and two Weddings desktop layout checks reported card overlap at 1440 and 2048 px. These failure categories were also seen in the original build and remain release work; all selected montage delivery, reduced-motion, accessibility, and responsive guide checks passed. Local production build, TypeScript, ESLint, and 156 unit tests passed on the final working tree.

**Release remains on hold.** The repeated priority results are substantially better, but the all-route median largest paint is flat, Evans Lake is slightly slower on mobile in the historical sample, fast scrolling still encounters late imagery, and the strict Home smooth-scroll checks failed on both builds. The actual 5G phone pass above found a transient black body before some hero paints; weak reception and live visitor timings remain unverified. The temporary sandbox does not publish to the live site. The initial live PageSpeed values and the file-size comparisons below answer different questions and must not be read as this final browser comparison.

## Intermediate December 5 pass (superseded by the final recheck above)

## Matched browser results

Chromium loaded each build from separate local production servers in the same Vercel sandbox. Each navigation used a fresh browser context and cold browser cache. Mobile: 390 × 844, device scale 2, 150 ms latency, 200,000 bytes/s down, 100,000 bytes/s up, 4× CPU slowdown. Desktop: 1440 × 900, device scale 1, 40 ms latency, 1,000,000 bytes/s down, 500,000 bytes/s up, native CPU. Both builds used the same browser binary and wait periods. The 31-route sitemap has one run per build and profile; the five priority pages and Evans Lake have three mobile runs and the table reports their medians. The cost guide and Evans Lake also have three desktop runs; a separate Weddings desktop check has three runs, but its table value remains the one-run sitemap sample. These are **lab comparisons**, not actual visitor measurements or a new live PageSpeed audit. Server-side image optimization and shared host load can introduce noise.

| Priority page | Mobile first paint, original → modified | Mobile largest paint, original → modified | Desktop largest paint, original → modified |
|---|---:|---:|---:|
| Home | 2.40 → 1.59 s | 2.48 → 2.85 s | 1.58 → 1.55 s |
| Reviews | 2.31 → 1.51 s | 5.01 → 3.54 s | 1.31 → 1.24 s |
| Contact | 1.75 → 1.82 s | 3.95 → 3.79 s | 1.27 → 1.34 s |
| Weddings | 2.44 → 1.38 s | 4.66 → 4.72 s | 1.18 → 1.29 s |
| Sea to Sky DJ cost guide | 2.82 → 1.50 s | 4.91 → 4.08 s | 1.53 → 1.42 s |

Across the 31 one-run route samples, median mobile first paint was 2.10 → 1.90 s and largest paint was **2.76 → 2.80 s**. Median desktop first paint was **0.80 → 0.91 s** and largest paint was **1.27 → 1.29 s**. Observed long-task blocking medians were 1,364 → 1,345 ms mobile and 262 → 289 ms desktop. Reported transfer size medians were 770 → 713 KiB mobile and 848 → 810 KiB desktop. These are resource timing transfer values, distinct from the compressed build and encoded asset comparisons below. Individual route results, image and video request counts, and long-task observations are in [matched-browser-results.csv](matched-browser-results.csv) and appended to [page-metrics.csv](page-metrics.csv).

### All 31 routes in the matched browser

Mobile values use three-run medians on the five priority routes and Evans Lake, and one run elsewhere. Desktop values are one-run samples except the cost guide and Evans Lake's three-run medians. Long-task blocking is the observed sum described above.

| Route | Mobile LCP original → final (s) | Desktop LCP original → final (s) | Mobile long-task blocking original → final (ms) |
|---|---:|---:|---:|
| `/` | 2.48 → 2.85 | 1.58 → 1.55 | 1454 → 1448 |
| `/weddings` | 4.66 → 4.72 | 1.18 → 1.29 | 1379 → 986 |
| `/vancouver-wedding-dj` | 3.12 → 2.77 | 1.63 → 2.17 | 1596 → 1597 |
| `/squamish-wedding-dj` | 2.73 → 2.85 | 1.55 → 1.59 | 1250 → 1231 |
| `/about` | 2.27 → 2.03 | 1.31 → 1.08 | 1206 → 879 |
| `/packages` | 3.08 → 2.81 | 1.52 → 1.54 | 2182 → 1153 |
| `/reviews` | 5.01 → 3.54 | 1.31 → 1.24 | 1381 → 1095 |
| `/faq` | 3.37 → 3.36 | 1.61 → 1.48 | 1109 → 1061 |
| `/contact` | 3.95 → 3.79 | 1.27 → 1.34 | 1163 → 1172 |
| `/venues` | 2.60 → 2.52 | 1.12 → 1.18 | 1163 → 689 |
| `/guides` | 2.63 → 2.54 | 1.37 → 1.38 | 1637 → 1333 |
| `/guides/how-to-keep-a-wedding-dance-floor-packed` | 4.11 → 3.71 | 2.06 → 2.14 | 2184 → 1465 |
| `/guides/how-to-choose-a-wedding-dj-in-squamish` | 3.75 → 3.35 | 1.42 → 1.52 | 1380 → 1097 |
| `/guides/sea-to-sky-wedding-dj-cost` | 4.91 → 4.08 | 1.53 → 1.42 | 1740 → 1188 |
| `/stories` | 2.33 → 2.42 | 1.49 → 1.29 | 930 → 852 |
| `/stories/what-a-sea-to-sky-gondola-dance-floor-feels-like` | 5.14 → 4.90 | 1.68 → 1.53 | 1546 → 1345 |
| `/stories/what-a-sunwolf-riverside-wedding-reception-feels-like` | 4.83 → 4.61 | 1.68 → 1.58 | 1744 → 1536 |
| `/stories/sea-to-sky-wedding-dance-floor-energy` | 4.03 → 3.92 | 1.77 → 1.74 | 1696 → 1611 |
| `/venues/sea-to-sky-gondola` | 2.19 → 2.04 | 1.02 → 1.15 | 1247 → 1347 |
| `/venues/cheekye-ranch` | 1.92 → 1.95 | 0.76 → 1.02 | 1144 → 1101 |
| `/venues/sitka-farms` | 2.44 → 2.37 | 0.95 → 1.10 | 1121 → 1061 |
| `/venues/sunwolf` | 3.18 → 3.84 | 1.18 → 1.48 | 1364 → 1605 |
| `/venues/squamish-valley-golf-club` | 2.63 → 2.64 | 0.99 → 1.25 | 1309 → 1729 |
| `/venues/cheakamus-centre` | 2.72 → 3.00 | 1.04 → 1.17 | 1133 → 1373 |
| `/venues/glacier-valley-farm` | 2.59 → 2.36 | 0.99 → 1.27 | 1216 → 1400 |
| `/venues/howe-sound-brewing` | 1.98 → 2.26 | 1.03 → 0.86 | 1150 → 1514 |
| `/venues/house-of-lager-brewing-company` | 2.20 → 2.42 | 1.04 → 0.94 | 1501 → 1751 |
| `/venues/evans-lake` | 2.83 → 3.77 | 1.08 → 1.06 | 1228 → 1265 |
| `/venues/brackendale-art-gallery` | 2.79 → 3.70 | 0.93 → 1.17 | 1219 → 1722 |
| `/venues/railway-museum-of-british-columbia` | 2.60 → 2.73 | 1.23 → 1.16 | 1767 → 1727 |
| `/venues/capilano-university-squamish-campus` | 2.76 → 2.80 | 1.14 → 1.32 | 1661 → 1833 |

The three mobile Weddings runs initially measured 4.96 s largest paint after the previous pass, against 4.66 s in the original build. Preloading its opening background gave 4.80 s in a separate three-run test. With the final footer correction and a fresh three-run sample, the modified median was 4.72 s: a gain against the first modified build, while the original is still slightly faster. A separate desktop three-run check around the preload was 1.244 → 1.248 s, effectively unchanged; the final desktop sitemap row is one run and measured 1.184 → 1.288 s. Do not infer a precise 60–104 ms regression from this small sample.

The cost guide's first final desktop sitemap sample was 1.50 → 1.87 s. Three additional matched runs measured 1.53 → 1.42 s instead, with 330 → 223 ms observed long-task blocking. Its table and CSV use the repeated median. The single-sample apparent slowdown was not repeatable.

The packed dance floor guide had 4.11 → 3.71 s mobile largest paint and 2,184 → 1,465 ms of observed long-task blocking in its one-run sample. The dance floor energy story had 4.03 → 3.92 s and 1,696 → 1,611 ms. Evans Lake's repeated mobile largest paint was **2.83 → 3.77 s**, while the portrait image finished downloading near 2.7 s in both builds. That suggests a render delay, but this trace does not identify its cause. Its mobile long-task blocking was 1,228 → 1,265 ms. Three desktop runs measured 1.08 → 1.06 s largest paint and 178 → 234 ms of long-task blocking. The live PageSpeed blocking spikes therefore did not all reproduce in this sandbox, and Evans Lake remains a concern. Our long-task sum is the excess above 50 ms for every observed task during the navigation window; it is **not** Lighthouse TBT.

### Scroll and artwork

A cold mobile page was read at 900 CSS px/s on Home and flicked at 2,400 CSS px/s on all five priority routes. The full scroll reached the bottom each time. On the normal Home scroll, 95th-percentile frame gap was 100 → 33 ms and frames over 50 ms were 73 → 5; scroll-window long-task blocking was 1,848 → 403 ms. On the fast flick:

| Page | 95th-percentile gap, original → modified | Frames over 50 ms, original → modified | Images incomplete when entering view, original → modified |
|---|---:|---:|---:|
| Home | 167 → 33 ms | 25 → 2 | 13 → 13 |
| Reviews | 17 → 17 ms | 2 → 1 | 1 → 1 |
| Contact | 67 → 50 ms | 3 → 1 | 1 → 1 |
| Weddings | 117 → 17 ms | 9 → 1 | 5 → 3 |
| Cost guide | 83 → 33 ms | 10 → 3 | 1 → 1 |

The normal Home scroll still encountered seven incomplete images in both builds. The earlier observer margins reduce main-thread stalls but cannot guarantee that several large images arrive before a 2,400 px/s flick on this connection. The observer sees image elements, including the footer; it does not reliably cover unmounted art or CSS backgrounds. The homepage backdrop, collage, and footer remain visible candidates for a later loading strategy. Do not interpret the lower frame-gap count as proof of smoothness on a physical phone.

## What changed for visitors

- **Every page** keeps the header date fields ready. The success screen and its motion library load when the panel opens or a visitor focuses the contact date fields. A loading state covers slow connections. Median initial JavaScript fell from 203.7 to 164.5 KiB compressed, a 19.2% reduction. On the live homepage, PageSpeed identified 35.8 KiB unused in the 39.6 KiB animation chunk.
- **Headlines on 15 pages** use preloaded SVG files made by the existing fixture renderer. The same 29,168 lights now sit outside the page DOM across those routes. The browser still draws the artwork, but React no longer hydrates each light. Homepage HTML fell from 316,291 to 106,041 bytes before compression. The new home SVG adds 11,678 compressed bytes, included in the comparison below. Cold browser screenshots and fixture checks support the visual comparison below.
- **Homepage scrolling** exposed a late backdrop. After a two-screen mobile scroll, the ceremony backdrop was already 15 pixels from the top of the screen and its image was incomplete. Its previous 300 px lead gave it only 0.33 seconds at 900 px/s. The new 760 px lead gives it 0.84 seconds at that pace. Other deferred scenes get 1,100 px and cassette skins get 1,400 px. The shared footer collage uses a 650 px lead after its 1,100 px lead caused an unnecessary first-viewport download on Contact. These are loading opportunities, not guarantees. Earlier fetches can use extra data for visitors who stop just before a section.
- **Motion and video** retain the VU meters, spectrum, heading flashes, faders, cassette motion and existing movies. The spectrum reuses 176 fixed frequency weights per update. Heading animation skips rescanning its own inserted spans. The montage requests the poster ahead of the section, starts the movie only when visible, and pauses in a hidden tab or on reduced motion. The desktop homepage and mobile Contact placements are unchanged. Stories keeps its controls and defers three lower photographs.
- **Contact** declares the matching mobile or desktop background in the document head, so image discovery can start before CSS arrives. **Reviews, FAQ and the cost guide** use smaller full-resolution texture encodings where supported, with WebP fallbacks. Reviews also uses the standard mobile image quality setting. No source photograph, copy, section or interaction was removed.

## Image delivery checks

| Asset | Before | After | Saving |
|---|---:|---:|---:|
| Reviews controller, 1600 × 533 | 409.6 KiB | 222.4 KiB | 45.7% |
| Reviews mobile hero, 828 px candidate | 209.0 KiB | 102.7 KiB | 50.9% |
| FAQ two collages, 1800 × 720 each | 467.5 KiB | 347.6 KiB | 25.7% |
| Cost guide mobile hero, 941 × 1672 | 305.4 KiB | 200.0 KiB | 34.5% |
| Home cassette mascot, 1200 → 96 px candidates | 97.2 KiB | 3.2 KiB | 96.7% |

File sizes compare the encoded outputs. The Reviews hero and mascot examples use the installed Next image optimizer on the same source. The mascot renders at 28–37 px and previously advertised a 1,145 px width. The four AVIF files retained their decoded dimensions, with RGB peak signal-to-noise ratios of 35.5–38.1 dB. These are lossy encodings. Review fine details on a phone before release. The two Reviews changes together remove about 294 KiB for the 828 px example, equivalent to 1.50 seconds of transfer at 1.6 Mbps if downloaded serially. Parallel requests, caching and rendering mean that is **not** a prediction of paint speed.

## Original live baseline and file comparisons

The following PageSpeed paint and TBT columns are from the original **live site only**, before these local changes. They are not the matched browser results above. Each page name links to its live report. LCP measures when the largest visible element appeared. TBT measures main-thread blocking during page load, not scroll smoothness. Mobile used simulated slow 4G. Each live profile was sampled once per page; small differences can be noise. All 62 live runs reported zero layout shift. Earlier browser layout checks used 1280 × 720 and 390 × 844 separately.

**Build KiB** is the previous pass's file comparison, captured before the final Weddings preload and footer trigger. It includes the compressed HTML, modern initial JavaScript, linked stylesheets and any new external headline SVG. Each unique file was compressed separately with gzip level 9. The totals exclude other images, fonts, streamed video, API calls, prefetches and third-party scripts. They are approximate for the final working tree; use the browser transfer columns above for the final build's observed delivery. The image changes above are separate.

| Page | Desktop LCP (s) | Slow 4G LCP (s) | Mobile TBT (ms) | Build KiB before → after | Inline lights removed |
|---|---:|---:|---:|---:|---:|
| [Home](https://pagespeed.web.dev/analysis/https-www-howesounddj-com/uiyuzmr770b1supp8dyhbe?form_factor=mobile) | 0.722 | 3.769 | 179 | 307.3 → 268.2 | 1,716 |
| [Weddings](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-weddings/ja7n24jq6zgdgdk1k915jo?form_factor=mobile) | 0.801 | 3.504 | 348 | 296.4 → 244.9 | 1,988 |
| [Packages](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-packages/e3ymis30fuzhzftkif8uby?form_factor=mobile) | 0.785 | 3.451 | 31 | 296.4 → 244.8 | 1,770 |
| [Reviews](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-reviews/qhx7v3nvhwt1f518aq6aur?form_factor=mobile) | 0.834 | 6.305 | 40 | 317.1 → 266.2 | 1,754 |
| [FAQ](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-faq/iruwdzwbqszlezgk9wwiqu?form_factor=mobile) | 0.882 | 4.202 | 118 | 262.4 → 220.0 | 0 |
| [Venues](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-venues/s1rttl2zl7yd27ncadkbir?form_factor=mobile) | 0.694 | 3.367 | 242 | 293.5 → 241.2 | 1,570 |
| [Squamish](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-squamish-wedding-dj/o7e894hjbqw4jm3r59jqet?form_factor=mobile) | 0.700 | 3.373 | 191 | 260.0 → 217.4 | 0 |
| [Vancouver](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-vancouver-wedding-dj/jfu7en536kx4maf9avaif8?form_factor=mobile) | 1.088 | 3.306 | 158 | 258.8 → 216.3 | 0 |
| [Guides](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-guides/iu9lwia1lbm2xaf9lbkz08?form_factor=mobile) | 0.761 | 3.456 | 223 | 292.9 → 241.5 | 1,852 |
| [Stories](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-stories/b1jnkx1eukt5i47znds68w?form_factor=mobile) | 0.869 | 3.340 | 86 | 297.9 → 246.9 | 1,056 |
| [About](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-about/fbp7efhyt8363zn2cbeec0?form_factor=mobile) | 0.696 | 3.311 | 54 | 291.2 → 239.9 | 1,080 |
| [Contact](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-contact/1hre7e2vuxco5t7t355n1e?form_factor=mobile) | 0.907 | 4.004 | 140 | 290.9 → 236.8 | 984 |
| [Sea to Sky Gondola](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-venues-sea-to-sky-gondola/lujd4h3ipth9u177rtt3m6?form_factor=mobile) | 1.369 | 3.252 | 103 | 259.5 → 217.0 | 0 |
| [Cheekye Ranch](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-venues-cheekye-ranch/apclv2br53un2ntkgvxuk0?form_factor=mobile) | 0.734 | 2.942 | 17 | 259.4 → 216.8 | 0 |
| [Sitka Farms](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-venues-sitka-farms/996i2sg5n3oo0jnx5uppj0?form_factor=mobile) | 0.556 | 3.328 | 63 | 259.4 → 216.9 | 0 |
| [Sunwolf](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-venues-sunwolf/fkqpzz43y91ok8fmtod8z1?form_factor=mobile) | 0.768 | 3.334 | 169 | 259.4 → 216.9 | 0 |
| [Squamish Valley Golf Club](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-venues-squamish-valley-golf-club/ql20jep1255xhmi4s4tpo4?form_factor=mobile) | 0.654 | 3.229 | 103 | 259.4 → 216.8 | 0 |
| [Cheakamus Centre](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-venues-cheakamus-centre/j3uemgrn4jkx3row19s8pc?form_factor=mobile) | 0.752 | 3.236 | 157 | 259.4 → 216.9 | 0 |
| [Glacier Valley Farm](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-venues-glacier-valley-farm/epn7d5oonihpsm4g026fh8?form_factor=mobile) | 0.698 | 3.319 | 29 | 259.4 → 216.8 | 0 |
| [Howe Sound Brewing](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-venues-howe-sound-brewing/vx1idb1pov57y2yaqnn11c?form_factor=mobile) | 0.632 | 3.224 | 17 | 259.3 → 216.8 | 0 |
| [House of Lager](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-venues-house-of-lager-brewing-company/xzrs2d7u4kbzilmgi9nwq8?form_factor=mobile) | 0.654 | 3.322 | 231 | 259.3 → 216.8 | 0 |
| [Evans Lake](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-venues-evans-lake/9h24jolf322l196ubtqno3?form_factor=mobile) | 0.869 | 3.292 | 135 | 259.4 → 216.8 | 0 |
| [Brackendale Art Gallery](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-venues-brackendale-art-gallery/byysjwqekd6ij0bnbajahv?form_factor=mobile) | 0.592 | 3.324 | 80 | 259.4 → 216.8 | 0 |
| [Railway Museum of BC](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-venues-railway-museum-of-british-columbia/j8x84dzptbihheklg661lv?form_factor=mobile) | 0.699 | 2.870 | 25 | 259.4 → 216.8 | 0 |
| [Capilano University](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-venues-capilano-university-squamish-campus/k12zg6fmdfnehed4tkghfg?form_factor=mobile) | 0.581 | 3.463 | 357 | 259.3 → 216.7 | 0 |
| [Guide · Packed dance floor](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-guides-how-to-keep-a-wedding-dance-floor-packed/udu1p4kkc0udlq5rgn95hz?form_factor=mobile) | 0.891 | 3.340 | 737 | 307.1 → 254.9 | 3,276 |
| [Guide · Choosing a DJ](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-guides-how-to-choose-a-wedding-dj-in-squamish/0jjxi9jaghd6jm8251c0mi?form_factor=mobile) | 0.768 | 3.615 | 211 | 297.7 → 245.7 | 2,084 |
| [Guide · DJ cost](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-guides-sea-to-sky-wedding-dj-cost/ax37vwwe0f8tfbw5yn7kkn?form_factor=mobile) | 0.902 | 4.765 | 460 | 299.9 → 248.5 | 2,216 |
| [Story · Sea to Sky Gondola](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-stories-what-a-sea-to-sky-gondola-dance-floor-feels-like/6njfyp05gmox3citss8u1x?form_factor=mobile) | 0.777 | 4.126 | 112 | 300.2 → 248.0 | 2,404 |
| [Story · Sunwolf](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-stories-what-a-sunwolf-riverside-wedding-reception-feels-like/r0f6utuonymidj2ujgzcy6?form_factor=mobile) | 0.786 | 3.943 | 172 | 302.2 → 250.6 | 2,684 |
| [Story · Dance floor energy](https://pagespeed.web.dev/analysis/https-www-howesounddj-com-stories-sea-to-sky-wedding-dance-floor-energy/fwm75ra1n83n9d63cqwuj7?form_factor=mobile) | 0.886 | 3.370 | 586 | 299.5 → 247.8 | 2,734 |

## Visual and interaction evidence

The [mobile](priority-page-visual-proof.jpg) and [desktop](priority-page-desktop-visual-proof.jpg) first-viewport comparisons place original and modified screenshots beside each other for Home, Reviews, Contact, Weddings, and the cost guide at 390 × 844 and 1440 × 900. These are compact contact sheets for layout and composition; inspect the full-resolution assets before release. The screenshots preceded the later Weddings preload and footer lead correction, which changed request timing but not the artwork or layout. The generated heading artwork is shown in [headline-svg-proof.png](headline-svg-proof.png). Original and modified artwork detail is shown side by side in [cost-guide-image-compare.png](cost-guide-image-compare.png) and [reviews-texture-compare.png](reviews-texture-compare.png). The compressed images retain the scene and fine texture at these inspected crops. The SVG fixture geometry and palette match the inline source; this does not establish perfect pixel equality across every browser density.

![Original at left and modified at right for five priority mobile pages](priority-page-visual-proof.jpg)

![Original at left and modified at right for five priority desktop pages](priority-page-desktop-visual-proof.jpg)

The matched date-check probe stubbed the availability response and ran with the same mobile and desktop network and CPU profiles. A single cold mobile run opened the panel in 2,184 → 707 ms and showed the available state 659 → 841 ms after clicking Check Availability. Desktop measured 512 → 619 ms for the panel and 873 → 1,243 ms for the result. These samples establish that the interaction still works but do **not** establish a speed gain for the success animation. The page keeps a visible checking state while the result chunk loads. Form focus, late-response safety, montage visibility, and reduced-motion behaviour passed their browser tests. The poster remains available before the video; the mobile initial navigation did not request an MP4.

Both production builds completed. The final local production build, TypeScript, ESLint and 156 unit tests pass. The built pages matched on normalized text and anchor destinations. The generated SVGs parsed as XML and retained the fixture positions and palette. In the selected 76 browser checks, 71 passed initially; the Contact mobile delivery check failed because the new footer lead fetched a 187 KiB image during the first viewport. Its targeted final-build retest passed after shortening that lead: initial encoded delivery was 708,513 bytes in the original, 852,621 bytes in the first modified build, and 665,466 bytes after the correction. Full-scroll delivery was 908,641 → 852,648 bytes in that unthrottled browser test. These byte totals and the throttled Resource Timing transfer values above have different sampling conditions.

Four selected browser checks still fail on both builds. Reviews' full-scroll long-task duration exceeded its 150 ms test limit (original 469/544 ms mobile/desktop, modified 406/395 ms). The Weddings card collision check reports overlap at 1440 and 2048 px in both builds. These are existing layout and main-thread issues, not passes. They warrant a separate fix and visual review; the performance work has not removed them. The modified suite also passed the montage visibility, poster and reduced-motion checks, date safety and keyboard focus, quote readability, and the selected guide, story and venue artwork checks. A full physical-device sign-off remains open.

The separate Home visual and scroll suite passed 6 of 9 modified-build checks. The three failures also occur on the original build in the same sandbox. The desktop full-scroll p95 frame gap was 167 → 50 ms, still above the existing 24 ms budget. The constrained-CPU mobile hero sampled 28 → 104 frames over its 2.2-second pass and 117 → 33 ms p95, still above its 30 ms budget in the modified build. The Home delivery test itself passed on mobile. These numbers support a substantial improvement while making clear that the smooth-scroll gate remains red on this test host.

The live homepage trace identified the opening photograph as LCP and recorded 1.1 seconds of render delay in its diagnostic breakdown. The Reviews trace identified its hero photograph. The controller texture downloaded early. These findings motivated the changes, but the matched browser results are the evidence of their observed effect.

The repository audit script supports the full sitemap and timed scrolls. It records frame gaps, images incomplete at viewport entry and whether the scroll reached the bottom. It cannot see missing CSS backgrounds or images that have yet to mount. The sandbox lacked production secrets and analytics configuration; its server, CDN path and image cache are not a live visitor’s connection. Physical phones, weak reception and real-user field data remain unverified. No live deployment was made.

**Release status: hold.** The final build still has a slower three-run mobile largest paint on Home (2.48 → 2.85 s) and Evans Lake (2.83 → 3.77 s), unresolved late artwork during normal and fast scrolls, and the strict Home smooth-scroll gate remains red despite a large improvement over the original build. Weddings is close to its original paint time, not a proven gain. The cause of Evans Lake's post-download render delay and the remaining first-view hero delays needs a focused browser trace and physical-phone inspection before publishing. Keep the creative assets and interactions while addressing those delays; a smaller transfer by itself is not enough to sign off.

For another matched run, build `bc9b354` in a separate checkout and the current working tree with the same Node and Next versions. Start the two production servers on ports 3000 and 3001, then run the following command in each checkout, changing only the base URL. Keep the browser host idle between runs. Use `HSDJ_PERF_PROFILE=desktop` for the second profile, `HSDJ_PERF_PATHS` and `HSDJ_PERF_RUNS=3` for repeats, and `HSDJ_PERF_SCROLL=1 HSDJ_PERF_SCROLL_SPEED=900` or `2400` for reading and flick probes. The script prints one JSON record per navigation.

```sh
HSDJ_PERF_BASE_URL=http://127.0.0.1:3000 HSDJ_PERF_MODE=sitemap HSDJ_PERF_PROFILE=mobile HSDJ_PERF_RUNS=1 HSDJ_PERF_WAIT_MS=7000 node scripts/audit-live-performance.mjs
```
