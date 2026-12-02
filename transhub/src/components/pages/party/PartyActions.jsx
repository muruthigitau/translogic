import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Mail,
  MessageSquare,
  Plus,
  Printer,
  Trash2,
} from "lucide-react";
import { API, callPost } from "@/components/pages/common/api";
import { Button, Modal } from "@/components/pages/common/ui";
import { notify } from "@/utils/notify";

const PartyActions = ({ config, data, onChanged, onDeleted }) => {
  const navigate = useNavigate();
  const [busy, setBusy] = useState("");
  const [messageOpen, setMessageOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [channel, setChannel] = useState("Email");
  const [subject, setSubject] = useState("Message from TransLogic");
  const [message, setMessage] = useState("");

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

  const send = async () => {
    setBusy("message");
    try {
      const result = await callPost(API.party.message, {
        party_type: config.partyType,
        name: record,
        channel,
        subject,
        message,
      });
      notify.success(`${result.channel} sent to ${result.recipient}`);
      setMessageOpen(false);
      setMessage("");
    } catch (error) {
      notify.error(error.message);
    } finally {
      setBusy("");
    }
  };

  const recipients =
    data?.contacts?.find((row) => row.is_primary) || data?.contacts?.[0];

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
        icon={Mail}
        disabled={!record}
        onClick={() => {
          setChannel("Email");
          setMessageOpen(true);
        }}
      >
        Email
      </Button>
      <Button
        variant="secondary"
        size="sm"
        icon={MessageSquare}
        disabled={!record}
        onClick={() => {
          setChannel("SMS");
          setMessageOpen(true);
        }}
      >
        Message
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

      <Modal
        open={messageOpen}
        title={`Send ${channel}`}
        onClose={() => setMessageOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setMessageOpen(false)}>
              Cancel
            </Button>
            <Button onClick={send} disabled={busy === "message" || !message.trim()}>
              {busy === "message" ? "Sending…" : "Send"}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <label className="block text-xs font-semibold uppercase text-slate-500">
            Channel
            <select
              value={channel}
              onChange={(event) => setChannel(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="Email">Email</option>
              <option value="SMS">SMS</option>
              <option value="WhatsApp">WhatsApp</option>
            </select>
          </label>
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
            Sending to{" "}
            <span className="font-semibold text-slate-700">
              {channel === "Email"
                ? recipients?.email || data?.fields?.email_id || "no email"
                : recipients?.mobile || data?.fields?.mobile_no || "no mobile"}
            </span>
          </p>
          {channel === "Email" ? (
            <label className="block text-xs font-semibold uppercase text-slate-500">
              Subject
              <input
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </label>
          ) : null}
          <label className="block text-xs font-semibold uppercase text-slate-500">
            Message
            <textarea
              rows={5}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              placeholder="Type your message…"
            />
          </label>
        </div>
      </Modal>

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
