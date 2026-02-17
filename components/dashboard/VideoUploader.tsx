'use client';

import { useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { v4 as uuidv4 } from 'uuid';
import { toast } from 'react-hot-toast';
import { useDropzone } from 'react-dropzone';

type Shop = { id: string; name: string };
type Props = {
  shops: Shop[];
  onUploadSuccess: () => void;
};

export function VideoUploader({ shops, onUploadSuccess }: Props) {
  const supabase = createClientComponentClient();
  const [selectedShop, setSelectedShop] = useState<string>(shops[0]?.id || '');
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [uploading, setUploading] = useState(false);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { 'video/*': [] },
    onDrop: (files) => setFile(files[0] || null),
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedShop) {
      toast.error('Veuillez choisir une boutique.');
      return;
    }
    if (!file) {
      toast.error('Veuillez sélectionner un fichier vidéo.');
      return;
    }
    setUploading(true);

    const ext = file.name.split('.').pop();
    const filename = `${slug || uuidv4()}.${ext}`;
    // ** pas de slash en début de chemin **
    const path = `${selectedShop}/${filename}`;

    // 1) Upload dans le storage
    const { error: upErr } = await supabase.storage
  .from('videos')
  .upload(path, file, { cacheControl: '3600', upsert: false });

if (upErr) {
  console.error('Upload failed:', upErr)
  toast.error('Échec upload : ' + upErr.message)
  setUploading(false)
  return
}



    // 2) Insertion en base
    const { error: dbErr } = await supabase.from('videos').insert({
      shop_id: selectedShop,
      title,
      slug: slug || filename.replace(`.${ext}`, ''),
      storage_path: path,
    });

    if (dbErr) {
      toast.error('Échec enregistrement : ' + dbErr.message);
    } else {
      toast.success('Vidéo uploadée !');
      onUploadSuccess();
    }

    setUploading(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block font-medium">Boutique</label>
        <select
          value={selectedShop}
          onChange={(e) => setSelectedShop(e.target.value)}
          className="mt-1 w-full border rounded p-2"
          required
        >
          {shops.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block font-medium">Titre</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="mt-1 w-full border rounded p-2"
          required
        />
      </div>

      <div>
        <label className="block font-medium">Slug (URL)</label>
        <input
          type="text"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          className="mt-1 w-full border rounded p-2"
          placeholder="mon-video-superbe"
        />
      </div>

      <div>
        <label className="block font-medium mb-1">Fichier vidéo</label>
        <div
          {...getRootProps()}
          className={`border-dashed border-2 p-6 text-center rounded cursor-pointer ${
            isDragActive ? 'border-green-500 bg-green-50' : 'border-gray-300'
          }`}
        >
          <input {...getInputProps()} />
          {file ? file.name : 'Glissez-déposez ou cliquez pour choisir un fichier'}
        </div>
      </div>

      <button
        type="submit"
        disabled={uploading}
        className="w-full px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50"
      >
        {uploading ? 'Uploading…' : 'Uploader la vidéo'}
      </button>
    </form>
  );
}
