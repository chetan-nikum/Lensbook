-- ============================================================================
-- Lensbook seed data (safe to re-run).
-- DEMONSTRATION CONTENT: the five photographers below are fictional. Every
-- photo is a stock image from Pexels (pexels.com/license), credited to its
-- real source; none were taken by these fictional photographers. The UI labels
-- these profiles and images as demo content.
-- ============================================================================

insert into public.categories (slug, name, sort) values
  ('wedding', 'Wedding', 1), ('portrait', 'Portrait', 2), ('concert', 'Concert', 3),
  ('event', 'Event', 4), ('corporate', 'Corporate', 5), ('birthday', 'Birthday', 6), ('festival', 'Festival', 7)
on conflict (slug) do nothing;


-- Aarav Sandhu (wedding)
insert into public.photographers (id, slug, display_name, headline, bio, city, experience_years, primary_category_id,
  avatar_url, avatar_credit, avatar_source_url, is_public, is_demo)
values ('00000000-0000-4000-8000-000000000001', 'aarav-sandhu', 'Aarav Sandhu', 'Candid wedding stories, mostly in natural light', 'Aarav covers multi-day Punjabi weddings from the haldi to the doli. He works quietly in the background, prefers available light over flash, and plans every timeline with the family a week in advance so nothing important is missed.', 'Ludhiana', 9,
  (select id from public.categories where slug = 'wedding'),
  'https://images.pexels.com/photos/908699/pexels-photo-908699.jpeg?auto=compress&cs=tinysrgb&w=600', 'Stock photo via Pexels', 'https://www.pexels.com/photo/908699/', true, true)
on conflict (id) do nothing;

insert into public.photographer_categories (photographer_id, category_id)
select '00000000-0000-4000-8000-000000000001', id from public.categories where slug in ('wedding', 'portrait')
on conflict do nothing;

