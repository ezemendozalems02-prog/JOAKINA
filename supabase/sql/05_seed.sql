-- ════════════════════════════════════════════════════════════════════
-- JOAKINA SUSHI ART · 05 · CARGA INICIAL (generado por scripts/build-sql.mjs)
-- Carta completa, variantes, adicionales y configuración. "on conflict do nothing":
-- si se vuelve a ejecutar no duplica nada ni pisa los cambios hechos desde el panel.
-- ════════════════════════════════════════════════════════════════════

-- Categorías
insert into public.categories (slug, name, intro, sort) values
  ('sushi', 'Sushi tradicional', '', 1),
  ('rolls', 'Rolls especiales', '', 2),
  ('entradas', 'Entradas', '', 3),
  ('principales', 'Platos principales', '', 4),
  ('adicionales', 'Adicionales', '', 5),
  ('combinados', 'Combinados', 'Son a elección del sushi man, con opciones de nuestros rolls especiales y rebozados.', 6)
on conflict (slug) do nothing;

-- Sushi tradicional (7)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.sort
from (values
  ('sushi-sake-maki', 'Sake Maki', 'Salmón rosado.', 22000, '', null, '{}'::text[], false, 1),
  ('sushi-phila-maki', 'Phila Maki', 'Salmón rosado y queso Philadelphia.', 24000, '', null, '{}'::text[], false, 2),
  ('sushi-maki-vegetariano', 'Maki Vegetariano', 'Variedad de vegetales del día.', 19000, '', null, '{}'::text[], false, 3),
  ('sushi-california', 'California', 'Palta, pepino y kanikama.', 20000, '', null, '{}'::text[], false, 4),
  ('sushi-new-york', 'New York', 'Salmón rosado y palta.', 28000, '', null, '{}'::text[], false, 5),
  ('sushi-philadelphia', 'Philadelphia', 'Salmón rosado y queso Philadelphia.', 28000, '', null, '{}'::text[], false, 6),
  ('sushi-philapalta', 'Philapalta', 'Salmón rosado, queso y palta.', 28000, '', null, '{}'::text[], false, 7)
) as v (slug, name, description, price, units, image_url, choices, featured, sort)
join public.categories c on c.slug = 'sushi'
on conflict (slug) do nothing;

