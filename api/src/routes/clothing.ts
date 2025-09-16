import express from 'express';
import { optionalAuth, AuthRequest } from '../middleware/auth';

const router = express.Router();

// Mock clothing data for development
const mockClothingItems = [
  {
    id: 'shirt-001',
    name: 'Classic Cotton T-Shirt',
    brand: 'FashionCo',
    category: 'shirt',
    sizes: [
      {
        size: 'S',
        measurements: { chest: 86, waist: 74, length: 66 },
        fit: 'regular'
      },
      {
        size: 'M', 
        measurements: { chest: 91, waist: 79, length: 69 },
        fit: 'regular'
      },
      {
        size: 'L',
        measurements: { chest: 96, waist: 84, length: 72 },
        fit: 'regular'
      },
      {
        size: 'XL',
        measurements: { chest: 101, waist: 89, length: 75 },
        fit: 'regular'
      }
    ],
    meshUrl: '/assets/meshes/tshirt.glb',
    textureUrl: '/assets/textures/cotton-white.jpg',
    material: {
      name: 'cotton',
      elasticity: 0.1,
      thickness: 0.5,
      weight: 150,
      properties: {
        stretch: false,
        waterproof: false,
        breathable: true
      }
    },
    price: 29.99,
    description: 'Comfortable cotton t-shirt perfect for everyday wear'
  },
  {
    id: 'jeans-001',
    name: 'Slim Fit Denim Jeans',
    brand: 'DenimPro',
    category: 'pants',
    sizes: [
      {
        size: '30',
        measurements: { waist: 76, hips: 94, length: 107 },
        fit: 'tight'
      },
      {
        size: '32',
        measurements: { waist: 81, hips: 99, length: 107 },
        fit: 'tight'
      },
      {
        size: '34',
        measurements: { waist: 86, hips: 104, length: 107 },
        fit: 'tight'
      },
      {
        size: '36',
        measurements: { waist: 91, hips: 109, length: 107 },
        fit: 'tight'
      }
    ],
    meshUrl: '/assets/meshes/jeans.glb',
    textureUrl: '/assets/textures/denim-blue.jpg',
    material: {
      name: 'denim',
      elasticity: 0.05,
      thickness: 1.2,
      weight: 400,
      properties: {
        stretch: false,
        waterproof: false,
        breathable: false
      }
    },
    price: 79.99,
    description: 'Classic slim-fit jeans with premium denim'
  },
  {
    id: 'dress-001',
    name: 'Summer Floral Dress',
    brand: 'SummerStyle',
    category: 'dress',
    sizes: [
      {
        size: 'XS',
        measurements: { chest: 81, waist: 66, hips: 91, length: 91 },
        fit: 'regular'
      },
      {
        size: 'S',
        measurements: { chest: 86, waist: 71, hips: 96, length: 94 },
        fit: 'regular'
      },
      {
        size: 'M',
        measurements: { chest: 91, waist: 76, hips: 101, length: 97 },
        fit: 'regular'
      },
      {
        size: 'L',
        measurements: { chest: 96, waist: 81, hips: 106, length: 100 },
        fit: 'regular'
      }
    ],
    meshUrl: '/assets/meshes/dress.glb',
    textureUrl: '/assets/textures/floral-pattern.jpg',
    material: {
      name: 'polyester',
      elasticity: 0.3,
      thickness: 0.3,
      weight: 180,
      properties: {
        stretch: true,
        waterproof: false,
        breathable: true
      }
    },
    price: 89.99,
    description: 'Light and breezy summer dress with floral pattern'
  }
];

router.get('/', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const category = req.query.category as string;
    const brand = req.query.brand as string;
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 10, 50);

    let filteredItems = mockClothingItems;

    if (category) {
      filteredItems = filteredItems.filter(item => item.category === category);
    }

    if (brand) {
      filteredItems = filteredItems.filter(item => 
        item.brand.toLowerCase().includes(brand.toLowerCase())
      );
    }

    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedItems = filteredItems.slice(startIndex, endIndex);

    res.json({
      success: true,
      data: {
        items: paginatedItems,
        pagination: {
          page,
          limit,
          total: filteredItems.length,
          pages: Math.ceil(filteredItems.length / limit)
        },
        filters: {
          categories: [...new Set(mockClothingItems.map(item => item.category))],
          brands: [...new Set(mockClothingItems.map(item => item.brand))]
        }
      }
    });
  } catch (error) {
    console.error('Error fetching clothing items:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch clothing items'
    });
  }
});

router.get('/:id', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const item = mockClothingItems.find(item => item.id === id);

    if (!item) {
      return res.status(404).json({
        success: false,
        error: 'Clothing item not found'
      });
    }

    res.json({
      success: true,
      data: item
    });
  } catch (error) {
    console.error('Error fetching clothing item:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch clothing item'
    });
  }
});

router.get('/category/:category', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const { category } = req.params;
    const items = mockClothingItems.filter(item => item.category === category);

    res.json({
      success: true,
      data: items
    });
  } catch (error) {
    console.error('Error fetching clothing by category:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch clothing by category'
    });
  }
});

export default router;