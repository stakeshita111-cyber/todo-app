'use client'

import { PointerEvent, useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { createClient } from '@/utils/supabase/client'
import { Plus, Loader2, CheckCircle, ArrowRightLeft, CalendarDays, Edit2 } from 'lucide-react'

type Todo = {
  id: string
  title: string
  is_done: boolean
  created_at: string
  due_date?: string
  comment?: string
}

export default function TodoApp() {
  const [todos, setTodos] = useState<Todo[]>([])
  const [newTodo, setNewTodo] = useState('')
  const [newComment, setNewComment] = useState('')
  const [newTodoDueDate, setNewTodoDueDate] = useState('')
  const [showDatePicker, setShowDatePicker] = useState(false)
  const [loading, setLoading] = useState(true)
  const [showCompleted, setShowCompleted] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [flipDirection, setFlipDirection] = useState<'next' | 'prev' | null>(null)
  const [commentDraft, setCommentDraft] = useState('')
  const [dueDateDraft, setDueDateDraft] = useState('')
  const [cardDatePickerOpen, setCardDatePickerOpen] = useState(false)
  const [editingTitleId, setEditingTitleId] = useState<string | null>(null)
  const [editingTitle, setEditingTitle] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const pointerStartX = useRef<number | null>(null)
  const supabase = useMemo(() => createClient(), [])

  const activeTodos = useMemo(() => todos.filter((t) => !t.is_done), [todos])
  const completedTodos = useMemo(() => todos.filter((t) => t.is_done), [todos])
  const currentTodo = activeTodos[currentIndex] ?? null
  const completedTotal = completedTodos.length

  const fetchTodos = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('todos')
        .select('id, title, is_done, created_at, due_date, comment')
        .order('created_at', { ascending: false })

      if (error) throw error
      setTodos(data || [])
    } catch (error) {
      console.error('Error fetching todos:', error)
    } finally {
      setLoading(false)
    }
  }, [supabase])

  useEffect(() => {
    void fetchTodos()
  }, [fetchTodos])

  useEffect(() => {
    if (currentIndex >= activeTodos.length) {
      setCurrentIndex(Math.max(0, activeTodos.length - 1))
    }
  }, [activeTodos.length, currentIndex])

  useEffect(() => {
    setCommentDraft(currentTodo?.comment ?? '')
    setDueDateDraft(currentTodo?.due_date ?? '')
    setEditingTitle(currentTodo?.title ?? '')
  }, [currentTodo?.id])

  useEffect(() => {
    if (!flipDirection) return
    const timeout = window.setTimeout(() => setFlipDirection(null), 360)
    return () => window.clearTimeout(timeout)
  }, [flipDirection])

  const addTodo = async () => {
    if (!newTodo.trim()) return
    try {
      const payload = {
        title: newTodo.trim(),
        due_date: newTodoDueDate || undefined,
        comment: newComment.trim() || undefined
      }

      const response = await fetch('/api/todos', {
        method: 'POST',
        body: JSON.stringify(payload),
        headers: { 'Content-Type': 'application/json' },
      })
      const data = await response.json()

      if (!response.ok) throw new Error(data.error || 'Failed to add')
      
      setTodos((current) => [data as Todo, ...current])
      setNewTodo('')
      setNewComment('')
      setNewTodoDueDate('')
      setShowDatePicker(false)
      setCurrentIndex(0)
    } catch (error) {
      console.error('Error adding todo:', error)
    }
  }

  const updateTodo = async (
    id: string,
    changes: Partial<Pick<Todo, 'title' | 'is_done' | 'due_date' | 'comment'>>
  ) => {
    try {
      const response = await fetch('/api/todos', {
        method: 'PATCH',
        body: JSON.stringify({ id, ...changes }),
        headers: { 'Content-Type': 'application/json' },
      })
      const data = await response.json()

      if (!response.ok) throw new Error(data.error || 'Failed to update')
      
      setTodos((current) =>
        current.map((t) => (t.id === id ? { ...t, ...(data as Todo) } : t))
      )
      return data as Todo
    } catch (error) {
      console.error('Error updating todo:', error)
      return null
    }
  }

  const toggleTodo = async (id: string, isDone: boolean) => {
    await updateTodo(id, { is_done: !isDone })
  }

  const saveComment = async () => {
    if (!currentTodo) return
    await updateTodo(currentTodo.id, { comment: commentDraft.trim() || undefined })
  }

  const saveDeadline = async () => {
    if (!currentTodo) return
    await updateTodo(currentTodo.id, { due_date: dueDateDraft || undefined })
    setCardDatePickerOpen(false)
  }

  const saveTitle = async () => {
    if (!currentTodo) return
    await updateTodo(currentTodo.id, { title: editingTitle.trim() || currentTodo.title })
  }

  const saveAllChanges = async () => {
    if (!currentTodo) return
    await Promise.all([
      updateTodo(currentTodo.id, { title: editingTitle.trim() || currentTodo.title }),
      updateTodo(currentTodo.id, { comment: commentDraft.trim() || undefined })
    ])
    setIsEditing(false)
  }

  const moveCard = (direction: 'prev' | 'next') => {
    if (activeTodos.length <= 1) return

    const nextIndex =
      direction === 'next'
        ? Math.min(activeTodos.length - 1, currentIndex + 1)
        : Math.max(0, currentIndex - 1)

    if (nextIndex === currentIndex) return
    setFlipDirection(direction)
    window.setTimeout(() => setCurrentIndex(nextIndex), 180)
  }

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    pointerStartX.current = event.clientX
  }

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (pointerStartX.current === null) return
    const delta = event.clientX - pointerStartX.current
    pointerStartX.current = null

    if (delta > 80) moveCard('prev')
    if (delta < -80) moveCard('next')
  }

  return (
    <div className="max-w-3xl mx-auto mt-10 p-6 bg-white rounded-xl shadow-md">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">My ToDos</h1>
          <p className="text-sm text-slate-500">カードをめくるようにタスクを確認できます。</p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="rounded-full bg-slate-900 text-white px-4 py-2 text-sm shadow-sm">
            進行中 {activeTodos.length} 件
          </div>
          <div className="rounded-full bg-emerald-500/10 text-emerald-900 px-4 py-2 text-sm border border-emerald-200 shadow-sm">
            完了株 {completedTotal}
          </div>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-[1fr_auto] mb-3">
        <input
          type="text"
          value={newTodo}
          onChange={(e) => setNewTodo(e.target.value)}
          placeholder="新しいタスクを入力..."
          className="w-full rounded-2xl border px-4 py-3 shadow-sm focus:border-sky-500 focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setShowDatePicker((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-2xl bg-slate-900 px-4 py-3 text-white shadow-sm hover:bg-slate-800"
        >
          <CalendarDays className="mr-2" />
          締め切り
        </button>
      </div>

      {showDatePicker && (
        <div className="mb-3 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <label className="text-sm font-medium text-slate-700">締め切りを選択</label>
          <input
            type="date"
            value={newTodoDueDate}
            onChange={(e) => setNewTodoDueDate(e.target.value)}
            className="w-full rounded-2xl border px-4 py-3 focus:border-sky-500 focus:outline-none"
          />
        </div>
      )}

      <div className="mb-4">
        <label className="mb-2 block text-sm font-medium text-slate-700">コメント</label>
        <textarea
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="タスクにメモを追加できます..."
          rows={3}
          className="w-full rounded-2xl border px-4 py-3 shadow-sm focus:border-sky-500 focus:outline-none"
        />
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={addTodo}
          className="rounded-2xl bg-blue-600 px-5 py-3 text-white shadow-sm hover:bg-blue-700"
        >
          追加する
        </button>
      </div>

      <div className="mt-10 relative h-64 w-full max-w-lg mx-auto" onPointerDown={handlePointerDown} onPointerUp={handlePointerUp}>
        {loading ? (
          <Loader2 className="animate-spin mx-auto" />
        ) : activeTodos.length > 0 ? (
          <>
            {/* アクティブなすべてのタスクを後ろに少しずつずらして重ねて表示 */}
            {activeTodos.map((todo, idx) => {
              // カレントインデックスより前のカードは左（あるいは右）にスワイプアウトするアニメーション用
              if (idx < currentIndex) {
                return (
                  <div
                    key={todo.id}
                    className="absolute inset-0 transition-all duration-300 -translate-x-full opacity-0 pointer-events-none"
                  />
                )
              }

              // カレントから最大3枚程度をずらして重ねて表示（デッキ感）
              const offset = idx - currentIndex
              if (offset > 4) return null // パフォーマンスのため重なりは最大5枚まで表示

              const topOffset = offset * 12 // 上方向に少しずつずらす
              const scale = 1 - offset * 0.04 // 後ろに行くほど少し小さくする
              const isCurrent = offset === 0

              const isNearDue = todo.due_date && new Date(todo.due_date).getTime() - Date.now() < 3 * 24 * 60 * 60 * 1000

              return (
                <div
                  key={todo.id}
                  style={{
                    transform: `translateY(${topOffset}px) scale(${scale})`,
                    zIndex: 10 - offset,
                  }}
                  className={`absolute inset-0 transition-all duration-300 ${
                    !isCurrent ? 'pointer-events-none' : ''
                  }`}
                >
                  <div className={`p-6 rounded-2xl shadow-xl border h-full flex flex-col relative transition-colors duration-300 ${
                    isNearDue
                      ? 'bg-rose-50 border-rose-200 text-rose-950'
                      : 'bg-white border-slate-100 text-slate-900'
                  }`}>
                    {isCurrent ? (
                      <>
                        <div className="flex justify-between items-start mb-4">
                          {isEditing ? (
                            <input
                              value={editingTitle}
                              onChange={(e) => setEditingTitle(e.target.value)}
                              className="text-xl font-bold w-full border-b focus:outline-none focus:border-blue-500 bg-transparent"
                            />
                          ) : (
                            <h2 className="text-xl font-bold">{todo.title}</h2>
                          )}
                          <div className="flex items-center gap-2">
                            {isEditing ? (
                              <button
                                onClick={saveAllChanges}
                                className="text-blue-600 hover:text-blue-800 text-sm font-semibold px-2 py-1 rounded border border-blue-200 bg-blue-50"
                              >
                                保存
                              </button>
                            ) : (
                              <button
                                onClick={() => {
                                  setEditingTitle(todo.title);
                                  setCommentDraft(todo.comment ?? '');
                                  setIsEditing(true);
                                }}
                                className="text-slate-400 hover:text-slate-600 p-1"
                                title="編集"
                              >
                                <Edit2 size={18} />
                              </button>
                            )}
                            <button onClick={() => toggleTodo(todo.id, false)} className="text-emerald-500">
                              <CheckCircle />
                            </button>
                          </div>
                        </div>
                        {isEditing ? (
                          <textarea
                            value={commentDraft}
                            onChange={(e) => setCommentDraft(e.target.value)}
                            className="w-full text-slate-600 flex-grow border border-slate-200 rounded p-2 focus:outline-none focus:border-blue-500 bg-transparent"
                            rows={3}
                          />
                        ) : (
                          <p className={`${isNearDue ? 'text-rose-800' : 'text-slate-600'} flex-grow`}>{todo.comment || 'コメントなし'}</p>
                        )}
                        {todo.due_date && (
                          <p className="text-sm mt-2 opacity-80">
                            期限: {new Date(todo.due_date).toLocaleDateString()}
                          </p>
                        )}
                      </>
                    ) : (
                      // 背後にあるカードのプレビュー表示（タイトルのみ上部に少し見せるなど）
                      <div className="opacity-40">
                        <h2 className="text-lg font-bold truncate">{todo.title}</h2>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </>
        ) : (
          <p className="text-center text-slate-500">タスクはありません</p>
        )}
      </div>
      <div className="mt-10">
        <button onClick={() => setShowCompleted(!showCompleted)} className="text-sm text-slate-500 underline mb-4">
          {showCompleted ? '完了タスクを隠す' : `完了済み(${completedTotal}件)を表示`}
        </button>
        {showCompleted && (
          <ul className="space-y-2 border-t pt-4">
            {completedTodos.map((todo) => (
              <li key={todo.id} className="flex justify-between items-center p-3 border rounded-lg bg-slate-50">
                <span className="text-slate-500 line-through">{todo.title}</span>
                <button onClick={() => updateTodo(todo.id, { is_done: false })} className="text-blue-600 text-sm font-medium hover:underline">
                  復元
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}