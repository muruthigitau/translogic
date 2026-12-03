import { useModal } from "@/contexts/ModalContext";
import { timeAgo } from "@/utils/DateFormat";
import DocLink from "@/components/common/DocLink";
import { faEdit, faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { useDeleteHandler } from "./DeleteHandler";

const TableBody = ({
  data,
  updatedFields,
  selectedRows,
  handleSelectRow,
  currentPathWithoutParams,
  onEdit,
  onDeleteCallback,
  endpoint,
  doctype,
  setLoading,
  refresh,
  isSubmittable,
}) => {
  const { openModal } = useModal();
  const { handleDelete } = useDeleteHandler();

  const pageSize = data?.length || 1;
  const baseDuration = Math.max(0.15, Math.min(0.5, 5 / pageSize));
  const baseDelay = Math.max(0.01, Math.min(0.1, 1 / pageSize));

  const getStatusColor = (docstatus) => {
    if (docstatus === 0) return "bg-yellow-100 text-yellow-800";
    if (docstatus === 1) return "bg-green-100 text-green-800";
    if (docstatus === 2) return "bg-red-100 text-red-800";
    return "bg-gray-100 text-gray-800";
  };

  const getStatusLabel = (docstatus) => {
    if (docstatus === 0) return "Draft";
    if (docstatus === 1) return "Submitted";
    if (docstatus === 2) return "Cancelled";
    return "";
  };

  return (
    <tbody className="divide-y divide-gray-100">
      {data?.map((item, index) => {
        const rowBg = index % 2 ? "bg-pink-50" : "bg-white";

        return (
          <motion.tr
            key={index}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: baseDuration, delay: index * baseDelay }}
            className={`w-full ${rowBg} hover:bg-purple-100 group`}
          >
            <td className="p-2 items-start text-left whitespace-nowrap sticky left-0 z-[3] bg-inherit">
              <input
                type="checkbox"
                checked={selectedRows.includes(item.id || item.name)}
                onChange={() => handleSelectRow(item.id || item.name)}
              />
            </td>
            {updatedFields?.map((field, fieldIndex) => {
              const field_id =
                field?.id?.toString() || field?.fieldname?.toString();

              if (field_id === "docstatus" && isSubmittable) {
                const status =
                  item.docstatus !== undefined ? item.docstatus : 0;
                return (
                  <td
                    key={fieldIndex}
                    className="p-2 align-middle bg-transparent whitespace-nowrap max-w-[200px] overflow-hidden text-ellipsis"
                  >
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(status)}`}
                    >
                      {getStatusLabel(status)}
                    </span>
                  </td>
                );
              }

              return (
                <td
                  key={fieldIndex}
                  className="p-2 align-middle bg-transparent whitespace-nowrap max-w-[200px] overflow-hidden text-ellipsis"
                >
                  {field_id === "name" ? (
                    <Link to={`${currentPathWithoutParams}/${item.name}`}>
                      <div className="text-blue-500 hover:underline truncate">
                        {item.name}
                      </div>
                    </Link>
                  ) : field.type === "image" ? (
                    <div className="flex px-2 py-1 whitespace-nowrap">
                      <div>
                        <img
                          src={item[field_id]}
                          className="inline-flex items-center justify-center mr-4 text-xs text-white transition-all duration-200 ease-soft-in-out h-9 w-9 rounded-xl"
                          alt={item.name}
                        />
                      </div>
                      <div className="flex flex-col justify-center">
                        <h6 className="mb-0 text-xs leading-normal truncate">
                          {item.name}
                        </h6>
                        <p className="mb-0 text-xs leading-tight text-slate-400 truncate">
                          {item.email}
                        </p>
                      </div>
                    </div>
                  ) : field.type === "linkselect" ? (
                    <Link
                      to={`/${field.endpoint}/${item[field_id]}`}
                      className="font-semibold leading-tight text-slate-400 truncate hover:text-blue-500"
                    >
                      {item[field_id]}
                    </Link>
                  ) : field.type === "multiselect" ? (
                    <div className="flex flex-wrap items-center text-center gap-1 whitespace-nowrap">
                      {item[field_id]?.map((selectedOption) => (
                        <span
                          key={selectedOption}
                          className="bg-purple-100 text-purple-700 py-[1px] px-[4px] rounded-md text-[9px] font-medium shadow-sm truncate"
                        >
                          {selectedOption}
                        </span>
                      ))}
                    </div>
                  ) : field.type === "link" ||
                    field.fieldtype === "Link" ? (
                    <DocLink
                      doctype={field.options}
                      name={item[field_id]}
                      className="block max-w-[150px] truncate"
                    />
                  ) : (
                    <span className="truncate block max-w-[150px]">
                      {item[field_id]}
                    </span>
                  )}
                </td>
              );
            })}
            <td className="p-0 sticky right-[120px] z-[3] bg-inherit min-w-[1px] max-w-[1px]">
              <div className="w-full h-9 border-l border-slate-300 group-hover:border-slate-300"></div>
            </td>
            {item?.creation && (
              <td className="p-1 align-middle text-[10px] text-slate-500 text-center whitespace-nowrap sticky right-[90px] z-[3] bg-inherit min-w-[30px] max-w-[30px] overflow-hidden text-ellipsis">
                <div title={timeAgo(new Date(item.creation))}>
                  <span className="inline-block w-1 h-1 rounded-full bg-green-600 mr-1"></span>
                  {timeAgo(new Date(item.creation))}
                </div>
              </td>
            )}
            {item?.modified && (
              <td className="p-1 align-middle text-[10px] text-slate-500 text-center whitespace-nowrap sticky right-[60px] z-[3] bg-inherit min-w-[30px] max-w-[30px] overflow-hidden text-ellipsis">
                <div title={timeAgo(new Date(item.modified))}>
                  <span className="inline-block w-1 h-1 rounded-full bg-orange-600 mr-1"></span>
                  {timeAgo(new Date(item.modified))}
                </div>
              </td>
            )}
            <td className="p-1 align-middle text-center whitespace-nowrap sticky right-[30px] z-[3] bg-inherit min-w-[30px] max-w-[30px]">
              <Link to={`${currentPathWithoutParams}/${item.id || item.name}`}>
                <div
                  onClick={() => onEdit(item)}
                  className="text-xs font-semibold leading-tight text-slate-400 cursor-pointer flex justify-center items-center hover:text-slate-600"
                >
                  <FontAwesomeIcon icon={faEdit} />
                </div>
              </Link>
            </td>
            <td className="p-1 align-middle text-center whitespace-nowrap sticky right-0 z-[3] bg-inherit min-w-[30px] max-w-[30px]">
              <div className="text-xs w-4 h-4 mx-auto font-semibold leading-tight text-slate-400 cursor-pointer flex justify-center items-center">
                <button
                  className="text-red-500 hover:text-red-700"
                  onClick={() =>
                    handleDelete({
                      id: item.id || item.name,
                      doctype,
                      openModal,
                      setLoading,
                      refresh,
                    })
                  }
                >
                  <FontAwesomeIcon icon={faTrash} />
                </button>
              </div>
            </td>
          </motion.tr>
        );
      })}
    </tbody>
  );
};

export default TableBody;
