const express = require('express');
const Joi = require('joi');
const validate = require('../middleware/validate');
const upload = require('../middleware/upload');

const router = express.Router();

const ALLOWED_CATEGORIES = ['electronics', 'clothing', 'food', 'other'];

const createProductSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  price: Joi.number().greater(0).required(),
  category: Joi.string()
    .valid(...ALLOWED_CATEGORIES)
    .required(),
  stock: Joi.number().integer().min(0).default(0),
  description: Joi.string().max(500).allow('', null).optional(),
});

const patchProductSchema = Joi.object({
  name: Joi.string().min(2).max(100),
  price: Joi.number().greater(0),
  category: Joi.string().valid(...ALLOWED_CATEGORIES),
  stock: Joi.number().integer().min(0),
  description: Joi.string().max(500).allow('', null),
}).min(1);

let nextId = 3;
const products = [
  {
    id: 1,
    name: 'Беспроводные наушники',
    price: 5990,
    category: 'electronics',
    stock: 15,
    description: 'Накладные Bluetooth-наушники с шумоподавлением',
    imageUrl: null,
    createdAt: new Date().toISOString(),
  },
  {
    id: 2,
    name: 'Худи хлопковое',
    price: 3490,
    category: 'clothing',
    stock: 8,
    description: 'Теплое худи оверсайз, 100% хлопок',
    imageUrl: null,
    createdAt: new Date().toISOString(),
  },
];

function findProductById(idParam) {
  const id = Number(idParam);
  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }
  return products.find((p) => p.id === id) || null;
}

router.get('/', (req, res) => {
  const { category, minPrice, maxPrice } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.max(1, parseInt(req.query.limit, 10) || 10);

  let filtered = [...products];

  if (category) {
    filtered = filtered.filter((p) => p.category === String(category).toLowerCase());
  }

  if (minPrice !== undefined && minPrice !== '') {
    const min = Number(minPrice);
    if (!Number.isNaN(min)) {
      filtered = filtered.filter((p) => p.price >= min);
    }
  }

  if (maxPrice !== undefined && maxPrice !== '') {
    const max = Number(maxPrice);
    if (!Number.isNaN(max)) {
      filtered = filtered.filter((p) => p.price <= max);
    }
  }

  const total = filtered.length;
  const startIndex = (page - 1) * limit;
  const data = filtered.slice(startIndex, startIndex + limit);

  res.json({
    data,
    total,
    page,
    limit,
  });
});

router.get('/:id', (req, res) => {
  const product = findProductById(req.params.id);
  if (!product) {
    return res.status(404).json({ message: 'Товар не найден' });
  }
  res.json(product);
});

router.post('/', validate(createProductSchema), (req, res) => {
  const newProduct = {
    id: nextId++,
    name: req.body.name,
    price: req.body.price,
    category: req.body.category,
    stock: req.body.stock ?? 0,
    description: req.body.description ?? null,
    imageUrl: null,
    createdAt: new Date().toISOString(),
  };

  products.push(newProduct);
  res.status(201).json(newProduct);
});

router.put('/:id', validate(createProductSchema), (req, res) => {
  const index = products.findIndex((p) => p.id === Number(req.params.id));
  if (index === -1) {
    return res.status(404).json({ message: 'Товар не найден' });
  }

  const existing = products[index];
  const replacedProduct = {
    id: existing.id,
    name: req.body.name,
    price: req.body.price,
    category: req.body.category,
    stock: req.body.stock ?? 0,
    description: req.body.description ?? null,
    imageUrl: existing.imageUrl,
    createdAt: existing.createdAt,
  };

  products[index] = replacedProduct;
  res.json(replacedProduct);
});

router.patch('/:id', validate(patchProductSchema), (req, res) => {
  const product = findProductById(req.params.id);
  if (!product) {
    return res.status(404).json({ message: 'Товар не найден' });
  }

  Object.assign(product, req.body);
  res.json(product);
});

router.delete('/:id', (req, res) => {
  const index = products.findIndex((p) => p.id === Number(req.params.id));
  if (index === -1) {
    return res.status(404).json({ message: 'Товар не найден' });
  }

  const [deleted] = products.splice(index, 1);
  res.json({ message: 'Товар успешно удалён', product: deleted });
});

router.post(
  '/:id/image',
  (req, res, next) => {
    const product = findProductById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Товар не найден' });
    }
    req.product = product;
    next();
  },
  upload.single('image'),
  (req, res) => {
    if (!req.file) {
      return res.status(400).json({
        message: 'Файл изображения не передан. Используйте поле form-data с ключом "image".',
      });
    }

    req.product.imageUrl = `/uploads/products/${req.file.filename}`;
    res.json(req.product);
  }
);

module.exports = router;
