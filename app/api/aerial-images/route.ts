import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('aerial_images')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase error fetching aerial images:', error);
      return NextResponse.json({ 
        error: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code 
      }, { status: 500 });
    }

    return NextResponse.json(data ?? []);
  } catch (error: any) {
    console.error('Unexpected error in GET /api/aerial-images:', error);
    return NextResponse.json({ 
      error: 'Internal server error',
      message: error.message 
    }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: authData } = await supabase.auth.getUser();

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const name = formData.get('name') as string;
    const bounds = formData.get('bounds') as string;
    const isGeoreferenced = formData.get('isGeoreferenced') === 'true';

    if (!file || !name || !bounds) {
      return NextResponse.json({ error: 'File, name and bounds are required.' }, { status: 400 });
    }

    // Check file size (5GB limit)
    const maxSize = 5 * 1024 * 1024 * 1024; // 5GB in bytes
    if (file.size > maxSize) {
      return NextResponse.json({ error: 'File size exceeds 5GB limit.' }, { status: 400 });
    }

    // Upload file to Supabase Storage
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = `aerial-images/${fileName}`;

    console.log('Uploading file to storage:', { filePath, fileSize: file.size });

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('maps')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (uploadError) {
      console.error('Storage upload error:', uploadError);
      return NextResponse.json({ 
        error: 'Storage upload failed', 
        details: uploadError.message,
        hint: 'Make sure the "maps" storage bucket exists and has correct policies'
      }, { status: 500 });
    }

    console.log('File uploaded successfully:', uploadData);

    // Get public URL
    const { data: urlData } = supabase.storage
      .from('maps')
      .getPublicUrl(filePath);

    // Save metadata to database
    console.log('Saving metadata to database:', { name, fileSize: file.size, isGeoreferenced });

    const { data: imageData, error: dbError } = await supabase
      .from('aerial_images')
      .insert({
        name,
        file_path: urlData.publicUrl,
        file_size: file.size,
        bounds: JSON.parse(bounds),
        is_georeferenced: isGeoreferenced,
        uploaded_by: authData?.user?.id ?? null,
      })
      .select()
      .single();

    if (dbError) {
      console.error('Database insert error:', dbError);
      // Clean up uploaded file if database insert fails
      await supabase.storage.from('maps').remove([filePath]);
      return NextResponse.json({ 
        error: 'Database insert failed', 
        details: dbError.message,
        code: dbError.code,
        hint: 'Make sure the "aerial_images" table exists. Run: database/create-aerial-images-table.sql'
      }, { status: 500 });
    }

    console.log('Aerial image saved successfully:', imageData);
    return NextResponse.json(imageData, { status: 201 });
  } catch (error: any) {
    console.error('Unexpected error in POST /api/aerial-images:', error);
    return NextResponse.json({ 
      error: 'Internal server error', 
      details: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const supabase = await createClient();

  try {
    const body = await request.json();
    const { id, bounds, name } = body;

    if (!id) {
      return NextResponse.json({ error: 'Image id is required.' }, { status: 400 });
    }

    const updateData: any = {};
    if (bounds) updateData.bounds = bounds;
    if (name) updateData.name = name;

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: 'No fields to update.' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('aerial_images')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const supabase = await createClient();

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (!id) {
    return NextResponse.json({ error: 'Image id is required.' }, { status: 400 });
  }

  // Get image data first to delete file from storage
  const { data: imageData, error: fetchError } = await supabase
    .from('aerial_images')
    .select('file_path')
    .eq('id', id)
    .single();

  if (fetchError) {
    return NextResponse.json({ error: fetchError.message }, { status: 500 });
  }

  // Extract file path from URL
  const urlParts = imageData.file_path.split('/');
  const fileName = urlParts[urlParts.length - 1];
  const filePath = `aerial-images/${fileName}`;

  // Delete from storage
  await supabase.storage.from('maps').remove([filePath]);

  // Delete from database
  const { error } = await supabase
    .from('aerial_images')
    .delete()
    .eq('id', id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
