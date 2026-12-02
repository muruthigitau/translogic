import { useConfig } from "@/contexts/ConfigContext";
import { useData } from "@/contexts/DataContext";
import { useUser } from "@/contexts/UserContext";
import { timeAgo } from "@/utils/DateFormat";
import {
  faAngleDoubleRight,
  faCalendarPlus,
  faEdit,
  faPlus,
  faShareAlt,
  faTags,
  faUser,
  faPaperclip,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useState } from "react";
import AssignmentModal from "./AssignmentModal";
import DocumentHeader from "./DocumentHeader";
import FileUploadSection from "./FileUploadSection";
import ShareModal from "./ShareModal";
import TagSection from "./TagSection";

const RightSidebar = ({ reloadData }) => {
  const { data } = useData();
  const { configData } = useConfig();
  const { currentUser } = useUser();

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [tags, setTags] = useState([]);
  const [shares, setShares] = useState([]);
  const [metaInfo, setMetaInfo] = useState(null);

  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);

  const currentDoctype = data?.docs?.[0]?.doctype;
  const currentName = data?.docs?.[0]?.name;
  const currentTitle = data?.docs?.[0]?.title || currentName;

  const getImageFieldValue = () => {
    if (!configData?.image_field || !data?.docs?.[0]) return null;
    const mainDoc = data.docs[0];
    return mainDoc[configData.image_field] || null;
  };

  const imageUrl = getImageFieldValue();
  const hasImageField = !!configData?.image_field;

  useEffect(() => {
    if (!data) return;
    const { docinfo, docs } = data;
    const mainDoc = docs?.[0] || {};

    if (mainDoc.creation || mainDoc.modified) {
      setMetaInfo({
        creation: mainDoc.creation,
        owner: mainDoc.owner,
        modified: mainDoc.modified,
        modified_by: mainDoc.modified_by,
      });
    }

    if (docinfo?.attachments) setAttachments(docinfo.attachments);
    if (docinfo?.assignments) setAssignments(docinfo.assignments);
    if (docinfo?.shared) setShares(docinfo.shared);

    if (mainDoc._user_tags) {
      setTags(mainDoc._user_tags.split(",").filter(Boolean));
    } else if (docinfo?.tags) {
      setTags(
        typeof docinfo.tags === "string"
          ? docinfo.tags.split(",").filter(Boolean)
          : docinfo.tags,
      );
    }
  }, [data]);

  if (!currentDoctype || !currentName) {
    return (
      <div className="w-full md:w-64 lg:w-72 flex-shrink-0 flex items-center justify-center h-full border-l border-purple-100 bg-white p-4">
        <p className="text-xs text-slate-400 font-medium">No record active</p>
      </div>
    );
  }

  if (isCollapsed) {
    return (
      <div className="w-12 flex-shrink-0 flex flex-col h-full border-l border-purple-100 bg-white items-center py-4 relative select-none group">
        <button
          onClick={() => setIsCollapsed(false)}
          aria-label="Expand sidebar"
          className="absolute -left-3 top-1/2 -translate-y-1/2 z-20 flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-tl from-fuchsia-600 via-purple-600 to-violet-600 text-white shadow-md shadow-purple-500/30 ring-2 ring-white opacity-0 group-hover:opacity-100 transition-all duration-300 hover:scale-110"
        >
          <FontAwesomeIcon
            icon={faAngleDoubleRight}
            className="text-[10px] rotate-180"
          />
        </button>
        <div className="flex flex-col gap-6 mt-12 text-slate-400">
          <FontAwesomeIcon
            icon={faUser}
            className="w-4 h-4 hover:text-purple-600 transition-colors"
          />
          <FontAwesomeIcon
            icon={faPaperclip}
            className="w-4 h-4 hover:text-purple-600 transition-colors"
          />
          <FontAwesomeIcon
            icon={faTags}
            className="w-4 h-4 hover:text-purple-600 transition-colors"
          />
          <FontAwesomeIcon
            icon={faShareAlt}
            className="w-4 h-4 hover:text-purple-600 transition-colors"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="w-full md:w-80 lg:w-96 flex-shrink-0 flex flex-col h-full border-l border-purple-100 bg-white relative overflow-visible select-none group">
      <button
        onClick={() => setIsCollapsed(true)}
        aria-label="Collapse sidebar"
        className="absolute -left-3 top-1/2 -translate-y-1/2 z-20 flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-tl from-fuchsia-600 via-purple-600 to-violet-600 text-white shadow-md shadow-purple-500/30 ring-2 ring-white opacity-0 group-hover:opacity-100 transition-all duration-300 hover:scale-110"
      >
        <FontAwesomeIcon icon={faAngleDoubleRight} className="text-[10px]" />
      </button>

      <DocumentHeader
        doctype={currentDoctype}
        name={currentName}
        currentTitle={currentTitle}
        data={data}
        reloadData={reloadData}
        configData={configData}
      />

      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6 custom-scrollbar text-xs">
        {hasImageField && imageUrl && (
          <div className="bg-white rounded-2xl border border-purple-100 shadow-xs overflow-hidden flex-shrink-0">
            <div className="p-4 flex justify-center items-center min-h-[200px]">
              <img
                src={imageUrl}
                alt="Document Visual asset"
                className="max-w-full max-h-64 object-contain rounded-xl shadow-xs border border-purple-50"
                onError={(e) => {
                  e.target.style.display = "none";
                }}
              />
            </div>
          </div>
        )}

        <div className="border border-purple-100/60 p-3 rounded-2xl space-y-3 bg-white">
          <div className="flex items-center justify-between text-slate-400 py-0.5">
            <span className="flex items-center gap-2 font-bold uppercase tracking-wider text-[10px] text-slate-500">
              <FontAwesomeIcon icon={faUser} className="w-3.5 text-center" />{" "}
              Assign
            </span>
            <button
              onClick={() => setIsAssignOpen(true)}
              className="w-5 h-5 rounded-lg flex items-center justify-center text-slate-500 hover:bg-purple-50 hover:text-purple-600 transition-all duration-300 border border-purple-100/40 shadow-xs bg-white"
            >
              <FontAwesomeIcon icon={faPlus} className="text-[10px]" />
            </button>
          </div>
          <div className="space-y-2">
            {assignments.map((assign, index) => {
              const isCurrentUser =
                assign.owner === currentUser ||
                assign.owner === data?.docinfo?.user_info?.[currentUser]?.name;
              const displayName = isCurrentUser
                ? "You"
                : data?.docinfo?.user_info?.[assign.owner]?.fullname ||
                  assign.owner ||
                  "Unknown User";

              return (
                <div
                  key={assign.name || index}
                  className="flex items-center gap-2.5 py-1 px-2 rounded-xl bg-white border border-purple-100/40 shadow-2xs"
                >
                  <div className="w-6 h-6 shrink-0 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-[10px]">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-black font-semibold truncate">
                    {displayName}
                  </span>
                </div>
              );
            })}
            {assignments.length === 0 && (
              <p className="text-slate-400 text-[11px] italic px-1">
                No active assignments
              </p>
            )}
          </div>
        </div>

        <FileUploadSection
          currentDoctype={currentDoctype}
          currentName={currentName}
          attachments={attachments}
          setAttachments={setAttachments}
          reloadData={reloadData}
        />

        <div className="border border-purple-100/60 p-3 rounded-2xl bg-white">
          <TagSection
            currentDoctype={currentDoctype}
            currentName={currentName}
            initialTags={tags}
            reloadData={reloadData}
          />
        </div>

        <div className="border border-purple-100/60 p-3 rounded-2xl space-y-3 bg-white">
          <div className="flex items-center justify-between text-slate-400 py-0.5">
            <span className="flex items-center gap-2 font-bold uppercase tracking-wider text-[10px] text-slate-500">
              <FontAwesomeIcon
                icon={faShareAlt}
                className="w-3.5 text-center"
              />{" "}
              Share
            </span>
            <button
              onClick={() => setIsShareOpen(true)}
              className="w-5 h-5 rounded-lg flex items-center justify-center text-slate-500 hover:bg-purple-50 hover:text-purple-600 transition-all duration-300 border border-purple-100/40 shadow-xs bg-white"
            >
              <FontAwesomeIcon icon={faPlus} className="text-[10px]" />
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {shares.map((share, index) => {
              const shareUser = share.everyone
                ? "Everyone"
                : data?.docinfo?.user_info?.[share.user]?.fullname ||
                  share.user ||
                  "Unknown User";
              return (
                <div
                  key={share.name || index}
                  title={shareUser}
                  className="w-7 h-7 rounded-full bg-slate-50 border border-slate-200 text-slate-600 flex items-center justify-center font-bold text-[10px] shadow-2xs hover:scale-105 transition-transform"
                >
                  {shareUser.charAt(0).toUpperCase()}
                </div>
              );
            })}
            {shares.length === 0 && (
              <p className="text-slate-400 text-[11px] italic px-1">
                Not shared with anyone
              </p>
            )}
          </div>
        </div>

        {metaInfo && (
          <div className="overflow-hidden flex-shrink-0 bg-slate-50/50 rounded-2xl p-3 border border-purple-100/40">
            <div className="space-y-3 text-xs">
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-500 flex-shrink-0 shadow-2xs">
                  <FontAwesomeIcon
                    icon={faCalendarPlus}
                    className="text-[11px]"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Created By
                  </p>
                  <p className="text-black font-semibold truncate mt-0.5">
                    {data?.docinfo?.user_info?.[metaInfo.owner]?.fullname ||
                      metaInfo.owner}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5 font-medium">
                    {timeAgo(metaInfo.creation)}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 border-t border-slate-200/60 pt-3">
                <div className="w-7 h-7 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-500 flex-shrink-0 shadow-2xs">
                  <FontAwesomeIcon icon={faEdit} className="text-[11px]" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Last Modified By
                  </p>
                  <p className="text-black font-semibold truncate mt-0.5">
                    {data?.docinfo?.user_info?.[metaInfo.modified_by]
                      ?.fullname || metaInfo.modified_by}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5 font-medium">
                    {timeAgo(metaInfo.modified)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {isAssignOpen && (
        <AssignmentModal
          doctype={currentDoctype}
          name={currentName}
          onClose={() => setIsAssignOpen(false)}
          onSuccess={() => {
            setIsAssignOpen(false);
            if (reloadData) reloadData();
          }}
        />
      )}

      {isShareOpen && (
        <ShareModal
          doctype={currentDoctype}
          name={currentName}
          onClose={() => setIsShareOpen(false)}
          onSuccess={() => {
            setIsShareOpen(false);
            if (reloadData) reloadData();
          }}
          data={data?.docinfo?.shared || []}
        />
      )}
    </div>
  );
};

export default RightSidebar;
