import LinkField from "@/components/fields/LinkField";
import MultiSelectField from "@/components/fields/MultiSelectField";
import { useFrappeGetCall, useFrappePostCall } from "frappe-react-sdk";
import { useEffect, useState } from "react";

const AssignmentModal = ({ doctype, name, onClose, onSuccess }) => {
  const { call: assignToCall } = useFrappePostCall(
    "frappe.desk.form.assign_to.add",
  );

  const [assignToMe, setAssignToMe] = useState(false);
  const [assignTo, setAssignTo] = useState([]);
  const [userGroup, setUserGroup] = useState("");
  const [completeBy, setCompleteBy] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [description, setDescription] = useState(name || "");
  const [allUsers, setAllUsers] = useState([]);

  const { data: userData } = useFrappeGetCall("frappe.client.get_list", {
    doctype: "User",
    filters: { user_type: "System User", enabled: 1 },
    fields: ["name"],
    limit_page_length: 5000,
  });

  const { call: fetchGroupMembers } = useFrappePostCall(
    "frappe.client.get_list",
  );

  useEffect(() => {
    if (userData?.message) {
      setAllUsers(userData.message.map((u) => u.name));
    }
  }, [userData]);

  useEffect(() => {
    if (name) {
      setDescription(name);
    }
  }, [name]);

  const handleAssignToMeChange = async (checked) => {
    setAssignToMe(checked);
    if (checked) {
      try {
        const response = await fetch("/api/method/frappe.auth.get_logged_user");
        const data = await response.json();
        const currentUser = data.message || "Administrator";
        setAssignTo([currentUser]);
      } catch {
        setAssignTo(["Administrator"]);
      }
      setUserGroup("");
    } else {
      setAssignTo([]);
    }
  };

  const handleGroupSelect = async (groupName) => {
    setUserGroup(groupName);
    if (!groupName) return;

    setAssignToMe(false);
    try {
      const res = await fetchGroupMembers({
        doctype: "User Group Member",
        filters: { parent: groupName },
        fields: ["user"],
      });
      if (res && Array.isArray(res)) {
        const members = res.map((m) => m.user);
        setAssignTo(members);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (assignTo.length === 0) return;

    try {
      await assignToCall({
        assign_to_me: assignToMe ? 1 : 0,
        assign_to: JSON.stringify(assignTo),
        date: completeBy || null,
        priority: priority,
        description: description || undefined,
        doctype: doctype,
        name: name,
        bulk_assign: false,
        re_assign: false,
      });
      onSuccess();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm transition-all duration-300">
      <div className="bg-white w-full max-w-xl rounded-2xl shadow-xl shadow-purple-500/10 border border-purple-100 overflow-hidden flex flex-col transform transition-all duration-300">
        <div className="px-6 py-4 border-b border-purple-50 flex justify-between items-center bg-gradient-to-r from-purple-50/50 to-fuchsia-50/30">
          <h3 className="text-sm font-bold ">Add to ToDo</h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-purple-600 text-lg transition-colors p-0.5"
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <label className="flex items-center gap-3 bg-purple-50/40 p-2.5 rounded-xl border border-purple-100/60 cursor-pointer select-none transition-all duration-300 hover:bg-purple-50/80">
            <input
              type="checkbox"
              checked={assignToMe}
              onChange={(e) => handleAssignToMeChange(e.target.checked)}
              className="rounded focus:ring-purple-500 w-4 h-4 accent-purple-600"
            />
            <div className="flex flex-col">
              <span className="text-xs font-semibold text-black">
                Assign to me
              </span>
            </div>
          </label>

          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold uppercase tracking-wider">
              Assign To
            </label>
            <div className={assignToMe ? "opacity-40 pointer-events-none" : ""}>
              <MultiSelectField
                options={allUsers}
                value={assignTo}
                onChange={(selected) => {
                  setAssignTo(selected || []);
                  if (assignToMe) setAssignToMe(false);
                }}
                placeholder="Select users..."
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold uppercase tracking-wider">
              Assign To User Group
            </label>
            <div className={assignToMe ? "opacity-40 pointer-events-none" : ""}>
              <div className="w-full p-1 border border-gray-200 rounded-md focus-within:ring-1 focus-within:ring-purple-500 focus-within:border-purple-500 bg-white shadow-xs">
                <LinkField
                  field={{ options: "User Group" }}
                  value={userGroup}
                  onChange={handleGroupSelect}
                  placeholder="Select user group..."
                  readOnly={assignToMe}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold uppercase tracking-wider">
                Complete By
              </label>
              <input
                type="date"
                value={completeBy}
                onChange={(e) => setCompleteBy(e.target.value)}
                className="w-full text-xs p-2 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 bg-white shadow-xs text-black font-medium"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold uppercase tracking-wider">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full text-xs p-2 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 bg-white shadow-xs text-black font-medium"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold uppercase tracking-wider">
              Comment
            </label>
            <textarea
              placeholder="Write description/context..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full text-xs p-2.5 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 resize-none h-24 shadow-xs text-black"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-purple-50 text-xs">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 font-medium text-black hover:bg-purple-50/60 border border-transparent hover:border-purple-100 rounded-xl transition-all duration-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 font-semibold text-white bg-gradient-to-tl from-fuchsia-600 via-purple-600 to-violet-600 hover:opacity-95 rounded-xl transition-all duration-300 shadow-md shadow-purple-500/20 active:scale-98"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AssignmentModal;
