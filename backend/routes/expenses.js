const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

// @route   GET api/expenses
// @desc    Get all user expenses
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { category, search, startDate, endDate } = req.query;
    let query = 'SELECT * FROM expenses WHERE user_id = ?';
    const params = [req.user.id];

    if (category && category !== 'All') {
      query += ' AND category = ?';
      params.push(category);
    }

    if (search) {
      query += ' AND (title LIKE ? OR description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    if (startDate) {
      query += ' AND date >= ?';
      params.push(startDate);
    }

    if (endDate) {
      query += ' AND date <= ?';
      params.push(endDate);
    }

    query += ' ORDER BY date DESC, id DESC';

    const expenses = await db.allAsync(query, params);
    res.json(expenses);
  } catch (err) {
    console.error('Get expenses error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST api/expenses
// @desc    Create a new expense
// @access  Private
router.post('/', auth, async (req, res) => {
  const { title, amount, category, date, description } = req.body;

  if (!title || amount === undefined || !category || !date) {
    return res.status(400).json({ message: 'Please provide title, amount, category, and date' });
  }

  const parsedAmount = parseFloat(amount);
  if (isNaN(parsedAmount) || parsedAmount <= 0) {
    return res.status(400).json({ message: 'Amount must be a positive number' });
  }

  try {
    const result = await db.runAsync(
      'INSERT INTO expenses (user_id, title, amount, category, date, description) VALUES (?, ?, ?, ?, ?, ?)',
      [req.user.id, title, parsedAmount, category, date, description || '']
    );

    const newExpense = {
      id: result.lastID,
      user_id: req.user.id,
      title,
      amount: parsedAmount,
      category,
      date,
      description: description || ''
    };

    res.status(201).json(newExpense);
  } catch (err) {
    console.error('Create expense error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT api/expenses/:id
// @desc    Update an expense
// @access  Private
router.put('/:id', auth, async (req, res) => {
  const { title, amount, category, date, description } = req.body;
  const expenseId = req.params.id;

  if (!title || amount === undefined || !category || !date) {
    return res.status(400).json({ message: 'Please provide title, amount, category, and date' });
  }

  const parsedAmount = parseFloat(amount);
  if (isNaN(parsedAmount) || parsedAmount <= 0) {
    return res.status(400).json({ message: 'Amount must be a positive number' });
  }

  try {
    // Check if expense exists and belongs to user
    const expense = await db.getAsync('SELECT * FROM expenses WHERE id = ? AND user_id = ?', [expenseId, req.user.id]);
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found or unauthorized' });
    }

    await db.runAsync(
      'UPDATE expenses SET title = ?, amount = ?, category = ?, date = ?, description = ? WHERE id = ? AND user_id = ?',
      [title, parsedAmount, category, date, description || '', expenseId, req.user.id]
    );

    res.json({
      id: parseInt(expenseId),
      user_id: req.user.id,
      title,
      amount: parsedAmount,
      category,
      date,
      description: description || ''
    });
  } catch (err) {
    console.error('Update expense error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE api/expenses/:id
// @desc    Delete an expense
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  const expenseId = req.params.id;

  try {
    const expense = await db.getAsync('SELECT * FROM expenses WHERE id = ? AND user_id = ?', [expenseId, req.user.id]);
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found or unauthorized' });
    }

    await db.runAsync('DELETE FROM expenses WHERE id = ? AND user_id = ?', [expenseId, req.user.id]);
    res.json({ message: 'Expense removed successfully', id: parseInt(expenseId) });
  } catch (err) {
    console.error('Delete expense error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