insert into public.packages (id, photographer_id, name, tagline, price, hours, photographers_on_site, edited_photos, delivery_days, album, video, includes_raw, is_popular, sort)
values ('00000000-0000-4000-9000-000000000011', '00000000-0000-4000-8000-000000000001', 'Basic', 'Intimate ceremonies and court weddings', 15000, 4, 1, 120, 14, null, null, false, false, 0) on conflict (id) do nothing;
insert into public.packages (id, photographer_id, name, tagline, price, hours, photographers_on_site, edited_photos, delivery_days, album, video, includes_raw, is_popular, sort)
values ('00000000-0000-4000-9000-000000000012', '00000000-0000-4000-8000-000000000001', 'Standard', 'One full wedding day', 35000, 8, 1, 350, 21, '30-page album', null, false, true, 1) on conflict (id) do nothing;
insert into public.packages (id, photographer_id, name, tagline, price, hours, photographers_on_site, edited_photos, delivery_days, album, video, includes_raw, is_popular, sort)
values ('00000000-0000-4000-9000-000000000013', '00000000-0000-4000-8000-000000000001', 'Premium', 'Two days, two photographers', 75000, 16, 2, 700, 28, '60-page album', '5-minute highlight film', true, false, 2) on conflict (id) do nothing;
insert into public.portfolio_images (id, photographer_id, category_id, external_url, caption, width, height, credit_name, credit_url, is_demo, sort)
values ('00000000-0000-4000-a000-000000000011', '00000000-0000-4000-8000-000000000001', (select id from public.categories where slug = 'wedding'), 'https://images.pexels.com/photos/14144664/pexels-photo-14144664.jpeg?auto=compress&cs=tinysrgb&w=1600', 'Ring exchange, hands with bridal mehndi', 1200, 800, null, 'https://www.pexels.com/photo/14144664/', true, 0) on conflict (id) do nothing;
insert into public.portfolio_images (id, photographer_id, category_id, external_url, caption, width, height, credit_name, credit_url, is_demo, sort)
values ('00000000-0000-4000-a000-000000000012', '00000000-0000-4000-8000-000000000001', (select id from public.categories where slug = 'wedding'), 'https://images.pexels.com/photos/3923073/pexels-photo-3923073.jpeg?auto=compress&cs=tinysrgb&w=1600', 'Rings presented on a floral tray', 1200, 800, null, 'https://www.pexels.com/photo/3923073/', true, 1) on conflict (id) do nothing;
insert into public.portfolio_images (id, photographer_id, category_id, external_url, caption, width, height, credit_name, credit_url, is_demo, sort)
values ('00000000-0000-4000-a000-000000000013', '00000000-0000-4000-8000-000000000001', (select id from public.categories where slug = 'wedding'), 'https://images.pexels.com/photos/3014856/pexels-photo-3014856.jpeg?auto=compress&cs=tinysrgb&w=1600', 'First dance under string lights', 1200, 1800, null, 'https://www.pexels.com/photo/3014856/', true, 2) on conflict (id) do nothing;
insert into public.portfolio_images (id, photographer_id, category_id, external_url, caption, width, height, credit_name, credit_url, is_demo, sort)
values ('00000000-0000-4000-a000-000000000014', '00000000-0000-4000-8000-000000000001', (select id from public.categories where slug = 'wedding'), 'https://images.pexels.com/photos/2253870/pexels-photo-2253870.jpeg?auto=compress&cs=tinysrgb&w=1600', 'Veil, bouquet and a quiet moment', 1200, 800, null, 'https://www.pexels.com/photo/2253870/', true, 3) on conflict (id) do nothing;
insert into public.portfolio_images (id, photographer_id, category_id, external_url, caption, width, height, credit_name, credit_url, is_demo, sort)
values ('00000000-0000-4000-a000-000000000015', '00000000-0000-4000-8000-000000000001', (select id from public.categories where slug = 'wedding'), 'https://images.pexels.com/photos/1024993/pexels-photo-1024993.jpeg?auto=compress&cs=tinysrgb&w=1600', 'Couple on the shoreline at sunset', 1200, 800, null, 'https://www.pexels.com/photo/1024993/', true, 4) on conflict (id) do nothing;
insert into public.portfolio_images (id, photographer_id, category_id, external_url, caption, width, height, credit_name, credit_url, is_demo, sort)
values ('00000000-0000-4000-a000-000000000016', '00000000-0000-4000-8000-000000000001', (select id from public.categories where slug = 'wedding'), 'https://images.pexels.com/photos/1444442/pexels-photo-1444442.jpeg?auto=compress&cs=tinysrgb&w=1600', 'Bridal mehndi and bangles', 1200, 800, null, 'https://www.pexels.com/photo/1444442/', true, 5) on conflict (id) do nothing;

-- Mehak Kaur (portrait)
insert into public.photographers (id, slug, display_name, headline, bio, city, experience_years, primary_category_id,
  avatar_url, avatar_credit, avatar_source_url, is_public, is_demo)
values ('00000000-0000-4000-8000-000000000002', 'mehak-kaur', 'Mehak Kaur', 'Portraits and family sessions with a calm, unposed feel', 'Mehak runs relaxed portrait sessions for individuals, couples and families, at home, outdoors or in a rented studio. Sessions start with a short call about the look you want, and every final image is retouched by hand.', 'Chandigarh', 6,
  (select id from public.categories where slug = 'portrait'),
  'https://images.pexels.com/photos/6146163/pexels-photo-6146163.jpeg?auto=compress&cs=tinysrgb&w=600', 'Stock photo via Pexels', 'https://www.pexels.com/photo/6146163/', true, true)
on conflict (id) do nothing;

insert into public.photographer_categories (photographer_id, category_id)
select '00000000-0000-4000-8000-000000000002', id from public.categories where slug in ('portrait', 'corporate')
on conflict do nothing;

