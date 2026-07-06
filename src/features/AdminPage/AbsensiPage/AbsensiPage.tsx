import { useState } from "react";
import TableAbsensi from "./Components/TableAbsensi";
import { Button } from "@/components/ui/button";
import { Download, Calendar, X } from "lucide-react";
import axios from "axios";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const AbsensiPage = () => {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);

  const handleApplyDate = () => setShowDatePicker(false);

  const handleResetDate = () => {
    setStartDate("");
    setEndDate("");
    setShowDatePicker(false);
  };

  const handleDownloadPDF = async () => {
    const token = localStorage.getItem("auth_token");
    const params: any = {};
    if (startDate && endDate) {
      params.start_date = startDate;
      params.end_date = endDate;
    }

    try {
      const res = await axios.get("http://127.0.0.1:8000/api/admin/absensi", {
        headers: { Authorization: `Bearer ${token}` },
        params,
      });

      const data = res.data.data || [];

      const doc = new jsPDF();
      let y = 20;

      doc.setFontSize(16);
      doc.text("Laporan Absensi Magang Polda Jateng", 14, y);
      y += 8;

      if (startDate && endDate) {
        doc.setFontSize(10);
        doc.text(`Periode: ${startDate} s/d ${endDate}`, 14, y);
        y += 6;
      }

      doc.setFontSize(10);
      doc.text(`Dicetak: ${new Date().toLocaleDateString("id-ID")}`, 14, y);
      y += 10;

      autoTable(doc, {
        startY: y,
        head: [["Tanggal", "Nama", "Divisi", "Jam Masuk", "Jam Pulang", "Status"]],
        body: data.map((item: any) => [
          item.tanggal ?? "-",
          item.nama ?? "-",
          item.divisi ?? "-",
          item.jam_masuk ?? "-",
          item.jam_pulang ?? "-",
          item.status ?? "-",
        ]),
        theme: "striped",
      });

      doc.save("laporan-absensi.pdf");
    } catch (error) {
      console.error("Gagal export PDF absensi:", error);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Absensi Magang</h1>

      <div className="flex gap-2 items-start flex-wrap">
        <Button size="sm" className="gap-2 bg-abu hover:bg-abu/90" onClick={handleDownloadPDF}>
          <Download size={14} />
          Download
        </Button>

        <div className="flex flex-col gap-2">
          <Button
            size="sm"
            variant="outline"
            className="gap-2"
            onClick={() => setShowDatePicker(!showDatePicker)}
          >
            <Calendar size={14} />
            {startDate && endDate ? `${startDate} s/d ${endDate}` : "Pilih Tgl"}
          </Button>

          {showDatePicker && (
            <div className="flex items-center gap-2 p-3 border rounded-xl bg-white shadow-md">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="border rounded px-2 py-1 text-sm"
              />
              <span className="text-sm text-gray-500">s/d</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="border rounded px-2 py-1 text-sm"
              />
              <Button size="sm" onClick={handleApplyDate} disabled={!startDate || !endDate}>
                Terapkan
              </Button>
              <Button size="sm" variant="ghost" onClick={handleResetDate}>
                <X size={14} />
              </Button>
            </div>
          )}
        </div>
      </div>

      <TableAbsensi startDate={startDate} endDate={endDate} />
    </div>
  );
};

export default AbsensiPage;
