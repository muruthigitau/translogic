import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Plus,
  Printer,
  Trash2,
} from "lucide-react";
import { API, callPost } from "@/components/pages/common/api";
import { Button } from "@/components/pages/common/ui";
import { useModal } from "@/contexts/ModalContext";
import { notify } from "@/utils/notify";

const BASE = "/crossborder-item";

const ItemActions = ({ data, navigate }) => {
  const { confirm } = useModal();
  const go = (name) => navigate(`${BASE}/${encodeURIComponent(name)}`);

  const remove = async () => {
    if (!data?.name) return;
    const confirmed = await confirm({
      title: "Delete crossborder item?",
      message: `${data.name} will be deleted permanently.`,
      tone: "danger",
      confirmText: "Delete item",
    });
    if (!confirmed) return;
    try {
      await callPost(API.item.remove, { name: data.name });
      notify.success("Item deleted");
      navigate(BASE);
    } catch (error) {
      notify.error(error.message);
    }
  };

  const duplicate = async () => {
    if (!data?.name) return;
    try {
      const response = await callPost(API.item.duplicate, { name: data.name });
      notify.success(`Duplicated as ${response.name}`);
      go(response.name);
    } catch (error) {
      notify.error(error.message);
    }
  };

  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        icon={ChevronLeft}
        title="Previous item"
        disabled={!data?.neighbours?.previous}
        onClick={() => go(data.neighbours.previous)}
      >
        Prev
      </Button>
      <Button
        variant="secondary"
        size="sm"
        icon={ChevronRight}
        title="Next item"
        disabled={!data?.neighbours?.next}
        onClick={() => go(data.neighbours.next)}
      >
        Next
      </Button>
      <Button
        variant="secondary"
        size="sm"
        icon={Printer}
        title="Print"
        disabled={!data?.name}
        onClick={() =>
          window.open(
            `/printview?doctype=Crossborder%20Item&name=${encodeURIComponent(
              data.name,
            )}&format=Standard`,
            "_blank",
          )
        }
      >
        Print
      </Button>
      <Button
        variant="secondary"
        size="sm"
        icon={Copy}
        title="Duplicate"
        disabled={!data?.name}
        onClick={duplicate}
      >
        Duplicate
      </Button>
      <Button
        variant="danger"
        size="sm"
        icon={Trash2}
        title="Delete"
        disabled={!data?.name}
        onClick={remove}
      >
        Delete
      </Button>
      <Button size="sm" icon={Plus} onClick={() => navigate(`${BASE}/new`)}>
        New
      </Button>
    </>
  );
};

export default ItemActions;
