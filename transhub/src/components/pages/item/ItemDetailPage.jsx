import { Boxes, FileText, QrCode, Save, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useNavbar } from "@/contexts/NavbarContext";
import DocLink from "@/components/common/DocLink";
import SendMessageButton from "@/components/pages/communication/SendMessageButton";
import { API, callGet, callPost } from "@/components/pages/common/api";
import DetailShell from "@/components/pages/common/DetailShell";
import useDeskDocument from "@/components/pages/common/useDeskDocument";
import {
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  Spinner,
} from "@/components/pages/common/ui";
import { money, shortDate, statusTone } from "@/components/pages/common/constants";
import DocumentActivity from "@/components/form/DocumentActivity";
import RightSidebar from "@/components/form/RightSidebar";
import ItemActions from "./ItemActions";
import ItemFields from "./ItemFields";
import ItemParties from "./ItemParties";
import { notify } from "@/utils/notify";

const BASE = "/crossborder-item";

const ItemDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = !id || id === "new";
  const { updateDashboardText, updatePageInfo } = useNavbar();

  const [bootstrap, setBootstrap] = useState(null);
  const [data, setData] = useState(null);
  const [fields, setFields] = useState({});
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState("details");
  const [reloadKey, setReloadKey] = useState(0);

  const { reloadDesk } = useDeskDocument("Crossborder Item", data?.name);

  const reloadAll = async () => {
    if (reloadDesk) await reloadDesk();
    setReloadKey((key) => key + 1);
  };

  useEffect(() => {
    updateDashboardText("Crossborder Item");
    updatePageInfo({ text: "Crossborder Item", link: BASE });
    callGet(API.item.bootstrap)
      .then(setBootstrap)
      .catch((error) => notify.error(error.message));
  }, [updateDashboardText, updatePageInfo]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    callGet(API.item.get, { name: isNew ? "" : id })
      .then((response) => {
        if (!mounted) return;
        setData(response);
        setFields(response?.fields || {});
      })
      .catch((error) => {
        if (!mounted) return;
        notify.error(error.message);
        navigate(BASE);
      })
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [id, isNew, reloadKey, navigate]);

  useEffect(() => {
    if (!data?.name) {
      setRelated([]);
      return undefined;
    }
    callGet(API.item.related, { name: data.name })
      .then((response) => setRelated(response || []))
      .catch(() => setRelated([]));
    return undefined;
  }, [data?.name]);

  const save = async () => {
    if (!String(fields.item_name || "").trim()) {
      notify.error("Item name is required");
      return;
    }
    if (!fields.company) {
      notify.error("Company is required");
      return;
    }
    if (!fields.customer) {
      notify.error("Customer is required");
      return;
    }
    if (!fields.received_at || !fields.destination) {
      notify.error(
        `Set the default Received At and Destination locations for ${fields.company} in TransLogic Settings`,
      );
      return;
    }
    setSaving(true);
    try {
      const response = await callPost(API.item.save, {
        name: data?.name || undefined,
        data: JSON.stringify(fields),
      });
      setData(response);
      setFields(response.fields || {});
      notify.success("Item saved");
      if (!data?.name) {
        navigate(`${BASE}/${encodeURIComponent(response.name)}`, { replace: true });
      }
      setReloadKey((key) => key + 1);
    } catch (error) {
      notify.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading || !data) return <Spinner label="Loading item" />;

  const dirty = JSON.stringify(fields) !== JSON.stringify(data.fields || {});

  return (
    <DetailShell
      title={data.name || "New crossborder item"}
      backLink={BASE}
      badges={
        <>
          <Badge tone={statusTone(fields.status)}>{fields.status || "New"}</Badge>
          {fields.company ? <span>{fields.company}</span> : null}
          {fields.customer_name || fields.customer ? (
            fields.customer ? (
              <DocLink doctype="Customer" name={fields.customer}>
                {fields.customer_name || fields.customer}
              </DocLink>
            ) : (
              <span>{fields.customer_name}</span>
            )
          ) : null}
          {fields.received_at ? <span>from {fields.received_at}</span> : null}
          {fields.destination ? <span>to {fields.destination}</span> : null}
          {fields.weight ? <span>{fields.weight}</span> : null}
          {fields.packaging_type ? <span>{fields.packaging_type}</span> : null}
        </>
      }
      actions={
        <>
          <ItemActions data={data} navigate={navigate} />
          {data.name ? <SendMessageButton doctype="Crossborder Item" name={data.name} /> : null}
          {dirty ? (
            <Button
              size="sm"
              icon={Save}
              onClick={save}
              disabled={saving}
              className="order-first md:order-last"
            >
              {saving ? "Saving…" : "Save item"}
            </Button>
          ) : null}
        </>
      }
      tabs={[
        { key: "details", label: "Details" },
        { key: "documents", label: "Documents", count: related.length },
      ]}
      activeTab={tab}
      onTabChange={setTab}
      sidebar={
        data.name ? <RightSidebar reloadData={reloadAll} /> : null
      }
      activity={
        data.name ? <DocumentActivity reloadData={reloadAll} /> : null
      }
    >

      {tab === "details" ? (
        <div className="space-y-4">
          <Card icon={Boxes} title="Item details">
            <ItemFields fields={fields} bootstrap={bootstrap} onChange={setFields} />
          </Card>

          <Card
            icon={Users}
            title="Customer and supplier"
            description="Pick a Customer or Crossborder Supplier on either side."
          >
            <ItemParties fields={fields} onChange={setFields} />
          </Card>

          {fields.qr_code || fields.barcode ? (
            <Card icon={QrCode} title="Labels" description="Generated automatically on save.">
              <div className="flex flex-wrap gap-6">
                {fields.qr_code ? (
                  <div className="text-center">
                    <img
                      src={fields.qr_code}
                      alt="QR code"
                      className="h-32 w-32 rounded-lg border border-slate-100 object-contain p-1"
                    />
                    <p className="mt-1 text-xs text-slate-500">QR code</p>
                  </div>
                ) : null}
                {fields.barcode ? (
                  <div className="text-center">
                    <img
                      src={fields.barcode}
                      alt="Barcode"
                      className="h-32 w-52 rounded-lg border border-slate-100 object-contain p-1"
                    />
                    <p className="mt-1 text-xs text-slate-500">Barcode</p>
                  </div>
                ) : null}
              </div>
            </Card>
          ) : null}
        </div>
      ) : (
        <Card icon={FileText} title="Linked documents">
          <DataTable
            columns={[
              { key: "doctype", label: "Type" },
              { key: "name", label: "Document" },
              {
                key: "transaction_date",
                label: "Date",
                render: (row) => shortDate(row.transaction_date),
              },
              {
                key: "grand_total",
                label: "Total",
                align: "right",
                render: (row) => money(row.grand_total, row.currency),
              },
              {
                key: "status",
                label: "Status",
                render: (row) => (
                  <Badge tone={statusTone(row.status)}>{row.status || "—"}</Badge>
                ),
              },
            ]}
            rows={related}
            onRowClick={(row) =>
              navigate(`${row.route}/${encodeURIComponent(row.name)}`)
            }
            empty={
              <EmptyState
                title="Not linked to a sales document yet"
                description="Quotations, orders, invoices and delivery notes that include this item appear here."
              />
            }
          />
        </Card>
      )}
    </DetailShell>
  );
};

export default ItemDetailPage;
