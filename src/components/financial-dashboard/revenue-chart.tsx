"use client";

import { formatCurrency } from "@/utils";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type RevenuePoint = { label: string; totalRevenue: number };

/** Grafico "Receita por dia". Carregado sob demanda por `bands.tsx`. */
export default function RevenueChart({ data }: { data: RevenuePoint[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart
        data={data}
        margin={{ top: 4, right: 8, bottom: 0, left: -12 }}
      >
        <CartesianGrid stroke="#F0F1F4" vertical={false} />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 11, fill: "#A2A7B0" }}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 11, fill: "#A2A7B0" }}
          width={64}
          tickFormatter={(value: number) => formatCurrency(value)}
        />
        <Tooltip
          formatter={(value: number) => [
            formatCurrency(value),
            "Receita",
          ]}
          labelFormatter={(label: string) => `Dia ${label}`}
          contentStyle={{
            borderRadius: 10,
            border: "1px solid #E9EAEE",
            fontSize: 12,
          }}
        />
        <Line
          type="monotone"
          dataKey="totalRevenue"
          stroke="var(--color-brand-500)"
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
