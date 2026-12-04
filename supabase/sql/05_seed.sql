-- ════════════════════════════════════════════════════════════════════
-- JOAKINA SUSHI ART · 05 · CARGA INICIAL (generado por scripts/build-sql.mjs)
-- Carta completa, variantes, adicionales y configuración. "on conflict do nothing":
-- si se vuelve a ejecutar no duplica nada ni pisa los cambios hechos desde el panel.
-- ════════════════════════════════════════════════════════════════════

-- Categorías
insert into public.categories (slug, name, intro, sort) values
  ('entradas', 'Entradas', '', 1),
  ('sushi', 'Sushi clásico', '', 2),
  ('rolls', 'Rolls especiales', '', 3),
  ('calientes', 'Rolls calientes', '', 4),
  ('niguiris', 'Niguiris', '', 5),
  ('geishas', 'Geishas', '', 6),
  ('combinados', 'Combinados', 'Son a elección del sushi man, con opciones de nuestros rolls especiales y rebozados.', 7),
  ('principales', 'Platos principales', '', 8),
  ('pasteleria', 'Pastelería', 'Para compartir.', 9),
  ('cafe', 'Café e infusiones', '', 10),
  ('bebidas', 'Bebidas sin alcohol', '', 11),
  ('cervezas', 'Cervezas', 'Latas y porrones.', 12),
  ('vinos-tintos', 'Vinos tintos', 'Malbec.', 13),
  ('vinos-rosados', 'Vinos rosados', '', 14),
  ('vinos-blancos', 'Vinos blancos', '', 15),
  ('espumantes', 'Espumantes', '', 16),
  ('tragos', 'Tragos', '', 17),
  ('adicionales', 'Adicionales', '', 18)
on conflict (slug) do nothing;

-- Entradas (8)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('entrada-yakitori', 'Yakitori', 'Pinchos de pollo rebozados con salsa Tonkatsu.', 21000, '4 unidades', null, '{}'::text[], false, true, true, 1),
  ('entrada-gyoza', 'Gyoza', 'Empanaditas de cerdo al vapor selladas en plancha.', 21000, '6 unidades', null, '{}'::text[], true, true, true, 2),
  ('entrada-harumaki', 'Harumaki', 'Arrolladitos de carne o vegetales.', 18000, '4 unidades', null, array['Carne', 'Vegetales']::text[], false, true, true, 3),
  ('entrada-tempura', 'Tempura', 'Salmón y langostinos.', 26000, '10 unidades', null, '{}'::text[], false, true, true, 4),
  ('entrada-ebi-furai', 'Ebi Furai', 'Langostinos apanados en su salsa.', 26000, '5 unidades', null, '{}'::text[], true, true, true, 5),
  ('entrada-satsu', 'Satsu', 'Láminas de batatas fritas con salmón fresco acevichado.', 26000, '4 unidades', null, '{}'::text[], false, true, true, 6),
  ('entrada-bakudan-ebi', 'Bakudan Ebi', 'Langostinos apanados, Philadelphia, envuelto en salmón fresco, teriyaki y sésamo tostado.', 28000, '5 unidades', null, '{}'::text[], false, true, true, 7),
  ('entrada-rabas', 'Rabas', 'Aproximadamente 25 minutos de preparación.', 26000, '', null, '{}'::text[], false, true, true, 8)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'entradas'
on conflict (slug) do nothing;

-- Sushi clásico (7)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('sushi-sake-maki', 'Sake Maki', 'Salmón rosado.', 26000, '', null, '{}'::text[], false, true, true, 1),
  ('sushi-phila-maki', 'Phila Maki', 'Salmón rosado y queso Philadelphia.', 28000, '', null, '{}'::text[], false, true, true, 2),
  ('sushi-maki-vegetariano', 'Maki Vegetariano', 'Variedad de vegetales del día.', 22000, '', null, '{}'::text[], false, true, true, 3),
  ('sushi-california', 'California', 'Palta, pepino y kanikama.', 27000, '', null, '{}'::text[], false, true, true, 4),
  ('sushi-new-york', 'New York', 'Salmón rosado y palta.', 34000, '', null, '{}'::text[], true, true, true, 5),
  ('sushi-philadelphia', 'Philadelphia', 'Salmón rosado y queso Philadelphia.', 34000, '', null, '{}'::text[], false, true, true, 6),
  ('sushi-philapalta', 'Philapalta', 'Salmón rosado, queso y palta.', 34000, '', null, '{}'::text[], false, true, true, 7)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'sushi'
