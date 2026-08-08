import {
  faComment,
  faEye,
  faEyeSlash,
  faUserPlus,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useFrappePostCall } from "frappe-react-sdk";
import { useState } from "react";
import AssignmentModal from "./AssignmentModal";

const SidebarActions = ({
  doctype,
  name,
  showAllActivity,
  setShowAllActivity,
  onActionComplete,
}) => {
  const [commentText, setCommentText] = useState("");
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const { call: addCommentCall } = useFrappePostCall(
    "frappe.desk.form.utils.add_comment",
  );

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    try {
      await addCommentCall({
        reference_doctype: doctype,
        reference_name: name,
        content: `<div class="ql-editor read-mode"><p>${commentText}</p></div>`,
        comment_email: "Administrator",
        comment_by: "Administrator",
      });
      setCommentText("");
      if (onActionComplete) onActionComplete();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-3 space-y-3 flex-shrink-0">
      <form onSubmit={handleAddComment} className="space-y-2">
        <textarea
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          placeholder="Add a comment..."
          className="w-full text-xs p-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-gray-50/50 resize-none h-16"
        />
        <div className="flex justify-between items-center">
          <button
            type="button"
            onClick={() => setShowAllActivity(!showAllActivity)}
            className={`text-[11px] font-medium px-2 py-1 rounded-md flex items-center gap-1 transition-colors ${
              showAllActivity
                ? "bg-indigo-50 text-indigo-600 hover:bg-indigo-100"
                : "bg-gray-50 text-gray-500 hover:bg-gray-100"
            }`}
          >
            <FontAwesomeIcon icon={showAllActivity ? faEye : faEyeSlash} />
            {showAllActivity ? "Show Activity" : "Hide Activity"}
          </button>

          <button
            type="submit"
            className="bg-indigo-600 text-white text-[11px] font-semibold px-2.5 py-1 rounded-md hover:bg-indigo-700 transition-colors flex items-center gap-1"
          >
            <FontAwesomeIcon icon={faComment} className="text-[10px]" />
            Comment
          </button>
        </div>
      </form>

      <div className="border-t border-gray-100 pt-2">
        <button
          type="button"
          onClick={() => setIsAssignOpen(true)}
          className="w-full bg-slate-50 text-slate-700 hover:bg-slate-100 font-semibold text-xs py-1.5 px-3 rounded-lg border border-slate-200/60 transition-colors flex items-center justify-center gap-1.5"
        >
          <FontAwesomeIcon
            icon={faUserPlus}
            className="text-slate-400 text-[11px]"
          />
          Assign
        </button>
      </div>

      {isAssignOpen && (
        <AssignmentModal
          doctype={doctype}
          name={name}
          onClose={() => setIsAssignOpen(false)}
          onSuccess={() => {
            setIsAssignOpen(false);
            if (onActionComplete) onActionComplete();
          }}
        />
      )}
    </div>
  );
};

export default SidebarActions;
