import { useUser } from "@/contexts/UserContext";
import { faEdit, faHeart } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useFrappePostCall } from "frappe-react-sdk";
import { useEffect, useState } from "react";
import RenameModal from "./RenameModal";

const DocumentHeader = ({
  doctype,
  name,
  currentTitle,
  onActionComplete,
  reloadData,
  data,
  configData,
}) => {
  const { currentUser } = useUser();
  const [isLiked, setIsLiked] = useState(false);
  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const [title, setTitle] = useState(name);
  const { call: toggleLikeCall } = useFrappePostCall(
    "frappe.desk.like.toggle_like",
  );

  useEffect(() => {
    if (data && data.docinfo && data.docinfo.like_logs) {
      const likeLogs = data.docinfo.like_logs;
      const userLiked = likeLogs.some((log) => log.owner === currentUser);
      setIsLiked(userLiked);
    } else if (data && data._liked_by) {
      try {
        const likedBy = JSON.parse(data._liked_by);
        setIsLiked(likedBy.includes(currentUser));
      } catch (e) {
        setIsLiked(false);
      }
    }
  }, [data, currentUser]);

  useEffect(() => {
    if (currentTitle) {
      setTitle(currentTitle);
    } else if (configData && configData.title_field) {
      const titleField = configData.title_field;
      if (data && data[titleField]) {
        setTitle(data[titleField]);
      } else {
        setTitle(name);
      }
    } else {
      setTitle(name);
    }
  }, [currentTitle, configData, data, name]);

  const handleLikeToggle = async () => {
    try {
      const nextState = !isLiked;
      await toggleLikeCall({
        doctype: doctype,
        name: name,
        add: nextState ? "Yes" : "No",
      });
      setIsLiked(nextState);
      if (onActionComplete) onActionComplete();
    } catch (err) {
      console.error(err);
    }
  };

  const canRename = () => {
    if (!configData) return false;
    return configData.allow_rename === 1;
  };

  const showTitle = title && title !== name;

  return (
    <div className="bg-white p-4 border-b border-gray-100 flex items-start justify-between">
      <div>
        <h2 className="text-lg font-bold text-slate-800 leading-tight">
          {showTitle ? title : name}
        </h2>
        {showTitle && (
          <p className="text-xs text-slate-400 font-medium mt-0.5">{name}</p>
        )}
      </div>

      <div className="flex items-center gap-3 text-slate-500 text-sm mt-1">
        {canRename() && (
          <button
            onClick={() => setIsRenameOpen(true)}
            className="hover:text-indigo-600 transition-colors p-1"
          >
            <FontAwesomeIcon icon={faEdit} />
          </button>
        )}
        <button
          onClick={handleLikeToggle}
          className={`transition-colors p-1 ${
            isLiked
              ? "text-red-500 hover:text-red-600 opacity-100"
              : "text-slate-400 hover:text-red-500 opacity-60 hover:opacity-100"
          }`}
        >
          <FontAwesomeIcon icon={faHeart} />
        </button>
      </div>

      {isRenameOpen && (
        <RenameModal
          doctype={doctype}
          docname={name}
          onClose={() => setIsRenameOpen(false)}
          onSuccess={() => {
            setIsRenameOpen(false);
            if (onActionComplete) onActionComplete();
          }}
        />
      )}
    </div>
  );
};

export default DocumentHeader;
