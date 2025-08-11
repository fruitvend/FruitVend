# Database Scripts

## Problem
The deployed FruitVend application at https://fruitvend.com shows "No categories available" because the production database has an empty categories table, while the development database contains 37 categories.

## Solution
Run the `seed-categories.sql` script in the production database to populate the categories.

## Instructions

### Option 1: Using Replit Database Panel
1. Open the Database panel in your Replit project
2. Switch to the production database environment
3. Copy and paste the contents of `seed-categories.sql`
4. Execute the script

### Option 2: Using Database CLI
```bash
# Connect to production database and run:
psql $PRODUCTION_DATABASE_URL -f scripts/seed-categories.sql
```

### Option 3: Using Database Migration
```bash
# If using a migration tool, add this as a migration file
npm run db:push
```

## Verification
After running the script, verify by checking:
- https://fruitvend.com/api/categories should return 37 categories
- https://fruitvend.com/marketplace should show the category grid
- https://fruitvend.com/add-product category dropdown should work

## Categories Included
The script includes 37 categories covering:
- 12 Fruit categories (Citrus, Stone Fruits, Berries, etc.)
- 25 Vegetable categories (Leafy Greens, Root Vegetables, etc.)

Each category includes:
- Unique UUID
- Name and description
- Icon emoji
- Color hex code
- Creation timestamp