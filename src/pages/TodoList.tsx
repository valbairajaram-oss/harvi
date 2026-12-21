import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Circle,
  Edit3,
  ListTodo,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  createTodo,
  deleteTodo,
  listTodos,
  updateTodo,
  type TodoItem,
} from '../api/todos';

export function TodoListPage() {
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'done'>('all');

  // Form state (used for Insert & Edit)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [dueDate, setDueDate] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await listTodos();
      setTodos(res.todos || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setNotes('');
    setPriority('medium');
    setDueDate('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      if (editingId) {
        await updateTodo(editingId, {
          title: title.trim(),
          notes: notes.trim() || null,
          priority,
          due_date: dueDate || null,
        });
      } else {
        await createTodo({
          title: title.trim(),
          notes: notes.trim() || null,
          priority,
          due_date: dueDate || null,
        });
      }
      resetForm();
      await load();
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (item: TodoItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setNotes(item.notes || '');
    setPriority(item.priority);
    setDueDate(item.due_date || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleDone = async (item: TodoItem) => {
    await updateTodo(item.id, { is_done: !item.is_done });
    await load();
  };

  const handleDelete = async (item: TodoItem) => {
    if (!window.confirm(`"${item.title}" delete karvu chhe?`)) return;
    await deleteTodo(item.id);
    if (editingId === item.id) resetForm();
    await load();
  };

  const filteredTodos = useMemo(() => {
    if (filter === 'pending') return todos.filter((t) => !t.is_done);
    if (filter === 'done') return todos.filter((t) => t.is_done);
    return todos;
  }, [todos, filter]);

  const counts = useMemo(
    () => ({
      all: todos.length,
      pending: todos.filter((t) => !t.is_done).length,
      done: todos.filter((t) => t.is_done).length,
    }),
    [todos]
  );

  const priorityBadge = (p: TodoItem['priority']) => {
    if (p === 'high') return 'bg-red-50 text-red-700 border-red-200';
    if (p === 'low') return 'bg-slate-100 text-slate-600 border-slate-200';
    return 'bg-amber-50 text-amber-700 border-amber-200';
  };

  return (
    <div className="space-y-4">
      {/* Header & Insert/Update Form */}
      <div className="bg-white rounded-2xl border border-[#E5DEC9] p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ListTodo className="w-5 h-5 text-[#B8923A]" />
            <h2 className="text-lg font-bold text-[#0B2341]">To-Do List (કામની યાદી)</h2>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Edit રદ કરો
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="grid sm:grid-cols-12 gap-3">
          <div className="sm:col-span-5">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="નવું કામ લખો... (દા.ત. LIC પ્રીમિયમ કોલ)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#B8923A]"
            />
          </div>
          <div className="sm:col-span-3">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="નોંધ (Optional)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#B8923A]"
            />
          </div>
          <div className="sm:col-span-2">
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as 'low' | 'medium' | 'high')}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="high">High (જરૂરી)</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="sm:col-span-12 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0B2341] hover:bg-[#14355E] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              {saving ? 'સેવ થાય છે...' : editingId ? 'અપડેટ કરો (Update)' : 'ઉમેરો (Add)'}
            </button>
          </div>
        </form>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['all', `બધા (${counts.all})`],
            ['pending', `બાકી (${counts.pending})`],
            ['done', `પૂર્ણ (${counts.done})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
              filter === key
                ? 'bg-[#0B2341] text-white border-[#0B2341]'
                : 'bg-white text-[#0B2341] border-[#E5DEC9]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Todo List */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-[#E5DEC9] p-8 text-center text-sm text-slate-500">
          લોડ થઈ રહ્યું છે...
        </div>
      ) : filteredTodos.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5DEC9] p-8 text-center text-sm text-slate-500">
          કોઈ ટાસ્ક નથી. ઉપરથી નવું કામ ઉમેરો.
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredTodos.map((item) => (
            <div
              key={item.id}
              className={`bg-white rounded-2xl border p-4 flex items-start justify-between gap-3 transition ${
                item.is_done ? 'border-emerald-200 bg-emerald-50/30 opacity-80' : 'border-[#E5DEC9]'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleDone(item)}
                className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
              >
                {item.is_done ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 space-y-1">
                  <div
                    className={`font-bold text-sm ${
                      item.is_done ? 'line-through text-slate-500' : 'text-[#0B2341]'
                    }`}
                  >
                    {item.title}
                  </div>
                  {item.notes && (
                    <div className="text-xs text-slate-600">{item.notes}</div>
                  )}
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${priorityBadge(
                        item.priority
                      )}`}
                    >
                      {item.priority.toUpperCase()}
                    </span>
                    {item.due_date && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <Calendar className="w-3 h-3" />
                        {item.due_date}
                      </span>
                    )}
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => startEdit(item)}
                  className="p-2 rounded-lg border border-slate-200 text-[#0B2341] hover:bg-slate-50 cursor-pointer"
                  title="Edit"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item)}
                  className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 cursor-pointer"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
