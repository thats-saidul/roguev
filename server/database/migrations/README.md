# Database migrations

Every database change after the first deploy goes here as a new numbered file.
`schema.sql` is the starting point and is never edited again.

## Rules

1. Name: 3-digit number + short name, e.g. `001_add_wishlist.sql`, `002_add_compare_price.sql`
2. Never edit or rename a file that has already run anywhere. Make a new file instead.
3. Prefer safe changes: new tables, new columns WITH a default value, new indexes.
4. Avoid dropping columns or tables (data is lost).
5. Order: run locally (`npm run db:migrate`), test, commit, then run on cloud
   (`npm run db:migrate:cloud`), then push the code.

## Commands (run from the server folder)

- `npm run db:status` - list applied / pending files (local)
- `npm run db:migrate` - apply pending files (local)
- `npm run db:status:cloud` - list applied / pending files (cloud)
- `npm run db:migrate:cloud` - apply pending files (cloud)