insert into public.packages (id, photographer_id, name, tagline, price, hours, photographers_on_site, edited_photos, delivery_days, album, video, includes_raw, is_popular, sort)
values ('00000000-0000-4000-9000-000000000021', '00000000-0000-4000-8000-000000000002', 'Basic', 'A quick portrait refresh', 4000, 1, 1, 15, 5, null, null, false, false, 0) on conflict (id) do nothing;
insert into public.packages (id, photographer_id, name, tagline, price, hours, photographers_on_site, edited_photos, delivery_days, album, video, includes_raw, is_popular, sort)
values ('00000000-0000-4000-9000-000000000022', '00000000-0000-4000-8000-000000000002', 'Standard', 'Couples and small families', 8000, 2, 1, 40, 7, null, null, false, true, 1) on conflict (id) do nothing;
insert into public.packages (id, photographer_id, name, tagline, price, hours, photographers_on_site, edited_photos, delivery_days, album, video, includes_raw, is_popular, sort)
values ('00000000-0000-4000-9000-000000000023', '00000000-0000-4000-8000-000000000002', 'Premium', 'Two locations and outfit changes', 15000, 4, 1, 80, 10, '12-page photo book', null, true, false, 2) on conflict (id) do nothing;
insert into public.portfolio_images (id, photographer_id, category_id, external_url, caption, width, height, credit_name, credit_url, is_demo, sort)
values ('00000000-0000-4000-a000-000000000021', '00000000-0000-4000-8000-000000000002', (select id from public.categories where slug = 'portrait'), 'https://images.pexels.com/photos/1790393/pexels-photo-1790393.jpeg?auto=compress&cs=tinysrgb&w=1600', 'Window light, late afternoon', 1200, 1812, null, 'https://www.pexels.com/photo/1790393/', true, 0) on conflict (id) do nothing;
insert into public.portfolio_images (id, photographer_id, category_id, external_url, caption, width, height, credit_name, credit_url, is_demo, sort)
values ('00000000-0000-4000-a000-000000000022', '00000000-0000-4000-8000-000000000002', (select id from public.categories where slug = 'portrait'), 'https://images.pexels.com/photos/1193942/pexels-photo-1193942.jpeg?auto=compress&cs=tinysrgb&w=1600', 'Blue dress against an old stone wall', 1200, 800, 'Samarth Singhai', 'https://www.pexels.com/photo/1193942/', true, 1) on conflict (id) do nothing;
insert into public.portfolio_images (id, photographer_id, category_id, external_url, caption, width, height, credit_name, credit_url, is_demo, sort)
values ('00000000-0000-4000-a000-000000000023', '00000000-0000-4000-8000-000000000002', (select id from public.categories where slug = 'portrait'), 'https://images.pexels.com/photos/2816544/pexels-photo-2816544.jpeg?auto=compress&cs=tinysrgb&w=1600', 'Red beret, studio portrait', 1200, 1500, 'Ali Pazani', 'https://www.pexels.com/photo/2816544/', true, 2) on conflict (id) do nothing;
insert into public.portfolio_images (id, photographer_id, category_id, external_url, caption, width, height, credit_name, credit_url, is_demo, sort)
values ('00000000-0000-4000-a000-000000000024', '00000000-0000-4000-8000-000000000002', (select id from public.categories where slug = 'portrait'), 'https://images.pexels.com/photos/1035688/pexels-photo-1035688.jpeg?auto=compress&cs=tinysrgb&w=1600', 'Silver hair and a handful of flowers', 1200, 1800, 'Anastasiya Lobanovskaya', 'https://www.pexels.com/photo/1035688/', true, 3) on conflict (id) do nothing;
insert into public.portfolio_images (id, photographer_id, category_id, external_url, caption, width, height, credit_name, credit_url, is_demo, sort)
values ('00000000-0000-4000-a000-000000000025', '00000000-0000-4000-8000-000000000002', (select id from public.categories where slug = 'portrait'), 'https://images.pexels.com/photos/3626314/pexels-photo-3626314.jpeg?auto=compress&cs=tinysrgb&w=1600', 'Green knit and painted leaves', 1200, 1500, 'Ali Pazani', 'https://www.pexels.com/photo/3626314/', true, 4) on conflict (id) do nothing;

-- Kabir Malhotra (concert)
insert into public.photographers (id, slug, display_name, headline, bio, city, experience_years, primary_category_id,
  avatar_url, avatar_credit, avatar_source_url, is_public, is_demo)
