import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Save } from "lucide-react";
import { API, callGet, callPost } from "@/components/pages/common/api";
import DetailShell from "@/components/pages/common/DetailShell";
import { Badge, Button, Spinner } from "@/components/pages/common/ui";
import useDeskDocument from "@/components/pages/common/useDeskDocument";
import DocumentActivity from "@/components/form/DocumentActivity";
import RightSidebar from "@/components/form/RightSidebar";
import { useNavbar } from "@/contexts/NavbarContext";
import PartyActions from "./PartyActions";
import PartyForm from "./PartyForm";
import PartyRelated from "./PartyRelated";
import { getPartyConfig } from "./partyConfig";
import { notify } from "@/utils/notify";

const PartyDetailPage = ({ configKey }) => {
  const config = getPartyConfig(configKey);
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = !id || id === "new";

  const [bootstrap, setBootstrap] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [tab, setTab] = useState("profile");
  const [reloadKey, setReloadKey] = useState(0);

  const { reloadDesk } = useDeskDocument(config.partyType, data?.name);
  const { updateDashboardText, updatePageInfo } = useNavbar();

  useEffect(() => {
    updateDashboardText(config.title);
    updatePageInfo({ text: config.title, link: config.basePath });
  }, [
    config.title,
    config.basePath,
    updateDashboardText,
    updatePageInfo,
  ]);

  const reloadAll = async () => {
    if (reloadDesk) await reloadDesk();
    setReloadKey((key) => key + 1);
  };

  useEffect(() => {
    callGet(API.party.bootstrap)
      .then(setBootstrap)
      .catch((error) => notify.error(error.message));
  }, []);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setDirty(false);
    callGet(API.party.get, {
      party_type: config.partyType,
      name: isNew ? "" : id,
    })
      .then((response) => {
        if (mounted) setData(response);
      })
      .catch((error) => {
        if (!mounted) return;
        notify.error(error.message);
        navigate(config.basePath);
      })
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [config.partyType, config.basePath, id, isNew, reloadKey, navigate]);

  const save = async (payload) => {
    setSaving(true);
    try {
      const response = await callPost(API.party.save, {
        party_type: config.partyType,
        name: data?.name || undefined,
        data: JSON.stringify(payload),
      });
      setData(response);
      notify.success(`${config.title} saved`);
      if (!data?.name) {
        navigate(`${config.basePath}/${encodeURIComponent(response.name)}`, {
          replace: true,
        });
      }
      setReloadKey((key) => key + 1);
    } catch (error) {
      notify.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const submitParty = () => {
    const form = document.getElementById("party-detail-form");
    if (!form) return;
    if (form.requestSubmit) form.requestSubmit();
    else form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
  };

  if (loading || !data) return <Spinner label={`Loading ${config.title}`} />;

  const fields = data.fields || {};

  return (
    <DetailShell
      title={data.name || `New ${config.title}`}
      backLink={config.basePath}
      badges={
        <>
          <Badge tone="purple">{config.partyType}</Badge>
          {fields.type ? <span>{fields.type}</span> : null}
          {fields.tax_id ? <span>VAT/Tax: {fields.tax_id}</span> : null}
          {fields.mobile_no ? <span>{fields.mobile_no}</span> : null}
          {fields.email_id ? <span>{fields.email_id}</span> : null}
        </>
      }
      actions={
        <>
          <PartyActions
            config={config}
            data={data}
            onChanged={() => setReloadKey((key) => key + 1)}
          />
          {tab === "profile" && dirty ? (
            <Button
              type="button"
              onClick={submitParty}
              size="sm"
              icon={Save}
              disabled={saving}
              className="order-first md:order-last"
            >
              {saving
                ? "Saving…"
                : data.name
                  ? "Save changes"
                  : `Create ${config.title}`}
            </Button>
          ) : null}
        </>
      }
      tabs={[
        { key: "profile", label: "Profile" },
        { key: "connections", label: "Connections" },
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
      {tab === "profile" ? (
        <PartyForm
          key={data.name || "new"}
          config={config}
          data={data}
          bootstrap={bootstrap}
          onSave={save}
          onDirtyChange={setDirty}
        />
      ) : (
        <PartyRelated partyType={config.partyType} name={data.name} />
      )}
    </DetailShell>
  );
};

export default PartyDetailPage;
