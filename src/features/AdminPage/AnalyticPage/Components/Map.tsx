import { MapContainer, Marker, Polygon, Popup, TileLayer } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)
  ._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

// 🔥 Kamus koordinat kampus yang diketahui. Nama di sini dicocokkan
// (case-insensitive, partial match) dengan field `universitas` yang
// diisi mahasiswa saat pendaftaran. Kampus yang belum ada di daftar ini
// tetap dihitung tapi gak dapat titik di peta (ditampilkan di bawah peta).
const KOORDINAT_KAMPUS: { match: string; nama: string; position: [number, number] }[] = [
  { match: "dian nuswantoro", nama: "Universitas Dian Nuswantoro", position: [-6.9828, 110.4093] },
  { match: "diponegoro", nama: "Universitas Diponegoro", position: [-6.9729, 110.4194] },
  { match: "walisongo", nama: "UIN Walisongo", position: [-6.9836, 110.3481] },
  { match: "negeri semarang", nama: "Universitas Negeri Semarang", position: [-7.0493, 110.3917] },
  { match: "soegijapranata", nama: "Universitas Katolik Soegijapranata", position: [-6.9889, 110.4211] },
  { match: "politeknik negeri semarang", nama: "Politeknik Negeri Semarang", position: [-7.0508, 110.4381] },
  { match: "sultan agung", nama: "Universitas Islam Sultan Agung", position: [-6.9944, 110.4489] },
  { match: "muhammadiyah surakarta", nama: "Universitas Muhammadiyah Surakarta", position: [-7.5563, 110.7654] },
  { match: "sebelas maret", nama: "Universitas Sebelas Maret", position: [-7.5622, 110.8517] },
  { match: "muhammadiyah semarang", nama: "Universitas Muhammadiyah Semarang", position: [-6.9986, 110.4211] },
  { match: "pgri semarang", nama: "Universitas PGRI Semarang", position: [-6.9622, 110.4275] },
  { match: "gadjah mada", nama: "Universitas Gadjah Mada", position: [-7.7710, 110.3777] },
  { match: "negeri yogyakarta", nama: "Universitas Negeri Yogyakarta", position: [-7.7726, 110.3889] },
  { match: "islam indonesia", nama: "Universitas Islam Indonesia", position: [-7.7150, 110.4008] },
  { match: "indonesia", nama: "Universitas Indonesia", position: [-6.3676, 106.8306] },
  { match: "brawijaya", nama: "Universitas Brawijaya", position: [-7.9538, 112.6142] },
  { match: "airlangga", nama: "Universitas Airlangga", position: [-7.2662, 112.7522] },
  { match: "sepuluh nopember", nama: "Institut Teknologi Sepuluh Nopember", position: [-7.2819, 112.7947] },
  { match: "padjadjaran", nama: "Universitas Padjadjaran", position: [-6.9297, 107.7690] },
  { match: "bandung", nama: "Institut Teknologi Bandung", position: [-6.8915, 107.6107] },
];

export const jawaTengahCoords: [number, number][] = [
  [-6.753840726999975, 111.69161095200012],
  [-6.821625642999944, 111.61925503500012],
  [-6.821607073000006, 111.61920162200006],
  [-7.143398226999935, 111.61015316400021],
  [-7.312661612999964, 111.42604061800009],
  [-7.244931659999924, 111.20831297700013],
  [-7.423327885999946, 111.11906433100016],
  [-7.93983741100001, 111.2725448350002],
  [-8.062421765999954, 110.95322417500023],
  [-8.21095985599997, 110.90871303000002],
  [-8.201578865999963, 110.82964094500015],
  [-7.816842044999987, 110.7856063990002],
  [-7.798240641999936, 110.53176879900016],
  [-7.541897270999957, 110.44607544000019],
  [-7.645124400999929, 110.1435089020001],
  [-7.8879987409999615, 110.00293705400017],
  [-7.687709999999985, 109.08855000000008],
  [-7.735739999999939, 108.78546000000011],
  [-7.430495171000022, 108.7228775490001],
  [-7.193068881000013, 108.5576248670001],
  [-7.134521484375, 108.714111328125],
  [-6.875, 108.78009033203125],
  [-6.769159999999978, 108.8330900000001],
  [-6.84744999999997, 109.12356000000013],
  [-6.8303999999999405, 109.56184000000013],
  [-6.922349999999959, 109.99885000000015],
  [-6.921260000000011, 110.47556000000002],
  [-6.502349999999961, 110.66432000000009],
  [-6.425079999999987, 111.04700000000005],
  [-6.6582300000000245, 111.14890000000008],
  [-6.6206700000000325, 111.49268000000012],
  [-6.753840726999975, 111.69161095200012],
];

interface AsalKampusItem {
  universitas: string;
  jumlah: number;
}

interface Props {
  data?: AsalKampusItem[];
}

const cariKoordinat = (namaUniversitas: string) => {
  const normalized = namaUniversitas.toLowerCase();
  return KOORDINAT_KAMPUS.find((k) => normalized.includes(k.match));
};

const Map = ({ data = [] }: Props) => {
  const centerJateng: [number, number] = [-7.1, 110.0];

  const kampusDenganTitik = data
    .map((item) => {
      const koordinat = cariKoordinat(item.universitas);
      return koordinat
        ? { ...item, position: koordinat.position, namaResmi: koordinat.nama }
        : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const kampusTanpaTitik = data.filter((item) => !cariKoordinat(item.universitas));

  return (
    <div className="p-6 bg-white border rounded-xl">
      <h2 className="mb-4 text-lg font-bold">Peta Sebaran Asal Mahasiswa</h2>

      <MapContainer
        center={centerJateng}
        zoom={8}
        scrollWheelZoom={false}
        zoomControl={false}
        dragging={false}
        className="w-full rounded-lg"
        style={{ height: "420px", background: "#ffffff" }}
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <Polygon
          positions={jawaTengahCoords}
          pathOptions={{
            color: "#0552B5",
            weight: 2,
            fillColor: "#D1D5DB",
            fillOpacity: 0.4,
          }}
        />

        {kampusDenganTitik.map((item, index) => (
          <Marker key={index} position={item.position}>
            <Popup>
              <p className="text-sm font-semibold">{item.namaResmi}</p>
              <p className="text-xs text-gray-500">{item.jumlah} mahasiswa terdaftar</p>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {data.length === 0 && (
        <p className="mt-4 text-sm text-center text-gray-500">
          Belum ada data pendaftar.
        </p>
      )}

      {kampusTanpaTitik.length > 0 && (
        <div className="mt-4 text-xs text-gray-500 border-t pt-3">
          <p className="font-medium mb-1">
            {kampusTanpaTitik.length} kampus belum punya titik koordinat di peta:
          </p>
          <p>{kampusTanpaTitik.map((k) => `${k.universitas} (${k.jumlah})`).join(", ")}</p>
        </div>
      )}
    </div>
  );
};

export default Map;
