import LinkField from "@/components/fields/LinkField";
import { useFrappePostCall } from "frappe-react-sdk";
import { useState } from "react";

const ShareModal = ({ doctype, name, data = [], onClose, onSuccess }) => {
  const permissionsKeys = ["read", "write", "submit", "share", "impersonate"];

  const [userEmail, setUserEmail] = useState("");
  const [newPermissions, setNewPermissions] = useState({
    read: false,
    write: false,
    submit: false,
    share: false,
    impersonate: false,
  });

  const { call: addShareCall } = useFrappePostCall("frappe.share.add");
  const { call: setPermissionCall } = useFrappePostCall(
    "frappe.share.set_permission",
  );

  const handleToggleNewPerm = (key) => {
    setNewPermissions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleToggleExistingPerm = async (row, key, isEveryone = false) => {
    const currentValue = isEveryone ? row[`everyone_${key}`] : row[key];
    const newValue = currentValue ? 0 : 1;

    try {
      await setPermissionCall({
        doctype: doctype,
        name: name,
        user: isEveryone ? null : row.user,
        permission_to: key,
        value: newValue,
        everyone: isEveryone ? 1 : 0,
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!userEmail) return;

    try {
      await addShareCall({
        doctype: doctype,
        name: name,
        user: userEmail,
        notify: 1,
        read: newPermissions.read ? 1 : 0,
        write: newPermissions.write ? 1 : 0,
        submit: newPermissions.submit ? 1 : 0,
        share: newPermissions.share ? 1 : 0,
        impersonate: newPermissions.impersonate ? 1 : 0,
      });
      setUserEmail("");
      setNewPermissions({
        read: false,
        write: false,
        submit: false,
        share: false,
        impersonate: false,
      });
    } catch (err) {
      console.error(err);
    }
  };

  const everyoneRow = data.find((row) => row.everyone === 1) || {
    everyone: 1,
    read: 0,
    write: 0,
    submit: 0,
    share: 0,
    impersonate: 0,
  };

  const filteredShares = data.filter((row) => {
    if (row.everyone === 1) return false;
    if (!row.user) return false;
    if (row.user === "Administrator") return false;
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm transition-all duration-300">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-xl shadow-purple-500/10 border border-purple-100 overflow-hidden flex flex-col transform transition-all duration-300">
        <div className="px-6 py-4 border-b border-purple-50 flex justify-between items-center bg-gradient-to-r from-purple-50/50 to-fuchsia-50/30">
          <h3 className="text-sm font-bold text-slate-800">
            Share {name} with
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-purple-600 text-lg transition-colors p-0.5"
          >
            &times;
          </button>
        </div>

        <div className="p-6 flex flex-col space-y-4 text-xs">
          <div className="grid grid-cols-[2.5fr_repeat(5,1fr)] gap-2 items-center pb-2 border-b border-purple-50 font-bold text-slate-500 uppercase tracking-wider text-[10px]">
            <div>User</div>
            <div className="text-center">Read</div>
            <div className="text-center">Write</div>
            <div className="text-center">Submit</div>
            <div className="text-center">Share</div>
            <div className="text-center">Impersonate</div>
          </div>

          <div className="grid grid-cols-[2.5fr_repeat(5,1fr)] gap-2 items-center py-1.5 text-slate-700">
            <div className="font-semibold text-black">Everyone</div>
            {permissionsKeys.map((key) => (
              <div key={key} className="flex justify-center">
                <input
                  type="checkbox"
                  checked={!!everyoneRow[key]}
                  onChange={() =>
                    handleToggleExistingPerm(everyoneRow, key, true)
                  }
                  className="rounded border-gray-200 w-4 h-4 accent-purple-600 cursor-pointer"
                />
              </div>
            ))}
          </div>

          {filteredShares.map((row) => (
            <div
              key={row.name}
              className="grid grid-cols-[2.5fr_repeat(5,1fr)] gap-2 items-center py-1.5 text-slate-700 border-t border-purple-50/40"
            >
              <div
                className="truncate text-slate-600 font-medium"
                title={row.user}
              >
                {row.user}
              </div>
              {permissionsKeys.map((key) => (
                <div key={key} className="flex justify-center">
                  <input
                    type="checkbox"
                    checked={!!row[key]}
                    onChange={() => handleToggleExistingPerm(row, key, false)}
                    className="rounded border-gray-200 w-4 h-4 accent-purple-600 cursor-pointer"
                  />
                </div>
              ))}
            </div>
          ))}

          <hr className="border-purple-100 my-2" />

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-[2.5fr_repeat(5,1fr)] gap-2 items-start">
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Share this document with
                </label>
                <div className="w-full p-1 border border-gray-200 rounded-md focus-within:ring-1 focus-within:ring-purple-500 focus-within:border-purple-500 bg-white shadow-xs">
                  <LinkField
                    field={{ options: "User" }}
                    value={userEmail}
                    onChange={(val) => setUserEmail(val || "")}
                    placeholder="Select user..."
                  />
                </div>
              </div>

              {permissionsKeys.map((key) => (
                <div key={key} className="flex flex-col items-center pt-5">
                  <input
                    type="checkbox"
                    checked={newPermissions[key]}
                    onChange={() => handleToggleNewPerm(key)}
                    className="rounded border-gray-200 w-4 h-4 accent-purple-600 focus:ring-purple-500 cursor-pointer"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center pt-4 border-t border-purple-50">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 font-medium text-black hover:bg-purple-50/60 border border-transparent hover:border-purple-100 rounded-xl transition-all duration-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!userEmail}
                className="px-4 py-2 font-semibold text-white bg-gradient-to-tl from-fuchsia-600 via-purple-600 to-violet-600 hover:opacity-95 rounded-xl transition-all duration-300 shadow-md shadow-purple-500/20 active:scale-98 disabled:opacity-40 disabled:pointer-events-none"
              >
                Add
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ShareModal;
