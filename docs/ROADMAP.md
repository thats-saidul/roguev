# RogueV Roadmap

## Version 1 (MVP) - in progress

- [x] Database, Express API, auth, products, variants, stock
- [x] Orders with automatic stock update, courier, COD, returns
- [x] Customers, dashboard API, CSV export
- [x] Storefront (EN/BN): home, shop, product, cart, checkout, my orders
- [ ] Admin panel: dashboard, orders, order detail, new order, products, customers
- [ ] Mobile polish, validation, error handling
- [ ] Deploy: TiDB Cloud + Vercel, demo data, README, walkthrough video

## Version 1 - Client-ready (planned order)

- [x] Step 14: Admin / employee roles, employee management, phone OTP verification
  - One admin; employees created only by the admin; access on/off; admin resets employee passwords
  - Separate dashboards: admin (sales) and employee (daily work)
  - Login with email or phone, Sailor-style login/registration tabs, forgot password by phone code
  - One phone = one account; password strength rules; customers change their own password
  - Later: real SMS gateway (SMS_PROVIDER), login attempt limit
- [ ] Step 15: Cloudinary image upload, multiple images per product, replace/delete/reorder, zoom
- [ ] Step 16: Admin-managed store settings (contact, socials, delivery charges) and banners
- [ ] Step 17: Public order tracking (order no + phone), order success page
- [ ] Step 18: SEO - per-page meta, Open Graph, Product JSON-LD, sitemap.xml, robots.txt, bn/en URLs, custom domain, Search Console
- [ ] Step 19: Handover - client-owned accounts, rotate all secrets, admin guide, README, backups

## Version 2 - planned

- [ ] Order tracking page (order number + phone, no login needed)
- [ ] Sale price / discount (compare-at price, discount badge, strikethrough price)
- [ ] Wishlist (table + API + heart icon on cards)
- [ ] Multiple product images, second image on hover (Cloudinary upload)
- [ ] Admin-managed hero banners / slider
- [ ] Cart drawer (slide-in cart), quick view modal
- [ ] Mega menu for categories
- [ ] Translated server error messages (error codes mapped in frontend)
- [ ] Product names/descriptions in Bangla (name_bn, description_bn)
- [ ] Courier API (Steadfast / Pathao), SMS notifications, bKash payment
- [ ] Staff accounts with limited permissions, invoice / packing slip print
- [ ] Automated tests (Vitest + Supertest) for stock logic
