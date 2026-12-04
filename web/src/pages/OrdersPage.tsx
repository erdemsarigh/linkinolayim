import { useEffect, useState } from "react";
import { formatPrice } from "../../../shared/constants";
import { api, type Order } from "../api";
import { Card } from "../components/ui";

const STATUS = { paid: "Ödendi", pending: "Bekliyor", cancelled: "İptal" } as const;

export function OrdersPage() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  useEffect(() => {
    api<Order[]>("/orders").then(setOrders);
  }, []);
  if (!orders) return <div className="text-gray-500">Yükleniyor…</div>;
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5">
      <h1 className="text-2xl font-bold">Siparişler</h1>
      <Card>
        {orders.length === 0 ? (
          <p className="text-sm text-gray-600">Henüz sipariş yok.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-gray-500">
                <tr>
                  <th className="py-2 pr-4 font-medium">Tarih</th>
                  <th className="py-2 pr-4 font-medium">Ürün</th>
                  <th className="py-2 pr-4 font-medium">Alıcı</th>
                  <th className="py-2 pr-4 font-medium">Tutar</th>
                  <th className="py-2 font-medium">Durum</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-t border-gray-100">
                    <td className="py-2 pr-4 whitespace-nowrap">
                      {new Date(o.createdAt).toLocaleString("tr-TR")}
                    </td>
                    <td className="py-2 pr-4">{o.productName}</td>
                    <td className="py-2 pr-4">
                      {o.buyerName && <div>{o.buyerName}</div>}
                      <div className="text-gray-500">{o.buyerEmail}</div>
                    </td>
                    <td className="py-2 pr-4 whitespace-nowrap">
                      {formatPrice(o.amountCents, o.currency)}
                    </td>
                    <td className="py-2">
                      <span className={o.status === "paid" ? "text-green-700" : "text-gray-500"}>
                        {STATUS[o.status]}
                      </span>
                      {o.testMode && <span className="ml-2 text-xs text-amber-600">Test</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
