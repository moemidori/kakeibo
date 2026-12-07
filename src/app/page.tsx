'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';

interface ExpenseItem {
  id: string;
  name: string;
  date: string;
  amount: number;
  category: string;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#A288E3', '#F15BB5', '#9B5DE5'];

export default function Home() {
  const [items, setItems] = useState<ExpenseItem[]>([]);
  const [fileLoaded, setFileLoaded] = useState(false);
  const [fileName, setFileName] = useState('');
  const [fileHandle, setFileHandle] = useState<any>(null);

  // Dark mode state
  const [darkMode, setDarkMode] = useState(true);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Form state
  const [name, setName] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('食費');

  // Category list management
  const [newCategory, setNewCategory] = useState('');
  const [categories, setCategories] = useState<string[]>(['食費', '雑費', '固定費']);

  // Filters
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [searchName, setSearchName] = useState('');
  const [monthSelection, setMonthSelection] = useState('current');

  // Edit mode
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editCategory, setEditCategory] = useState('');

  // Parse CSV text
  const parseCSV = (text: string, nameHint = 'expenses.csv') => {
    const lines = text.split(/\r?\n/).filter(line => line.trim() !== '');
    if (lines.length === 0) return;

    const parsedItems: ExpenseItem[] = [];
    const catSet = new Set<string>(['食費', '雑費', '固定費']);

    for (let i = 1; i < lines.length; i++) {
      const parts = lines[i].split(',').map(p => p.trim());
      if (parts.length >= 4) {
        parsedItems.push({
          id: Math.random().toString(36).substring(2, 9),
          name: parts[0],
          date: parts[1],
          amount: Number(parts[2]) || 0,
          category: parts[3]
        });
        catSet.add(parts[3]);
      }
    }
    setItems(parsedItems);
    setCategories(Array.from(catSet));
    setFileName(nameHint);
    setFileLoaded(true);
  };

  // 1. Load CSV via File System Access API or fallback to file input
  const handleOpenFile = async () => {
    // 古いファイルハンドルを明示的にクリア（新規ファイル選択時の競合防止）
    setFileHandle(null);
    setFileLoaded(false);
    setItems([]);

    if (typeof window !== 'undefined' && typeof (window as any).showOpenFilePicker === 'function') {
      try {
        const [handle] = await (window as any).showOpenFilePicker({
          types: [{
            description: 'CSV Files',
            accept: { 'text/csv': ['.csv'] }
          }],
          multiple: false
        });
        setFileHandle(handle);
        const file = await handle.getFile();
        const text = await file.text();
        parseCSV(text, handle.name);
        return;
      } catch (err: any) {
        if (err.name === 'AbortError') return;
        console.warn('showOpenFilePicker failed, falling back to input file', err);
      }
    }
    // Fallback: trigger hidden file input
    document.getElementById('fallbackFileInput')?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    parseCSV(text, file.name);
    // フォールバック（input type="file"）では fileHandle は null のままにする
    // 保存時はダウンロードになる
    setFileHandle(null);
  };

  // 2. Save CSV via File System Access API or download fallback
  const handleSaveFile = async () => {
    const csvContent = [
      '名前,日付,支出,カテゴリー',
      ...items.map(item => `${item.name},${item.date},${item.amount},${item.category}`)
    ].join('\n');

    if (fileHandle && typeof fileHandle.createWritable === 'function') {
      try {
        const writable = await fileHandle.createWritable();
        await writable.write(csvContent);
        await writable.close();
        alert('変更を保存しました！');
        return;
      } catch (err) {
        console.warn('File handle write failed, falling back to download', err);
      }
    }

    if (typeof window !== 'undefined' && typeof (window as any).showSaveFilePicker === 'function') {
      try {
        const handle = await (window as any).showSaveFilePicker({
          suggestedName: fileName || 'expenses.csv',
          types: [{
            description: 'CSV Files',
            accept: { 'text/csv': ['.csv'] }
          }]
        });
        setFileHandle(handle);
        const writable = await handle.createWritable();
        await writable.write(csvContent);
        await writable.close();
        alert('保存しました！');
        return;
      } catch (err: any) {
        if (err.name === 'AbortError') return;
      }
    }

    // Fallback: Browser download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName || 'expenses.csv';
    a.click();
    URL.revokeObjectURL(url);
    alert('ファイルをダウンロードしました！');
  };