on conflict (slug) do nothing;

-- Rolls especiales (28)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('roll-toga', 'Toga', 'Salmón, langostinos y queso Philadelphia, envuelto en palta y jalapeños.', 34000, '', null, '{}'::text[], false, true, true, 1),
  ('roll-supremo', 'Supremo', 'Langostinos apanados y queso Philadelphia, envuelto en palta, mostaza y miel, batata frita.', 37000, '', null, '{}'::text[], true, true, true, 2),
  ('roll-kyandi', 'Kyandi', 'Langostinos apanados, queso Philadelphia y palta, envuelto en salmón, miel, maracuyá y almendras.', 34000, '', null, '{}'::text[], false, true, true, 3),
  ('roll-kamore', 'Kamore', 'Salmón fresco, queso Philadelphia y salmón en tempura, guacamole y sésamo.', 34000, '', null, '{}'::text[], false, true, true, 4),
  ('roll-tuna', 'Tuna', 'Lomo de atún al natural, mayonesa y palta.', 30000, '', null, '{}'::text[], false, true, true, 5),
  ('roll-shokuji', 'Shokuji', 'Salmón rosado, Philadelphia, ciboulette, palta y croqueta de camarón.', 34000, '', null, '{}'::text[], false, true, true, 6),
  ('roll-tokubetsu', 'Tokubetsu', 'Langostino apanado, palta y Philadelphia, envuelto en salmón flambeado, guacamole y salsa de jengibre.', 34000, '', null, '{}'::text[], false, true, true, 7),
  ('roll-umi', 'Umi', 'Sin arroz, tamago, Philadelphia, langostino apanado y palta, envuelto en salmón, almendras y maracuyá.', 37000, '', null, '{}'::text[], false, true, true, 8),
  ('roll-hiyu', 'Hiyu', 'Salmón ahumado, Philadelphia, envuelto en mango con tamarindo, maracuyá, mango y sriracha.', 34000, '', null, '{}'::text[], false, true, true, 9),
  ('roll-heiwa', 'Heiwa', 'Arroz, salmón ahumado y Philadelphia, envuelto en salmón fresco y huevas.', 37000, '', null, '{}'::text[], false, true, true, 10),
  ('roll-amai', 'Amai', 'Langostinos apanados, Philadelphia y palta, envuelto en salmón fresco con teriyaki.', 34000, '', null, '{}'::text[], false, true, true, 11),
  ('roll-fire-roll', 'Fire Roll', 'Langostinos apanados, queso y palta, envuelto en salmón fresco con azúcar flambeada.', 34000, '', null, '{}'::text[], false, true, true, 12),
  ('roll-hani', 'Hani', 'Salmón en tempura y Philadelphia, envuelto en palta, reducción de miel y maracuyá.', 34000, '', null, '{}'::text[], false, true, true, 13),
  ('roll-supaishi', 'Supaishi', 'Salmón en tempura, Philadelphia, cebolla de verdeo y tamago, salmón acevichado y langostino a la plancha.', 37000, '', null, '{}'::text[], false, true, true, 14),
  ('roll-hachimitsu', 'Hachimitsu', 'Langostinos apanados, Philadelphia, envuelto en palta, mostaza y miel, batata frita.', 31000, '', null, '{}'::text[], false, true, true, 15),
  ('roll-ebi-furai', 'Ebi Furai', 'Langostinos apanados, palta o queso Philadelphia.', 28000, '', null, array['Palta', 'Queso Philadelphia']::text[], false, true, true, 16),
  ('roll-avocado', 'Avocado', 'Salmón fresco, queso Philadelphia, envuelto en palta.', 34000, '', null, '{}'::text[], false, true, true, 17),
  ('roll-joakina', 'Joakina Roll', 'Langostinos apanados, salmón fresco, salmón en tempura y Philadelphia, envuelto en palta con miel y maracuyá.', 37000, '', null, '{}'::text[], true, true, true, 18),
  ('roll-oishi', 'Oishi', 'Langostinos apanados y queso Philadelphia, envuelto en salmón ahumado.', 31000, '', null, '{}'::text[], false, true, true, 19),
  ('roll-tamago', 'Tamago', 'Salmón fresco y Philadelphia, envuelto en tamago (omelette japonés).', 34000, '', null, '{}'::text[], false, true, true, 20),
  ('roll-tamago-bis', 'Tamago Bis', 'Salmón, langostino cocido, Philadelphia y ciboulette, envuelto en tamago con maracuyá y miel.', 37000, '', null, '{}'::text[], false, true, true, 21),
  ('roll-y-san', 'Y San', 'Langostinos apanados, Philadelphia, envuelto en salmón fresco, coronado con guacamole.', 34000, '', null, '{}'::text[], false, true, true, 22),
  ('roll-avocado-dulce', 'Avocado Dulce', 'Langostinos apanados y Philadelphia, envuelto en palta con salsa teriyaki.', 31000, '', null, '{}'::text[], false, true, true, 23),
  ('roll-tamasake', 'Tamasake', 'Salmón, Philadelphia y palta, envuelto en tamago, maracuyá, miel y batata frita. Sin arroz.', 35000, '', null, '{}'::text[], false, true, true, 24),
  ('roll-nokunsei', 'Nokunsei', 'Salmón ahumado y queso Philadelphia.', 31000, '', null, '{}'::text[], false, true, true, 25),
  ('roll-teyki', 'Teyki', 'Salmón en tempura, langostino cocido y palta, envuelto en salmón, batata frita y miel.', 34000, '', null, '{}'::text[], false, true, true, 26),
  ('roll-smok', 'Smok', 'Salmón ahumado, Philadelphia y palta, envuelto en palta, salsa picante y togarashi.', 34000, '', null, '{}'::text[], false, true, true, 27),
  ('roll-joku', 'Joku', 'Arroz, salmón fresco, langostino apanado, palta y Philadelphia, envuelto en pan, coronado con cebiche y jalapeño.', 37000, '', null, '{}'::text[], false, true, true, 28)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'rolls'
