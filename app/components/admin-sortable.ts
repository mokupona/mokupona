import { useEffect, useRef, useState } from "react";

function moveTo(order: string[], id: string, toIndex: number): string[] {
  const next = order.filter((other) => other !== id);
  next.splice(toIndex, 0, id);
  return next;
}

/**
 * The order an admin is arranging, shown optimistically and handed to `save`
 * after every move. A drag rearranges live as it passes over other items and
 * saves once, on drop; a drag that is cancelled (Escape, or a drop outside
 * the list) snaps back.
 */
export function useSortableOrder<Item extends { id: string }>(
  items: Item[],
  save: (orderedIds: string[]) => void,
) {
  const serverOrder = items.map((item) => item.id);
  const serverKey = serverOrder.join(",");
  const [order, setOrder] = useState(serverOrder);
  const [syncedKey, setSyncedKey] = useState(serverKey);

  // whatever the server last said wins: an item added or removed, or the
  // saved order coming back from revalidation
  if (serverKey !== syncedKey) {
    setSyncedKey(serverKey);
    setOrder(serverOrder);
  }

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const orderBeforeDrag = useRef<string[]>([]);
  const latestOrder = useRef(order);
  useEffect(() => {
    latestOrder.current = order;
  }, [order]);

  function commit(next: string[]) {
    setOrder(next);
    save(next);
  }

  function moveBy(id: string, delta: number) {
    const from = order.indexOf(id);
    const to = from + delta;
    if (from === -1 || to < 0 || to >= order.length) return;
    commit(moveTo(order, id, to));
  }

  const byId = new Map(items.map((item) => [item.id, item]));
  const ordered = order.flatMap((id) => {
    const item = byId.get(id);
    return item ? [item] : [];
  });

  const drag = {
    draggingId,
    itemProps(id: string): React.LiHTMLAttributes<HTMLLIElement> {
      return {
        draggable: true,
        onDragStart(dragEvent) {
          orderBeforeDrag.current = order;
          setDraggingId(id);
          dragEvent.dataTransfer.effectAllowed = "move";
          dragEvent.dataTransfer.setData("text/plain", id);
        },
        onDragOver(dragEvent) {
          if (!draggingId) return;
          dragEvent.preventDefault();
          dragEvent.dataTransfer.dropEffect = "move";
          if (draggingId !== id) {
            setOrder((current) =>
              moveTo(current, draggingId, current.indexOf(id)),
            );
          }
        },
        onDrop(dragEvent) {
          dragEvent.preventDefault();
        },
        onDragEnd(dragEvent) {
          setDraggingId(null);
          const before = orderBeforeDrag.current;

          if (dragEvent.dataTransfer.dropEffect === "none") {
            setOrder(before);
            return;
          }

          const after = latestOrder.current;
          if (after.join(",") !== before.join(",")) commit(after);
        },
      };
    },
  };

  return { ordered, moveBy, drag };
}