values ('00000000-0000-4000-8000-000000000003', 'kabir-malhotra', 'Kabir Malhotra', 'Fast, low-light work for concerts, clubs and stage shows', 'Kabir photographs live music, from college fests to arena shows. He coordinates pit access and set lists with the organisers in advance and can deliver a same-night selection for social media.', 'Amritsar', 7,
  (select id from public.categories where slug = 'concert'),
  'https://images.pexels.com/photos/1738637/pexels-photo-1738637.jpeg?auto=compress&cs=tinysrgb&w=600', 'Stock photo via Pexels', 'https://www.pexels.com/photo/1738637/', true, true)
on conflict (id) do nothing;

insert into public.photographer_categories (photographer_id, category_id)
select '00000000-0000-4000-8000-000000000003', id from public.categories where slug in ('concert', 'event', 'festival')
on conflict do nothing;

insert into public.packages (id, photographer_id, name, tagline, price, hours, photographers_on_site, edited_photos, delivery_days, album, video, includes_raw, is_popular, sort)
values ('00000000-0000-4000-9000-000000000031', '00000000-0000-4000-8000-000000000003', 'Basic', 'Single set or opening act', 7000, 3, 1, 60, 4, null, null, false, false, 0) on conflict (id) do nothing;
insert into public.packages (id, photographer_id, name, tagline, price, hours, photographers_on_site, edited_photos, delivery_days, album, video, includes_raw, is_popular, sort)
values ('00000000-0000-4000-9000-000000000032', '00000000-0000-4000-8000-000000000003', 'Standard', 'Full show, front of house and pit', 14000, 5, 1, 150, 5, null, null, false, true, 1) on conflict (id) do nothing;
insert into public.packages (id, photographer_id, name, tagline, price, hours, photographers_on_site, edited_photos, delivery_days, album, video, includes_raw, is_popular, sort)
values ('00000000-0000-4000-9000-000000000033', '00000000-0000-4000-8000-000000000003', 'Premium', 'Festival night with two shooters', 28000, 10, 2, 300, 7, null, '90-second recap reel', true, false, 2) on conflict (id) do nothing;
insert into public.portfolio_images (id, photographer_id, category_id, external_url, caption, width, height, credit_name, credit_url, is_demo, sort)
values ('00000000-0000-4000-a000-000000000031', '00000000-0000-4000-8000-000000000003', (select id from public.categories where slug = 'concert'), 'https://images.pexels.com/photos/1763075/pexels-photo-1763075.jpeg?auto=compress&cs=tinysrgb&w=1600', 'Hands up in the red haze', 1200, 856, null, 'https://www.pexels.com/photo/1763075/', true, 0) on conflict (id) do nothing;
insert into public.portfolio_images (id, photographer_id, category_id, external_url, caption, width, height, credit_name, credit_url, is_demo, sort)
values ('00000000-0000-4000-a000-000000000032', '00000000-0000-4000-8000-000000000003', (select id from public.categories where slug = 'concert'), 'https://images.pexels.com/photos/2747448/pexels-photo-2747448.jpeg?auto=compress&cs=tinysrgb&w=1600', 'Spotlights over the front rows', 1200, 800, null, 'https://www.pexels.com/photo/2747448/', true, 1) on conflict (id) do nothing;
insert into public.portfolio_images (id, photographer_id, category_id, external_url, caption, width, height, credit_name, credit_url, is_demo, sort)
values ('00000000-0000-4000-a000-000000000033', '00000000-0000-4000-8000-000000000003', (select id from public.categories where slug = 'concert'), 'https://images.pexels.com/photos/2990835/pexels-photo-2990835.jpeg?auto=compress&cs=tinysrgb&w=1600', 'Golden stage wash on the main stage', 1200, 800, null, 'https://www.pexels.com/photo/2990835/', true, 2) on conflict (id) do nothing;
insert into public.portfolio_images (id, photographer_id, category_id, external_url, caption, width, height, credit_name, credit_url, is_demo, sort)
values ('00000000-0000-4000-a000-000000000034', '00000000-0000-4000-8000-000000000003', (select id from public.categories where slug = 'concert'), 'https://images.pexels.com/photos/3319726/pexels-photo-3319726.jpeg?auto=compress&cs=tinysrgb&w=1600', 'Crowd facing a wall of blue light', 1200, 800, null, 'https://www.pexels.com/photo/3319726/', true, 3) on conflict (id) do nothing;
insert into public.portfolio_images (id, photographer_id, category_id, external_url, caption, width, height, credit_name, credit_url, is_demo, sort)
values ('00000000-0000-4000-a000-000000000035', '00000000-0000-4000-8000-000000000003', (select id from public.categories where slug = 'concert'), 'https://images.pexels.com/photos/736355/pexels-photo-736355.jpeg?auto=compress&cs=tinysrgb&w=1600', 'Band silhouettes in stage smoke', 1200, 800, null, 'https://www.pexels.com/photo/736355/', true, 4) on conflict (id) do nothing;
insert into public.portfolio_images (id, photographer_id, category_id, external_url, caption, width, height, credit_name, credit_url, is_demo, sort)
values ('00000000-0000-4000-a000-000000000036', '00000000-0000-4000-8000-000000000003', (select id from public.categories where slug = 'concert'), 'https://images.pexels.com/photos/1763067/pexels-photo-1763067.jpeg?auto=compress&cs=tinysrgb&w=1600', 'Arms raised under cyan light', 1200, 800, null, 'https://www.pexels.com/photo/1763067/', true, 5) on conflict (id) do nothing;