on conflict (slug) do nothing;

-- Rolls calientes (8)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('caliente-hiro', 'Hiro', 'Roll sin arroz con salmón, langostinos cocidos, queso y palta, en tempura, coronado con salsa de langostinos y cilantro.', 34000, '', null, '{}'::text[], false, true, true, 1),
  ('caliente-hiro-bis', 'Hiro Bis', 'Roll en tempura sin arroz, langostinos apanados y queso Philadelphia en salmón fresco y palta, coronado con ceviche de salmón.', 37000, '', null, '{}'::text[], false, true, true, 2),
  ('caliente-phila-caramel', 'Phila Caramel', 'Salmón y queso, apanado y frito, coronado con cebolla caramelizada.', 34000, '', null, '{}'::text[], false, true, true, 3),
  ('caliente-hotto-sebiche', 'Hotto Sebiche', 'Langostinos cocidos y queso Philadelphia, apanado y coronado con ceviche de salmón.', 34000, '', null, '{}'::text[], false, true, true, 4),
  ('caliente-chie', 'Chie', 'Salmón fresco y queso Philadelphia, frito en tempura y panko, coronado con guacamole. Sin pepino.', 34000, '', null, '{}'::text[], false, true, true, 5),
  ('caliente-eiko', 'Eiko', 'Salmón y queso Philadelphia, apanado, con salsa de langostinos y reducción de mostaza y miel.', 34000, '', null, '{}'::text[], false, true, true, 6),
  ('caliente-mayone', 'Mayone', 'Roll en tempura de langostinos apanados, arroz, pepinos en conserva, salmón acevichado y palta, acompañado de mayonesa picante.', 37000, '', null, '{}'::text[], false, true, true, 7),
  ('caliente-ebi-furai-fried', 'Ebi Furai Fried', 'Langostinos crocantes y queso Philadelphia, apanado, con salsa de mostaza y miel.', 31000, '', null, '{}'::text[], false, true, true, 8)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'calientes'
