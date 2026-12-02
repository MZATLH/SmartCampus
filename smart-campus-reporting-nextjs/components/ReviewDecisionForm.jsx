'use client';

import { useState } from 'react';
import Icon from './Icon';
import { reviewDecisionAction } from '@/app/actions/sarpras';

export default function ReviewDecisionForm({ reportId, parentTicket, canMerge }) {
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const submit = (action) => (event) => {
    if (action === 'merge' && !confirmed) {
      event.preventDefault();
      return;
    }
    setSubmitting(true);
  };

  return (
    <form action={reviewDecisionAction} className="space-y-4">
      <input type="hidden" name="report_id" value={reportId} />
      <div>
        <label htmlFor="note" className="label">
          Catatan keputusan
        </label>
        <textarea
          id="note"
          name="note"
          rows={3}
          maxLength={1000}
          className="input"
          placeholder="Catatan keputusan (opsional)"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="submit"
          name="action"
          value="merge"
          disabled={!canMerge || submitting}
          onClick={submit('merge')}
          className="btn-primary !py-3"
        >
          <Icon name="merge" className="h-4 w-4" /> Gabungkan ke {parentTicket || 'Laporan Induk'}
        </button>
        <button
          type="submit"
          name="action"
          value="reject"
          disabled={submitting}
          onClick={submit('reject')}
          className="btn-secondary !py-3"
        >
          <Icon name="check" className="h-4 w-4" /> Bukan Duplikat
        </button>
      </div>

      {canMerge && (
        <label className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(event) => setConfirmed(event.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-amber-300 text-amber-600 focus:ring-amber-500"
          />
          Saya sudah membandingkan foto dan deskripsi, dan yakin kedua laporan membahas
          kerusakan yang sama.
        </label>
      )}
    </form>
  );
}