-- Simran Gill (event)
insert into public.photographers (id, slug, display_name, headline, bio, city, experience_years, primary_category_id,
  avatar_url, avatar_credit, avatar_source_url, is_public, is_demo)
values ('00000000-0000-4000-8000-000000000004', 'simran-gill', 'Simran Gill', 'Birthdays, parties, festivals and family celebrations', 'Simran photographs birthdays, anniversaries, house parties and community festivals. She keeps a shot list of the moments families ask for most and blends candid coverage with a few organised group photos.', 'Jalandhar', 5,
  (select id from public.categories where slug = 'event'),
  'https://images.pexels.com/photos/1051076/pexels-photo-1051076.jpeg?auto=compress&cs=tinysrgb&w=600', 'Stock photo via Pexels', 'https://www.pexels.com/photo/1051076/', true, true)
on conflict (id) do nothing;

insert into public.photographer_categories (photographer_id, category_id)
select '00000000-0000-4000-8000-000000000004', id from public.categories where slug in ('event', 'birthday', 'festival')
on conflict do nothing;

insert into public.packages (id, photographer_id, name, tagline, price, hours, photographers_on_site, edited_photos, delivery_days, album, video, includes_raw, is_popular, sort)
values ('00000000-0000-4000-9000-000000000041', '00000000-0000-4000-8000-000000000004', 'Basic', 'Small events, a few hours', 8000, 2, 1, 50, 10, null, null, false, false, 0) on conflict (id) do nothing;
insert into public.packages (id, photographer_id, name, tagline, price, hours, photographers_on_site, edited_photos, delivery_days, album, video, includes_raw, is_popular, sort)
values ('00000000-0000-4000-9000-000000000042', '00000000-0000-4000-8000-000000000004', 'Standard', 'Most birthdays and parties', 18000, 5, 1, 150, 7, '20-page album', null, false, true, 1) on conflict (id) do nothing;
insert into public.packages (id, photographer_id, name, tagline, price, hours, photographers_on_site, edited_photos, delivery_days, album, video, includes_raw, is_popular, sort)
values ('00000000-0000-4000-9000-000000000043', '00000000-0000-4000-8000-000000000004', 'Premium', 'Large events and festivals', 35000, 10, 2, 400, 5, '40-page album', '3-minute highlight reel', true, false, 2) on conflict (id) do nothing;
insert into public.portfolio_images (id, photographer_id, category_id, external_url, caption, width, height, credit_name, credit_url, is_demo, sort)
values ('00000000-0000-4000-a000-000000000041', '00000000-0000-4000-8000-000000000004', (select id from public.categories where slug = 'event'), 'https://images.pexels.com/photos/1157557/pexels-photo-1157557.jpeg?auto=compress&cs=tinysrgb&w=1600', 'Holi colours in the air', 1200, 788, null, 'https://www.pexels.com/photo/1157557/', true, 0) on conflict (id) do nothing;
insert into public.portfolio_images (id, photographer_id, category_id, external_url, caption, width, height, credit_name, credit_url, is_demo, sort)
values ('00000000-0000-4000-a000-000000000042', '00000000-0000-4000-8000-000000000004', (select id from public.categories where slug = 'event'), 'https://images.pexels.com/photos/1405528/pexels-photo-1405528.jpeg?auto=compress&cs=tinysrgb&w=1600', 'Candles on the birthday cake', 1200, 800, null, 'https://www.pexels.com/photo/1405528/', true, 1) on conflict (id) do nothing;
insert into public.portfolio_images (id, photographer_id, category_id, external_url, caption, width, height, credit_name, credit_url, is_demo, sort)
values ('00000000-0000-4000-a000-000000000043', '00000000-0000-4000-8000-000000000004', (select id from public.categories where slug = 'event'), 'https://images.pexels.com/photos/787961/pexels-photo-787961.jpeg?auto=compress&cs=tinysrgb&w=1600', 'Masquerade party, three friends', 1200, 800, null, 'https://www.pexels.com/photo/787961/', true, 2) on conflict (id) do nothing;
insert into public.portfolio_images (id, photographer_id, category_id, external_url, caption, width, height, credit_name, credit_url, is_demo, sort)
values ('00000000-0000-4000-a000-000000000044', '00000000-0000-4000-8000-000000000004', (select id from public.categories where slug = 'event'), 'https://images.pexels.com/photos/3052306/pexels-photo-3052306.jpeg?auto=compress&cs=tinysrgb&w=1600', 'Fireworks over a night festival crowd', 1200, 800, null, 'https://www.pexels.com/photo/3052306/', true, 3) on conflict (id) do nothing;
insert into public.portfolio_images (id, photographer_id, category_id, external_url, caption, width, height, credit_name, credit_url, is_demo, sort)
values ('00000000-0000-4000-a000-000000000045', '00000000-0000-4000-8000-000000000004', (select id from public.categories where slug = 'event'), 'https://images.pexels.com/photos/2034851/pexels-photo-2034851.jpeg?auto=compress&cs=tinysrgb&w=1600', 'A packed venue under purple light', 1200, 800, null, 'https://www.pexels.com/photo/2034851/', true, 4) on conflict (id) do nothing;

