import { timeAgo, formatDateTime } from "@/utils/DateFormat";
import React from "react";

const DocFooter = ({ data }) => (
  <div className="border-t border-gray-200 bg-white text-gray-600 text-xs p-3 mt-4 rounded-b-md shadow-inner">
    {data?.modified && (
      <div className="flex items-center mb-1">
        <span className="inline-block w-2 h-2 rounded-full bg-green-600 mr-2"></span>
        <span>
          Last edited <strong>{timeAgo(data.modified)}</strong>
          &nbsp;({formatDateTime(data.modified)})
        </span>
      </div>
    )}
    {data?.created && (
      <div className="flex items-center">
        <span className="inline-block w-2 h-2 rounded-full bg-orange-600 mr-2"></span>
        <span>
          Created <strong>{timeAgo(data.created)}</strong>
          &nbsp;({formatDateTime(data.created)})
        </span>
      </div>
    )}
  </div>
);

export default DocFooter;
