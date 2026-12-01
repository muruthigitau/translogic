import { MapPin, Plus, Star, Trash2 } from "lucide-react";
import { newKey } from "@/components/pages/common/constants";
import {
  Badge,
  Button,
  Checkbox,
  Field,
  Select,
  TextInput,
} from "@/components/pages/common/ui";

export const blankAddress = (isPrimary = false, country = "Kenya") => ({
  _key: newKey(),
  name: null,
  address_title: "",
  address_type: "Billing",
  address_line1: "",
  address_line2: "",
  city: "",
  state: "",
  pincode: "",
  country,
  phone: "",
  email: "",
  is_primary: isPrimary,
  is_shipping: false,
});

export const addressesFromServer = (addresses = []) =>
  addresses.map((address) => ({
    _key: address.name || newKey(),
    name: address.name || null,
    address_title: address.address_title || "",
    address_type: address.address_type || "Billing",
    address_line1: address.address_line1 || "",
    address_line2: address.address_line2 || "",
    city: address.city || "",
    state: address.state || "",
    pincode: address.pincode || "",
    country: address.country || "Kenya",
    phone: address.phone || "",
    email: address.email_id || "",
    is_primary: Boolean(address.is_primary),
    is_shipping: Boolean(address.is_shipping),
  }));

export const addressesToServer = (addresses = []) =>
  addresses.map((address) => ({
    name: address.name,
    address_title: address.address_title,
    address_type: address.address_type,
    address_line1: address.address_line1,
    address_line2: address.address_line2,
    city: address.city,
    state: address.state,
    pincode: address.pincode,
    country: address.country,
    phone: address.phone,
    email: address.email,
    is_primary: address.is_primary ? 1 : 0,
    is_shipping: address.is_shipping ? 1 : 0,
  }));

const PartyAddresses = ({
  addresses,
  onChange,
  countries = [],
  addressTypes = ["Billing", "Shipping", "Office", "Personal", "Other"],
  defaultCountry = "Kenya",
}) => {
  const update = (key, patch) =>
    onChange(addresses.map((row) => (row._key === key ? { ...row, ...patch } : row)));

  const remove = (key) => onChange(addresses.filter((row) => row._key !== key));

  const makePrimary = (key) =>
    onChange(addresses.map((row) => ({ ...row, is_primary: row._key === key })));

  return (
    <div className="space-y-3">
      {addresses.length === 0 ? (
        <p className="rounded-xl border border-dashed border-amber-200 bg-amber-50/60 px-3 py-3 text-xs text-amber-700">
          Optional — add an address; address line 1 and city are required.
        </p>
      ) : null}

      {addresses.map((address, index) => (
        <div
          key={address._key}
          className="rounded-xl border border-slate-100 bg-slate-50/40 p-3"
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-purple-100 text-purple-700">
                <MapPin size={14} />
              </span>
              <span className="break-words text-sm font-semibold text-slate-700">
                {address.address_title || `Address ${index + 1}`}
              </span>
              {address.is_primary ? <Badge tone="purple">Primary</Badge> : null}
              {address.is_shipping ? <Badge tone="blue">Shipping</Badge> : null}
            </div>
            <div className="flex items-center gap-1">
              {!address.is_primary ? (
                <Button
                  variant="ghost"
                  size="sm"
                  icon={Star}
                  onClick={() => makePrimary(address._key)}
                >
                  Make primary
                </Button>
              ) : null}
              <Button
                variant="ghost"
                size="sm"
                icon={Trash2}
                className="text-rose-600 hover:bg-rose-50"
                onClick={() => remove(address._key)}
              >
                Remove
              </Button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
            <Field label="Address title">
              <TextInput
                value={address.address_title}
                placeholder="Head office"
                onChange={(event) =>
                  update(address._key, { address_title: event.target.value })
                }
              />
            </Field>
            <Field label="Address type">
              <Select
                value={address.address_type}
                options={addressTypes}
                onChange={(event) =>
                  update(address._key, { address_type: event.target.value })
                }
              />
            </Field>
            <Field label="Address line 1" required>
              <TextInput
                value={address.address_line1}
                placeholder="Building, street"
                onChange={(event) =>
                  update(address._key, { address_line1: event.target.value })
                }
              />
            </Field>
            <Field label="Address line 2">
              <TextInput
                value={address.address_line2}
                placeholder="Floor, unit"
                onChange={(event) =>
                  update(address._key, { address_line2: event.target.value })
                }
              />
            </Field>
            <Field label="City" required>
              <TextInput
                value={address.city}
                placeholder="Nairobi"
                onChange={(event) => update(address._key, { city: event.target.value })}
              />
            </Field>
            <Field label="State / county">
              <TextInput
                value={address.state}
                onChange={(event) => update(address._key, { state: event.target.value })}
              />
            </Field>
            <Field label="Postal code">
              <TextInput
                value={address.pincode}
                onChange={(event) =>
                  update(address._key, { pincode: event.target.value })
                }
              />
            </Field>
            <Field label="Country" required>
              <Select
                value={address.country}
                options={countries}
                onChange={(event) =>
                  update(address._key, { country: event.target.value })
                }
              />
            </Field>
            <Field label="Phone">
              <TextInput
                value={address.phone}
                placeholder="+254712345678"
                onChange={(event) => update(address._key, { phone: event.target.value })}
              />
            </Field>
            <Field label="Email">
              <TextInput
                type="email"
                value={address.email}
                onChange={(event) => update(address._key, { email: event.target.value })}
              />
            </Field>
            <div className="flex items-end gap-4 pb-2 sm:col-span-2 2xl:col-span-1">
              <Checkbox
                label="Primary"
                checked={address.is_primary}
                onChange={() => makePrimary(address._key)}
              />
              <Checkbox
                label="Shipping"
                checked={address.is_shipping}
                onChange={(event) =>
                  update(address._key, { is_shipping: event.target.checked })
                }
              />
            </div>
          </div>
        </div>
      ))}

      <Button
        variant="secondary"
        size="sm"
        icon={Plus}
        onClick={() =>
          onChange([
            ...addresses,
            blankAddress(addresses.length === 0, defaultCountry),
          ])
        }
      >
        Add address
      </Button>
    </div>
  );
};

export default PartyAddresses;