on conflict (slug) do nothing;

-- Niguiris (4)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('niguiri-sake', 'Sake Niguiri', 'De salmón rosado premium.', 30000, '', null, '{}'::text[], false, true, true, 1),
  ('niguiri-shake-sashimi', 'Shake Sashimi', 'De salmón rosado premium.', 48000, '', null, '{}'::text[], false, true, true, 2),
  ('niguiri-smoki', 'Smoki Niguiri', 'De salmón ahumado.', 30000, '', null, '{}'::text[], false, true, true, 3),
  ('niguiri-enjo', 'Niguiri Enjo', 'De salmón ahumado, flambeado con aceite de trufas y togarashi.', 30000, '', null, '{}'::text[], false, true, true, 4)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'niguiris'
on conflict (slug) do nothing;

-- Geishas (5)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('geisha-tradicionales', 'Geishas Tradicionales', 'Láminas de salmón, queso Philadelphia y palta.', 31000, '', null, '{}'::text[], false, true, true, 1),
  ('geisha-joakina', 'Geisha Joakina', 'Láminas de salmón, queso Philadelphia y palta, coronadas con batatas fritas y maracuyá.', 34000, '', null, '{}'::text[], false, true, true, 2),
  ('geisha-hot', 'Geisha Hot', 'Láminas de salmón ahumado con palta, queso Philadelphia y langostinos apanados en su interior.', 37000, '', null, '{}'::text[], false, true, true, 3),
  ('geisha-ebi', 'Ebi Geisha', 'Láminas de salmón fresco, queso Philadelphia y palta, coronadas con langostinos a la plancha, sésamo y teriyaki.', 39000, '', null, '{}'::text[], false, true, true, 4),
  ('geisha-tiradito-de-salmon', 'Tiradito de Salmón', '', 34000, '', null, '{}'::text[], false, true, true, 5)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'geishas'
on conflict (slug) do nothing;

-- Combinados (9)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('combinado-omakase-24', 'Omakase', '16 especiales y 8 rebozadas.', 73500, '24 unidades', null, '{}'::text[], false, true, true, 1),
  ('combinado-omakase-premium-26', 'Omakase Premium', '8 especiales, 8 rebozadas y 10 Ebi Furai.', 79000, '26 unidades', null, '{}'::text[], false, true, true, 2),
  ('combinado-tradicional-salmon-20', 'Tradicional de Salmón', 'New York, Philadelphia, Sake Maki, Phila Maki y Niguiris.', 68000, '20 unidades', null, '{}'::text[], false, true, false, 3),
  ('combinado-vegetariano-20', 'Vegetariano', '8 makis, 8 uramakis y 4 rebozadas.', 49500, '20 unidades', null, '{}'::text[], false, true, true, 4),
  ('combinado-joakina-30', 'Joakina', '16 especiales, 10 uramakis y 4 rebozadas.', 79500, '30 unidades', null, '{}'::text[], false, true, false, 5),
  ('combinado-hot-20', 'Hot', '20 unidades rebozadas.', 56500, '20 unidades', null, '{}'::text[], false, true, true, 6),
  ('combinado-tradicional-salmon-delivery', 'Tradicional de Salmón', 'New York, Philadelphia, Sake Maki, Phila Maki y Niguiris. Sin sashimi.', 68000, '20 unidades', null, '{}'::text[], false, false, true, 7),
  ('combinado-especial-20-delivery', 'Especial', '12 especiales y 8 rebozados (a elección del chef).', 61500, '20 unidades', null, '{}'::text[], false, false, true, 8),
  ('combinado-especial-12-delivery', 'Especial', '8 especiales y 4 rebozados (a elección del chef).', 40000, '12 unidades', null, '{}'::text[], false, false, true, 9)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'combinados'
on conflict (slug) do nothing;

