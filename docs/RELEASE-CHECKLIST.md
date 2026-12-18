# Release checklist

## Human preview (this PR)

- [ ] Design matches v8 layout (hero, map, challenge form, JA/EN)
- [ ] Preview URL loads `/ja` and `/en`
- [ ] Challenge booking section shows ready / 準備中 (not a live test URL)
- [ ] World map loads without crashing when DB is disconnected
- [ ] OGP image is `/og/tryabis.jpg`
- [ ] robots is noindex
- [ ] No InstaWP or other private test URLs in the page or JS
- [ ] Merge to `main` is not done until Human approval

## After merge approval

- [ ] GitHub checks green
- [ ] Production deployment SHA matches `main`
- [ ] Add `tryabis.coaretail.com` using Vercel-provided DNS only
- [ ] Challenge remains disabled
- [ ] Indexing remains disabled
