'use client';

import { useState } from 'react';
import Icon from './Icon';
import { createReportAction } from '@/app/actions/reports';

export default function CreateReportForm({ groups, facilityTypes = [], idempotencyKey, maxPhotoMb }) {
  const [facilityId, setFacilityId] = useState('');
  const [customRoom, setCustomRoom] = useState('');
  const [customFacilityType, setCustomFacilityType] = useState('');
  const [customFacilityName, setCustomFacilityName] = useState('');
  const [description, setDescription] = useState('');
  const [preview, setPreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fileName, setFileName] = useState('');

  const isOtherRoom = facilityId === '__other__';

  const onFacilityChange = (event) => {
    const next = event.target.value;
    setFacilityId(next);
    if (next !== '__other__') {
      setCustomRoom('');
      setCustomFacilityType('');
      setCustomFacilityName('');
    }
  };

  const onPhotoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      setPreview('');
      setFileName('');
      return;
    }
    setFileName(file.name);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(file));
  };

  return (
    <form
      method="POST"
      action={createReportAction}
      encType="multipart/form-data"
      className="card"
      id="report-form"
      onSubmit={() => setSubmitting(true)}
    >
      <input type="hidden" name="idempotency_key" value={idempotencyKey} />

      <div className="card-header">
        <h2 className="font-semibold text-slate-900">Formulir laporan</h2>
      </div>

      <div className="card-body space-y-5">
        <div>
          <label htmlFor="facility_id" className="label">
            Fasilitas <span className="text-rose-500">*</span>
          </label>
          <select
            id="facility_id"
            name="facility_id"
            className="input"
            required
            value={facilityId}
            onChange={onFacilityChange}
          >
            <option value="">Pilih fasilitas</option>
            {groups.map((group) => (
              <optgroup key={group.name} label={group.name}>
                {group.items.map((facility) => (
                  <option key={facility.id} value={facility.id}>
                    {facility.name} — {facility.location?.name} ({facility.location?.building})
                  </option>
                ))}
              </optgroup>
            ))}
            <optgroup label="Lainnya">
              <option value="__other__">Lainnya — Ruangan tidak ada di daftar</option>
            </optgroup>
          </select>
        </div>

        {isOtherRoom && (
          <div className="space-y-4 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
            <div>
              <label htmlFor="custom_room" className="label">
                Nama ruangan / lokasi <span className="text-rose-500">*</span>
              </label>
              <input
                id="custom_room"
                name="custom_room"
                type="text"
                maxLength={120}
                className="input"
                required
                value={customRoom}
                onChange={(event) => setCustomRoom(event.target.value)}
                placeholder="mis. Ruang 1.5 Gedung D / Koridor Lantai 3"
              />
              <p className="mt-1 text-xs text-slate-500">
                Ruangan yang dimasukkan tidak disimpan ke daftar pilihan dropdown.
              </p>
            </div>

            <div>
              <label htmlFor="custom_facility_type" className="label">
                Jenis fasilitas <span className="text-rose-500">*</span>
              </label>
              <select
                id="custom_facility_type"
                name="custom_facility_type"
                className="input"
                required
                value={customFacilityType}
                onChange={(event) => {
                  const next = event.target.value;
                  setCustomFacilityType(next);
                  if (next !== '__custom_facility__') setCustomFacilityName('');
                }}
              >
                <option value="">Pilih jenis fasilitas</option>
                {facilityTypes.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
                <option value="__custom_facility__">Lainnya (ketik nama fasilitas)</option>
              </select>
            </div>

            {customFacilityType === '__custom_facility__' && (
              <div>
                <label htmlFor="custom_facility_name" className="label">
                  Nama fasilitas <span className="text-rose-500">*</span>
                </label>
                <input
                  id="custom_facility_name"
                  name="custom_facility_name"
                  type="text"
                  maxLength={150}
                  className="input"
                  required
                  value={customFacilityName}
                  onChange={(event) => setCustomFacilityName(event.target.value)}
                  placeholder="mis. Kipas Angin / Dispenser / Stop Kontak"
                />
              </div>
            )}
          </div>
        )}

        <div>
          <label htmlFor="location_detail" className="label">
            Detail lokasi <span className="text-rose-500">*</span>
          </label>
          <input
            id="location_detail"
            name="location_detail"
            type="text"
            maxLength={255}
            className="input"
            required
            placeholder={
              isOtherRoom
                ? 'mis. Pojok kanan dekat pintu masuk / dekat jendela'
                : 'mis. Lantai 2, dekat lift sayap timur'
            }
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="description" className="label">
              Deskripsi kerusakan <span className="text-rose-500">*</span>
            </label>
            <span className="mb-1.5 text-xs text-slate-400">{description.length}/1000</span>
          </div>
          <textarea
            id="description"
            name="description"
            rows={6}
            maxLength={1000}
            required
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className="input"
            placeholder="Jelaskan kerusakan, dampaknya, dan sejak kapan terjadi."
          />
        </div>

        <div>
          <label htmlFor="photo" className="label">
            Foto bukti <span className="text-rose-500">*</span>
          </label>
          <label
            htmlFor="photo"
            className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-7 text-center transition hover:border-indigo-400 hover:bg-indigo-50/40"
          >
            <Icon name="photo" className="h-5 w-5 text-indigo-600" />
            <span className="text-sm font-semibold text-slate-700">
              {fileName || 'Pilih foto'}
            </span>
            <span className="text-xs text-slate-400">
              JPG, PNG, atau WEBP. Maksimal {maxPhotoMb} MB.
            </span>
            <input
              id="photo"
              name="photo"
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
              alt="Pratinjau foto"
              className="mt-3 max-h-64 w-full rounded-xl border border-slate-200 object-cover"
            />
          )}
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-5 py-4">
        <a href="/pelapor/reports" className="btn-ghost btn-sm">
          Batal
        </a>
        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting ? 'Memeriksa laporan…' : 'Kirim Laporan'}{' '}
          {!submitting && <Icon name="arrow-right" className="h-4 w-4" />}
        </button>
      </div>
    </form>
  );
}
