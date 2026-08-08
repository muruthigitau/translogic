import ToastTemplates from "@/components/common/toast/ToastTemplates";

export const handlePrevious = async (props) => {
  const { router, slug, id, getPreviousDoc } = props;

  if (!slug || !id || id === "new") {
    ToastTemplates.info("No previous record available.");
    return;
  }

  try {
    const response = await getPreviousDoc({
      doctype: slug,
      value: id,
      prev: 1,
    });

    if (response?.message) {
      const prevDocName = response.message;
      const currentPath = router.asPath;
      const newPath = currentPath.replace(/\/[^/]*$/, `/${prevDocName}`);

      router.push(newPath);
    } else {
      ToastTemplates.info("You are at the first document.");
    }
  } catch (error) {
    ToastTemplates.error(
      `Error fetching previous document: ${error.message || error}`,
    );
  }
};
