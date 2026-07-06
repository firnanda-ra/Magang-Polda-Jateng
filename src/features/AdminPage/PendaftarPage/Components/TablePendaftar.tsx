import { useEffect, useState, useMemo } from "react";
import { toast } from "sonner";
import {
Dialog,
DialogContent,
DialogHeader,
DialogTitle,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

import {
Table,
TableBody,
TableCell,
TableHead,
TableHeader,
TableRow,
} from "@/components/ui/table";

import { CheckSquare, CheckCheck, XCircle, Trash2, Eye } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface Anggota {
nama: string;
email?: string;
nim?: string;
universitas?: string;
jurusan?: string;
berkas_cv?: string;
proposal_magang?: string;
surat_pengantar?: string;
}

interface Mahasiswa {
id: number;
nama: string;
universitas: string;
jurusan: string;
divisi: string;
tipe: string;
status: string;
created_at: string;

berkas_cv?: string;
proposal_magang?: string;
surat_pengantar?: string;

anggota?: Anggota[];

user: {
name: string;
email: string;
};
}

interface Props {
startDate?: string;
endDate?: string;
onDownloadReady?: (fn: () => void) => void;
}

const TablePendaftar = ({ startDate, endDate, onDownloadReady }: Props) => {
const [data, setData] = useState<Mahasiswa[]>([]);
const [loading, setLoading] = useState(true);
const [updatingId, setUpdatingId] = useState<number | null>(null);
const [search, setSearch] = useState("");
const [statusTab, setStatusTab] = useState("semua");
const [currentPage, setCurrentPage] = useState(1);
const [selected, setSelected] = useState<Mahasiswa | null>(null);

const itemsPerPage = 5;

const fetchData = async () => {
const token = localStorage.getItem("auth_token");

try {
  const response = await fetch(
    "http://127.0.0.1:8000/api/admin/pendaftar",
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    }
  );

  const result = await response.json();

  if (response.ok) setData(result.data);
  else throw new Error();
} catch {
  toast.error("Tidak dapat mengambil data");
}

setLoading(false);


};

useEffect(() => {
fetchData();
const interval = setInterval(fetchData, 10000);
return () => clearInterval(interval);
}, []);

const callEndpoint = async (
id: number,
endpoint: string,
successMsg: string
) => {
const token = localStorage.getItem("auth_token");


setUpdatingId(id);

try {
  const response = await fetch(
    `http://127.0.0.1:8000/api/admin/pendaftar/${id}/${endpoint}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    }
  );

  const result = await response.json();

  if (!response.ok) throw new Error(result.message);

  await fetchData();
  toast.success(successMsg);
} catch (e: any) {
  toast.error(e.message || "Terjadi kesalahan");
}

setUpdatingId(null);


};

const handleApprove = (id: number) =>
callEndpoint(id, "approve", "Pendaftar lolos seleksi");

const handleReject = (id: number) =>
callEndpoint(id, "reject", "Pendaftar ditolak");

const handleKonfirmasiBerkas = (id: number) =>
callEndpoint(id, "konfirmasi-berkas", "Berkas dikonfirmasi");

const handleTerima = (id: number) =>
callEndpoint(id, "terima", "Mahasiswa resmi diterima");

const handleTolakBerkas = (id: number) =>
callEndpoint(id, "tolak-berkas", "Mahasiswa ditolak setelah verifikasi berkas");

const STATUS_TABS = [
{ value: "semua", label: "Semua" },
{ value: "pending", label: "Pending" },
{ value: "pengumuman_lolos", label: "Lolos Seleksi" },
{ value: "berkas", label: "Konfirmasi Berkas" },
{ value: "diterima", label: "Diterima" },
{ value: "pengumuman_tidak_lolos", label: "Tidak Lolos" },
{ value: "ditolak", label: "Ditolak (Berkas)" },
];

// 🔥 Dibungkus useMemo -- sebelumnya filteredData dihitung ulang jadi ARRAY
// BARU setiap kali komponen render (walau isinya sama persis), dan karena
// dipakai sebagai dependency di useEffect (buat daftarin fungsi download),
// itu bikin useEffect-nya nyangka "ada perubahan" terus tiap render,
// jalan lagi, bikin render baru lagi, dst -- infinite loop ("Maximum
// update depth exceeded"). useMemo cuma bikin array baru kalau isi
// dependency-nya (data/statusTab/search/startDate/endDate) beneran berubah.
const filteredData = useMemo(() => {
  return data
    .filter((item) => statusTab === "semua" || item.status === statusTab)
    .filter(
      (item) =>
        item.universitas?.toLowerCase().includes(search.toLowerCase()) ||
        item.nama?.toLowerCase().includes(search.toLowerCase())
    )
    .filter((item) => {
      if (!startDate || !endDate || !item.created_at) return true;
      const tgl = item.created_at.slice(0, 10);
      return tgl >= startDate && tgl <= endDate;
    });
}, [data, statusTab, search, startDate, endDate]);

const totalPages = Math.ceil(filteredData.length / itemsPerPage);

const pageData = filteredData.slice(
(currentPage - 1) * itemsPerPage,
currentPage * itemsPerPage
);

// 🔥 Sebelumnya prop "onDownloadReady" cuma dideklarasikan di interface
// tapi gak pernah dipanggil sama sekali -- jadi tombol Download di halaman
// induk (PendaftarPage.tsx) gak ngapa-ngapain pas diklik karena fungsi
// yang mau dipanggil ("downloadFn") selamanya null. Sekarang beneran
// dibikinin fungsi PDF-nya dan didaftarkan ke induk.
const handleDownloadPDF = () => {
  const doc = new jsPDF();
  let y = 20;

  doc.setFontSize(16);
  doc.text("Laporan Data Pendaftar Magang Polda Jateng", 14, y);
  y += 8;

  if (startDate && endDate) {
    doc.setFontSize(10);
    doc.text(`Periode: ${startDate} s/d ${endDate}`, 14, y);
    y += 6;
  }

  doc.setFontSize(10);
  doc.text(`Dicetak: ${new Date().toLocaleDateString("id-ID")}`, 14, y);
  y += 4;

  autoTable(doc, {
    startY: y + 4,
    head: [["Nama", "Universitas", "Jurusan", "Divisi", "Tipe", "Status"]],
    body: filteredData.map((item) => [
      item.nama,
      item.universitas,
      item.jurusan,
      item.divisi,
      item.tipe,
      item.status,
    ]),
    theme: "striped",
  });

  doc.save("laporan-pendaftar.pdf");
};

useEffect(() => {
  // 🔥 PENTING: harus dibungkus () => handleDownloadPDF, BUKAN handleDownloadPDF
  // langsung. Kalau fungsi dikasih langsung ke setState (lewat onDownloadReady
  // yang di induk = setDownloadFn), React nganggepnya sebagai "updater function"
  // dan LANGSUNG MENJALANKANNYA saat itu juga -- makanya dialog Save PDF
  // muncul sendiri terus tanpa diklik. Dibungkus gini, yang tersimpan di state
  // adalah REFERENSI fungsinya, bukan hasil dari menjalankannya.
  onDownloadReady?.(() => handleDownloadPDF);
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [filteredData, startDate, endDate]);

const getStatusStyle = (status: string) => {
switch (status) {
case "pending":
return "bg-yellow-100 text-yellow-700";
case "diterima":
return "bg-green-100 text-green-700";
case "pengumuman_lolos":
return "bg-blue-100 text-blue-700";
case "pengumuman_tidak_lolos":
return "bg-red-100 text-red-700";
case "berkas":
return "bg-purple-100 text-purple-700";
case "ditolak":
return "bg-red-100 text-red-700";
default:
return "bg-gray-100 text-gray-600";
}
};

return ( <div className="p-6 bg-white border rounded-xl space-y-6">

  <Tabs
    value={statusTab}
    onValueChange={(val) => {
      setStatusTab(val);
      setCurrentPage(1);
    }}
  >
    <TabsList className="flex-wrap h-auto">
      {STATUS_TABS.map((tab) => {
        const jumlah =
          tab.value === "semua"
            ? data.length
            : data.filter((d) => d.status === tab.value).length;

        return (
          <TabsTrigger key={tab.value} value={tab.value} className="gap-1.5">
            {tab.label}
            <span className="text-xs bg-gray-200 rounded-full px-1.5">
              {jumlah}
            </span>
          </TabsTrigger>
        );
      })}
    </TabsList>
  </Tabs>

  <Input
    placeholder="Cari nama / universitas..."
    value={search}
    onChange={(e) => {
      setSearch(e.target.value);
      setCurrentPage(1);
    }}
  />

  {loading ? (
    <p>Memuat data...</p>
  ) : (
    <>
      <Table>

        <TableHeader>
          <TableRow>
            <TableHead>Nama</TableHead>
            <TableHead>Universitas</TableHead>
            <TableHead>Jurusan</TableHead>
            <TableHead>Divisi</TableHead>
            <TableHead>Tipe</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Aksi</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {pageData.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-6 text-gray-500">
                Tidak ada data untuk status ini.
              </TableCell>
            </TableRow>
          ) : (
            pageData.map((item) => (
            <TableRow key={item.id}>
              <TableCell>{item.nama}</TableCell>
              <TableCell>{item.universitas}</TableCell>
              <TableCell>{item.jurusan}</TableCell>
              <TableCell>{item.divisi}</TableCell>

              <TableCell>
                <span className="text-xs px-2 py-1 bg-gray-100 rounded">
                  {item.tipe}
                </span>
                {item.tipe === "kelompok" && (
                  <span className="ml-1 text-xs px-2 py-1 bg-blue-50 text-blue-600 rounded">
                    +{item.anggota?.length || 0} anggota
                  </span>
                )}
              </TableCell>

              <TableCell>
                <span
                  className={`px-3 py-1 rounded-full text-xs ${getStatusStyle(
                    item.status
                  )}`}
                >
                  {item.status}
                </span>
              </TableCell>

              <TableCell className="flex justify-end gap-2">

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSelected(item)}
                >
                  <Eye size={14} />
                </Button>

                {item.status === "pending" && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={updatingId === item.id}
                      onClick={() => handleApprove(item.id)}
                    >
                      <CheckSquare size={14} />
                    </Button>

                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={updatingId === item.id}
                      onClick={() => handleReject(item.id)}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </>
                )}

                {item.status === "pengumuman_lolos" && (
                  <Button
                    size="sm"
                    className="bg-blue-600 text-white"
                    disabled={updatingId === item.id}
                    onClick={() => handleKonfirmasiBerkas(item.id)}
                  >
                    <CheckCheck size={14} />
                    Konfirmasi Berkas
                  </Button>
                )}

                {item.status === "berkas" && (
                  <>
                    <Button
                      size="sm"
                      className="bg-green-600 text-white"
                      disabled={updatingId === item.id}
                      onClick={() => handleTerima(item.id)}
                    >
                      <CheckCheck size={14} />
                      Terima
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={updatingId === item.id}
                      onClick={() => handleTolakBerkas(item.id)}
                    >
                      <XCircle size={14} />
                      Tolak
                    </Button>
                  </>
                )}

              </TableCell>
            </TableRow>
            ))
          )}
        </TableBody>

      </Table>

      <div className="flex justify-between">
        <p>
          Halaman {currentPage} dari {totalPages || 1}
        </p>

        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage((p) => p - 1)}
          >
            Previous
          </Button>

          <Button
            size="sm"
            variant="outline"
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </>
  )}

  <Dialog
    open={!!selected}
    onOpenChange={(open) => !open && setSelected(null)}
  >
    <DialogContent className="max-w-lg">

      <DialogHeader>
        <DialogTitle>Detail Pendaftar</DialogTitle>
      </DialogHeader>

      {selected && (
        <>
          <div className="space-y-3 text-sm">

            <div>
              <b>Nama</b>
              <p>{selected.nama}</p>
            </div>

            <div>
              <b>Email</b>
              <p>{selected.user?.email}</p>
            </div>

            <div>
              <b>Universitas</b>
              <p>{selected.universitas}</p>
            </div>

            <div>
              <b>Jurusan</b>
              <p>{selected.jurusan}</p>
            </div>

            <div>
              <b>Divisi Tujuan</b>
              <p>{selected.divisi}</p>
            </div>

            <div>
              <b>Tipe</b>
              <p>{selected.tipe}</p>
            </div>

            {selected.tipe === "kelompok" && selected.anggota && (
              <div className="pt-2">
                <b>Anggota Kelompok ({selected.anggota.length})</b>
                <p className="text-xs text-gray-400 mb-2">
                  Di luar {selected.nama} (ketua), berikut anggota lainnya:
                </p>
                <ul className="mt-1 space-y-2">
                  {selected.anggota.map((a, i) => (
                    <li key={i} className="border rounded p-2 bg-gray-50">
                      <p className="font-medium">{a.nama}</p>
                      {(a.email || a.nim || a.universitas || a.jurusan) && (
                        <p className="text-xs text-gray-500">
                          {[a.email, a.nim, a.universitas, a.jurusan]
                            .filter(Boolean)
                            .join(" • ")}
                        </p>
                      )}
                      <div className="flex flex-col gap-0.5 mt-1">
                        {a.berkas_cv && (
                          <a
                            href={`http://127.0.0.1:8000/storage/${a.berkas_cv}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 underline text-xs"
                          >
                            Lihat CV
                          </a>
                        )}
                        {a.proposal_magang && (
                          <a
                            href={`http://127.0.0.1:8000/storage/${a.proposal_magang}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 underline text-xs"
                          >
                            Lihat Proposal
                          </a>
                        )}
                        {a.surat_pengantar && (
                          <a
                            href={`http://127.0.0.1:8000/storage/${a.surat_pengantar}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 underline text-xs"
                          >
                            Lihat Surat Pengantar
                          </a>
                        )}
                        {!a.berkas_cv && !a.proposal_magang && !a.surat_pengantar && (
                          <p className="text-xs text-gray-400 italic">
                            Belum ada berkas yang diupload.
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <b>Status</b>
              <p>{selected.status}</p>
            </div>

          </div>

          <div className="pt-4 border-t space-y-2">

            <b>
              Berkas {selected.tipe === "kelompok" ? "Ketua (Pendaftar Utama)" : "Kamu"}
            </b>

            {selected.berkas_cv && (
              <a
                href={`http://127.0.0.1:8000/storage/${selected.berkas_cv}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 underline block"
              >
                Lihat CV
              </a>
            )}

            {selected.proposal_magang && (
              <a
                href={`http://127.0.0.1:8000/storage/${selected.proposal_magang}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 underline block"
              >
                Lihat Proposal
              </a>
            )}

            {selected.surat_pengantar && (
              <a
                href={`http://127.0.0.1:8000/storage/${selected.surat_pengantar}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 underline block"
              >
                Lihat Surat Pengantar
              </a>
            )}

            {!selected.berkas_cv && !selected.proposal_magang && !selected.surat_pengantar && (
              <p className="text-sm text-gray-400 italic">Belum ada berkas yang diupload.</p>
            )}

          </div>

          <div className="flex gap-2 pt-4">

            <Button
              className="bg-green-600 text-white"
              onClick={() => selected && handleApprove(selected.id)}
            >
              Approve
            </Button>

            <Button
              variant="destructive"
              onClick={() => selected && handleReject(selected.id)}
            >
              Reject
            </Button>

          </div>
        </>
      )}

    </DialogContent>
  </Dialog>
</div>


);
};

export default TablePendaftar;