-- Platos principales (5)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('principal-teriyaki', 'Salmón Teriyaki', 'Salmón a la plancha con salsa teriyaki y gohan (arroz blanco).', 38000, '', null, '{}'::text[], true, true, true, 1),
  ('principal-wok', 'Wok', 'Salteado de verduras al wok.', 28000, '', null, '{}'::text[], false, true, true, 2),
  ('principal-yakimeshi', 'Yakimeshi', 'Arroz salteado con huevo y vegetales grillados.', 28000, '', null, '{}'::text[], false, true, true, 3),
  ('principal-yakisoba', 'Yakisoba', 'Fideos soba, salteados con huevo y vegetales grillados.', 28000, '', null, '{}'::text[], false, true, true, 4),
  ('principal-trucha-al-ajillo', 'Trucha al Ajillo', '', 0, '', null, '{}'::text[], false, true, true, 5)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'principales'
on conflict (slug) do nothing;

-- Pastelería (4)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('postre-cheesecake', 'Cheesecake', 'Base crocante de cookies de vainilla, perfumada con licor de naranja, relleno de base de crema terminada con salsa de frutos rojos.', 17000, '', null, '{}'::text[], false, true, true, 1),
  ('postre-tiramisu', 'Tiramisú', 'Base de vainillas humedecidas con almíbar de café y coñac, relleno de crema a base de queso mascarpone terminada con polvo de cacao amargo.', 17000, '', null, '{}'::text[], false, true, true, 2),
  ('postre-trilogia-chocolate', 'Trilogía Chocolate', 'Triple mousse de chocolate: semi amargo, leche y blanco.', 17000, '', null, '{}'::text[], false, true, true, 3),
  ('postre-key-lime-pie', 'Key Lime Pie', 'Tarta de lima con base crocante y copos de crema chantilly.', 17000, '', null, '{}'::text[], false, true, true, 4)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'pasteleria'
on conflict (slug) do nothing;

-- Café e infusiones (3)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('cafe-capsula', 'Café cápsula', '', 5300, '', null, '{}'::text[], false, true, false, 1),
  ('infusion-verde', 'Té verde', 'Infusión.', 5300, '', null, '{}'::text[], false, true, false, 2),
  ('infusion-digestiva', 'Té digestivo', 'Infusión.', 5300, '', null, '{}'::text[], false, true, false, 3)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'cafe'
on conflict (slug) do nothing;

-- Bebidas sin alcohol (3)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('bebida-gaseosa-agua', 'Gaseosa o agua mineral', '', 4600, '', null, array['Gaseosa', 'Agua con gas', 'Agua sin gas']::text[], false, true, true, 1),
  ('bebida-limonada', 'Limonada', '', 6600, '500 ml', null, '{}'::text[], false, true, true, 2),
  ('bebida-limonada-mango', 'Limonada de mango con hibiscus', '', 6600, '500 ml', null, '{}'::text[], false, true, true, 3)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'bebidas'
on conflict (slug) do nothing;

-- Cervezas (5)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('cerveza-heineken', 'Heineken', '', 6600, '', null, '{}'::text[], false, true, true, 1),
  ('cerveza-miller', 'Miller', '', 6600, '', null, '{}'::text[], false, true, true, 2),
  ('cerveza-warsteiner', 'Warsteiner', '', 6600, '', null, '{}'::text[], false, true, true, 3),
  ('cerveza-corona', 'Corona', '', 6600, '', null, '{}'::text[], false, true, true, 4),
  ('cerveza-corona-710', 'Corona', '', 11000, '710 ml', null, '{}'::text[], false, true, true, 5)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'cervezas'
on conflict (slug) do nothing;

