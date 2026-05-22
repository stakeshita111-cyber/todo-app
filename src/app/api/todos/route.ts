import { createClient } from '../../../utils/supabase/server';
import { NextResponse } from 'next/server';

export async function GET() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('todos')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const { title, comment, due_date } = await request.json();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('todos')
    .insert([{ title, is_done: false, comment, due_date }])
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function PATCH(request: Request) {
  const { id, title, is_done, comment, due_date } = await request.json();
  const supabase = await createClient();
  
  const updateData: { title?: string; is_done?: boolean; comment?: string | null; due_date?: string | null } = {};
  if (title !== undefined) updateData.title = title;
  if (is_done !== undefined) updateData.is_done = is_done;
  if (comment !== undefined) updateData.comment = comment;
  if (due_date !== undefined) updateData.due_date = due_date;

  const { data, error } = await supabase
    .from('todos')
    .update(updateData)
    .eq('id', id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function DELETE(request: Request) {
  const { id } = await request.json();
  const supabase = await createClient();
  const { error } = await supabase
    .from('todos')
    .delete()
    .eq('id', id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
