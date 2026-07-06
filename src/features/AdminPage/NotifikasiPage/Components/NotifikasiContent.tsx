import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  UserPlus,
  AlertTriangle,
  Search,
  Eye,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

type Notifikasi = {
  id: string;
  type: "pendaftar" | "peringatan";
  title: string;
  description: string;
  time: string;
  actionLabel: string;
};

const typeConfig = {
  pendaftar: {
    bgColor: "bg-green-50 border-green-200",
    iconBg: "bg-green-100",
    iconColor: "text-green-600",
    icon: UserPlus,
    buttonClass: "bg-green-600 hover:bg-green-700 text-white",
  },
  peringatan: {
    bgColor: "bg-yellow-50 border-yellow-200",
    iconBg: "bg-yellow-100",
    iconColor: "text-yellow-600",
    icon: AlertTriangle,
    buttonClass: "bg-yellow-600 hover:bg-yellow-700 text-white",
  },
};

const NotifCard = ({ notif }: { notif: Notifikasi }) => {
  const config = typeConfig[notif.type];
  const Icon = config.icon;
  const navigate = useNavigate();

  const handleAction = () => {
    if (notif.type === "pendaftar") {
      navigate("/admin/pendaftar");
    } else if (notif.type === "peringatan") {
      navigate("/admin/penilaian");
    }
  };

  return (
    <Card className={`border ${config.bgColor}`}>
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
          <div className={`p-2 rounded-lg ${config.iconBg}`}>
            <Icon size={20} className={config.iconColor} />
          </div>

          <div className="flex-1 space-y-1">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold">{notif.title}</h4>
              <span className="text-xs text-muted-foreground">{notif.time}</span>
            </div>
            <p className="text-sm text-gray-600">{notif.description}</p>
          </div>

          <Button
            size="sm"
            className={`gap-2 shrink-0 ${config.buttonClass}`}
            onClick={handleAction}
          >
            <Eye size={14} />
            {notif.actionLabel}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

const NotifikasiContent = () => {
  const [search, setSearch] = useState("");
  const [data, setData] = useState<Notifikasi[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifikasi = async () => {
    const token = localStorage.getItem("auth_token");

    try {
      const res = await fetch("http://127.0.0.1:8000/api/admin/notifications", {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      const result = await res.json();

      if (res.ok && result.status === "success") {
        setData(result.data);
      }
    } catch (error) {
      console.error("Gagal mengambil notifikasi:", error);
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchNotifikasi();

    // auto-refresh tiap 30 detik biar notifikasi baru kelihatan tanpa reload manual
    const interval = setInterval(fetchNotifikasi, 30000);
    return () => clearInterval(interval);
  }, []);

  const filtered = data.filter(
    (n) =>
      n.title.toLowerCase().includes(search.toLowerCase()) ||
      n.description.toLowerCase().includes(search.toLowerCase())
  );

  const pendaftarNotifs = filtered.filter((n) => n.type === "pendaftar");
  const peringatanNotifs = filtered.filter((n) => n.type === "peringatan");

  return (
    <div className="space-y-4">
      <div className="relative max-w-sm">
        <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Cari notifikasi..."
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Memuat notifikasi...</p>
      ) : (
        <Tabs defaultValue="semua" className="w-full">
          <TabsList>
            <TabsTrigger value="semua">Semua</TabsTrigger>
            <TabsTrigger value="penting">Penting / Urgent</TabsTrigger>
            <TabsTrigger value="pendaftar">Pendaftar Baru</TabsTrigger>
          </TabsList>

          <TabsContent value="semua" className="space-y-3 mt-4">
            {filtered.length === 0 ? (
              <p className="text-sm text-muted-foreground">Tidak ada notifikasi ditemukan.</p>
            ) : (
              filtered.map((notif) => <NotifCard key={notif.id} notif={notif} />)
            )}
          </TabsContent>

          <TabsContent value="penting" className="space-y-3 mt-4">
            {peringatanNotifs.length === 0 ? (
              <p className="text-sm text-muted-foreground">Tidak ada notifikasi peringatan.</p>
            ) : (
              peringatanNotifs.map((notif) => <NotifCard key={notif.id} notif={notif} />)
            )}
          </TabsContent>

          <TabsContent value="pendaftar" className="space-y-3 mt-4">
            {pendaftarNotifs.length === 0 ? (
              <p className="text-sm text-muted-foreground">Tidak ada notifikasi pendaftar baru.</p>
            ) : (
              pendaftarNotifs.map((notif) => <NotifCard key={notif.id} notif={notif} />)
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
};

export default NotifikasiContent;