-- Rolls especiales (36)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.sort
from (values
  ('roll-kantsu', 'Kantsu', 'Langostinos apanados, queso Philadelphia y mini choclo, envuelto en palta, salsa Kantsu.', 27000, '', null, '{}'::text[], false, 1),
  ('roll-toga', 'Toga', 'Salmón, langostinos y queso Philadelphia, envuelto en palta y jalapeños.', 27000, '', null, '{}'::text[], false, 2),
  ('roll-caramel-blu', 'Caramel Blu', 'Langostinos en tempura y palta, cebollas glaseadas y queso azul fundido.', 26000, '', null, '{}'::text[], false, 3),
  ('roll-supremo', 'Supremo', 'Langostinos apanados y queso Philadelphia, envuelto en palta, mostaza y miel, batata frita.', 28000, '', null, '{}'::text[], false, 4),
  ('roll-kyandi', 'Kyandi', 'Langostinos apanados, queso Philadelphia y palta, envuelto en salmón, miel, maracuyá y almendras.', 27700, '', null, '{}'::text[], false, 5),
  ('roll-kamore', 'Kamore', 'Salmón fresco, queso Philadelphia y salmón en tempura, guacamole y sésamo.', 26000, '', null, '{}'::text[], false, 6),
  ('roll-tuna', 'Tuna', 'Lomo de atún al natural, mayonesa y palta.', 23000, '', null, '{}'::text[], false, 7),
  ('roll-ame', 'Ame', 'Salmón en tempura, palta, queso Philadelphia y cebollín, langostinos apanados en salsa de ceviche.', 25000, '', null, '{}'::text[], false, 8),
  ('roll-honfu', 'Honfu', 'Salmón en tempura, queso Philadelphia y palta, envuelto en salmón rosado, maracuyá.', 26000, '', null, '{}'::text[], false, 9),
  ('roll-shokuji', 'Shokuji', 'Salmón rosado, Philadelphia, ciboulette, palta y croqueta de camarón.', 28000, '', null, '{}'::text[], false, 10),
  ('roll-tokubetsu', 'Tokubetsu', 'Langostino apanado, palta y Philadelphia, envuelto en salmón flambeado, guacamole y salsa de jengibre.', 28000, '', null, '{}'::text[], false, 11),
  ('roll-yasashi', 'Yasashi', 'Langostino, Philadelphia y ciboulette, envuelto en palta flambeada, salsa Tokatsu, alioli ácida y furikake.', 28000, '', null, '{}'::text[], false, 12),
  ('roll-umi', 'Umi', 'Sin arroz, tamago, Philadelphia, langostino apanado y palta, envuelto en salmón, almendras y maracuyá.', 27000, '', null, '{}'::text[], false, 13),
  ('roll-hiyu', 'Hiyu', 'Salmón ahumado, Philadelphia, envuelto en mango con tamarindo, maracuyá, mango y sriracha.', 27000, '', null, '{}'::text[], false, 14),
  ('roll-heiwa', 'Heiwa', 'Arroz, salmón ahumado y Philadelphia, envuelto en salmón fresco y huevas.', 27000, '', null, '{}'::text[], false, 15),
  ('roll-amai', 'Amai', 'Langostinos apanados, Philadelphia y palta, envuelto en salmón fresco con teriyaki.', 26000, '', null, '{}'::text[], false, 16),
  ('roll-fire-roll', 'Fire Roll', 'Langostinos apanados, queso y palta, envuelto en salmón fresco con azúcar flambeada.', 26000, '', null, '{}'::text[], false, 17),
  ('roll-hani', 'Hani', 'Salmón en tempura y Philadelphia, envuelto en palta, reducción de miel y maracuyá.', 26000, '', null, '{}'::text[], false, 18),
  ('roll-supaishi', 'Supaishi', 'Salmón en tempura, Philadelphia, cebolla de verdeo y tamago, salmón acevichado y langostino a la plancha.', 27000, '', null, '{}'::text[], false, 19),
  ('roll-hachimitsu', 'Hachimitsu', 'Langostinos apanados, Philadelphia, envuelto en palta, mostaza y miel, batata frita.', 26000, '', null, '{}'::text[], false, 20),
  ('roll-ebi-furai', 'Ebi Furai', 'Langostinos apanados, palta o queso Philadelphia.', 25000, '', null, array['Palta', 'Queso Philadelphia']::text[], false, 21),
  ('roll-avocado', 'Avocado', 'Salmón fresco, queso Philadelphia, envuelto en palta.', 27000, '', null, '{}'::text[], false, 22),
  ('roll-joakina', 'Joakina Roll', 'Langostinos apanados, salmón fresco, salmón en tempura y Philadelphia, envuelto en palta con miel y maracuyá.', 27000, '', null, '{}'::text[], false, 23),
  ('roll-oishi', 'Oishi', 'Langostinos apanados y queso Philadelphia, envuelto en salmón ahumado.', 27000, '', null, '{}'::text[], false, 24),
  ('roll-tamago', 'Tamago', 'Salmón fresco y Philadelphia, envuelto en tamago (omelette japonés).', 27000, '', null, '{}'::text[], false, 25),
  ('roll-tamago-bis', 'Tamago Bis', 'Salmón, langostino cocido, Philadelphia y ciboulette, envuelto en tamago con maracuyá y miel.', 28000, '', null, '{}'::text[], false, 26),
  ('roll-y-san', 'Y San', 'Langostinos apanados, Philadelphia, envuelto en salmón fresco, coronado con guacamole.', 25000, '', null, '{}'::text[], false, 27),
  ('roll-avocado-dulce', 'Avocado Dulce', 'Langostinos apanados y Philadelphia, envuelto en palta con salsa teriyaki.', 25000, '', null, '{}'::text[], false, 28),
  ('roll-hay', 'Hay', 'Langostinos apanados, palta y Philadelphia, envuelto en queso fundido.', 25000, '', null, '{}'::text[], false, 29),
  ('roll-tamasake', 'Tamasake', 'Salmón, Philadelphia y palta, envuelto en tamago, maracuyá, miel y batata frita. Sin arroz.', 27000, '', null, '{}'::text[], false, 30),
  ('roll-nokunsei', 'Nokunsei', 'Salmón ahumado y queso Philadelphia.', 26000, '', null, '{}'::text[], false, 31),
  ('roll-kan', 'Kan', 'Salmón acevichado, queso Philadelphia y palta.', 25000, '', null, '{}'::text[], false, 32),
  ('roll-teyki', 'Teyki', 'Salmón en tempura, langostino cocido y palta, envuelto en salmón, batata frita y miel.', 26000, '', null, '{}'::text[], false, 33),
  ('roll-smok', 'Smok', 'Salmón ahumado, Philadelphia y palta, envuelto en palta, salsa picante y togarashi.', 27000, '', null, '{}'::text[], false, 34),
  ('roll-joku', 'Joku', 'Arroz, salmón fresco, langostino apanado, palta y Philadelphia, envuelto en pan, coronado con cebiche y jalapeño.', 27000, '', null, '{}'::text[], false, 35),
  ('roll-kiiro', 'Kiiro', 'Langostino, palta y Philadelphia, envuelto en salmón con salsa de ajíes amarillos.', 26000, '', null, '{}'::text[], false, 36)
) as v (slug, name, description, price, units, image_url, choices, featured, sort)
join public.categories c on c.slug = 'rolls'
on conflict (slug) do nothing;