-- Vinos tintos (8)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('tinto-luigi-bosca', 'Luigi Bosca', 'Malbec · Bodega Luigi Bosca', 35000, '', null, '{}'::text[], false, true, true, 1),
  ('tinto-nicasia-blend', 'Nicasia Blend', 'Malbec · Bodega Catena Zapata', 32000, '', null, '{}'::text[], false, true, true, 2),
  ('tinto-rutini', 'Rutini', 'Malbec · Bodega Rutini Wines', 38000, '', null, '{}'::text[], false, true, true, 3),
  ('tinto-escorihuela-gascon', 'Escorihuela Gascón', 'Malbec · Bodega Escorihuela Gascón', 29000, '', null, '{}'::text[], false, true, true, 4),
  ('tinto-portillo', 'Portillo', 'Malbec · Bodega Salentein', 15000, '', null, '{}'::text[], false, true, true, 5),
  ('tinto-trumpeter', 'Trumpeter', 'Malbec · Bodega Rutini Wines', 28000, '', null, '{}'::text[], false, true, true, 6),
  ('tinto-cordero-piel-de-lobo', 'Cordero con Piel de Lobo', 'Malbec · Bodega Puerta del Abra', 16000, '', null, '{}'::text[], false, true, true, 7),
  ('tinto-los-arboles', 'Los Árboles', 'Malbec · Bodega Navarro Correas', 21000, '', null, '{}'::text[], false, true, true, 8)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'vinos-tintos'
on conflict (slug) do nothing;

-- Vinos rosados (2)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('rosado-la-cellia', 'La Cellia', 'Bodega La Cellia', 21000, '', null, '{}'::text[], false, true, true, 1),
  ('rosado-emilia', 'Emilia', 'Bodega Nieto Senetiner', 16000, '', null, '{}'::text[], false, true, true, 2)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'vinos-rosados'
on conflict (slug) do nothing;

-- Vinos blancos (11)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('blanco-portillo-chardonnay', 'Portillo Chardonnay', 'Chardonnay · Bodega Salentein', 19000, '', null, '{}'::text[], false, true, true, 1),
  ('blanco-santa-julia-chardonnay', 'Santa Julia Chardonnay', 'Chardonnay · Bodega Santa Julia', 15000, '', null, '{}'::text[], false, true, true, 2),
  ('blanco-emilia-chardonnay', 'Emilia Chardonnay', 'Chardonnay · Bodega Nieto Senetiner', 19000, '', null, '{}'::text[], false, true, true, 3),
  ('blanco-catena-dv-chardonnay', 'Catena DV Chardonnay', 'Chardonnay · Bodega Catena Zapata', 30000, '', null, '{}'::text[], false, true, true, 4),
  ('blanco-luigi-bosca-chardonnay', 'Luigi Bosca Chardonnay', 'Chardonnay · Bodega Luigi Bosca', 26000, '', null, '{}'::text[], false, true, true, 5),
  ('blanco-la-linda-chardonnay', 'La Linda Chardonnay', 'Chardonnay · Bodega Luigi Bosca', 24000, '', null, '{}'::text[], false, true, true, 6),
  ('blanco-emilia-sauvignon', 'Emilia Sauvignon Blanc', 'Sauvignon Blanc · Bodega Nieto Senetiner', 19000, '', null, '{}'::text[], false, true, true, 7),
  ('blanco-santa-julia-sauvignon', 'Santa Julia Sauvignon Blanc', 'Sauvignon Blanc · Bodega Santa Julia', 15000, '', null, '{}'::text[], false, true, true, 8),
  ('blanco-santa-julia-torrontes', 'Santa Julia Torrontés', 'Torrontés · Bodega Santa Julia', 15000, '', null, '{}'::text[], false, true, true, 9),
  ('blanco-santa-julia-chenin', 'Santa Julia Chenin', 'Dulce · Bodega Santa Julia', 21000, '', null, '{}'::text[], false, true, true, 10),
  ('blanco-santa-julia-tardio', 'Santa Julia Tardío', 'Dulce · Bodega Santa Julia', 14000, '500 ml', null, '{}'::text[], false, true, true, 11)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'vinos-blancos'
on conflict (slug) do nothing;

-- Espumantes (4)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('espumante-nieto-brut-nature', 'Nieto Brut Nature', 'Bodega Nieto Senetiner', 29000, '', null, '{}'::text[], false, true, true, 1),
  ('espumante-chandon-extra-brut', 'Chandon Extra Brut', 'Bodega Chandon', 37000, '', null, '{}'::text[], false, true, true, 2),
  ('espumante-baron-b', 'Baron B', 'Bodega Chandon', 56000, '', null, '{}'::text[], false, true, true, 3),
  ('espumante-salentein-blanc-de-blancs', 'Salentein Blanc de Blancs Brut Nature', 'Bodega Salentein', 29000, '', null, '{}'::text[], false, true, true, 4)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'espumantes'
