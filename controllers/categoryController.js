const Category = require('../models/Category');
const User = require('../models/User');

exports.getCategories = async (req, res) => {
  try {
    const { familyId } = req.query;
    const categories = await Category.find({ familyId });
    res.json(categories);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.addCategory = async (req, res) => {
  try {
    const { name, familyId, userId } = req.body;
    const existing = await Category.findOne({ name, familyId });
    if (existing) return res.status(400).json({ error: 'Category already exists' });
    const category = new Category({ name, familyId, createdBy: userId });
    await category.save();
    res.status(201).json(category);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.editCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    const category = await Category.findByIdAndUpdate(id, { name }, { new: true });
    res.json(category);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    await Category.findByIdAndDelete(id);
    res.json({ message: 'Category deleted' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};
