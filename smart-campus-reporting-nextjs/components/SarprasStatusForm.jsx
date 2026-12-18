'use client';

import { useEffect, useState } from 'react';
import Icon from './Icon';
import { statusAction } from '@/app/actions/sarpras';

export default function SarprasStatusForm({
  reportId,
  currentStatus,
  nextStatuses,
  maxPhotoMb,
}) {
  const [status, setStatus] = useState(
    nextStatuses.length === 1 && nextStatuses[0].value === 'selesai' ? 'selesai' : '',
  );
  const [note, setNote] = useState('');
  const [preview, setPreview] = useState('');
  const [fileName, setFileName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isCompleting = status === 'selesai';

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const onPhotoChange = (event) => {
    const file = event.target.files?.[0];
    if (preview) URL.revokeObjectURL(preview);
    if (!file) {
      setPreview('');
      setFileName('');
      return;
    }
    setFileName(file.name);
    setPreview(URL.createObjectURL(file));
  };

  return (
    <form
      method="POST"
      action={statusAction}
      encType="multipart/form-data"
      onSubmit={() => setSubmitting(true)}
      className={`space-y-3 ${currentStatus === 'pending' ? 'border-t border-slate-100 pt-5' : ''}`}
    >
      <input type="hidden" name="report_id" value={reportId} />

      <div>
        <label htmlFor="status" className="label">
          Ubah status
        </label>
        <select
          id="status"
          name="status"
          className="input"
          required
          value={status}
          onChange={(event) => {
            const next = event.target.value;
            setStatus(next);
            if (next !== 'selesai') {
              if (preview) URL.revokeObjectURL(preview);
              setPreview('');
              setFileName('');
            }
          }}
        >
          <option value="">Pilih status tujuan…</option>
          {nextStatuses.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="note" className="label">
            Catatan petugas{' '}
            {isCompleting ? (
              <span className="text-rose-500">*</span>
            ) : (
              <span className="text-xs font-normal text-slate-400">(opsional)</span>
            )}
          </label>
          <span className="mb-1.5 text-xs text-slate-400">{note.length}/1000</span>
        </div>
        <textarea
          id="note"
          name="note"
          rows={3}
          maxLength={1000}
          required={isCompleting}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className="input"
          placeholder={
            isCompleting
              ? 'Jelaskan tindakan perbaikan yang telah dilakukan…'
              : 'Catatan penanganan petugas (opsional)'
          }
        />
      </div>

      {isCompleting && (
        <div>
          <label htmlFor="completion_photo" className="label">
            Foto bukti penyelesaian <span className="text-rose-500">*</span>
          </label>
          <label
            htmlFor="completion_photo"
            className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center transition hover:border-indigo-400 hover:bg-indigo-50/40"
          >
            <Icon name="photo" className="h-5 w-5 text-indigo-600" />
            <span className="text-xs font-semibold text-slate-700">
              {fileName || 'Pilih foto bukti penyelesaian'}
            </span>
            <span className="text-[11px] text-slate-400">
              JPG, PNG, atau WEBP. Maksimal {maxPhotoMb} MB.
            </span>
            <input
              id="completion_photo"
              name="completion_photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              required
              onChange={onPhotoChange}
            />
          </label>
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={preview}
              alt="Pratinjau foto bukti penyelesaian"
              className="mt-2.5 max-h-48 w-full rounded-xl border border-slate-200 object-cover"
            />
          )}
          <p className="mt-1.5 text-[11px] text-slate-500">
            Status Selesai wajib disertai catatan petugas dan foto bukti hasil perbaikan.
          </p>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className={`${isCompleting ? 'btn-success' : 'btn-primary'} w-full`}
      >
        {submitting ? 'Menyimpan…' : isCompleting ? 'Selesaikan Laporan' : 'Perbarui Status'}
      </button>
    </form>
  );
}
