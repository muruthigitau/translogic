import {
  faArrowLeft,
  faClock,
  faEnvelopeOpen,
  faFilter,
  faFolderOpen,
  faSearch,
  faTag,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useFrappePostCall } from "frappe-react-sdk";
import { useMemo, useState } from "react";
import Modal from "../modal/Modal";

const NotificationModal = ({
  isOpen,
  onClose,
  notifications = [],
  refreshNotifications,
}) => {
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");

  const { call: markAsRead } = useFrappePostCall(
    "frappe.desk.doctype.notification_log.notification_log.mark_as_read",
  );

  const filteredNotifications = useMemo(() => {
    return notifications.filter((notification) => {
      const matchesStatus =
        filterStatus === "all" ||
        (filterStatus === "unread" && notification.read === 0) ||
        (filterStatus === "read" && notification.read === 1);

      const searchLower = searchQuery.toLowerCase();
      const matchesSearch =
        !searchQuery ||
        (notification.subject &&
          notification.subject.toLowerCase().includes(searchLower)) ||
        (notification.type &&
          notification.type.toLowerCase().includes(searchLower)) ||
        (notification.document_type &&
          notification.document_type.toLowerCase().includes(searchLower)) ||
        (notification.document_name &&
          notification.document_name.toLowerCase().includes(searchLower));

      return matchesStatus && matchesSearch;
    });
  }, [notifications, filterStatus, searchQuery]);

  if (!isOpen) return null;

  const handleNotificationClick = async (notification) => {
    setSelectedNotification(notification);

    if (notification.read === 0) {
      try {
        await markAsRead({ docname: notification.name });
        if (typeof refreshNotifications === "function") {
          refreshNotifications();
        }
      } catch (error) {
        console.error("Failed to mark notification as read:", error);
      }
    }
  };

  const handleBackToList = () => {
    setSelectedNotification(null);
  };

  const handleCloseModal = () => {
    setSelectedNotification(null);
    setSearchQuery("");
    setFilterStatus("all");
    onClose();
  };

  const unreadCount = notifications.filter((n) => n.read === 0).length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleCloseModal}
      position="top"
      className="!pt-20"
    >
      <div className="py-2 px-5 w-full max-w-2xl md:max-w-3xl lg:max-w-4xl xl:max-w-5xl overflow-y-auto max-h-[75vh] scrollbar-thin scrollbar-thumb-purple-100">
        {!selectedNotification ? (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 border-b border-purple-100 pb-4">
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-bold bg-gradient-to-r from-purple-900 to-indigo-900 bg-clip-text text-transparent">
                  Notifications
                </h2>
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-gradient-to-r from-purple-600 to-pink-500 text-white shadow-sm ring-2 ring-purple-100">
                  {unreadCount} Unread
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 sm:flex-initial min-w-[200px]">
                  <FontAwesomeIcon
                    icon={faSearch}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Search logs..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all bg-slate-50/50"
                  />
                </div>

                <div className="relative flex items-center">
                  <FontAwesomeIcon
                    icon={faFilter}
                    className="absolute left-3 text-slate-400 text-[10px] pointer-events-none"
                  />
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="pl-7 pr-8 py-1.5 text-xs font-medium rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all bg-slate-50/50 appearance-none cursor-pointer text-slate-600"
                  >
                    <option value="all">All</option>
                    <option value="unread">Unread</option>
                    <option value="read">Read</option>
                  </select>
                  <div className="absolute right-3 pointer-events-none w-0 h-0 border-l-[3.5px] border-l-transparent border-r-[3.5px] border-r-transparent border-t-[4px] border-t-slate-500"></div>
                </div>
              </div>
            </div>

            {filteredNotifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <p className="text-slate-400 text-sm font-medium">
                  {notifications.length === 0
                    ? "All caught up! No notifications available."
                    : "No matching notifications found."}
                </p>
              </div>
            ) : (
              <ul className="space-y-3 pb-4">
                {filteredNotifications.map((notification, index) => {
                  const itemDate = new Date(notification.creation);
                  const isUnread = notification.read === 0;

                  return (
                    <li
                      key={notification.name || index}
                      onClick={() => handleNotificationClick(notification)}
                      className={`group relative py-4 px-5 rounded-xl border transition-all duration-300 cursor-pointer shadow-sm hover:shadow-md hover:scale-[1.01] ${
                        isUnread
                          ? "bg-gradient-to-br from-purple-50/90 via-indigo-50/40 to-white border-purple-200/80 shadow-purple-50/20 ring-1 ring-purple-100/50"
                          : "bg-white border-slate-100 opacity-80 hover:opacity-100"
                      }`}
                    >
                      {isUnread && (
                        <div className="absolute left-2 top-1/2 -translate-y-1/2 flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75" />
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-gradient-to-r from-purple-600 to-pink-500 shadow-sm" />
                        </div>
                      )}

                      <div
                        className={`flex justify-between items-start gap-4 ${isUnread ? "pl-3" : ""}`}
                      >
                        <div className="flex-1 text-sm text-slate-700 leading-relaxed">
                          <div
                            className="prose prose-sm max-w-none break-words text-slate-600 group-hover:text-slate-900 transition-colors duration-150 [&&_strong]:text-purple-950 [&&_b]:text-purple-950 font-normal group-hover:font-medium"
                            dangerouslySetInnerHTML={{
                              __html: notification.subject,
                            }}
                          />

                          <div className="flex items-center gap-2 mt-3">
                            {notification.type && (
                              <span className="inline-block px-2 py-0.5 text-[10px] font-bold rounded-md bg-gradient-to-r from-purple-100 to-indigo-100 text-purple-700 uppercase tracking-wider border border-purple-200/40">
                                {notification.type}
                              </span>
                            )}
                            {notification.document_type && (
                              <span className="inline-block px-2 py-0.5 text-[10px] font-semibold rounded-md bg-slate-50 text-slate-500 border border-slate-200/50">
                                {notification.document_name ||
                                  notification.document_type}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="text-right shrink-0 flex flex-col justify-between h-full min-w-[75px]">
                          <span
                            className={`block text-xs font-semibold transition-colors ${isUnread ? "text-purple-700" : "text-slate-400"}`}
                          >
                            {itemDate.toLocaleDateString(undefined, {
                              month: "short",
                              day: "numeric",
                            })}
                          </span>
                          <span className="text-[11px] font-medium text-slate-400 mt-1">
                            {itemDate.toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        ) : (
          <div className="pb-4 animate-[fadeIn_0.2s_ease-out]">
            <div className="flex items-center gap-3 mb-6 border-b border-purple-100 pb-3">
              <button
                type="button"
                onClick={handleBackToList}
                className="flex items-center justify-center h-8 w-8 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-purple-700 hover:border-purple-200 hover:bg-purple-50/50 transition-all duration-200 shadow-sm"
                aria-label="Back to list"
              >
                <FontAwesomeIcon icon={faArrowLeft} className="text-sm" />
              </button>
              <h2 className="text-lg font-bold text-slate-800">
                Notification Details
              </h2>
            </div>

            <div className="bg-gradient-to-br from-purple-50/40 via-white to-white rounded-2xl border border-purple-100/70 p-6 shadow-md shadow-purple-100/10">
              <div
                className="prose prose-base max-w-none break-words text-slate-700 leading-relaxed border-b border-slate-100 pb-5 [&&_strong]:text-purple-950 [&&_b]:text-purple-950"
                dangerouslySetInnerHTML={{
                  __html: selectedNotification.subject,
                }}
              />

              {selectedNotification.email_content && (
                <div className="mt-5 border-b border-slate-100 pb-5">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <FontAwesomeIcon
                      icon={faEnvelopeOpen}
                      className="text-[10px]"
                    />{" "}
                    Additional Content
                  </h4>
                  <div
                    className="prose prose-sm max-w-none text-slate-600 bg-slate-50/60 rounded-xl p-4 border border-slate-100/80"
                    dangerouslySetInnerHTML={{
                      __html: selectedNotification.email_content,
                    }}
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5 pt-1 text-sm text-slate-600">
                <div className="flex items-center gap-2.5 bg-slate-50/40 px-3 py-2 rounded-xl border border-slate-100/50">
                  <FontAwesomeIcon
                    icon={faTag}
                    className="text-purple-400 text-xs w-4"
                  />
                  <div>
                    <span className="block text-[11px] font-bold text-slate-400 uppercase tracking-wide">
                      Type
                    </span>
                    <span className="font-semibold text-purple-900">
                      {selectedNotification.type || "N/A"}
                    </span>
                  </div>
                </div>

                {(selectedNotification.document_type ||
                  selectedNotification.document_name) && (
                  <div className="flex items-center gap-2.5 bg-slate-50/40 px-3 py-2 rounded-xl border border-slate-100/50">
                    <FontAwesomeIcon
                      icon={faFolderOpen}
                      className="text-indigo-400 text-xs w-4"
                    />
                    <div>
                      <span className="block text-[11px] font-bold text-slate-400 uppercase tracking-wide">
                        Document
                      </span>
                      <span className="font-medium text-slate-800">
                        {selectedNotification.document_type
                          ? `${selectedNotification.document_type}: `
                          : ""}
                        <span className="font-bold">
                          {selectedNotification.document_name || "N/A"}
                        </span>
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2.5 bg-slate-50/40 px-3 py-2 rounded-xl border border-slate-100/50 sm:col-span-2">
                  <FontAwesomeIcon
                    icon={faClock}
                    className="text-slate-400 text-xs w-4"
                  />
                  <div>
                    <span className="block text-[11px] font-bold text-slate-400 uppercase tracking-wide">
                      Created At
                    </span>
                    <span className="font-medium text-slate-700">
                      {new Date(
                        selectedNotification.creation,
                      ).toLocaleDateString(undefined, {
                        weekday: "long",
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}{" "}
                      at{" "}
                      {new Date(
                        selectedNotification.creation,
                      ).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default NotificationModal;
