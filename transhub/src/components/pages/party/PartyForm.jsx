import { useEffect, useMemo, useState } from "react";
import { Building2, MapPin, Users } from "lucide-react";
import { joinPhone } from "@/components/pages/common/constants";
import { Button, Card } from "@/components/pages/common/ui";
import PartyBasics from "./PartyBasics";
import PartyContacts, {
  blankContact,
  contactsFromServer,
  contactsToServer,
} from "./PartyContacts";
import PartyAddresses, {
  addressesFromServer,
  addressesToServer,
} from "./PartyAddresses";
import { notify } from "@/utils/notify";

const ensureSinglePrimary = (rows) => {
  if (!rows.length) return rows;
  if (!rows.some((row) => row.is_primary)) {
    return rows.map((row, index) => ({ ...row, is_primary: index === 0 }));
  }
  let seen = false;
  return rows.map((row) => {
    if (row.is_primary && !seen) {
      seen = true;
      return row;
    }
    return { ...row, is_primary: false };
  });
};

const signature = (fields, contacts, addresses) =>
  JSON.stringify({ fields, contacts, addresses });

const PartyForm = ({ config, data, bootstrap, onSave, onDirtyChange, disabled }) => {
  const [fields, setFields] = useState(data?.fields || {});
  const [contacts, setContacts] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [baseline, setBaseline] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const nextFields = data?.fields || {};
    const nextContacts = contactsFromServer(data?.contacts || []);
    const nextAddresses = addressesFromServer(data?.addresses || []);
    setFields(nextFields);
    setContacts(nextContacts);
    setAddresses(nextAddresses);
    setBaseline(signature(nextFields, nextContacts, nextAddresses));
    onDirtyChange?.(false);
    setError("");
  }, [data, onDirtyChange]);

  useEffect(() => {
    if (!baseline) return;
    onDirtyChange?.(
      signature(fields, contacts, addresses) !== baseline,
    );
  }, [fields, contacts, addresses, baseline, onDirtyChange]);

  const defaultCountry = bootstrap?.defaults?.country || "Kenya";

  const addressTypes = useMemo(
    () => bootstrap?.address_types || ["Billing", "Shipping", "Office", "Other"],
    [bootstrap],
  );

  const handleSubmit = (event) => {
    event.preventDefault();
    setError("");

    const fail = (message) => {
      setError(message);
      notify.error(message);
    };

    if (!String(fields.party_name || "").trim()) {
      fail(`${config.title} name is required.`);
      return;
    }

    const normalizedContacts = ensureSinglePrimary(contacts);
    const missingContactDetails = normalizedContacts.find(
      (row) => !String(row.email || "").trim() && !joinPhone(row.country_code, row.number),
    );
    if (missingContactDetails) {
      fail("Every contact needs an email address or a mobile number.");
      return;
    }

    const normalizedAddresses = ensureSinglePrimary(addresses);
    const missingAddressDetails = normalizedAddresses.find(
      (row) => !row.address_line1?.trim() || !row.city?.trim(),
    );
    if (missingAddressDetails) {
      fail("Every address needs address line 1 and a city.");
      return;
    }

    onSave({
      ...fields,
      disabled: fields.disabled ? 1 : 0,
      contacts: contactsToServer(normalizedContacts),
      addresses: addressesToServer(normalizedAddresses),
    });
  };

  return (
    <form id="party-detail-form" onSubmit={handleSubmit} className="space-y-4">
      <Card icon={Building2} title="Basic details" description="Name, tax identity, currency and ownership.">
        <PartyBasics
          config={config}
          fields={fields}
          bootstrap={bootstrap}
          disabled={disabled}
          onChange={setFields}
        />
      </Card>

      <Card
        icon={Users}
        title="Contacts"
        description="Optional. The primary contact drives print, email, SMS and WhatsApp actions."
        actions={
          <Button
            variant="secondary"
            size="sm"
            type="button"
            onClick={() =>
              setContacts([
                ...contacts,
                blankContact(!contacts.length, fields.party_name || ""),
              ])
            }
          >
            Add contact
          </Button>
        }
      >
        <PartyContacts
          contacts={contacts}
          onChange={setContacts}
          defaultName={fields.party_name || ""}
        />
      </Card>

      <Card
        icon={MapPin}
        title="Addresses"
        description="Optional. The primary address is used on quotations, invoices and delivery notes."
      >
        <PartyAddresses
          addresses={addresses}
          onChange={setAddresses}
          countries={bootstrap?.countries || []}
          addressTypes={addressTypes}
          defaultCountry={defaultCountry}
        />
      </Card>

      {error ? (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </p>
      ) : null}
    </form>
  );
};

export default PartyForm;