-- Entradas (9)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.sort
from (values
  ('entrada-yakitori', 'Yakitori', 'Pinchos de pollo rebozados con salsa Tonkatsu.', 21000, '4 unidades', '/img/yakitori.webp', '{}'::text[], false, 1),
  ('entrada-ebi-yakitori', 'Ebi Yakitori', 'Pinchos de langostinos grillados con salsa Teriyaki, acompañados con timbal de arroz.', 26000, '8 unidades', '/img/ebi-yakitori.webp', '{}'::text[], false, 2),
  ('entrada-gyoza', 'Gyoza', 'Empanaditas de cerdo al vapor selladas en plancha.', 21000, '6 unidades', '/img/gyoza.webp', '{}'::text[], true, 3),
  ('entrada-harumaki', 'Harumaki', 'Arrolladitos de carne o vegetales.', 18000, '4 unidades', '/img/harumaki.webp', array['Carne', 'Vegetales']::text[], false, 4),
  ('entrada-tempura', 'Tempura', 'Salmón y langostinos.', 26000, '10 unidades', '/img/tempura.webp', '{}'::text[], false, 5),
  ('entrada-ebi-furai', 'Ebi Furai', 'Langostinos apanados en su salsa.', 26000, '5 unidades', '/img/ebi-furai.webp', '{}'::text[], true, 6),
  ('entrada-satsu', 'Satsu', 'Láminas de batatas fritas con salmón fresco acevichado.', 26000, '4 unidades', '/img/satsu.webp', '{}'::text[], false, 7),
  ('entrada-bakudan-ebi', 'Bakudan Ebi', 'Langostinos apanados, Philadelphia, envuelto en salmón fresco, teriyaki y sésamo tostado.', 28000, '5 unidades', '/img/bakudan.webp', '{}'::text[], false, 8),
  ('entrada-rabas', 'Rabas', 'Aproximadamente 25 minutos de preparación.', 26000, '', '/img/rabas.webp', '{}'::text[], false, 9)
) as v (slug, name, description, price, units, image_url, choices, featured, sort)
join public.categories c on c.slug = 'entradas'
on conflict (slug) do nothing;

-- Platos principales (4)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.sort
from (values
  ('principal-teriyaki', 'Teriyaki', 'Salmón a la plancha con salsa teriyaki y gohan (arroz blanco).', 38000, '', '/img/teriyaki.webp', '{}'::text[], true, 1),
  ('principal-wok', 'Wok', 'Salteado de verduras al wok.', 28000, '', '/img/wok.webp', '{}'::text[], false, 2),
  ('principal-yakimeshi', 'Yakimeshi', 'Arroz salteado con huevo y vegetales grillados.', 28000, '', '/img/yakimeshi.webp', '{}'::text[], false, 3),
  ('principal-yakisoba', 'Yakisoba', 'Fideos soba, salteados con huevo y vegetales grillados.', 28000, '', '/img/yakisoba.webp', '{}'::text[], false, 4)
) as v (slug, name, description, price, units, image_url, choices, featured, sort)
join public.categories c on c.slug = 'principales'
on conflict (slug) do nothing;

