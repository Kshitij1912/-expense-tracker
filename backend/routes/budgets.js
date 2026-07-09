const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

// --- BUDGETS ENDPOINTS ---

// @route   GET api/budgets
// @desc    Get all user budgets
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const budgets = await db.allAsync('SELECT * FROM budgets WHERE user_id = ?', [req.user.id]);
    res.json(budgets);
  } catch (err) {
    console.error('Get budgets error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST api/budgets
// @desc    Create or update a budget limit for a category
// @access  Private
router.post('/', auth, async (req, res) => {
  const { category, amount } = req.body;

  if (!category || amount === undefined) {
    return res.status(400).json({ message: 'Please provide category and amount' });
  }

  const parsedAmount = parseFloat(amount);
  if (isNaN(parsedAmount) || parsedAmount < 0) {
    return res.status(400).json({ message: 'Amount must be a non-negative number' });
  }

  try {
    // SQLite upsert syntax using INSERT OR REPLACE or custom logic
    await db.runAsync(
      `INSERT INTO budgets (user_id, category, amount) 
       VALUES (?, ?, ?)
       ON CONFLICT(user_id, category) 
       DO UPDATE SET amount = excluded.amount`,
      [req.user.id, category, parsedAmount]
    );

    const budget = await db.getAsync('SELECT * FROM budgets WHERE user_id = ? AND category = ?', [req.user.id, category]);
    res.status(200).json(budget);
  } catch (err) {
    console.error('Save budget error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE api/budgets/:id
// @desc    Delete a budget entry
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  const budgetId = req.params.id;

  try {
    const budget = await db.getAsync('SELECT * FROM budgets WHERE id = ? AND user_id = ?', [budgetId, req.user.id]);
    if (!budget) {
      return res.status(404).json({ message: 'Budget not found or unauthorized' });
    }

    await db.runAsync('DELETE FROM budgets WHERE id = ? AND user_id = ?', [budgetId, req.user.id]);
    res.json({ message: 'Budget removed successfully', id: parseInt(budgetId, 10) });
  } catch (err) {
    console.error('Delete budget error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// --- SAVINGS GOALS ENDPOINTS ---

// @route   GET api/budgets/goals
// @desc    Get all savings goals
// @access  Private
router.get('/goals', auth, async (req, res) => {
  try {
    const goals = await db.allAsync('SELECT * FROM savings_goals WHERE user_id = ?', [req.user.id]);
    res.json(goals);
  } catch (err) {
    console.error('Get goals error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST api/budgets/goals
// @desc    Create a new savings goal
// @access  Private
router.post('/goals', auth, async (req, res) => {
  const { title, target_amount, current_amount, target_date } = req.body;

  if (!title || target_amount === undefined) {
    return res.status(400).json({ message: 'Please provide title and target amount' });
  }

  const target = parseFloat(target_amount);
  const current = parseFloat(current_amount || 0);

  if (isNaN(target) || target <= 0) {
    return res.status(400).json({ message: 'Target amount must be a positive number' });
  }

  try {
    const result = await db.runAsync(
      'INSERT INTO savings_goals (user_id, title, target_amount, current_amount, target_date) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, title, target, current, target_date || '']
    );

    const newGoal = {
      id: result.lastID,
      user_id: req.user.id,
      title,
      target_amount: target,
      current_amount: current,
      target_date: target_date || ''
    };

    res.status(201).json(newGoal);
  } catch (err) {
    console.error('Create goal error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT api/budgets/goals/:id
// @desc    Update a savings goal (e.g. modify saved amount)
// @access  Private
router.put('/goals/:id', auth, async (req, res) => {
  const { title, target_amount, current_amount, target_date } = req.body;
  const goalId = req.params.id;

  if (!title || target_amount === undefined) {
    return res.status(400).json({ message: 'Please provide title and target amount' });
  }

  const target = parseFloat(target_amount);
  const current = parseFloat(current_amount !== undefined ? current_amount : 0);

  try {
    const goal = await db.getAsync('SELECT * FROM savings_goals WHERE id = ? AND user_id = ?', [goalId, req.user.id]);
    if (!goal) {
      return res.status(404).json({ message: 'Savings goal not found or unauthorized' });
    }

    await db.runAsync(
      'UPDATE savings_goals SET title = ?, target_amount = ?, current_amount = ?, target_date = ? WHERE id = ? AND user_id = ?',
      [title, target, current, target_date || '', goalId, req.user.id]
    );

    res.json({
      id: parseInt(goalId),
      user_id: req.user.id,
      title,
      target_amount: target,
      current_amount: current,
      target_date: target_date || ''
    });
  } catch (err) {
    console.error('Update goal error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE api/budgets/goals/:id
// @desc    Delete a savings goal
// @access  Private
router.delete('/goals/:id', auth, async (req, res) => {
  const goalId = req.params.id;

  try {
    const goal = await db.getAsync('SELECT * FROM savings_goals WHERE id = ? AND user_id = ?', [goalId, req.user.id]);
    if (!goal) {
      return res.status(404).json({ message: 'Savings goal not found or unauthorized' });
    }

    await db.runAsync('DELETE FROM savings_goals WHERE id = ? AND user_id = ?', [goalId, req.user.id]);
    res.json({ message: 'Savings goal removed successfully', id: parseInt(goalId) });
  } catch (err) {
    console.error('Delete goal error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
