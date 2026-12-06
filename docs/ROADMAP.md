# RogueV Roadmap

## Version 1 (MVP) - in progress

- [x] Database, Express API, auth, products, variants, stock
- [x] Orders with automatic stock update, courier, COD, returns
- [x] Customers, dashboard API, CSV export
- [x] Storefront (EN/BN): home, shop, product, cart, checkout, my orders
- [ ] Admin panel: dashboard, orders, order detail, new order, products, customers
- [ ] Mobile polish, validation, error handling
- [ ] Deploy: TiDB Cloud + Vercel, demo data, README, walkthrough video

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
