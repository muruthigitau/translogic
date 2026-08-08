export const handleDeleteAction = (props) => {
  const {
    doctype,
    openModal,
    setLoading,
    navigateUp: refresh,
    id,
    handleDelete,
  } = props;

  if (typeof handleDelete !== "function") {
    console.error(
      "handleDelete function was not passed into action context properties.",
    );
    return;
  }

  handleDelete({
    id,
    doctype,
    openModal,
    setLoading,
    refresh,
  });
};
