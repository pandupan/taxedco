import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function TableFilters({
  action,
  query,
  placeholder,
  filters = [],
}: {
  action: string;
  query: string;
  placeholder: string;
  filters?: {
    name: string;
    label: string;
    value: string;
    options: { value: string; label: string }[];
  }[];
}) {
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <div className="min-w-48 flex-1 space-y-2">
        <Label htmlFor="table-search">Cari</Label>
        <Input
          id="table-search"
          name="q"
          defaultValue={query}
          placeholder={placeholder}
          maxLength={100}
        />
      </div>
      {filters.map((filter) => (
        <div key={filter.name} className="min-w-40 space-y-2">
          <Label htmlFor={`filter-${filter.name}`}>{filter.label}</Label>
          <Select name={filter.name} defaultValue={filter.value}>
            <SelectTrigger id={`filter-${filter.name}`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {filter.options.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      ))}
      <Button type="submit" variant="secondary">
        Terapkan
      </Button>
      <Button asChild variant="ghost">
        <Link href={action}>Reset</Link>
      </Button>
    </form>
  );
}

export function TablePagination({
  page,
  total,
  pageSize = 20,
  path,
  query = {},
}: {
  page: number;
  total: number;
  pageSize?: number;
  path: string;
  query?: Record<string, string>;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  function href(next: number) {
    const search = new URLSearchParams(
      Object.entries(query).filter(([, value]) => value && value !== "all"),
    );
    search.set("page", String(next));
    return `${path}?${search.toString()}`;
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <p className="text-xs text-muted-foreground">
        {total} data · Halaman {page} dari {pages}
      </p>
      <nav aria-label="Halaman tabel" className="flex gap-2">
        {page > 1 ? (
          <Button asChild variant="outline" size="sm">
            <Link href={href(page - 1)}>Sebelumnya</Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>
            Sebelumnya
          </Button>
        )}
        {page < pages ? (
          <Button asChild variant="outline" size="sm">
            <Link href={href(page + 1)}>Berikutnya</Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>
            Berikutnya
          </Button>
        )}
      </nav>
    </div>
  );
}
