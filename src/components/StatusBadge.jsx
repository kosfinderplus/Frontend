import { ORDER_STATUS, statusLabel } from '../lib/orderApi';

export default function StatusBadge({ order }) {
  return (
    <span className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold ${ORDER_STATUS[order.status]?.style ?? 'bg-gray-200 text-gray-700'}`}>
      {statusLabel(order)}
    </span>
  );
}