  // Add Item
  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !amount) return;

    const newItem: ExpenseItem = {
      id: Math.random().toString(36).substring(2, 9),
      name,
      date,
      amount: Number(amount),
      category
    };

    setItems([newItem, ...items]);
    setName('');
    setAmount('');
  };

  // Delete Item
  const handleDeleteItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  // Edit Item
  const handleEditClick = (item: ExpenseItem) => {
    setEditingId(item.id);
    setEditName(item.name);
    setEditDate(item.date);
    setEditAmount(item.amount.toString());
    setEditCategory(item.category);
  };

  const handleEditSave = () => {
    if (!editName || !editAmount || !editingId) return;
    setItems(items.map(item => 
      item.id === editingId 
        ? { ...item, name: editName, date: editDate, amount: Number(editAmount), category: editCategory }
        : item
    ));
    setEditingId(null);
  };

  const handleEditCancel = () => {
    setEditingId(null);
  };

  // Category management
  const handleAddCategory = () => {
    if (newCategory && !categories.includes(newCategory)) {
      setCategories([...categories, newCategory]);
      setNewCategory('');
    }
  };

  const handleDeleteCategory = (cat: string) => {
    setCategories(categories.filter(c => c !== cat));
  };

  // Filtered Items
  const filteredItems = useMemo(() => {
    return items.filter(item => {
      const matchCat = filterCategory === 'ALL' || item.category === filterCategory;
      const matchName = item.name.toLowerCase().includes(searchName.toLowerCase());
      return matchCat && matchName;
    });
  }, [items, filterCategory, searchName]);

  // Monthly Aggregation for Chart
  const monthlyData = useMemo(() => {
    const map: { [month: string]: { [cat: string]: number } } = {};
    items.forEach(item => {
      const month = item.date.substring(0, 7); // YYYY-MM
      if (!map[month]) map[month] = {};
      if (!map[month][item.category]) map[month][item.category] = 0;
      map[month][item.category] += item.amount;
    });

    return Object.keys(map).sort().map(month => {
      const row: any = { month };
      let total = 0;
      categories.forEach(cat => {
        row[cat] = map[month][cat] || 0;
        total += row[cat];
      });
      row.total = total;
      return row;
    });
  }, [items, categories]);

  const availableMonths = useMemo(() => {
    const months = Array.from(new Set(items.map(i => i.date.substring(0, 7))));
    return months.sort().reverse();
  }, [items]);

  // Category Aggregation for Pie Chart
  const categoryData = useMemo(() => {
    const currentMonth = new Date().toISOString().substring(0, 7);
    let dataItems = items;
    if (monthSelection === 'current') {
      dataItems = items.filter(i => i.date.substring(0, 7) === currentMonth);
    } else if (monthSelection !== 'all') {
      dataItems = items.filter(i => i.date.substring(0, 7) === monthSelection);
    }

    const map: { [cat: string]: number } = {};
    dataItems.forEach(item => {
      map[item.category] = (map[item.category] || 0) + item.amount;
    });
    return Object.keys(map).map(cat => ({ name: cat, value: map[cat] }));
  }, [items, monthSelection]);

  // Food Expense Stats & Copy helper
  const foodStats = useMemo(() => {
    const currentMonthStr = new Date().toISOString().substring(0, 7);
    const selectedMonth = monthSelection === 'current'
      ? currentMonthStr
      : (monthSelection === 'all' ? currentMonthStr : monthSelection);

    const monthFoodItems = items.filter(
      i => i.date.substring(0, 7) === selectedMonth && i.category === '食費'
    );

    const totalFood = monthFoodItems.reduce((sum, item) => sum + item.amount, 0);

    // Days calculation: if current month, use day of month; if past month, use total days in month
    const [yearStr, monthStr] = selectedMonth.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);
    const now = new Date();

    let days = 1;
    if (year === now.getFullYear() && month === (now.getMonth() + 1)) {
      days = now.getDate();
    } else {
      days = new Date(year, month, 0).getDate();
    }

    const dailyAvg = days > 0 ? (totalFood / days).toFixed(1) : '0';
    const reportText = `【${selectedMonth} 食費】合計: ${totalFood.toLocaleString()}円 / ${days}日 ＝ ${Number(dailyAvg).toLocaleString()}円/日`;

    return { selectedMonth, totalFood, days, dailyAvg, reportText };
  }, [items, monthSelection]);

  const [copied, setCopied] = useState(false);
  const handleCopyReport = () => {
    navigator.clipboard.writeText(foodStats.reportText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Auto-save when items change
  useEffect(() => {
    if (!fileLoaded || !fileHandle) return;
    const csvContent = [
      '名前,日付,支出,カテゴリー',
      ...items.map(item => `${item.name},${item.date},${item.amount},${item.category}`)
    ].join('\n');
    const save = async () => {
      if (fileHandle && typeof fileHandle.createWritable === 'function') {
        try {
          const writable = await fileHandle.createWritable();
          await writable.write(csvContent);
          await writable.close();
        } catch (err) {
          console.warn('Auto-save failed', err);
        }
      }
    };
    save();
  }, [items, fileLoaded, fileHandle]);

  return (
    <main className={`${darkMode ? 'dark [color-scheme:dark]' : '[color-scheme:light]'} min-h-screen p-6 max-w-7xl mx-auto font-sans transition-colors duration-200 ${darkMode ? 'bg-gray-900 text-gray-100 [--foreground:#f3f4f6] [--chart-tooltip-bg:#1f2937] [--chart-tooltip-border:#4b5563]' : 'bg-white text-gray-900 [--foreground:#171717] [--chart-tooltip-bg:#ffffff] [--chart-tooltip-border:#d1d5db]'}`}>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">家計簿マネージャー</h1>
        <button
          onClick={() => setDarkMode(!darkMode)}
          className={`px-3 py-1.5 rounded text-sm font-medium transition ${
            darkMode
              ? 'bg-yellow-500 text-gray-900 hover:bg-yellow-400'
              : 'bg-gray-800 text-white hover:bg-gray-700'
          }`}
        >
          {darkMode ? '☀️ ライトモード' : '🌙 ダークモード'}
        </button>
      </div>

      {/* Hidden fallback file input */}
      <input
        id="fallbackFileInput"
        type="file"
        accept=".csv"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* File Control */}
      <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded mb-6 flex items-center justify-between">
        <div>
          {fileLoaded ? (
            <div className="flex flex-col">
              <span className="text-green-700 dark:text-green-300 font-semibold">読み込み中ファイル: {fileName} ({items.length}件)</span>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {fileHandle ? "ステータス: 自動保存中" : "ステータス: 手動保存モード（変更を保存をクリックしてください）"}
              </span>
            </div>
          ) : (
            <span className="text-gray-600 dark:text-gray-300">CSVファイルが開かれていません</span>
          )}
        </div>
        <div className="space-x-4">
          <button
            onClick={handleOpenFile}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition"
          >
            支出DB.csvを開く
          </button>
          <button
            onClick={handleSaveFile}
            className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 transition"
          >
            変更を保存
          </button>
        </div>
      </div>

      {/* Food Stats Summary Widget */}
      <div className="bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 p-4 rounded mb-6 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <span className="font-bold text-emerald-900 dark:text-emerald-200 text-base">
            【{foodStats.selectedMonth} 食費】
          </span>
          <div className="text-emerald-800 dark:text-emerald-300 text-sm space-x-4">
            <span>合計: <strong className="text-emerald-950 dark:text-emerald-100 text-base">{foodStats.totalFood.toLocaleString()}円</strong></span>
            <span>/ {foodStats.days}日</span>
            <span>＝ 日平均: <strong className="text-emerald-950 dark:text-emerald-100 text-base">{Number(foodStats.dailyAvg).toLocaleString()}円/日</strong></span>
          </div>
        </div>
        <button
          onClick={handleCopyReport}
          className={`px-4 py-1.5 rounded text-sm font-medium transition ${
            copied
              ? 'bg-emerald-700 text-white'
              : 'bg-emerald-600 text-white hover:bg-emerald-700'
          }`}
        >
          {copied ? '✓ コピー完了' : '📋 サマリーをコピー'}
        </button>
      </div>

      {fileLoaded && (
        <>
          {/* Charts Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100 p-4 rounded shadow border">
              <h2 className="text-lg font-semibold mb-4">月別支出推移</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyData}>
                    <XAxis dataKey="month" stroke="currentColor" tick={{ fill: 'currentColor' }} />
                    <YAxis stroke="currentColor" tick={{ fill: 'currentColor' }} />
                    <Tooltip contentStyle={{ backgroundColor: 'var(--chart-tooltip-bg)', borderColor: 'var(--chart-tooltip-border)', color: 'var(--foreground)' }} itemStyle={{ color: 'var(--foreground)' }} labelStyle={{ color: 'var(--foreground)' }} />
                    <Legend wrapperStyle={{ color: 'var(--foreground)' }} />
                    {categories.map((cat, idx) => (
                      <Bar key={cat} dataKey={cat} stackId="a" fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100 p-4 rounded shadow border">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold">カテゴリー別割合</h2>
                <select
                  value={monthSelection}
                  onChange={e => setMonthSelection(e.target.value)}
                  className="border p-1 text-sm rounded bg-white text-gray-900 dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600"
                >
                  <option value="current">当月</option>
                  <option value="all">すべてのデータ</option>
                  {availableMonths.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label={({ name, value }) => `${name}: ${value}円`}
                    >
                      {categoryData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: 'var(--chart-tooltip-bg)', borderColor: 'var(--chart-tooltip-border)', color: 'var(--foreground)' }} itemStyle={{ color: 'var(--foreground)' }} labelStyle={{ color: 'var(--foreground)' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Category Management */}
          <div className="bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100 p-4 rounded shadow border mb-6">
            <h2 className="text-lg font-semibold mb-2">カテゴリー管理</h2>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                placeholder="新規カテゴリー名"
                value={newCategory}
                onChange={e => setNewCategory(e.target.value)}
                className="border p-2 rounded bg-white text-gray-900 dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600 placeholder:text-gray-400"
              />
              <button
                onClick={handleAddCategory}
                className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700"
              >
                追加
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {categories.map(cat => (
                <span key={cat} className="bg-gray-200 dark:bg-gray-700 px-3 py-1 rounded flex items-center gap-2">
                  {cat}
                  <button
                    onClick={() => handleDeleteCategory(cat)}
                    className="text-red-600 font-bold hover:text-red-800"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Add Expense Form */}
          <form onSubmit={handleAddItem} className="bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100 p-4 rounded shadow border mb-6 grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
            <div>
              <label className="block text-sm font-medium mb-1">名前</label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                required
                className="border p-2 rounded w-full bg-white text-gray-900 dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600 placeholder:text-gray-400"
                placeholder="例: ツルハ"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">日付</label>
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                required
                className="border p-2 rounded w-full bg-white text-gray-900 dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">支出 (円)</label>
              <input
                type="number"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                required
                className="border p-2 rounded w-full bg-white text-gray-900 dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600 placeholder:text-gray-400"
                placeholder="例: 1500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">カテゴリー</label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value)}
                className="border p-2 rounded w-full bg-white text-gray-900 dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600"
              >
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <button
                type="submit"
                className="bg-green-600 text-white px-4 py-2 rounded w-full hover:bg-green-700 transition"
              >
                追加
              </button>
            </div>
          </form>

          {/* Filters & Table */}
          <div className="bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100 p-4 rounded shadow border">
            <div className="flex flex-col md:flex-row justify-between mb-4 gap-4">
              <input
                type="text"
                placeholder="名前で検索..."
                value={searchName}
                onChange={e => setSearchName(e.target.value)}
                className="border p-2 rounded md:w-1/3 bg-white text-gray-900 dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600 placeholder:text-gray-400"
              />
              <select
                value={filterCategory}
                onChange={e => setFilterCategory(e.target.value)}
                className="border p-2 rounded md:w-1/4 bg-white text-gray-900 dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600"
              >
                <option value="ALL">すべてのカテゴリー</option>
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-gray-100 dark:bg-gray-700 border-b dark:border-gray-600">
                    <th className="p-3">名前</th>
                    <th className="p-3">日付</th>
                    <th className="p-3 text-right">支出</th>
                    <th className="p-3">カテゴリー</th>
                    <th className="p-3 text-center">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map(item => (
                    <tr key={item.id} className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/60">
                      <td className="p-3">{item.name}</td>
                      <td className="p-3">{item.date}</td>
                      <td className="p-3 text-right">{item.amount.toLocaleString()}円</td>
                      <td className="p-3">{item.category}</td>
                      <td className="p-3 text-center">
                        <button
                          onClick={() => handleEditClick(item)}
                          className="text-blue-500 hover:text-blue-700 text-sm font-semibold mr-2"
                        >
                          編集
                        </button>
                        <button
                          onClick={() => handleDeleteItem(item.id)}
                          className="text-red-500 hover:text-red-700 text-sm font-semibold"
                        >
                          削除
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredItems.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-4 text-center text-gray-500 dark:text-gray-400">データがありません</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Edit Modal */}
      {editingId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 dark:text-gray-100 dark:border dark:border-gray-700 p-6 rounded shadow-lg max-w-md w-full mx-4">
            <h2 className="text-xl font-bold mb-4">支出を編集</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">名前</label>
                <input
                  type="text"
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  className="border p-2 rounded w-full bg-white text-gray-900 dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">日付</label>
                <input
                  type="date"
                  value={editDate}
                  onChange={e => setEditDate(e.target.value)}
                  className="border p-2 rounded w-full bg-white text-gray-900 dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">支出 (円)</label>
                <input
                  type="number"
                  value={editAmount}
                  onChange={e => setEditAmount(e.target.value)}
                  className="border p-2 rounded w-full bg-white text-gray-900 dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">カテゴリー</label>
                <select
                  value={editCategory}
                  onChange={e => setEditCategory(e.target.value)}
                  className="border p-2 rounded w-full bg-white text-gray-900 dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600"
                >
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={handleEditSave}
                className="flex-1 bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
              >
                保存
              </button>
              <button
                onClick={handleEditCancel}
                className="flex-1 bg-gray-400 text-white px-4 py-2 rounded hover:bg-gray-500"
              >
                キャンセル
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
