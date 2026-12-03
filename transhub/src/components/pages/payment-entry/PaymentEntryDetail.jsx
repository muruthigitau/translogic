import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Banknote, CheckCircle2, Save, Trash2, XCircle } from "lucide-react";
import { useNavbar } from "@/contexts/NavbarContext";
import { useModal } from "@/contexts/ModalContext";
import DocLink from "@/components/common/DocLink";
import SendMessageButton from "@/components/pages/communication/SendMessageButton";
import { API, callGet, callPost } from "@/components/pages/common/api";
import DetailShell from "@/components/pages/common/DetailShell";
import useDeskDocument from "@/components/pages/common/useDeskDocument";
import {
  Badge,
  Button,
  Card,
  Field,
  Select,
  Spinner,
  TextInput,
  Textarea,
} from "@/components/pages/common/ui";
import DocumentActivity from "@/components/form/DocumentActivity";
import RightSidebar from "@/components/form/RightSidebar";
import PartyPicker from "@/components/pages/party/PartyPicker";
import { docStatusLabel, money, statusTone } from "@/components/pages/common/constants";
import InvoiceAllocator from "./InvoiceAllocator";
import { notify } from "@/utils/notify";

const BASE_PATH = "/payment-entry";

const emptyFields = {
  customer: "",
  company: "",
  posting_date: "",
  mode_of_payment: "",
  bank_account: "",
  paid_to: "",
  reference_no: "",
  reference_date: "",
  remarks: "",
  paid_amount: "",
};

const fieldsFromDocument = (doc) => ({
  customer: doc?.fields?.party || "",
  company: doc?.fields?.company || "",
  posting_date: doc?.fields?.posting_date || "",
  mode_of_payment: doc?.fields?.mode_of_payment || "",
  bank_account: doc?.fields?.bank_account || "",
  paid_to: doc?.fields?.paid_to || "",
  reference_no: doc?.fields?.reference_no || "",
  reference_date: doc?.fields?.reference_date || "",
  remarks: doc?.fields?.remarks || "",
  paid_amount: Number(doc?.fields?.paid_amount || 0),
});

const allocationsFromDocument = (doc) => {
  const allocations = {};
  (doc?.references || []).forEach((row) => {
    if (row.reference_name) allocations[row.reference_name] = Number(row.allocated_amount || 0);
  });
  return allocations;
};

