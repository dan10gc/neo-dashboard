import { Database } from "lucide-react";

import { DataTable } from "@/components/data-table";
import type { AsteroidTableRow } from "@/lib/transformers/transformers";

import { columns } from "./columns";


export const AsteroidTable = ({ data }: { data: AsteroidTableRow[] }) => {
  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-2 mb-6 pb-4 border-b border-border">
        <Database className="h-5 w-5 text-bracket" />
        <h2 className="section-title">
          Asteroid Catalog
        </h2>
        <span className="text-xs text-subtle font-mono ml-auto">
          {data.length} OBJECTS
        </span>
      </div>

      {/* Table */}
      <DataTable columns={columns} data={data} />
    </div>
  );
};
