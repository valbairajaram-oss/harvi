import { apiFetch } from './client';

export interface TodoItem {
  id: string;
  user_id: string;
  title: string;
  notes: string | null;
  priority: 'low' | 'medium' | 'high';
  due_date: string | null;
  is_done: boolean;
  created_at: string;
  updated_at: string;
}

export function listTodos() {
  return apiFetch<{ todos: TodoItem[] }>('/todos');
}

export function createTodo(payload: {
  title: string;
  notes?: string | null;
  priority?: 'low' | 'medium' | 'high';
  due_date?: string | null;
}) {
  return apiFetch<{ todo: TodoItem }>('/todos', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateTodo(
  id: string,
  payload: Partial<{
    title: string;
    notes: string | null;
    priority: 'low' | 'medium' | 'high';
    due_date: string | null;
    is_done: boolean;
  }>
) {
  return apiFetch<{ todo: TodoItem }>(`/todos/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteTodo(id: string) {
  return apiFetch<{ ok: boolean }>(`/todos/${id}`, {
    method: 'DELETE',
  });
}