-- Raghav Bedi (corporate)
insert into public.photographers (id, slug, display_name, headline, bio, city, experience_years, primary_category_id,
  avatar_url, avatar_credit, avatar_source_url, is_public, is_demo)
values ('00000000-0000-4000-8000-000000000005', 'raghav-bedi', 'Raghav Bedi', 'Conferences, launches, offsites and team photography', 'Raghav covers conferences, product launches and company offsites across Punjab and Chandigarh. He works to a brief, follows brand guidelines and delivers web-ready selects within 48 hours for press and LinkedIn.', 'Ludhiana', 11,
  (select id from public.categories where slug = 'corporate'),
  'https://images.pexels.com/photos/3552187/pexels-photo-3552187.jpeg?auto=compress&cs=tinysrgb&w=600', 'Stock photo via Pexels', 'https://www.pexels.com/photo/3552187/', true, true)
on conflict (id) do nothing;

insert into public.photographer_categories (photographer_id, category_id)
select '00000000-0000-4000-8000-000000000005', id from public.categories where slug in ('corporate', 'event')
on conflict do nothing;

insert into public.packages (id, photographer_id, name, tagline, price, hours, photographers_on_site, edited_photos, delivery_days, album, video, includes_raw, is_popular, sort)
values ('00000000-0000-4000-9000-000000000051', '00000000-0000-4000-8000-000000000005', 'Basic', 'Half-day talk or meeting', 10000, 3, 1, 80, 3, null, null, false, false, 0) on conflict (id) do nothing;
insert into public.packages (id, photographer_id, name, tagline, price, hours, photographers_on_site, edited_photos, delivery_days, album, video, includes_raw, is_popular, sort)
values ('00000000-0000-4000-9000-000000000052', '00000000-0000-4000-8000-000000000005', 'Standard', 'Full conference day', 22000, 8, 1, 250, 4, null, null, false, true, 1) on conflict (id) do nothing;
insert into public.packages (id, photographer_id, name, tagline, price, hours, photographers_on_site, edited_photos, delivery_days, album, video, includes_raw, is_popular, sort)
values ('00000000-0000-4000-9000-000000000053', '00000000-0000-4000-8000-000000000005', 'Premium', 'Two photographers, launch or summit', 45000, 10, 2, 500, 5, null, '2-minute recap video', true, false, 2) on conflict (id) do nothing;
insert into public.portfolio_images (id, photographer_id, category_id, external_url, caption, width, height, credit_name, credit_url, is_demo, sort)
values ('00000000-0000-4000-a000-000000000051', '00000000-0000-4000-8000-000000000005', (select id from public.categories where slug = 'corporate'), 'https://images.pexels.com/photos/1709003/pexels-photo-1709003.jpeg?auto=compress&cs=tinysrgb&w=1600', 'Q&A in a tiered lecture hall', 1200, 800, null, 'https://www.pexels.com/photo/1709003/', true, 0) on conflict (id) do nothing;
insert into public.portfolio_images (id, photographer_id, category_id, external_url, caption, width, height, credit_name, credit_url, is_demo, sort)
values ('00000000-0000-4000-a000-000000000052', '00000000-0000-4000-8000-000000000005', (select id from public.categories where slug = 'corporate'), 'https://images.pexels.com/photos/1708912/pexels-photo-1708912.jpeg?auto=compress&cs=tinysrgb&w=1600', 'Keynote speaker, main auditorium', 1200, 800, null, 'https://www.pexels.com/photo/1708912/', true, 1) on conflict (id) do nothing;
insert into public.portfolio_images (id, photographer_id, category_id, external_url, caption, width, height, credit_name, credit_url, is_demo, sort)
values ('00000000-0000-4000-a000-000000000053', '00000000-0000-4000-8000-000000000005', (select id from public.categories where slug = 'corporate'), 'https://images.pexels.com/photos/3184614/pexels-photo-3184614.jpeg?auto=compress&cs=tinysrgb&w=1600', 'Team meeting around the table', 1200, 1800, null, 'https://www.pexels.com/photo/3184614/', true, 2) on conflict (id) do nothing;
insert into public.portfolio_images (id, photographer_id, category_id, external_url, caption, width, height, credit_name, credit_url, is_demo, sort)
values ('00000000-0000-4000-a000-000000000054', '00000000-0000-4000-8000-000000000005', (select id from public.categories where slug = 'corporate'), 'https://images.pexels.com/photos/7433869/pexels-photo-7433869.jpeg?auto=compress&cs=tinysrgb&w=1600', 'Reviewing reports with the leadership team', 1200, 800, null, 'https://www.pexels.com/photo/7433869/', true, 3) on conflict (id) do nothing;
insert into public.portfolio_images (id, photographer_id, category_id, external_url, caption, width, height, credit_name, credit_url, is_demo, sort)
values ('00000000-0000-4000-a000-000000000055', '00000000-0000-4000-8000-000000000005', (select id from public.categories where slug = 'corporate'), 'https://images.pexels.com/photos/3184418/pexels-photo-3184418.jpeg?auto=compress&cs=tinysrgb&w=1600', 'Hands-in team moment, from above', 1200, 800, null, 'https://www.pexels.com/photo/3184418/', true, 4) on conflict (id) do nothing;

-- A few blocked dates so the booking calendar shows unavailable days.
insert into public.unavailable_dates (photographer_id, day, note) values
  ('00000000-0000-4000-8000-000000000001', current_date + 3,  'Out of town'),
  ('00000000-0000-4000-8000-000000000001', current_date + 4,  'Out of town'),
  ('00000000-0000-4000-8000-000000000002', current_date + 6,  'Studio maintenance'),
  ('00000000-0000-4000-8000-000000000003', current_date + 10, 'Festival travel'),
  ('00000000-0000-4000-8000-000000000004', current_date + 5,  null),
  ('00000000-0000-4000-8000-000000000005', current_date + 8,  null)
on conflict do nothing;
