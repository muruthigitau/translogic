import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Copy, Plus, Printer, Trash2 } from "lucide-react";
import SendMessageButton from "@/components/pages/communication/SendMessageButton";
import { API, callPost } from "@/components/pages/common/api";
import { Button, Modal } from "@/components/pages/common/ui";
import { notify } from "@/utils/notify";

const PartyActions = ({ config, data, onChanged, onDeleted }) => {
  const navigate = useNavigate();
  const [busy, setBusy] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);

  const record = data?.name;

  const go = (name) =>
    navigate(`${config.basePath}/${encodeURIComponent(name)}`);

  const print = () => {
    if (!record) return;
    window.open(
      `/printview?doctype=${encodeURIComponent(config.partyType)}&name=${encodeURIComponent(
        record,
      )}&format=Standard&no_letterhead=0`,
      "_blank",
    );
  };

  const duplicate = async () => {
    setBusy("duplicate");
    try {
      const result = await callPost(API.party.duplicate, {
        party_type: config.partyType,
        name: record,
      });
      notify.success(`Duplicated as ${result.name}`);
      onChanged?.();
      go(result.name);
    } catch (error) {
      notify.error(error.message);
    } finally {
      setBusy("");
    }
  };

  const remove = async () => {
    setBusy("delete");
    try {
      await callPost(API.party.remove, {
        party_type: config.partyType,
        name: record,
      });
      notify.success(`${config.title} deleted`);
      setDeleteOpen(false);
      onDeleted?.();
      navigate(config.basePath);
    } catch (error) {
      notify.error(error.message);
    } finally {
      setBusy("");
    }
  };

  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        icon={ChevronLeft}
        disabled={!data?.neighbours?.previous}
        onClick={() => go(data.neighbours.previous)}
      >
        Prev
      </Button>
      <Button
        variant="secondary"
        size="sm"
        icon={ChevronRight}
        disabled={!data?.neighbours?.next}
        onClick={() => go(data.neighbours.next)}
      >
        Next
      </Button>
      <Button
        variant="secondary"
        size="sm"
        icon={Printer}
        onClick={print}
        disabled={!record}
      >
        Print
      </Button>
      <Button
        variant="secondary"
        size="sm"
        icon={Copy}
        disabled={!record || busy === "duplicate"}
        onClick={duplicate}
      >
        Duplicate
      </Button>
      <Button
        variant="danger"
        size="sm"
        icon={Trash2}
        disabled={!record}
        onClick={() => setDeleteOpen(true)}
      >
        Delete
      </Button>
      <Button size="sm" icon={Plus} onClick={() => navigate(`${config.basePath}/new`)}>
        New
      </Button>

      <SendMessageButton doctype={config.partyType} name={record} disabled={!record} />

      <Modal
        open={deleteOpen}
        title={`Delete ${record || ""}?`}
        onClose={() => setDeleteOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteOpen(false)}>
              Keep
            </Button>
            <Button variant="danger" onClick={remove} disabled={busy === "delete"}>
              {busy === "delete" ? "Deleting…" : "Delete permanently"}
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          This removes the {config.title.toLowerCase()} and its contacts/addresses
          links. Linked trade documents will block deletion.
        </p>
      </Modal>
    </>
  );
};

export default PartyActions;
