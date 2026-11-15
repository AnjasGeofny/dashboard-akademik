import { useState } from "react";
import { useNavigate } from "react-router-dom";
import useApi from "../hooks/useApi";
import ApiState from "./ApiState";
import DataTable from "./tables/DataTable";
import StatusBadge from "./tables/StatusBadge";
import { numberLabel } from "../utils/metrics";
const columns = [
  { key: "name", label: "Nama Siswa" },
  { key: "class_name", label: "Kelas" },
  { key: "average_score", label: "Rata-rata", render: numberLabel },
  {
    key: "attendance_percentage",
    label: "Kehadiran",
    render: (v) => (v === null ? "Belum tersedia" : `${numberLabel(v)}%`),
  },
  {
    key: "status",
    label: "Status",
    render: (v) => <StatusBadge status={v} />,
    sortable: false,
  },
];
export default function AcademicStudentTable({ query, emptyMessage }) {
  const [page, setPage] = useState(1),
    [sort, setSort] = useState({ key: "name", direction: "asc" }),
    navigate = useNavigate();
  const result = useApi(
    `/analytics/students?${query}&limit=10&page=${page}&sort=${sort.key}&order=${sort.direction}`,
  );
  return (
    <ApiState {...result} retry={result.reload}>
      {result.data && (
        <>
          <p className="mb-3 text-xs text-text-secondary">
            {result.data.total} siswa
          </p>
          <DataTable
            columns={columns}
            data={result.data.data}
            page={page}
            onPage={setPage}
            total={result.data.total}
            sort={sort}
            onSort={(s) => {
              setSort(s);
              setPage(1);
            }}
            onRowClick={(s) => navigate(`/students/${s.student_id}`)}
            emptyMessage={emptyMessage}
          />
        </>
      )}
    </ApiState>
  );
}
