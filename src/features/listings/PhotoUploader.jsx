import { useRef, useState } from 'react';
import { IconLoader, IconPlus, IconUpload, IconX } from '../../components/Icons';
import { MAX_PHOTOS } from '../../lib/constants';
import { uploadListingPhoto } from '../../lib/api';
import { toSafeImageUrl } from '../../lib/security';

export default function PhotoUploader({ userId, onChange }) {
  const [urls, setUrls] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef(null);

  const uploadFiles = async (fileList) => {
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    if (!userId) {
      setUploadErr('Please sign in to upload photos.');
      return;
    }

    const remainingSlots = MAX_PHOTOS - urls.length;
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
      const combined = [...urls, ...uploaded].slice(0, MAX_PHOTOS);
      setUrls(combined);
      onChange(combined);
    }

    setUploading(false);
    if (inputRef.current) inputRef.current.value = '';
  };

  const removePhoto = (index) => {
    const updated = urls.filter((_, j) => j !== index);
    setUrls(updated);
    onChange(updated);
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
        className={`relative border-2 border-dashed rounded-2xl p-6 text-center transition-all ${
          isDragging
            ? 'border-blue-500 bg-blue-50'
            : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50'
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

        <div className="flex flex-col items-center gap-2.5">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-slate-100 text-slate-500">
            <IconUpload className="w-5 h-5" />
          </div>
          {uploading ? (
            <div className="flex items-center gap-2 text-blue-600">
              <IconLoader />
              <span className="text-[13px] font-medium">Uploading photos…</span>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="text-[14px] font-semibold text-slate-700 hover:text-blue-600"
              >
                Drop photos here or <span className="text-blue-600 underline">browse</span>
              </button>
              <p className="text-[12px] text-slate-400">
                Up to {MAX_PHOTOS} photos · JPG, PNG, WEBP, GIF · Max 5 MB each
              </p>
            </>
          )}
        </div>
      </div>

      {uploadErr && (
        <p role="alert" className="text-[12px] text-red-600">
          {uploadErr}
        </p>
      )}

      {urls.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {urls.map((url, i) => (
            <div key={url} className="relative rounded-xl overflow-hidden h-24 bg-slate-100 border border-slate-200">
              <img src={url} alt={`Uploaded item ${i + 1}`} className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => removePhoto(i)}
                aria-label={`Remove photo ${i + 1}`}
                className="absolute top-1.5 right-1.5 w-6 h-6 bg-slate-900/75 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-all"
              >
                <IconX className="w-3 h-3" />
              </button>
              {i === 0 && (
                <span className="absolute bottom-1.5 left-1.5 bg-blue-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md">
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
              className="h-24 border-2 border-dashed border-slate-200 hover:border-blue-400 rounded-xl flex items-center justify-center text-slate-400 hover:text-blue-500 transition-all"
            >
              <IconPlus />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
