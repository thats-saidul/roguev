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

## New, empty database

`schema.sql` is the old starting point, so a brand-new database needs all migrations too:

```bash
npm run db:setup     # tables from schema.sql
npm run db:migrate   # every change since then
npm run db:seed      # admin + demo data
```

## Applied files

- `001_auth_roles.sql` - one account per phone, employee access on/off, phone verification, one-time codes
- `002_product_images.sql` - several photos per product (Cloudinary), cover photo kept in products.image_url
- `003_remove_demo_accounts.sql` - removes the demo customer and demo employee logins