on conflict (slug) do nothing;

-- Tragos (11)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('trago-caipirinha', 'Caipirinha', '', 13000, '', null, '{}'::text[], false, true, false, 1),
  ('trago-caipiroska', 'Caipiroska', '', 13000, '', null, '{}'::text[], false, true, false, 2),
  ('trago-caipisake', 'Caipisake', '', 13000, '', null, '{}'::text[], false, true, false, 3),
  ('trago-sake', 'Sake', '', 13000, '70 ml', null, '{}'::text[], false, true, false, 4),
  ('trago-fernet', 'Fernet', '', 13000, '', null, '{}'::text[], false, true, false, 5),
  ('trago-campari', 'Campari', '', 13000, '', null, '{}'::text[], false, true, false, 6),
  ('trago-aperol-spritz', 'Aperol Spritz', '', 17000, '', null, '{}'::text[], false, true, false, 7),
  ('trago-gin-tonic', 'Gin Tonic', '', 13000, '', null, '{}'::text[], false, true, false, 8),
  ('trago-gin-beefeater', 'Gin Beefeater', '', 17000, '', null, '{}'::text[], false, true, false, 9),
  ('trago-pepe-tonic', 'Pepe Tonic', '', 13000, '', null, '{}'::text[], false, true, false, 10),
  ('trago-daiquiri', 'Daiquiri', '', 13000, '', null, '{}'::text[], false, true, false, 11)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'tragos'
on conflict (slug) do nothing;

