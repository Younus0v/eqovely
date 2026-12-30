import { useRef, useState } from 'react';
import { IconLoader, IconPlus, IconUpload, IconX } from '../../components/Icons';
import { MAX_PHOTOS } from '../../lib/constants';
import { uploadListingPhoto } from '../../lib/api';
import { extractStoragePath } from '../../lib/format';
import { toSafeImageUrl } from '../../lib/security';
import { supabase } from '../../lib/supabase';

export default function PhotoUploader({ userId, onChange }) {
  const [urls, setUrls] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef(null);
  const urlsRef = useRef(urls);
  urlsRef.current = urls;

  const uploadFiles = async (fileList) => {
    if (uploading) return;
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    if (!userId) {
      setUploadErr('Sign in to upload photos.');
      return;
    }

    const remainingSlots = MAX_PHOTOS - urlsRef.current.length;
    if (remainingSlots <= 0) {
      setUploadErr(`Maximum of ${MAX_PHOTOS} photos reached.`);
      return;
    }

    if (incoming.length > remainingSlots) {
      setUploadErr(`You can add ${remainingSlots} more photo${remainingSlots === 1 ? '' : 's'} (max ${MAX_PHOTOS}).`);
      return;
    }

    setUploading(true);
    setUploadErr(null);

    const uploaded = [];
    const failures = [];

    for (const file of incoming) {
      try {
        const publicUrl = await uploadListingPhoto(userId, file);
        const safeUrl = toSafeImageUrl(publicUrl);
        if (safeUrl) uploaded.push(safeUrl);
      } catch (err) {
        failures.push(`${file.name}: ${err.message || 'Upload failed'}`);
      }
    }

    if (failures.length > 0) {
      setUploadErr(failures.join(' · '));
    }

    if (uploaded.length > 0) {
      const combined = [...urlsRef.current, ...uploaded].slice(0, MAX_PHOTOS);
      urlsRef.current = combined;
      setUrls(combined);
      onChange(combined);
    }

    setUploading(false);
    if (inputRef.current) inputRef.current.value = '';
  };

  const removePhoto = (index) => {
    const removedUrl = urlsRef.current[index];
    const updated = urlsRef.current.filter((_, j) => j !== index);
    urlsRef.current = updated;
    setUrls(updated);
    onChange(updated);

    // Clean up discarded uncommitted photo from user's own folder so orphans don't accumulate
    if (removedUrl && userId) {
      const path = extractStoragePath(removedUrl, 'listing-photos');
      if (path && path.startsWith(`${userId}/`)) {
        supabase.storage.from('listing-photos').remove([path]).catch(() => {});
      }
    }
  };

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          uploadFiles(e.dataTransfer.files);
        }}
        className={`relative border-2 border-dashed rounded-xl p-5 text-center transition-colors ${
          isDragging
            ? 'border-[#111827] bg-[#F3F4F6]'
            : 'border-[#D1D5DB] hover:border-[#111827] hover:bg-[#F9FAFB]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          onChange={(e) => uploadFiles(e.target.files)}
          className="sr-only"
          id="listing-photo-input"
        />

        <div className="flex flex-col items-center gap-2">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-[#EEF1F4] text-[#596470]">
            <IconUpload className="w-5 h-5" />
          </div>
          {uploading ? (
            <div className="flex items-center gap-2 text-[#141619]">
              <IconLoader />
              <span className="text-[13px] font-medium">Uploading photos…</span>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="text-[13px] font-semibold text-[#111827] hover:text-[#374151]"
              >
                Drop photos here or <span className="underline">browse</span>
              </button>
              <p className="text-[12px] text-[#6B7280]">
                Up to {MAX_PHOTOS} photos · Auto-optimized for fast loading · JPG, PNG, WEBP, GIF
              </p>
            </>
          )}
        </div>
      </div>

      {uploadErr && (
        <p role="alert" className="text-[12px] text-[#DC2626]">
          {uploadErr}
        </p>
      )}

      {urls.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {urls.map((url, i) => (
            <div key={url} className="relative rounded-lg overflow-hidden h-24 bg-[#EEF1F4] border border-[#DDE2E7]">
              <img src={url} alt={`Uploaded item ${i + 1}`} className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => removePhoto(i)}
                aria-label={`Remove photo ${i + 1}`}
                className="absolute top-1.5 right-1.5 w-6 h-6 bg-[#141619]/80 text-white rounded-md flex items-center justify-center hover:bg-[#DC2626] transition-colors"
              >
                <IconX className="w-3 h-3" />
              </button>
              {i === 0 && (
                <span className="absolute bottom-1.5 left-1.5 bg-[#111827] text-white text-[9.5px] font-semibold px-1.5 py-0.5 rounded">
                  Cover
                </span>
              )}
            </div>
          ))}
          {urls.length < MAX_PHOTOS && (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              aria-label="Add another photo"
              className="h-24 border-2 border-dashed border-[#DDE2E7] hover:border-[#141619] rounded-lg flex items-center justify-center text-[#596470] hover:text-[#141619] transition-colors"
            >
              <IconPlus />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
