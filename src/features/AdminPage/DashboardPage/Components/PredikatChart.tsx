import ReactApexChart from "react-apexcharts";

interface PredikatItem {
  bulan: string;
  a: number;
  b: number;
  c: number;
}

interface Props {
  data?: PredikatItem[];
}

const PredikatChart = ({ data = [] }: Props) => {

  const series = [
    { name: "Predikat A", data: data.map((d) => d.a) },
    { name: "Predikat B", data: data.map((d) => d.b) },
    { name: "Predikat C", data: data.map((d) => d.c) },
  ];

  const options: ApexCharts.ApexOptions = {
    chart: {
      type: "bar",
      toolbar: { show: false }
    },
    xaxis: {
      categories: data.map((d) => d.bulan)
    },
    plotOptions: {
      bar: {
        borderRadius: 8,
        columnWidth: "45%"
      }
    },
    colors: ["#3B82F6","#22C55E","#8B5CF6"],
    legend: {
      position: "bottom"
    }
  };

  return (
    <div className="p-5 bg-white border rounded-xl">

      <h3 className="mb-4 font-semibold">
        Grafik Predikat Mahasiswa
      </h3>

      {data.length === 0 ? (
        <p className="text-sm text-gray-500 py-10 text-center">
          Belum ada mahasiswa yang dinilai dan menyelesaikan magang.
        </p>
      ) : (
        <ReactApexChart
          options={options}
          series={series}
          type="bar"
          height={320}
        />
      )}

    </div>
  );
};

export default PredikatChart;