-- Adicionales (4)
insert into public.products (slug, category_id, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
select v.slug, c.id, v.name, v.description, v.price, v.units, v.image_url, v.choices, v.featured, v.in_menu, v.in_delivery, v.sort
from (values
  ('adicional-shari', 'Shari', 'Arroz blanco avinagrado.', 7500, '', null, '{}'::text[], false, true, true, 1),
  ('adicional-salsa', 'Salsa', 'Teriyaki, agridulce o mostaza y miel.', 4500, '', null, array['Teriyaki', 'Agridulce', 'Mostaza y miel']::text[], false, true, true, 2),
  ('adicional-wasabi', 'Wasabi', '', 3500, '', null, '{}'::text[], false, true, true, 3),
  ('adicional-jengibre', 'Jengibre', '', 3500, '', null, '{}'::text[], false, true, true, 4)
) as v (slug, name, description, price, units, image_url, choices, featured, in_menu, in_delivery, sort)
join public.categories c on c.slug = 'adicionales'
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
  ('yakisoba-langostinos', 'principal-yakisoba', 'Langostinos', 28000, 4),
  ('trago-caipirinha-clasica', 'trago-caipirinha', 'Clásica', 13000, 1),
  ('trago-caipirinha-maracuya', 'trago-caipirinha', 'Con maracuyá', 17000, 2),
  ('trago-caipiroska-clasica', 'trago-caipiroska', 'Clásica', 13000, 1),
  ('trago-caipiroska-maracuya', 'trago-caipiroska', 'Con maracuyá', 17000, 2),
  ('trago-caipisake-clasica', 'trago-caipisake', 'Clásica', 13000, 1),
  ('trago-caipisake-maracuya', 'trago-caipisake', 'Con maracuyá', 17000, 2)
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
  ('calientes', 'adicional-shari', 1),
  ('calientes', 'adicional-salsa', 2),
  ('calientes', 'adicional-wasabi', 3),
  ('calientes', 'adicional-jengibre', 4),
  ('niguiris', 'adicional-shari', 1),
  ('niguiris', 'adicional-salsa', 2),
  ('niguiris', 'adicional-wasabi', 3),
  ('niguiris', 'adicional-jengibre', 4),
  ('geishas', 'adicional-shari', 1),
  ('geishas', 'adicional-salsa', 2),
  ('geishas', 'adicional-wasabi', 3),
  ('geishas', 'adicional-jengibre', 4),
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
values (1, 'JOAKINA SUSHI', 'Sushi Art · Japanese Experience', 'Ricardo Balbín 2670, Ciudad Jardín, El Palomar', '11 7395-3800', '5491155281143', 'joakinasushi', 'joakinasushibar', 'https://www.google.com/maps/search/?api=1&query=Ricardo+Balb%C3%ADn+2670%2C+Ciudad+Jard%C3%ADn%2C+El+Palomar', 'Débito, Transferencia', 'No se acepta tarjeta de crédito.', '19:00, 19:30, 20:00, 20:30, 21:00, 21:30, 22:00, 22:30, 23:00, 23:30', '{"hero":"/img/hero.webp","experience1":"/img/exp-sushi.webp","experience2":"/img/exp-combinados.webp","experience3":"/img/exp-cocina.webp","combinados":"/img/combinados-feature.webp","reservas":"/img/reservas.webp","nosotros":"/img/nosotros.webp"}'::jsonb, '[{"id":"g1","src":"/img/gal-1.webp","title":"Niguiris","cat":"Sushi","visible":false},{"id":"g2","src":"/img/gal-2.webp","title":"Rolls de salmón","cat":"Sushi","visible":false},{"id":"g3","src":"/img/gal-3.webp","title":"Bandeja para compartir","cat":"Combinados","visible":false},{"id":"g4","src":"/img/gal-4.webp","title":"Selección de sushi","cat":"Combinados","visible":false},{"id":"g5","src":"/img/gal-5.webp","title":"Rolls rebozados","cat":"Sushi","visible":false},{"id":"g6","src":"/img/gal-6.webp","title":"Salmón a la plancha","cat":"Cocina","visible":false}]'::jsonb)
on conflict (id) do nothing;

insert into public.business_hours (weekday, closed, opens_at, closes_at) values
  (1, true, null, null),
  (2, false, '19:00', '00:00'),
  (3, false, '19:00', '00:00'),
  (4, false, '19:00', '00:00'),
  (5, false, '19:00', '00:00'),
  (6, false, '19:00', '00:00'),
  (0, false, '19:00', '00:00')
on conflict (weekday) do nothing;

insert into public.delivery_settings (id) values (1) on conflict (id) do nothing;

-- Mesas del salón (las mesas a medida unen mesas para grupos grandes)
insert into public.dining_tables (id, label, seats, members, sort) values
  ('M1', 'Mesa 1', 2, '{}'::text[], 1),
  ('M2', 'Mesa 2', 2, '{}'::text[], 2),
  ('M3', 'Mesa 3', 2, '{}'::text[], 3),
  ('M4', 'Mesa 4', 2, '{}'::text[], 4),
  ('M5', 'Mesa 5', 2, '{}'::text[], 5),
  ('M6', 'Mesa 6', 2, '{}'::text[], 6),
  ('M7', 'Mesa 7', 2, '{}'::text[], 7),
  ('M8', 'Mesa 8', 2, '{}'::text[], 8),
  ('M9', 'Mesa 9', 2, '{}'::text[], 9),
  ('M10', 'Mesa 10', 2, '{}'::text[], 10),
  ('M11', 'Mesa 11', 4, '{}'::text[], 11),
  ('M12', 'Mesa 12', 4, '{}'::text[], 12),
  ('M13', 'Mesa 13', 4, '{}'::text[], 13),
  ('M14', 'Mesa 14', 4, '{}'::text[], 14),
  ('M15', 'Mesa 15', 4, '{}'::text[], 15),
  ('M16', 'Mesa 16', 4, '{}'::text[], 16),
  ('M17', 'Mesa 17', 4, '{}'::text[], 17),
  ('M18', 'Mesa 18', 4, '{}'::text[], 18),
  ('M19', 'Mesa 19', 4, '{}'::text[], 19),
  ('M20', 'Mesa 20', 6, '{}'::text[], 20),
  ('M21', 'Mesa 21', 6, '{}'::text[], 21),
  ('MG', 'Mesa a medida (hasta 12)', 12, array['M20', 'M21']::text[], 22),
  ('MX', 'Mesa a medida (hasta 16)', 16, array['M19', 'M20', 'M21']::text[], 23)
on conflict (id) do nothing;
