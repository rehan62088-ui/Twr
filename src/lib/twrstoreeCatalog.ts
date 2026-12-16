import type { Product } from './types';

export type CatalogSeedProduct = Omit<Product, 'id' | 'createdAt' | 'updatedAt'> & {
  id: string;
  demoPurchasePrice: number;
};

/**
 * Complete 39-product catalog synced from twrstore-2.myshopify.com.
 */
export const TWRSTOREE_CATALOG_PRODUCTS: CatalogSeedProduct[] = [
  {
    "id": "twr_sh_16117309964654",
    "title": "Men's Brown High-Waist Pleated Wide-Leg Trousers – Formal Straight Fit Pants",
    "slug": "men-s-brown-high-waist-pleated-wide-leg-trousers-formal-straight-fit-pants",
    "description": "Make a statement with these brown high-waist wide-leg trousers. The front pleats and the relaxed, flowing leg give a sharp, vintage-inspired silhouette that works just as well in the office as it does for evenings out.\n Highlights:\n • High-waisted fit with front pleats\n • Wide-leg cut with a clean, full-length drape\n • Rich brown shade that pairs easily with white, cream and neutral shirts\n • Suitable for office, formal events, parties and everyday smart wear\n Styling tip: Wear with a crisp white shirt and leather loafers for a classic, polished look.",
    "category": "Trousers",
    "gender": "men",
    "price": 2790,
    "compareAtPrice": 4700,
    "sku": "TWR-001-4654",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000037543.jpg",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000038253.png",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000038252.png",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000038251.png",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000038250.png"
    ],
    "sizes": [
      "26",
      "28",
      "30",
      "32",
      "34",
      "36"
    ],
    "colors": [
      "Brown"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": true,
    "isNewArrival": true,
    "isBestSeller": true,
    "isTrending": true,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 1535
  },
  {
    "id": "twr_sh_16117287485806",
    "title": "Men's Grey Flared Pants – Retro Bell-Bottom Formal Trousers",
    "slug": "men-s-grey-flared-pants-retro-bell-bottom-formal-trousers",
    "description": "Bring retro style back with these grey flared pants. The fitted waist and thighs flare out from the knee, giving a long, lean look with a stylish 70s-inspired finish.\n Highlights:\n • Slim fit through the waist and thigh\n • Flared bottom for a bold, standout silhouette\n • Versatile light grey shade that works with white, black and bold coloured shirts\n • Suitable for parties, photoshoots, events and fashion-forward everyday wear\n Styling tip: Pair with a white shirt, a contrast tie and dress shoes to show off the flare.",
    "category": "Trousers",
    "gender": "men",
    "price": 3699,
    "compareAtPrice": 4900,
    "sku": "TWR-002-5806",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000038256.png",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000038255.png",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000038254.png"
    ],
    "sizes": [
      "26",
      "28",
      "30",
      "32",
      "34",
      "36"
    ],
    "colors": [
      "Grey"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": true,
    "isNewArrival": true,
    "isBestSeller": true,
    "isTrending": false,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 2034
  },
  {
    "id": "twr_sh_16117261893998",
    "title": "Men's Grey Vintage Washed Wide Leg Jeans",
    "slug": "men-s-grey-vintage-washed-wide-leg-jeans",
    "description": "Stand out with these Grey Vintage Washed Wide Leg Jeans. Designed with a loose baggy fit and unique two-tone faded wash for a clean, modern streetwear aesthetic.\n DM now for discount.\n First order – Exclusive surprise gift.",
    "category": "Jeans",
    "gender": "men",
    "price": 3259,
    "compareAtPrice": 4600,
    "sku": "TWR-003-3998",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000037762.jpg"
    ],
    "sizes": [
      "26",
      "28",
      "30",
      "32",
      "34",
      "36"
    ],
    "colors": [
      "Grey"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": true,
    "isNewArrival": true,
    "isBestSeller": true,
    "isTrending": true,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 1792
  },
  {
    "id": "twr_sh_16117247050094",
    "title": "Men's Black Vintage Washed Baggy Jeans",
    "slug": "men-s-black-vintage-washed-baggy-jeans",
    "description": "Upgrade your streetwear style with these Black Vintage Washed Baggy Jeans. Featuring a relaxed wide-leg fit and unique faded detailing for a bold, effortless look.\n DM now for discount.\n First order – Exclusive surprise gift..",
    "category": "Jeans",
    "gender": "men",
    "price": 2989,
    "compareAtPrice": 4199,
    "sku": "TWR-004-0094",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000037763.jpg"
    ],
    "sizes": [
      "26",
      "28",
      "30",
      "32",
      "34",
      "36"
    ],
    "colors": [
      "Black"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": true,
    "isNewArrival": true,
    "isBestSeller": true,
    "isTrending": false,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 1644
  },
  {
    "id": "twr_sh_16112152281454",
    "title": "Mens Regular Fit White Collar T-Shirt",
    "slug": "mens-regular-fit-white-collar-t-shirt",
    "description": "Mens Regular Fit White Collar T-Shirt",
    "category": "T-Shirts",
    "gender": "men",
    "price": 899,
    "sku": "TWR-005-1454",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/6cbcb429-da1e-4e3e-9e7a-f547408d58c8.png",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/9fd218e5-b095-4e93-9c69-e1010cb28b29.png",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/e67267f4-db3f-4903-a268-ee92b1c10099.jpg",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/5ce43737-fb3f-49dd-931b-c3bba7c1f0e7.jpg",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/2a5c7d0e-1436-4762-af81-3f5d6e8dd454.jpg",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/6cbcb429-da1e-4e3e-9e7a-f547408d58c8_37cae802-32cd-49d4-9716-8c86f3beb2de.png",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/9fd218e5-b095-4e93-9c69-e1010cb28b29_068efb6e-4f95-4b8c-8c1c-b422b432cc50.png",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/e67267f4-db3f-4903-a268-ee92b1c10099_47d4c419-c04e-4754-9d32-90b4989dd260.jpg"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "colors": [
      "White"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": true,
    "isNewArrival": true,
    "isBestSeller": true,
    "isTrending": true,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 494
  },
  {
    "id": "twr_sh_16094192304494",
    "title": "Men's Checked Shirt & Wide-Leg Trousers | Korean Old Money Outfit",
    "slug": "men-s-checked-shirt-wide-leg-trousers-korean-old-money-outfit",
    "description": "A perfect blend of minimal style and classy vibes. This checked shirt paired with wide-leg trousers creates a clean, effortless look.\n DM @twrstoree for price and orders.\n DM now for exclusive discounts.\n First order comes with a surprise gift!",
    "category": "Co-Ords",
    "gender": "men",
    "price": 3890,
    "compareAtPrice": 4689,
    "sku": "TWR-006-4494",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000037631.jpg",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000037630.jpg",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000037629.jpg"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "colors": [
      "Classic Black"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": true,
    "isNewArrival": true,
    "isBestSeller": true,
    "isTrending": false,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 2140
  },
  {
    "id": "twr_sh_16080103571822",
    "title": "The North Face 1990 Lhotse Puffer Jacket – Brown/Black",
    "slug": "the-north-face-1990-lhotse-puffer-jacket-brown-black",
    "description": "The North Face 1990 Lhotse Puffer Jacket. Premium brown and black colourway with a bold signature logo, oversized padded silhouette and iconic winter streetwear aesthetic. A perfect addition to your winter wardrobe.",
    "category": "Jackets",
    "gender": "unisex",
    "price": 88099,
    "compareAtPrice": 100999,
    "sku": "TWR-007-1822",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000037078.jpg",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000037077.jpg",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000037076.jpg",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000037054.jpg"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "XXL"
    ],
    "colors": [
      "Black",
      "Brown"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": true,
    "isNewArrival": true,
    "isBestSeller": true,
    "isTrending": true,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 48454
  },
  {
    "id": "twr_sh_15948573180270",
    "title": "Men’s Cream Striped Collar Sweatshirt | Premium Casual Style",
    "slug": "men-s-cream-striped-collar-sweatshirt-premium-casual-style",
    "description": "Upgrade your everyday style with this premium cream sweatshirt featuring a blue striped collar and matching detailing. A perfect blend of timeless fashion and everyday comfort, designed to give your outfit a clean and classy look.\n Perfect for casual outings, everyday wear and effortless styling.\n DM @twrstoree to order.",
    "category": "Hoodies",
    "gender": "men",
    "price": 3299,
    "compareAtPrice": 7989,
    "sku": "TWR-008-0270",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000036878.jpg",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000036885.jpg"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "XXL"
    ],
    "colors": [
      "Cream"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": true,
    "isNewArrival": true,
    "isBestSeller": true,
    "isTrending": false,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 1814
  },
  {
    "id": "twr_sh_15927869112686",
    "title": "Black Chunky Chelsea Boots",
    "slug": "black-chunky-chelsea-boots",
    "description": "Upgrade your everyday style with these Black Chunky Chelsea Boots.\n Featuring a sleek glossy finish, chunky platform sole and stylish elastic side panels, these boots bring the perfect balance of bold fashion and effortless styling.\n • Premium-inspired glossy finish\n • Chunky lug sole design\n • Easy slip-on Chelsea style\n • Perfect for casual & streetwear outfits\n • Easy to pair with jeans,  and dresses\n Step up your style with TWRSTOREE.",
    "category": "Accessories",
    "gender": "unisex",
    "price": 869,
    "compareAtPrice": 2569,
    "sku": "TWR-009-2686",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000036871.jpg",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000036872.jpg",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000036859.jpg"
    ],
    "sizes": [
      "6",
      "7",
      "8",
      "9"
    ],
    "colors": [
      "Black"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": true,
    "isNewArrival": true,
    "isBestSeller": true,
    "isTrending": true,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 478
  },
  {
    "id": "twr_sh_15856774218094",
    "title": "Premium White Oversized Full Sleeve T-Shirt | Minimal Streetwear",
    "slug": "premium-white-oversized-full-sleeve-t-shirt-minimal-streetwear",
    "description": "Upgrade your everyday style with this premium white full-sleeve T-shirt. Featuring a clean minimalist design, classic round neckline and relaxed fit, it's perfect for effortless everyday styling.\n DM NOW to grab yours at an exclusive price. Get exclusive gifts on your first order!\n Shop now at TWRSTOREE.",
    "category": "T-Shirts",
    "gender": "unisex",
    "price": 499,
    "compareAtPrice": 1496,
    "sku": "TWR-010-8094",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000036421.jpg"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "XXL"
    ],
    "colors": [
      "White"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": true,
    "isBestSeller": true,
    "isTrending": false,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 274
  },
  {
    "id": "twr_sh_15856307503470",
    "title": "Black Leather Chelsea Boots | Premium Classic Footwear",
    "slug": "black-leather-chelsea-boots-premium-classic-footwear",
    "description": "A timeless classic that never goes out of style. These premium black Chelsea boots bring together a sleek silhouette, clean detailing and effortless sophistication.\n Perfect for smart casual outfits, formal looks and everyday styling.\n Minimal design. Premium look. Classy appeal.\n Follow @twrstoree for more premium fashion picks.\n DM now for exclusive discounts and exciting gifts on your first order.",
    "category": "Accessories",
    "gender": "unisex",
    "price": 649,
    "compareAtPrice": 2999,
    "sku": "TWR-011-3470",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000036417.jpg"
    ],
    "sizes": [
      "6",
      "7",
      "8",
      "9"
    ],
    "colors": [
      "Black"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": true,
    "isBestSeller": true,
    "isTrending": true,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 357
  },
  {
    "id": "twr_sh_15839677907310",
    "title": "Premium Henley Full Sleeve T-Shirt | Black & White",
    "slug": "premium-henley-full-sleeve-t-shirt-black-white",
    "description": "Upgrade your everyday wardrobe with our Premium Henley Full Sleeve T-Shirts.\n Available in classic Black & White. Minimal design, clean finish and effortless everyday styling.\n First order comes with exclusive FREE GIFTS.\n DM @twrstoree now to claim your special discount.",
    "category": "T-Shirts",
    "gender": "unisex",
    "price": 999,
    "compareAtPrice": 1999,
    "sku": "TWR-012-7310",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000036166.jpg",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000036168.jpg",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000036167.jpg"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "XXL"
    ],
    "colors": [
      "Black",
      "White"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": true,
    "isBestSeller": true,
    "isTrending": false,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 549
  },
  {
    "id": "twr_sh_15824020373870",
    "title": "Vintage Sage Green Baggy Jeans for Men",
    "slug": "vintage-sage-green-baggy-jeans-for-men",
    "description": "Vintage washed sage green denim with a relaxed baggy fit. Perfect for Korean streetwear, oversized outfits and everyday styling.",
    "category": "Jeans",
    "gender": "men",
    "price": 1899,
    "compareAtPrice": 6369,
    "sku": "TWR-013-3870",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000036109.jpg"
    ],
    "sizes": [
      "26",
      "28",
      "30",
      "32",
      "34",
      "36"
    ],
    "colors": [
      "Sage Green"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": true,
    "isBestSeller": true,
    "isTrending": true,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 1044
  },
  {
    "id": "twr_sh_15812655317358",
    "title": "Wine Maroon Shirt & Black Wide-Leg Pant Set.",
    "slug": "wine-maroon-shirt-black-wide-leg-pant-set",
    "description": "Bold wine maroon button-down shirt paired with sleek black wide-leg pants. A dark, premium combination made for parties, dinners and statement casual looks.",
    "category": "Co-Ords",
    "gender": "unisex",
    "price": 1636,
    "compareAtPrice": 3690,
    "sku": "TWR-014-7358",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000036031.jpg"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "colors": [
      "Wine Maroon",
      "Black"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": true,
    "isBestSeller": false,
    "isTrending": false,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 900
  },
  {
    "id": "twr_sh_15812513399150",
    "title": "Royal Navy Shirt & Cream Wide-Leg Pant Set.",
    "slug": "royal-navy-shirt-cream-wide-leg-pant-set",
    "description": "Rich navy blue button-down shirt with relaxed cream wide-leg pants. A classic contrast that looks sharp yet stays comfortable, with an easy elastic waist fit.",
    "category": "Co-Ords",
    "gender": "unisex",
    "price": 1636,
    "compareAtPrice": 3690,
    "sku": "TWR-015-9150",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000036030.jpg"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "colors": [
      "Royal Navy",
      "Cream"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": true,
    "isBestSeller": false,
    "isTrending": true,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 900
  },
  {
    "id": "twr_sh_15812326392174",
    "title": "Cream Shirt & Chocolate Brown Wide-Leg Pant Set",
    "slug": "cream-shirt-chocolate-brown-wide-leg-pant-set",
    "description": "Cream Shirt & Chocolate Brown Wide-Leg Pant Set\n Off-white button-down shirt styled with deep chocolate brown wide-leg pants. Warm, earthy tones with a smart-casual look that works from work to evening plans.",
    "category": "Co-Ords",
    "gender": "unisex",
    "price": 1636,
    "compareAtPrice": 3690,
    "sku": "TWR-016-2174",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000036029.jpg"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "colors": [
      "Chocolate Brown",
      "Cream"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": true,
    "isBestSeller": true,
    "isTrending": false,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 900
  },
  {
    "id": "twr_sh_15812155015534",
    "title": "Sky Blue Shirt & Cream Wide-Leg Pant Set",
    "slug": "sky-blue-shirt-cream-wide-leg-pant-set",
    "description": "Soft sky blue button-down shirt paired with relaxed cream wide-leg pants. A light, fresh combo with an elastic waist and drawstring for all-day comfort. Perfect for daily wear and casual outings.",
    "category": "Co-Ords",
    "gender": "unisex",
    "price": 1636,
    "compareAtPrice": 3699,
    "sku": "TWR-017-5534",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000036028.jpg"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "colors": [
      "Sky Blue",
      "Cream"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": true,
    "isBestSeller": false,
    "isTrending": true,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 900
  },
  {
    "id": "twr_sh_15800831410542",
    "title": "Black & Red F1 Racing Jacket for Men | Embroidered Biker Bomber Jacket",
    "slug": "black-red-f1-racing-jacket-for-men-embroidered-biker-bomber-jacket",
    "description": "Retro F1 racing style jacket in black with a bold red chest panel and embroidered patches on the chest and sleeves. Stand collar, full front zip and ribbed cuffs and hem for a snug, sporty fit. A statement piece for street style, bike rides, college and winter outings.",
    "category": "Jackets",
    "gender": "men",
    "price": 1456,
    "compareAtPrice": 3658,
    "sku": "TWR-018-0542",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000035963.jpg"
    ],
    "sizes": [
      "L",
      "S",
      "M",
      "XL"
    ],
    "colors": [
      "Black",
      "Red"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": true,
    "isBestSeller": false,
    "isTrending": false,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 801
  },
  {
    "id": "twr_sh_15799896113518",
    "title": "Mint Green Full Sleeve Casual Shirt for Men | Button-Down Collar",
    "slug": "mint-green-full-sleeve-casual-shirt-for-men-button-down-collar",
    "description": "Cool mint green full sleeve shirt with a button-down collar and a fresh summer feel. Stands out nicely with white pants for a light, modern look.",
    "category": "Shirts",
    "gender": "men",
    "price": 1468,
    "compareAtPrice": 2689,
    "sku": "TWR-019-3518",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000035942.jpg"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "colors": [
      "Mint Green"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": false,
    "isBestSeller": true,
    "isTrending": true,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 807
  },
  {
    "id": "twr_sh_15799893295470",
    "title": "Light Blue Full Sleeve Casual Shirt for Men | Button-Down Collar",
    "slug": "light-blue-full-sleeve-casual-shirt-for-men-button-down-collar",
    "description": "Light blue full sleeve shirt with a button-down collar and a smooth, polished finish. Great for work days, meetups and casual dinners with white trousers.",
    "category": "Shirts",
    "gender": "men",
    "price": 1468,
    "compareAtPrice": 2668,
    "sku": "TWR-020-5470",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000035943.jpg"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "colors": [
      "Light Blue"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": false,
    "isBestSeller": false,
    "isTrending": false,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 807
  },
  {
    "id": "twr_sh_15799892640110",
    "title": "Classic Grey Full Sleeve Casual Shirt for Men | Button-Down Collar",
    "slug": "classic-grey-full-sleeve-casual-shirt-for-men-button-down-collar",
    "description": "Classic grey full sleeve shirt with a button-down collar, a versatile everyday pick. Goes with almost any bottom, from white pants to denim.",
    "category": "Shirts",
    "gender": "men",
    "price": 1468,
    "compareAtPrice": 2648,
    "sku": "TWR-021-0110",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000035944.jpg"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "colors": [
      "Grey"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": false,
    "isBestSeller": false,
    "isTrending": true,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 807
  },
  {
    "id": "twr_sh_15799867375982",
    "title": "Soft Pink Full Sleeve Casual Shirt for Men | Button-Down Collar",
    "slug": "soft-pink-full-sleeve-casual-shirt-for-men-button-down-collar",
    "description": "Soft pink full sleeve shirt with a neat button-down collar and a smart casual look. Pairs well with white or light-colored pants for a clean, stylish outfit.",
    "category": "Shirts",
    "gender": "men",
    "price": 1458,
    "compareAtPrice": 2598,
    "sku": "TWR-022-5982",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000035945.jpg"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "colors": [
      "Soft Pink"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": false,
    "isBestSeller": true,
    "isTrending": false,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 802
  },
  {
    "id": "twr_sh_15799860658542",
    "title": "Sky Blue Full Sleeve Casual Shirt for Men | Button-Down Collar",
    "slug": "sky-blue-full-sleeve-casual-shirt-for-men-button-down-collar",
    "description": "Fresh sky blue full sleeve shirt with a button-down collar and a clean, relaxed fit. Easy to style with white pants or jeans for office, college or weekend outings.",
    "category": "Shirts",
    "gender": "men",
    "price": 1489,
    "compareAtPrice": 2890,
    "sku": "TWR-023-8542",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000035946.jpg"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "colors": [
      "Sky Blue"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": false,
    "isBestSeller": false,
    "isTrending": true,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 819
  },
  {
    "id": "twr_sh_15786555015534",
    "title": "Men's Beige Pleated Wide-Leg Dress Trousers | Old Money Aesthetic Baggy Pants",
    "slug": "men-s-beige-pleated-wide-leg-dress-trousers-old-money-aesthetic-baggy-pants",
    "description": "Step into timeless, understated luxury with these Beige Pleated Wide-Leg Trousers. Tailored with crisp double front pleats and a fluid full-length drape, these trousers deliver a refined old-money aesthetic while keeping your movement completely unrestricted.\n Key Features:\n- Fit: Loose, full-length wide-leg drape\n- Design: Double front pleats for tailored structure and extra comfort\n- Waist: Clean waistband with belt loops and concealed front fastening\n- Styling: Ideal with crisp white button-downs, polo knits, or chunky loafers\n- Care: Gentle cold wash or dry clean recommended for best fabric longevity",
    "category": "Trousers",
    "gender": "men",
    "price": 798,
    "compareAtPrice": 2195,
    "sku": "TWR-024-5534",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000035375.jpg"
    ],
    "sizes": [
      "26",
      "28",
      "30",
      "32"
    ],
    "colors": [
      "Beige"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": false,
    "isBestSeller": false,
    "isTrending": false,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 439
  },
  {
    "id": "twr_sh_15786550198638",
    "title": "Men's Tailored Black Pleated Wide-Leg Trousers | Korean Style Relaxed Fit Pants",
    "slug": "men-s-tailored-black-pleated-wide-leg-trousers-korean-style-relaxed-fit-pants",
    "description": "Achieve an effortless, modern silhouette with these Black Pleated Wide-Leg Trousers. Featuring sharp front pleats and a clean straight-to-wide drape, these pants bridge the gap between formal tailoring and contemporary Korean streetwear.\n Key Features:\n - Fit: Relaxed wide-leg silhouette with structured front pleats\n - Waist: Classic belt-loop waistband with button and zip closure\n - Pockets: Two deep side slant pockets\n - Versatility: Pairs seamlessly with knit sweaters, oversized shirts, or clean sneakers\n Care: Machine wash cold on gentle cycle; hang dry to maintain\n crease",
    "category": "Trousers",
    "gender": "men",
    "price": 689,
    "compareAtPrice": 2586,
    "sku": "TWR-025-8638",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000035376.jpg"
    ],
    "sizes": [
      "26",
      "28",
      "30",
      "32"
    ],
    "colors": [
      "Black"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": false,
    "isBestSeller": true,
    "isTrending": true,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 379
  },
  {
    "id": "twr_sh_15786487284078",
    "title": "Men's Solid Black Quarter-Zip Mock Neck Sweatshirt | Minimalist Winter Pullover",
    "slug": "men-s-solid-black-quarter-zip-mock-neck-sweatshirt-minimalist-winter-pullover",
    "description": "Elevate your everyday layering with this sleek Black Quarter-Zip Sweatshirt. Designed with a structured stand-up mock collar and a smooth metallic half-zip closure, this pullover offers a sharp, minimalist silhouette that pairs effortlessly with tailored trousers or relaxed denim.\n Key Features:\n - Fit: Relaxed, structured streetwear fit\n - Neckline: High stand-up mock collar with durable silver-tone quarter-zip\n - Style: Clean solid black exterior ideal for smart-casual or winter layering\n - Comfort: Soft, heavyweight fleece-feel fabric for all-day warmth\n Care: Gentle machine wash cold; do not iron directly on\n zipper",
    "category": "Hoodies",
    "gender": "men",
    "price": 749,
    "compareAtPrice": 1295,
    "sku": "TWR-026-4078",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000035374.jpg"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "colors": [
      "Black"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": false,
    "isBestSeller": false,
    "isTrending": false,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 412
  },
  {
    "id": "twr_sh_15779647750510",
    "title": "Vintage Brown Check Shirt + Faded Black Wide-Leg Jeans Combo\nVintage Brown Check Shirt + Faded Black Wide-Leg Jeans Combo",
    "slug": "vintage-brown-check-shirt-faded-black-wide-leg-jeans-combo-vintage-brown-check-shirt-faded-black-wide-leg-jeans-combo",
    "description": "Clean, minimal, and built for everyday comfort. Pairs an oversized brown plaid button-down with washed charcoal baggy denim for an instant, put-together streetwear look. Just add your favorite sneakers and go.",
    "category": "Co-Ords",
    "gender": "unisex",
    "price": 1299,
    "compareAtPrice": 2999,
    "sku": "TWR-027-0510",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000035189.jpg"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "26",
      "28",
      "30",
      "32"
    ],
    "colors": [
      "Faded Black",
      "Brown"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": false,
    "isBestSeller": false,
    "isTrending": true,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 714
  },
  {
    "id": "twr_sh_15779459989870",
    "title": "Black Balaclava Zip Hoodie",
    "slug": "black-balaclava-zip-hoodie",
    "description": "Heavyweight black hoodie with a built-in balaclava hood and an asymmetric zip that covers the face. Boxy oversized fit, front pocket and ribbed cuffs. Dark streetwear look. Original, brand-new product.",
    "category": "Hoodies",
    "gender": "unisex",
    "price": 899,
    "compareAtPrice": 2699,
    "sku": "TWR-028-9870",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000035373.jpg",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000035372.jpg"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL"
    ],
    "colors": [
      "Black"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": false,
    "isBestSeller": true,
    "isTrending": false,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 494
  },
  {
    "id": "twr_sh_15779456287086",
    "title": "Maroon Shirt & Faded Black Baggy Jeans Set",
    "slug": "maroon-shirt-faded-black-baggy-jeans-set",
    "description": "Solid maroon full-sleeve shirt with a relaxed fit, paired with wide-leg faded black baggy jeans. Roll up the sleeves for a clean streetwear look. Original, brand-new products.",
    "category": "Co-Ords",
    "gender": "unisex",
    "price": 1299,
    "compareAtPrice": 2499,
    "sku": "TWR-029-7086",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000035184.jpg"
    ],
    "sizes": [
      "26",
      "28",
      "30",
      "32",
      "S",
      "M",
      "L",
      "XL"
    ],
    "colors": [
      "Maroon",
      "Faded Black"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": false,
    "isBestSeller": false,
    "isTrending": true,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 714
  },
  {
    "id": "twr_sh_15779454681454",
    "title": "Blue Straight & Faded Black Baggy Jeans combo of 3",
    "slug": "blue-straight-faded-black-baggy-jeans-combo-of-3",
    "description": "Two denim fits in one drop. Classic mid-wash blue straight jeans for everyday wear, and wide-leg faded black baggy jeans for an oversized streetwear look. Soft washed finish, comfortable fit. Original, brand-new products.",
    "category": "Jeans",
    "gender": "unisex",
    "price": 1599,
    "compareAtPrice": 3699,
    "sku": "TWR-030-1454",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000037546.jpg",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000037547.jpg",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000037548.jpg",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000037549.jpg"
    ],
    "sizes": [
      "26",
      "28",
      "30",
      "32"
    ],
    "colors": [
      "Faded Black",
      "Blue"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": false,
    "isBestSeller": false,
    "isTrending": false,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 879
  },
  {
    "id": "twr_sh_15779290874222",
    "title": "Black Faux Leather Zip Jacket",
    "slug": "black-faux-leather-zip-jacket",
    "description": "Sleek black faux leather jacket, collared neck, silver zip aur snap-button cuffs. Clean minimal cut, boxy fit. Tees, hoodies ya shirts ke upar layer karne ke liye ideal.",
    "category": "Jackets",
    "gender": "unisex",
    "price": 1099,
    "compareAtPrice": 4968,
    "sku": "TWR-031-4222",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000035172.jpg"
    ],
    "sizes": [
      "M",
      "L",
      "XL",
      "2XL"
    ],
    "colors": [
      "Black"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": false,
    "isBestSeller": true,
    "isTrending": true,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 604
  },
  {
    "id": "twr_sh_15779290448238",
    "title": "Monochrome Street Low-Top Sneakers",
    "slug": "monochrome-street-low-top-sneakers",
    "description": "Black aur white color-block design, suede-finish panels aur textured sole ke saath. Back pull-tab se pehenna easy. Streetwear aur casual fits ke liye bold statement pair.",
    "category": "Accessories",
    "gender": "unisex",
    "price": 739,
    "compareAtPrice": 2390,
    "sku": "TWR-032-8238",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000035171.jpg"
    ],
    "sizes": [
      "6",
      "7",
      "8",
      "9"
    ],
    "colors": [
      "Classic Black"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": false,
    "isBestSeller": false,
    "isTrending": false,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 406
  },
  {
    "id": "twr_sh_15779289661806",
    "title": "Classic White Platform Sneakers",
    "slug": "classic-white-platform-sneakers",
    "description": "Clean all-white low-top sneakers, chunky platform sole aur soft stitched panels ke saath. Minimal, comfortable aur har outfit ke saath match hone wale. Daily wear ke liye perfect.",
    "category": "Accessories",
    "gender": "unisex",
    "price": 799,
    "compareAtPrice": 1869,
    "sku": "TWR-033-1806",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000035170.jpg"
    ],
    "sizes": [
      "6",
      "7",
      "8",
      "9"
    ],
    "colors": [
      "White"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": false,
    "isBestSeller": false,
    "isTrending": true,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 439
  },
  {
    "id": "twr_sh_15779288023406",
    "title": "Vintage Wash Baggy Jeans",
    "slug": "vintage-wash-baggy-jeans",
    "description": "Faded blue-green vintage wash, whiskering effects aur super-loose baggy fit. Heavy denim, contrast stitching. Retro street style ke liye ek dum perfect.",
    "category": "Jeans",
    "gender": "unisex",
    "price": 899,
    "compareAtPrice": 2550,
    "sku": "TWR-034-3406",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000035173.jpg"
    ],
    "sizes": [
      "26",
      "28",
      "30",
      "32",
      "34",
      "36"
    ],
    "colors": [
      "Classic Black"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": false,
    "isBestSeller": true,
    "isTrending": false,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 494
  },
  {
    "id": "twr_sh_15779287400814",
    "title": "Light Wash Wide-Leg Jeans",
    "slug": "light-wash-wide-leg-jeans",
    "description": "Ice-blue washed denim, high waist aur relaxed wide-leg fit. Soft cotton fabric, classic 5-pocket design. Crop top, oversized tee ya white sneakers ke saath easy summer look banata hai.",
    "category": "Jeans",
    "gender": "unisex",
    "price": 899,
    "compareAtPrice": 1899,
    "sku": "TWR-035-0814",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000035174.jpg"
    ],
    "sizes": [
      "26",
      "28",
      "30",
      "32",
      "36",
      "34"
    ],
    "colors": [
      "Classic Black"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": false,
    "isBestSeller": false,
    "isTrending": true,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 494
  },
  {
    "id": "twr_sh_15602203099502",
    "title": "Urban Black Wide Leg Jeans",
    "slug": "urban-black-wide-leg-jeans",
    "description": "Upgrade your everyday look with these stylish black wide-leg jeans. Featuring a relaxed fit, classic denim design and premium streetwear-inspired style. Perfect for casual outings and everyday fashion.",
    "category": "Jeans",
    "gender": "unisex",
    "price": 898,
    "compareAtPrice": 1499,
    "sku": "TWR-036-9502",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000035153.webp"
    ],
    "sizes": [
      "26",
      "28",
      "30",
      "32"
    ],
    "colors": [
      "Black"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": false,
    "isBestSeller": false,
    "isTrending": false,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 494
  },
  {
    "id": "twr_sh_15601513202030",
    "title": "Essential Black Baggy Sweatpants",
    "slug": "essential-black-baggy-sweatpants",
    "description": "Stay comfortable and stylish with these black baggy sweatpants. Designed with a relaxed fit, elastic waistband and adjustable drawstring. Perfect for everyday wear, casual outfits and streetwear looks.",
    "category": "Trousers",
    "gender": "unisex",
    "price": 599,
    "compareAtPrice": 1899,
    "sku": "TWR-037-2030",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000035152.webp"
    ],
    "sizes": [
      "26",
      "28",
      "30",
      "32"
    ],
    "colors": [
      "Black"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": false,
    "isBestSeller": true,
    "isTrending": true,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 329
  },
  {
    "id": "twr_sh_15593089859950",
    "title": "Old Money Textured White Resort Shirt – Full Sleeve Cuban Collar",
    "slug": "old-money-textured-white-resort-shirt-full-sleeve-cuban-collar",
    "description": "Elevate your everyday wardrobe with this timeless Old Money Aesthetic White Textured Shirt. Designed with a subtle vertical knit pattern and a sharp Cuban collar, this shirt gives an effortless, clean, and classy look for dates, vacations, or casual outings.\n • Fabric: Lightweight, breathable textured knit fabric (soft on skin & wrinkle-resistant)\n • Fit: Relaxed / Regular comfortable fit\n • Collar: Stylish open Cuban / Resort collar\n • Sleeves: Full sleeves with buttoned cuffs\n • Style Tip: Pair it with beige trousers, linen pants, or baggy denim for a clean luxury\n  look.",
    "category": "Shirts",
    "gender": "unisex",
    "price": 649,
    "compareAtPrice": 1009,
    "sku": "TWR-038-9950",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000037552.jpg"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "colors": [
      "White"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": false,
    "isBestSeller": false,
    "isTrending": false,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 357
  },
  {
    "id": "twr_sh_15572710359406",
    "title": "Heavyweight Boxy Drop-Shoulder Zip-Up Hoodie",
    "slug": "heavyweight-boxy-drop-shoulder-zip-up-hoodie",
    "description": "Upgrade your winter and streetwear rotation with our Heavyweight Boxy Zip-Up Hoodie. Crafted for a structured, slightly cropped boxy silhouette, this hoodie features drop shoulders and a smooth metallic full-zip closure for an ultra-clean minimalist look.\n • Fabric: Premium thick cotton-fleece blend (warm, cozy & holds its shape)\n • Fit: Boxy, drop-shoulder streetwear fit\n • Details: Heavy-duty silver metal zipper, double-layered structured hood, ribbed cuffs & hem, and front kangaroo pockets\n • Available Colors: Off-White / Cream & Espresso Brown\n • Style Tip: Layer it over a basic white tee with baggy jeans or cargo pants for an effortless streetwea\n r fit.",
    "category": "Hoodies",
    "gender": "unisex",
    "price": 1398,
    "compareAtPrice": 1599,
    "sku": "TWR-039-9406",
    "images": [
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000037553.jpg",
      "https://cdn.shopify.com/s/files/1/1039/7512/5358/files/1000037555.jpg"
    ],
    "sizes": [
      "M",
      "S",
      "L",
      "XL"
    ],
    "colors": [
      "Classic Black"
    ],
    "stock": 25,
    "codAvailable": true,
    "featured": false,
    "isNewArrival": false,
    "isBestSeller": false,
    "isTrending": true,
    "status": "active",
    "fulfilmentMode": "own_inventory",
    "isDemo": false,
    "demoPurchasePrice": 769
  }
];
