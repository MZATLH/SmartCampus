import PageShell from '@/components/PageShell';
import Pagination from '@/components/Pagination';
import ConfirmSubmitButton from '@/components/ConfirmSubmitButton';
import { requireUser } from '@/lib/auth';
import { getCategories, getFacilities, getLocations } from '@/lib/data';
import {
  createCategoryAction,
  createFacilityAction,
  createLocationAction,
  deleteCategoryAction,
  deleteFacilityAction,
  deleteLocationAction,
  updateCategoryAction,
  updateFacilityAction,
  updateLocationAction,
} from '@/app/actions/admin';

export const metadata = { title: 'Master Data' };

export default async function MasterDataPage({ searchParams }) {
  await requireUser('superadmin');
  const params = (await searchParams) || {};
  const page = Math.max(1, Number(params.page || 1));

  const [categories, locations, facilities] = await Promise.all([
    getCategories(),
    getLocations(),
    getFacilities(),
  ]);

  const categoryCounts = {};
  const locationCounts = {};
  for (const facility of facilities) {
    categoryCounts[facility.category_id] = (categoryCounts[facility.category_id] || 0) + 1;
    locationCounts[facility.location_id] = (locationCounts[facility.location_id] || 0) + 1;
  }

  const perPage = 15;
  const total = facilities.length;
  const visible = facilities.slice((page - 1) * perPage, page * perPage);

  return (
    <PageShell
      title="Master Data"
      subtitle="Kategori, lokasi, dan fasilitas kampus"
      success={params.success}
      error={params.error}
    >
      <div className="space-y-6">
        <div className="grid gap-6 xl:grid-cols-2">
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="font-semibold text-slate-900">Kategori fasilitas</h2>
                <p className="text-xs text-slate-500">{categories.length} kategori</p>
              </div>
            </div>
            <div className="card-body">
              <form action={createCategoryAction} className="flex gap-2">
                <input
                  name="name"
                  type="text"
                  className="input"
                  placeholder="Nama kategori baru"
                  required
                />
                <button type="submit" className="btn-primary shrink-0">
                  Tambah
                </button>
              </form>

              <ul className="mt-4 divide-y divide-slate-100">
                {categories.map((category) => (
                  <li key={category.id} className="py-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{category.name}</p>
                        <p className="text-xs text-slate-400">
                          {categoryCounts[category.id] || 0} fasilitas
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <details className="relative">
                          <summary className="btn-ghost btn-sm cursor-pointer list-none">
                            Edit
                          </summary>
                          <form
                            action={updateCategoryAction}
                            className="absolute right-0 z-10 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-xl"
                          >
                            <input type="hidden" name="category_id" value={category.id} />
                            <label className="label" htmlFor={`cat-${category.id}`}>
                              Nama kategori
                            </label>
                            <input
                              id={`cat-${category.id}`}
                              name="name"
                              type="text"
                              defaultValue={category.name}
                              className="input"
                              required
                            />
                            <button type="submit" className="btn-primary btn-sm mt-2 w-full">
                              Simpan
                            </button>
                          </form>
                        </details>
                        <form action={deleteCategoryAction}>
                          <input type="hidden" name="category_id" value={category.id} />
                          <ConfirmSubmitButton
                            message={`Hapus kategori ${category.name}?`}
                            className="btn-ghost btn-sm !text-rose-600"
                          >
                            Hapus
                          </ConfirmSubmitButton>
                        </form>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="font-semibold text-slate-900">Lokasi</h2>
                <p className="text-xs text-slate-500">{locations.length} lokasi</p>
              </div>
            </div>
            <div className="card-body">
              <form
                action={createLocationAction}
                className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
              >
                <input name="name" type="text" className="input" placeholder="Nama lokasi" required />
                <input name="building" type="text" className="input" placeholder="Gedung" required />
                <button type="submit" className="btn-primary">
                  Tambah
                </button>
              </form>

              <ul className="mt-4 divide-y divide-slate-100">
                {locations.map((location) => (
                  <li key={location.id} className="py-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{location.name}</p>
                        <p className="text-xs text-slate-400">
                          {location.building} · {locationCounts[location.id] || 0} fasilitas
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <details className="relative">
                          <summary className="btn-ghost btn-sm cursor-pointer list-none">
                            Edit
                          </summary>
                          <form
                            action={updateLocationAction}
                            className="absolute right-0 z-10 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-xl"
                          >
                            <input type="hidden" name="location_id" value={location.id} />
                            <label className="label" htmlFor={`loc-${location.id}`}>
                              Nama lokasi
                            </label>
                            <input
                              id={`loc-${location.id}`}
                              name="name"
                              type="text"
                              defaultValue={location.name}
                              className="input"
                              required
                            />
                            <label className="label mt-2" htmlFor={`building-${location.id}`}>
                              Gedung
                            </label>
                            <input
                              id={`building-${location.id}`}
                              name="building"
                              type="text"
                              defaultValue={location.building}
                              className="input"
                              required
                            />
                            <button type="submit" className="btn-primary btn-sm mt-2 w-full">
                              Simpan
                            </button>
                          </form>
                        </details>
                        <form action={deleteLocationAction}>
                          <input type="hidden" name="location_id" value={location.id} />
                          <ConfirmSubmitButton
                            message={`Hapus lokasi ${location.name}?`}
                            className="btn-ghost btn-sm !text-rose-600"
                          >
                            Hapus
                          </ConfirmSubmitButton>
                        </form>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="font-semibold text-slate-900">Fasilitas</h2>
              <p className="text-xs text-slate-500">{total} fasilitas terdaftar</p>
            </div>
          </div>

          <div className="card-body border-b border-slate-100">
            <form
              action={createFacilityAction}
              className="grid gap-2 md:grid-cols-2 xl:grid-cols-5"
            >
              <select name="category_id" className="input" required defaultValue="">
                <option value="">Kategori…</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              <select name="location_id" className="input" required defaultValue="">
                <option value="">Lokasi…</option>
                {locations.map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.name}
                  </option>
                ))}
              </select>
              <input name="name" type="text" className="input" placeholder="Nama fasilitas" required />
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input
                  type="checkbox"
                  name="is_active"
                  value="1"
                  defaultChecked
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                Aktif
              </label>
              <button type="submit" className="btn-primary">
                Tambah Fasilitas
              </button>
            </form>
          </div>

          <div className="table-wrap">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Fasilitas</th>
                  <th>Kategori</th>
                  <th>Lokasi</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visible.map((facility) => (
                  <tr key={facility.id} className="hover:bg-slate-50">
                    <td className="font-semibold text-slate-800">{facility.name}</td>
                    <td className="text-sm text-slate-600">{facility.category?.name}</td>
                    <td className="text-sm text-slate-600">
                      {facility.location?.name}{' '}
                      <span className="text-xs text-slate-400">
                        ({facility.location?.building})
                      </span>
                    </td>
                    <td>
                      {facility.is_active ? (
                        <span className="badge bg-emerald-100 text-emerald-700 ring-emerald-200">
                          Aktif
                        </span>
                      ) : (
                        <span className="badge bg-slate-100 text-slate-600 ring-slate-200">
                          Nonaktif
                        </span>
                      )}
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        <details className="relative">
                          <summary className="btn-ghost btn-sm cursor-pointer list-none">
                            Edit
                          </summary>
                          <form
                            action={updateFacilityAction}
                            className="absolute right-0 z-10 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-3 text-left shadow-xl"
                          >
                            <input type="hidden" name="facility_id" value={facility.id} />
                            <label className="label" htmlFor={`fac-cat-${facility.id}`}>
                              Kategori
                            </label>
                            <select
                              id={`fac-cat-${facility.id}`}
                              name="category_id"
                              className="input"
                              defaultValue={facility.category_id}
                              required
                            >
                              {categories.map((category) => (
                                <option key={category.id} value={category.id}>
                                  {category.name}
                                </option>
                              ))}
                            </select>
                            <label className="label mt-2" htmlFor={`fac-loc-${facility.id}`}>
                              Lokasi
                            </label>
                            <select
                              id={`fac-loc-${facility.id}`}
                              name="location_id"
                              className="input"
                              defaultValue={facility.location_id}
                              required
                            >
                              {locations.map((location) => (
                                <option key={location.id} value={location.id}>
                                  {location.name}
                                </option>
                              ))}
                            </select>
                            <label className="label mt-2" htmlFor={`fac-name-${facility.id}`}>
                              Nama fasilitas
                            </label>
                            <input
                              id={`fac-name-${facility.id}`}
                              name="name"
                              type="text"
                              defaultValue={facility.name}
                              className="input"
                              required
                            />
                            <label className="mt-2 flex items-center gap-2 text-sm text-slate-600">
                              <input
                                type="checkbox"
                                name="is_active"
                                value="1"
                                defaultChecked={facility.is_active}
                                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                              />
                              Aktif
                            </label>
                            <button type="submit" className="btn-primary btn-sm mt-2 w-full">
                              Simpan
                            </button>
                          </form>
                        </details>
                        <form action={deleteFacilityAction}>
                          <input type="hidden" name="facility_id" value={facility.id} />
                          <ConfirmSubmitButton
                            message={`Hapus fasilitas ${facility.name}?`}
                            className="btn-ghost btn-sm !text-rose-600"
                          >
                            Hapus
                          </ConfirmSubmitButton>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="border-t border-slate-100 px-5 py-4">
            <Pagination
              page={page}
              total={total}
              perPage={perPage}
              basePath="/superadmin/master"
            />
          </div>
        </div>
      </div>
    </PageShell>
  );
}
