-- Seed categories for FruitVend marketplace
-- Run this script in the production database to populate categories

INSERT INTO categories (id, name, description, icon, color, "createdAt") VALUES
-- Fruit Categories
('0f1fab2d-0f50-45d3-bbf6-39365ab80b8d', 'Citrus Fruits', 'Oranges, lemons, limes, grapefruits and other citrus varieties', '🍊', '#FF8C00', NOW()),
('43260eaa-83c3-401b-9f27-6d5c35e6c407', 'Stone Fruits', 'Peaches, plums, apricots, cherries and nectarines', '🍑', '#FF6B6B', NOW()),
('fb2be11e-7382-44dd-bafd-6ddb2e951fa4', 'Berries', 'Strawberries, blueberries, raspberries, blackberries and other berries', '🫐', '#8B5CF6', NOW()),
('f5845e85-9098-47db-a33f-419c1fda8cce', 'Tropical Fruits', 'Pineapples, mangoes, papayas, coconuts and exotic fruits', '🥭', '#F59E0B', NOW()),
('ed3dcb05-7021-43a3-a7d7-cdc6280b6a84', 'Tree Fruits', 'Apples, pears and other tree-grown fruits', '🍎', '#EF4444', NOW()),
('2111339f-0025-4857-a8ad-c3c2ef00eb99', 'Melons', 'Watermelons, cantaloupes, honeydew and other melons', '🍉', '#10B981', NOW()),
('2069a51b-77fc-4075-8cc5-c01ca1d0fccb', 'Grapes', 'Table grapes, wine grapes and grape varieties', '🍇', '#8B5CF6', NOW()),
('6cdd415b-8477-4a22-b0ca-3b6f8b421bfb', 'Bananas', 'All varieties of bananas and plantains', '🍌', '#FBBF24', NOW()),
('3a1e23d1-add8-4823-a802-ca7456160e46', 'Seasonal Specialties', 'Limited seasonal fruits and rare varieties', '⭐', '#F97316', NOW()),
('1bc950d0-7d00-49cc-8fc1-a2e3933fc832', 'Organic Produce', 'Certified organic fruits of all varieties', '🌿', '#059669', NOW()),
('a216874c-9d0e-426a-8560-13c1b0426735', 'Dried Fruits', 'Naturally dried and preserved fruit products', '🥜', '#92400E', NOW()),
('06f3a277-2976-4992-81ca-b23e1c75d763', 'Juice Fruits', 'Fruits specifically grown for juicing', '🥤', '#3B82F6', NOW()),

-- Vegetable Categories  
('b3992d50-f938-4459-84c0-c22bc158b106', 'Leafy Greens', 'Lettuce, spinach, kale, arugula and other leafy vegetables', '🥬', '#16A34A', NOW()),
('b4e599e0-ed24-4e68-b0c5-ad57036d2445', 'Root Vegetables', 'Carrots, potatoes, beets, radishes and other root crops', '🥕', '#EA580C', NOW()),
('7c77204e-821a-4764-a5fc-8ada792ae0a6', 'Cruciferous', 'Broccoli, cauliflower, cabbage, Brussels sprouts', '🥦', '#15803D', NOW()),
('8848432f-37e6-4136-a4f9-732ed17777b4', 'Herbs & Aromatics', 'Fresh herbs, garlic, onions, ginger and aromatics', '🌿', '#059669', NOW()),
('8f9c033d-16eb-45bc-8de4-22b963f33087', 'Tomatoes & Peppers', 'All varieties of tomatoes, bell peppers, hot peppers', '🍅', '#DC2626', NOW()),
('64171fd0-8c44-4829-a041-237831627012', 'Squash & Gourds', 'Zucchini, butternut squash, pumpkins, cucumbers', '🎃', '#F97316', NOW()),
('44bbc344-76dd-4b4c-b9f1-5f07abbe16c1', 'Legumes & Pods', 'Green beans, snap peas, edamame, fresh legumes', '🫛', '#65A30D', NOW()),
('82e7cf48-3c75-421c-ad31-0ed739c6d3bb', 'Corn & Grains', 'Sweet corn, fresh grains and cereal crops', '🌽', '#FBBF24', NOW()),
('d1aa5764-e227-4799-8087-3aad967fa486', 'Mushrooms', 'Fresh mushrooms and fungi varieties', '🍄', '#A3A3A3', NOW()),
('6f38ed81-a5ca-43e9-af8f-330bfd43d1c3', 'Exotic Vegetables', 'Unique and specialty vegetables from around the world', '🫒', '#7C3AED', NOW()),
('528e1105-b185-4997-bfbf-1754a81fcabd', 'Baby Vegetables', 'Young, tender versions of common vegetables', '🌱', '#22C55E', NOW()),
('4639dd9e-4c3f-4025-8a26-7536f030f979', 'Microgreens', 'Fresh sprouted greens and microgreens', '🌾', '#84CC16', NOW()),
('09132583-9306-4d6d-97a8-a125695f10ae', 'Pickled & Preserved', 'Pickled vegetables and preserved produce', '🥒', '#0891B2', NOW()),
('a970e520-2ade-4370-8e6c-4ee03b9a3c9b', 'Sprouts & Shoots', 'Bean sprouts, bamboo shoots, fresh shoots', '🌿', '#10B981', NOW()),
('c3b16cb4-148a-4374-a8d3-2445c1639369', 'Flowers & Edibles', 'Edible flowers and flowering vegetables', '🌸', '#EC4899', NOW()),
('5a711a99-b021-4f73-af70-873f4bee12ca', 'Fruit Vegetables', 'Eggplant, okra, avocados and fruit-like vegetables', '🍆', '#7C2D12', NOW()),
('3874d36e-f618-4dae-87b9-e71f05adaf48', 'Alliums', 'Onions, leeks, scallions, shallots and garlic family', '🧄', '#F3F4F6', NOW()),
('96fb8692-1dd6-455e-ab15-ba5f80ce54c0', 'Sea Vegetables', 'Seaweed, kelp and other ocean vegetables', '🌊', '#0E7490', NOW()),
('0087c772-229d-47eb-bfc4-acff800e2357', 'Wild Foraged', 'Foraged mushrooms, wild greens and natural finds', '🍂', '#92400E', NOW()),
('8c224dd3-719e-4ccc-875d-4f488a966804', 'Specialty Citrus', 'Rare citrus varieties, blood oranges, key limes', '🍋', '#F59E0B', NOW()),
('3433cbf6-4cb2-4c53-93f0-380e01b70b75', 'Heirloom Varieties', 'Heritage and heirloom fruit and vegetable varieties', '🏺', '#A855F7', NOW()),
('bc923bb8-cd40-4ade-8626-c160e01fd00d', 'Nuts & Seeds', 'Fresh nuts, seeds and nut-bearing fruits', '🥜', '#78716C', NOW()),
('2a901e25-2275-4816-9ef7-b2323870331e', 'Prepared Produce', 'Pre-cut, washed and ready-to-eat produce', '🥗', '#22D3EE', NOW()),
('b9e0f387-0731-448b-baef-65fe805c3bb5', 'Organic Certified', 'Certified organic produce of all varieties', '✅', '#16A34A', NOW()),
('9e6b861c-bc7d-4bda-b940-26ae76ca9c74', 'Local Specialties', 'Regional specialties and locally famous varieties', '🏠', '#0EA5E9', NOW())

ON CONFLICT (id) DO NOTHING;