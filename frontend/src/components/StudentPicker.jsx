import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import useApi from "../hooks/useApi";
import ApiState from "./ApiState";
import ServerTable from "./ServerTable";
export default function StudentPicker({ onSelect }) {
  const { user } = useAuth(),
    [search, setSearch] = useState(""),
    [page, setPage] = useState(1);
  const result = useApi(
    user.role !== "student"
      ? `/students?search=${encodeURIComponent(search)}&page=${page}`
      : null,
  );
  return (
    <section className="space-y-4">
      <label className="block max-w-md text-sm">
        Cari nama siswa
        <input
          type="search"
          className="field"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </label>
      <ApiState {...result} retry={result.reload}>
        {result.data && (
          <ServerTable
            rows={result.data.data}
            columns={[
              { key: "nis", label: "NIS" },
              { key: "name", label: "Nama siswa" },
              { key: "status", label: "Status" },
            ]}
            page={page}
            total={result.data.total}
            onPage={setPage}
            onSelect={onSelect}
          />
        )}
      </ApiState>
    </section>
  );
}
