# Try ABIS

Public campaign site for **Try ABIS — AI Reservation Challenge**.

- Site: [https://tryabis.coaretail.com](https://tryabis.coaretail.com)
- Campaign hashtag: `#TryABIS`
- Related: [ABIS Official](https://abis.coaretail.com) · [Agent Readiness](https://readiness.coaretail.com) · [Revenue](https://revenue.coaretail.com)

This repository is public. Do not commit secrets, private test URLs, or source ZIP archives.

## Local development

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Challenge booking prompts stay disabled until `CHALLENGE_ENABLED=true` is set in the hosting environment.

## Documentation

- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [docs/DATABASE.md](docs/DATABASE.md)
- [docs/RELEASE-CHECKLIST.md](docs/RELEASE-CHECKLIST.md)
