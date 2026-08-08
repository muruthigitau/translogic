import ToastTemplates from "@/components/common/toast/ToastTemplates";

export const handleNext = async (props) => {
  const { router, slug, id, getNextDoc } = props;

  if (!slug || !id || id === "new") {
    ToastTemplates.info("No next record available.");
    return;
  }

  try {
    const response = await getNextDoc({
      doctype: slug,
      value: id,
      prev: 0,
    });

    if (response?.message) {
      const nextDocName = response.message;
      const currentPath = router.asPath;
      const newPath = currentPath.replace(/\/[^/]*$/, `/${nextDocName}`);

      router.push(newPath);
    } else {
      ToastTemplates.info("You are at the last document.");
    }
  } catch (error) {
    ToastTemplates.error(
      `Error fetching next document: ${error.message || error}`,
    );
  }
};
