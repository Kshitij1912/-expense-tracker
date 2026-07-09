import { useEffect, useMemo, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Signup from './pages/Signup';

const categories = ['Food', 'Travel', 'Shopping', 'Bills', 'Health', 'Entertainment', 'Education', 'Other'];

const formatMoney = (value) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(Number(value || 0));

const today = () => new Date().toISOString().slice(0, 10);

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div className="auth-page-container">Loading...</div>;
  }

  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

const useApi = () => {
  const { API_URL, token } = useAuth();

  const request = async (path, options = {}) => {
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(options.headers || {})
      }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || 'Request failed');
    }

    return data;
  };

  return { request };
};

const PageShell = ({ title, subtitle, actions, children }) => (
  <div className="page-container">
    <div className="page-header page-header-row">
      <div>
        <h1 className="page-title">{title}</h1>
        <p className="page-subtitle">{subtitle}</p>
      </div>
      {actions}
    </div>
    {children}
  </div>
);

const StatCard = ({ label, value, detail, tone = 'primary' }) => (
  <div className={`metric-card metric-${tone}`}>
    <span className="metric-label">{label}</span>
    <strong>{value}</strong>
    <span className="metric-detail">{detail}</span>
  </div>
);

const EmptyState = ({ title, text }) => (
  <div className="empty-state">
    <strong>{title}</strong>
    <span>{text}</span>
  </div>
);

