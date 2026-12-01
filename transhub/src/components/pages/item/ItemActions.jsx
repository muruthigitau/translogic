import { Copy, Plus, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { API, callPost } from "@/components/pages/common/api";
import { Button } from "@/components/pages/common/ui";

const BASE = "/crossborder-item";

const ItemActions = ({ data, navigate }) => {
  const go = (name) => navigate(`${BASE}/${encodeURIComponent(name)}`);

  const remove = async () => {
    if (!data?.name || !window.confirm(`Delete ${data.name}?`)) return;
    try {
      await callPost(API.item.remove, { name: data.name });
      toast.success("Item deleted");
      navigate(BASE);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const duplicate = async () => {
    if (!data?.name) return;
    try {
      const response = await callPost(API.item.duplicate, { name: data.name });
      toast.success(`Duplicated as ${response.name}`);
      go(response.name);
    } catch (error) {
      toast.error(error.message);
    }
  };

  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        disabled={!data?.neighbours?.previous}
        onClick={() => go(data.neighbours.previous)}
      >
        Prev
      </Button>
      <Button
        variant="secondary"
        size="sm"
        disabled={!data?.neighbours?.next}
        onClick={() => go(data.neighbours.next)}
      >
        Next
      </Button>
      <Button
        variant="secondary"
        size="sm"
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
        disabled={!data?.name}
        onClick={duplicate}
      >
        Duplicate
      </Button>
      <Button
        variant="danger"
        size="sm"
        icon={Trash2}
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
