import { Mail, Phone, Plus, Star, Trash2, UserRound } from "lucide-react";
import {
  COUNTRY_CODES,
  DEFAULT_COUNTRY_CODE,
  joinPhone,
  newKey,
  splitPhone,
} from "@/components/pages/common/constants";
import {
  Badge,
  Button,
  Field,
  Select,
  TextInput,
} from "@/components/pages/common/ui";

export const blankContact = (isPrimary = false, defaultName = "") => ({
  _key: newKey(),
  name: null,
  full_name: defaultName,
  designation: "",
  email: "",
  country_code: DEFAULT_COUNTRY_CODE,
  number: "",
  is_primary: isPrimary,
});

export const contactsFromServer = (contacts = []) =>
  contacts.map((contact) => {
    const { code, number } = splitPhone(contact.mobile);
    return {
      _key: contact.name || newKey(),
      name: contact.name || null,
      full_name: contact.full_name || "",
      designation: contact.designation || "",
      email: contact.email || "",
      country_code: code,
      number,
      is_primary: Boolean(contact.is_primary),
    };
  });

export const contactsToServer = (contacts = []) =>
  contacts.map((contact) => ({
    name: contact.name,
    full_name: contact.full_name,
    designation: contact.designation,
    email: contact.email,
    mobile: joinPhone(contact.country_code, contact.number),
    is_primary: contact.is_primary ? 1 : 0,
  }));

const PartyContacts = ({ contacts, onChange, defaultName = "" }) => {
  const update = (key, patch) =>
    onChange(contacts.map((row) => (row._key === key ? { ...row, ...patch } : row)));

  const remove = (key) => onChange(contacts.filter((row) => row._key !== key));

  const makePrimary = (key) =>
    onChange(contacts.map((row) => ({ ...row, is_primary: row._key === key })));

  const countryOptions = (current) => {
    const options = COUNTRY_CODES.map((item) => ({
      value: item.code,
      label: `${item.code} ${item.country}`,
    }));
    // Keep older records with a dial code outside Kenya/SADC editable.
    if (current && !COUNTRY_CODES.some((item) => item.code === current)) {
      options.unshift({ value: current, label: `${current} (other)` });
    }
    return options;
  };

  return (
    <div className="space-y-3">
      {contacts.length === 0 ? (
        <p className="rounded-xl border border-dashed border-amber-200 bg-amber-50/60 px-3 py-3 text-xs text-amber-700">
          Optional — add a contact and give it an email address or mobile number.
        </p>
      ) : null}

      {contacts.map((contact, index) => (
        <div
          key={contact._key}
          className="rounded-xl border border-slate-100 bg-slate-50/40 p-3"
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-purple-100 text-purple-700">
                <UserRound size={14} />
              </span>
              <span className="break-words text-sm font-semibold text-slate-700">
                {contact.full_name || `Contact ${index + 1}`}
              </span>
              {contact.is_primary ? <Badge tone="purple">Primary</Badge> : null}
            </div>
            <div className="flex items-center gap-1">
              {!contact.is_primary ? (
                <Button
                  variant="ghost"
                  size="sm"
                  icon={Star}
                  onClick={() => makePrimary(contact._key)}
                >
                  Make primary
                </Button>
              ) : null}
              <Button
                variant="ghost"
                size="sm"
                icon={Trash2}
                className="text-rose-600 hover:bg-rose-50"
                onClick={() => remove(contact._key)}
              >
                Remove
              </Button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Full name">
              <TextInput
                value={contact.full_name}
                placeholder="Jane Doe"
                onChange={(event) =>
                  update(contact._key, { full_name: event.target.value })
                }
              />
            </Field>
            <Field label="Email">
              <div className="relative min-w-0">
                <Mail
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <TextInput
                  type="email"
                  value={contact.email}
                  placeholder="name@company.com"
                  className="pl-9"
                  onChange={(event) =>
                    update(contact._key, { email: event.target.value })
                  }
                />
              </div>
            </Field>
            <Field
              label="Mobile number (country code + number)"
              className="sm:col-span-2"
            >
              <div className="flex min-w-0 gap-2">
                <Select
                  value={contact.country_code}
                  options={countryOptions(contact.country_code)}
                  onChange={(event) =>
                    update(contact._key, { country_code: event.target.value })
                  }
                  className="w-36 shrink-0 sm:w-44"
                />
                <div className="relative min-w-0 flex-1">
                  <Phone
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <TextInput
                    type="tel"
                    inputMode="tel"
                    value={contact.number}
                    placeholder="712 345 678"
                    className="pl-9"
                    onChange={(event) =>
                      update(contact._key, { number: event.target.value })
                    }
                  />
                </div>
              </div>
            </Field>
          </div>
        </div>
      ))}

      <Button
        variant="secondary"
        size="sm"
        icon={Plus}
        onClick={() =>
          onChange([...contacts, blankContact(!contacts.length, defaultName)])
        }
      >
        Add contact
      </Button>
    </div>
  );
};

export default PartyContacts;

