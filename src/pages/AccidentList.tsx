import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAccidents, formatAccidentId, type Accident } from "../store";

const PAGE_SIZE = 10;

export default function AccidentList() {
  const [items, setItems] = useState<Accident[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  useEffect(() => {
    let active = true;
    getAccidents()
      .then((list) => active && setItems(list))
      .catch((error: unknown) => {
        if (active)
          setLoadError(
            error instanceof Error ? error.message : "Unable to load accidents.",
          );
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);
  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const hasInvalidDateRange = Boolean(fromDate && toDate && fromDate > toDate);
  const searchTerm = search.trim().toLowerCase();
  const filteredItems = hasInvalidDateRange
    ? []
    : items.filter((accident) => {
        const searchableText = [
          formatAccidentId(accident.recordNumber),
          accident.date,
          accident.time,
          accident.firstName,
          accident.surname,
          accident.accidentPersonRole,
          accident.fillerFirstName,
          accident.fillerSurname,
          accident.location,
        ]
          .join(" ")
          .toLowerCase();

        return (
          searchableText.includes(searchTerm) &&
          (!fromDate || accident.date >= fromDate) &&
          (!toDate || accident.date <= toDate)
        );
      });
  const totalPages = Math.ceil(filteredItems.length / PAGE_SIZE);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pageItems = filteredItems.slice(pageStart, pageStart + PAGE_SIZE);
  const firstVisiblePage = Math.max(
    1,
    Math.min(currentPage - 2, totalPages - 4),
  );
  const visiblePages = Array.from(
    { length: Math.min(totalPages, 5) },
    (_, index) => firstVisiblePage + index,
  );

  return (
    <div>
      <div className="flex flex-col gap-4 border-b border-divider pb-4 mb-6 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-3xl sm:text-4xl font-bold text-heading-text">
          Accident Reporting Log
        </h1>
        <Link
          to="/new"
          className="inline-flex items-center justify-center rounded-lg bg-brand px-5 py-3 font-bold text-white shadow-sm transition hover:bg-brand-hover focus:outline-none focus:ring-2 focus:ring-brand/30"
        >
          + Log an Accident
        </Link>
      </div>

      <div className="mb-5 grid gap-4 rounded-xl border border-divider bg-white p-4 sm:grid-cols-2 lg:grid-cols-3">
        <label className="flex flex-col gap-1.5 text-sm font-semibold text-heading-text">
          <span>Search accidents</span>
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setCurrentPage(1);
            }}
            placeholder="ID, name, reporter or address"
            className="block w-full rounded-lg border border-field-border bg-field p-2.5 text-sm font-normal text-heading-text shadow-sm outline-none transition placeholder:text-placeholder focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold text-heading-text">
          <span>From date</span>
          <input
            type="date"
            value={fromDate}
            onChange={(event) => {
              setFromDate(event.target.value);
              setCurrentPage(1);
            }}
            className="block w-full rounded-lg border border-field-border bg-field p-2.5 text-sm font-normal text-heading-text shadow-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold text-heading-text">
          <span>To date</span>
          <input
            type="date"
            value={toDate}
            onChange={(event) => {
              setToDate(event.target.value);
              setCurrentPage(1);
            }}
            className="block w-full rounded-lg border border-field-border bg-field p-2.5 text-sm font-normal text-heading-text shadow-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        </label>
        {hasInvalidDateRange && (
          <p role="alert" className="text-sm text-red-700 sm:col-span-2 lg:col-span-3">
            The from date must be on or before the to date.
          </p>
        )}
      </div>

      {loading ? (
        <p className="text-muted-text">Loading accidents...</p>
      ) : loadError ? (
        <p role="alert" className="text-red-700">{loadError}</p>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-divider bg-white px-6 py-12 text-center">
          <p className="text-muted-text">No accidents recorded.</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-xl border border-divider bg-white px-6 py-12 text-center">
          <p className="text-muted-text">
            No accidents match your search or date range.
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-divider bg-white">
            <table className="w-full text-left text-[15px]">
              <thead className="border-b border-divider bg-field text-sm text-heading-text">
                <tr>
                  <th className="px-4 py-3 font-semibold">ID</th>
                  <th className="px-4 py-3 font-semibold">Date &amp; time</th>
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Person involved</th>
                  <th className="px-4 py-3 font-semibold">Reported by</th>
                  <th className="px-4 py-3 font-semibold">Address</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map((a) => (
                  <tr
                    key={a.id}
                    className="border-t border-divider text-heading-text transition-colors hover:bg-field/60"
                  >
                    <td className="px-4 py-4 whitespace-nowrap font-semibold">
                      {formatAccidentId(a.recordNumber)}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      {a.date} {a.time}
                    </td>
                    <td className="px-4 py-4">
                      {[a.firstName, a.surname].filter(Boolean).join(" ")}
                    </td>
                    <td className="px-4 py-4">
                      {[a.firstName, a.surname].filter(Boolean).join(" ")}
                    </td>
                    <td className="px-4 py-4">
                      {[a.fillerFirstName, a.fillerSurname]
                        .filter(Boolean)
                        .join(" ")}
                    </td>
                    <td className="px-4 py-4">{a.location}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-right">
                      <Link
                        to={`/edit/${a.id}`}
                        className="inline-flex rounded-lg border border-field-border px-3 py-2 font-semibold text-heading-text transition hover:bg-field-hover"
                      >
                        Edit
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-text" aria-live="polite">
              Showing {pageStart + 1}–
              {Math.min(pageStart + PAGE_SIZE, filteredItems.length)} of{" "}
              {filteredItems.length} accidents
            </p>
            {totalPages > 1 && (
              <nav
                aria-label="Accident log pagination"
                className="flex flex-wrap items-center gap-2"
              >
                <button
                  type="button"
                  onClick={() => setCurrentPage((page) => page - 1)}
                  disabled={currentPage === 1}
                  className="rounded-lg border border-field-border px-3 py-2 text-sm font-semibold text-heading-text transition hover:bg-field-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Previous
                </button>
                {visiblePages.map((page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setCurrentPage(page)}
                    aria-current={currentPage === page ? "page" : undefined}
                    className={`rounded-lg border px-3 py-2 text-sm font-semibold transition ${
                      currentPage === page
                        ? "border-brand bg-brand text-white"
                        : "border-field-border text-heading-text hover:bg-field-hover"
                    }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setCurrentPage((page) => page + 1)}
                  disabled={currentPage === totalPages}
                  className="rounded-lg border border-field-border px-3 py-2 text-sm font-semibold text-heading-text transition hover:bg-field-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                </button>
              </nav>
            )}
          </div>
        </>
      )}
    </div>
  );
}