const PaymentEntryDetail = () => {
  const { id } = useParams();
  const isNew = !id || id === "new";
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { updateDashboardText, updatePageInfo } = useNavbar();
  const { confirm } = useModal();

  const [bootstrap, setBootstrap] = useState(null);
  const [doc, setDoc] = useState(null);
  const [fields, setFields] = useState(emptyFields);
  const [invoices, setInvoices] = useState([]);
  const [allocations, setAllocations] = useState({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [invoicesLoading, setInvoicesLoading] = useState(false);
  const [busy, setBusy] = useState("");

  const { reloadDesk } = useDeskDocument("Payment Entry", isNew ? null : id);

  const readOnly = Boolean(doc?.docstatus);
  const savedState = doc?.name
    ? JSON.stringify({ fields: fieldsFromDocument(doc), allocations: allocationsFromDocument(doc) })
    : "";
  const dirty = Boolean(doc?.name) && savedState !== JSON.stringify({ fields, allocations });
  const selectedAccount = (bootstrap?.bank_cash_accounts || []).find(
    (row) => row.name === fields.paid_to,
  );
  const currency =
    selectedAccount?.account_currency ||
    doc?.fields?.paid_to_account_currency ||
    bootstrap?.currency;

  const patch = (key, value) =>
    setFields((current) => {
      if (key === "mode_of_payment") {
        // A mode of payment carries its own default bank/cash account.
        const mode = (bootstrap?.mode_of_payments || []).find((row) => row.name === value);
        return {
          ...current,
          mode_of_payment: value,
          paid_to: mode?.default_account || current.paid_to,
        };
      }
      if (key === "bank_account") {
        // Picking a bank account sets its ledger account on the payment.
        const bank = (bootstrap?.bank_accounts || []).find((row) => row.name === value);
        return { ...current, bank_account: value, paid_to: bank?.account || current.paid_to };
      }
      return { ...current, [key]: value };
    });


  useEffect(() => {
    updateDashboardText("Payment Entry");
    updatePageInfo({ text: "Payment Entry", link: BASE_PATH });

    let mounted = true;
    setLoading(true);
    Promise.all([
      callGet(API.payment.bootstrap, {}),
      isNew ? Promise.resolve(null) : callGet(API.payment.get, { name: id }),
    ])
      .then(([options, document]) => {
        if (!mounted) return;
        setBootstrap(options);
        if (document) {
          setDoc(document);
          setFields(fieldsFromDocument(document));
          setAllocations(allocationsFromDocument(document));
        } else {
          const invoice = searchParams.get("invoice");
          const amount = Number(searchParams.get("amount") || 0);
          setFields({
            ...emptyFields,
            company: options?.company || "",
            posting_date: options?.posting_date || "",
            customer: searchParams.get("customer") || "",
            paid_amount: amount || "",
          });
          if (invoice) setAllocations({ [invoice]: amount || 0 });
        }
      })
      .catch((error) => notify.error(error.message))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isNew]);

  useEffect(() => {
    if (!fields.customer) {
      setInvoices([]);
      return undefined;
    }
    let mounted = true;
    setInvoicesLoading(true);
    const timer = setTimeout(() => {
      callGet(API.payment.outstanding, {
        customer: fields.customer,
        company: fields.company || undefined,
        posting_date: fields.posting_date || undefined,
        search,
      })
        .then((rows) => {
          if (!mounted) return;
          const list = [...(rows || [])];
          // Keep already-allocated references visible even when they no longer
          // show up as outstanding (e.g. settled in the meantime).
          (doc?.references || []).forEach((reference) => {
            if (!list.some((row) => row.name === reference.reference_name)) {
              list.push({
                name: reference.reference_name,
                posting_date: reference.due_date,
                due_date: reference.due_date,
                invoice_amount: reference.total_amount,
                outstanding_amount: reference.outstanding_amount,
              });
            }
          });
          setInvoices(list);
        })
        .catch((error) => mounted && notify.error(error.message))
        .finally(() => mounted && setInvoicesLoading(false));
    }, 250);
    return () => {
      mounted = false;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fields.customer, fields.company, fields.posting_date, search]);

  const totalAllocated = useMemo(
    () => Object.values(allocations).reduce((sum, value) => sum + Number(value || 0), 0),
    [allocations],
  );

  const unallocated = Number(fields.paid_amount || 0) - totalAllocated;

  const changeAllocation = (name, value) =>
    setAllocations((current) => {
      const next = { ...current };
      if (value === undefined) delete next[name];
      else next[name] = value;
      return next;
    });

  const allocateInFull = () => {
    let remaining = Number(fields.paid_amount || 0);
    const next = {};
    invoices.forEach((invoice) => {
      if (remaining <= 0) return;
      const take = Math.min(remaining, Number(invoice.outstanding_amount || 0));
      if (take > 0) {
        next[invoice.name] = Number(take.toFixed(2));
        remaining -= take;
      }
    });
    setAllocations(next);
  };

  const buildPayload = (submit) =>
    JSON.stringify({
      ...fields,
      submit: submit ? 1 : 0,
      allocations: Object.entries(allocations)
        .map(([reference_name, allocated_amount]) => ({
          reference_name,
          allocated_amount: Number(allocated_amount || 0),
        }))
        .filter((row) => row.allocated_amount > 0),
    });

  const validate = () => {
    if (!fields.customer) {
      notify.error("Select a customer");
      return false;
    }
    if (Number(fields.paid_amount || 0) <= 0) {
      notify.error("Enter the amount received");
      return false;
    }
    const account = (bootstrap?.bank_cash_accounts || []).find(
      (row) => row.name === fields.paid_to,
    );
    if (account?.account_type === "Bank" && !fields.reference_no) {
      notify.error("A bank receipt needs a reference number");
      return false;
    }
    const overAllocated = Object.entries(allocations).find(([name, value]) => {
      const invoice = invoices.find((row) => row.name === name);
      return invoice && Number(value || 0) - Number(invoice.outstanding_amount || 0) > 0.005;
    });
    if (overAllocated) {
      notify.error(`Allocated amount exceeds the outstanding of ${overAllocated[0]}`);
      return false;
    }
    if (totalAllocated - Number(fields.paid_amount || 0) > 0.005) {
      notify.error("Allocated amount is more than the amount received");
      return false;
    }
    return true;
  };

  const save = async () => {
    if (!validate()) return;
    setBusy("save");
    try {
      const response = isNew
        ? await callPost(API.payment.create, { data: buildPayload(false) })
        : await callPost(API.payment.save, { name: id, data: buildPayload(false) });

      setDoc(response);
      setFields(fieldsFromDocument(response));
      setAllocations(allocationsFromDocument(response));
      notify.success("Payment saved");

      if (isNew) {
        navigate(`${BASE_PATH}/${encodeURIComponent(response.name)}`, { replace: true });
      } else {
        await reloadDesk?.();
      }
    } catch (error) {
      notify.error(error.message);
    } finally {
      setBusy("");
    }
  };

  const runAction = async (action, method, prompt) => {
    if (prompt) {
      const confirmed = await confirm({
        title: prompt.title,
        message: prompt.message,
        tone: action === "cancel" ? "danger" : "primary",
        confirmText: prompt.confirmText,
      });
      if (!confirmed) return;
    }
    setBusy(action);
    try {
      const response = await callPost(method, { name: id });
      setDoc(response);
      notify.success(`Payment ${action === "submit" ? "submitted" : "cancelled"}`);
      await reloadDesk?.();
    } catch (error) {
      notify.error(error.message);
    } finally {
      setBusy("");
    }
  };

  const remove = async () => {
    const confirmed = await confirm({
      title: "Delete Payment Entry?",
      message: `${id} will be deleted permanently.`,
      tone: "danger",
      confirmText: "Delete payment",
    });
    if (!confirmed) return;
    try {
      await callPost(API.payment.remove, { name: id });
      notify.success("Payment deleted");
      navigate(BASE_PATH);
    } catch (error) {
      notify.error(error.message);
    }
  };

  if (loading) return <Spinner label="Loading Payment Entry" />;

  return (
    <DetailShell
      title={doc?.name || "New Payment Entry"}
      backLink={BASE_PATH}
      badges={
        <>
          <Badge tone={statusTone(doc?.fields?.status)}>{doc?.fields?.status || "Draft"}</Badge>
          <span>{docStatusLabel(doc?.docstatus)}</span>
          {fields.customer ? (
            <DocLink doctype="Customer" name={fields.customer} />
          ) : null}
          {fields.paid_amount ? (
            <span>{money(fields.paid_amount, currency)}</span>
          ) : null}
        </>
      }
      actions={
        <>
          <SendMessageButton doctype="Payment Entry" name={doc?.name} disabled={!doc?.name} />
          {!readOnly ? (
            <Button
              size="sm"
              icon={Save}
              disabled={Boolean(busy)}
              onClick={save}
            >
              {busy === "save" ? "Saving…" : "Save"}
            </Button>
          ) : null}
          {doc?.docstatus === 0 && !isNew ? (
            <Button
              variant="success"
              size="sm"
              icon={CheckCircle2}
              disabled={Boolean(busy) || dirty}
              title={dirty ? "Save your changes first" : "Submit and post this receipt"}
              onClick={() =>
                runAction("submit", API.payment.submit, {
                  title: "Submit Payment Entry?",
                  message: `${doc.name} will be submitted and posted to the ledger.`,
                  confirmText: "Submit payment",
                })
              }
            >
              Submit
            </Button>
          ) : null}
          {doc?.docstatus === 1 ? (
            <Button
              variant="danger"
              size="sm"
              icon={XCircle}
              disabled={busy === "cancel"}
              onClick={() =>
                runAction("cancel", API.payment.cancel, {
                  title: "Cancel Payment Entry?",
                  message: `${doc.name} will be cancelled. This cannot be undone.`,
                  confirmText: "Cancel payment",
                })
              }
            >
              {busy === "cancel" ? "Cancelling…" : "Cancel"}
            </Button>
          ) : null}
          {doc?.docstatus === 0 && !isNew ? (
            <Button variant="danger" size="sm" icon={Trash2} onClick={remove}>
              Delete
            </Button>
          ) : null}
        </>
      }
      sidebar={
        isNew ? null : (
          <>
            <Card icon={Banknote} title="Allocation summary">
              <dl className="space-y-2 text-xs text-slate-600">
                <div className="flex justify-between">
                  <dt>Received</dt>
                  <dd className="font-semibold">{money(fields.paid_amount, currency)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Allocated</dt>
                  <dd className="font-semibold">{money(totalAllocated, currency)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Unallocated</dt>
                  <dd className="font-semibold">{money(unallocated, currency)}</dd>
                </div>
                {doc?.fields?.paid_from ? (
                  <div className="flex justify-between gap-2">
                    <dt>Receivable</dt>
                    <dd className="text-right text-[11px] text-slate-500">
                      {doc.fields.paid_from}
                    </dd>
                  </div>
                ) : null}
                {doc?.fields?.paid_to ? (
                  <div className="flex justify-between gap-2">
                    <dt>Bank / Cash</dt>
                    <dd className="text-right text-[11px] text-slate-500">
                      {doc.fields.paid_to}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </Card>
            <RightSidebar reloadData={async () => reloadDesk?.()} />
          </>
        )
      }
      activity={isNew ? null : <DocumentActivity reloadData={async () => reloadDesk?.()} />}
    >
      <Card
        icon={Banknote}
        title="Receipt details"
        description="A payment always belongs to a customer. Link invoices further down to settle them."
      >
        <fieldset disabled={readOnly} className="grid gap-3 md:grid-cols-2">
          <PartyPicker
            doctype="Customer"
            label="Customer"
            required
            disabled={readOnly}
            value={fields.customer || ""}
            onChange={({ name }) => patch("customer", name)}
          />

          <Field label="Amount received" required>
            <TextInput
              type="number"
              step="0.01"
              value={fields.paid_amount ?? ""}
              onChange={(event) => patch("paid_amount", event.target.value)}
            />
          </Field>

          <Field label="Posting date">
            <TextInput
              type="date"
              value={String(fields.posting_date || "").slice(0, 10)}
              onChange={(event) => patch("posting_date", event.target.value)}
            />
          </Field>

          <Field label="Company">
            <Select
              value={fields.company || ""}
              options={bootstrap?.companies || []}
              onChange={(event) => patch("company", event.target.value)}
            />
          </Field>

          <Field label="Mode of payment" hint="Sets the default bank/cash account.">
            <Select
              value={fields.mode_of_payment || ""}
              onChange={(event) => patch("mode_of_payment", event.target.value)}
            >
              <option value="">—</option>
              {(bootstrap?.mode_of_payments || []).map((option) => (
                <option key={option.name} value={option.name}>
                  {option.name}
                  {option.default_account ? ` · ${option.default_account}` : ""}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Bank account" hint="Bank Account; its ledger account fills in below.">
            <Select
              value={fields.bank_account || ""}
              onChange={(event) => patch("bank_account", event.target.value)}
            >
              <option value="">—</option>
              {(bootstrap?.bank_accounts || []).map((option) => (
                <option key={option.name} value={option.name}>
                  {option.account_name || option.name}
                  {option.bank ? ` · ${option.bank}` : ""}
                  {option.account_currency ? ` (${option.account_currency})` : ""}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Bank / cash account" hint="Ledger account the money lands in.">
            <Select
              value={fields.paid_to || ""}
              onChange={(event) => patch("paid_to", event.target.value)}
            >
              <option value="">—</option>
              {(bootstrap?.bank_cash_accounts || []).map((option) => (
                <option key={option.name} value={option.name}>
                  {option.name} ({option.account_currency})
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Reference no." hint="Required for bank receipts.">
            <TextInput
              value={fields.reference_no || ""}
              placeholder="Cheque / transaction number"
              onChange={(event) => patch("reference_no", event.target.value)}
            />
          </Field>

          <Field label="Reference date">
            <TextInput
              type="date"
              value={String(fields.reference_date || "").slice(0, 10)}
              onChange={(event) => patch("reference_date", event.target.value)}
            />
          </Field>

          <Field label="Remarks" className="md:col-span-2">
            <Textarea
              rows={2}
              value={fields.remarks || ""}
              onChange={(event) => patch("remarks", event.target.value)}
            />
          </Field>
        </fieldset>
      </Card>

      <Card
        icon={Banknote}
        title="Allocate to invoices"
        description="Pick the unpaid or partially paid invoices this receipt settles."
        actions={
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span>Received {money(fields.paid_amount, currency)}</span>
            <span className="font-semibold text-slate-700">
              Unallocated {money(unallocated, currency)}
            </span>
          </div>
        }
      >
        <InvoiceAllocator
          invoices={invoices}
          allocations={allocations}
          search={search}
          onSearch={setSearch}
          onChange={changeAllocation}
          onAllocateFull={allocateInFull}
          currency={currency}
          loading={invoicesLoading}
          disabled={readOnly || !fields.customer}
        />
      </Card>
    </DetailShell>
  );
};

export default PaymentEntryDetail;
