import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import { API, callGet } from "@/components/pages/common/api";
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  Spinner,
  Tabs,
} from "@/components/pages/common/ui";
import { money, shortDate, statusTone } from "@/components/pages/common/constants";

const columnsFor = (doctype) => {
  const status = {
    key: "status",
    label: "Status",
    render: (row) => (
      <Badge tone={statusTone(row.status)}>{row.status || "—"}</Badge>
    ),
  };
  const total = {
    key: "grand_total",
    label: "Total",
    align: "right",
    render: (row) => money(row.grand_total, row.currency),
  };

  if (doctype === "Crossborder Item") {
    return [
      { key: "name", label: "Item #" },
      { key: "item_name", label: "Name" },
      status,
      { key: "weight", label: "Weight" },
      {
        key: "price",
        label: "Price",
        align: "right",
        render: (row) => money(row.price),
      },
      { key: "modified", label: "Updated", render: (row) => shortDate(row.modified) },
    ];
  }
  if (doctype === "Quotation") {
    return [
      { key: "name", label: "Quotation" },
      {
        key: "transaction_date",
        label: "Date",
        render: (row) => shortDate(row.transaction_date),
      },
      total,
      status,
    ];
  }
  if (doctype === "Sales Order") {
    return [
      { key: "name", label: "Order" },
      {
        key: "transaction_date",
        label: "Date",
        render: (row) => shortDate(row.transaction_date),
      },
      {
        key: "delivery_date",
        label: "Delivery",
        render: (row) => shortDate(row.delivery_date),
      },
      total,
      status,
    ];
  }
  if (doctype === "Sales Invoice") {
    return [
      { key: "name", label: "Invoice" },
      {
        key: "posting_date",
        label: "Date",
        render: (row) => shortDate(row.posting_date),
      },
      total,
      {
        key: "outstanding_amount",
        label: "Outstanding",
        align: "right",
        render: (row) => money(row.outstanding_amount, row.currency),
      },
      status,
    ];
  }
  return [
    { key: "name", label: "Delivery Note" },
    {
      key: "posting_date",
      label: "Date",
      render: (row) => shortDate(row.posting_date),
    },
    total,
    status,
  ];
};

const PartyRelated = ({ partyType, name }) => {
  const [loading, setLoading] = useState(true);
  const [sections, setSections] = useState([]);
  const [active, setActive] = useState("crossborder_items");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    if (!name) return undefined;
    let mounted = true;
    setLoading(true);
    setError("");
    callGet(API.party.related, { party_type: partyType, name })
      .then((response) => {
        if (!mounted) return;
        setSections(response?.sections || []);
      })
      .catch((err) => mounted && setError(err.message))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [partyType, name]);

  if (!name) {
    return (
      <EmptyState
        title="Save this record first"
        description="Connected crossborder items and trade documents appear here once the record exists."
      />
    );
  }
  if (loading) return <Spinner label="Loading connections" />;
  if (error) {
    return <EmptyState title="Could not load connections" description={error} />;
  }

  const section = sections.find((item) => item.key === active) || sections[0];

  return (
    <div className="space-y-3">
      <Tabs
        tabs={sections.map((item) => ({
          key: item.key,
          label: item.label,
          count: item.count,
        }))}
        active={section?.key}
        onChange={setActive}
      />

      {section ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-500">
              {section.count} {section.count === 1 ? "record" : "records"} linked to
              this {partyType.toLowerCase()}.
            </p>
            <Button
              variant="secondary"
              size="sm"
              icon={ExternalLink}
              onClick={() => navigate(section.route)}
            >
              Open {section.label}
            </Button>
          </div>
          <DataTable
            columns={columnsFor(section.doctype)}
            rows={section.rows}
            onRowClick={(row) =>
              navigate(`${section.route}/${encodeURIComponent(row.name)}`)
            }
            empty={
              <EmptyState
                title={`No ${section.label.toLowerCase()} yet`}
                description="Create one from the main navigation and it will show up here."
              />
            }
          />
        </>
      ) : null}
    </div>
  );
};

export default PartyRelated;
