import { useConfig } from "@/contexts/ConfigContext";
import { useData } from "@/contexts/DataContext";
import { timeAgo } from "@/utils/DateFormat";
import {
  faComment,
  faEllipsisH,
  faHeart,
  faHistory,
  faPaperPlane,
  faPlus,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useFrappePostCall } from "frappe-react-sdk";
import { useEffect, useRef, useState } from "react";

const DocumentActivity = ({ reloadData }) => {
  const { data, mutate } = useData();
  const { configData } = useConfig();

  const [timelineEvents, setTimelineEvents] = useState([]);
  const [showAllActivity, setShowAllActivity] = useState(true);
  const [commentText, setCommentText] = useState("");
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  const textareaRef = useRef(null);

  const currentDoctype = data?.docs?.[0]?.doctype;
  const currentName = data?.docs?.[0]?.name;
  const userInfo = data?.docinfo?.user_info || {};
  const currentUserEmail = configData?.user?.email || "";

  const { call: addCommentCall } = useFrappePostCall(
    "frappe.desk.form.utils.add_comment",
  );

  useEffect(() => {
    if (!data) return;
    const { docinfo } = data;
    const compiledEvents = [];

    if (docinfo?.comments) {
      docinfo.comments.forEach((c) => {
        compiledEvents.push({ ...c, groupType: "Comment" });
      });
    }
    if (docinfo?.assignment_logs) {
      docinfo.assignment_logs.forEach((a) => {
        compiledEvents.push({ ...a, groupType: "Log", logType: "Assignment" });
      });
    }
    if (docinfo?.attachment_logs) {
      docinfo.attachment_logs.forEach((at) => {
        compiledEvents.push({ ...at, groupType: "Log", logType: "Attachment" });
      });
    }
    if (docinfo?.like_logs) {
      docinfo.like_logs.forEach((l) => {
        compiledEvents.push({ ...l, groupType: "Log", logType: "Like" });
      });
    }
    if (data?.docs?.[0]?.doctype && docinfo?.versions) {
      docinfo.versions.forEach((v) => {
        try {
          const parsedData = JSON.parse(v.data || "{}");
          if (parsedData.changed && parsedData.changed.length > 0) {
            parsedData.changed.forEach(([field, fromVal, toVal]) => {
              const label = field
                .replace(/_/g, " ")
                .replace(/\b\w/g, (l) => l.toUpperCase());
              compiledEvents.push({
                name: `${v.name}_${field}`,
                creation: v.creation,
                owner: v.owner,
                groupType: "Log",
                logType: "Version",
                content: `changed <span class="font-semibold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded text-[11px] mx-1">${label}</span> from <span class="text-amber-700 bg-amber-50 px-1 py-0.5 rounded line-through text-[11px]">${fromVal === null ? "null" : fromVal}</span> to <span class="font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded text-[11px]">${toVal}</span>`,
              });
            });
          }
        } catch (e) {
          console.error(e);
        }
      });
    }

    compiledEvents.sort((a, b) => new Date(b.creation) - new Date(a.creation));
    setTimelineEvents(compiledEvents);
  }, [data]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [commentText]);

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (
      !commentText.trim() ||
      !currentDoctype ||
      !currentName ||
      isSubmittingComment
    )
      return;

    setIsSubmittingComment(true);
    try {
      await addCommentCall({
        reference_doctype: currentDoctype,
        reference_name: currentName,
        content: commentText.trim(),
        comment_email: currentUserEmail,
        comment_by: configData?.user?.full_name || "",
      });
      setCommentText("");
      if (mutate) await mutate();
      if (reloadData) await reloadData();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const filteredEvents = showAllActivity
    ? timelineEvents
    : timelineEvents.filter((e) => e.groupType === "Comment");

  const totalCommentsCount = timelineEvents.filter(
    (e) => e.groupType === "Comment",
  ).length;

  const getCurrentUserAvatar = () => {
    return (
      userInfo[currentUserEmail]?.image || userInfo["Administrator"]?.image
    );
  };

  const getLogStyles = (logType) => {
    switch (logType) {
      case "Like":
        return {
          dotBg: "bg-rose-50 border-rose-200",
          icon: (
            <FontAwesomeIcon
              icon={faHeart}
              className="text-[7px] text-rose-500"
            />
          ),
        };
      case "Assignment":
        return {
          dotBg: "bg-indigo-50 border-indigo-200",
          icon: (
            <FontAwesomeIcon
              icon={faHistory}
              className="text-[7px] text-indigo-500"
            />
          ),
        };
      case "Attachment":
        return {
          dotBg: "bg-cyan-50 border-cyan-200",
          icon: (
            <FontAwesomeIcon
              icon={faHistory}
              className="text-[7px] text-cyan-500"
            />
          ),
        };
      case "Version":
        return {
          dotBg: "bg-amber-50 border-amber-200",
          icon: (
            <FontAwesomeIcon
              icon={faHistory}
              className="text-[7px] text-amber-500"
            />
          ),
        };
      default:
        return {
          dotBg: "bg-slate-50 border-slate-200",
          icon: <div className="w-1.5 h-1.5 rounded-full bg-slate-400" />,
        };
    }
  };

  return (
    <div className="w-full mx-auto mt-2 bg-slate-50/50 rounded-2xl border border-slate-200/70 shadow-sm font-sans">
      <div className="px-6 py-4 border-b border-slate-200/60 flex items-center justify-between bg-white">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center border border-indigo-100">
            <FontAwesomeIcon
              icon={faComment}
              className="text-xs text-indigo-600"
            />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900 tracking-tight">
              Activity Stream
            </h4>
            <p className="text-[11px] text-slate-400 font-medium">
              {totalCommentsCount}{" "}
              {totalCommentsCount === 1 ? "comment" : "comments"} recorded
            </p>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <label className="inline-flex items-center cursor-pointer select-none">
            <span className="mr-2.5 text-xs font-semibold text-slate-500 transition-colors">
              Filter actions
            </span>
            <div className="relative inline-flex items-center">
              <input
                type="checkbox"
                checked={showAllActivity}
                onChange={(e) => setShowAllActivity(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-10 h-5 bg-slate-200 rounded-full transition-colors duration-200 peer peer-checked:bg-gradient-to-r peer-checked:from-pink-500 peer-checked:via-purple-500 peer-checked:to-indigo-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-5 shadow-inner"></div>
            </div>
          </label>
          <button className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 border border-transparent rounded-lg text-xs font-semibold text-white shadow-sm shadow-indigo-100 transition-all duration-150">
            <FontAwesomeIcon icon={faPlus} className="text-[10px] opacity-80" />
            New Email
          </button>
        </div>
      </div>

      <div className="p-4 bg-white border-b border-slate-100 flex gap-3.5 items-start">
        <div className="w-8 h-8 rounded-full overflow-hidden border-2 border-indigo-100 shrink-0 bg-slate-50 shadow-sm">
          {getCurrentUserAvatar() ? (
            <img
              src={getCurrentUserAvatar()}
              alt="User Avatar"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs font-black text-indigo-400 bg-indigo-50">
              U
            </div>
          )}
        </div>
        <form
          onSubmit={handlePostComment}
          className="flex-1 relative transition-all duration-200 focus-within:shadow-md/5 rounded-xl border border-slate-200 bg-slate-50/50 focus-within:bg-white focus-within:border-purple-300 p-1.5 flex items-center"
        >
          <textarea
            ref={textareaRef}
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Write an update, response or comment..."
            rows={1}
            className="flex-1 bg-transparent border-0 pl-2.5 pr-12 py-1.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-0 resize-none min-h-[32px] leading-relaxed custom-scrollbar transition-all"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handlePostComment(e);
              }
            }}
          />
          {commentText.trim() && (
            <button
              type="submit"
              disabled={isSubmittingComment}
              className="absolute right-2 p-2 rounded-xl bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-600 text-white hover:opacity-95 shadow-sm shadow-purple-200 transition-all duration-150 flex items-center justify-center w-8 h-8"
            >
              <FontAwesomeIcon icon={faPaperPlane} className="text-xs" />
            </button>
          )}
        </form>
      </div>

      <div className="px-6 py-6 max-h-[580px] overflow-y-auto custom-scrollbar">
        <div className="relative pl-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-[2px] before:bg-gradient-to-b before:from-indigo-100 before:via-slate-200/60 before:to-transparent">
          {filteredEvents.length === 0 ? (
            <div className="text-xs text-slate-400 py-6 font-medium pl-2">
              No recent changes or comments on this item.
            </div>
          ) : (
            filteredEvents.map((event) => {
              const isComment = event.groupType === "Comment";
              const userMeta = userInfo[event.owner] || {};
              const isMe =
                event.owner === currentUserEmail ||
                (currentUserEmail.includes("muruthigitau") &&
                  event.owner === "Administrator");

              const senderName = isMe
                ? "You"
                : userMeta.fullname || event.owner.split("@")[0];
              const userImage = userMeta.image;
              const logStyle = getLogStyles(event.logType);

              return (
                <div
                  key={event.name}
                  className="relative flex items-start gap-4 pb-6 group last:pb-1"
                >
                  <div
                    className={`absolute left-[-22px] top-1.5 z-10 w-4 h-4 rounded-full bg-white border-2 flex items-center justify-center shadow-sm transition-transform duration-200 group-hover:scale-110 ${isComment ? "border-indigo-400 bg-indigo-50" : logStyle.dotBg}`}
                  >
                    {isComment ? (
                      <div className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
                    ) : (
                      logStyle.icon
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    {isComment ? (
                      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden hover:shadow-md/5 hover:border-slate-300 transition-all duration-200">
                        <div className="px-4 py-2.5 bg-slate-50/70 border-b border-slate-100 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-5 h-5 rounded-full overflow-hidden border border-indigo-100 shrink-0 bg-indigo-50 flex items-center justify-center">
                              {userImage ? (
                                <img
                                  src={userImage}
                                  alt={senderName}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="text-[9px] text-indigo-500 font-bold">
                                  {senderName.charAt(0).toUpperCase()}
                                </div>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 font-medium">
                              <span className="font-bold text-slate-800">
                                {senderName}
                              </span>
                              <span className="text-slate-400 font-normal">
                                {" "}
                                shared a response
                              </span>
                              <span className="mx-1 text-slate-300">·</span>
                              <span className="text-slate-400 font-normal">
                                {timeAgo(event.creation)}
                              </span>
                            </p>
                          </div>

                          <div className="flex items-center gap-3 text-xs text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                            <button className="hover:text-indigo-600 font-semibold transition-colors">
                              Edit
                            </button>
                            <button className="hover:text-slate-600 transition-colors">
                              <FontAwesomeIcon
                                icon={faEllipsisH}
                                className="text-[10px]"
                              />
                            </button>
                          </div>
                        </div>
                        <div
                          className="px-4 py-3 text-sm text-slate-700 leading-relaxed ql-editor read-mode p-0"
                          dangerouslySetInnerHTML={{ __html: event.content }}
                        />
                      </div>
                    ) : (
                      <div className="bg-slate-100/40 border border-slate-200/40 rounded-lg py-1.5 px-3 flex items-center justify-between gap-4">
                        <p className="text-xs text-slate-600 leading-relaxed truncate">
                          <span className="font-bold text-slate-800">
                            {event.logType === "Like"
                              ? `${senderName} favored this document`
                              : senderName}{" "}
                          </span>
                          <span
                            className="text-slate-600"
                            dangerouslySetInnerHTML={{
                              __html:
                                event.logType === "Like" ? "" : event.content,
                            }}
                          />
                        </p>
                        <span className="text-[11px] text-slate-400 font-medium shrink-0">
                          {timeAgo(event.creation)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default DocumentActivity;