-- Adicionales (4)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.sort
from (values
  ('adicional-shari', 'Shari', 'Arroz blanco avinagrado.', 7500, '', '/img/shari.webp', '{}'::text[], false, 1),
  ('adicional-salsa', 'Salsa', 'Teriyaki, agridulce o mostaza y miel.', 4500, '', '/img/salsa.webp', array['Teriyaki', 'Agridulce', 'Mostaza y miel']::text[], false, 2),
  ('adicional-wasabi', 'Wasabi', '', 3500, '', '/img/wasabi.webp', '{}'::text[], false, 3),
  ('adicional-jengibre', 'Jengibre', '', 3500, '', '/img/jengibre.webp', '{}'::text[], false, 4)
) as v (slug, name, description, price, units, image_url, choices, featured, sort)
join public.categories c on c.slug = 'adicionales'
on conflict (slug) do nothing;

-- Combinados (8)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.sort
from (values
  ('combinado-omakase-24', 'Omakase', '16 especiales y 8 rebozadas.', 73500, '24 unidades', '/img/combo-omakase.webp', '{}'::text[], false, 1),
  ('combinado-especial-20', 'Especial', '16 especiales y 4 rebozadas.', 61500, '20 unidades', '/img/combo-especial-20.webp', '{}'::text[], false, 2),
  ('combinado-especial-12', 'Especial', '8 especiales y 4 rebozadas.', 40000, '12 unidades', '/img/combo-especial-12.webp', '{}'::text[], false, 3),
  ('combinado-omakase-premium-26', 'Omakase Premium', '8 especiales, 8 rebozadas y 10 Ebi Furai.', 79000, '26 unidades', '/img/combo-premium.webp', '{}'::text[], true, 4),
  ('combinado-tradicional-salmon-20', 'Tradicional de Salmón', 'New York, Philadelphia, Sake Maki, Phila Maki y Niguiris.', 68000, '20 unidades', '/img/combo-salmon.webp', '{}'::text[], true, 5),
  ('combinado-vegetariano-20', 'Vegetariano', '8 makis, 8 uramakis y 4 rebozadas.', 49500, '20 unidades', '/img/combo-vegetariano.webp', '{}'::text[], false, 6),
  ('combinado-joakina-30', 'Joakina', '16 especiales, 10 uramakis y 4 rebozadas.', 79500, '30 unidades', '/img/combo-joakina.webp', '{}'::text[], true, 7),
  ('combinado-hot-20', 'Hot', '20 unidades rebozadas.', 56500, '20 unidades', '/img/combo-hot.webp', '{}'::text[], false, 8)
) as v (slug, name, description, price, units, image_url, choices, featured, sort)
join public.categories c on c.slug = 'combinados'
on conflict (slug) do nothing;

-- Variantes (Wok, Yakimeshi, Yakisoba)
insert into public.product_variants (slug, product_id, name, price, sort)
select v.slug, p.id, v.name, v.price, v.sort from (values
  ('wok-pollo', 'principal-wok', 'Pollo', 28000, 1),
  ('wok-lomo', 'principal-wok', 'Lomo', 28000, 2),
  ('wok-salmon', 'principal-wok', 'Salmón', 28000, 3),
  ('wok-langostinos', 'principal-wok', 'Langostinos', 28000, 4),
  ('yakimeshi-pollo', 'principal-yakimeshi', 'Pollo', 28000, 1),
  ('yakimeshi-lomo', 'principal-yakimeshi', 'Lomo', 28000, 2),
  ('yakimeshi-salmon', 'principal-yakimeshi', 'Salmón', 28000, 3),
  ('yakimeshi-langostinos', 'principal-yakimeshi', 'Langostinos', 28000, 4),
  ('yakisoba-pollo', 'principal-yakisoba', 'Pollo', 28000, 1),
  ('yakisoba-lomo', 'principal-yakisoba', 'Lomo', 28000, 2),
  ('yakisoba-salmon', 'principal-yakisoba', 'Salmón', 28000, 3),
  ('yakisoba-langostinos', 'principal-yakisoba', 'Langostinos', 28000, 4)
) as v (slug, product_slug, name, price, sort)
join public.products p on p.slug = v.product_slug
on conflict (slug) do nothing;

