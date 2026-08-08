import ToastTemplates from "@/components/common/toast/ToastTemplates";
import { useFrappeDeleteDoc } from "frappe-react-sdk";

export const useDeleteHandler = () => {
  const { deleteDoc } = useFrappeDeleteDoc();

  const handleDelete = async ({
    id,
    doctype,
    openModal,
    setLoading,
    refresh,
  }) => {
    if (!id || !doctype) {
      console.error("Missing required parameters for deletion.");
      return;
    }
    return openModal({
      title: "Confirm Deletion",
      message:
        "Are you sure you want to delete this item? This action cannot be undone.",
      confirmButtonStyles: "bg-red-500 hover:bg-red-600 text-white",
      onConfirm: async () => {
        try {
          setLoading(true);
          const response = await deleteDoc(doctype, id);
          if (response?.data === "ok") {
            ToastTemplates.success("Item deleted successfully.");
            refresh();
          } else {
            ToastTemplates.error(
              "Failed to delete the item. Please try again.",
            );
            setLoading(false);
          }
        } catch (error) {
          console.error("Error deleting item:", error);
          ToastTemplates.error(
            error.message || "An error occurred while deleting the item.",
          );
          setLoading(false);
        } finally {
          setLoading(false);
        }
      },
    });
  };

  return { handleDelete };
};
