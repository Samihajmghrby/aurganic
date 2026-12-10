# Meal planner

Dietitian-led meal planner for AURGANIC: personalised portions, a choice of approved meals at every slot, and a weekly basket that checks out on the Shopify store.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # planner logic tests
npm run typecheck
npm run lint
```

## Where things are

- `src/lib/planner/` — planner logic (calculation, portions, week, basket) and draft PCOS data
- `src/config/brand.ts` — brand name, colours and shop settings
- `CLAUDE.md` — project notes, decisions and current status