const ExpenseForm = ({ onSave, editingExpense, onCancel }) => {
  const defaultForm = {
    title: '',
    amount: '',
    category: 'Food',
    date: today(),
    description: ''
  };

  const [form, setForm] = useState(defaultForm);

  useEffect(() => {
    if (editingExpense) {
      setForm({
        title: editingExpense.title || '',
        amount: String(editingExpense.amount || ''),
        category: editingExpense.category || 'Food',
        date: editingExpense.date || today(),
        description: editingExpense.description || ''
      });
    } else {
      setForm(defaultForm);
    }
  }, [editingExpense]);

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const submit = async (event) => {
    event.preventDefault();
    await onSave({ ...form, id: editingExpense?.id });
    if (!editingExpense) {
      setForm(defaultForm);
    }
  };

  return (
    <form className="glass-panel form-panel" onSubmit={submit}>
      <div className="card-header">
        <div>
          <h2>{editingExpense ? 'Edit Expense' : 'Add Expense'}</h2>
          <p>{editingExpense ? 'Adjust transaction details and save your changes.' : 'Capture a transaction in seconds.'}</p>
        </div>
      </div>

      <div className="form-grid">
        <div className="form-group">
          <label>Title</label>
          <input value={form.title} onChange={(e) => update('title', e.target.value)} placeholder="Coffee, rent, flight..." required />
        </div>
        <div className="form-group">
          <label>Amount</label>
          <input type="number" min="0.01" step="0.01" value={form.amount} onChange={(e) => update('amount', e.target.value)} placeholder="0.00" required />
        </div>
        <div className="form-group">
          <label>Category</label>
          <select value={form.category} onChange={(e) => update('category', e.target.value)}>
            {categories.map((category) => <option key={category}>{category}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label>Date</label>
          <input type="date" value={form.date} onChange={(e) => update('date', e.target.value)} required />
        </div>
      </div>

      <div className="form-group">
        <label>Description</label>
        <textarea rows="3" value={form.description} onChange={(e) => update('description', e.target.value)} placeholder="Optional note" />
      </div>

      <div className="form-actions">
        <button className="btn btn-primary" type="submit">{editingExpense ? 'Update Expense' : 'Save Expense'}</button>
        {editingExpense && (
          <button type="button" className="btn btn-secondary" style={{ marginLeft: 12 }} onClick={() => { onCancel(); setForm(defaultForm); }}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
};

const ExpensesTable = ({ expenses, onDelete, onEdit }) => (
  <div className="glass-panel table-panel">
    <div className="card-header">
      <div>
        <h2>Transactions</h2>
        <p>{expenses.length} expense records</p>
      </div>
    </div>

    {expenses.length === 0 ? (
      <EmptyState title="No expenses yet" text="Add your first transaction to unlock charts and summaries." />
    ) : (
      <div className="custom-table-container">
        <table className="custom-table">
          <thead>
            <tr>
              <th>Expense</th>
              <th>Category</th>
              <th>Date</th>
              <th>Amount</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {expenses.map((expense) => (
              <tr key={expense.id}>
                <td>
                  <strong>{expense.title}</strong>
                  <span className="table-note">{expense.description || 'No note'}</span>
                </td>
                <td><span className="pill">{expense.category}</span></td>
                <td>{expense.date}</td>
                <td className="amount-cell">{formatMoney(expense.amount)}</td>
                <td>
                  <button className="icon-btn tertiary" onClick={() => onEdit(expense)} title="Edit expense">Edit</button>
                  <button className="icon-btn danger" onClick={() => onDelete(expense.id)} title="Delete expense">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </div>
);

const Dashboard = ({ expenses, budgets, goals }) => {
  const totalSpent = expenses.reduce((sum, expense) => sum + Number(expense.amount), 0);
  const totalBudget = budgets.reduce((sum, budget) => sum + Number(budget.amount), 0);
  const remaining = totalBudget - totalSpent;
  const latest = expenses.slice(0, 5);
  const topCategory = Object.entries(
    expenses.reduce((acc, expense) => {
      acc[expense.category] = (acc[expense.category] || 0) + Number(expense.amount);
      return acc;
    }, {})
  ).sort((a, b) => b[1] - a[1])[0];
  const categoryTotals = categories
    .map((category) => ({
      category,
      amount: expenses.filter((expense) => expense.category === category).reduce((sum, expense) => sum + Number(expense.amount), 0)
    }))
    .filter((item) => item.amount > 0);
  const overBudget = budgets
    .map((budget) => {
      const spent = expenses.filter((expense) => expense.category === budget.category).reduce((sum, expense) => sum + Number(expense.amount), 0);
      return { ...budget, spent };
    })
    .filter((item) => item.spent > Number(item.amount));

  return (
    <PageShell title="Dashboard" subtitle="A polished command center for your money.">
      <div className="hero-panel">
        <div>
          <span className="eyebrow">Financial snapshot</span>
          <h2>{remaining >= 0 ? 'You are inside your plan.' : 'Spending is above plan.'}</h2>
          <p>Track expenses, compare budgets, and keep goals visible without jumping between spreadsheets.</p>
        </div>
        <div className="hero-number">
          <span>Balance vs budget</span>
          <strong>{formatMoney(remaining)}</strong>
        </div>
      </div>

      <div className="grid-4">
        <StatCard label="Total Spent" value={formatMoney(totalSpent)} detail={`${expenses.length} transactions`} />
        <StatCard label="Budget Limit" value={formatMoney(totalBudget)} detail={`${budgets.length} categories`} tone="success" />
        <StatCard label="Top Category" value={topCategory?.[0] || 'None'} detail={topCategory ? formatMoney(topCategory[1]) : 'No spend yet'} tone="warning" />
        <StatCard label="Savings Goals" value={goals.length} detail="Active targets" tone="danger" />
      </div>

      {overBudget.length > 0 && (
        <div className="alert-card danger">
          <strong>Budget alert:</strong> You are over budget in {overBudget.map((item) => item.category).join(', ')}.
        </div>
      )}

      <div className="dashboard-grid">
        <ExpensesTable expenses={latest} onDelete={() => {}} onEdit={() => {}} />
        <div className="glass-panel table-panel">
          <div className="card-header">
            <div>
              <h2>Budget Health</h2>
              <p>Category progress</p>
            </div>
          </div>
          {budgets.length === 0 ? (
            <EmptyState title="No budgets" text="Create budgets to see progress bars here." />
          ) : budgets.map((budget) => {
            const spent = expenses.filter((expense) => expense.category === budget.category).reduce((sum, expense) => sum + Number(expense.amount), 0);
            const percent = Math.min((spent / Number(budget.amount || 1)) * 100, 100);
            return (
              <div className="budget-row" key={budget.id}>
                <div>
                  <strong>{budget.category}</strong>
                  <span>{formatMoney(spent)} of {formatMoney(budget.amount)}</span>
                </div>
                <div className="progress-track">
                  <div className="progress-bar" style={{ width: `${percent}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="glass-panel table-panel">
        <div className="card-header">
          <div>
            <h2>Category Breakdown</h2>
            <p>See where your money is going this period.</p>
          </div>
        </div>
        {categoryTotals.length === 0 ? (
          <EmptyState title="No spending yet" text="Your category breakdown will appear after you add expenses." />
        ) : (
          <div className="breakdown-list">
            {categoryTotals.map((item) => (
              <div className="breakdown-row" key={item.category}>
                <span>{item.category}</span>
                <strong>{formatMoney(item.amount)}</strong>
              </div>
            ))}
          </div>
        )}
      </div>
    </PageShell>
  );
};

const ExpensesPage = ({ expenses, onCreateExpense, onUpdateExpense, onDeleteExpense }) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [editingExpense, setEditingExpense] = useState(null);

  const filtered = expenses.filter((expense) => {
    const matchesSearch = `${expense.title} ${expense.description}`.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = category === 'All' || expense.category === category;
    return matchesSearch && matchesCategory;
  });

  const handleSaveExpense = async (expense) => {
    if (editingExpense) {
      await onUpdateExpense(expense);
      setEditingExpense(null);
    } else {
      await onCreateExpense(expense);
    }
  };

  return (
    <PageShell title="Expenses" subtitle="Add, review, and clean up your spending history.">
      <div className="toolbar glass-panel">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search expenses..." />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option>All</option>
          {categories.map((item) => <option key={item}>{item}</option>)}
        </select>
      </div>
      <div className="split-grid">
        <ExpenseForm onSave={handleSaveExpense} editingExpense={editingExpense} onCancel={() => setEditingExpense(null)} />
        <ExpensesTable expenses={filtered} onDelete={onDeleteExpense} onEdit={setEditingExpense} />
      </div>
    </PageShell>
  );
};

const BudgetsPage = ({ expenses, budgets, goals, onSaveBudget, onSaveGoal, onDeleteBudget, onDeleteGoal }) => {
  const [budget, setBudget] = useState({ category: 'Food', amount: '' });
  const [goal, setGoal] = useState({ title: '', target_amount: '', current_amount: '', target_date: '' });
  const [editingGoal, setEditingGoal] = useState(null);

  const saveBudget = async (event) => {
    event.preventDefault();
    await onSaveBudget(budget);
    setBudget({ category: 'Food', amount: '' });
  };

  const saveGoal = async (event) => {
    event.preventDefault();
    await onSaveGoal({ ...goal, id: editingGoal?.id });
    setGoal({ title: '', target_amount: '', current_amount: '', target_date: '' });
    setEditingGoal(null);
  };

  return (
    <PageShell title="Budgets & Goals" subtitle="Set guardrails and build toward targets.">
      <div className="split-grid">
        <form className="glass-panel form-panel" onSubmit={saveBudget}>
          <div className="card-header">
            <div>
              <h2>Budget Planner</h2>
              <p>Set monthly caps by category.</p>
            </div>
          </div>
          <div className="form-grid compact">
            <div className="form-group">
              <label>Category</label>
              <select value={budget.category} onChange={(e) => setBudget({ ...budget, category: e.target.value })}>
                {categories.map((item) => <option key={item}>{item}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Limit</label>
              <input type="number" min="0" step="0.01" value={budget.amount} onChange={(e) => setBudget({ ...budget, amount: e.target.value })} required />
            </div>
          </div>
          <button className="btn btn-primary">Save Budget</button>
        </form>

        <form className="glass-panel form-panel" onSubmit={saveGoal}>
          <div className="card-header">
            <div>
              <h2>Savings Goal</h2>
              <p>Create a visible target.</p>
            </div>
          </div>
          <div className="form-grid compact">
            <div className="form-group">
              <label>Goal</label>
              <input value={goal.title} onChange={(e) => setGoal({ ...goal, title: e.target.value })} placeholder="Emergency fund" required />
            </div>
            <div className="form-group">
              <label>Target</label>
              <input type="number" min="1" step="0.01" value={goal.target_amount} onChange={(e) => setGoal({ ...goal, target_amount: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Saved</label>
              <input type="number" min="0" step="0.01" value={goal.current_amount} onChange={(e) => setGoal({ ...goal, current_amount: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Target Date</label>
              <input type="date" value={goal.target_date} onChange={(e) => setGoal({ ...goal, target_date: e.target.value })} />
            </div>
          </div>
          <button className="btn btn-primary" type="submit">{editingGoal ? 'Update Goal' : 'Create Goal'}</button>
          {editingGoal && (
            <button type="button" className="btn btn-secondary" style={{ marginLeft: 12 }} onClick={() => {
              setEditingGoal(null);
              setGoal({ title: '', target_amount: '', current_amount: '', target_date: '' });
            }}>
              Cancel
            </button>
          )}
        </form>
      </div>

      <div className="grid-2">
        <div className="glass-panel table-panel">
          <div className="card-header"><div><h2>Budget Progress</h2><p>Live spending against limits.</p></div></div>
          {budgets.length === 0 ? <EmptyState title="No budgets yet" text="Add a category limit above." /> : budgets.map((item) => {
            const spent = expenses.filter((expense) => expense.category === item.category).reduce((sum, expense) => sum + Number(expense.amount), 0);
            const percent = Math.min((spent / Number(item.amount || 1)) * 100, 100);
            return (
              <div className="budget-row" key={item.id}>
                <div>
                  <strong>{item.category}</strong>
                  <span>{formatMoney(spent)} spent / {formatMoney(item.amount)}</span>
                </div>
                <div className="budget-actions">
                  <button className="icon-btn tertiary" type="button" onClick={() => setBudget({ category: item.category, amount: String(item.amount) })}>Edit</button>
                  <button className="icon-btn danger" type="button" onClick={() => onDeleteBudget(item.id)}>Delete</button>
                </div>
                <div className="progress-track"><div className="progress-bar" style={{ width: `${percent}%` }} /></div>
              </div>
            );
          })}
        </div>

        <div className="glass-panel table-panel">
          <div className="card-header"><div><h2>Savings Goals</h2><p>Your active money targets.</p></div></div>
          {goals.length === 0 ? <EmptyState title="No goals yet" text="Create a target to track progress." /> : goals.map((item) => {
            const percent = Math.min((Number(item.current_amount) / Number(item.target_amount || 1)) * 100, 100);
            return (
              <div className="goal-card" key={item.id}>
                <div>
                  <strong>{item.title}</strong>
                  <span>{formatMoney(item.current_amount)} saved of {formatMoney(item.target_amount)}</span>
                </div>
                <div className="goal-actions">
                  <span>{Math.round(percent)}%</span>
                  <div>
                    <button className="icon-btn tertiary" type="button" onClick={() => {
                      setEditingGoal(item);
                      setGoal({
                        title: item.title,
                        target_amount: String(item.target_amount),
                        current_amount: String(item.current_amount),
                        target_date: item.target_date || ''
                      });
                    }}>
                      Edit
                    </button>
                    <button className="icon-btn danger" type="button" onClick={() => onDeleteGoal(item.id)}>
                      Delete
                    </button>
                  </div>
                </div>
                <div className="progress-track"><div className="progress-bar success" style={{ width: `${percent}%` }} /></div>
              </div>
            );
          })}
        </div>
      </div>
    </PageShell>
  );
};

const SettingsPage = () => {
  const { user } = useAuth();

  return (
    <PageShell title="Settings" subtitle="Account details and local app status.">
      <div className="grid-2">
        <div className="glass-panel form-panel">
          <div className="card-header"><div><h2>Profile</h2><p>Signed-in workspace identity.</p></div></div>
          <div className="settings-list">
            <div><span>Username</span><strong>{user?.username}</strong></div>
            <div><span>Email</span><strong>{user?.email}</strong></div>
            <div><span>Session</span><strong>Authenticated</strong></div>
          </div>
        </div>
        <div className="glass-panel form-panel">
          <div className="card-header"><div><h2>Features Added</h2><p>Frontend now includes working finance tools.</p></div></div>
          <div className="feature-list">
            <span>Dashboard analytics</span>
            <span>Expense creation and delete</span>
            <span>Search and category filter</span>
            <span>Budget progress bars</span>
            <span>Savings goal tracking</span>
          </div>
        </div>
      </div>
    </PageShell>
  );
};

const AppDataRoutes = () => {
  const { request } = useApi();
  const [expenses, setExpenses] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [goals, setGoals] = useState([]);
  const [status, setStatus] = useState('loading');

  const loadData = async () => {
    setStatus('loading');
    try {
      const [expenseData, budgetData, goalData] = await Promise.all([
        request('/expenses'),
        request('/budgets'),
        request('/budgets/goals')
      ]);
      setExpenses(expenseData);
      setBudgets(budgetData);
      setGoals(goalData);
      setStatus('ready');
    } catch (error) {
      setStatus(error.message);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const createExpense = async (expense) => {
    const saved = await request('/expenses', { method: 'POST', body: JSON.stringify(expense) });
    setExpenses((current) => [saved, ...current]);
  };

  const updateExpense = async (expense) => {
    const saved = await request(`/expenses/${expense.id}`, { method: 'PUT', body: JSON.stringify(expense) });
    setExpenses((current) => current.map((item) => (item.id === saved.id ? saved : item)));
  };

  const deleteExpense = async (id) => {
    await request(`/expenses/${id}`, { method: 'DELETE' });
    setExpenses((current) => current.filter((expense) => expense.id !== id));
  };

  const saveBudget = async (budget) => {
    const saved = await request('/budgets', { method: 'POST', body: JSON.stringify(budget) });
    setBudgets((current) => [saved, ...current.filter((item) => item.category !== saved.category)]);
  };

  const deleteBudget = async (id) => {
    await request(`/budgets/${id}`, { method: 'DELETE' });
    setBudgets((current) => current.filter((budget) => budget.id !== id));
  };

  const saveGoal = async (goal) => {
    if (goal.id) {
      const saved = await request(`/budgets/goals/${goal.id}`, { method: 'PUT', body: JSON.stringify(goal) });
      setGoals((current) => current.map((item) => (item.id === saved.id ? saved : item)));
      return saved;
    }

    const saved = await request('/budgets/goals', { method: 'POST', body: JSON.stringify(goal) });
    setGoals((current) => [saved, ...current]);
    return saved;
  };

  const deleteGoal = async (id) => {
    await request(`/budgets/goals/${id}`, { method: 'DELETE' });
    setGoals((current) => current.filter((goal) => goal.id !== id));
  };

  const totalSpent = useMemo(() => expenses.reduce((sum, expense) => sum + Number(expense.amount), 0), [expenses]);

  if (status === 'loading') {
    return <Layout><div className="page-container"><div className="glass-panel loading-card">Loading your vault...</div></div></Layout>;
  }

  if (status !== 'ready') {
    return <Layout><div className="page-container"><div className="error-alert">{status}</div></div></Layout>;
  }

  return (
    <Layout totalSpent={totalSpent}>
      <Routes>
        <Route path="/" element={<Dashboard expenses={expenses} budgets={budgets} goals={goals} />} />
        <Route path="/expenses" element={<ExpensesPage expenses={expenses} onCreateExpense={createExpense} onUpdateExpense={updateExpense} onDeleteExpense={deleteExpense} />} />
        <Route path="/budgets" element={<BudgetsPage expenses={expenses} budgets={budgets} goals={goals} onSaveBudget={saveBudget} onSaveGoal={saveGoal} onDeleteBudget={deleteBudget} onDeleteGoal={deleteGoal} />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>
    </Layout>
  );
};

const AppRoutes = () => (
  <Routes>
    <Route path="/login" element={<Login />} />
    <Route path="/signup" element={<Signup />} />
    <Route path="/*" element={<ProtectedRoute><AppDataRoutes /></ProtectedRoute>} />
  </Routes>
);

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