-- Adicionales disponibles por categoría
insert into public.product_addons (category_id, addon_product_id, sort)
select c.id, p.id, v.sort from (values
  ('sushi', 'adicional-shari', 1),
  ('sushi', 'adicional-salsa', 2),
  ('sushi', 'adicional-wasabi', 3),
  ('sushi', 'adicional-jengibre', 4),
  ('rolls', 'adicional-shari', 1),
  ('rolls', 'adicional-salsa', 2),
  ('rolls', 'adicional-wasabi', 3),
  ('rolls', 'adicional-jengibre', 4),
  ('combinados', 'adicional-shari', 1),
  ('combinados', 'adicional-salsa', 2),
  ('combinados', 'adicional-wasabi', 3),
  ('combinados', 'adicional-jengibre', 4)
) as v (cat_slug, addon_slug, sort)
join public.categories c on c.slug = v.cat_slug
join public.products p on p.slug = v.addon_slug
on conflict (product_id, category_id, addon_product_id) do nothing;

-- Datos del local (confirmar dirección, teléfono, WhatsApp y horarios desde el panel)
insert into public.restaurant_settings (id, name, tagline, address, phone, whatsapp, instagram, facebook, maps_url, payments, payment_note, reservation_times, images, gallery)
values (1, 'JOAKINA SUSHI', 'Sushi Art · Japanese Experience', 'Thames 1786, Palermo, CABA', '11 4444-5678', '541144445678', '', '', 'https://maps.google.com/?q=Thames+1786+Palermo+Buenos+Aires', 'Efectivo, Débito, Transferencia', 'No se acepta tarjeta de crédito.', '09:00, 10:00, 11:00, 12:00, 13:00, 14:00, 15:00, 16:00, 17:00, 18:00, 19:00, 20:00, 21:00, 22:00', '{"hero":"/img/hero.webp","experience1":"/img/exp-sushi.webp","experience2":"/img/exp-combinados.webp","experience3":"/img/exp-cocina.webp","combinados":"/img/combinados-feature.webp","reservas":"/img/reservas.webp","nosotros":"/img/nosotros.webp"}'::jsonb, '[{"id":"g1","src":"/img/gal-1.webp","title":"Niguiris","cat":"Sushi","visible":true},{"id":"g2","src":"/img/gal-2.webp","title":"Rolls de salmón","cat":"Sushi","visible":true},{"id":"g3","src":"/img/gal-3.webp","title":"Bandeja para compartir","cat":"Combinados","visible":true},{"id":"g4","src":"/img/gal-4.webp","title":"Selección de sushi","cat":"Combinados","visible":true},{"id":"g5","src":"/img/gal-5.webp","title":"Rolls rebozados","cat":"Sushi","visible":true},{"id":"g6","src":"/img/gal-6.webp","title":"Salmón a la plancha","cat":"Cocina","visible":true}]'::jsonb)
on conflict (id) do nothing;

insert into public.business_hours (weekday, closed, opens_at, closes_at) values
  (1, true, null, null),
  (2, false, '09:00', '00:00'),
  (3, false, '09:00', '00:00'),
  (4, false, '09:00', '00:00'),
  (5, false, '09:00', '00:00'),
  (6, false, '09:00', '00:00'),
  (0, false, '09:00', '00:00')
on conflict (weekday) do nothing;

insert into public.delivery_settings (id) values (1) on conflict (id) do nothing;

-- Mesas del salón (la mesa a medida une la 9 y la 10)
insert into public.dining_tables (id, label, seats, members, sort) values
  ('M1', 'Mesa 1', 2, '{}'::text[], 1),
  ('M2', 'Mesa 2', 2, '{}'::text[], 2),
  ('M3', 'Mesa 3', 2, '{}'::text[], 3),
  ('M4', 'Mesa 4', 2, '{}'::text[], 4),
  ('M5', 'Mesa 5', 4, '{}'::text[], 5),
  ('M6', 'Mesa 6', 4, '{}'::text[], 6),
  ('M7', 'Mesa 7', 4, '{}'::text[], 7),
  ('M8', 'Mesa 8', 6, '{}'::text[], 8),
  ('M9', 'Mesa 9', 6, '{}'::text[], 9),
  ('M10', 'Mesa 10', 10, '{}'::text[], 10),
  ('MX', 'Mesa a medida', 16, array['M9', 'M10']::text[], 11)
on conflict (id) do nothing;
