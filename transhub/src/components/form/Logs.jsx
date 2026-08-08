import { useConfig } from "@/contexts/ConfigContext";
import { useData } from "@/contexts/DataContext";
import { timeAgo } from "@/utils/DateFormat";
import {
  faClock,
  faCommentAlt,
  faEye,
  faHistory,
  faPen,
  faPlusCircle,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import DocFooter from "./FormFooter";

const DocumentLogs = () => {
  const [activities, setActivities] = useState([]);
  const { data } = useData();
  const { configData } = useConfig();

  const getFieldLabel = (fieldname) => {
    if (!configData?.fields) return fieldname;
    const field = configData.fields.find((f) => f.fieldname === fieldname);
    return field?.label || fieldname;
  };

  const stripHtml = (htmlString) => {
    if (!htmlString) return "";
    return htmlString.replace(/<[^>]*>/g, "");
  };

  useEffect(() => {
    if (!data || !data.docinfo) return;

    const { docinfo, docs } = data;
    const mainDoc = docs?.[0] || {};
    const creation = mainDoc.creation;
    const owner = mainDoc.owner;

    const timeline = [];

    if (docinfo.comments && Array.isArray(docinfo.comments)) {
      docinfo.comments.forEach((comment) => {
        timeline.push({
          id: comment.name,
          type: "comment",
          timestamp: comment.creation,
          user: comment.owner,
          icon: faCommentAlt,
          iconColor: "text-blue-500",
          bgColor: "bg-blue-50 border-blue-200",
          content: (
            <div>
              <span className="font-semibold text-gray-900">
                {comment.owner === "Administrator" ? "You" : comment.owner}
              </span>{" "}
              commented
              <p className="mt-1 text-sm text-gray-700 bg-white p-2 rounded border border-gray-100">
                {stripHtml(comment.content)}
              </p>
            </div>
          ),
        });
      });
    }

    if (docinfo.versions && Array.isArray(docinfo.versions)) {
      docinfo.versions.forEach((version) => {
        try {
          const parsedData = JSON.parse(version.data);
          if (parsedData.changed && parsedData.changed.length > 0) {
            const changesList = parsedData.changed.map(
              ([field, oldVal, newVal]) => {
                const label = getFieldLabel(field);
                return (
                  <div key={field} className="mt-0.5">
                    Changed the value of{" "}
                    <span className="font-medium text-gray-900">{label}</span>{" "}
                    from{" "}
                    <span className="line-through text-red-500">
                      {String(oldVal ?? "None")}
                    </span>{" "}
                    to{" "}
                    <span className="font-medium text-green-600">
                      {String(newVal ?? "None")}
                    </span>
                  </div>
                );
              },
            );

            timeline.push({
              id: version.name,
              type: "edit",
              timestamp: version.creation,
              user: version.owner,
              icon: faPen,
              iconColor: "text-amber-500",
              bgColor: "bg-amber-50 border-amber-200",
              content: (
                <div>
                  <span className="font-semibold text-gray-900">
                    {version.owner === "Administrator" ? "You" : version.owner}
                  </span>{" "}
                  modified fields:
                  <div className="text-xs text-gray-600 mt-1 pl-2 border-l-2 border-amber-300">
                    {changesList}
                  </div>
                </div>
              ),
            });
          }
        } catch (e) {
          console.error("Failed parsing version schema details", e);
        }
      });
    }

    if (docinfo.views && Array.isArray(docinfo.views)) {
      docinfo.views.forEach((view) => {
        timeline.push({
          id: view.name,
          type: "view",
          timestamp: view.creation,
          user: view.owner,
          icon: faEye,
          iconColor: "text-purple-500",
          bgColor: "bg-purple-50 border-purple-200",
          content: (
            <div>
              <span className="font-semibold text-gray-900">
                {view.owner === "Administrator" ? "You" : view.owner}
              </span>{" "}
              viewed this document
            </div>
          ),
        });
      });
    }

    if (creation) {
      timeline.push({
        id: "creation-event",
        type: "create",
        timestamp: creation,
        user: owner || "System",
        icon: faPlusCircle,
        iconColor: "text-green-500",
        bgColor: "bg-green-50 border-green-200",
        content: (
          <div>
            <span className="font-semibold text-gray-900">
              {owner === "Administrator" ? "You" : owner}
            </span>{" "}
            created this record
          </div>
        ),
      });
    }

    const sortedTimeline = timeline.sort(
      (a, b) => new Date(b.timestamp) - new Date(a.timestamp),
    );
    setActivities(sortedTimeline);
  }, [data, configData]);

  return (
    <motion.div
      className="p-6 my-4 bg-white rounded-xl shadow-md border border-gray-100"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="flex items-center justify-between border-b border-gray-100 pb-4 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <FontAwesomeIcon icon={faHistory} className="text-indigo-500" />
          Activity Timeline
        </h2>
        <span className="text-xs text-gray-500 font-medium bg-gray-100 px-2.5 py-1 rounded-full">
          {activities.length} entries
        </span>
      </div>

      <div className="relative pl-6 border-l-2 border-gray-100 space-y-6 ml-3">
        {activities.length > 0 ? (
          activities.map((activity, index) => (
            <motion.div
              key={activity.id || index}
              className="relative"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
            >
              <div className="absolute -left-[31px] top-1.5 bg-white p-1 rounded-full border border-gray-100 shadow-sm flex items-center justify-center w-7 h-7">
                <FontAwesomeIcon
                  icon={activity.icon}
                  className={`text-xs ${activity.iconColor}`}
                />
              </div>

              <div
                className={`p-4 rounded-xl border shadow-sm ${activity.bgColor} transition-all duration-200 hover:shadow-md`}
              >
                <div className="flex flex-wrap justify-between items-start gap-2 mb-2 text-xs text-gray-500">
                  <div className="flex items-center gap-1.5 font-medium">
                    <FontAwesomeIcon icon={faClock} className="text-gray-400" />
                    <span>{new Date(activity.timestamp).toLocaleString()}</span>
                    <span className="text-indigo-600 font-semibold ml-1">
                      • {timeAgo(activity.timestamp)}
                    </span>
                  </div>
                  <span className="bg-white/80 border border-gray-200 px-2 py-0.5 rounded text-gray-600 font-medium">
                    {activity.user}
                  </span>
                </div>
                <div className="text-sm text-gray-800 leading-relaxed">
                  {activity.content}
                </div>
              </div>
            </motion.div>
          ))
        ) : (
          <div className="text-gray-400 text-center py-6 text-sm">
            No dynamic activity logs recorded for this document layout.
          </div>
        )}
      </div>

      <div className="mt-8 pt-4 border-t border-gray-100">
        <DocFooter data={data} />
      </div>
    </motion.div>
  );
};

export default DocumentLogs;
