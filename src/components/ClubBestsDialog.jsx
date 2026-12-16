import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Printer, Trophy } from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { API_URL } from "@/lib/api";
import { CATEGORY_LABELS, CATEGORY_ORDER, categoryLabel } from "@/lib/categories";
import { cn, formatSeconds } from "@/lib/utils";

const GENDERS = { fem: "Femenino", mas: "Masculino" };
const POOLS = [25, 50];

export default function ClubBestsDialog() {
  const [open, setOpen] = useState(false);
  const [gender, setGender] = useState("fem");
  const [category, setCategory] = useState("alevin_1");
  const [pool, setPool] = useState("25");
  const [style, setStyle] = useState("all");
  const [rows, setRows] = useState([]);
  const [availableCategories, setAvailableCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;

    const controller = new AbortController();
    setLoading(true);
    setError("");

    axios
      .post(
        `${API_URL}/club-bests`,
        {
          gender,
          category,
          pool: Number(pool),
          style: style === "all" ? null : style,
        },
        { signal: controller.signal }
      )
      .then(({ data }) => {
        setRows(data.rows || []);
        setAvailableCategories(data.categories || []);
      })
      .catch((err) => {
        if (err.code === "ERR_CANCELED") return;
        setRows([]);
        setAvailableCategories([]);
        setError("No se pudieron cargar las mejores marcas.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [open, gender, category, pool, style]);

  useEffect(() => {
    if (!availableCategories.length || availableCategories.includes(category)) return;
    setCategory(availableCategories[0]);
  }, [availableCategories, category]);

  const groupedRows = useMemo(() => {
    return rows.reduce((acc, row) => {
      if (!acc[row.style]) acc[row.style] = [];
      acc[row.style].push(row);
      return acc;
    }, {});
  }, [rows]);

  const handlePrint = () => {
    if (rows.length) window.print();
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="border-[#278D33] text-[#278D33] hover:bg-[#278D33] hover:text-white"
        onClick={() => setOpen(true)}
        data-testid="club-bests-button"
      >
        <Trophy className="w-4 h-4" />
        Mejores marcas del club
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl text-gray-900">Mejores marcas del club</DialogTitle>
            <DialogDescription>
              Mejor marca por prueba y categoría en el momento de la marca. Solo tiempos oficiales.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-gray-100 bg-gray-50/60 p-3">
            <div className="inline-flex rounded-md border border-gray-200 bg-white p-1">
              {Object.entries(GENDERS).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setGender(value)}
                  className={cn(
                    "rounded px-3 py-1.5 text-sm font-medium transition-colors",
                    gender === value
                      ? "bg-[#278D33] text-white shadow-sm"
                      : "text-gray-600 hover:text-[#278D33]"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-[170px] bg-white">
                <SelectValue placeholder="Categoría" />
              </SelectTrigger>
              <SelectContent>
                {(availableCategories.length ? availableCategories : CATEGORY_ORDER).map((item) => (
                  <SelectItem key={item} value={item}>
                    {CATEGORY_LABELS[item] || item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={pool} onValueChange={setPool}>
              <SelectTrigger className="w-[120px] bg-white">
                <SelectValue placeholder="Piscina" />
              </SelectTrigger>
              <SelectContent>
                {POOLS.map((item) => (
                  <SelectItem key={item} value={String(item)}>{item} m</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={style} onValueChange={setStyle}>
              <SelectTrigger className="w-[150px] bg-white">
                <SelectValue placeholder="Prueba" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                {["Libre", "Espalda", "Braza", "Mariposa", "Estilos"].map((item) => (
                  <SelectItem key={item} value={item}>{item}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              type="button"
              onClick={handlePrint}
              disabled={!rows.length || loading}
              className="ml-auto bg-[#278D33] text-white hover:bg-[#1f6b28]"
            >
              <Printer className="w-4 h-4" />
              Imprimir / PDF
            </Button>
          </div>

          {error ? (
            <div className="py-10 text-center text-red-600">{error}</div>
          ) : loading ? (
            <div className="py-10 text-center text-gray-500">Cargando mejores marcas...</div>
          ) : rows.length === 0 ? (
            <div className="py-10 text-center text-gray-500">
              No hay mejores marcas para esta selección.
            </div>
          ) : (
            <div className="space-y-5">
              {Object.entries(groupedRows).map(([markStyle, marks]) => (
                <div key={markStyle} className="rounded-lg border border-gray-100 bg-white p-4">
                  <h3 className="mb-3 text-lg font-bold text-[#278D33]">{markStyle}:</h3>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-24">Distancia</TableHead>
                          <TableHead>Nadador</TableHead>
                          <TableHead>Tiempo</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {marks.map((mark, index) => (
                          <TableRow key={`${mark.id || mark.swimmer_id}-${mark.distance}-${mark.style}-${index}`}>
                            <TableCell className="font-medium text-gray-900">{mark.distance}m</TableCell>
                            <TableCell className="font-medium text-gray-900">{mark.swimmer_name}</TableCell>
                            <TableCell className="font-mono font-bold text-[#278D33]">
                              {formatSeconds(mark.time_seconds)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {open && (
        <div id="club-bests-print-area">
          <h1>Mejores marcas del club</h1>
          <p className="minimas-print-subtitle">
            {GENDERS[gender]} · {categoryLabel(category)} · Piscina {pool} m
          </p>
          <div className="space-y-5">
            {Object.entries(groupedRows).map(([markStyle, marks]) => (
              <div key={markStyle}>
                <h3>{markStyle}:</h3>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Distancia</TableHead>
                      <TableHead>Nadador</TableHead>
                      <TableHead>Tiempo</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {marks.map((mark, index) => (
                      <TableRow key={`${mark.id || mark.swimmer_id}-${mark.distance}-${mark.style}-${index}`}>
                        <TableCell>{mark.distance}m</TableCell>
                        <TableCell>{mark.swimmer_name}</TableCell>
                        <TableCell>{formatSeconds(mark.time_seconds)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ))}
          </div>
          <p className="minimas-print-footer">
            Generado el {format(new Date(), "dd 'de' MMMM 'de' yyyy", { locale: es })}
          </p>
        </div>
      )}
    </>
  );
}
